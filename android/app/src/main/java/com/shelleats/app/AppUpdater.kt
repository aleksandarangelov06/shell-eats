package com.shelleats.app

import android.content.Context
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.os.Build
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/**
 * Updates from GitHub Releases, adapted from Alek Weather's manual updater.
 * A check compares the latest release tag with the installed versionName; an
 * install downloads that release's APK, makes sure it's a newer build of this
 * app, and hands it to Android's installer (MainActivity.launchInstaller).
 */
object AppUpdater {
    private const val LATEST_RELEASE_URL =
        "https://api.github.com/repos/aleksandarangelov06/shell-eats/releases/latest"

    /** Every release APK is served from under here; nothing else is installed. */
    const val RELEASE_DOWNLOAD_PREFIX =
        "https://github.com/aleksandarangelov06/shell-eats/releases/download/"

    private const val USER_AGENT = "ShellEats-Android"

    data class Release(val version: String, val apkUrl: String?, val notes: String)

    /** Installed versionName, e.g. "0.3"; "" if it can't be read. */
    fun installedVersion(context: Context): String = try {
        context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: ""
    } catch (e: PackageManager.NameNotFoundException) {
        ""
    }

    /** The latest release: its tag without the "v", and its APK if it's one of ours. */
    fun fetchLatest(): Release {
        val release = JSONObject(httpGet(LATEST_RELEASE_URL))
        val version = release.optString("tag_name").removePrefix("v").trim()
        val apkUrl = apkAssetUrl(release)?.takeIf { it.startsWith(RELEASE_DOWNLOAD_PREFIX) }
        return Release(version, apkUrl, release.optString("body"))
    }

    /** Dotted numeric compare ("0.10" > "0.9"), tolerant of unequal segment counts. */
    fun isNewer(latest: String, current: String): Boolean {
        if (latest.isEmpty()) return false
        if (current.isEmpty()) return true
        val a = latest.split(".")
        val b = current.split(".")
        for (i in 0 until maxOf(a.size, b.size)) {
            val x = a.getOrNull(i)?.toIntOrNull() ?: 0
            val y = b.getOrNull(i)?.toIntOrNull() ?: 0
            if (x != y) return x > y
        }
        return false
    }

    /** Streams [url] into [out], reporting whole-percent progress when the size is known. */
    fun download(url: String, out: File, onProgress: ((Int) -> Unit)? = null) {
        if (!url.startsWith(RELEASE_DOWNLOAD_PREFIX)) throw IOException("Update URL not recognised")
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 15000
            readTimeout = 30000
            instanceFollowRedirects = true
            setRequestProperty("User-Agent", USER_AGENT)
        }
        try {
            if (conn.responseCode !in 200..299) throw IOException("HTTP ${conn.responseCode}")
            val total = conn.contentLength.toLong()
            var lastPct = -1
            conn.inputStream.use { input ->
                out.outputStream().use { sink ->
                    val buf = ByteArray(64 * 1024)
                    var done = 0L
                    var read = input.read(buf)
                    while (read >= 0) {
                        sink.write(buf, 0, read)
                        done += read
                        if (onProgress != null && total > 0) {
                            val pct = (done * 100 / total).toInt()
                            if (pct != lastPct) {
                                lastPct = pct
                                onProgress(pct)
                            }
                        }
                        read = input.read(buf)
                    }
                }
            }
        } finally {
            conn.disconnect()
        }
    }

    /** The file is an APK of this app with a higher versionCode than the installed one. */
    fun isNewerBuildOfUs(context: Context, apk: File): Boolean {
        val pm = context.packageManager
        val archive = pm.getPackageArchiveInfo(apk.path, 0) ?: return false
        if (archive.packageName != context.packageName) return false
        val installed = try {
            pm.getPackageInfo(context.packageName, 0)
        } catch (e: PackageManager.NameNotFoundException) {
            return false
        }
        return versionCode(archive) > versionCode(installed)
    }

    @Suppress("DEPRECATION")
    private fun versionCode(info: PackageInfo): Long =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode else info.versionCode.toLong()

    /** First .apk asset's browser_download_url, or null if the release has none. */
    private fun apkAssetUrl(release: JSONObject): String? {
        val assets = release.optJSONArray("assets") ?: return null
        for (i in 0 until assets.length()) {
            val asset = assets.optJSONObject(i) ?: continue
            if (asset.optString("name").endsWith(".apk", ignoreCase = true)) {
                return asset.optString("browser_download_url").ifEmpty { null }
            }
        }
        return null
    }

    private fun httpGet(url: String): String {
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 15000
            readTimeout = 15000
            // GitHub rejects requests without a User-Agent; the Accept pins the API version.
            setRequestProperty("User-Agent", USER_AGENT)
            setRequestProperty("Accept", "application/vnd.github+json")
        }
        try {
            if (conn.responseCode !in 200..299) throw IOException("HTTP ${conn.responseCode}")
            return conn.inputStream.bufferedReader().use { it.readText() }
        } finally {
            conn.disconnect()
        }
    }
}
