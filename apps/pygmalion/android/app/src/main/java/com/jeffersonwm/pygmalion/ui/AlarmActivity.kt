package com.jeffersonwm.pygmalion.ui

import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Button
import androidx.tv.material3.ButtonDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.Text
import coil.compose.AsyncImage
import com.jeffersonwm.pygmalion.alarm.AlarmScheduler
import com.jeffersonwm.pygmalion.data.AlarmPreferences
import com.jeffersonwm.pygmalion.player.AlarmAudioService
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalTvMaterial3Api::class)
class AlarmActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        wakeAndUnlock()

        val prefs = AlarmPreferences(this)
        val savedConfig = prefs.getAlarmConfig()

        val wallpaperMode = intent.getStringExtra(EXTRA_WALLPAPER_MODE) ?: savedConfig.wallpaperMode
        val singleWallpaper = intent.getStringExtra(EXTRA_WALLPAPER_URL) ?: savedConfig.wallpaperUrl
        val intentList = intent.getStringArrayListExtra(EXTRA_WALLPAPER_LIST)
        val wallpaperList = if (!intentList.isNullOrEmpty()) intentList else ArrayList(savedConfig.wallpaperList)
        val intervalSec = intent.getIntExtra(EXTRA_WALLPAPER_INTERVAL, savedConfig.wallpaperIntervalSec)

        setContent {
            MaterialTheme {
                AlarmWakeScreen(
                    wallpaperMode = wallpaperMode,
                    singleWallpaper = singleWallpaper,
                    wallpaperList = wallpaperList,
                    intervalSec = intervalSec,
                    onDismiss = { dismissAlarm() },
                    onSnooze = { snoozeAlarm(9) }
                )
            }
        }
    }

    private fun wakeAndUnlock() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
            val keyguardManager = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
            keyguardManager.requestDismissKeyguard(this, null)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD or
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    private fun dismissAlarm() {
        val stopIntent = Intent(this, AlarmAudioService::class.java).apply {
            action = AlarmAudioService.ACTION_STOP
        }
        startService(stopIntent)
        finish()
    }

    private fun snoozeAlarm(minutes: Int) {
        dismissAlarm()
        val calendar = Calendar.getInstance().apply {
            add(Calendar.MINUTE, minutes)
        }
        val prefs = AlarmPreferences(this)
        val current = prefs.getAlarmConfig()
        val snoozeConfig = current.copy(
            hour = calendar.get(Calendar.HOUR_OF_DAY),
            minute = calendar.get(Calendar.MINUTE),
            isEnabled = true
        )
        AlarmScheduler(this).schedule(snoozeConfig)
    }

    companion object {
        const val EXTRA_WALLPAPER_MODE = "extra_wallpaper_mode"
        const val EXTRA_WALLPAPER_URL = "extra_wallpaper_url"
        const val EXTRA_WALLPAPER_LIST = "extra_wallpaper_list"
        const val EXTRA_WALLPAPER_INTERVAL = "extra_wallpaper_interval"
        const val EXTRA_VIDEO_URL = "extra_video_url"
    }
}

@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun AlarmWakeScreen(
    wallpaperMode: String,
    singleWallpaper: String,
    wallpaperList: List<String>,
    intervalSec: Int,
    onDismiss: () -> Unit,
    onSnooze: () -> Unit
) {
    var currentTime by remember { mutableStateOf(Date()) }
    var currentSlideIndex by remember { mutableIntStateOf(0) }

    // Live clock update
    LaunchedEffect(Unit) {
        while (true) {
            currentTime = Date()
            delay(1000)
        }
    }

    // Slideshow interval timer
    val effectiveImages = remember(wallpaperMode, singleWallpaper, wallpaperList) {
        if (wallpaperMode == "slideshow" && wallpaperList.isNotEmpty()) {
            wallpaperList
        } else if (singleWallpaper.isNotBlank()) {
            listOf(singleWallpaper)
        } else if (wallpaperList.isNotEmpty()) {
            wallpaperList
        } else {
            emptyList()
        }
    }

    LaunchedEffect(effectiveImages, intervalSec) {
        if (effectiveImages.size > 1) {
            while (true) {
                delay((intervalSec.coerceAtLeast(3)) * 1000L)
                currentSlideIndex = (currentSlideIndex + 1) % effectiveImages.size
            }
        }
    }

    val timeFormat = SimpleDateFormat("h:mm", Locale.getDefault())
    val amPmFormat = SimpleDateFormat("a", Locale.getDefault())
    val dateFormat = SimpleDateFormat("EEEE, MMMM d", Locale.getDefault())

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        // Wallpaper display with cross-fade
        if (effectiveImages.isNotEmpty()) {
            val imageSource = effectiveImages[currentSlideIndex % effectiveImages.size]
            Crossfade(
                targetState = imageSource,
                animationSpec = tween(durationMillis = 1500),
                label = "WallpaperSlideshow"
            ) { targetImg ->
                AsyncImage(
                    model = targetImg,
                    contentDescription = "Wake Wallpaper",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
        }

        // Contrast ambient gradient overlay for OLED & QLED readability
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            Color.Black.copy(alpha = 0.35f),
                            Color.Black.copy(alpha = 0.55f),
                            Color.Black.copy(alpha = 0.85f)
                        )
                    )
                )
        )

        // Wake Content
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 72.dp, vertical = 52.dp),
            verticalArrangement = Arrangement.SpaceBetween,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Ambient Top Pill
            Box(
                modifier = Modifier
                    .background(
                        Color(0xFF0284C7).copy(alpha = 0.30f),
                        shape = androidx.compose.foundation.shape.RoundedCornerShape(20.dp)
                    )
                    .padding(horizontal = 24.dp, vertical = 8.dp)
            ) {
                Text(
                    text = "PYGMALION  •  GOOD MORNING",
                    fontSize = 16.sp,
                    letterSpacing = 4.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = Color(0xFF38BDF8)
                )
            }

            // Big Ambient Clock Display
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Row(verticalAlignment = Alignment.Bottom) {
                    Text(
                        text = timeFormat.format(currentTime),
                        fontSize = 120.sp,
                        fontWeight = FontWeight.ExtraLight,
                        color = Color.White,
                        letterSpacing = 2.sp
                    )
                    Spacer(modifier = Modifier.width(20.dp))
                    Text(
                        text = amPmFormat.format(currentTime),
                        fontSize = 42.sp,
                        fontWeight = FontWeight.Light,
                        color = Color(0xFF94A3B8),
                        modifier = Modifier.padding(bottom = 24.dp)
                    )
                }
                Text(
                    text = dateFormat.format(currentTime),
                    fontSize = 32.sp,
                    fontWeight = FontWeight.Normal,
                    color = Color(0xFFE2E8F0),
                    letterSpacing = 1.sp
                )
            }

            // TV Remote Action Buttons
            Row(
                horizontalArrangement = Arrangement.spacedBy(28.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Button(
                    onClick = onDismiss,
                    colors = ButtonDefaults.colors(
                        containerColor = Color(0xFF0284C7),
                        focusedContainerColor = Color(0xFF38BDF8)
                    ),
                    modifier = Modifier
                        .height(60.dp)
                        .padding(horizontal = 24.dp)
                ) {
                    Text(
                        text = "DISMISS ALARM",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }

                Button(
                    onClick = onSnooze,
                    colors = ButtonDefaults.colors(
                        containerColor = Color(0xFF1E293B),
                        focusedContainerColor = Color(0xFF475569)
                    ),
                    modifier = Modifier
                        .height(60.dp)
                        .padding(horizontal = 24.dp)
                ) {
                    Text(
                        text = "SNOOZE 9 MIN",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Medium,
                        color = Color(0xFFCBD5E1)
                    )
                }
            }
        }
    }
}
