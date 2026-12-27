package kr.phonereport.app;

import android.app.Activity;
import android.content.*;
import android.os.*;
import android.view.WindowInsets;
import android.webkit.*;

public class MainActivity extends Activity {
    private WebView web;

    /** 화면(index.html)이 부르는 창구 */
    public final class Bridge {
        @JavascriptInterface public String getData() throws Exception { return Store.json(MainActivity.this); }
        @JavascriptInterface public void copy(String t) {
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("폰 성능기록부", t));
        }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (getActionBar() != null) getActionBar().hide();
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.addJavascriptInterface(new Bridge(), "PhoneBridge");
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(web);
        if (Build.VERSION.SDK_INT >= 30) root.setOnApplyWindowInsetsListener((v, in) -> {
            android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 1);
        RecordService.start(this);
    }

    @Override protected void onResume() {
        super.onResume();
        web.evaluateJavascript("window.refreshPhone&&refreshPhone()", null);
    }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
