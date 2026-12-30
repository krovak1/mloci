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
        web = new GameView();
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        web.requestFocus();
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
    // Android may report both DOWN/UP and BUTTON_PRESS/RELEASE for one click.
    // Forward only transitions. Leave primary click, hover and touch to WebView.
    private int buttons;
    private static final int EXTRA = MotionEvent.BUTTON_SECONDARY | MotionEvent.BUTTON_TERTIARY;
    private boolean mouse(MotionEvent e) {
        if (!e.isFromSource(InputDevice.SOURCE_MOUSE) || web.getWidth() == 0 || web.getHeight() == 0)
            return false;
        int action = e.getActionMasked();
        int next = e.getButtonState() & EXTRA;
        if (action == MotionEvent.ACTION_BUTTON_PRESS) next |= e.getActionButton() & EXTRA;
        if (action == MotionEvent.ACTION_BUTTON_RELEASE) next &= ~e.getActionButton();
        if (action == MotionEvent.ACTION_CANCEL || action == MotionEvent.ACTION_UP) next = 0;
        int prev = buttons;
        buttons = next;
        boolean wheel = action == MotionEvent.ACTION_SCROLL && e.getAxisValue(MotionEvent.AXIS_VSCROLL) != 0;
        if ((prev | next) == 0 && !wheel) return false;
        if (prev != next || (next & MotionEvent.BUTTON_TERTIARY) != 0 || wheel) {
            float x = e.getX()/web.getWidth(), y = e.getY()/web.getHeight();
            float delta = wheel ? e.getAxisValue(MotionEvent.AXIS_VSCROLL) : 0;
            web.evaluateJavascript("window.mlMouse?.("+x+","+y+","+next+","+delta+","+e.getMetaState()+")", null);
        }
        return true;
    }
    private final class GameView extends WebView {
        GameView() { super(Game.this); }
        @Override public boolean dispatchTouchEvent(MotionEvent e) {
            return mouse(e) || super.dispatchTouchEvent(e);
        }
        @Override public boolean dispatchGenericMotionEvent(MotionEvent e) {
            return mouse(e) || super.dispatchGenericMotionEvent(e);
        }
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (e.isFromSource(InputDevice.SOURCE_MOUSE) && k == KeyEvent.KEYCODE_BACK) return true;
        // Handle game shortcuts before the WebView can consume them as browser commands.
        String code = null;
        if (k >= KeyEvent.KEYCODE_F1 && k <= KeyEvent.KEYCODE_F10)
            code = "F" + (1+k-KeyEvent.KEYCODE_F1);
        else if (e.isCtrlPressed() && k >= KeyEvent.KEYCODE_0 && k <= KeyEvent.KEYCODE_9)
            code = "Digit" + (k-KeyEvent.KEYCODE_0);
        else if (k == KeyEvent.KEYCODE_ESCAPE) code = "Escape";
        if (code != null && web != null && e.getAction() != KeyEvent.ACTION_MULTIPLE) {
            if (e.getRepeatCount() == 0)
                web.evaluateJavascript("window.mlKey?.('"+code+"',"+(e.getAction()==KeyEvent.ACTION_DOWN)+","+e.getMetaState()+")",null);
            return true;
        }
        return super.dispatchKeyEvent(e);
    }
    private void back() {
        web.evaluateJavascript("window.mobileBack?.()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
    @Override public void onBackPressed() { back(); }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) {
            buttons = 0;
            web.evaluateJavascript("window.mlClear?.()", null);
        }
        if (focused) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
    }
    @Override protected void onPause() {
        buttons = 0;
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
