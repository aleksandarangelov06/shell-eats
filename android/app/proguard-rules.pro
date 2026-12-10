# JS bridges are only called by name from the page; R8 would strip them.
-keep class com.shelleats.app.MainActivity$Updater { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
