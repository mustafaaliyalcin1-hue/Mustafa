import React from "react";
import { AbsoluteFill, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Dunya3D, SAHNELER_TAM } from "./Freed";
import { VURUS } from "./vurus";

/** "Freed from Desire" — şarkının tamamı, sözlü kinetik tipografi (referans: motion showreel).
 *  Her söz grubu farklı bir tarzda: kinetik maske, desenli zemin, gökkuşağı şerit, derinlik tüneli, arkadan ışık,
 *  stil değiştiren (morf) yazı, büyük tipografi kartı ve 3D dünya. Kırmızı top bütün sahneleri bağlayan motif. */
export const SURE = 215.7;
const W = 1080, H = 1920, CY = 880;

type Stil = "kinetik" | "desen" | "serit" | "derinlik" | "isik" | "morf" | "baslik" | "3d" | "top" | "son";
type Gecis = "top" | "kaydir" | "kes" | "zoom";
type Satir = [string, number][];
type G = { a: number; b: number; stil: Stil; v?: number; satir?: Satir[]; gecis?: Gecis; sabit?: boolean };

const sat = (metin: string, ts: number[]): Satir[] => { let i = 0; return metin.split("|").map((l) => l.split(" ").map((w) => [w, ts[i++]] as [string, number])); };

// ---------- zaman çizelgesi (şarkı saniyesi) ----------
const NA_DONGU: [Stil, number][] = [["morf", 0], ["desen", 0], ["morf", 1], ["serit", 0], ["morf", 2], ["kinetik", 0], ["morf", 3], ["isik", 0], ["derinlik", 0], ["desen", 1], ["kinetik", 1], ["derinlik", 2]];
let naSayac = 0;
function na(a: number, b: number): G[] {
  const v = VURUS.filter((x) => x >= a - 0.05 && x < b - 0.2);
  const out: G[] = [];
  for (let i = 0; i < v.length; i += 8) {
    const grup = v.slice(i, i + 8);
    const [stil, vv] = NA_DONGU[naSayac++ % NA_DONGU.length];
    const ts = grup.map((x) => x);
    const n = stil === "serit" ? "na" : "NA";
    const satirlar = Array.from({ length: Math.ceil(ts.length / 2) }, (_, r) => (ts.length - r * 2 >= 2 ? `${n} ${n}` : n)).join("|");
    out.push({ a: i === 0 ? a : grup[0] - 0.05, b: i + 8 < v.length ? v[i + 8] - 0.05 : b, stil, v: vv, sabit: true, satir: sat(satirlar, ts) });
  }
  return out;
}
const BEAT = 60 / 129.2;
const NAK2 = [0, 1, 2, 3].map((k) => 118.96 + 8 * BEAT * k);
const NAK2_STIL: [Stil, Stil][] = [["isik", "serit"], ["desen", "kinetik"], ["derinlik", "morf"]];

export const ZAMAN: G[] = [
  // giriş: söz yok, yalnız başlık kartı
  { a: 0, b: 13.35, stil: "baslik", satir: sat("FREED|FROM|DESIRE", [1.05, 2.07, 3.0]) },
  { a: 13.35, b: 21.2, stil: "3d", gecis: "top" },
  { a: 21.2, b: 23.25, stil: "derinlik", satir: sat("MY LOVE HAS GOT NO FAME", [21.26, 21.78, 22.18, 22.36, 22.62, 22.8]) },
  { a: 23.25, b: 24.9, stil: "isik", satir: sat("HE'S GOT HIS|STRONG|BELIEFS", [23.3, 23.82, 24.02, 24.2, 24.5]) },
  { a: 24.9, b: 26.95, stil: "kinetik", v: 1, satir: sat("MY LOVE HAS GOT NO MONEY", [24.98, 25.56, 25.88, 26.08, 26.32, 26.52]) },
  { a: 26.95, b: 29.05, stil: "morf", satir: sat("HE'S GOT HIS|STRONG|BELIEFS", [27.02, 27.58, 27.78, 27.94, 28.24]) },
  { a: 29.05, b: 31.65, stil: "desen", v: 1, satir: sat("WANT|MORE|AND MORE", [29.18, 29.78, 30.08, 30.26]) },
  { a: 31.65, b: 33.2, stil: "kinetik", satir: sat("PEOPLE JUST WANT MORE AND MORE", [31.72, 32.02, 32.36, 32.62, 32.9, 33.04]) },
  { a: 33.2, b: 35.55, stil: "serit", satir: sat("freedom|and love", [33.28, 33.58, 33.98]) },
  { a: 35.55, b: 37.05, stil: "isik", satir: sat("WHAT HE'S|LOOKING|FOR", [35.64, 36.06, 36.34, 36.58]) },
  { a: 37.05, b: 38.95, stil: "morf", satir: sat("WANT MORE|AND MORE", [37.1, 37.26, 37.52, 37.68]) },
  { a: 38.95, b: 40.65, stil: "desen", v: 2, satir: sat("PEOPLE JUST|WANT MORE|AND MORE", [39.04, 39.48, 39.84, 40.08, 40.34, 40.52]) },
  { a: 40.65, b: 43.05, stil: "derinlik", v: 1, satir: sat("FREEDOM AND LOVE", [40.72, 41.08, 41.42]) },
  { a: 43.05, b: 44.44, stil: "kinetik", v: 1, satir: sat("WHAT HE'S LOOKING FOR", [43.14, 43.5, 43.8, 44.02]) },
  { a: 44.44, b: 58.6, stil: "3d", gecis: "zoom" },
  ...na(58.6, 88.25),
  { a: 88.25, b: 90.5, stil: "kinetik", satir: sat("MY LOVE HAS GOT NO MONEY", [88.34, 88.9, 89.18, 89.46, 89.6, 89.8]) },
  { a: 90.5, b: 91.8, stil: "desen", satir: sat("HE'S GOT HIS|STRONG|BELIEFS", [90.58, 90.84, 91.06, 91.22, 91.52]) },
  { a: 91.8, b: 94.2, stil: "serit", satir: sat("my love|has got|no power", [91.86, 92.56, 92.87, 93.18, 93.26, 93.5]) },
  { a: 94.2, b: 95.65, stil: "isik", satir: sat("HE'S GOT HIS|STRONG|BELIEFS", [94.3, 94.58, 94.78, 94.98, 95.26]) },
  { a: 95.65, b: 97.65, stil: "derinlik", v: 2, satir: sat("MY LOVE HAS GOT NO FAME", [95.72, 96.3, 96.61, 96.92, 97.0, 97.28]) },
  { a: 97.65, b: 99.28, stil: "morf", satir: sat("HE'S GOT HIS|STRONG|BELIEFS", [97.74, 98.26, 98.48, 98.7, 98.96]) },
  { a: 99.28, b: 101.6, stil: "baslik", satir: sat("MY LOVE|HAS GOT|NO MONEY", [99.34, 100.02, 100.32, 100.62, 100.74, 100.96]) },
  { a: 101.6, b: 103.45, stil: "kinetik", v: 1, satir: sat("HE'S GOT HIS STRONG BELIEFS", [101.7, 102.02, 102.22, 102.4, 102.7]) },
  { a: 103.45, b: 118.9, stil: "3d", gecis: "top" },
  ...NAK2.slice(0, 3).flatMap((F, k): G[] => [
    { a: F - 0.06, b: F + 2.05, stil: NAK2_STIL[k][0], v: k, satir: sat("FREED|FROM|DESIRE", [F, F + 0.94, F + 1.3]) },
    { a: F + 2.05, b: F + 8 * BEAT - 0.06, stil: NAK2_STIL[k][1], v: k,
      satir: sat(NAK2_STIL[k][1] === "serit" ? "mind and|senses|purified" : "MIND AND|SENSES|PURIFIED", [F + 2.12, F + 2.8, F + 3.04, F + 3.3]) },
  ]),
  { a: NAK2[3] - 0.06, b: 132.4, stil: "baslik", v: 1, satir: sat("FREED|FROM|DESIRE", [NAK2[3], NAK2[3] + 0.94, NAK2[3] + 1.3]) },
  // enstrümantal yükseliş: söz yok, yalnız tünel ve top
  { a: 132.4, b: 144.9, stil: "derinlik", v: 3, gecis: "zoom", satir: [] },
  ...na(144.9, 175.0),
  { a: 175.0, b: 177.8, stil: "top" },
  ...na(177.8, 205.0),
  { a: 205.0, b: 207.6, stil: "kinetik", v: 1, satir: sat("NA NA NA NA NA NA NA NA", [205.2, 205.74, 205.84, 206.24, 206.72, 206.86, 207.12, 207.28]) },
  { a: 207.6, b: SURE, stil: "son", satir: sat("FREED|FROM|DESIRE", [207.75, 208.2, 208.65]), gecis: "top" },
];

// ---------- yardımcılar ----------
const FONT = `
@font-face{font-family:AntonF;src:url(${staticFile("fonts/Anton-Regular.ttf")}) format('truetype')}
@font-face{font-family:MontF;src:url(${staticFile("fonts/Montserrat-Black.ttf")}) format('truetype');font-weight:900}
@font-face{font-family:UnbF;src:url(${staticFile("fonts/unbounded-latin-900-normal.woff2")}) format('woff2');font-weight:900}
@font-face{font-family:InterF;src:url(${staticFile("fonts/inter-latin-700-normal.woff2")}) format('woff2');font-weight:700}`;
const kel = (x: number) => Math.min(1, Math.max(0, x));
const eo = (x: number) => 1 - Math.pow(1 - kel(x), 3);
const eio = (x: number) => { x = kel(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const rnd = (n: number) => { const x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
const ORAN: Record<string, number> = { AntonF: 0.55, MontF: 0.82, UnbF: 0.98 };
const sigdir = (metin: string, font: string, maxW: number, maxFs: number) => Math.min(maxFs, maxW / (Math.max(1, metin.length) * (ORAN[font] ?? 0.6) * (metin === metin.toLowerCase() ? 0.78 : 1)));
type K = { w: string; t: number; li: number; wi: number; i: number };
const duz = (g: G): K[] => { let i = 0; return (g.satir ?? []).flatMap((s, li) => s.map(([w, t], wi) => ({ w, t, li, wi, i: i++ }))); };
const sonKelime = (ks: K[], t: number) => { let k = -1; ks.forEach((x, i) => { if (t >= x.t) k = i; }); return k; };
const yay = (u: number, fps: number, d = 12) => (u < 0 ? 0 : spring({ frame: u * fps, fps, config: { damping: d, stiffness: 170 } }));

const Top: React.FC<{ x: number; y: number; r?: number; golgeY?: number; o?: number }> = ({ x, y, r = 38, golgeY, o = 1 }) => (
  <>
    {golgeY !== undefined && <div style={{ position: "absolute", left: x - r * 1.1, top: golgeY - r * 0.18, width: r * 2.2, height: r * 0.36, borderRadius: "50%",
      background: "rgba(0,0,0,0.25)", filter: "blur(6px)", transform: `scale(${Math.max(0.3, 1 - (golgeY - y) / 600)})`, opacity: o }} />}
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", opacity: o,
      background: "radial-gradient(circle at 34% 30%, #ff9b8c 0%, #ee3a2f 38%, #b3150f 75%, #6e0707 100%)", boxShadow: "0 10px 30px rgba(0,0,0,0.25)" }} />
  </>
);

/** tek kelimelik tarzlar için altta küçük satır (söz okunabilsin) */
const Karaoke: React.FC<{ ks: K[]; t: number; renk: string; vurgu: string }> = ({ ks, t, renk, vurgu }) => {
  const k = sonKelime(ks, t); if (k < 0) return null;
  const li = ks[k].li; const satir = ks.filter((x) => x.li === li);
  return <div style={{ position: "absolute", top: 1330, width: W, textAlign: "center", fontFamily: "InterF", fontWeight: 700, fontSize: 44, letterSpacing: 2 }}>
    {satir.map((x) => <span key={x.i} style={{ color: x.i === k ? vurgu : renk, opacity: t >= x.t ? 1 : 0.35, margin: "0 10px" }}>{x.w}</span>)}
  </div>;
};

// ---------- tarzlar ----------
type P = { g: G; t: number; fps: number };

/** A — koyu zeminde maskeden kayan dev kelimeler, top kelimeden kelimeye zıplar */
const Kinetik: React.FC<P> = ({ g, t, fps }) => {
  const R = [["#3b0912", "#a9d1f5", "#ff6b5e"], ["#0f2a22", "#f7d046", "#ff6b5e"]][g.v ?? 0];
  const ks = duz(g); const k = sonKelime(ks, t);
  const yer = (i: number) => {
    const fs = sigdir(ks[i].w, "AntonF", 960, 560);
    const sol = i % 2 === 0; const y = CY - fs * 0.5 + ((i % 3) - 1) * 110;
    const gen = Math.min(960, ks[i].w.length * fs * 0.55);
    return { fs, y, x: sol ? 60 : W - 60 - gen, gen };
  };
  const els: React.ReactNode[] = [];
  [k - 1, k].forEach((i) => {
    if (i < 0) return;
    const { fs, y, x } = yer(i);
    const giris = eo((t - ks[i].t) / 0.16);
    const cikis = i < k ? eo((t - ks[k].t) / 0.14) : 0;
    if (cikis >= 1) return;
    els.push(<div key={i} style={{ position: "absolute", left: x, top: y, height: fs * 1.05, overflow: "hidden" }}>
      <div style={{ fontFamily: "AntonF", fontSize: fs, lineHeight: 1.05, color: R[1], whiteSpace: "nowrap",
        transform: `translateY(${(1 - giris) * 100 - cikis * 100}%)` }}>{ks[i].w}</div></div>);
  });
  // top: önceki kelimenin üstünden mevcut kelimenin üstüne zıplar
  let top = null;
  if (k >= 0) {
    const B = yer(k); const bx = B.x + B.gen * 0.75, by = B.y + B.fs * 0.06 - 38;
    if (k > 0) {
      const A = yer(k - 1); const ax = A.x + A.gen * 0.75, ay = A.y + A.fs * 0.06 - 38;
      const p = kel((t - ks[k - 1].t) / Math.max(0.12, ks[k].t - ks[k - 1].t));
      const p2 = kel((t - ks[k].t) / 0.0001);
      const x = p2 >= 1 ? bx : ax + (bx - ax) * p, y = p2 >= 1 ? by : ay + (by - ay) * p - Math.sin(p * Math.PI) * 260;
      top = <Top x={x} y={y} />;
    } else top = <Top x={bx} y={by - Math.max(0, 1 - (t - ks[0].t) / 0.3) * 700} />;
  }
  return <AbsoluteFill style={{ background: R[0] }}>{els}{top}<Karaoke ks={ks} t={t} renk={R[1]} vurgu={R[2]} /></AbsoluteFill>;
};

/** B — kelimenin kendisinden desenli zemin, önde 3D gölgeli italik yazı */
const Desen: React.FC<P> = ({ g, t, fps }) => {
  const R = [["#2b3bf2", "#4152f6", "#ffffff", ["#ff4d6d", "#9e0f35"]], ["#6b2cf5", "#7c43f7", "#fff35c", ["#ff8a00", "#a63c00"]],
    ["#00a86b", "#16bb7d", "#ffffff", ["#0b5d40", "#002a1c"]]][g.v ?? 0] as [string, string, string, string[]];
  const ks = duz(g); const metin = (g.satir ?? []).map((s) => s.map((x) => x[0]).join(" ")).join(" ");
  const golge = Array.from({ length: 18 }, (_, i) => `${i + 1}px ${i + 1}px 0 ${i < 9 ? R[3][0] : R[3][1]}`).join(",");
  const satirlar = g.satir ?? [];
  return <AbsoluteFill style={{ background: R[0], overflow: "hidden" }}>
    <div style={{ position: "absolute", left: -600, top: -200, width: W + 1200, transform: "rotate(-14deg)" }}>
      {Array.from({ length: 12 }, (_, r) => (
        <div key={r} style={{ fontFamily: "AntonF", fontSize: 170, lineHeight: 1.0, color: R[1], whiteSpace: "nowrap",
          transform: `translateX(${((t - g.a) * 160 * (r % 2 ? 1 : -1)) % 900 - 450}px)` }}>{(metin + " · ").repeat(8)}</div>))}
    </div>
    {satirlar.map((s, li) => {
      const l = s.map((x) => x[0]).join(" "); const ara = Math.min(290, 1050 / satirlar.length); const fs = Math.min(sigdir(l, "AntonF", 900, 300), ara);
      const top = CY - (satirlar.length * ara) / 2 + li * ara;
      return <div key={li} style={{ position: "absolute", top, width: W, textAlign: "center", fontFamily: "AntonF", fontSize: fs, lineHeight: 1 }}>
        {s.map(([w, tw], wi) => { const k = yay(t - tw, fps, 9);
          return <span key={wi} style={{ display: "inline-block", margin: "0 0.12em", color: R[2], textShadow: golge, opacity: t >= tw ? 1 : 0,
            transform: `skewX(-9deg) scale(${1.6 - 0.6 * k}) rotate(${(1 - k) * -10}deg)` }}>{w}</span>; })}
      </div>;
    })}
    {ks.length > 0 && <Top x={W - 140} y={CY - 380 + Math.abs(Math.sin(((t - g.a) / BEAT) * Math.PI)) * -120} r={34} />}
  </AbsoluteFill>;
};

/** D — gökkuşağı şeritli kontur yazı, kendini çizer */
const Serit: React.FC<P> = ({ g, t }) => {
  const SER = [["#3a86ff", 40], ["#2ec4b6", 31], ["#ffd60a", 22], ["#ff9f1c", 13], ["#ff3b3b", 5]] as [string, number][];
  const bg = ["#f9a8d4", "#ffc6a8", "#b5e8ff"][g.v ?? 0];
  const satirlar = g.satir ?? [];
  const yol = `M -100 ${CY + 520} C 200 ${CY + 300}, 380 ${CY + 700}, 620 ${CY + 470} S 1000 ${CY + 260}, 1200 ${CY + 430}`;
  const p = eo((t - g.a) / (g.b - g.a));
  return <AbsoluteFill style={{ background: bg }}>
    <svg width={W} height={H} style={{ position: "absolute" }}>
      {SER.map(([c, w], i) => <path key={"y" + i} d={yol} fill="none" stroke={c} strokeWidth={w * 1.4} strokeLinecap="round" strokeDasharray={2000} strokeDashoffset={2000 * (1 - p)} />)}
      {satirlar.map((s, li) => {
        const l = s.map((x) => x[0]).join(" "); const fs = sigdir(l, "MontF", 900, 300);
        const y = CY - ((satirlar.length - 1) * 270) / 2 + li * 270 + fs * 0.35;
        let x = W / 2 - (l.length * fs * 0.82 * 0.78) / 2;
        return s.map(([w, tw], wi) => {
          const d = eo((t - tw) / 0.5); const xx = x; x += (w.length + 1) * fs * 0.82 * 0.78;
          if (t < tw) return null;
          return <g key={li + "-" + wi}>{SER.map(([c, sw], i) => (
            <text key={i} x={xx} y={y} fontFamily="MontF" fontWeight={900} fontSize={fs} fill="none" stroke={c} strokeWidth={sw}
              strokeLinejoin="round" strokeLinecap="round" strokeDasharray={1400} strokeDashoffset={1400 * (1 - d)}>{w}</text>))}</g>;
        });
      })}
    </svg>
    <Top x={W * 0.2 + p * W * 0.6} y={CY + 470 - 60 - Math.abs(Math.sin(p * Math.PI * 3)) * 200} r={32} />
  </AbsoluteFill>;
};

/** E — kırmızı/mavi halkalardan derinlik tüneli, kelimeler derinden fırlar */
const Derinlik: React.FC<P> = ({ g, t }) => {
  const R = [["#ff2b4e", "#3416ff", "#ffffff"], ["#ff8a00", "#6a00f4", "#ffffff"], ["#00e5ff", "#0a0a1a", "#ffffff"], ["#ff2b4e", "#140014", "#fff35c"]][g.v ?? 0];
  const ks = duz(g); const k = sonKelime(ks, t);
  const faz = ((t - g.a) * 1.6) % 1;
  const halkalar = Array.from({ length: 16 }, (_, i) => 16 - i).map((i) => {
    const r = 40 * Math.pow(1.32, i + faz);
    return <div key={i} style={{ position: "absolute", left: W / 2 - r, top: CY - r, width: r * 2, height: r * 2, borderRadius: "50%",
      background: i % 2 ? R[0] : R[1], filter: `blur(${Math.min(14, r / 60)}px)` }} />;
  });
  const els: React.ReactNode[] = [];
  [k - 1, k].forEach((i) => {
    if (i < 0) return;
    const fs = sigdir(ks[i].w, "UnbF", 900, 210);
    const gir = eo((t - ks[i].t) / 0.22); const cik = i < k ? eo((t - ks[k].t) / 0.2) : 0;
    if (cik >= 1) return;
    els.push(<div key={i} style={{ position: "absolute", top: CY - fs * 0.6, width: W, textAlign: "center", fontFamily: "UnbF", fontWeight: 900, fontSize: fs,
      color: R[2], whiteSpace: "nowrap", textShadow: "0 12px 40px rgba(0,0,0,0.45)", opacity: (0.2 + 0.8 * gir) * (1 - cik),
      transform: `perspective(900px) scale(${(0.15 + 0.85 * gir) * (1 + cik * 2.4)}) rotateX(${(1 - gir) * 35}deg)`, filter: `blur(${(1 - gir) * 10 + cik * 6}px)` }}>{ks[i].w}</div>);
  });
  const nb = Math.exp(-(((t - 0.186) % BEAT) + BEAT) % BEAT * 8);
  return <AbsoluteFill style={{ background: R[1], overflow: "hidden" }}>
    {halkalar}
    <Top x={W / 2} y={CY + 330} r={22 + nb * 8} />
    {els}<Karaoke ks={ks} t={t} renk="rgba(255,255,255,0.85)" vurgu={R[2] === "#ffffff" ? "#fff35c" : "#ffffff"} />
  </AbsoluteFill>;
};

/** F — karanlıkta arkadan ışıkla aydınlanan siluet harfler */
const Isik: React.FC<P> = ({ g, t, fps }) => {
  const satirlar = g.satir ?? []; const ks = duz(g);
  const tit = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7);
  const sup = ((t - g.a) / (g.b - g.a)) * 1.6 - 0.3;
  return <AbsoluteFill style={{ background: "#070403", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, opacity: tit, background: "radial-gradient(ellipse 70% 32% at 50% 47%, rgba(255,150,50,0.95), rgba(255,80,0,0.45) 45%, rgba(0,0,0,0) 75%)" }} />
    {Array.from({ length: 40 }, (_, i) => <div key={i} style={{ position: "absolute", left: rnd(i) * W, top: ((rnd(i + 3) * H - (t - g.a) * 40 * (1 + rnd(i + 5))) % H + H) % H,
      width: 4 + rnd(i + 2) * 5, height: 4 + rnd(i + 2) * 5, borderRadius: "50%", background: "#ffb067", opacity: 0.25 + rnd(i + 7) * 0.5 }} />)}
    {satirlar.map((s, li) => {
      const l = s.map((x) => x[0]).join(" "); const ara = Math.min(300, 1050 / satirlar.length); const fs = Math.min(sigdir(l, "AntonF", 920, 330), ara);
      const top = CY - (satirlar.length * ara) / 2 + li * ara;
      return <div key={li} style={{ position: "absolute", top, width: W, textAlign: "center", fontFamily: "AntonF", fontSize: fs, lineHeight: 1 }}>
        {s.map(([w, tw], wi) => { const k = eo((t - tw) / 0.3);
          return <span key={wi} style={{ display: "inline-block", margin: "0 0.1em", color: "#0b0603", opacity: t >= tw ? 1 : 0, transform: `scale(${1.08 - 0.08 * k})`,
            textShadow: `0 0 ${20 + 30 * k}px rgba(255,154,60,${k}), 0 0 ${60 + 60 * k}px rgba(255,106,0,${k}), 0 0 160px rgba(255,69,0,${0.8 * k})` }}>{w}</span>; })}
      </div>;
    })}
    <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", background: `linear-gradient(105deg, transparent ${sup * 100 - 12}%, rgba(255,210,150,0.35) ${sup * 100}%, transparent ${sup * 100 + 12}%)` }} />
    {ks.length > 0 && <Top x={W / 2} y={CY + 420} r={30} o={0.9} />}
  </AbsoluteFill>;
};

/** G — her kelimede (ya da grupta) görünüm değiştiren yazı: düz, voksel, pembe 3D, neon */
const BAKIS = [
  { bg: "#f3ecdf", stil: (fs: number): React.CSSProperties => ({ color: "#141414" }) },
  { bg: "#f6a623", stil: (): React.CSSProperties => ({ color: "#5b5bd6", filter: "url(#piksel)", textShadow: "10px 10px 0 #2e2e8a" }) },
  { bg: "#d8f94a", stil: (): React.CSSProperties => ({ color: "#ff5fa2", textShadow: Array.from({ length: 16 }, (_, i) => `${-i * 0.4}px ${i + 1}px 0 ${i < 8 ? "#e0418a" : "#a3125a"}`).join(",") }) },
  { bg: "#120a1f", stil: (): React.CSSProperties => ({ color: "transparent", WebkitTextStroke: "5px #ff4fd8", textShadow: "0 0 18px #ff4fd8, 0 0 50px #ff4fd8, 8px 8px 0 #3ff0ff" }) },
];
const Morf: React.FC<P> = ({ g, t, fps }) => {
  const ks = duz(g); const k = Math.max(0, sonKelime(ks, t));
  const b = BAKIS[(g.sabit ? (g.v ?? 0) : k + (g.v ?? 0)) % 4];
  const satirlar = g.satir ?? [];
  return <AbsoluteFill style={{ background: b.bg }}>
    <svg width={0} height={0}><filter id="piksel" x="0" y="0"><feFlood x="6" y="6" height="4" width="4" /><feComposite width="16" height="16" />
      <feTile result="a" /><feComposite in="SourceGraphic" in2="a" operator="in" /><feMorphology operator="dilate" radius="8" /></filter></svg>
    {satirlar.map((s, li) => {
      const l = s.map((x) => x[0]).join(" "); const ara = Math.min(250, 1000 / satirlar.length); const fs = Math.min(sigdir(l, "MontF", 900, 230), ara * 0.92);
      const top = CY - (satirlar.length * ara) / 2 + li * ara;
      return <div key={li} style={{ position: "absolute", top, width: W, textAlign: "center", fontFamily: "MontF", fontWeight: 900, fontSize: fs, lineHeight: 1.05 }}>
        {s.map(([w, tw], wi) => { const kk = yay(t - tw, fps, 8);
          return <span key={wi} style={{ display: "inline-block", margin: "0 0.12em", opacity: t >= tw ? 1 : 0, transform: `scale(${0.4 + 0.6 * kk})`, ...b.stil(fs) }}>{w}</span>; })}
      </div>;
    })}
    <Top x={W / 2 + Math.sin((t - g.a) * 3) * 300} y={CY - 380 - Math.abs(Math.sin(((t - g.a) / BEAT) * Math.PI)) * 140} r={34} />
  </AbsoluteFill>;
};

/** H — açık mavi zeminde büyük bordo tipografi kartı (başlık / kapanış) */
const Baslik: React.FC<P & { son?: boolean }> = ({ g, t, son }) => {
  const satirlar = g.satir ?? [];
  const bg = son ? "#b8d3ef" : ["#b8d3ef", "#f3ecdf"][g.v ?? 0];
  const els = satirlar.map((s, li) => {
    const l = s.map((x) => x[0]).join(" "); const fs = sigdir(l, "MontF", 960, 330);
    const top = CY - (satirlar.length * 300) / 2 + li * 300 + (300 - fs) / 2;
    return <div key={li} style={{ position: "absolute", left: 60, top, height: fs * 1.08, overflow: "hidden", fontFamily: "MontF", fontWeight: 900, fontSize: fs, lineHeight: 1.05, letterSpacing: -fs * 0.03, color: "#4a0c18", whiteSpace: "nowrap" }}>
      {s.map(([w, tw], wi) => <span key={wi} style={{ display: "inline-block", marginRight: "0.18em", transform: `translateY(${(1 - eo((t - tw) / 0.22)) * 110}%)` }}>{w}</span>)}
    </div>;
  });
  // top: zıplayarak gelir, son kelimenin sağ üstüne oturur
  const u = t - g.a;
  const bx = 120 + Math.min(1, u / 2.4) * 760, by = CY + 520 - Math.abs(Math.sin(u * 4.3)) * 420 * Math.exp(-u * 0.5);
  const kapan = son ? kel((t - (SURE - 2.0)) / 1.6) : 0;
  return <AbsoluteFill style={{ background: bg }}>
    {els}
    <div style={{ position: "absolute", left: 0, top: CY + 560, width: W, height: 3, background: "#4a0c18", opacity: 0.25 }} />
    <Top x={bx} y={by} golgeY={CY + 560} />
    <div style={{ position: "absolute", left: 60, right: 60, top: CY + 590, display: "flex", justifyContent: "space-between", fontFamily: "InterF", fontWeight: 700, fontSize: 30, color: "#4a0c18", letterSpacing: 3 }}>
      <span>{son ? "THANKS FOR WATCHING" : "LYRICS VIDEO"}</span><span>FREED FROM DESIRE</span></div>
    {son && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: kapan }} />}
  </AbsoluteFill>;
};

/** ara: krem zeminde vuruşlarda zıplayan top */
const TopAra: React.FC<P> = ({ g, t }) => {
  const v = VURUS.filter((x) => x >= g.a - 0.5 && x <= g.b + 0.5);
  let i = 0; while (i < v.length - 2 && t >= v[i + 1]) i++;
  const p = kel((t - v[i]) / (v[i + 1] - v[i]));
  const x = 160 + ((i + p) / Math.max(1, v.length - 1)) * 760, y = CY + 300 - Math.sin(p * Math.PI) * 420;
  return <AbsoluteFill style={{ background: "#f3ecdf" }}>
    <div style={{ position: "absolute", left: 0, top: CY + 340, width: W, height: 3, background: "#141414", opacity: 0.2 }} />
    <Top x={x} y={y} r={44} golgeY={CY + 340} />
  </AbsoluteFill>;
};

const Ciz: React.FC<{ g: G; t: number; fps: number }> = ({ g, t, fps }) => {
  const p = { g, t, fps };
  switch (g.stil) {
    case "kinetik": return <Kinetik {...p} />;
    case "desen": return <Desen {...p} />;
    case "serit": return <Serit {...p} />;
    case "derinlik": return <Derinlik {...p} />;
    case "isik": return <Isik {...p} />;
    case "morf": return <Morf {...p} />;
    case "baslik": return <Baslik {...p} />;
    case "son": return <Baslik {...p} son />;
    case "top": return <TopAra {...p} />;
    case "3d": return <AbsoluteFill><Dunya3D t={t} L={SAHNELER_TAM} /></AbsoluteFill>;
  }
};

// ---------- ana kompozisyon: sahneler + geçişler ----------
const GECIS_DONGU: Gecis[] = ["kaydir", "top", "kes", "zoom", "kaydir", "kes"];
const TRD = 0.3;
export const FreedFull: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  let i = 0; while (i < ZAMAN.length - 1 && t >= ZAMAN[i + 1].a) i++;
  const g = ZAMAN[i]; const gecis = g.gecis ?? GECIS_DONGU[i % GECIS_DONGU.length];
  const u = (t - g.a) / TRD;
  const gecisteyiz = i > 0 && u < 1;
  let ust: React.CSSProperties = {}; let alt: React.CSSProperties = {}; let flas = 0;
  if (gecisteyiz) {
    const e = eio(u);
    if (gecis === "kaydir") { ust = { transform: `translateX(${(1 - e) * 100}%)`, filter: `blur(${(1 - e) * 14}px)` }; alt = { transform: `translateX(${-e * 35}%)`, filter: `blur(${e * 10}px)` }; }
    if (gecis === "top") { const r = e * 2300; ust = { clipPath: `circle(${r}px at 50% ${(CY / H) * 100}%)` }; }
    if (gecis === "zoom") { ust = { transform: `scale(${1.5 - 0.5 * e})`, opacity: e }; alt = { transform: `scale(${1 + e * 1.2})`, opacity: 1 - e }; }
    if (gecis === "kes") flas = Math.max(0, 1 - u * 2.5);
  }
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <style>{FONT}</style>
      {gecisteyiz && gecis !== "kes" && <AbsoluteFill style={alt}><Ciz g={ZAMAN[i - 1]} t={t} fps={fps} /></AbsoluteFill>}
      <AbsoluteFill style={ust}><Ciz g={g} t={t} fps={fps} /></AbsoluteFill>
      {gecisteyiz && gecis === "top" && u < 1 && <Top x={W / 2} y={CY} r={Math.max(20, eio(u) * 2300)} o={1 - eio(u)} />}
      {flas > 0 && <AbsoluteFill style={{ background: "#fff", opacity: flas * 0.7 }} />}
    </AbsoluteFill>
  );
};
