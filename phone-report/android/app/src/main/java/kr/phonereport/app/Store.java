package kr.phonereport.app;

import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;

/** 기록 저장소. 모든 값은 이 폰 안에만 있다. */
final class Store {
    private static long lastTick = -1;
    private static boolean wasHot;

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("record", Context.MODE_PRIVATE); }
    static String date(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t)); }

    static synchronized void addDrop(Context c, long when, int cm) {
        try {
            JSONArray a = new JSONArray(prefs(c).getString("drops", "[]"));
            a.put(new JSONObject().put("d", date(when)).put("cm", cm));
            prefs(c).edit().putString("drops", a.toString()).commit();
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    /** 기록이 켜져 있던 시간과 고온 시간을 더한다. 프로세스가 꺼진 동안은 더해지지 않는다. */
    static synchronized void tick(Context c, Boolean hot) {
        long now = SystemClock.elapsedRealtime();
        if (lastTick >= 0) {
            long d = now - lastTick;
            SharedPreferences p = prefs(c);
            SharedPreferences.Editor e = p.edit().putLong("recMs", p.getLong("recMs", 0) + d);
            if (wasHot) e.putLong("hotMs", p.getLong("hotMs", 0) + Math.min(d, 3_600_000L));
            e.apply();
        }
        lastTick = now;
        if (hot != null) wasHot = hot;
    }
    static synchronized void stop(Context c) { tick(c, null); lastTick = -1; wasHot = false; }
    static synchronized boolean running() { return lastTick >= 0; }

    static String json(Context c) throws JSONException, PackageManager.NameNotFoundException {
        if (running()) tick(c, null);
        SharedPreferences p = prefs(c);
        Intent b = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        int cycles = b != null && Build.VERSION.SDK_INT >= 34 ? b.getIntExtra(BatteryManager.EXTRA_CYCLE_COUNT, 0) : 0;
        long install = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).firstInstallTime;
        return new JSONObject().put("model", Build.MANUFACTURER + " " + Build.MODEL).put("install", date(install))
            .put("recDays", p.getLong("recMs", 0) / 86_400_000d)
            .put("hotHours", Math.round(p.getLong("hotMs", 0) / 360_000d) / 10d)
            .put("cycles", cycles).put("drops", new JSONArray(p.getString("drops", "[]"))).toString();
    }
}
