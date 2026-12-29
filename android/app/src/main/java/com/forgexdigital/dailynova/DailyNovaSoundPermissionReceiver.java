package com.forgexdigital.dailynova;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import java.util.Collections;
import java.util.Set;

/** Re-grants System UI access to app-owned reminder sounds after device restart or app replacement. */
public class DailyNovaSoundPermissionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent == null ? null : intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }

        Set<String> savedUris = context
            .getSharedPreferences("dailynova_reminder_sounds", Context.MODE_PRIVATE)
            .getStringSet("uris", Collections.emptySet());
        for (String value : savedUris) {
            try {
                context.grantUriPermission(
                    "com.android.systemui",
                    Uri.parse(value),
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                );
            } catch (RuntimeException ignored) {
                // A missing/removed sound must not prevent the device from booting.
            }
        }
    }
}
