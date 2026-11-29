import React, { useEffect, useState } from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";

// Arena 2030 · 3B stadyum bilet demosu tanıtımı (yatay 1920x1080).
// Görüntü: stadyum/ sayfasının demo turu, kare kare çekim (video/scripts/stadyum_cekim.cjs) → public/stadyum/tur.mp4.
// Müzik render sonrası ffmpeg ile eklenir (public/fragman/muzik.mp3).

export const FPS = 30;
export const TOUR = 1248; // 41.6 sn
export const HOLD = 75; // son karede 2.5 sn kapanış
export const STADYUM_LEN = TOUR + HOLD;

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const out3 = (x: number) => 1 - Math.pow(1 - c01(x), 3);
export const DISPLAY = "'Barlow Condensed', 'Arial Narrow', sans-serif";
export const BODY = "Inter, system-ui, sans-serif";
export const GOLD = "#e8c66a";

const FONTS: [string, string, string, boolean][] = [
  ["Barlow Condensed", "500", "barlow-condensed-latin-500-normal", false], ["Barlow Condensed", "500", "barlow-condensed-latin-ext-500-normal", true],
  ["Barlow Condensed", "600", "barlow-condensed-latin-600-normal", false], ["Barlow Condensed", "600", "barlow-condensed-latin-ext-600-normal", true],
  ["Barlow Condensed", "700", "barlow-condensed-latin-700-normal", false], ["Barlow Condensed", "700", "barlow-condensed-latin-ext-700-normal", true],
  ["Inter", "100 900", "inter-latin-wght-normal", false], ["Inter", "100 900", "inter-latin-ext-wght-normal", true],
];
export const useStadyumFonts = () => {
  const [h] = useState(() => delayRender("stadyum fontları"));
  useEffect(() => {
    Promise.all(FONTS.map(([fam, w, file, ext]) => new FontFace(fam, `url(${staticFile(`stadyum/fonts/${file}.woff2`)})`, { weight: w, unicodeRange: ext ? "U+0100-02AF, U+1E00-1EFF" : "U+0000-00FF, U+2000-206F, U+20AC" }).load().then((ff) => document.fonts.add(ff))))
      .then(() => continueRender(h)).catch(() => continueRender(h));
  }, [h]);
};

// Altyazılar (saniye): turdaki adımlarla eşli
export const CAPTIONS: { a: number; b: number; n: string; t: string; s: string }[] = [
  { a: 8.0, b: 10.9, n: "01", t: "Bloğunu haritadan seç", s: "Renk fiyatı, parlayan noktalar boş koltukları gösterir" },
  { a: 11.4, b: 15.3, n: "02", t: "Koltuğunu seç", s: "Bloktaki boş yerler parlıyor" },
  { a: 16.6, b: 22.6, n: "03", t: "Sahayı koltuğundan gör", s: "Gerçek açı, gerçek uzaklık" },
  { a: 23.9, b: 26.9, n: "04", t: "Biletin hazır", s: "Kapı, blok, sıra ve koltuk tek kartta" },
  { a: 29.2, b: 36.4, n: "05", t: "Loca deneyimi", s: "Teras koltukları, ikram, özel giriş" },
];
export const capState = (f: number) => {
  const t = f / FPS;
  for (const c of CAPTIONS) {
    if (t >= c.a - 0.1 && t <= c.b + 0.5) {
      const vin = out3((t - c.a) / 0.45), vout = 1 - out3((t - c.b) / 0.45);
      return { c, v: Math.min(vin, vout) };
    }
  }
  return null;
};

// Tur görüntüsü + son kare
export const Footage: React.FC = () => (
  <>
    <Sequence durationInFrames={TOUR}>
      <OffthreadVideo src={staticFile("stadyum/tur.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </Sequence>
    <Sequence from={TOUR}>
      <Img src={staticFile("stadyum/son.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </Sequence>
  </>
);

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const vin = out3((t - 0.35) / 0.9), vout = 1 - out3((t - 3.9) / 0.6);
  const v = Math.min(vin, vout);
  if (v <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(20deg, rgba(3,4,8,0.78) 0%, rgba(3,4,8,0.35) 38%, rgba(3,4,8,0) 60%)", opacity: v }} />
      <div style={{ position: "absolute", left: 110, bottom: 120, opacity: v, transform: `translateY(${(1 - vin) * 26}px)` }}>
        <div style={{ font: `600 26px ${DISPLAY}`, letterSpacing: "0.22em", color: GOLD }}>2030 FİNALİ · KONSEPT DEMO</div>
        <div style={{ font: `700 150px/0.92 ${DISPLAY}`, color: "#fff", marginTop: 14, letterSpacing: "0.005em" }}>Biletin geleceği</div>
        <div style={{ font: `400 34px ${BODY}`, color: "#d4d7df", marginTop: 18 }}>Bloğunu seç. Koltuğuna otur. Sahayı oradan gör.</div>
      </div>
    </AbsoluteFill>
  );
};

const Caption: React.FC = () => {
  const f = useCurrentFrame();
  const st = capState(f);
  if (!st || st.v <= 0) return null;
  const { c, v } = st;
  return (
    <div style={{ position: "absolute", left: 852, bottom: 40, display: "flex", alignItems: "center", gap: 20, padding: "16px 28px 16px 18px", borderRadius: 18, background: "rgba(8,10,14,0.9)", border: "1px solid rgba(255,255,255,0.12)", opacity: v, transform: `translateY(${(1 - v) * 16}px)` }}>
      <div style={{ width: 54, height: 54, borderRadius: 14, background: GOLD, color: "#17130a", display: "grid", placeItems: "center", font: `700 26px ${DISPLAY}`, letterSpacing: "0.04em" }}>{c.n}</div>
      <div>
        <div style={{ font: `700 38px/1 ${DISPLAY}`, color: "#fff", letterSpacing: "0.01em" }}>{c.t}</div>
        <div style={{ font: `400 19px ${BODY}`, color: "#a9afbd", marginTop: 6 }}>{c.s}</div>
      </div>
    </div>
  );
};

export const EndCard: React.FC<{ scale?: number; bottom?: number }> = ({ scale = 1, bottom = 150 }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const v = out3((t - 38.0) / 1.0);
  if (v <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(3,4,8,0.88) 0%, rgba(3,4,8,0.45) 40%, rgba(3,4,8,0) 70%)", opacity: v }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: bottom * scale, textAlign: "center", opacity: v, transform: `translateY(${(1 - v) * 24}px)` }}>
        <div style={{ font: `700 ${150 * scale}px/1 ${DISPLAY}`, letterSpacing: "0.07em", color: "#fff" }}>ARENA <span style={{ color: GOLD }}>2030</span></div>
        <div style={{ font: `400 ${34 * scale}px ${BODY}`, color: "#d4d7df", marginTop: 16 * scale }}>Tarayıcıda çalışan 3B bilet deneyimi</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 34 * scale, textAlign: "center", opacity: v * 0.85, font: `400 ${17 * scale}px ${BODY}`, color: "#8d93a3", lineHeight: 1.5, padding: `0 ${40 * scale}px` }}>
        Hayalî stadyum, konsept demo; gerçek bilet satışı değildir. Mobilya modelleri: Khronos Group glTF Sample Assets (CC-BY 4.0) · three.js
      </div>
    </AbsoluteFill>
  );
};

export const Stadyum: React.FC = () => {
  useStadyumFonts();
  return (
    <AbsoluteFill style={{ background: "#05060a" }}>
      <Footage />
      <Opening />
      <Caption />
      <EndCard />
    </AbsoluteFill>
  );
};

export const fadeEase = Easing.bezier(0.2, 0.8, 0.2, 1);
export const lerpF = (f: number, a: number, b: number, from: number, to: number) => interpolate(f, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: fadeEase });
