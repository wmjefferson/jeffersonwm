package com.jeffersonwm.battalion

// ============================================================
//  BattalionPanelService.kt
//
//  RemoteViewsService + RemoteViewsFactory backing the GridView
//  inside BattalionPanelWidget (web-customizable multi-button panel).
// ============================================================

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import android.widget.RemoteViewsService

class BattalionPanelService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory {
        return BattalionPanelFactory(this.applicationContext)
    }
}

class BattalionPanelFactory(
    private val context: Context
) : RemoteViewsService.RemoteViewsFactory {

    private var items: List<WidgetPanelItem> = emptyList()

    override fun onCreate() {
        loadFromPrefs()
    }

    override fun onDataSetChanged() {
        loadFromPrefs()
    }

    override fun onDestroy() {
        items = emptyList()
    }

    private fun loadFromPrefs() {
        items = ApiClient.getCachedWidgetPanel(context).items
    }

    override fun getCount(): Int = items.size

    override fun getViewAt(position: Int): RemoteViews? {
        if (position < 0 || position >= items.size) return null
        val item = items[position]

        val views = RemoteViews(context.packageName, R.layout.widget_panel_item)
        views.setTextViewText(R.id.panel_item_icon, item.icon.ifBlank { if (item.type == "emotion") "💭" else "⚔" })
        views.setTextViewText(R.id.panel_item_label, item.label.ifBlank { item.id })

        val parsedColor = try {
            val baseColor = Color.parseColor(item.color.ifBlank { "#16213E" })
            // Keep semi-opaque tint matching 1x1 shortcut widgets
            Color.argb(215, Color.red(baseColor), Color.green(baseColor), Color.blue(baseColor))
        } catch (_: Exception) {
            Color.argb(215, 22, 33, 62)
        }
        views.setInt(R.id.panel_item_bg, "setColorFilter", parsedColor)

        val fillInIntent = Intent().apply {
            putExtra(EXTRA_PANEL_TYPE, item.type)
            putExtra(EXTRA_PANEL_ID, item.id)
            putExtra(EXTRA_PANEL_NAME, item.label.ifBlank { item.id })
            putExtra(EXTRA_PANEL_CATEGORY, item.category)
        }
        views.setOnClickFillInIntent(R.id.panel_item_root, fillInIntent)

        return views
    }

    override fun getLoadingView(): RemoteViews? = null

    override fun getViewTypeCount(): Int = 1

    override fun getItemId(position: Int): Long = position.toLong()

    override fun hasStableIds(): Boolean = false
}
