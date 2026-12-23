import React, { useEffect, useState } from "react";
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";

// DUYGU-OKU tanıtımı (yatay 1920x1080, 30 fps). Görüntü: video/scripts/duygu_oku_cekim.cjs → public/duyguoku/<sahne>.mp4
// Yazı tipleri duygu-oku/src/temel/*.woff2 (public/duyguoku'ya kopyalanır). Müzik: scripts/muzik_synth_duygu.py, render sonrası ffmpeg ile eklenir.
const X = 14; // yumuşak geçiş
const KREM = "#f8efdc", KOYU = "#0b2730", ALTIN = "#ffd98f";
// [sahne, süre(kare)] — klipler çekimdeki uzunluklarından kısa ya da eşit
const S: [string, number][] = [["acilis", 210], ["adalar", 292], ["secim", 174], ["oturum", 166], ["analiz", 138], ["telefon", 156], ["kapanis", 150]];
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
// Altyazı şeridi: açık zeminli sahnelerde de okunur
const Serit: React.FC<{ a: number; b: number; ust?: boolean; children: React.ReactNode }> = ({ a, b, ust, children }) => {
  const f = useCurrentFrame(), g = interpolate(f, [a, a + 18], [0, 1], kip), c = interpolate(f, [b - 12, b], [1, 0], kip);
  return <div style={{ position: "absolute", left: 0, right: 0, [ust ? "top" : "bottom"]: ust ? 34 : 54, display: "flex", justifyContent: "center", opacity: g * c, transform: `translateY(${(1 - g) * 18}px)` }}><div style={{ background: "rgba(9,35,43,.94)", color: KREM, font: "500 34px/1.35 Lexend", padding: "18px 34px", borderRadius: 18 }}>{children}</div></div>;
};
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
  const f = useCurrentFrame(), g = interpolate(f, [16, 46], [0, 1], kip), son = interpolate(f, [138, 162], [0, 1], kip);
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
      <Sahne ad="acilis" ic={<><Klip ad="acilis" /><Perde y="linear-gradient(0deg,rgba(7,27,34,.94) 0,rgba(7,27,34,.72) 18%,rgba(7,27,34,0) 44%)" /><Yazi a={22} b={104} ust="Bazen ne hissettiğini söylemek zordur." stil={{ left: 0, right: 0, bottom: 96, textAlign: "center" }} /><Yazi a={108} b={208} ust="Bir öykü, o duyguya ad bulmana yardım edebilir." stil={{ left: 0, right: 0, bottom: 96, textAlign: "center" }} /></>} />
      <Sahne ad="adalar" ic={<Klip ad="adalar" />} />
      <Sahne ad="secim" ic={<Klip ad="secim" />} />
      <Sahne ad="oturum" ic={<><Klip ad="oturum" /><Serit a={20} b={84} ust>Seçtiğin duyguya yakın öyküler önerilir</Serit></>} />
      <Sahne ad="analiz" ic={<><Klip ad="analiz" /><Serit a={20} b={150}>Arkasında dokuz bölümlük proje analizi var</Serit></>} />
      <Sahne ad="telefon" ic={<Telefon />} />
      <Sahne ad="kapanis" ic={<Kapanis />} />
    </AbsoluteFill>
  );
};
