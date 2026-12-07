package com.jeffersonwm.pygmalion

import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.tv.material3.Button
import androidx.tv.material3.ButtonDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.Text
import coil.compose.AsyncImage
import com.jeffersonwm.pygmalion.alarm.AlarmReceiver
import com.jeffersonwm.pygmalion.alarm.AlarmScheduler
import com.jeffersonwm.pygmalion.data.AlarmConfig
import com.jeffersonwm.pygmalion.data.AlarmPreferences
import com.jeffersonwm.pygmalion.data.MediaItemDto
import com.jeffersonwm.pygmalion.data.MediaRepository
import com.jeffersonwm.pygmalion.player.AlarmAudioService
import com.jeffersonwm.pygmalion.ui.AlarmActivity
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

enum class MainTab(val title: String) {
    ALARM("Alarm"),
    AUDIO("Audio"),
    WALLPAPER("Wallpapers"),
    OPTIONS("Options")
}

@OptIn(ExperimentalTvMaterial3Api::class)
class MainActivity : ComponentActivity() {

    private lateinit var prefs: AlarmPreferences
    private lateinit var scheduler: AlarmScheduler
    private val mediaRepo = MediaRepository()
    private var previewPlayer: ExoPlayer? = null

    // Channel for hardware remote digit keys
    private var onDigitEntered: ((Int) -> Unit)? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = AlarmPreferences(this)
        scheduler = AlarmScheduler(this)

        val initialConfig = prefs.getAlarmConfig()

        setContent {
            MaterialTheme {
                MainTvApp(
                    initialConfig = initialConfig,
                    mediaRepo = mediaRepo,
                    onSaveConfig = { updated ->
                        prefs.saveAlarmConfig(updated)
                        scheduler.schedule(updated)
                    },
                    onTriggerTestAlarm = { config ->
                        stopAudioPreview()
                        val audioUrl = if (config.audioSourceType == "local" || config.useLocalAudio) "" else config.audioUrl
                        val useLocal = config.audioSourceType == "local" || config.useLocalAudio

                        // Start foreground audio service
                        val serviceIntent = Intent(this, AlarmAudioService::class.java).apply {
                            action = AlarmAudioService.ACTION_START
                            putExtra(AlarmAudioService.EXTRA_AUDIO_URL, audioUrl)
                            putExtra(AlarmAudioService.EXTRA_USE_LOCAL, useLocal)
                            putExtra(AlarmAudioService.EXTRA_FADE_SEC, 5) // fast fade for test
                        }
                        ContextCompat.startForegroundService(this, serviceIntent)

                        // Directly launch fullscreen wake-up AlarmActivity
                        val activityIntent = Intent(this, AlarmActivity::class.java).apply {
                            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                            putExtra(AlarmActivity.EXTRA_WALLPAPER_MODE, config.wallpaperMode)
                            putExtra(AlarmActivity.EXTRA_WALLPAPER_URL, config.wallpaperUrl)
                            putStringArrayListExtra(
                                AlarmActivity.EXTRA_WALLPAPER_LIST,
                                java.util.ArrayList(config.wallpaperList)
                            )
                            putExtra(AlarmActivity.EXTRA_WALLPAPER_INTERVAL, config.wallpaperIntervalSec)
                        }
                        startActivity(activityIntent)
                    },
                    onPlayAudioPreview = { url, isLocal ->
                        playAudioPreview(url, isLocal)
                    },
                    onStopAudioPreview = {
                        stopAudioPreview()
                    },
                    registerDigitListener = { listener ->
                        onDigitEntered = listener
                    }
                )
            }
        }
    }

    private fun playAudioPreview(url: String, isLocal: Boolean) {
        stopAudioPreview()
        previewPlayer = ExoPlayer.Builder(this).build().apply {
            val uri = when {
                isLocal && (url.isBlank() || url == "bundled") -> {
                    Uri.parse("android.resource://$packageName/${R.raw.default_alarm}")
                }
                isLocal && url.startsWith("/") -> {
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
    }

    private fun stopAudioPreview() {
        previewPlayer?.stop()
        previewPlayer?.release()
        previewPlayer = null
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        // Support standard remote control numeric keys 0-9
        val digit = when (keyCode) {
            KeyEvent.KEYCODE_0, KeyEvent.KEYCODE_NUMPAD_0 -> 0
            KeyEvent.KEYCODE_1, KeyEvent.KEYCODE_NUMPAD_1 -> 1
            KeyEvent.KEYCODE_2, KeyEvent.KEYCODE_NUMPAD_2 -> 2
            KeyEvent.KEYCODE_3, KeyEvent.KEYCODE_NUMPAD_3 -> 3
            KeyEvent.KEYCODE_4, KeyEvent.KEYCODE_NUMPAD_4 -> 4
            KeyEvent.KEYCODE_5, KeyEvent.KEYCODE_NUMPAD_5 -> 5
            KeyEvent.KEYCODE_6, KeyEvent.KEYCODE_NUMPAD_6 -> 6
            KeyEvent.KEYCODE_7, KeyEvent.KEYCODE_NUMPAD_7 -> 7
            KeyEvent.KEYCODE_8, KeyEvent.KEYCODE_NUMPAD_8 -> 8
            KeyEvent.KEYCODE_9, KeyEvent.KEYCODE_NUMPAD_9 -> 9
            else -> -1
        }
        if (digit != -1) {
            onDigitEntered?.invoke(digit)
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onStop() {
        stopAudioPreview()
        super.onStop()
    }

    override fun onDestroy() {
        stopAudioPreview()
        super.onDestroy()
    }
}

@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun MainTvApp(
    initialConfig: AlarmConfig,
    mediaRepo: MediaRepository,
    onSaveConfig: (AlarmConfig) -> Unit,
    onTriggerTestAlarm: (AlarmConfig) -> Unit,
    onPlayAudioPreview: (String, Boolean) -> Unit,
    onStopAudioPreview: () -> Unit,
    registerDigitListener: (((Int) -> Unit)?) -> Unit
) {
    var config by remember { mutableStateOf(initialConfig) }
    var selectedTab by remember { mutableStateOf(MainTab.ALARM) }
    var saveStatus by remember { mutableStateOf("") }
    var isPreviewPlaying by remember { mutableStateOf(false) }

    // Media collections
    var serverAudioList by remember { mutableStateOf<List<MediaItemDto>>(emptyList()) }
    var serverWallpaperList by remember { mutableStateOf<List<MediaItemDto>>(emptyList()) }
    var isLoadingMedia by remember { mutableStateOf(false) }

    // Live clock on main screen
    var currentTime by remember { mutableStateOf(Date()) }
    LaunchedEffect(Unit) {
        while (true) {
            currentTime = Date()
            delay(1000)
        }
    }

    // Auto-fetch media from server on startup
    val coroutineScope = rememberCoroutineScope()
    fun refreshServerMedia(targetServer: String) {
        coroutineScope.launch {
            isLoadingMedia = true
            val audio = mediaRepo.fetchServerAudio(targetServer)
            val wallpapers = mediaRepo.fetchServerWallpapers(targetServer)
            serverAudioList = audio
            serverWallpaperList = wallpapers

            // If wallpaper list in config is empty, populate with fetched wallpapers
            if (config.wallpaperList.isEmpty() && wallpapers.isNotEmpty()) {
                val urls = wallpapers.map { it.url }
                config = config.copy(
                    wallpaperList = urls,
                    wallpaperUrl = urls.firstOrNull() ?: config.wallpaperUrl
                )
                onSaveConfig(config)
            }
            isLoadingMedia = false
        }
    }

    LaunchedEffect(config.serverUrl) {
        refreshServerMedia(config.serverUrl)
    }

    // Dynamic Theme Colors
    val isSystemInDark = androidx.compose.foundation.isSystemInDarkTheme()
    val isDarkTheme = when (config.themeMode) {
        "light" -> false
        "dark" -> true
        else -> isSystemInDark
    }

    val themeBgColor = if (isDarkTheme) Color(0xFF0B0F19) else Color(0xFFF1F5F9)
    val themeSurfaceColor = if (isDarkTheme) Color(0xFF162032) else Color(0xFFFFFFFF)
    val themeTextPrimary = if (isDarkTheme) Color(0xFFF8FAFC) else Color(0xFF0F172A)
    val themeTextSecondary = if (isDarkTheme) Color(0xFF94A3B8) else Color(0xFF64748B)
    val accentCyan = Color(0xFF38BDF8)
    val accentBlue = Color(0xFF0284C7)

    // Background Presentation Mode
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                when (config.appBackgroundMode) {
                    "oled" -> Color.Black
                    "glass" -> themeBgColor
                    else -> themeBgColor
                }
            )
    ) {
        // If appBackgroundMode == "slideshow", render subtle live background
        if (config.appBackgroundMode == "slideshow" && config.wallpaperList.isNotEmpty()) {
            var bgIndex by remember { mutableIntStateOf(0) }
            LaunchedEffect(config.wallpaperList) {
                while (true) {
                    delay(15000)
                    bgIndex = (bgIndex + 1) % config.wallpaperList.size
                }
            }
            Crossfade(
                targetState = config.wallpaperList[bgIndex % config.wallpaperList.size],
                animationSpec = tween(2000),
                label = "AppBgSlideshow"
            ) { imgUrl ->
                AsyncImage(
                    model = imgUrl,
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
            // Frosted dark scrim overlay
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = if (isDarkTheme) 0.78f else 0.60f))
            )
        } else if (config.appBackgroundMode == "glass") {
            // Subtle radial ambient glow
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colors = listOf(
                                Color(0xFF1E3A8A).copy(alpha = 0.28f),
                                Color.Transparent
                            ),
                            radius = 1200f
                        )
                    )
            )
        }

        // Main Layout: Left Navigation Rail + Content Area
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(32.dp)
        ) {
            // Left TV Navigation Rail
            Column(
                modifier = Modifier
                    .width(260.dp)
                    .fillMaxHeight()
                    .background(themeSurfaceColor.copy(alpha = 0.85f), RoundedCornerShape(16.dp))
                    .padding(20.dp),
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    // Logo Header
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(14.dp)
                                .background(
                                    if (config.isEnabled) Color(0xFF4ADE80) else Color(0xFFEF4444),
                                    CircleShape
                                )
                        )
                        Text(
                            text = "PYGMALION",
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold,
                            color = accentCyan,
                            letterSpacing = 2.sp
                        )
                    }
                    Text(
                        text = if (config.isEnabled) "ALARM ARMED" else "ALARM OFF",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (config.isEnabled) Color(0xFF4ADE80) else themeTextSecondary
                    )

                    Spacer(modifier = Modifier.height(16.dp))

                    // Navigation Tabs
                    MainTab.values().forEach { tab ->
                        val isSelected = (selectedTab == tab)
                        Button(
                            onClick = { selectedTab = tab },
                            colors = ButtonDefaults.colors(
                                containerColor = if (isSelected) accentBlue else Color.Transparent,
                                focusedContainerColor = accentCyan
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp)
                        ) {
                            Text(
                                text = tab.title,
                                fontSize = 16.sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                color = if (isSelected) Color.White else themeTextPrimary
                            )
                        }
                    }
                }

                // Bottom Clock Glance
                Column {
                    val timeStr = SimpleDateFormat("h:mm a", Locale.getDefault()).format(currentTime)
                    Text(
                        text = timeStr,
                        fontSize = 24.sp,
                        fontWeight = FontWeight.Light,
                        color = themeTextPrimary
                    )
                    Text(
                        text = SimpleDateFormat("EEE, MMM d", Locale.getDefault()).format(currentTime),
                        fontSize = 12.sp,
                        color = themeTextSecondary
                    )
                }
            }

            Spacer(modifier = Modifier.width(32.dp))

            // Main Content Area
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight()
                    .background(themeSurfaceColor.copy(alpha = 0.85f), RoundedCornerShape(16.dp))
                    .padding(32.dp)
            ) {
                when (selectedTab) {
                    MainTab.ALARM -> AlarmTabScreen(
                        config = config,
                        onConfigChanged = { updated ->
                            config = updated
                            onSaveConfig(updated)
                            saveStatus = "Saved!"
                        },
                        registerDigitListener = registerDigitListener,
                        isDarkTheme = isDarkTheme
                    )

                    MainTab.AUDIO -> AudioTabScreen(
                        config = config,
                        serverAudioList = serverAudioList,
                        isLoading = isLoadingMedia,
                        isPreviewPlaying = isPreviewPlaying,
                        onSelectAudio = { url, title, isLocal ->
                            config = config.copy(
                                audioUrl = url,
                                audioTitle = title,
                                audioSourceType = if (isLocal) "local" else "online",
                                useLocalAudio = isLocal
                            )
                            onSaveConfig(config)
                        },
                        onPlayPreview = { url, isLocal ->
                            onPlayAudioPreview(url, isLocal)
                            isPreviewPlaying = true
                        },
                        onStopPreview = {
                            onStopAudioPreview()
                            isPreviewPlaying = false
                        },
                        onRefreshServer = {
                            refreshServerMedia(config.serverUrl)
                        },
                        isDarkTheme = isDarkTheme
                    )

                    MainTab.WALLPAPER -> WallpaperTabScreen(
                        config = config,
                        serverWallpaperList = serverWallpaperList,
                        isLoading = isLoadingMedia,
                        onUpdateConfig = { updated ->
                            config = updated
                            onSaveConfig(updated)
                        },
                        onRefreshServer = {
                            refreshServerMedia(config.serverUrl)
                        },
                        isDarkTheme = isDarkTheme
                    )

                    MainTab.OPTIONS -> OptionsTabScreen(
                        config = config,
                        onUpdateConfig = { updated ->
                            config = updated
                            onSaveConfig(updated)
                        },
                        onTestAlarm = {
                            onTriggerTestAlarm(config)
                        },
                        isDarkTheme = isDarkTheme
                    )
                }
            }
        }
    }
}

/* ===================================================================================
   TAB 1: ALARM (Number Pad & Arrow Key Time Picker + Arm Switch + Glance)
   =================================================================================== */
@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun AlarmTabScreen(
    config: AlarmConfig,
    onConfigChanged: (AlarmConfig) -> Unit,
    registerDigitListener: (((Int) -> Unit)?) -> Unit,
    isDarkTheme: Boolean
) {
    var activeFocusField by remember { mutableStateOf("hour") } // "hour", "minute", "ampm"
    var typedHourBuffer by remember { mutableStateOf("") }
    var typedMinuteBuffer by remember { mutableStateOf("") }

    // Register hardware remote numeric key listener
    DisposableEffect(activeFocusField, config) {
        val listener: (Int) -> Unit = { digit ->
            when (activeFocusField) {
                "hour" -> {
                    val newBuffer = (typedHourBuffer + digit).takeLast(2)
                    typedHourBuffer = newBuffer
                    val parsed = newBuffer.toIntOrNull() ?: digit
                    val clamped = parsed.coerceIn(0, 23)
                    onConfigChanged(config.copy(hour = clamped))
                }
                "minute" -> {
                    val newBuffer = (typedMinuteBuffer + digit).takeLast(2)
                    typedMinuteBuffer = newBuffer
                    val parsed = newBuffer.toIntOrNull() ?: digit
                    val clamped = parsed.coerceIn(0, 59)
                    onConfigChanged(config.copy(minute = clamped))
                }
            }
        }
        registerDigitListener(listener)
        onDispose {
            registerDigitListener(null)
        }
    }

    val display12Hour = if (config.hour % 12 == 0) 12 else config.hour % 12
    val isAm = config.hour < 12

    Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        // Title & Instruction
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f).padding(end = 16.dp)) {
                Text(
                    text = "SET WAKE TIME",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF38BDF8),
                    letterSpacing = 2.sp
                )
                Text(
                    text = "Use D-Pad arrows Up/Down to adjust, or type digits (0-9) on remote keypad",
                    fontSize = 13.sp,
                    color = if (isDarkTheme) Color(0xFF94A3B8) else Color(0xFF64748B)
                )
            }

            // Arm/Disarm Button
            Button(
                onClick = {
                    onConfigChanged(config.copy(isEnabled = !config.isEnabled))
                },
                colors = ButtonDefaults.colors(
                    containerColor = if (config.isEnabled) Color(0xFF166534) else Color(0xFF334155),
                    focusedContainerColor = if (config.isEnabled) Color(0xFF22C55E) else Color(0xFF64748B)
                ),
                shape = ButtonDefaults.shape(shape = RoundedCornerShape(12.dp)),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 24.dp, vertical = 10.dp),
                modifier = Modifier
                    .width(180.dp)
                    .height(48.dp)
            ) {
                Text(
                    text = if (config.isEnabled) "ALARM: ON" else "ALARM: OFF",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    maxLines = 1
                )
            }
        }

        // Center Digital Clock & Number Pad / Arrow Adjuster
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Hour Box (Interactive)
            TimeDigitBox(
                value = String.format("%02d", display12Hour),
                label = "HOUR",
                isFocused = (activeFocusField == "hour"),
                onFocus = { activeFocusField = "hour" },
                onIncrement = {
                    val nextHour = (config.hour + 1) % 24
                    onConfigChanged(config.copy(hour = nextHour))
                },
                onDecrement = {
                    val prevHour = if (config.hour - 1 < 0) 23 else config.hour - 1
                    onConfigChanged(config.copy(hour = prevHour))
                },
                isDarkTheme = isDarkTheme
            )

            Text(
                text = ":",
                fontSize = 80.sp,
                fontWeight = FontWeight.Light,
                color = Color(0xFF38BDF8),
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 0.dp)
            )

            // Minute Box (Interactive)
            TimeDigitBox(
                value = String.format("%02d", config.minute),
                label = "MINUTE",
                isFocused = (activeFocusField == "minute"),
                onFocus = { activeFocusField = "minute" },
                onIncrement = {
                    val nextMin = (config.minute + 1) % 60
                    onConfigChanged(config.copy(minute = nextMin))
                },
                onDecrement = {
                    val prevMin = if (config.minute - 1 < 0) 59 else config.minute - 1
                    onConfigChanged(config.copy(minute = prevMin))
                },
                isDarkTheme = isDarkTheme
            )

            Spacer(modifier = Modifier.width(28.dp))

            // AM / PM Box (Interactive)
            AmPmBox(
                isAm = isAm,
                isFocused = (activeFocusField == "ampm"),
                onFocus = { activeFocusField = "ampm" },
                onToggle = {
                    val toggledHour = if (isAm) (config.hour + 12) % 24 else (config.hour - 12 + 24) % 24
                    onConfigChanged(config.copy(hour = toggledHour))
                },
                isDarkTheme = isDarkTheme
            )
        }

        // Bottom Loaded Media Summary Pill
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    if (isDarkTheme) Color(0xFF0F172A).copy(alpha = 0.7f) else Color(0xFFE2E8F0),
                    RoundedCornerShape(12.dp)
                )
                .padding(16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = "ACTIVE AUDIO TRACK",
                    fontSize = 11.sp,
                    color = Color(0xFF38BDF8),
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp
                )
                Text(
                    text = if (config.audioSourceType == "local" || config.useLocalAudio) "Bundled Local Chime" else config.audioTitle,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium,
                    color = if (isDarkTheme) Color.White else Color(0xFF0F172A)
                )
            }

            Column {
                Text(
                    text = "ACTIVE WALLPAPER",
                    fontSize = 11.sp,
                    color = Color(0xFF38BDF8),
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp
                )
                Text(
                    text = if (config.wallpaperMode == "slideshow") "Slideshow (${config.wallpaperList.size} images)" else "Single Wallpaper",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium,
                    color = if (isDarkTheme) Color.White else Color(0xFF0F172A)
                )
            }

            Column {
                Text(
                    text = "GENTLE WAKE FADE",
                    fontSize = 11.sp,
                    color = Color(0xFF38BDF8),
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp
                )
                Text(
                    text = "${config.volumeFadeDurationSec} seconds fade-in",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium,
                    color = if (isDarkTheme) Color.White else Color(0xFF0F172A)
                )
            }
        }
    }
}

@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun TimeDigitBox(
    value: String,
    label: String,
    isFocused: Boolean,
    onFocus: () -> Unit,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
    isDarkTheme: Boolean
) {
    var hasFocus by remember { mutableStateOf(false) }

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        // Mini Up Arrow Button
        Button(
            onClick = onIncrement,
            colors = ButtonDefaults.colors(
                containerColor = Color(0xFF1E293B),
                focusedContainerColor = Color(0xFF0284C7)
            ),
            modifier = Modifier.size(width = 80.dp, height = 36.dp)
        ) {
            Text("▲", fontSize = 14.sp, color = Color.White)
        }

        // Focused Number Box with Key Event Listeners for Up/Down
        Box(
            modifier = Modifier
                .size(width = 130.dp, height = 110.dp)
                .background(
                    if (hasFocus || isFocused) Color(0xFF0284C7).copy(alpha = 0.25f)
                    else (if (isDarkTheme) Color(0xFF0F172A) else Color(0xFFE2E8F0)),
                    RoundedCornerShape(16.dp)
                )
                .border(
                    width = if (hasFocus || isFocused) 3.dp else 1.dp,
                    color = if (hasFocus || isFocused) Color(0xFF38BDF8) else Color(0xFF334155),
                    shape = RoundedCornerShape(16.dp)
                )
                .onFocusChanged {
                    hasFocus = it.isFocused
                    if (it.isFocused) onFocus()
                }
                .focusable()
                .onKeyEvent { keyEvent ->
                    if (keyEvent.type == KeyEventType.KeyDown) {
                        when (keyEvent.key) {
                            Key.DirectionUp -> {
                                onIncrement()
                                true
                            }
                            Key.DirectionDown -> {
                                onDecrement()
                                true
                            }
                            else -> false
                        }
                    } else false
                },
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = value,
                fontSize = 68.sp,
                fontWeight = FontWeight.Light,
                color = if (hasFocus || isFocused) Color(0xFF38BDF8) else (if (isDarkTheme) Color.White else Color(0xFF0F172A))
            )
        }

        // Mini Down Arrow Button
        Button(
            onClick = onDecrement,
            colors = ButtonDefaults.colors(
                containerColor = Color(0xFF1E293B),
                focusedContainerColor = Color(0xFF0284C7)
            ),
            modifier = Modifier.size(width = 80.dp, height = 36.dp)
        ) {
            Text("▼", fontSize = 14.sp, color = Color.White)
        }

        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF94A3B8),
            letterSpacing = 2.sp
        )
    }
}

@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun AmPmBox(
    isAm: Boolean,
    isFocused: Boolean,
    onFocus: () -> Unit,
    onToggle: () -> Unit,
    isDarkTheme: Boolean
) {
    var hasFocus by remember { mutableStateOf(false) }

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Spacer(modifier = Modifier.height(36.dp))

        Box(
            modifier = Modifier
                .size(width = 90.dp, height = 110.dp)
                .background(
                    if (hasFocus || isFocused) Color(0xFF0284C7).copy(alpha = 0.25f)
                    else (if (isDarkTheme) Color(0xFF0F172A) else Color(0xFFE2E8F0)),
                    RoundedCornerShape(16.dp)
                )
                .border(
                    width = if (hasFocus || isFocused) 3.dp else 1.dp,
                    color = if (hasFocus || isFocused) Color(0xFF38BDF8) else Color(0xFF334155),
                    shape = RoundedCornerShape(16.dp)
                )
                .onFocusChanged {
                    hasFocus = it.isFocused
                    if (it.isFocused) onFocus()
                }
                .clickable { onToggle() }
                .focusable()
                .onKeyEvent { keyEvent ->
                    if (keyEvent.type == KeyEventType.KeyDown) {
                        if (keyEvent.key in listOf(Key.DirectionUp, Key.DirectionDown, Key.DirectionCenter, Key.Enter)) {
                            onToggle()
                            true
                        } else false
                    } else false
                },
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = if (isAm) "AM" else "PM",
                fontSize = 34.sp,
                fontWeight = FontWeight.Bold,
                color = if (hasFocus || isFocused) Color(0xFF38BDF8) else (if (isDarkTheme) Color.White else Color(0xFF0F172A))
            )
        }

        Spacer(modifier = Modifier.height(36.dp))

        Text(
            text = "PERIOD",
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF94A3B8),
            letterSpacing = 2.sp
        )
    }
}

/* ===================================================================================
   TAB 2: AUDIO (Online / Local selection, track list, live preview)
   =================================================================================== */
@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun AudioTabScreen(
    config: AlarmConfig,
    serverAudioList: List<MediaItemDto>,
    isLoading: Boolean,
    isPreviewPlaying: Boolean,
    onSelectAudio: (String, String, Boolean) -> Unit,
    onPlayPreview: (String, Boolean) -> Unit,
    onStopPreview: () -> Unit,
    onRefreshServer: () -> Unit,
    isDarkTheme: Boolean
) {
    var sourceMode by remember { mutableStateOf(config.audioSourceType) } // "online", "local"
    var customUrlInput by remember { mutableStateOf(config.audioUrl) }

    Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        // Header & Mode Selector
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f).padding(end = 16.dp)) {
                Text(
                    text = "SELECT ALARM AUDIO",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF38BDF8),
                    letterSpacing = 2.sp
                )
                Text(
                    text = "Select a track to wake up to before arming the alarm",
                    fontSize = 13.sp,
                    color = Color(0xFF94A3B8)
                )
            }

            // Source Mode Switch
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(
                    onClick = { sourceMode = "online" },
                    shape = ButtonDefaults.shape(RoundedCornerShape(10.dp)),
                    colors = ButtonDefaults.colors(
                        containerColor = if (sourceMode == "online") Color(0xFF0284C7) else Color(0xFF1E293B),
                        focusedContainerColor = Color(0xFF38BDF8)
                    )
                ) {
                    Text("Online Server Stream")
                }

                Button(
                    onClick = { sourceMode = "local" },
                    shape = ButtonDefaults.shape(RoundedCornerShape(10.dp)),
                    colors = ButtonDefaults.colors(
                        containerColor = if (sourceMode == "local") Color(0xFF0284C7) else Color(0xFF1E293B),
                        focusedContainerColor = Color(0xFF38BDF8)
                    )
                ) {
                    Text("Local / Bundled Sound")
                }
            }
        }

        // Track List Content Area
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .padding(vertical = 16.dp)
        ) {
            if (sourceMode == "online") {
                Column(modifier = Modifier.fillMaxSize()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "SERVER MEDIA TRACKS (${serverAudioList.size} found on ${config.serverUrl})",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF38BDF8)
                        )
                        Button(onClick = onRefreshServer) {
                            Text("Refresh List")
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    if (serverAudioList.isEmpty()) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(120.dp)
                                .background(Color(0xFF0F172A), RoundedCornerShape(12.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = if (isLoading) "Loading audio tracks from server..." else "No tracks found on ${config.serverUrl}. Drop MP3/WAV into public/media/audio",
                                fontSize = 14.sp,
                                color = Color(0xFF94A3B8)
                            )
                        }
                    } else {
                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.fillMaxHeight()
                        ) {
                            items(serverAudioList) { track ->
                                val isSelected = (config.audioUrl == track.url && config.audioSourceType == "online")
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(
                                            if (isSelected) Color(0xFF0284C7).copy(alpha = 0.35f) else Color(0xFF1E293B),
                                            RoundedCornerShape(10.dp)
                                        )
                                        .border(
                                            width = if (isSelected) 2.dp else 0.dp,
                                            color = Color(0xFF38BDF8),
                                            shape = RoundedCornerShape(10.dp)
                                        )
                                        .padding(horizontal = 16.dp, vertical = 12.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = track.name,
                                            fontSize = 16.sp,
                                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                            color = if (isSelected) Color(0xFF38BDF8) else Color.White
                                        )
                                        Text(
                                            text = "${(track.size / (1024 * 1024.0)).format(2)} MB",
                                            fontSize = 12.sp,
                                            color = Color(0xFF94A3B8)
                                        )
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                        Button(
                                            onClick = {
                                                onSelectAudio(track.url, track.name, false)
                                            },
                                            colors = ButtonDefaults.colors(
                                                containerColor = if (isSelected) Color(0xFF166534) else Color(0xFF334155),
                                                focusedContainerColor = Color(0xFF22C55E)
                                            )
                                        ) {
                                            Text(if (isSelected) "SELECTED" else "SELECT")
                                        }

                                        Button(
                                            onClick = {
                                                if (isPreviewPlaying) onStopPreview() else onPlayPreview(track.url, false)
                                            }
                                        ) {
                                            Text(if (isPreviewPlaying && isSelected) "STOP" else "PREVIEW")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            } else {
                // Local audio list
                Column(
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    val isBundledSelected = (config.audioSourceType == "local" || config.useLocalAudio)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                if (isBundledSelected) Color(0xFF0284C7).copy(alpha = 0.35f) else Color(0xFF1E293B),
                                RoundedCornerShape(10.dp)
                            )
                            .border(
                                width = if (isBundledSelected) 2.dp else 0.dp,
                                color = Color(0xFF38BDF8),
                                shape = RoundedCornerShape(10.dp)
                            )
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "Bundled Morning Chime (Standalone)",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                            Text(
                                text = "Built directly into the TV app (works 100% offline without network)",
                                fontSize = 12.sp,
                                color = Color(0xFF94A3B8)
                            )
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Button(
                                onClick = {
                                    onSelectAudio("", "Bundled Morning Chime", true)
                                }
                            ) {
                                Text(if (isBundledSelected) "SELECTED" else "SELECT")
                            }

                            Button(
                                onClick = {
                                    if (isPreviewPlaying) onStopPreview() else onPlayPreview("", true)
                                }
                            ) {
                                Text(if (isPreviewPlaying && isBundledSelected) "STOP" else "PREVIEW")
                            }
                        }
                    }
                }
            }
        }

        // Active selection banner
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A), RoundedCornerShape(12.dp))
                .padding(14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "CURRENTLY SELECTED: ${if (config.audioSourceType == "local" || config.useLocalAudio) "Bundled Local Chime" else config.audioTitle}",
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF38BDF8)
            )

            if (isPreviewPlaying) {
                Button(
                    onClick = onStopPreview,
                    colors = ButtonDefaults.colors(containerColor = Color(0xFFDC2626))
                ) {
                    Text("Stop Playing Preview")
                }
            }
        }
    }
}

/* ===================================================================================
   TAB 3: WALLPAPER (Slideshow vs Single, Online vs Local, Interval)
   =================================================================================== */
@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun WallpaperTabScreen(
    config: AlarmConfig,
    serverWallpaperList: List<MediaItemDto>,
    isLoading: Boolean,
    onUpdateConfig: (AlarmConfig) -> Unit,
    onRefreshServer: () -> Unit,
    isDarkTheme: Boolean
) {
    Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        // Title & Slideshow Mode Toggle
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f).padding(end = 16.dp)) {
                Text(
                    text = "WALLPAPERS & SLIDESHOW",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF38BDF8),
                    letterSpacing = 2.sp
                )
                Text(
                    text = "Configure single image or folder slideshow before turning alarm on",
                    fontSize = 13.sp,
                    color = Color(0xFF94A3B8)
                )
            }

            // Mode Selector
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(
                    onClick = {
                        val urls = serverWallpaperList.map { it.url }
                        onUpdateConfig(
                            config.copy(
                                wallpaperMode = "slideshow",
                                wallpaperList = if (urls.isNotEmpty()) urls else config.wallpaperList
                            )
                        )
                    },
                    shape = ButtonDefaults.shape(RoundedCornerShape(10.dp)),
                    colors = ButtonDefaults.colors(
                        containerColor = if (config.wallpaperMode == "slideshow") Color(0xFF0284C7) else Color(0xFF1E293B)
                    )
                ) {
                    Text("Folder Slideshow")
                }

                Button(
                    onClick = {
                        onUpdateConfig(config.copy(wallpaperMode = "single"))
                    },
                    shape = ButtonDefaults.shape(RoundedCornerShape(10.dp)),
                    colors = ButtonDefaults.colors(
                        containerColor = if (config.wallpaperMode == "single") Color(0xFF0284C7) else Color(0xFF1E293B)
                    )
                ) {
                    Text("Single Image")
                }
            }
        }

        // Slideshow Controls & Thumbnail Grid
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .padding(vertical = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(24.dp)
        ) {
            // Left: Settings Panel for Slideshow
            Column(
                modifier = Modifier
                    .width(320.dp)
                    .fillMaxHeight()
                    .background(Color(0xFF0F172A), RoundedCornerShape(12.dp))
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = "SLIDESHOW SETTINGS",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF38BDF8),
                    letterSpacing = 1.sp
                )

                Text(
                    text = "Slide Transition Interval: ${config.wallpaperIntervalSec}s",
                    fontSize = 14.sp,
                    color = Color.White
                )

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Button(onClick = {
                        onUpdateConfig(config.copy(wallpaperIntervalSec = (config.wallpaperIntervalSec + 5).coerceAtMost(60)))
                    }) {
                        Text("+5s")
                    }
                    Button(onClick = {
                        onUpdateConfig(config.copy(wallpaperIntervalSec = (config.wallpaperIntervalSec - 5).coerceAtLeast(5)))
                    }) {
                        Text("-5s")
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))

                Text(
                    text = "Loaded Wallpapers: ${config.wallpaperList.size} images",
                    fontSize = 14.sp,
                    color = Color(0xFF94A3B8)
                )

                Button(
                    onClick = onRefreshServer,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Sync Server Wallpapers")
                }
            }

            // Right: Wallpapers Preview Grid / List
            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight()
            ) {
                Text(
                    text = "AVAILABLE WALLPAPERS (${serverWallpaperList.size} on server)",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF38BDF8)
                )
                Spacer(modifier = Modifier.height(8.dp))

                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxHeight()
                ) {
                    items(serverWallpaperList) { wall ->
                        val isSingleSelected = (config.wallpaperUrl == wall.url)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    if (isSingleSelected) Color(0xFF0284C7).copy(alpha = 0.35f) else Color(0xFF1E293B),
                                    RoundedCornerShape(8.dp)
                                )
                                .padding(10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            // Thumbnail
                            AsyncImage(
                                model = wall.url,
                                contentDescription = null,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .size(width = 80.dp, height = 45.dp)
                                    .background(Color.Black, RoundedCornerShape(4.dp))
                            )

                            Spacer(modifier = Modifier.width(12.dp))

                            Text(
                                text = wall.name,
                                fontSize = 14.sp,
                                maxLines = 1,
                                color = Color.White,
                                modifier = Modifier.weight(1f)
                            )

                            if (config.wallpaperMode == "single") {
                                Button(
                                    onClick = {
                                        onUpdateConfig(config.copy(wallpaperUrl = wall.url))
                                    }
                                ) {
                                    Text(if (isSingleSelected) "ACTIVE" else "SET AS WALLPAPER")
                                }
                            }
                        }
                    }
                }
            }
        }

        // Summary footer
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A), RoundedCornerShape(10.dp))
                .padding(14.dp)
        ) {
            Text(
                text = if (config.wallpaperMode == "slideshow") "MODE: Cycling through all ${config.wallpaperList.size} wallpapers every ${config.wallpaperIntervalSec} seconds"
                       else "MODE: Single wallpaper (${config.wallpaperUrl.substringAfterLast('/')})",
                fontSize = 14.sp,
                fontWeight = FontWeight.Medium,
                color = Color(0xFF38BDF8)
            )
        }
    }
}

/* ===================================================================================
   TAB 4: OPTIONS (Theme, App Background, Volume Fade, Test Alarm Now)
   =================================================================================== */
@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun OptionsTabScreen(
    config: AlarmConfig,
    onUpdateConfig: (AlarmConfig) -> Unit,
    onTestAlarm: () -> Unit,
    isDarkTheme: Boolean
) {
    Column(
        modifier = Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
            Text(
                text = "APP OPTIONS & AESTHETICS",
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF38BDF8),
                letterSpacing = 2.sp
            )

            // Theme Mode Selection
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "THEME MODE (LIGHT / DARK / SYSTEM)",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF94A3B8),
                    letterSpacing = 1.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    listOf("dark" to "Dark Mode", "light" to "Light Mode", "system" to "Follow System").forEach { (mode, label) ->
                        val isSelected = (config.themeMode == mode)
                        Button(
                            onClick = { onUpdateConfig(config.copy(themeMode = mode)) },
                            colors = ButtonDefaults.colors(
                                containerColor = if (isSelected) Color(0xFF0284C7) else Color(0xFF1E293B),
                                focusedContainerColor = Color(0xFF38BDF8)
                            )
                        ) {
                            Text(label)
                        }
                    }
                }
            }

            // App Background Presentation
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "APP BACKGROUND DISPLAY",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF94A3B8),
                    letterSpacing = 1.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    listOf(
                        "oled" to "OLED True Black",
                        "glass" to "Ambient Glass",
                        "slideshow" to "Live Wallpaper Slideshow"
                    ).forEach { (mode, label) ->
                        val isSelected = (config.appBackgroundMode == mode)
                        Button(
                            onClick = { onUpdateConfig(config.copy(appBackgroundMode = mode)) },
                            colors = ButtonDefaults.colors(
                                containerColor = if (isSelected) Color(0xFF0284C7) else Color(0xFF1E293B),
                                focusedContainerColor = Color(0xFF38BDF8)
                            )
                        ) {
                            Text(label)
                        }
                    }
                }
            }

            // Volume Fade Duration
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "GENTLE WAKE-UP VOLUME FADE",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF94A3B8),
                    letterSpacing = 1.sp
                )
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    listOf(10 to "10 Seconds", 30 to "30 Seconds", 60 to "60 Seconds").forEach { (sec, label) ->
                        val isSelected = (config.volumeFadeDurationSec == sec)
                        Button(
                            onClick = { onUpdateConfig(config.copy(volumeFadeDurationSec = sec)) },
                            colors = ButtonDefaults.colors(
                                containerColor = if (isSelected) Color(0xFF0284C7) else Color(0xFF1E293B),
                                focusedContainerColor = Color(0xFF38BDF8)
                            )
                        ) {
                            Text(label)
                        }
                    }
                }
            }
        }

        // Test Alarm Trigger Box
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A), RoundedCornerShape(12.dp))
                .padding(20.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f).padding(end = 16.dp)) {
                Text(
                    text = "TEST FULL ALARM EXPERIENCE",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF38BDF8)
                )
                Text(
                    text = "Launches the wake-up screen with selected music, wallpaper slideshow, and dismiss/snooze controls",
                    fontSize = 12.sp,
                    color = Color(0xFF94A3B8)
                )
            }

            Button(
                onClick = onTestAlarm,
                shape = ButtonDefaults.shape(RoundedCornerShape(10.dp)),
                colors = ButtonDefaults.colors(
                    containerColor = Color(0xFF0284C7),
                    focusedContainerColor = Color(0xFF38BDF8)
                ),
                modifier = Modifier
                    .width(200.dp)
                    .height(52.dp)
            ) {
                Text(
                    text = "TEST ALARM NOW",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
            }
        }
    }
}

// Utility extension for formatting doubles
fun Double.format(digits: Int) = String.format(Locale.getDefault(), "%.${digits}f", this)
