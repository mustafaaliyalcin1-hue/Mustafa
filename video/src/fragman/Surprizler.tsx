import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useFonts, Clip, FlipLetters, Place, Out } from "./Fragman";

// Kaçak Plaka: sürprizler (easter egg) ve gizli kodlar.
// Kareler oyunun içinden çekildi: node video/scripts/surpriz_cekim.cjs → public/surpriz/<sahne>/0000.jpg ...
// Müzik render sonrası ffmpeg ile eklenir.
type Seg = { shot: string; dur: number; start?: number; titles: [number, string][] };
const SEG: Seg[] = [
  { shot: "kulce", dur: 120, titles: [[0, "Soygundan kalan 12 altın külçe"], [78, "Hepsini bul, ödülü kap"]] },
  { shot: "cay", dur: 110, start: 10, titles: [[0, "Şehirde gizli yerler var"], [60, "Dev çay bardağı: depo dolar"]] },
  { shot: "nazar", dur: 100, start: 5, titles: [[0, "Nazar boncuğu: polis izini kaybeder"]] },
  { shot: "dondurma", dur: 110, start: 5, titles: [[0, "Dondurmacı seni kandırır"], [55, "Üç kere uğra"]] },
  { shot: "kedi", dur: 75, start: 5, titles: [[0, "Mahallenin kedisi bir kod fısıldar"]] },
  { shot: "balon", dur: 100, start: 5, titles: [[0, "Gökyüzüne de bak"]] },
  { shot: "hali", dur: 90, start: 5, titles: [[0, "Uçan halıyı gördün mü?"]] },
  { shot: "son", dur: 95, start: 5, titles: [[0, "Şehrin sonuna git"]] },
  { shot: "kodlar", dur: 180, titles: [[0, "11 gizli kod"], [30, "GOKKUSAGI"], [60, "BALON"], [90, "KUTLAMA"], [120, "ZIPZIP"]] },
  { shot: "kar", dur: 80, titles: [[0, "KAR"]] },
  { shot: "panel", dur: 75, titles: [[0, "Diğer → Sürprizler: telefonda da yaz"]] },
];
export const SRP_LEN = SEG.reduce((a, s) => a + s.dur, 0) + 100;

const Title: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 13 } });
  const code = /^[A-Z]+$/.test(text);
  return <div style={{ position: "absolute", left: 40, top: 60, fontFamily: code ? "JetBrainsMono" : "BebasNeue", fontWeight: code ? 800 : 400, fontSize: code ? 54 : 64, color: code ? "#ffb347" : "#fff", background: "rgba(10,12,16,.82)", padding: "4px 22px", letterSpacing: code ? 6 : 1, transform: `translateX(${(1 - s) * -800}px)` }}>{code ? "KOD: " + text : text}</div>;
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const a = spring({ frame: f - 2, fps, config: { damping: 14 } });
  const h = spring({ frame: f - 20, fps, config: { damping: 12 } });
  const fade = interpolate(f, [86, 100], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 18, opacity: fade, flexDirection: "column", background: "rgba(0,0,0,.55)" }}>
      <div style={{ fontFamily: "BlackOpsOne", fontSize: 120, color: "#fff", letterSpacing: 6, transform: `scale(${0.7 + a * 0.3})`, opacity: a, textShadow: "0 8px 30px #000" }}>KAÇAK <span style={{ color: "#e3263b" }}>PLAKA</span></div>
      <div style={{ fontFamily: "BebasNeue", fontSize: 58, color: "#ffb347", opacity: h, transform: `translateY(${(1 - h) * 40}px)`, letterSpacing: 2 }}>Sürprizleri bul, kodları çöz</div>
    </AbsoluteFill>
  );
};

export const Surprizler: React.FC = () => {
  useFonts();
  let at = 0;
  const parts = SEG.map((s) => { const from = at; at += s.dur; return { ...s, from }; });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {parts.map((p) => (<Sequence key={p.shot} from={p.from} durationInFrames={p.dur}><Clip dir="surpriz" shot={p.shot} start={p.start || 0} count={(p.start || 0) + p.dur} punch={p.from > 0} /></Sequence>))}
      <Sequence from={0} durationInFrames={40}><Out dur={40}><Place at="center"><FlipLetters text="SÜRPRİZLER" font="BlackOpsOne" size={96} color="#ffb347" /></Place></Out></Sequence>
      {parts.flatMap((p) => p.titles.map(([t, text], k) => {
        const next = p.titles[k + 1] ? p.titles[k + 1][0] : p.dur;
        const from = p.from + t + (p.from === 0 && t === 0 ? 40 : 0), dur = p.from + next - from;
        return dur > 0 ? <Sequence key={p.shot + k} from={from} durationInFrames={dur}><Out dur={dur}><Title text={text} /></Out></Sequence> : null;
      }))}
      <Sequence from={at} durationInFrames={100}><Clip dir="surpriz" shot="kodlar" start={60} count={180} punch={false} blur={8} /><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
