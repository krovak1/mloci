package cz.krovak1.mloci;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import android.window.OnBackInvokedDispatcher;
import java.io.*;

public class Game extends Activity {
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private WebView web;

    private static String mime(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "js": return "application/javascript";
            case "css": return "text/css";
            case "html": return "text/html";
            case "json": return "application/json";
            case "woff2": return "font/woff2";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "mp3": return "audio/mpeg";
            case "ogg": return "audio/ogg";
            default: return "application/octet-stream";
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                return !r.getUrl().toString().equals(ROOT + "index.html");
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                String path = r.getUrl().getPath();
                if (r.getUrl().toString().startsWith(ROOT) && path != null && !path.contains("..")) {
                    try {
                        return new WebResourceResponse(mime(path), null, getAssets().open(path.substring(1)));
                    } catch (IOException missing) { /* return 404 */ }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Missing", null, null);
            }
        });
        if (android.os.Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        web.loadUrl(ROOT + "index.html");
    }
    private void back() {
        web.evaluateJavascript("window.mobileBack?.()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
    @Override public void onBackPressed() { back(); }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
    }
    @Override protected void onPause() {
        web.evaluateJavascript("window.mobilePause?.()", null);
        web.onPause();
        web.pauseTimers();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        web.resumeTimers();
        web.onResume();
    }
    @Override protected void onDestroy() {
        ((ViewGroup)web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
