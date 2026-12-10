package com.shelleats.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import java.io.ByteArrayInputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * One WebView showing the bundled web build (copied into assets by
 * build-apk.ps1), served from a real https origin so localStorage works.
 *
 * nutrition.umd.edu sends no CORS headers, so the page can't fetch it directly.
 * The page asks its own origin for /umd/... instead (the same path the Vite
 * dev proxy handles) and this activity fetches the real page natively.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var web: WebView

    private val backCallback = object : OnBackPressedCallback(false) {
        override fun handleOnBackPressed() {
            if (web.canGoBack()) web.goBack() else {
                isEnabled = false
                onBackPressedDispatcher.onBackPressed()
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val loader = WebViewAssetLoader.Builder()
            .setDomain(DOMAIN)
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this)
        setContentView(web)

        web.settings.apply {
            javaScriptEnabled = true
            // localStorage: the chosen hall, filters and cached menus.
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
        }

        web.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest,
            ): WebResourceResponse? {
                val url = request.url
                if (url.host == DOMAIN && request.method == "GET" &&
                    (url.path == "/umd" || url.path?.startsWith("/umd/") == true)
                ) {
                    return fetchUmd(url)
                }
                return loader.shouldInterceptRequest(url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest,
            ): Boolean {
                if (request.url.host == DOMAIN) return false
                // Nutrition labels and other sites open in the real browser.
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                } catch (e: ActivityNotFoundException) {
                    // Nothing installed that can open it.
                }
                return true
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
                backCallback.isEnabled = view.canGoBack()
            }
        }

        onBackPressedDispatcher.addCallback(this, backCallback)

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl(START_URL)
        backCallback.isEnabled = web.canGoBack()
    }

    /**
     * Fetches the matching nutrition.umd.edu page. shouldInterceptRequest runs
     * on a WebView background thread, so blocking here is fine. A failure
     * becomes a 502, which the page shows as "Couldn't load the menu".
     */
    private fun fetchUmd(url: Uri): WebResourceResponse {
        val path = (url.encodedPath ?: "/umd").removePrefix("/umd").ifEmpty { "/" }
        val query = url.encodedQuery?.let { "?$it" } ?: ""
        return try {
            val conn = URL(UMD_ORIGIN + path + query).openConnection() as HttpURLConnection
            conn.connectTimeout = 10_000
            conn.readTimeout = 20_000
            conn.instanceFollowRedirects = true
            conn.setRequestProperty("Accept", "text/html")
            val status = conn.responseCode
            val stream = if (status >= 400) conn.errorStream ?: ByteArrayInputStream(ByteArray(0)) else conn.inputStream
            val charset = Regex("charset=([\\w-]+)", RegexOption.IGNORE_CASE)
                .find(conn.contentType ?: "")?.groupValues?.get(1) ?: "utf-8"
            WebResourceResponse(
                "text/html",
                charset,
                status,
                conn.responseMessage?.ifBlank { null } ?: "OK",
                mapOf("Cache-Control" to "no-store"),
                stream,
            )
        } catch (e: Exception) {
            WebResourceResponse(
                "text/plain",
                "utf-8",
                502,
                "Bad Gateway",
                mapOf("Cache-Control" to "no-store"),
                ByteArrayInputStream("Couldn't reach nutrition.umd.edu".toByteArray()),
            )
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        web.onPause()
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
    }

    companion object {
        private const val DOMAIN = "appassets.androidplatform.net"
        private const val START_URL = "https://$DOMAIN/index.html"
        private const val UMD_ORIGIN = "https://nutrition.umd.edu"
    }
}
