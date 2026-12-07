package com.jeffersonwm.pygmalion.player

import android.app.Notification
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import com.jeffersonwm.pygmalion.PygmalionApp
import com.jeffersonwm.pygmalion.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.io.File

class AlarmAudioService : Service() {

    private var player: ExoPlayer? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private val serviceScope = CoroutineScope(Dispatchers.Main + Job())
    private var fadeJob: Job? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "pygmalion:AlarmAudioWakeLock"
        ).apply {
            acquire(10 * 60 * 1000L /* 10 minutes max fallback */)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action
        if (action == ACTION_STOP) {
            stopAlarm()
            return START_NOT_STICKY
        }

        val notification = createNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        val audioUrl = intent?.getStringExtra(EXTRA_AUDIO_URL) ?: ""
        val useLocal = intent?.getBooleanExtra(EXTRA_USE_LOCAL, false) ?: false
        val fadeSec = intent?.getIntExtra(EXTRA_FADE_SEC, 30) ?: 30

        startPlayback(audioUrl, useLocal, fadeSec)

        return START_STICKY
    }

    private fun startPlayback(url: String, useLocal: Boolean, fadeSec: Int) {
        player?.release()

        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_ALARM)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        player = ExoPlayer.Builder(this)
            .setAudioAttributes(audioAttributes, false)
            .build()
            .apply {
                repeatMode = Player.REPEAT_MODE_ALL
                volume = 0.05f // Start gentle

                addListener(object : Player.Listener {
                    override fun onPlayerError(error: PlaybackException) {
                        // Fall back to bundled alarm chime if network or file playback encounters an error
                        if (url.startsWith("http://") || url.startsWith("https://")) {
                            val fallbackUri = Uri.parse("android.resource://$packageName/${R.raw.default_alarm}")
                            setMediaItem(MediaItem.fromUri(fallbackUri))
                            prepare()
                            play()
                        }
                    }
                })

                val uri = when {
                    useLocal && (url.isBlank() || url == "bundled") -> {
                        Uri.parse("android.resource://$packageName/${R.raw.default_alarm}")
                    }
                    useLocal && url.startsWith("/") -> {
                        Uri.fromFile(File(url))
                    }
                    url.startsWith("http://") || url.startsWith("https://") -> {
                        Uri.parse(url)
                    }
                    else -> {
                        Uri.parse("android.resource://$packageName/${R.raw.default_alarm}")
                    }
                }

                setMediaItem(MediaItem.fromUri(uri))
                prepare()
                play()
            }

        // Ramp volume up gradually
        fadeJob?.cancel()
        fadeJob = serviceScope.launch {
            val steps = 20
            val delayPerStep = ((fadeSec.coerceAtLeast(1)) * 1000L) / steps
            for (i in 1..steps) {
                delay(delayPerStep)
                val targetVol = (i.toFloat() / steps).coerceIn(0.05f, 1.0f)
                player?.volume = targetVol
            }
        }
    }

    private fun stopAlarm() {
        fadeJob?.cancel()
        player?.stop()
        player?.release()
        player = null

        if (wakeLock?.isHeld == true) {
            wakeLock?.release()
        }
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun createNotification(): Notification {
        return NotificationCompat.Builder(this, PygmalionApp.CHANNEL_ID)
            .setContentTitle("Pygmalion Alarm Active")
            .setContentText("Playing wake-up music on Google TV")
            .setSmallIcon(R.drawable.ic_launcher)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .build()
    }

    override fun onDestroy() {
        stopAlarm()
        super.onDestroy()
    }

    companion object {
        const val NOTIFICATION_ID = 4001
        const val ACTION_START = "action_start"
        const val ACTION_STOP = "action_stop"
        const val EXTRA_AUDIO_URL = "extra_audio_url"
        const val EXTRA_USE_LOCAL = "extra_use_local"
        const val EXTRA_FADE_SEC = "extra_fade_sec"
    }
}
