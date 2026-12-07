package com.jeffersonwm.pygmalion.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import androidx.core.content.ContextCompat
import com.jeffersonwm.pygmalion.player.AlarmAudioService
import com.jeffersonwm.pygmalion.ui.AlarmActivity
import java.util.ArrayList

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val audioUrl = intent.getStringExtra(EXTRA_AUDIO_URL) ?: ""
        val useLocal = intent.getBooleanExtra(EXTRA_USE_LOCAL, false)
        val wallpaperMode = intent.getStringExtra(EXTRA_WALLPAPER_MODE) ?: "slideshow"
        val wallpaperUrl = intent.getStringExtra(EXTRA_WALLPAPER_URL) ?: ""
        val wallpaperList = intent.getStringArrayListExtra(EXTRA_WALLPAPER_LIST) ?: ArrayList<String>()
        val wallpaperInterval = intent.getIntExtra(EXTRA_WALLPAPER_INTERVAL, 12)
        val fadeSec = intent.getIntExtra(EXTRA_FADE_SEC, 30)

        // Wake screen
        val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        @Suppress("DEPRECATION")
        val wakeLock = powerManager.newWakeLock(
            PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP or PowerManager.ON_AFTER_RELEASE,
            "pygmalion:AlarmWakeScreen"
        )
        wakeLock.acquire(15000)

        // Start background / foreground audio service
        val serviceIntent = Intent(context, AlarmAudioService::class.java).apply {
            action = AlarmAudioService.ACTION_START
            putExtra(AlarmAudioService.EXTRA_AUDIO_URL, audioUrl)
            putExtra(AlarmAudioService.EXTRA_USE_LOCAL, useLocal)
            putExtra(AlarmAudioService.EXTRA_FADE_SEC, fadeSec)
        }
        ContextCompat.startForegroundService(context, serviceIntent)

        // Launch Alarm Activity to display wallpaper slideshow, clock, and controls
        val activityIntent = Intent(context, AlarmActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            putExtra(AlarmActivity.EXTRA_WALLPAPER_MODE, wallpaperMode)
            putExtra(AlarmActivity.EXTRA_WALLPAPER_URL, wallpaperUrl)
            putStringArrayListExtra(AlarmActivity.EXTRA_WALLPAPER_LIST, wallpaperList)
            putExtra(AlarmActivity.EXTRA_WALLPAPER_INTERVAL, wallpaperInterval)
        }
        context.startActivity(activityIntent)
    }

    companion object {
        const val ACTION_ALARM_TRIGGER = "com.jeffersonwm.pygmalion.ALARM_TRIGGER"
        const val EXTRA_AUDIO_URL = "extra_audio_url"
        const val EXTRA_USE_LOCAL = "extra_use_local"
        const val EXTRA_WALLPAPER_MODE = "extra_wallpaper_mode"
        const val EXTRA_WALLPAPER_URL = "extra_wallpaper_url"
        const val EXTRA_WALLPAPER_LIST = "extra_wallpaper_list"
        const val EXTRA_WALLPAPER_INTERVAL = "extra_wallpaper_interval"
        const val EXTRA_FADE_SEC = "extra_fade_sec"
    }
}
