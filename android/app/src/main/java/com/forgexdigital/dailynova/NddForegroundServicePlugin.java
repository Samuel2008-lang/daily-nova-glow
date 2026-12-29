package com.forgexdigital.dailynova;

import android.content.Intent;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NddForegroundService")
public class NddForegroundServicePlugin extends Plugin {
    @PluginMethod
    public void startOrUpdate(PluginCall call) {
        String status = call.getString("status", "Continuous diagnostics are running.");
        Intent intent = new Intent(getContext(), NddForegroundService.class);
        intent.setAction(NddForegroundService.ACTION_UPDATE);
        intent.putExtra(NddForegroundService.EXTRA_STATUS, status);
        try {
            ContextCompat.startForegroundService(getContext(), intent);
            JSObject result = new JSObject();
            result.put("started", true);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not start the diagnostics foreground service.", error);
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        try {
            Intent intent = new Intent(getContext(), NddForegroundService.class);
            getContext().stopService(intent);
            JSObject result = new JSObject();
            result.put("stopped", true);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not stop the diagnostics foreground service.", error);
        }
    }
}
