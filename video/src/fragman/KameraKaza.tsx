import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useFonts, Clip, FlipLetters, Place, Out } from "./Fragman";

// Kamera açıları (V tuşu) ve gerçekçi kaza güncellemesi.
// Kareler oyunun içinden: node video/scripts/kamera_kaza_cekim.cjs → public/kamerakaza/<sahne>/0000.jpg ...
// Müzik render sonrası ffmpeg ile eklenir.
type Seg = { shot: string; dur: number; start?: number; titles: [number, string][] };
const SEG: Seg[] = [
  { shot: "kaza0", dur: 150, start: 0, titles: [[0, "Gerçekçi kaza"], [70, "Ağır çekim + kaza kamerası"]] },
  { shot: "v_sine", dur: 180, start: 20, titles: [[0, "Sinematik kamera"], [90, "Kendiliğinden açı değiştirir"]] },
  { shot: "v_kaput", dur: 90, start: 10, titles: [[0, "Kaput kamerası"]] },
  { shot: "v_tampon", dur: 75, start: 10, titles: [[0, "Tampon kamerası"]] },
  { shot: "v_yakin", dur: 75, start: 10, titles: [[0, "Yakın takip"]] },
  { shot: "v_uzak", dur: 75, start: 10, titles: [[0, "Uzak takip"]] },
  { shot: "omuz", dur: 110, start: 5, titles: [[0, "Yürürken omuz üstü"]] },
  { shot: "kaza1", dur: 150, start: 0, titles: [[0, "Kıvılcım, cam kırığı, kopan parçalar"], [80, "Hastane yok, sürmeye devam"]] },
  { shot: "kaza2", dur: 120, start: 0, titles: [[0, "Kamerayı V tuşuyla değiştir"]] },
];
export const KK_LEN = SEG.reduce((a, s) => a + s.dur, 0) + 90;

const Title: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 13 } });
  return <div style={{ position: "absolute", left: 40, top: 70, fontFamily: "BebasNeue", fontSize: 64, color: "#fff", background: "rgba(10,12,16,.8)", padding: "4px 22px", transform: `translateX(${(1 - s) * -800}px)` }}>{text}</div>;
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const a = spring({ frame: f - 2, fps, config: { damping: 13 } });
  const h = spring({ frame: f - 20, fps, config: { damping: 10 } });
  const fade = interpolate(f, [76, 90], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 18, opacity: fade, background: "rgba(0,0,0,.55)" }}>
      <div style={{ fontFamily: "RubikMonoOne", fontSize: 104, color: "#fff", transform: `scale(${a})`, textShadow: "0 8px 30px #000" }}>KAÇAK <span style={{ color: "#ff3b4e" }}>PLAKA</span></div>
      <div style={{ fontFamily: "BebasNeue", fontSize: 64, color: "#ffd34d", opacity: h, transform: `translateY(${(1 - h) * 40}px)` }}>Yeni kameralar · gerçekçi kaza</div>
    </AbsoluteFill>
  );
};

export const KameraKaza: React.FC = () => {
  useFonts();
  let at = 0;
  const parts = SEG.map((s) => { const from = at; at += s.dur; return { ...s, from }; });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {parts.map((p) => (<Sequence key={p.shot} from={p.from} durationInFrames={p.dur}><Clip dir="kamerakaza" shot={p.shot} start={p.start || 0} count={(p.start || 0) + p.dur} punch={p.from > 0} /></Sequence>))}
      <Sequence from={0} durationInFrames={40}><Out dur={40}><Place at="center"><FlipLetters text="KAMERA + KAZA" font="Monoton" size={84} color="#ff3b4e" /></Place></Out></Sequence>
      {parts.flatMap((p) => p.titles.map(([t, text], k) => {
        const next = p.titles[k + 1] ? p.titles[k + 1][0] : p.dur;
        const from = p.from + t + (p.from === 0 && t === 0 ? 40 : 0), dur = p.from + next - from;
        return dur > 0 ? <Sequence key={p.shot + k} from={from} durationInFrames={dur}><Out dur={dur}><Title text={text} /></Out></Sequence> : null;
      }))}
      <Sequence from={at} durationInFrames={90}><Clip dir="kamerakaza" shot="v_sine" start={200} count={300} punch={false} blur={7} /><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
