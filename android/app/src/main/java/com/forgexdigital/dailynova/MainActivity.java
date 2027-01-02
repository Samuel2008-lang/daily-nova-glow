package com.forgexdigital.dailynova;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.content.Intent;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DailyNovaRingtonePickerPlugin.class);
        registerPlugin(NddForegroundServicePlugin.class);
        super.onCreate(savedInstanceState);
        routeToDiagnosticsIfRequested(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        routeToDiagnosticsIfRequested(intent);
    }


    @Override
    public void onBackPressed() {
        if (getBridge() == null || getBridge().getWebView() == null) {
            super.onBackPressed();
            return;
        }
        getBridge().getWebView().evaluateJavascript("window.location.pathname", value -> {
            String route = value == null ? "/" : value.replace("\\"", "");
            if (route.isEmpty() || "/".equals(route)) {
                finish();
                return;
            }
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('dailynova:hardware-back'));",
                    null
                );
            }
        });
    }

    private void routeToDiagnosticsIfRequested(Intent intent) {
        if (intent == null || !"/__developer/diagnostics".equals(intent.getStringExtra("dailyNovaRoute"))) return;
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (getBridge() == null || getBridge().getWebView() == null) return;
            String script = "window.localStorage.setItem('dailynova_pending_route','/__developer/diagnostics');" +
                "window.dispatchEvent(new CustomEvent('dailynova:open-route',{detail:{route:'/__developer/diagnostics'}}));";
            getBridge().getWebView().evaluateJavascript(script, null);
        }, 900);
    }
}
