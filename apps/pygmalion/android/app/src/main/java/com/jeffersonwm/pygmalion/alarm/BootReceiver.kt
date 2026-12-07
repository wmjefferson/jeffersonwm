package com.jeffersonwm.pygmalion.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.jeffersonwm.pygmalion.data.AlarmPreferences

class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        if (action == Intent.ACTION_BOOT_COMPLETED ||
            action == "android.intent.action.QUICKBOOT_POWERON" ||
            action == "com.htc.intent.action.QUICKBOOT_POWERON") {
            
            val prefs = AlarmPreferences(context)
            val config = prefs.getAlarmConfig()
            if (config.isEnabled) {
                val scheduler = AlarmScheduler(context)
                scheduler.schedule(config)
            }
        }
    }
}
