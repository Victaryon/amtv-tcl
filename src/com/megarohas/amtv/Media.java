package com.megarohas.amtv;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.webkit.WebView;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * The Android side of what plays: a MediaSession, so the system (a launcher's Now Playing widget, the remote's
 * media keys) sees the track and can pause or skip it, and PlaybackService, so the app keeps playing behind
 * other apps. The page reports the track (media.js → Bridge.media); the session's buttons go back to the page
 * as the same commands the voice remote uses (__tv.command).
 */
final class Media {
    private static final String TAG = MainActivity.TAG;
    /**
     * Paused (or at the queue's end) this long behind other apps: the app closes, and its session with it. Until then
     * the service stays. Without it Android freezes the app, and a frozen app never plays again: its player then says
     * it plays while the sound stands still, whatever is asked of it, until the app is started over.
     */
    private static final long IDLE_MS = 2 * 60 * 60_000L;
    /** On screen at that time: looked at again after this. */
    private static final long LOOK_AGAIN_MS = 10 * 60_000L;
    /** How long a command from outside keeps a hidden page awake: enough to load a song on a slow network. */
    private static final long AWAKE_MS = 20_000L;

    private final Activity activity;
    private final WebView web;
    private final MediaSession session;
    private final Handler main = new Handler(Looper.getMainLooper());
    private String artUrl = "";                               // the current song's cover, and its picture once it is in
    private Bitmap artBitmap;
    private String key = "";
    private java.util.function.Function<Bitmap, MediaMetadata> describe;
    private boolean serviceOn, released;
    private final Runnable idleStop = this::idle;
    private final Runnable hidePage = this::hidePage;

    Media(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        session = new MediaSession(activity, "amtv");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { command("play"); }
            @Override public void onPause() { command("pause"); }
            @Override public void onStop() { command("pause"); }
            @Override public void onSkipToNext() { command("next"); }
            @Override public void onSkipToPrevious() { command("prev"); }
        });
        Intent open = new Intent(activity, activity.getClass()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        session.setSessionActivity(android.app.PendingIntent.getActivity(activity, 0, open,
                android.app.PendingIntent.FLAG_IMMUTABLE | android.app.PendingIntent.FLAG_UPDATE_CURRENT));
        PlaybackService.token = session.getSessionToken();
        PlaybackService.activity = activity.getClass();
    }

    private void command(String c) {
        main.post(() -> {
            wakePage();
            web.evaluateJavascript("window.__tv&&__tv.command('" + c + "')", null);
        });
    }

    /**
     * Local change: Chromium suspends a page that has been hidden and silent for some minutes: its timers, network and
     * player stand still, so a "play" from outside was taken in and nothing sounded until the app was opened. For a
     * command the page counts as shown for a moment; once it plays, Chromium leaves it alone.
     */
    private void wakePage() {
        if (released || onScreen()) return;
        main.removeCallbacks(hidePage);
        web.dispatchWindowVisibilityChanged(View.VISIBLE);
        main.postDelayed(hidePage, AWAKE_MS);
    }

    private void hidePage() {
        if (!released && !onScreen()) web.dispatchWindowVisibilityChanged(View.GONE);
    }

    private boolean onScreen() {
        return ((MainActivity) activity).onScreen();
    }

    /** From the page: the track and MusicKit's playbackState (2 playing, 3 paused, 1/6/8/9 loading or waiting). */
    void update(String title, String artist, String album, String art, long durationMs, long positionMs, int mkState) {
        int state;
        switch (mkState) {
            case 2: state = PlaybackState.STATE_PLAYING; break;
            case 1: case 6: case 8: case 9: state = PlaybackState.STATE_BUFFERING; break;
            case 3: state = PlaybackState.STATE_PAUSED; break;
            default: state = PlaybackState.STATE_STOPPED;
        }
        boolean going = state == PlaybackState.STATE_PLAYING || state == PlaybackState.STATE_BUFFERING;
        main.post(() -> {
            String k = title + "\n" + artist + "\n" + album + "\n" + durationMs;
            if (!k.equals(key)) {
                key = k;
                // The same song can be told again with more in it (its length): it keeps its cover, in or on its way.
                boolean same = art.equals(artUrl);
                if (!same) {
                    artUrl = art;
                    artBitmap = null;
                }
                describe = bmp -> metadata(title, artist, album, durationMs, bmp);
                session.setMetadata(describe.apply(artBitmap));
                if (!same) fetchArt(art);
            }
            session.setPlaybackState(new PlaybackState.Builder()
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                            | PlaybackState.ACTION_STOP | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS)
                    .setState(state, Math.max(0, positionMs), state == PlaybackState.STATE_PLAYING ? 1f : 0f,
                            SystemClock.elapsedRealtime())
                    .build());
            if (going || state == PlaybackState.STATE_PAUSED) session.setActive(true);
            if (going) {
                main.removeCallbacks(idleStop);
                startService();
            } else {
                main.removeCallbacks(idleStop);
                if (serviceOn) main.postDelayed(idleStop, IDLE_MS);
            }
        });
    }

    private static MediaMetadata metadata(String title, String artist, String album, long durationMs, Bitmap art) {
        MediaMetadata.Builder b = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, album)
                .putString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE, artist);
        if (durationMs > 0) b.putLong(MediaMetadata.METADATA_KEY_DURATION, durationMs);
        if (art != null) b.putBitmap(MediaMetadata.METADATA_KEY_ART, art).putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
        return b.build();
    }

    /** The cover, only from Apple's image servers (https, *.mzstatic.com), at most 2 MB, never on the UI thread. */
    private void fetchArt(String url) {
        Uri u = url == null || url.isEmpty() ? null : Uri.parse(url);
        if (u == null || !"https".equals(u.getScheme()) || u.getHost() == null || !u.getHost().endsWith(".mzstatic.com")) return;
        new Thread(() -> {
            HttpURLConnection c = null;
            Bitmap got = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                if (c.getResponseCode() != 200 || c.getContentLength() > 2_000_000) return;
                Bitmap bmp;
                try (InputStream in = c.getInputStream()) { bmp = BitmapFactory.decodeStream(in); }
                if (bmp == null) return;
                got = bmp;
            } catch (Exception e) {
                Log.w(TAG, "cover: " + e.getMessage());
            } finally {
                if (c != null) c.disconnect();
                Bitmap bmp = got;
                main.post(() -> {
                    if (released || !url.equals(artUrl)) return;   // another song meanwhile
                    if (bmp == null) { artUrl = ""; return; }      // failed: asked for again the next time it is told
                    artBitmap = bmp;
                    session.setMetadata(describe.apply(bmp));
                });
            }
        }, "amtv-cover").start();
    }

    private void startService() {
        if (serviceOn) return;
        try {
            activity.startForegroundService(new Intent(activity, service()));
            serviceOn = true;
        } catch (RuntimeException e) {          // a start from the background can be refused: try at the next play
            Log.w(TAG, "playback service: " + e.getMessage());
        }
    }

    /** Nothing has played for long: closes the app, unless it's on screen. It starts afresh the next time it's opened. */
    private void idle() {
        if (released || !serviceOn) return;
        if (onScreen()) {
            main.postDelayed(idleStop, LOOK_AGAIN_MS);
            return;
        }
        Log.i(TAG, "idle: closing");
        android.webkit.CookieManager.getInstance().flush();
        release();
        activity.finishAndRemoveTask();
        android.os.Process.killProcess(android.os.Process.myPid());   // only this profile's process
    }

    private void stopService() {
        if (!serviceOn) return;
        serviceOn = false;
        activity.stopService(new Intent(activity, service()));
    }

    /** Each profile's process has its own service (the manifest puts PlaybackService2 in ":conta2", and so on). */
    private Class<?> service() {
        return ProfileActivity.SERVICE[((MainActivity) activity).slot()];
    }

    void release() {
        released = true;
        main.removeCallbacks(idleStop);
        main.removeCallbacks(hidePage);
        stopService();
        session.setActive(false);
        session.release();
        PlaybackService.token = null;
    }
}
