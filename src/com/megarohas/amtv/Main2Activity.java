package com.megarohas.amtv;

import android.os.Bundle;
import android.util.Log;
import android.webkit.WebView;

/**
 * Local change: the second profile, and through Main3Activity and Main4Activity the others. The same app in its
 * own process (":conta2" and so on, see the manifest) with its own
 * WebView data directory and its own settings, so its Apple sign-in never meets the first one's.
 */
public class Main2Activity extends MainActivity {
    @Override
    protected void onCreate(Bundle state) {
        try {
            WebView.setDataDirectorySuffix("conta" + (slot() + 1));   // before any WebView in this process
        } catch (IllegalStateException e) {               // recreated in a process that already has it
            Log.i(TAG, "data directory already set");
        }
        super.onCreate(state);
    }

    @Override
    int slot() {
        return 1;
    }

    @Override
    final String prefsName() {
        return "amtv-conta" + (slot() + 1);
    }
}
