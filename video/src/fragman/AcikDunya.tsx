import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useFonts, Clip, Out } from "./Fragman";

// Kaçak Plaka · açık dünya suç özellikleri: araba çalma, boyacı, mülk, sokak yarışı, soygun, barikat, radyo.
// Kareler oyunun içinden: node video/scripts/acikdunya_cekim.cjs <sahne> → public/acikdunya/<sahne>/0000.jpg ...
// Müzik render sonrası ffmpeg ile eklenir.
type Seg = { shot: string; dur: number; start?: number; titles: [number, string][] };
const SEG: Seg[] = [
  { shot: "calma", dur: 150, titles: [[0, "Trafikteki arabaya yaklaş"], [40, "Sürücüyü indir, araba senin"], [95, "Görülürsen polis peşine düşer"]] },
  { shot: "boyaci", dur: 120, titles: [[0, "Boyacı: geçitten geç"], [70, "Yeni renk, aranma silinir"]] },
  { shot: "mulk", dur: 100, titles: [[0, "Satılık işletmeler"], [40, "Satın al, her dakika gelir getirsin"]] },
  { shot: "yaris", dur: 170, titles: [[0, "Sokak yarışları"], [40, "Rakibi kontrol noktalarında geç"]] },
  { shot: "soygun", dur: 140, titles: [[0, "Silahlı soygun"], [20, "Kasa boşalana kadar dayan"], [110, "Sonra kaç"]] },
  { shot: "barikat", dur: 130, titles: [[0, "3 yıldızda barikat ve çivili şerit"], [80, "Başka sokağa sap"]] },
  { shot: "radyo", dur: 90, titles: [[0, "Kendi radyo kanalları"]] },
];
export const AD_LEN = SEG.reduce((a, s) => a + s.dur, 0) + 90;

const Title: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 14 } });
  return <div style={{ position: "absolute", left: 40, bottom: 120, fontFamily: "Kanit", fontWeight: 700, fontSize: 50, color: "#fff", background: "rgba(8,9,12,.86)", borderLeft: "8px solid #e11d2e", padding: "4px 24px", transform: `translateX(${(1 - s) * -900}px)` }}>{text}</div>;
};

const Plate: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <div style={{ display: "flex", alignItems: "stretch", background: "#f5f5f2", border: "6px solid #111", borderRadius: 14, height: 120 * scale, boxShadow: "0 20px 60px rgba(0,0,0,.7)" }}>
    <div style={{ width: 62 * scale, background: "#1f3fbf", color: "#fff", fontFamily: "BebasNeue", fontSize: 44 * scale, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 10 * scale, borderRadius: "6px 0 0 6px" }}>TR</div>
    <div style={{ fontFamily: "BebasNeue", fontSize: 100 * scale, color: "#111", padding: `0 ${34 * scale}px`, display: "flex", alignItems: "center", letterSpacing: 6 * scale }}>KAÇAK PLAKA</div>
  </div>
);

const Intro: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12 } });
  const o = interpolate(f, [30, 40], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 18, opacity: o, background: "rgba(0,0,0,.45)" }}>
    <div style={{ transform: `scale(${0.7 + s * 0.3})` }}><Plate /></div>
    <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 42, color: "#fff", letterSpacing: 2, opacity: s }}>YENİ: AÇIK DÜNYA SUÇ GÜNCELLEMESİ</div>
  </AbsoluteFill>;
};

const End: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const a = spring({ frame: f - 2, fps, config: { damping: 13 } });
  const h = spring({ frame: f - 20, fps, config: { damping: 12 } });
  const fade = interpolate(f, [80, 90], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 26, opacity: fade }}>
    <div style={{ transform: `scale(${a})` }}><Plate scale={1.1} /></div>
    <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 40, color: "#fff", letterSpacing: 2, opacity: h, transform: `translateY(${(1 - h) * 40}px)` }}>Çal · sat · kaç · yarış · zengin ol</div>
  </AbsoluteFill>;
};

export const AcikDunya: React.FC = () => {
  useFonts();
  let at = 0;
  const parts = SEG.map((s) => { const from = at; at += s.dur; return { ...s, from }; });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {parts.map((p) => (<Sequence key={p.shot} from={p.from} durationInFrames={p.dur}><Clip dir="acikdunya" shot={p.shot} start={p.start || 0} count={(p.start || 0) + p.dur} punch={p.from > 0} /></Sequence>))}
      <Sequence from={0} durationInFrames={40}><Intro /></Sequence>
      {parts.flatMap((p) => p.titles.map(([t, text], k) => {
        const next = p.titles[k + 1] ? p.titles[k + 1][0] : p.dur;
        const from = p.from + t + (p.from === 0 && t === 0 ? 40 : 0), dur = p.from + next - from;
        return dur > 0 ? <Sequence key={p.shot + k} from={from} durationInFrames={dur}><Out dur={dur}><Title text={text} /></Out></Sequence> : null;
      }))}
      <Sequence from={at} durationInFrames={90}><Clip dir="acikdunya" shot="yaris" start={100} count={170} punch={false} blur={8} /><End /></Sequence>
    </AbsoluteFill>
  );
};
