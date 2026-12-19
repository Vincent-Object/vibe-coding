package com.yunwan.bus.tv;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;

import android.net.Uri;
import java.io.*;


public class BusActivity extends Activity {
    private WebView web;
    private static final String HOST = "bus.invalid";
    private static final String HOME = "https://" + HOST + "/index.html";
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        web.setSystemUiVisibility(5894);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri uri = req.getUrl();
                String path = uri.getPath();
                if (HOST.equals(uri.getHost()) && path != null && path.matches("/[A-Za-z0-9_.-]+")) {
                    String file = path.substring(1);
                    String mime = file.endsWith(".html") ? "text/html" : file.endsWith(".css") ? "text/css" :
                        file.endsWith(".wav") ? "audio/wav" : file.endsWith(".svg") ? "image/svg+xml" : "application/javascript";
                    try { return new WebResourceResponse(mime, "UTF-8", getAssets().open(file)); }
                    catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        web.loadUrl(HOME);
        web.requestFocus();
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.tvBack ? tvBack() : false", new ValueCallback<String>() { public void onReceiveValue(String value) {
            if ("true".equals(value)) return;
            if (!HOME.equals(web.getUrl())) web.loadUrl(HOME);
            else finish(); }
        });
    }
    @Override protected void onPause() { super.onPause(); web.onPause(); web.pauseTimers(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); web.resumeTimers(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}

