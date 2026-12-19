import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useFonts, Clip, Out } from "./Fragman";

// Kaçak Plaka büyük güncelleme tanıtımı (1920x1080). Kareler: node video/scripts/gta_guncelleme_cekim.cjs → public/gtaguncelleme/<sahne>/0000.jpg ...
// Müzik render sonrası ffmpeg ile eklenir. Türkçe yazılar Kanit (Bebas'ta İ yok).
type Seg = { shot: string; dur: number; start?: number; count: number; titles: [number, string, string?][] };
const SEG: Seg[] = [
  { shot: "bina", dur: 115, start: 5, count: 120, titles: [[10, "Yeni binalar", "İçe gömük pencereler, balkonlar, klimalar"]] },
  { shot: "gunbatimi", dur: 145, start: 5, count: 150, titles: [[0, "Güneş doğar, batar", "Gölgeler gün boyu yer değiştirir"], [85, "Gece pencereler yanar"]] },
  { shot: "yildiz", dur: 115, start: 5, count: 120, titles: [[0, "6 yıldız aranma", "Polis, SWAT, ordu"]] },
  { shot: "soygun", dur: 120, start: 10, count: 130, titles: [[0, "Banka ve market soygunu"]] },
  { shot: "kargec", dur: 140, start: 8, count: 150, titles: [[0, "Karakter değiştir", "Sol üstteki tuş ya da Tab"]] },
  { shot: "tekne", dur: 120, start: 10, count: 130, titles: [[0, "Ada şehri", "Teknene bin, denize açıl"]] },
  { shot: "goktasi", dur: 140, start: 10, count: 150, titles: [[0, "Şehrin dışına çıkma", "Gökten göktaşı düşer"]] },
  { shot: "benzin", dur: 95, start: 5, count: 100, titles: [[0, "Benzinlik", "Benzin sınırlı, araban tamir olur"]] },
];
export const GG_LEN = SEG.reduce((a, s) => a + s.dur, 0) + 100;

const Title: React.FC<{ text: string; sub?: string }> = ({ text, sub }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 14 } });
  const s2 = spring({ frame: f - 9, fps, config: { damping: 14 } });
  return (
    <div style={{ position: "absolute", left: 64, bottom: 80, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10 }}>
      <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 76, color: "#fff", background: "rgba(10,12,16,.84)", borderLeft: "10px solid #ff3b4e", padding: "4px 30px", transform: `translateX(${(1 - s) * -1200}px)` }}>{text}</div>
      {sub ? <div style={{ fontFamily: "Kanit", fontSize: 40, color: "#e8e8e8", background: "rgba(10,12,16,.72)", padding: "4px 24px", marginLeft: 10, transform: `translateX(${(1 - s2) * -1200}px)` }}>{sub}</div> : null}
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
  const h = spring({ frame: f - 16, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 26, background: `rgba(0,0,0,${interpolate(f, [0, 60], [.6, 0], { extrapolateRight: "clamp" })})` }}>
      <Plate scale={a * .8} />
      <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 64, color: "#ffd34d", opacity: h, textShadow: "0 4px 20px rgba(0,0,0,.8)" }}>Büyük güncelleme</div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const a = spring({ frame: f - 2, fps, config: { damping: 13 } });
  const h = spring({ frame: f - 22, fps, config: { damping: 10 } });
  const fade = interpolate(f, [84, 100], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 40, opacity: fade, background: "rgba(0,0,0,.55)" }}>
      <Plate scale={a} />
      <div style={{ fontFamily: "Kanit", fontWeight: 700, fontSize: 72, color: "#ffd34d", opacity: h, transform: `translateY(${(1 - h) * 50}px)` }}>Ada senin. Yakalanma.</div>
    </AbsoluteFill>
  );
};

export const GtaGuncelleme: React.FC = () => {
  useFonts();
  let at = 0;
  const parts = SEG.map((s) => { const from = at; at += s.dur; return { ...s, from }; });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {parts.map((p) => (<Sequence key={p.shot} from={p.from} durationInFrames={p.dur}><Clip dir="gtaguncelleme" shot={p.shot} start={p.start || 0} count={p.count} punch={p.from > 0} /></Sequence>))}
      <Sequence from={0} durationInFrames={70}><Out dur={70}><Opening /></Out></Sequence>
      {parts.flatMap((p) => p.titles.map(([t, text, sub], k) => {
        const t0 = p.from + (p.from === 0 ? Math.max(t, 70) : t);
        const next = p.titles[k + 1] ? p.titles[k + 1][0] : p.dur;
        const dur = p.from + next - t0;
        return dur > 0 ? <Sequence key={p.shot + k} from={t0} durationInFrames={dur}><Out dur={dur}><Title text={text} sub={sub} /></Out></Sequence> : null;
      }))}
      <Sequence from={at} durationInFrames={100}><Clip dir="gtaguncelleme" shot="tekne" start={20} count={130} punch={false} blur={7} /><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
