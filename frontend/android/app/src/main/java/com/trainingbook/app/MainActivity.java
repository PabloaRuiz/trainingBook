package com.trainingbook.app;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configureSplashVideoPlayback();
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
