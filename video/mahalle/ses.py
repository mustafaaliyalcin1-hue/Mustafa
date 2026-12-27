#!/usr/bin/env python3
"""Kurgu planından ses: çekimde oyundan kaydedilen gerçek ses + oyunun kendi müziği (konuşmada kısılır) + birkaç oyun efekti.
ses.py <plan adı> <çekim klasörü> <oyun sesleri klasörü> <çıktı.wav>"""
import json, sys, os, wave
import numpy as np
SR = 48000; B = os.path.dirname(os.path.abspath(__file__))

def oku(yol):
    w = wave.open(yol); n = w.getnframes(); a = np.frombuffer(w.readframes(n), "<i2").astype(np.float32) / 32768; c = w.getnchannels(); a = a.reshape(-1, c)
    if c == 1: a = np.repeat(a, 2, 1)
    if w.getframerate() != SR: x = np.arange(int(len(a) * SR / w.getframerate())) * w.getframerate() / SR; a = np.stack([np.interp(x, np.arange(len(a)), a[:, i]) for i in (0, 1)], 1).astype(np.float32)
    return a

def rms(a): return float(np.sqrt(np.mean(a ** 2) + 1e-12))
def db(x): return 20 * np.log10(max(x, 1e-9))

def muzik(kl, ad, sn, kat="ra"):
    """Oyundaki gibi katman katman: ritim + ezgi (a: 8 ölçü, b: 4 ölçü)."""
    if os.path.exists(f"{kl}/{ad}.wav"): r = oku(f"{kl}/{ad}.wav"); n = int(sn * SR); return np.tile(r, (n // len(r) + 1, 1))[:n]
    n = int(sn * SR); r = oku(f"{kl}/m-{ad}-ritim.wav"); o = np.zeros((n + 1, 2), np.float32)
    if "r" in kat: o[:n] += np.tile(r, (n // len(r) + 1, 1))[:n]
    if "a" in kat or "b" in kat:
        s = [oku(f"{kl}/m-{ad}-{c}.wav") for c in "ab" if c in kat and os.path.exists(f"{kl}/m-{ad}-{c}.wav")]; e = np.concatenate(s * (int(n / sum(map(len, s))) + 1)) if s else o * 0; o[:n] += e[:n]
    return o[:n]

def yumusak(x, sn): m = max(1, int(sn * SR)); c = np.cumsum(np.concatenate([np.full(m, x[0]), x])); return (c[m:] - c[:-m]) / m

if __name__ == "__main__":
    ad, klasor, kl, cikti = sys.argv[1:5]; p = json.load(open(f"{B}/../src/mahalle/veri/{ad}.json")); N = int(p["sure"] * SR); film = np.zeros((N, 2), np.float32); muz = np.zeros((N, 2), np.float32)
    for c in p["klip"]:
        if c.get("sessiz"): continue
        hz = c.get("hiz", 1); a = oku(f"{klasor}/{c['ad']}.wav")[int(c["bas"] * SR):int((c["bas"] + (c["son"] - c["bas"]) * hz) * SR)] * c.get("ses", 1); g = min(len(a) // 2, int(.012 * SR)); y = np.linspace(0, 1, g)[:, None]; a = a.copy(); a[:g] *= y; a[len(a) - g:] *= y[::-1]; i = int(c["t"] * SR); a = a[:N - i]; film[i:i + len(a)] += a
    # konuşmaların düzeyi hedefe çekilir
    if p.get("soz"):
        v = [rms(film[int(s["t"] * SR):int((s["t"] + s["sn"] * .8) * SR)]) for s in p["soz"]]; g = 10 ** (-21 / 20) / float(np.median(v)); film *= g; print(f"konuşma {db(np.median(v)):.1f} dB → kazanç {db(g):.1f} dB")
    else: film *= p.get("filmKazanc", 1.6)
    kis = np.ones(N, np.float32)
    for s in p.get("soz", []): a, b = int((s["t"] - .18) * SR), int((s["t"] + s["sn"] + .1) * SR); kis[max(0, a):b] = p.get("kisma", .42)
    kis = yumusak(kis, .22)
    for m in p["muzik"]:
        a = muzik(kl, m["ad"], m["son"] - m["t"], m.get("kat", "ra")); a *= 10 ** (m.get("db", -24) / 20) / rms(a); n = len(a); gi, co = int(m.get("gir", .05) * SR), int(m.get("cik", .4) * SR); a[:gi] *= np.linspace(0, 1, gi)[:, None]; a[n - co:] *= np.linspace(1, 0, co)[:, None]; i = int(m["t"] * SR); a = a[:max(0, N - i)]; muz[i:i + len(a)] += a
    top = film + muz * kis[:, None]
    for e in p.get("efekt", []):
        a = oku(f"{kl}/{e['ad']}.wav"); a = a * (e.get("v", .5) / max(.05, float(np.abs(a).max()))); i = int(e["t"] * SR); a = a[:max(0, N - i)]; top[i:i + len(a)] += a
    # hedef yükseklik ≈ −15 dB RMS, yumuşak sınır
    v = rms(top[np.abs(top).max(1) > .003]); top *= 10 ** (p.get("hedef", -18.5) / 20) / v; top = np.tanh(top * .95) / .95 * .93; g = int(.5 * SR); top[N - g:] *= np.linspace(1, 0, g)[:, None]
    w = wave.open(cikti, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(top, -1, 1) * 32767).astype("<i2").tobytes()); print(ad, f"{N / SR:.1f} sn, rms {db(rms(top)):.1f} dB, tepe {db(float(np.abs(top).max())):.1f} dB")
