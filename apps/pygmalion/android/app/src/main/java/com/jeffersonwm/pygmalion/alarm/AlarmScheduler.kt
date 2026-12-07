package com.jeffersonwm.pygmalion.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import com.jeffersonwm.pygmalion.MainActivity
import com.jeffersonwm.pygmalion.data.AlarmConfig
import java.util.ArrayList
import java.util.Calendar

class AlarmScheduler(private val context: Context) {

    private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    fun schedule(config: AlarmConfig) {
        if (!config.isEnabled) {
            cancel()
            return
        }

        val targetTime = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, config.hour)
            set(Calendar.MINUTE, config.minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)

            // If time is already passed today, schedule for tomorrow
            if (timeInMillis <= System.currentTimeMillis()) {
                add(Calendar.DAY_OF_YEAR, 1)
            }
        }

        val isLocalAudio = (config.audioSourceType == "local") || config.useLocalAudio
        val effectiveAudioUrl = if (isLocalAudio) "" else config.audioUrl

        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_ALARM_TRIGGER
            putExtra(AlarmReceiver.EXTRA_AUDIO_URL, effectiveAudioUrl)
            putExtra(AlarmReceiver.EXTRA_USE_LOCAL, isLocalAudio)
            putExtra(AlarmReceiver.EXTRA_WALLPAPER_MODE, config.wallpaperMode)
            putExtra(AlarmReceiver.EXTRA_WALLPAPER_URL, config.wallpaperUrl)
            putStringArrayListExtra(
                AlarmReceiver.EXTRA_WALLPAPER_LIST,
                ArrayList(config.wallpaperList)
            )
            putExtra(AlarmReceiver.EXTRA_WALLPAPER_INTERVAL, config.wallpaperIntervalSec)
            putExtra(AlarmReceiver.EXTRA_FADE_SEC, config.volumeFadeDurationSec)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            ALARM_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val showIntent = PendingIntent.getActivity(
            context,
            SHOW_REQUEST_CODE,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val alarmClockInfo = AlarmManager.AlarmClockInfo(targetTime.timeInMillis, showIntent)
        alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)
    }

    fun cancel() {
        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_ALARM_TRIGGER
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            ALARM_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pendingIntent != null) {
            alarmManager.cancel(pendingIntent)
        }
    }

    companion object {
        const val ALARM_REQUEST_CODE = 1001
        const val SHOW_REQUEST_CODE = 1002
    }
}
