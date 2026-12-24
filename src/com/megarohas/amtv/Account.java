package com.megarohas.amtv;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.AtomicFile;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Local change: what "Who's listening?" shows for profile i: the Apple Music name and photo, kept in the app's own
 * files. Files, not SharedPreferences: the profile's process writes them and the ":perfis" process reads them, and
 * SharedPreferences are cached per process. No tokens or cookies here; those stay in each profile's WebView data.
 *   account{i}.json  {"in":bool,"name":…,"art":photo url}   written by the profile's process
 *   avatar{i}.png    the photo                              written by the profile's process
 *   custom{i}.json   {"name":…}                             a name typed by the user, written by ":perfis"
 */
final class Account {
    private static final String TAG = MainActivity.TAG;

    private Account() {}

    private static AtomicFile info(Context c, int i) {
        return new AtomicFile(new File(c.getFilesDir(), "account" + i + ".json"));
    }

    private static AtomicFile photoFile(Context c, int i) {
        return new AtomicFile(new File(c.getFilesDir(), "avatar" + i + ".png"));
    }

    private static AtomicFile customFile(Context c, int i) {
        return new AtomicFile(new File(c.getFilesDir(), "custom" + i + ".json"));
    }

    private static JSONObject read(AtomicFile f) {
        try {
            return new JSONObject(new String(f.readFully(), StandardCharsets.UTF_8));
        } catch (IOException | JSONException e) {
            return null;
        }
    }

    private static void write(AtomicFile f, byte[] data) {
        FileOutputStream out = null;
        try {
            out = f.startWrite();
            out.write(data);
            f.finishWrite(out);
        } catch (IOException e) {
            if (out != null) f.failWrite(out);
            Log.w(TAG, "profile file: " + e.getMessage());
        }
    }

    /** A profile with an account. The first one counts until it signs out: its sign-in is older than these files. */
    static boolean signedIn(Context c, int i) {
        JSONObject o = read(info(c, i));
        return o == null ? i == 0 : o.optBoolean("in");
    }

    /** The name in the Apple Music profile, or "". */
    private static String appleName(Context c, int i) {
        JSONObject o = read(info(c, i));
        return o == null ? "" : o.optString("name");
    }

    /** A name typed here wins, then Apple's, then "Profile N". */
    static String name(Context c, int i) {
        JSONObject custom = read(customFile(c, i));
        String v = custom == null ? "" : custom.optString("name");
        if (v.isEmpty()) v = appleName(c, i);
        return v.isEmpty() ? ProfileActivity.str(c, "profile_" + (i + 1)) : v;
    }

    /** "" (or Apple's own name) goes back to following Apple's. */
    static void rename(Context c, int i, String name) {
        if (name.isEmpty() || name.equals(appleName(c, i))) {
            customFile(c, i).delete();
            return;
        }
        try {
            write(customFile(c, i), new JSONObject().put("name", name).toString().getBytes(StandardCharsets.UTF_8));
        } catch (JSONException e) {
            Log.w(TAG, "profile name: " + e.getMessage());
        }
    }

    static Bitmap photo(Context c, int i) {
        try {
            byte[] b = photoFile(c, i).readFully();
            return BitmapFactory.decodeByteArray(b, 0, b.length);
        } catch (IOException e) {
            return null;
        }
    }

    /**
     * Profile i is signed in. known: Apple answered, so name and art ("" = none) are today's; otherwise what was
     * kept stays. Called off the UI thread (JavaScript bridge).
     */
    static synchronized void update(Context c, int i, boolean known, String name, String art) {
        JSONObject old = read(info(c, i));
        boolean wasIn = old != null && old.optBoolean("in");
        if (!known) {
            if (!wasIn) save(c, i, true, "", "");
            return;
        }
        String had = wasIn ? old.optString("art") : "";
        save(c, i, true, name, art.equals(had) ? had : "");    // a new url is kept only once its photo is
        if (art.isEmpty()) photoFile(c, i).delete();
        else if (!art.equals(had)) fetch(c, i, name, art);
    }

    /** Signed out (or another account is coming in): nothing of the old one stays on the card. */
    static synchronized void clear(Context c, int i) {
        save(c, i, false, "", "");
        photoFile(c, i).delete();
        customFile(c, i).delete();
    }

    private static void save(Context c, int i, boolean in, String name, String art) {
        try {
            write(info(c, i), new JSONObject().put("in", in).put("name", name).put("art", art)
                    .toString().getBytes(StandardCharsets.UTF_8));
        } catch (JSONException e) {
            Log.w(TAG, "profile: " + e.getMessage());
        }
    }

    /**
     * The photo, only from Apple's image servers (https, *.mzstatic.com), at most 2 MB. Until it arrives the old one
     * stays; a failure is tried again the next time the profile opens.
     */
    private static void fetch(Context c, int i, String name, String art) {
        Uri u = Uri.parse(art);
        if (!"https".equals(u.getScheme()) || u.getHost() == null || !u.getHost().endsWith(".mzstatic.com")) {
            Log.w(TAG, "profile photo: not from Apple's image servers: " + u.getHost());
            return;
        }
        new Thread(() -> {
            HttpURLConnection h = null;
            try {
                h = (HttpURLConnection) new URL(art).openConnection();
                h.setInstanceFollowRedirects(false);
                h.setConnectTimeout(8000);
                h.setReadTimeout(8000);
                if (h.getResponseCode() != 200 || h.getContentLength() > 2_000_000) {
                    Log.w(TAG, "profile photo: HTTP " + h.getResponseCode() + ", " + h.getContentLength() + " bytes");
                    return;
                }
                Bitmap bmp;
                try (InputStream in = h.getInputStream()) {
                    bmp = BitmapFactory.decodeStream(in);
                }
                if (bmp == null) return;
                ByteArrayOutputStream png = new ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.PNG, 100, png);
                synchronized (Account.class) {
                    JSONObject now = read(info(c, i));          // signed out or changed meanwhile: drop it
                    if (now == null || !now.optBoolean("in") || !name.equals(now.optString("name"))) return;
                    write(photoFile(c, i), png.toByteArray());
                    save(c, i, true, name, art);
                }
            } catch (Exception e) {
                Log.w(TAG, "profile photo: " + e.getMessage());
            } finally {
                if (h != null) h.disconnect();
            }
        }, "amtv-photo").start();
    }
}
