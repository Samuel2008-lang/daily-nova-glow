package com.forgexdigital.dailynova;

import android.content.Intent;
import android.media.RingtoneManager;
import android.net.Uri;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DailyNovaRingtonePicker")
public class DailyNovaRingtonePickerPlugin extends Plugin {

    @PluginMethod
    public void pick(PluginCall call) {
        Intent intent = new Intent(RingtoneManager.ACTION_RINGTONE_PICKER);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALL);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE,
            call.getString("title", "Choose a reminder sound"));
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false);
        startActivityForResult(call, intent, "handleRingtonePickerResult");
    }

    @PluginMethod
    public void pickAudioFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("audio/*");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "handleAudioFileResult");
    }

    @ActivityCallback
    private void handleAudioFileResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != android.app.Activity.RESULT_OK) {
            call.reject("Audio selection was cancelled.");
            return;
        }

        Intent data = result.getData();
        Uri selected = data == null ? null :
            (Uri) data.getParcelableExtra(Intent.EXTRA_STREAM);
        if (selected == null && data != null) selected = data.getData();
        if (selected == null) {
            call.reject("The selected audio file did not provide a readable URI.");
            return;
        }

        int grantedFlags = data.getFlags();
        int readFlag = Intent.FLAG_GRANT_READ_URI_PERMISSION;
        int persistableFlag = Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION;
        if ((grantedFlags & readFlag) == 0 || (grantedFlags & persistableFlag) == 0) {
            call.reject("The selected audio provider did not grant persistent read access. Choose a file from a provider that supports document access.");
            return;
        }

        try {
            getContext().getContentResolver().takePersistableUriPermission(selected, readFlag);
            try (java.io.InputStream stream = getContext().getContentResolver().openInputStream(selected)) {
                if (stream == null) {
                    call.reject("The selected audio file could not be opened.");
                    return;
                }
            }
        } catch (Exception error) {
            call.reject("Daily Nova could not retain access to the selected audio file. Choose another file or provider.", error);
            return;
        }

        JSObject response = new JSObject();
        response.put("uri", selected.toString());
        call.resolve(response);
    }

    @ActivityCallback
    private void handleRingtonePickerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != android.app.Activity.RESULT_OK) {
            call.reject("Sound selection was cancelled.");
            return;
        }

        Intent data = result.getData();
        Uri selected = data == null ? null :
            (Uri) data.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
        JSObject response = new JSObject();
        response.put("uri", selected == null ? null : selected.toString());
        call.resolve(response);
    }
}
