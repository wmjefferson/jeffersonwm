package com.jeffersonwm.battalion

// ============================================================
//  BattalionPanelWidget.kt
//
//  Web-customizable multi-button Action Panel home screen widget.
//  - Configured from Battalion Web -> Settings -> Android Widget.
//  - Added alongside existing Stats & 1x1 Shortcut widgets.
//  - Tapping a tile immediately executes the action or emotion.
//  - Tapping Sync fetches the latest layout from /api/player/widget-panel.
// ============================================================

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.widget.RemoteViews
import android.widget.Toast
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

const val ACTION_SYNC_PANEL = "com.jeffersonwm.battalion.SYNC_PANEL"
const val ACTION_TRIGGER_PANEL_ITEM = "com.jeffersonwm.battalion.TRIGGER_PANEL_ITEM"

const val EXTRA_PANEL_TYPE = "extra_panel_type"
const val EXTRA_PANEL_ID = "extra_panel_id"
const val EXTRA_PANEL_NAME = "extra_panel_name"
const val EXTRA_PANEL_CATEGORY = "extra_panel_category"

class BattalionPanelWidget : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            renderPanelWidget(context, appWidgetManager, appWidgetId)
        }
        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                ApiClient.reAuthIfNeeded(context)
                ApiClient.fetchWidgetPanel(context)
                withContext(Dispatchers.Main) {
                    for (appWidgetId in appWidgetIds) {
                        renderPanelWidget(context, appWidgetManager, appWidgetId)
                    }
                }
            } catch (_: Exception) {
            } finally {
                pendingResult.finish()
            }
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)

        when (intent.action) {
            ACTION_SYNC_PANEL -> {
                val pendingResult = goAsync()
                Handler(Looper.getMainLooper()).post {
                    Toast.makeText(context, "Syncing panel from web...", Toast.LENGTH_SHORT).show()
                }
                CoroutineScope(Dispatchers.IO).launch {
                    try {
                        ApiClient.reAuthIfNeeded(context)
                        val res = ApiClient.fetchWidgetPanel(context)
                        withContext(Dispatchers.Main) {
                            res.fold(
                                onSuccess = { cfg ->
                                    refreshAllPanelWidgets(context)
                                    Toast.makeText(
                                        context,
                                        "Panel synced (${cfg.items.size} buttons)",
                                        Toast.LENGTH_SHORT
                                    ).show()
                                },
                                onFailure = { err ->
                                    Toast.makeText(context, "Sync failed: ${err.message}", Toast.LENGTH_LONG).show()
                                }
                            )
                        }
                    } catch (e: Exception) {
                        withContext(Dispatchers.Main) {
                            Toast.makeText(context, "Sync error: ${e.message}", Toast.LENGTH_SHORT).show()
                        }
                    } finally {
                        pendingResult.finish()
                    }
                }
            }

            ACTION_TRIGGER_PANEL_ITEM -> {
                val type = intent.getStringExtra(EXTRA_PANEL_TYPE) ?: return
                val id = intent.getStringExtra(EXTRA_PANEL_ID) ?: ""
                val name = intent.getStringExtra(EXTRA_PANEL_NAME) ?: "Item"
                val category = intent.getStringExtra(EXTRA_PANEL_CATEGORY) ?: ""

                val pendingResult = goAsync()
                Handler(Looper.getMainLooper()).post {
                    Toast.makeText(context, "Executing: $name...", Toast.LENGTH_SHORT).show()
                }

                CoroutineScope(Dispatchers.IO).launch {
                    try {
                        ApiClient.reAuthIfNeeded(context)
                        if (type == "action") {
                            val res = ApiClient.performAction(id, context = context)
                            res.fold(
                                onSuccess = { perf ->
                                    val msg = if (perf.xpEarned > 0)
                                        "+${perf.xpEarned} XP  +${perf.goldEarned} Gold ($name)"
                                    else "Done: $name"
                                    withContext(Dispatchers.Main) {
                                        Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
                                    }
                                    refreshAllStatsWidgets(context)
                                },
                                onFailure = { err ->
                                    withContext(Dispatchers.Main) {
                                        Toast.makeText(context, "Failed: ${err.message}", Toast.LENGTH_LONG).show()
                                    }
                                }
                            )
                        } else if (type == "emotion") {
                            val res = ApiClient.logEmotion(name, category, context = context)
                            res.fold(
                                onSuccess = {
                                    withContext(Dispatchers.Main) {
                                        Toast.makeText(context, "Feeling logged: $name!", Toast.LENGTH_SHORT).show()
                                    }
                                    refreshAllStatsWidgets(context)
                                },
                                onFailure = { err ->
                                    withContext(Dispatchers.Main) {
                                        Toast.makeText(context, "Failed: ${err.message}", Toast.LENGTH_LONG).show()
                                    }
                                }
                            )
                        }
                    } catch (e: Exception) {
                        withContext(Dispatchers.Main) {
                            Toast.makeText(context, "Error: ${e.message}", Toast.LENGTH_SHORT).show()
                        }
                    } finally {
                        pendingResult.finish()
                    }
                }
            }
        }
    }
}

fun renderPanelWidget(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int
) {
    val config = ApiClient.getCachedWidgetPanel(context)
    val layoutRes = when (config.columns) {
        2 -> R.layout.widget_panel_cols_2
        4 -> R.layout.widget_panel_cols_4
        else -> R.layout.widget_panel_cols_3
    }

    val views = RemoteViews(context.packageName, layoutRes)

    val serviceIntent = Intent(context, BattalionPanelService::class.java).apply {
        putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
        data = Uri.parse(toUri(Intent.URI_INTENT_SCHEME))
    }
    views.setRemoteAdapter(R.id.panel_grid, serviceIntent)
    views.setEmptyView(R.id.panel_grid, R.id.panel_empty_view)

    // Template PendingIntent for GridView items (must be MUTABLE so fillInIntent extras are delivered on Android 12+)
    val templateIntent = Intent(context, BattalionPanelWidget::class.java).apply {
        action = ACTION_TRIGGER_PANEL_ITEM
    }
    val mutableFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    val templatePendingIntent = PendingIntent.getBroadcast(
        context,
        appWidgetId + 4000,
        templateIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or mutableFlag
    )
    views.setPendingIntentTemplate(R.id.panel_grid, templatePendingIntent)

    // Sync button PendingIntent
    val syncIntent = Intent(context, BattalionPanelWidget::class.java).apply {
        action = ACTION_SYNC_PANEL
    }
    val syncPending = PendingIntent.getBroadcast(
        context,
        appWidgetId + 5000,
        syncIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    views.setOnClickPendingIntent(R.id.panel_sync_btn, syncPending)

    // Tapping header title opens main companion app
    val openAppIntent = Intent(context, MainActivity::class.java)
    val openAppPending = PendingIntent.getActivity(
        context,
        appWidgetId + 6000,
        openAppIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    views.setOnClickPendingIntent(R.id.panel_title, openAppPending)
    views.setOnClickPendingIntent(R.id.panel_empty_view, openAppPending)

    appWidgetManager.updateAppWidget(appWidgetId, views)
    appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetId, R.id.panel_grid)
}

fun refreshAllPanelWidgets(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    val ids = manager.getAppWidgetIds(ComponentName(context, BattalionPanelWidget::class.java))
    for (id in ids) {
        renderPanelWidget(context, manager, id)
    }
}
