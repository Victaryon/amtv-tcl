package com.megarohas.amtv;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Process;
import android.text.InputType;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Local change: "Who's listening?". Each Apple account lives in its own profile: its own process and its own
 * WebView data (cookies, sign-in, cache), so they never mix. Picking a profile closes the others (its music
 * stops and its memory comes back) and opens the chosen one; picking the one already open just brings it back.
 * Only profiles with an account show, with its Apple Music name and photo (see Account). "Sign in to another
 * account" opens the first free profile, until all are taken; signing out in Settings frees one.
 * Hold OK (or press Menu) on a profile to rename it. This screen runs in its own small process, so closing either
 * profile never closes it.
 */
public final class ProfileActivity extends Activity {
    static final String PREFS = "profiles";
    /** Profile i: its activity, its playback service and its process (as the manifest names them). */
    static final Class<?>[] ACTIVITY = {MainActivity.class, Main2Activity.class, Main3Activity.class, Main4Activity.class};
    static final Class<?>[] SERVICE = {PlaybackService.class, PlaybackService2.class, PlaybackService3.class, PlaybackService4.class};
    private static final String[] PROCESS = {"com.megarohas.amtv", "com.megarohas.amtv:conta2",
            "com.megarohas.amtv:conta3", "com.megarohas.amtv:conta4"};
    private static final int INK = 0xFFF5F5F7, DIM = 0xFF98989D, FOCUS_INK = 0xFF1C1C1E;
    private static final int[] AVATAR = {0xFFFA2D48, 0xFF5E5CE6, 0xFF248A3D, 0xFFC93400};
    private int cardWidth, cardMargin;

    /** This build has no R class: strings are looked up by name (as MainActivity does). */
    static String str(Context c, String name) {
        return c.getString(c.getResources().getIdentifier(name, "string", c.getPackageName()));
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] {0xFF1C1C1E, 0xFF0B0B0D});
        root.setBackground(bg);

        TextView title = text(str(this, "profile_title"), 44, INK);
        title.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        title.setGravity(Gravity.CENTER);
        root.addView(title, new LinearLayout.LayoutParams(-2, -2));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER);
        row.setClipChildren(false);   // the focused card grows past its row
        row.setClipToPadding(false);
        root.setClipChildren(false);
        LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(-2, -2);
        rp.topMargin = dp(48);
        rp.bottomMargin = dp(40);
        root.addView(row, rp);

        int last = getSharedPreferences(PREFS, MODE_PRIVATE).getInt("last", 0);
        int free = -1, shown = 0;
        boolean[] in = new boolean[ACTIVITY.length];
        for (int i = 0; i < in.length; i++) {
            in[i] = Account.signedIn(this, i);
            if (in[i]) shown++;
            else if (free < 0) free = i;
        }
        boolean four = shown + (free >= 0 ? 1 : 0) > 3;        // four cards need a little less room each
        cardWidth = dp(four ? 190 : 220);
        cardMargin = dp(four ? 12 : 28);
        View focus = null;
        for (int i = 0; i < in.length; i++) {
            if (!in[i]) continue;
            View card = card(i);
            addCard(row, card);
            if (focus == null || i == last) focus = card;
        }
        if (free >= 0) {
            View add = addAccountCard(free);
            addCard(row, add);
            if (focus == null) focus = add;
        }
        TextView hint = text(str(this, "profile_hint"), 18, DIM);
        hint.setGravity(Gravity.CENTER);
        root.addView(hint, new LinearLayout.LayoutParams(-2, -2));
        setContentView(root);
        if (focus != null) focus.requestFocus();
    }

    private void addCard(LinearLayout row, View card) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(cardWidth, -2);
        p.leftMargin = p.rightMargin = cardMargin;
        row.addView(card, p);
    }

    private View card(int i) {
        FrameLayout avatar = avatar(AVATAR[i % AVATAR.length]);
        TextView initials = text("", 56, Color.WHITE);
        initials.setGravity(Gravity.CENTER);
        initials.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        Bitmap photo = Account.photo(this, i);
        if (photo == null) {
            avatar.addView(initials, new FrameLayout.LayoutParams(-1, -1));
        } else {
            ImageView image = new ImageView(this);
            image.setScaleType(ImageView.ScaleType.CENTER_CROP);
            image.setImageBitmap(photo);
            avatar.addView(image, new FrameLayout.LayoutParams(-1, -1));
        }
        TextView name = text("", 24, INK);
        showName(i, name, initials);
        View card = frame(avatar, name);
        card.setOnClickListener(v -> open(i));
        card.setOnLongClickListener(v -> { rename(i, name, initials); return true; });
        card.setOnKeyListener((v, code, e) -> {
            if (code == KeyEvent.KEYCODE_MENU && e.getAction() == KeyEvent.ACTION_UP) { rename(i, name, initials); return true; }
            return false;
        });
        return card;
    }

    /** "Sign in to another account": opens profile i, a free one, on Apple's sign-in. */
    private View addAccountCard(int i) {
        FrameLayout avatar = avatar(0xFF3A3A3C);
        TextView plus = text("+", 72, INK);
        plus.setGravity(Gravity.CENTER);
        plus.setTypeface(Typeface.create("sans-serif-light", Typeface.NORMAL));
        avatar.addView(plus, new FrameLayout.LayoutParams(-1, -1));
        View card = frame(avatar, text(str(this, "profile_add"), 24, INK));
        card.setOnClickListener(v -> open(i));
        return card;
    }

    private FrameLayout avatar(int color) {
        FrameLayout f = new FrameLayout(this);
        GradientDrawable circle = new GradientDrawable();
        circle.setShape(GradientDrawable.OVAL);
        circle.setColor(color);
        f.setBackground(circle);
        f.setClipToOutline(true);        // the photo is cut to the circle
        return f;
    }

    private View frame(View avatar, TextView name) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setFocusable(true);
        card.setClickable(true);
        card.setPadding(dp(12), dp(20), dp(12), dp(18));
        card.addView(avatar, new LinearLayout.LayoutParams(dp(150), dp(150)));
        name.setGravity(Gravity.CENTER);
        name.setLines(2);                // every card the same height, whatever its name
        name.setEllipsize(TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams np = new LinearLayout.LayoutParams(-1, -2);
        np.topMargin = dp(16);
        card.addView(name, np);

        GradientDrawable normal = rounded(0x00000000), focused = rounded(0xFFF5F5F7);
        card.setBackground(normal);
        card.setOnFocusChangeListener((v, has) -> {
            card.setBackground(has ? focused : normal);
            name.setTextColor(has ? FOCUS_INK : INK);
            card.animate().scaleX(has ? 1.08f : 1f).scaleY(has ? 1.08f : 1f).setDuration(180).start();
        });
        return card;
    }

    private void showName(int i, TextView name, TextView initials) {
        String n = Account.name(this, i);
        name.setText(n);
        initials.setText(initials(n));
    }

    /** "Ana Maria Souza" -> "AS", "Ana" -> "A". Whole code points: a name may start with an emoji. */
    private static String initials(String name) {
        String[] w = name.trim().split("\\s+");
        String r = first(w[0]);
        return (w.length > 1 ? r + first(w[w.length - 1]) : r).toUpperCase();
    }

    private static String first(String word) {
        return word.isEmpty() ? "" : word.substring(0, word.offsetByCodePoints(0, 1));
    }

    private void rename(int i, TextView name, TextView initials) {
        EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        input.setText(Account.name(this, i));
        input.selectAll();
        AlertDialog d = new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle(str(this, "profile_rename"))
                .setView(input)
                .setPositiveButton(android.R.string.ok, (dialog, w) -> {
                    Account.rename(this, i, input.getText().toString().trim());
                    showName(i, name, initials);
                })
                .setNegativeButton(android.R.string.cancel, null)
                .create();
        d.show();
    }

    /** Close the other profiles (if they run) and open this one. */
    private void open(int i) {
        SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
        sp.edit().putInt("last", i).commit();
        ActivityManager am = getSystemService(ActivityManager.class);
        if (am.getRunningAppProcesses() != null) {
            for (ActivityManager.RunningAppProcessInfo p : am.getRunningAppProcesses()) {
                for (int j = 0; j < PROCESS.length; j++) {
                    if (j != i && PROCESS[j].equals(p.processName) && p.uid == Process.myUid()) Process.killProcess(p.pid);
                }
            }
        }
        startActivity(new Intent(this, ACTIVITY[i]).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
        overridePendingTransition(android.R.anim.fade_in, android.R.anim.fade_out);
    }

    /** Local change: in units of a 960x540 screen (MainActivity.unit), so it fits any TV. */
    private int dp(float v) { return Math.round(v * MainActivity.unit(this)); }

    private TextView text(String value, int size, int color) {
        TextView t = new TextView(this);
        t.setText(value);
        t.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, size * MainActivity.unit(this) * MainActivity.textScale(this));
        t.setTextColor(color);
        return t;
    }

    private GradientDrawable rounded(int color) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(22));
        return g;
    }
}
