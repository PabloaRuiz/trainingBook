package com.trainingbook.app;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        ensureFirebaseApp();
        super.onCreate(savedInstanceState);
        configureSplashVideoPlayback();
    }

    private void ensureFirebaseApp() {
        if (!FirebaseApp.getApps(this).isEmpty()) return;

        try {
            FirebaseApp.initializeApp(this);
        } catch (Exception ignored) {
            // Sem google-services.json o plugin de Auth ainda precisa de um app Firebase para carregar.
        }

        if (!FirebaseApp.getApps(this).isEmpty()) return;

        FirebaseOptions options = new FirebaseOptions.Builder()
            .setApplicationId("1:0:android:trainingbook")
            .setApiKey("trainingbook-unconfigured")
            .setProjectId("trainingbook-unconfigured")
            .build();
        FirebaseApp.initializeApp(this, options);
    }

    private void configureSplashVideoPlayback() {
        Bridge bridge = getBridge();
        if (bridge == null) return;

        WebView webView = bridge.getWebView();
        if (webView == null) return;

        webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
        webView.setWebChromeClient(new SplashWebChromeClient(bridge));
    }

    private static final class SplashWebChromeClient extends BridgeWebChromeClient {

        SplashWebChromeClient(Bridge bridge) {
            super(bridge);
        }

        @Override
        public Bitmap getDefaultVideoPoster() {
            Bitmap poster = Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
            poster.eraseColor(Color.BLACK);
            return poster;
        }
    }
}
