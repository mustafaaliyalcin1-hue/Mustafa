import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";

// DUYGU-OKU tanıtımı (yatay 1920x1080, 30 fps). Görüntü: video/scripts/duygu_oku_cekim.cjs → public/duyguoku/<sahne>.mp4
// Yazı tipleri duygu-oku/src/temel/*.woff2 (public/duyguoku'ya kopyalanır). Sesler (anlatıcı, müzik, ortam): ElevenLabs, public/duygu-ses/. (İlk sürümün sentez müziği: scripts/muzik_synth_duygu.py)
const X = 14; // yumuşak geçiş
const KREM = "#f8efdc", KOYU = "#0b2730", ALTIN = "#ffd98f";
// [sahne, süre(kare)] — klipler çekimdeki uzunluklarından kısa ya da eşit
const S: [string, number][] = [["acilis", 204], ["adalar", 280], ["secim", 174], ["yolculuk", 316], ["fener", 142], ["telefon", 130], ["kapanis", 150]];
export const DUYGU_LEN = S.reduce((a, s) => a + s[1], 0);
const BAS = S.reduce<Record<string, number>>((m, [a], i) => ({ ...m, [a]: S.slice(0, i).reduce((t, s) => t + s[1], 0) }), {});
const kip = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.2, 0.7, 0.2, 1) } as const;

const useFontlar = () => {
  const [h] = useState(() => delayRender("yazı tipleri"));
  useEffect(() => {
    const tr = "U+011E, U+011F, U+0130, U+015E, U+015F";
    Promise.all(([["Lexend", "lexend-a"], ["Lexend", "lexend-b", tr], ["Literata", "literata-a"], ["Literata", "literata-b", tr]] as const).map(([ad, d, u]) =>
      new FontFace(ad, `url(${staticFile(`duyguoku/${d}.woff2`)})`, { weight: "100 900", ...(u ? { unicodeRange: u } : {}) }).load().then((f) => document.fonts.add(f))))
      .then(() => continueRender(h));
  }, [h]);
};
const Klip: React.FC<{ ad: string; style?: React.CSSProperties }> = ({ ad, style }) => <OffthreadVideo muted src={staticFile(`duyguoku/${ad}.mp4`)} style={{ width: "100%", height: "100%", objectFit: "cover", ...style }} />;
const Yazi: React.FC<{ a: number; b: number; ust: string; alt?: string; boy?: number; stil?: React.CSSProperties }> = ({ a, b, ust, alt, boy = 58, stil }) => {
  const f = useCurrentFrame(), g = interpolate(f, [a, a + 22], [0, 1], kip), c = interpolate(f, [b - 14, b], [1, 0], kip);
  return (
    <div style={{ position: "absolute", opacity: g * c, transform: `translateY(${(1 - g) * 22}px)`, ...stil }}>
      <div style={{ font: `600 ${boy}px/1.15 Literata`, color: KREM, letterSpacing: "-0.01em", textWrap: "balance" }}>{ust}</div>
      {alt && <div style={{ font: "400 29px/1.5 Lexend", color: "#dbe6df", marginTop: 14, textWrap: "balance" }}>{alt}</div>}
    </div>
  );
};
// Anlatıcı: [ses, sahne, sahne içi kare, süre(kare), altyazı]
const SOZ: [string, string, number, number, string][] = [
  ["s1", "acilis", 26, 93, "Bazen ne hissettiğini söylemek zordur…"], ["s2", "acilis", 124, 76, "Burada her duygunun bir adası var."],
  ["s3", "adalar", 14, 53, "Fırtınalı bir kayalık…"], ["s4", "adalar", 104, 66, "Işığı açık iki pencere…"], ["s5", "adalar", 208, 61, "Geceyi tarayan bir fener."],
  ["s6", "secim", 4, 72, "Birine yaklaş, adını bul."], ["s7", "secim", 88, 110, "Sonra kitap açılsın, öykü seni içine alsın."],
  ["s8", "yolculuk", 50, 99, "Sayfalar ilerledikçe gökyüzü de değişir."], ["s9", "fener", 2, 126, "Defterine eklediğin her sözcük, ağaçta bir fener yakar."],
  ["s10", "kapanis", 34, 87, ""],
];
const Altyazi: React.FC<{ n: number; children: React.ReactNode }> = ({ n, children }) => {
  const f = useCurrentFrame(), o = Math.min(interpolate(f, [0, 9], [0, 1], kip), interpolate(f, [n + 4, n + 14], [1, 0], kip));
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 58, display: "flex", justifyContent: "center", opacity: o }}><div style={{ background: "rgba(7,27,34,.86)", color: KREM, font: "500 40px/1.35 Literata", padding: "14px 32px 16px", borderRadius: 16 }}>{children}</div></div>;
};
// Müzik, anlatıcı konuşurken kısılır
const konusma = (f: number) => Math.max(0, ...SOZ.map(([, s, k, n]) => { const a = BAS[s] + k; return Math.min(interpolate(f, [a - 14, a], [0, 1], kip), interpolate(f, [a + n, a + n + 24], [1, 0], kip)); }));
const Efekt: React.FC<{ ad: string; s: string; k: number; n: number; g: number }> = ({ ad, s, k, n, g }) => <Sequence from={BAS[s] + k} durationInFrames={n}><Audio src={staticFile(`duygu-ses/${ad}.mp3`)} volume={(f) => g * Math.min(interpolate(f, [0, 14], [0, 1], kip), interpolate(f, [n - 20, n], [1, 0], kip))} /></Sequence>;
const Sesler: React.FC = () => (
  <>
    <Audio src={staticFile("duygu-ses/muzik.mp3")} volume={(f) => (0.62 - 0.36 * konusma(f)) * interpolate(f, [0, 20], [0, 1], kip) * interpolate(f, [DUYGU_LEN - 50, DUYGU_LEN], [1, 0], kip)} />
    <Efekt ad="gerilim" s="adalar" k={-10} n={106} g={0.5} /><Efekt ad="bag" s="adalar" k={80} n={116} g={0.5} /><Efekt ad="kesif" s="adalar" k={184} n={112} g={0.45} />
    <Efekt ad="sayfa" s="secim" k={128} n={46} g={0.8} /><Efekt ad="balina" s="yolculuk" k={196} n={118} g={0.6} />
    {[0, 1, 2, 3, 4, 5].map((i) => <Sequence key={i} from={BAS.fener + 15 + i * 18} durationInFrames={50}><Audio src={staticFile("duygu-ses/fener.mp3")} volume={0.3} playbackRate={1 + (i % 3) * 0.12} /></Sequence>)}
    {SOZ.map(([a, s, k, n]) => <Sequence key={a} from={BAS[s] + k} durationInFrames={n + 6}><Audio src={staticFile(`duygu-ses/${a}.mp3`)} volume={1} /></Sequence>)}
  </>
);
const Sahne: React.FC<{ ad: string; ic: React.ReactNode }> = ({ ad, ic }) => {
  const i = S.findIndex((s) => s[0] === ad), on = i ? X : 0;
  return <Sequence from={BAS[ad] - on} durationInFrames={S[i][1] + on} name={ad}><Gecis ilk={!i}>{ic}</Gecis></Sequence>;
};
const Gecis: React.FC<{ ilk: boolean; children: React.ReactNode }> = ({ ilk, children }) => <AbsoluteFill style={{ opacity: ilk ? 1 : interpolate(useCurrentFrame(), [0, X], [0, 1], kip) }}>{children}</AbsoluteFill>;
const Perde: React.FC<{ y: string }> = ({ y }) => <AbsoluteFill style={{ background: y }} />;

const Telefon: React.FC = () => {
  const f = useCurrentFrame(), g = interpolate(f, [0, 34], [0, 1], kip);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(120deg,#0b2730,#1d5260 70%,#7d6a5c)", perspective: 2200 }}>
      <div style={{ position: "absolute", right: 330, top: 60, width: 444, height: 960, borderRadius: 62, background: "#10191c", padding: 13, boxShadow: "0 40px 90px rgba(0,0,0,.45), inset 0 0 0 2px #3c5157", transform: `translateY(${(1 - g) * 70}px) rotateY(${-22 + 12 * g + f * 0.03}deg) rotateX(3deg)` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 50, overflow: "hidden" }}><Klip ad="telefon" /></div>
      </div>
      <Yazi a={14} b={900} ust="Telefonda da aynı dünya" alt="Uygulama kurmadan, bağlantıya dokununca açılır." boy={70} stil={{ left: 150, top: 400, width: 800 }} />
    </AbsoluteFill>
  );
};
const Kapanis: React.FC = () => {
  const f = useCurrentFrame(), g = interpolate(f, [16, 46], [0, 1], kip), son = interpolate(f, [140, 163], [0, 1], kip);
  return (
    <AbsoluteFill>
      <Klip ad="kapanis" />
      <Perde y={`linear-gradient(180deg,rgba(7,27,34,${0.86 * g}) 0,rgba(7,27,34,${0.55 * g}) 34%,rgba(7,27,34,0) 60%)`} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 96, textAlign: "center", opacity: g, transform: `translateY(${(1 - g) * 20}px)` }}>
        <div style={{ font: "600 124px/1 Literata", color: KREM, letterSpacing: "-0.02em" }}>DUYGU-OKU</div>
        <div style={{ font: "400 36px/1.4 Literata", color: "#e6ebe0", marginTop: 24 }}>Bir duygu seç, kitap oradan açılsın.</div>
        <div style={{ display: "inline-block", font: "500 26px/1 Lexend", color: "#2c2210", background: ALTIN, borderRadius: 16, padding: "18px 26px", marginTop: 32 }}>mustafaaliyalcin1-hue.github.io/Mustafa/duygu-oku</div>
      </div>
      <AbsoluteFill style={{ background: KOYU, opacity: son }} />
    </AbsoluteFill>
  );
};
export const DuyguOku: React.FC = () => {
  useFontlar();
  return (
    <AbsoluteFill style={{ background: KOYU }}>
      <Sesler />
      <Sahne ad="acilis" ic={<Klip ad="acilis" />} />
      <Sahne ad="adalar" ic={<Klip ad="adalar" />} />
      <Sahne ad="secim" ic={<Klip ad="secim" />} />
      <Sahne ad="yolculuk" ic={<Klip ad="yolculuk" />} />
      <Sahne ad="fener" ic={<Klip ad="fener" />} />
      <Sahne ad="telefon" ic={<Telefon />} />
      <Sahne ad="kapanis" ic={<Kapanis />} />
      {SOZ.filter((x) => x[4]).map(([a, s, k, n, y]) => <Sequence key={a} from={BAS[s] + k} durationInFrames={n + 14}><Altyazi n={n}>{y}</Altyazi></Sequence>)}
    </AbsoluteFill>
  );
};
