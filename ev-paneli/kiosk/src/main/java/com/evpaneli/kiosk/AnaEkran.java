package com.evpaneli.kiosk;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.view.MotionEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Paneli tam ekran açar, ekranı açık tutar, bağlantı yoksa kendiliğinden yeniden dener.
 * Sayfaya "EvPaneliKiosk" adıyla bir köprü verir: panel gece ve ekran koruyucuda parlaklığı buradan kısar.
 * Ayarlara dönmek için: sol üst köşeye 3 saniye içinde 5 kez dokun (ya da panelde Ayarlar → Kiosk ayarları).
 */
public class AnaEkran extends Activity {
    static final String TERCIH = "ayar";
    private static final long YENIDEN_DENE_MS = 15000;

    private WebView web;
    private final Handler zamanlayici = new Handler();
    private WifiManager.WifiLock wifiKilidi;
    private String adres;
    private boolean hataEkrani = false;
    private int koseDokunma = 0;
    private long ilkKoseDokunma = 0;

    private final Runnable yenidenDene = new Runnable() {
        public void run() { yukle(); }
    };

    @Override
    protected void onCreate(Bundle kayit) {
        super.onCreate(kayit);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_FULLSCREEN
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(0xFF0F1215);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        if (Build.VERSION.SDK_INT >= 17) s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Kopru(), "EvPaneliKiosk");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) { return false; }

            @Override
            public void onReceivedError(WebView v, int kod, String aciklama, String url) {
                hataGoster(aciklama);
            }
        });
        // Uzun basış paneldeki "ayrıntılar" için: tarayıcının metin seçimini kapat.
        web.setLongClickable(false);
        web.setOnLongClickListener(new View.OnLongClickListener() {
            public boolean onLongClick(View v) { return true; }
        });
        web.setHapticFeedbackEnabled(false);
        setContentView(web);
        adresKomutu(getIntent());

        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            wifiKilidi = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "EvPaneli");
            wifiKilidi.setReferenceCounted(false);
            wifiKilidi.acquire();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        tamEkran();
        String kayitli = getSharedPreferences(TERCIH, MODE_PRIVATE).getString("adres", null);
        if (kayitli == null) {
            startActivity(new Intent(this, Ayarlar.class));
            return;
        }
        if (!kayitli.equals(adres)) {
            adres = kayitli;
            yukle();
        }
        web.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    /** Bilgisayardan adb ile adres vermek için: am start -n com.evpaneli.kiosk/.AnaEkran --es adres http://IP/local/panel.html */
    private void adresKomutu(Intent i) {
        String a = i == null ? null : i.getStringExtra("adres");
        if (a == null) return;
        String d = Ayarlar.duzelt(a);
        if (d == null) return;
        getSharedPreferences(TERCIH, MODE_PRIVATE).edit().putString("adres", d).commit();
        adres = null; // onResume yeni adresi yükler
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        adresKomutu(i);
        if (i != null && i.getBooleanExtra("yenile", false)) {
            adres = null; // onResume yeniden yükler
            web.clearCache(true);
        }
    }

    @Override
    protected void onDestroy() {
        zamanlayici.removeCallbacks(yenidenDene);
        if (wifiKilidi != null && wifiKilidi.isHeld()) wifiKilidi.release();
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean odak) {
        super.onWindowFocusChanged(odak);
        if (odak) tamEkran();
    }

    @Override
    public void onBackPressed() {
        // Duvar panelinde geri tuşu uygulamadan çıkarmasın.
        if (web.canGoBack() && !hataEkrani) web.goBack();
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
            float kose = 90 * getResources().getDisplayMetrics().density;
            if (e.getX() < kose && e.getY() < kose) {
                long simdi = System.currentTimeMillis();
                if (simdi - ilkKoseDokunma > 3000) { koseDokunma = 0; ilkKoseDokunma = simdi; }
                if (++koseDokunma >= 5) {
                    koseDokunma = 0;
                    startActivity(new Intent(this, Ayarlar.class));
                }
            }
        }
        return super.dispatchTouchEvent(e);
    }

    private void tamEkran() {
        if (Build.VERSION.SDK_INT >= 19) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    private void yukle() {
        zamanlayici.removeCallbacks(yenidenDene);
        if (adres == null) return;
        hataEkrani = false;
        web.loadUrl(adres);
    }

    private void hataGoster(String aciklama) {
        hataEkrani = true;
        String html = "<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width'>"
                + "<style>body{background:#0f1215;color:#e8eaed;font-family:sans-serif;text-align:center;padding-top:120px}"
                + "h1{font-weight:300;font-size:34px}p{color:#9aa0a6;font-size:18px;line-height:1.5}"
                + "button{background:#262c33;color:#e8eaed;border:0;border-radius:14px;padding:16px 26px;font-size:18px;margin:8px}</style></head><body>"
                + "<h1>Panele ulaşılamadı</h1><p>" + temiz(adres) + "<br>" + temiz(aciklama)
                + "<br><br>Tablet Wi-Fi'a bağlı mı, Home Assistant açık mı?<br>15 saniye sonra yeniden denenecek.</p>"
                + "<button onclick='EvPaneliKiosk.yenile()'>Şimdi dene</button>"
                + "<button onclick='EvPaneliKiosk.ayarlar()'>Adresi değiştir</button></body></html>";
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
        zamanlayici.removeCallbacks(yenidenDene);
        zamanlayici.postDelayed(yenidenDene, YENIDEN_DENE_MS);
    }

    private static String temiz(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    private void parlaklikAyarla(final float deger) {
        runOnUiThread(new Runnable() {
            public void run() {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.screenBrightness = deger;
                getWindow().setAttributes(lp);
            }
        });
    }

    /** Panelin (JavaScript) çağırdığı köprü. Arka iş parçacığında çalışır. */
    public class Kopru {
        /** 0-100 arası; negatif değer: Android'in kendi parlaklık ayarına dön. */
        @JavascriptInterface
        public void parlaklik(int yuzde) {
            if (yuzde < 0) parlaklikAyarla(WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE);
            else parlaklikAyarla(Math.max(0.01f, Math.min(1f, yuzde / 100f)));
        }

        /** false: ekran ışığını en aza indir (uygulama açık kalır), true: geri getir. */
        @JavascriptInterface
        public void ekran(boolean acik) {
            parlaklikAyarla(acik ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : 0f);
        }

        @JavascriptInterface
        public void ayarlar() {
            startActivity(new Intent(AnaEkran.this, Ayarlar.class));
        }

        @JavascriptInterface
        public void yenile() {
            runOnUiThread(new Runnable() {
                public void run() { web.clearCache(true); yukle(); }
            });
        }

        @JavascriptInterface
        public String surum() { return "1.1"; }
    }
}
