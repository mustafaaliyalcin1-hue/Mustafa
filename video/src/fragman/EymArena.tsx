import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, DISPLAY, useStadyumFonts } from "./Stadyum";

// Eym Dr. Arena 3D tanıtımı (yatay 1920x1080, 42 sn).
// Görüntü: oyundan sanal zamanlı kare kare çekim (video/scripts/eym_cekim.cjs) → public/eym/{col,golem,durbun,kasa}.mp4
// ve ekran görüntüleri public/eym/{gorevler,envanter,sonuc}.jpg. Müzik render sonrası ffmpeg ile eklenir (public/fragman/muzik.mp3).

export const EYM_FPS = 30;
export const RED = "#ff3b5c";
export const GOLDE = "#ffc94a";
const X = 10; // geçiş (kare)

// sahneler: [başlangıç, süre]. Klipler geçiş payıyla çekilir: col 280, golem 275, durbun 215, kasa 245 kare.
export const SEG = {
  col: [0, 225],
  golem: [225, 255],
  durbun: [480, 195],
  kasa: [675, 195],
  gorev: [870, 105],
  env: [975, 105],
  son: [1080, 180],
} as const;
export const EYM_LEN = 1260;

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const out3 = (x: number) => 1 - Math.pow(1 - c01(x), 3);

export const CAPS: { a: number; b: number; n: string; t: string; s: string }[] = [
  { a: 4.2, b: 7.0, n: "01", t: "Botları temizle", s: "Çöl Kalesi · 8 rakip, kafadan vuruş 2× hasar" },
  { a: 8.0, b: 15.3, n: "02", t: "Taş Golem", s: "Yeni boss · 5.000 can, yere vuruşundan zıplayarak kaç" },
  { a: 16.4, b: 22.0, n: "03", t: "Dürbünle yakınlaştır", s: "Keskin nişancıda 2× · 4× · 8× · 12×" },
  { a: 23.0, b: 28.5, n: "04", t: "Kasa aç", s: "Sıradan'dan Mitik'e, şimdi Golem kasası da var" },
  { a: 29.4, b: 32.0, n: "05", t: "Günlük görevler", s: "Her gün 3 görev, tamamla ve ödülünü al" },
  { a: 32.9, b: 35.5, n: "06", t: "Yeni kaplamalar", s: "Lav, buz, alev ve gökkuşağı silahlar" },
];
export const capAt = (f: number) => {
  const t = f / EYM_FPS;
  for (const c of CAPS) if (t >= c.a - 0.1 && t <= c.b + 0.5) return { c, v: Math.min(out3((t - c.a) / 0.4), 1 - out3((t - c.b) / 0.4)) };
  return null;
};

// sahne: başında X karelik yumuşak geçiş
const Seg: React.FC<{ s: readonly [number, number]; children: React.ReactNode }> = ({ s, children }) => {
  const f = useCurrentFrame();
  const from = Math.max(0, s[0] - X);
  return (
    <Sequence from={from} durationInFrames={s[1] + (s[0] - from) + X}>
      <AbsoluteFill style={{ opacity: s[0] === 0 ? 1 : interpolate(f, [from, s[0]], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>{children}</AbsoluteFill>
    </Sequence>
  );
};
const Clip: React.FC<{ src: string; zoom?: number; origin?: string }> = ({ src, zoom = 1, origin = "50% 50%" }) => <OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})`, transformOrigin: origin }} />;
const Still: React.FC<{ src: string; s: readonly [number, number]; z?: [number, number]; y?: [number, number]; origin?: string; scrim?: boolean }> = ({ src, s, z = [1, 1.06], y = [0, 0], origin = "50% 40%", scrim = false }) => {
  const f = useCurrentFrame();
  const k = c01((f - s[0] + X) / (s[1] + X));
  return (
    <>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `translateY(${interpolate(k, [0, 1], y)}px) scale(${interpolate(k, [0, 1], z)})`, transformOrigin: origin }} />
      {scrim && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(7,8,13,0) 78%, rgba(7,8,13,0.92) 92%)" }} />}
    </>
  );
};

export const Footage: React.FC = () => (
  <>
    <Seg s={SEG.col}><Clip src="eym/col.mp4" /></Seg>
    <Seg s={SEG.golem}><Clip src="eym/golem.mp4" /></Seg>
    <Seg s={SEG.durbun}><Clip src="eym/durbun.mp4" /></Seg>
    <Seg s={SEG.kasa}><Clip src="eym/kasa.mp4" zoom={1.32} origin="50% 27%" /></Seg>
    <Seg s={SEG.gorev}><Still src="eym/gorevler.jpg" s={SEG.gorev} z={[1.12, 1.17]} y={[-70, -76]} origin="38% 0%" scrim /></Seg>
    <Seg s={SEG.env}><Still src="eym/envanter.jpg" s={SEG.env} z={[1.0, 1.05]} y={[-84, -90]} origin="50% 0%" scrim /></Seg>
    <Seg s={SEG.son}><Still src="eym/sonuc.jpg" s={SEG.son} z={[1.0, 1.05]} /></Seg>
  </>
);

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / EYM_FPS;
  const vin = out3((t - 0.25) / 0.8), v = Math.min(vin, 1 - out3((t - 3.4) / 0.5));
  if (v <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(18deg, rgba(5,6,10,0.85) 0%, rgba(5,6,10,0.4) 40%, rgba(5,6,10,0) 64%)", opacity: v }} />
      <div style={{ position: "absolute", left: 110, bottom: 130, opacity: v, transform: `translateY(${(1 - vin) * 26}px)` }}>
        <div style={{ font: `600 28px ${DISPLAY}`, letterSpacing: "0.24em", color: RED }}>3B NİŞANCI · KASA · MARKET</div>
        <div style={{ font: `700 160px/0.9 ${DISPLAY}`, color: "#fff", marginTop: 12, letterSpacing: "0.01em" }}>
          EYM DR. <span style={{ color: RED }}>ARENA 3D</span>
        </div>
        <div style={{ font: `400 36px ${BODY}`, color: "#dfe3ea", marginTop: 18 }}>Botları temizle, kasaları aç.</div>
      </div>
    </AbsoluteFill>
  );
};

export const CapBox: React.FC<{ c: (typeof CAPS)[number]; v: number; scale?: number }> = ({ c, v, scale = 1 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 20 * scale, padding: `${16 * scale}px ${30 * scale}px ${16 * scale}px ${18 * scale}px`, borderRadius: 18 * scale, background: "rgba(9,11,17,0.92)", border: "1px solid rgba(255,255,255,0.12)", opacity: v, transform: `translateY(${(1 - v) * 16}px)` }}>
    <div style={{ width: 56 * scale, height: 56 * scale, borderRadius: 14 * scale, background: RED, color: "#fff", display: "grid", placeItems: "center", font: `700 ${27 * scale}px ${DISPLAY}`, letterSpacing: "0.04em" }}>{c.n}</div>
    <div>
      <div style={{ font: `700 ${40 * scale}px/1 ${DISPLAY}`, color: "#fff", letterSpacing: "0.02em", textTransform: "uppercase" }}>{c.t}</div>
      <div style={{ font: `400 ${20 * scale}px ${BODY}`, color: "#a9afbd", marginTop: 6 * scale }}>{c.s}</div>
    </div>
  </div>
);

const Caption: React.FC = () => {
  const st = capAt(useCurrentFrame());
  if (!st || st.v <= 0) return null;
  return <div style={{ position: "absolute", left: 60, bottom: 56 }}><CapBox c={st.c} v={st.v} /></div>;
};

export const EymEnd: React.FC<{ scale?: number; bottom?: number }> = ({ scale = 1, bottom = 170 }) => {
  const f = useCurrentFrame();
  const v = out3((f - SEG.son[0] - 30) / 26);
  if (v <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: `rgba(5,6,10,${0.84 * v})`, backdropFilter: `blur(${10 * v}px)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: bottom * scale, textAlign: "center", opacity: v, transform: `translateY(${(1 - v) * 24}px)` }}>
        <div style={{ font: `700 ${168 * scale}px/1 ${DISPLAY}`, letterSpacing: "0.03em", color: "#fff" }}>EYM DR. <span style={{ color: RED }}>ARENA 3D</span></div>
        <div style={{ font: `400 ${36 * scale}px ${BODY}`, color: "#dfe3ea", marginTop: 18 * scale }}>Tarayıcıda oyna · bilgisayar, telefon ve oyun kumandası</div>
        <div style={{ display: "inline-block", marginTop: 34 * scale, padding: `${14 * scale}px ${28 * scale}px`, borderRadius: 999, background: RED, color: "#fff", font: `700 ${30 * scale}px ${DISPLAY}`, letterSpacing: "0.06em" }}>
          mustafaaliyalcin1-hue.github.io/Mustafa/eym-arena
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 34 * scale, textAlign: "center", opacity: v * 0.8, font: `400 ${17 * scale}px ${BODY}`, color: "#8d93a3" }}>
        three.js · Lucide ikonları · Barlow Condensed ve Inter yazı tipleri (OFL)
      </div>
    </AbsoluteFill>
  );
};

export const EymArena: React.FC = () => {
  useStadyumFonts();
  return (
    <AbsoluteFill style={{ background: "#07080d" }}>
      <Footage />
      <Opening />
      <Caption />
      <EymEnd />
    </AbsoluteFill>
  );
};
