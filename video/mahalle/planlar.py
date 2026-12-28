"""Kurgu planları: sahne sırası, kesimler, son fişi, müzik. Süreler saniye."""
import json, os

def _b1(q):
    k = q["klip"]; g = q["kart"]
    return [dict(ad="gezinti", t=0, son=g - .9, db=-31, kat="ra", gir=.6, cik=.15), dict(ad="oynak", t=g, son=k["b1_2"] + .3, db=-21, kat="rab", cik=.5),
            dict(ad="is", t=k["b1_2"] + .3, son=k["b1_3"], db=-31, kat="ra", gir=.6, cik=.1), dict(ad="kovala", t=k["b1_3"], son=k["b1_4"] + .2, db=-20, kat="rab", cik=.4), dict(ad="dert", t=k["b1_4"] + .2, son=q["bitis"], db=-27, kat="ra", gir=.5, cik=1.2)]

def _b2(q):
    k = q["klip"]; g = q["kart"]
    return [dict(ad="gezinti", t=0, son=g - .1, db=-31, kat="ra", gir=.6, cik=.15), dict(ad="oynak", t=g, son=k["b2_2"] + .2, db=-21, kat="rab", cik=.4), dict(ad="is", t=k["b2_2"] + .2, son=k["b2_3"], db=-30, kat="rab", gir=.4, cik=.4),
            dict(ad="dert", t=k["b2_3"], son=k["b2_4"], db=-31, kat="ra", gir=.8, cik=.5), dict(ad="gezinti", t=k["b2_4"], son=q["bitis"], db=-28, kat="ra", gir=.6, cik=1.2)]

def _b3(q):
    k = q["klip"]; g = q["kart"]; i = q["isaret"]
    return [dict(ad="gezinti", t=0, son=g - .1, db=-31, kat="ra", gir=.6, cik=.15), dict(ad="oynak", t=g, son=k["b3_2"] + .1, db=-21, kat="rab", cik=.3), dict(ad="kovala", t=k["b3_2"] + .1, son=k["b3_3"], db=-27, kat="rab", cik=.3),
            dict(ad="is", t=k["b3_3"] + 1.2, son=k["b3_4"], db=-32, kat="ra", gir=.5, cik=.2), dict(ad="dert", t=i["aksam"], son=q["bitis"], db=-27, kat="ra", gir=.4, cik=1.2)]

BOLUM = {
    1: dict(ad="Taksit Günü", sahne=[dict(ad="b1_1", son=17.2), dict(ad="b1_2"), dict(ad="b1_3"), dict(ad="b1_4")], muzik=_b1,
            fis=dict(ust="KUMBARA FİNANS", alt="Günün özeti", satir=[["Taksit", "1.600"], ["Dolmuş, gidiş dönüş", "30"], ["Çay × 2", "20"], ["Saksı kirası", "10"]], toplam="1.660 TL", dip="Kaçanın borcu bitmez, yorulur.")),
    2: dict(ad="Müdür Kayıp", sahne=[dict(ad="b2_1"), dict(ad="b2_2"), dict(ad="b2_3"), dict(ad="b2_4")], muzik=_b2,
            fis=dict(ust="TOPLANTI TUTANAĞI", alt="Kavaklıdere şubesi", satir=[["Başkan", "Müdür"], ["Kâtip", "Kadir"], ["Faiz", "aynen devam"], ["Döner", "150 gr"]], toplam="", dip="Pati basılmıştır.", pati=True)),
    3: dict(ad="Doktordan Temiz", sahne=[dict(ad="b3_1"), dict(ad="b3_2"), dict(ad="b3_3"), dict(ad="b3_4")], muzik=_b3,
            fis=dict(ust="NECMİ OTO GALERİ", alt="Eksik listesi", satir=[["Fren", "az"], ["Teyp", "kendi söylüyor"], ["Marş", "iterek"], ["Korna", "davul zurna"]], toplam="", dip="Satılan mal geri itilmez.")),
}

# ---- Tanıtım: kesmeler oyun müziğinin ölçülerine oturur
OLCU = dict(oynak=.8889, kovala=1.0081, gezinti=1.4857, **{"is": 1.0})
AKIS = [
    # (müzik, [(sahne, işaret, ölçü, kayma), ...] öbekleri: (yazı, alt yazı, çekimler))
    ("oynak", [("Çalış", "6.400 TL borç, dört taksit", [("t_is", "cay", 2, .2), ("t_is", "simit", 2, .2), ("t_is", "boyaci", 2, .2), ("t_is", "yikama", 2, .2), ("t_is", "tavuk", 3, 0)]),
               ("Ya da çalışma", "", [("t_bos", "dondurma", 2, .3), ("t_bos", "sektir", 2, .2), ("t_bos", "balik", 2, 1.3), ("t_bos", "ip", 2, .2), ("t_bos", "trambolin", 2, .3), ("t_bos", "ucurtma", 2, .2)]),
               ("Kavga et", "", [("t_kavga", "kavga", 3, .4), ("t_kavga", "yandan", 3, 2.1)])]),
    ("kovala", [("Kaç", "", [("t_motor", "chopper", 2, .1), ("t_motor", "carsi", 2, .1), ("t_motor", "rampa", 3, 1.1), ("t_motor", "tofas", 2, .1)]), ("Maç yap", "", [("t_mac", "mac", 2.5, .3), ("t_mac", "gol", 1.5, .1), ("t_mac", "sevinc", 2, .1)])]),
    (None, [("Halaya gir", "", [("t_halay", "davul", 1.7, 0), ("t_halay", "halay", 2.7, .1), ("t_halay", "halay2", 2.6, .1)])]),
    ("gezinti", [("Karşıya geç", "", [("t_ada", "vapur", 2, 0), ("t_ada", "balon", 2, .1), ("t_ada", "parasut", 2, .1), ("t_ada", "tekne", 1, .4), ("t_ada", "esek", 1, .3)])]),
    ("is", [("Karda kay", "", [("t_kar", "kar", 3, .2), ("t_kar", "kar2", 2, .2), ("t_kar", "yagmur", 2, .05)])]),
    ("oynak", [("Arkadaşını çağır", "Aynı mahallede 6 kişi, online", [("t_dost", "dans", 4, .1), ("t_dost", "surus", 4, .1)]), ("", "", [("t_bos", "lunapark", 3, .2)])]),
]
# Dikey (Reels, Shorts, TikTok): aynı akışın kısası
AKIS_DIK = [
    ("oynak", [("Çalış", "6.400 TL borç, dört taksit", [("t_is", "cay", 2, .2), ("t_is", "simit", 2, .2), ("t_is", "boyaci", 2, .2), ("t_is", "tavuk", 2, 0)]), ("Kavga et", "", [("t_kavga", "kavga", 2, .4), ("t_kavga", "yandan", 2, 2.1)])]),
    ("kovala", [("Kaç", "", [("t_motor", "chopper", 2, .1), ("t_motor", "rampa", 3, 1.1), ("t_motor", "tofas", 1.5, .1)]), ("Maç yap", "", [("t_mac", "gol", 1.5, .1), ("t_mac", "sevinc", 2, .1)])]),
    (None, [("Halaya gir", "", [("t_halay", "halay", 2.4, .1), ("t_halay", "halay2", 2.2, .1)])]),
    ("gezinti", [("Karşıya geç", "", [("t_ada", "vapur", 1, 0), ("t_ada", "balon", 1, .1), ("t_ada", "parasut", 2, .1)])]),
    ("is", [("Karda kay", "", [("t_kar", "kar", 2, .2), ("t_kar", "kar2", 2, .2)])]),
    ("oynak", [("Arkadaşını çağır", "Aynı mahallede 6 kişi, online", [("t_dost", "dans", 3, .1), ("t_dost", "surus", 3, .1)])]),
]
SES = dict(t_is=.55, t_bos=.55, t_kavga=.9, t_motor=.7, t_mac=.8, t_halay=1.15, t_ada=.5, t_kar=.6, t_dost=.6)

def tanitim(klasor, dik):
    oku = {}; klip = []; soz = []; yazi = []; muz = []; t = 0.0; k = lambda x: round(x * 30) / 30
    def al(ad):
        if ad not in oku: oku[ad] = json.load(open(f"{klasor}/{ad}.json"))
        j = oku[ad]; return j, {o["ad"]: o["t"] for o in j["olay"] if o["tur"] == "isaret"}, j["kare"] / j.get("fps", 30)
    def ekle(ad, a, b, **ek):
        nonlocal t
        a = k(a); b = max(a + .5, min(k(b), k(al(ad)[2]))); klip.append(dict(ad=ad, bas=a, son=b, t=k(t), **ek))
        for o in al(ad)[0]["olay"]:
            if o["tur"] == "soz" and a - .001 <= o["t"] < b: soz.append(dict(t=k(t + o["t"] - a), sn=o["sn"], kim=o["kim"], m=o["m"]))
        t += b - a
    ekle("t_giris", 0, 1e9); muz.append(dict(ad="gezinti", t=0, son=t - 1.5, db=-32, kat="ra", gir=.8, cik=.1))
    for ad, obek in (AKIS_DIK if dik else AKIS):
        t0 = t; n = 0; ol = OLCU.get(ad, 1)
        for m, alt, l in obek:
            ilk = t
            for s, i, o, kay in l: n += o; a = al(s)[1][i] + kay; ekle(s, a, a + (t0 + n * ol) - t, ses=SES.get(s, .6))
            if m: yazi.append(dict(t=k(ilk), sn=k(min(2.3 if alt else 1.9, t - ilk)), m=m, alt=alt))
        if ad: muz.append(dict(ad=ad, t=t0, son=t, db=-21 if ad in ("oynak", "kovala") else -24, kat="rab", gir=.02, cik=.12))
    bas = t; ekle("t_son", .5, 1e9); i = al("t_son")[1]; muz.append(dict(ad="gece", t=bas + .4, son=t + 4, db=-31, kat="ra", gir=1.2, cik=1.2)); kap = t
    return dict(ad="Tanıtım", klip=klip, soz=soz, yazi=yazi, muzik=muz, kapanis=k(kap), sure=k(kap + 4.2), kisma=.5, hedef=-18)
