import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useFonts, Clip, Out } from "./Fragman";

// Kaçak Plaka güncellemesi: kamera, kapılar, kaza (1920x1080). Kareler: node video/scripts/kamera_kapi_kaza_cekim.cjs → public/kkk/<sahne>/0000.jpg ...
// Müzik render sonrası ffmpeg ile eklenir.
type Seg = { shot: string; dur: number; start?: number; titles: [number, string][] };
const SEG: Seg[] = [
  { shot: "kamera", dur: 175, start: 5, titles: [[45, "Kamerayı istediğin gibi çevir"], [115, "Telefonda ekranın sağını kaydır"]] },
  { shot: "kapi", dur: 180, start: 10, titles: [[0, "Binaların kapıları var"], [80, "Yaklaş, kapı açılır, içeri gir"]] },
  { shot: "kaza", dur: 190, start: 10, titles: [[0, "Duvara çarp"], [70, "Kaporta ezilir, parçalar kopar"]] },
];
export const KKK_LEN = SEG.reduce((a, s) => a + s.dur, 0) + 100;

const Title: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 14 } });
  return <div style={{ position: "absolute", left: 64, bottom: 90, fontFamily: "Kanit", fontWeight: 700, fontSize: 72, color: "#fff", background: "rgba(10,12,16,.82)", borderLeft: "10px solid #ff3b4e", padding: "6px 34px", transform: `translateX(${(1 - s) * -1200}px)` }}>{text}</div>;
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
  return <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", background: `rgba(0,0,0,${interpolate(f, [0, 45], [.55, 0], { extrapolateRight: "clamp" })})` }}><Plate scale={a * .8} /></AbsoluteFill>;
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const a = spring({ frame: f - 2, fps, config: { damping: 13 } });
  const h = spring({ frame: f - 22, fps, config: { damping: 10 } });
  const fade = interpolate(f, [84, 100], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 40, opacity: fade, background: "rgba(0,0,0,.55)" }}>
      <Plate scale={a} />
      <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 64, color: "#ffd34d", opacity: h, transform: `translateY(${(1 - h) * 50}px)` }}>Yeni güncelleme yayında</div>
    </AbsoluteFill>
  );
};

export const KameraKapiKaza: React.FC = () => {
  useFonts();
  let at = 0;
  const parts = SEG.map((s) => { const from = at; at += s.dur; return { ...s, from }; });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {parts.map((p) => (<Sequence key={p.shot} from={p.from} durationInFrames={p.dur}><Clip dir="kkk" shot={p.shot} start={p.start || 0} count={(p.start || 0) + p.dur} punch={p.from > 0} /></Sequence>))}
      <Sequence from={0} durationInFrames={50}><Out dur={50}><Opening /></Out></Sequence>
      {parts.flatMap((p) => p.titles.map(([t, text], k) => {
        const next = p.titles[k + 1] ? p.titles[k + 1][0] : p.dur;
        const from = p.from + t, dur = p.from + next - from;
        return dur > 0 ? <Sequence key={p.shot + k} from={from} durationInFrames={dur}><Out dur={dur}><Title text={text} /></Out></Sequence> : null;
      }))}
      <Sequence from={at} durationInFrames={100}><Clip dir="kkk" shot="kamera" start={60} count={180} punch={false} blur={7} /><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
