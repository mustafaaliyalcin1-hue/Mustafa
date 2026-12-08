package com.evpaneli.kiosk;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.text.InputType;
import android.util.TypedValue;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/** Home Assistant adresi ve açılış ayarı. Arayüz kodla kurulur (ayrı düzen dosyası yok). */
public class Ayarlar extends Activity {
    private EditText adresKutusu;

    @Override
    protected void onCreate(Bundle kayit) {
        super.onCreate(kayit);
        final SharedPreferences t = getSharedPreferences(AnaEkran.TERCIH, MODE_PRIVATE);
        int bosluk = dp(20);

        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setPadding(bosluk, bosluk, bosluk, bosluk);

        l.addView(yazi("Home Assistant adresi", 20));
        l.addView(yazi("Home Assistant'ın yerel IP adresini yaz (örnek: 192.168.1.50). "
                + "Panel şu adresten açılır: http://IP:8123/local/panel.html", 15));
        adresKutusu = new EditText(this);
        adresKutusu.setSingleLine(true);
        adresKutusu.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        adresKutusu.setImeOptions(EditorInfo.IME_ACTION_DONE);
        adresKutusu.setHint("192.168.1.50");
        adresKutusu.setText(t.getString("adres", ""));
        l.addView(adresKutusu);

        final CheckBox acilis = new CheckBox(this);
        acilis.setText("Tablet açılınca paneli kendiliğinden başlat");
        acilis.setChecked(t.getBoolean("acilis", true));
        l.addView(acilis);

        l.addView(dugme("Kaydet ve paneli aç", new View.OnClickListener() {
            public void onClick(View v) {
                String a = duzelt(adresKutusu.getText().toString());
                if (a == null) {
                    Toast.makeText(Ayarlar.this, "Adres boş olamaz", Toast.LENGTH_SHORT).show();
                    return;
                }
                t.edit().putString("adres", a).putBoolean("acilis", acilis.isChecked()).commit();
                Intent i = new Intent(Ayarlar.this, AnaEkran.class);
                i.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
                i.putExtra("yenile", true);
                startActivity(i);
                finish();
            }
        }));

        l.addView(dugme("Android ayarlarını aç (Wi-Fi, ekran)", new View.OnClickListener() {
            public void onClick(View v) {
                startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS));
            }
        }));

        l.addView(dugme("Uygulamadan çık", new View.OnClickListener() {
            public void onClick(View v) {
                finishAffinity();
            }
        }));

        l.addView(yazi("\nBu ekrana dönmek için: panelde ekranın sol üst köşesine 3 saniye içinde 5 kez dokun "
                + "ya da panelde Ayarlar → Kiosk ayarları düğmesini kullan.", 14));

        ScrollView kaydir = new ScrollView(this);
        kaydir.addView(l);
        setContentView(kaydir);
    }

    /** "192.168.1.50" → "http://192.168.1.50:8123/local/panel.html". Tam adres yazıldıysa dokunmaz. */
    static String duzelt(String g) {
        String a = g.trim().replace(" ", "");
        if (a.length() == 0) return null;
        // Çıplak IP yazıldıysa varsayılan 8123 portu eklenir; "http://..." diye tam yazıldıysa porta dokunulmaz (80 olabilir).
        boolean ciplak = !a.startsWith("http://") && !a.startsWith("https://");
        if (ciplak) a = "http://" + a;
        int yolBasi = a.indexOf('/', a.indexOf("//") + 2);
        String sunucu = yolBasi < 0 ? a : a.substring(0, yolBasi);
        String yol = yolBasi < 0 ? "" : a.substring(yolBasi);
        if (ciplak && sunucu.indexOf(':', 7) < 0) sunucu += ":8123";
        if (yol.length() <= 1) yol = "/local/panel.html";
        return sunucu + yol;
    }

    private TextView yazi(String s, int boyut) {
        TextView v = new TextView(this);
        v.setText(s);
        v.setTextSize(TypedValue.COMPLEX_UNIT_SP, boyut);
        v.setPadding(0, dp(6), 0, dp(6));
        return v;
    }

    private Button dugme(String s, View.OnClickListener f) {
        Button b = new Button(this);
        b.setText(s);
        b.setOnClickListener(f);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        b.setLayoutParams(lp);
        return b;
    }

    private int dp(int d) {
        return (int) (d * getResources().getDisplayMetrics().density + 0.5f);
    }
}
