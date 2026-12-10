import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useFonts, Clip, Out } from "./Fragman";

// Kaçak Plaka: kendi fizik motoru tanıtımı (1920x1080). Kareler: node video/scripts/fizik_cekim.cjs → public/fizik/<sahne>/0000.jpg ...
// Müzik render sonrası ffmpeg ile eklenir. Türkçe yazılar Kanit (Bebas'ta İ yok).
type Seg = { shot: string; dur: number; start?: number; title: string; note: string };
const SEG: Seg[] = [
  { shot: "kalkis", dur: 120, start: 8, title: "Patinajlı kalkış", note: "Pacejka lastik modeli · çekiş kontrolü kapalı" },
  { shot: "drift", dur: 100, start: 0, title: "El freniyle drift", note: "Birleşik kayma · yük aktarımı · lastik izi ve duman" },
  { shot: "viraj", dur: 54, start: 4, title: "Gerçek süspansiyon", note: "Yay, amortisör, viraj demiri · 240 Hz" },
  { shot: "trafik", dur: 115, start: 10, title: "Yandan çarpma", note: "Kütle, eylemsizlik, sürtünme · ardışık itki çözücü" },
  { shot: "yaya", dur: 105, start: 22, title: "Bez bebek yaya", note: "15 eklemli Verlet iskelet" },
  { shot: "direk", dur: 60, start: 36, title: "Kopan direkler", note: "Darbe eşiğini aşınca devrilir" },
  { shot: "esya", dur: 100, start: 28, title: "Dağılan barikat", note: "Koni, varil, sandık, bariyer · her biri ayrı cisim" },
];
export const FZ_LEN = SEG.reduce((a, s) => a + s.dur, 0) + 110;

const Title: React.FC<{ text: string; note: string; dur: number }> = ({ text, note, dur }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 15 } });
  const s2 = spring({ frame: f - 10, fps, config: { damping: 15 } });
  const out = interpolate(f, [dur - 12, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 72, bottom: 92, opacity: out }}>
      <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 78, lineHeight: 1.05, color: "#fff", background: "rgba(10,12,16,.84)", borderLeft: "10px solid #ff3b4e", padding: "8px 34px 12px", transform: `translateX(${(1 - s) * -1300}px)` }}>{text}</div>
      <div style={{ fontFamily: "Kanit", fontSize: 36, color: "#d8dde6", background: "rgba(10,12,16,.7)", padding: "6px 34px 8px 44px", marginTop: 8, display: "inline-block", transform: `translateX(${(1 - s2) * -1300}px)` }}>{note}</div>
    </div>
  );
};

const Plate: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <div style={{ display: "flex", alignItems: "stretch", border: "8px solid #111", borderRadius: 18, background: "#f4f4f0", transform: `scale(${scale})`, boxShadow: "0 20px 60px rgba(0,0,0,.6)" }}>
    <div style={{ background: "#1f47b8", color: "#fff", fontFamily: "BebasNeue", fontSize: 54, padding: "0 18px", display: "flex", alignItems: "flex-end", paddingBottom: 14 }}>TR</div>
    <div style={{ fontFamily: "RubikMonoOne", fontSize: 140, color: "#111", padding: "6px 44px" }}>KAÇAK <span style={{ color: "#c8102e" }}>PLAKA</span></div>
  </div>
);

const Opening: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const a = spring({ frame: f - 3, fps, config: { damping: 12 } });
  const b = spring({ frame: f - 16, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 34, background: `rgba(0,0,0,${interpolate(f, [0, 60], [.6, .15], { extrapolateRight: "clamp" })})` }}>
      <Plate scale={a * .72} />
      <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 70, color: "#ffd34d", opacity: b, transform: `translateY(${(1 - b) * 40}px)`, textShadow: "0 4px 24px rgba(0,0,0,.8)" }}>Yeni fizik motoru</div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const a = spring({ frame: f - 2, fps, config: { damping: 13 } });
  const h = spring({ frame: f - 20, fps, config: { damping: 11 } });
  const fade = interpolate(f, [94, 110], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 40, opacity: fade, background: "rgba(0,0,0,.55)" }}>
      <Plate scale={a} />
      <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 64, color: "#ffd34d", opacity: h, transform: `translateY(${(1 - h) * 50}px)` }}>Her çarpışma gerçek fizikle</div>
    </AbsoluteFill>
  );
};

export const Fizik: React.FC = () => {
  useFonts();
  let at = 0;
  const parts = SEG.map((s) => { const from = at; at += s.dur; return { ...s, from }; });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {parts.map((p) => (<Sequence key={p.shot} from={p.from} durationInFrames={p.dur}><Clip dir="fizik" shot={p.shot} start={p.start || 0} count={(p.start || 0) + p.dur} punch={p.from > 0} /></Sequence>))}
      <Sequence from={0} durationInFrames={70}><Out dur={70}><Opening /></Out></Sequence>
      {parts.map((p) => {
        const from = p.from + (p.from === 0 ? 62 : 6), dur = p.from + p.dur - from;
        return <Sequence key={p.shot + "t"} from={from} durationInFrames={dur}><Title text={p.title} note={p.note} dur={dur} /></Sequence>;
      })}
      <Sequence from={at} durationInFrames={110}><Clip dir="fizik" shot="kalkis" start={20} count={130} punch={false} blur={7} /><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
