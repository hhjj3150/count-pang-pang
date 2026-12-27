package kr.phonereport.app;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.hardware.*;
import android.os.*;

/** 낙하와 배터리 온도를 계속 기록하는 서비스 */
public class RecordService extends Service implements SensorEventListener {
    private final DropDetector detector = new DropDetector();
    private SensorManager sensors;
    private HandlerThread thread;
    private final BroadcastReceiver battery = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            Store.tick(c, i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) >= 450);   // 0.1도 단위
        }
    };

    static void start(Context c) { c.startForegroundService(new Intent(c, RecordService.class)); }

    @Override public void onCreate() {
        super.onCreate();
        getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel("record", "기록 중 표시", NotificationManager.IMPORTANCE_LOW));
        Notification n = new Notification.Builder(this, "record").setSmallIcon(R.drawable.icon)
            .setContentTitle("폰 상태를 기록하고 있습니다").setOngoing(true)
            .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE)).build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(1, n);

        sensors = getSystemService(SensorManager.class);
        // 화면이 꺼져 폰이 잠들어도 깨워 주는 센서가 있으면 그것을 쓴다. 없으면 잠든 동안의 낙하는 놓칠 수 있다.
        Sensor s = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER, true);
        if (s == null) s = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        thread = new HandlerThread("drops");
        thread.start();
        boolean on = s != null && sensors.registerListener(this, s, 20_000, 5_000_000, new Handler(thread.getLooper()));
        if (!on) { stopSelf(); return; }                 // 센서가 없으면 기록한 척하지 않는다
        Store.tick(this, null);
        registerReceiver(battery, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        receiving = true;
    }
    private boolean receiving;

    @Override public int onStartCommand(Intent i, int f, int id) { return START_STICKY; }
    @Override public IBinder onBind(Intent i) { return null; }
    @Override public void onAccuracyChanged(Sensor s, int a) { }

    @Override public void onSensorChanged(SensorEvent e) {
        int cm = detector.feed(e.timestamp, e.values[0], e.values[1], e.values[2]);
        if (cm > 0) Store.addDrop(this, System.currentTimeMillis(), cm);
    }

    @Override public void onDestroy() {
        sensors.unregisterListener(this);
        thread.quitSafely();
        if (receiving) { unregisterReceiver(battery); Store.stop(this); }
        super.onDestroy();
    }
}
