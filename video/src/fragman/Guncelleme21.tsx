import React from "react";
import { AbsoluteFill, Img, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useFonts, Clip, FlipLetters, Place, Out } from "./Fragman";
import { End } from "./Tanitim";

// Binalar: gerçek fotoğraf cepheler (ambientCG), dış detaylar, girilebilen market/kafe/spor/otel (Poly Haven mobilyalar).
// Kareler oyunun içinden çekildi: node video/scripts/guncelleme21_cekim.cjs → public/guncelleme21/<sahne>/0000.jpg ...
// Müzik render sonrası ffmpeg ile eklenir.
type Seg = { shot: string; dur: number; start?: number; phone?: boolean; titles: [number, string][] };
const SEG: Seg[] = [
  { shot: "sokak", dur: 90, titles: [[0, "Gerçek fotoğraflardan bina cepheleri"]] },
  { shot: "cephe", dur: 75, titles: [[0, "Vitrinler, tenteler, tabelalar"]] },
  { shot: "kus", dur: 90, titles: [[0, "Yangın merdiveni, çatı, klimalar"]] },
  { shot: "otel", dur: 75, titles: [[0, "Binalara gir: otel lobisi"]] },
  { shot: "kafe", dur: 75, titles: [[0, "Kafede kahve iç, tatlı ye"]] },
  { shot: "market", dur: 75, titles: [[0, "Markette alışveriş"]] },
  { shot: "spor", dur: 75, titles: [[0, "Spor salonunda antrenman"]] },
];
export const G21_LEN = SEG.reduce((a, s) => a + s.dur, 0) + 90;

const Title: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 13 } });
  return <div style={{ position: "absolute", left: 40, top: 70, fontFamily: "BebasNeue", fontSize: 64, color: "#fff", background: "rgba(10,12,16,.8)", padding: "4px 22px", transform: `translateX(${(1 - s) * -800}px)` }}>{text}</div>;
};

const Phone: React.FC<{ count: number }> = ({ count }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14 } });
  const n = Math.min(count - 1, f);
  return (
    <AbsoluteFill>
      <Clip dir="guncelleme21" shot="surus" start={0} count={150} punch={false} blur={10} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 90 }}>
        <div style={{ width: 1010, height: 467, borderRadius: 46, background: "#0b0c0f", padding: 16, boxShadow: "0 30px 80px rgba(0,0,0,.7), inset 0 0 0 2px #2a2d33", transform: `translateY(${(1 - s) * 500}px) rotate(${(1 - s) * -6}deg)` }}>
          <Img src={staticFile(`guncelleme20/telefon/${String(n).padStart(4, "0")}.jpg`)} style={{ width: "100%", height: "100%", borderRadius: 32, objectFit: "cover", display: "block" }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Guncelleme21: React.FC = () => {
  useFonts();
  let at = 0;
  const parts = SEG.map((s) => { const from = at; at += s.dur; return { ...s, from }; });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {parts.map((p) => (<Sequence key={p.shot} from={p.from} durationInFrames={p.dur}>{p.phone ? <Phone count={120} /> : <Clip dir="guncelleme21" shot={p.shot} start={p.start || 0} count={(p.start || 0) + p.dur} punch={p.from > 0} />}</Sequence>))}
      <Sequence from={0} durationInFrames={40}><Out dur={40}><Place at="center"><FlipLetters text="BİNALAR" font="Monoton" size={92} color="#ff3b4e" /></Place></Out></Sequence>
      {parts.flatMap((p) => p.titles.map(([t, text], k) => {
        const next = p.titles[k + 1] ? p.titles[k + 1][0] : p.dur;
        const from = p.from + t + (p.from === 0 && t === 0 ? 40 : 0), dur = p.from + next - from;
        return dur > 0 ? <Sequence key={p.shot + k} from={from} durationInFrames={dur}><Out dur={dur}><Title text={text} /></Out></Sequence> : null;
      }))}
      <Sequence from={at} durationInFrames={90}><Clip dir="guncelleme21" shot="kus" start={20} count={90} punch={false} blur={7} /><End /></Sequence>
    </AbsoluteFill>
  );
};
