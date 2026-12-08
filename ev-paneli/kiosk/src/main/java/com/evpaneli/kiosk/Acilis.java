package com.evpaneli.kiosk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Tablet açılınca paneli başlatır (Ayarlar'da kapatılabilir). */
public class Acilis extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) return;
        if (!c.getSharedPreferences(AnaEkran.TERCIH, Context.MODE_PRIVATE).getBoolean("acilis", true)) return;
        Intent a = new Intent(c, AnaEkran.class);
        a.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        c.startActivity(a);
    }
}
