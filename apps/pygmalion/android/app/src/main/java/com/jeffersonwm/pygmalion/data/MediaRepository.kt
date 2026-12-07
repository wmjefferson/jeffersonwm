package com.jeffersonwm.pygmalion.data

import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.util.concurrent.TimeUnit

data class MediaItemDto(
    val name: String,
    val url: String,
    val size: Long = 0
)

class MediaRepository {

    private val client = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .build()

    private val gson = Gson()

    suspend fun fetchServerAudio(serverBaseUrl: String): List<MediaItemDto> = withContext(Dispatchers.IO) {
        val cleanBase = serverBaseUrl.trimEnd('/')
        val apiUrl = "$cleanBase/api/media/audio"
        try {
            val request = Request.Builder().url(apiUrl).build()
            client.newCall(request).execute().use { response ->
                if (response.isSuccessful) {
                    val bodyString = response.body?.string() ?: "[]"
                    val listType = object : TypeToken<List<MediaItemDto>>() {}.type
                    val list: List<MediaItemDto> = gson.fromJson(bodyString, listType) ?: emptyList()
                    return@withContext list.map { item ->
                        val absoluteUrl = if (item.url.startsWith("http")) item.url else "$cleanBase${item.url}"
                        item.copy(url = absoluteUrl)
                    }
                }
            }
        } catch (_: Exception) {
            // Offline or server not reachable
        }
        emptyList()
    }

    suspend fun fetchServerWallpapers(serverBaseUrl: String): List<MediaItemDto> = withContext(Dispatchers.IO) {
        val cleanBase = serverBaseUrl.trimEnd('/')
        val apiUrl = "$cleanBase/api/media/wallpapers"
        try {
            val request = Request.Builder().url(apiUrl).build()
            client.newCall(request).execute().use { response ->
                if (response.isSuccessful) {
                    val bodyString = response.body?.string() ?: "[]"
                    val listType = object : TypeToken<List<MediaItemDto>>() {}.type
                    val list: List<MediaItemDto> = gson.fromJson(bodyString, listType) ?: emptyList()
                    return@withContext list.map { item ->
                        val absoluteUrl = if (item.url.startsWith("http")) item.url else "$cleanBase${item.url}"
                        item.copy(url = absoluteUrl)
                    }
                }
            }
        } catch (_: Exception) {
            // Offline or server not reachable
        }
        emptyList()
    }

    suspend fun scanLocalWallpapers(folderPath: String): List<String> = withContext(Dispatchers.IO) {
        try {
            val folder = File(folderPath)
            if (folder.exists() && folder.isDirectory) {
                return@withContext folder.listFiles { file ->
                    val ext = file.extension.lowercase()
                    ext in listOf("jpg", "jpeg", "png", "webp", "bmp")
                }?.map { it.absolutePath }?.sorted() ?: emptyList()
            }
        } catch (_: Exception) {
        }
        emptyList()
    }

    suspend fun scanLocalAudio(folderPath: String): List<String> = withContext(Dispatchers.IO) {
        try {
            val folder = File(folderPath)
            if (folder.exists() && folder.isDirectory) {
                return@withContext folder.listFiles { file ->
                    val ext = file.extension.lowercase()
                    ext in listOf("mp3", "wav", "m4a", "aac", "ogg", "flac")
                }?.map { it.absolutePath }?.sorted() ?: emptyList()
            }
        } catch (_: Exception) {
        }
        emptyList()
    }
}
