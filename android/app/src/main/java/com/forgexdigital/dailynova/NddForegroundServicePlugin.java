package com.forgexdigital.dailynova;

import android.content.Intent;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Capacitor bridge for the persistent NDD foreground notification. */
@CapacitorPlugin(name = "NddForegroundService")
public class NddForegroundServicePlugin extends Plugin {
    @PluginMethod
    public void startOrUpdate(PluginCall call) {
        String status = call.getString("status", "Continuous NDD testing is active.");
        Intent intent = new Intent(getContext(), NddForegroundService.class);
        intent.setAction(NddForegroundService.ACTION_UPDATE);
        intent.putExtra(NddForegroundService.EXTRA_STATUS, status);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(getContext(), intent);
            } else {
                getContext().startService(intent);
            }
            JSObject result = new JSObject();
            result.put("started", true);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Daily Nova could not start the diagnostics foreground service.", error);
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Intent intent = new Intent(getContext(), NddForegroundService.class);
        intent.setAction(NddForegroundService.ACTION_STOP);
        try {
            getContext().startService(intent);
            JSObject result = new JSObject();
            result.put("stopped", true);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Daily Nova could not stop the diagnostics foreground service.", error);
        }
    }
}