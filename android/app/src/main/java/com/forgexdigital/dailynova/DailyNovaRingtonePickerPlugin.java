package com.forgexdigital.dailynova;

import android.content.Intent;
import android.media.RingtoneManager;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.provider.Settings;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DailyNovaRingtonePicker")
public class DailyNovaRingtonePickerPlugin extends Plugin {

    private MediaPlayer previewPlayer;
    private PluginCall previewCall;

    @PluginMethod
    public void preview(PluginCall call) {
        String uriValue = call.getString("uri");
        if (uriValue == null || uriValue.trim().isEmpty()) {
            call.reject("A reminder sound URI is required.");
            return;
        }
        stopPreviewPlayer();
        MediaPlayer player = new MediaPlayer();
        previewPlayer = player;
        previewCall = call;
        try {
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
            player.setDataSource(getContext(), Uri.parse(uriValue));
            player.setOnPreparedListener(prepared -> {
                if (previewPlayer != prepared) {
                    if (previewCall == call) previewCall = null;
                    call.resolve();
                    return;
                }
                prepared.start();
                if (previewCall == call) previewCall = null;
                call.resolve();
            });
            player.setOnCompletionListener(completed -> {
                if (previewPlayer == completed) {
                    completed.release();
                    previewPlayer = null;
                }
            });
            player.setOnErrorListener((failed, what, extra) -> {
                if (previewPlayer == failed) previewPlayer = null;
                if (previewCall == call) previewCall = null;
                failed.release();
                call.reject("The selected reminder sound could not be previewed.");
                return true;
            });
            player.prepareAsync();
        } catch (Exception error) {
            if (previewCall == call) previewCall = null;
            stopPreviewPlayer();
            call.reject("The selected reminder sound could not be previewed.", error);
        }
    }

    @PluginMethod
    public void stopPreview(PluginCall call) {
        stopPreviewPlayer();
        call.resolve();
    }

    private synchronized void stopPreviewPlayer() {
        MediaPlayer current = previewPlayer;
        previewPlayer = null;
        PluginCall pendingCall = previewCall;
        previewCall = null;
        if (pendingCall != null) pendingCall.resolve();
        if (current != null) {
            try {
                if (current.isPlaying()) current.stop();
            } catch (IllegalStateException ignored) {}
            current.release();
        }
    }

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
        Uri selected = data == null ? null : data.getData();
        if (selected == null) {
            call.reject("The selected audio file did not provide a readable URI.");
            return;
        }
        resolveCopiedAudio(call, selected);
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
        if (selected != null) {
            if (selected.equals(Settings.System.DEFAULT_NOTIFICATION_URI)) {
                selected = RingtoneManager.getActualDefaultRingtoneUri(getContext(), RingtoneManager.TYPE_NOTIFICATION);
            } else if (selected.equals(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))) {
                selected = RingtoneManager.getActualDefaultRingtoneUri(getContext(), RingtoneManager.TYPE_RINGTONE);
            } else if (selected.equals(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM))) {
                selected = RingtoneManager.getActualDefaultRingtoneUri(getContext(), RingtoneManager.TYPE_ALARM);
            }
        }
        if (selected == null) {
            JSObject response = new JSObject();
            response.put("uri", null);
            call.resolve(response);
            return;
        }
        resolveCopiedAudio(call, selected);
    }

    private void resolveCopiedAudio(PluginCall call, Uri source) {
        java.io.File target = null;
        try {
            String mimeType = getContext().getContentResolver().getType(source);
            String extension = android.webkit.MimeTypeMap.getSingleton()
                .getExtensionFromMimeType(mimeType);
            if (extension == null || extension.isEmpty()) extension = "audio";

            java.io.File directory = new java.io.File(getContext().getFilesDir(), "reminder-sounds");
            if (!directory.exists() && !directory.mkdirs()) {
                throw new java.io.IOException("Could not create the reminder sound directory.");
            }
            target = new java.io.File(directory, "sound-" + java.util.UUID.randomUUID() + "." + extension);

            try (java.io.InputStream input = getContext().getContentResolver().openInputStream(source);
                 java.io.OutputStream output = new java.io.FileOutputStream(target)) {
                if (input == null) throw new java.io.IOException("The selected audio could not be opened.");
                byte[] buffer = new byte[8192];
                int read;
                long total = 0L;
                while ((read = input.read(buffer)) != -1) {
                    total += read;
                    if (total > 25L * 1024L * 1024L) {
                        throw new java.io.IOException("Choose an audio file smaller than 25 MB.");
                    }
                    output.write(buffer, 0, read);
                }
                if (total == 0L) throw new java.io.IOException("The selected audio file is empty.");
            }

            Uri stableUri = androidx.core.content.FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                target
            );
            getContext().grantUriPermission("com.android.systemui", stableUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            android.content.SharedPreferences preferences = getContext().getSharedPreferences("dailynova_reminder_sounds", android.content.Context.MODE_PRIVATE);
            java.util.Set<String> savedUris = new java.util.HashSet<>(preferences.getStringSet("uris", java.util.Collections.emptySet()));
            savedUris.add(stableUri.toString());
            preferences.edit().putStringSet("uris", savedUris).apply();
            JSObject response = new JSObject();
            response.put("uri", stableUri.toString());
            call.resolve(response);
        } catch (Exception error) {
            if (target != null && target.exists()) target.delete();
            call.reject("Daily Nova could not import that audio file. Choose another audio file.", error);
        }
    }
}
