#!/usr/bin/env python3
"""Çekim günlüklerinden (sahne.json) kurgu planı çıkarır: Remotion görüntüyü, ses.py sesi aynı plandan kurar.
kurgu.py <bolum no | tanitim> <çekim klasörü> [--dik]   →  video/src/mahalle/veri/<ad>.json"""
import json, sys, os, importlib
B = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, B)
FPS = 30

def k(t): return round(t * FPS) / FPS

def bolum(no, klasor, dik):
    from planlar import BOLUM
    p = BOLUM[no]; t = 0.0; klip = []; soz = []; kimlik = []; kart = []; isaret = {}
    for s in p["sahne"]:
        ad = s["ad"]; j = json.load(open(f"{klasor}/{ad}.json")); a = k(s.get("bas", 0)); b = k(min(s.get("son", 1e9), j["kare"] / j.get("fps", FPS))); klip.append(dict(ad=ad, bas=a, son=b, t=k(t)))
        for o in j["olay"]:
            if not (a - .001 <= o["t"] < b): continue
            y = t + o["t"] - a
            if o["tur"] == "soz": soz.append(dict(t=k(y), sn=o["sn"], kim=o["kim"], m=o["m"]))
            elif o["tur"] == "kimlik": kimlik.append(dict(t=k(y), ad=o["ad"], alt=o["alt"]))
            elif o["tur"] == "kart": kart.append(dict(t=k(y), ad=o["ad"], alt=o["alt"], sn=min(2.6, t + b - a - y)))
            elif o["tur"] == "isaret": isaret[o["ad"]] = k(y)
        t += b - a
    son = isaret.get("son", t - 5); r = dict(ad=p["ad"], no=no, klip=klip, soz=soz, kimlik=kimlik, kart=kart, fis=dict(t=k(son + .5), **p["fis"]), kapanis=k(t), sure=k(t + 3.6))
    r["muzik"] = [dict(m) for m in p["muzik"](dict(isaret=isaret, klip={c["ad"]: c["t"] for c in klip}, kart=kart[0]["t"], son=son, bitis=r["sure"], kapanis=r["kapanis"]))]; r["efekt"] = p.get("efekt", lambda q: [])(r); return r

if __name__ == "__main__":
    ne, klasor = sys.argv[1], sys.argv[2]; dik = "--dik" in sys.argv; ek = "-dik" if dik else ""
    if ne == "tanitim":
        from planlar import tanitim; r = tanitim(klasor, dik)
    else: r = bolum(int(ne), klasor, dik)
    r["klasor"] = "dik" if dik else "yatay"; ad = (f"hikaye-{ne}" if ne != "tanitim" else ne) + ek; o = f"{B}/../src/mahalle/veri/{ad}.json"; json.dump(r, open(o, "w"), ensure_ascii=False, indent=1); print(ad, "süre", r["sure"], "sn")
