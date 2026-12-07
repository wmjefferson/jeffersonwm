package com.jeffersonwm.pygmalion.data

import android.content.Context
import android.content.SharedPreferences
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

data class AlarmConfig(
    val hour: Int = 7,
    val minute: Int = 0,
    val isEnabled: Boolean = false,
    val serverUrl: String = "http://10.0.2.2:8055",

    // Audio settings
    val audioSourceType: String = "online", // "online" or "local"
    val audioUrl: String = "http://10.0.2.2:8055/media/audio/08%20-%20Love%20It.mp3",
    val audioTitle: String = "08 - Love It.mp3",
    val useLocalAudio: Boolean = false,

    // Wallpaper settings
    val wallpaperMode: String = "slideshow", // "single" or "slideshow"
    val wallpaperSourceType: String = "online", // "online" or "local"
    val wallpaperUrl: String = "",
    val wallpaperLocalFolder: String = "/storage/emulated/0/Pictures",
    val wallpaperIntervalSec: Int = 12,
    val wallpaperList: List<String> = emptyList(),

    // Options & Aesthetics
    val themeMode: String = "dark", // "dark", "light", "system"
    val appBackgroundMode: String = "glass", // "oled", "glass", "slideshow"
    val volumeFadeDurationSec: Int = 30
)

class AlarmPreferences(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("pygmalion_prefs", Context.MODE_PRIVATE)
    private val gson = Gson()

    fun getAlarmConfig(): AlarmConfig {
        val wallpaperListJson = prefs.getString(KEY_WALLPAPER_LIST, "[]") ?: "[]"
        val listType = object : TypeToken<List<String>>() {}.type
        val wallpaperList: List<String> = try {
            gson.fromJson(wallpaperListJson, listType) ?: emptyList()
        } catch (_: Exception) {
            emptyList()
        }

        return AlarmConfig(
            hour = prefs.getInt(KEY_HOUR, 7),
            minute = prefs.getInt(KEY_MINUTE, 0),
            isEnabled = prefs.getBoolean(KEY_ENABLED, false),
            serverUrl = prefs.getString(KEY_SERVER_URL, "http://10.0.2.2:8055") ?: "http://10.0.2.2:8055",

            audioSourceType = prefs.getString(KEY_AUDIO_SOURCE, "online") ?: "online",
            audioUrl = prefs.getString(KEY_AUDIO_URL, "http://10.0.2.2:8055/media/audio/08%20-%20Love%20It.mp3") ?: "",
            audioTitle = prefs.getString(KEY_AUDIO_TITLE, "08 - Love It.mp3") ?: "08 - Love It.mp3",
            useLocalAudio = prefs.getBoolean(KEY_USE_LOCAL, false),

            wallpaperMode = prefs.getString(KEY_WALLPAPER_MODE, "slideshow") ?: "slideshow",
            wallpaperSourceType = prefs.getString(KEY_WALLPAPER_SOURCE, "online") ?: "online",
            wallpaperUrl = prefs.getString(KEY_WALLPAPER_URL, "") ?: "",
            wallpaperLocalFolder = prefs.getString(KEY_WALLPAPER_LOCAL_FOLDER, "/storage/emulated/0/Pictures") ?: "/storage/emulated/0/Pictures",
            wallpaperIntervalSec = prefs.getInt(KEY_WALLPAPER_INTERVAL, 12),
            wallpaperList = wallpaperList,

            themeMode = prefs.getString(KEY_THEME_MODE, "dark") ?: "dark",
            appBackgroundMode = prefs.getString(KEY_BG_MODE, "glass") ?: "glass",
            volumeFadeDurationSec = prefs.getInt(KEY_FADE_SEC, 30)
        )
    }

    fun saveAlarmConfig(config: AlarmConfig) {
        val wallpaperListJson = gson.toJson(config.wallpaperList)
        prefs.edit()
            .putInt(KEY_HOUR, config.hour)
            .putInt(KEY_MINUTE, config.minute)
            .putBoolean(KEY_ENABLED, config.isEnabled)
            .putString(KEY_SERVER_URL, config.serverUrl)

            .putString(KEY_AUDIO_SOURCE, config.audioSourceType)
            .putString(KEY_AUDIO_URL, config.audioUrl)
            .putString(KEY_AUDIO_TITLE, config.audioTitle)
            .putBoolean(KEY_USE_LOCAL, config.useLocalAudio)

            .putString(KEY_WALLPAPER_MODE, config.wallpaperMode)
            .putString(KEY_WALLPAPER_SOURCE, config.wallpaperSourceType)
            .putString(KEY_WALLPAPER_URL, config.wallpaperUrl)
            .putString(KEY_WALLPAPER_LOCAL_FOLDER, config.wallpaperLocalFolder)
            .putInt(KEY_WALLPAPER_INTERVAL, config.wallpaperIntervalSec)
            .putString(KEY_WALLPAPER_LIST, wallpaperListJson)

            .putString(KEY_THEME_MODE, config.themeMode)
            .putString(KEY_BG_MODE, config.appBackgroundMode)
            .putInt(KEY_FADE_SEC, config.volumeFadeDurationSec)
            .apply()
    }

    companion object {
        private const val KEY_HOUR = "key_hour"
        private const val KEY_MINUTE = "key_minute"
        private const val KEY_ENABLED = "key_enabled"
        private const val KEY_SERVER_URL = "key_server_url"

        private const val KEY_AUDIO_SOURCE = "key_audio_source"
        private const val KEY_AUDIO_URL = "key_audio_url"
        private const val KEY_AUDIO_TITLE = "key_audio_title"
        private const val KEY_USE_LOCAL = "key_use_local"

        private const val KEY_WALLPAPER_MODE = "key_wallpaper_mode"
        private const val KEY_WALLPAPER_SOURCE = "key_wallpaper_source"
        private const val KEY_WALLPAPER_URL = "key_wallpaper_url"
        private const val KEY_WALLPAPER_LOCAL_FOLDER = "key_wallpaper_local_folder"
        private const val KEY_WALLPAPER_INTERVAL = "key_wallpaper_interval"
        private const val KEY_WALLPAPER_LIST = "key_wallpaper_list"

        private const val KEY_THEME_MODE = "key_theme_mode"
        private const val KEY_BG_MODE = "key_bg_mode"
        private const val KEY_FADE_SEC = "key_fade_sec"
    }
}
