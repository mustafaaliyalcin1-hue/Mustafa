// 2026'dan 2027'ye: yorgun "6", ışığını acemi "7"ye devreder. 60 sn, tamamı kodla çizilir.
// Ses: scripts/yilbasi_ses.py (sahne zamanları orada da geçer).
import React from "react";
import { AbsoluteFill, Audio, Easing, continueRender, delayRender, interpolate, interpolateColors, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/nunito/800.css";
import "@fontsource/nunito/900.css";

export const YILBASI_LEN = 1800;
const INK = "#14253b", KREM = "#f4e6c9", ALTI = "#db4b2e", YEDI = "#2fb3a3", ISIK = "#ffc857";
const FONT = "Nunito, sans-serif";

const bekle = delayRender("yazı tipi");
Promise.all(["800", "900"].map((w) => document.fonts.load(`${w} 40px Nunito`, "Mutlu yıllar şğİŞĞ 0123"))).then(() => continueRender(bekle));

// ── zaman yardımcıları (saniye) ──
const yum = Easing.inOut(Easing.cubic), cik = Easing.out(Easing.cubic);
const ara = (t: number, a: number, b: number, x = 0, y = 1, e: (n: number) => number = yum) =>
  interpolate(t, [a, b], [x, y], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
const pop = (t: number, a: number) => ara(t, a, a + 0.5, 0, 1, Easing.out(Easing.back(1.8)));
const gor = (t: number, a: number, b: number) => Math.min(ara(t, a, a + 0.35), ara(t, b - 0.35, b, 1, 0));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type P = [number, number];

// ── Fener ──
const Fener: React.FC<{ x: number; y: number; t: number; guc?: number }> = ({ x, y, t, guc = 1 }) => {
  const f = 1 + 0.05 * Math.sin(t * 9) + 0.03 * Math.sin(t * 23);
  return (
    <g transform={`translate(${x},${y}) rotate(${Math.sin(t * 2.2) * 5})`}>
      <circle cy={48} r={190 * guc * f} fill="url(#isik)" />
      <path d="M-16,20 Q0,-14 16,20" fill="none" stroke={INK} strokeWidth={5} />
      <rect x={-21} y={18} width={42} height={9} rx={4} fill={INK} />
      <rect x={-18} y={26} width={36} height={44} rx={6} fill="#ffe39a" />
      <path d={`M0,${36 - 3 * f} C11,48 9,62 0,63 C-9,62 -11,48 0,${36 - 3 * f}`} fill="#f58a2c" />
      <rect x={-23} y={68} width={46} height={10} rx={4} fill={INK} />
    </g>
  );
};

// ── Rakam karakterleri (ayak ucu 0,0) ──
const SEKIL = {
  "2": { d: "M-62,-252 C-58,-326 64,-326 66,-246 C68,-186 -30,-146 -64,-70 L72,-70", yuz: [2, -302] as P, kol: [[-40, -160], [58, -205]] as P[], kalca: 0 },
  "0": { d: "M0,-304 C92,-304 92,-70 0,-70 C-92,-70 -92,-304 0,-304 Z", yuz: [0, -196] as P, kol: [[-84, -170], [84, -170]] as P[], kalca: 0 },
  "6": { d: "M52,-312 C-30,-290 -72,-216 -72,-142 A72,72 0 1 0 72,-142 A72,72 0 1 0 -72,-142", yuz: [0, -146] as P, kol: [[-92, -130], [92, -130]] as P[], kalca: 0 },
  "7": { d: "M-70,-300 L70,-300 C34,-222 4,-150 -10,-72", yuz: [0, -304] as P, kol: [[6, -190], [24, -196]] as P[], kalca: -10 },
} as const;
type Agiz = "gul" | "o" | "duz" | "endise" | "sevinc";
type RakamP = {
  r: keyof typeof SEKIL; renk: string; koyu: string; acik?: string; x: number; y: number; s?: number; t: number; tohum?: number;
  adim?: number; hiz?: number; ezik?: number; egim?: number; bak?: P; agiz?: Agiz; sol?: P; sag?: P; biyik?: number;
  elSol?: React.ReactNode; elSag?: React.ReactNode; uyku?: number;
};
const Rakam: React.FC<RakamP> = ({ r, renk, koyu, acik, x, y, s = 1, t, tohum = 0, adim, hiz = 1, ezik = 0, egim = 0, bak = [0, 0], agiz = "gul", sol, sag, biyik = 0, elSol, elSag, uyku = 0 }) => {
  const S = SEKIL[r];
  const yur = adim !== undefined;
  const a = (adim ?? 0) * Math.PI * 2;
  const nefes = yur ? 0 : Math.sin(t * 2 + tohum * 2) * 0.008;
  const sek = yur ? Math.abs(Math.sin(a)) * 12 * hiz : 0;
  const sx = 1 + ezik * 0.5 - nefes, sy = 1 - ezik + nefes;
  const kirp = (t + tohum * 1.37) % 3.4 < 0.13 ? 0.1 : 1 - uyku * 0.62;
  const [yx, yy] = S.yuz;
  const eller: P[] = [sol ?? [S.kol[0][0] - 42, S.kol[0][1] + 62 + (yur ? Math.sin(a) * 18 : 0)], sag ?? [S.kol[1][0] + 42, S.kol[1][1] + 62 - (yur ? Math.sin(a) * 18 : 0)]];
  const goz = 19;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cy={6} rx={92} ry={13} fill={INK} opacity={0.2} />
      {[-1, 1].map((k) => {
        const f = yur ? Math.sin(a + (k > 0 ? Math.PI : 0)) : 0, u = yur ? Math.max(0, Math.cos(a + (k > 0 ? Math.PI : 0))) : 0;
        const hx = S.kalca + k * 26, fx = hx + f * 34 * hiz, fy = -8 - u * 22 * hiz;
        return (
          <g key={k}>
            <path d={`M${hx},${-66 - sek} Q${(hx + fx) / 2 + u * 14},${-36 - sek / 2} ${fx},${fy}`} stroke={koyu} strokeWidth={17} strokeLinecap="round" fill="none" />
            <path d={`M${fx - 14},${fy + 8} q0,-20 16,-20 q24,2 24,20 z`} fill={INK} />
          </g>
        );
      })}
      <g transform={`translate(0,${-sek}) rotate(${egim}) scale(${sx},${sy})`}>
        {eller.map((e, i) => {
          const o = S.kol[i];
          return <path key={i} d={`M${o[0]},${o[1]} Q${(o[0] + e[0]) / 2 + (i ? 12 : -12)},${(o[1] + e[1]) / 2 + 24} ${e[0]},${e[1]}`} stroke={koyu} strokeWidth={17} strokeLinecap="round" fill="none" />;
        })}
        {acik && <path d={r === "6" ? "M-72,-142 A72,72 0 1 0 72,-142 A72,72 0 1 0 -72,-142" : S.d} fill={acik} />}
        <path d={S.d} transform="translate(9,8)" stroke={koyu} strokeWidth={58} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d={S.d} stroke={renk} strokeWidth={58} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <g transform={`translate(${yx},${yy})`}>
          {[-1, 1].map((k) => (
            <g key={k} transform={`translate(${k * goz},-6)`}>
              <ellipse rx={13} ry={14 * kirp} fill="#fff" />
              <circle cx={bak[0] * 5} cy={bak[1] * 5} r={kirp < 0.3 ? 0 : 6.5} fill={INK} />
              {agiz === "endise" && <path d={`M${-k * 9},-24 L${k * 11},-17`} stroke={INK} strokeWidth={5} strokeLinecap="round" />}
              {biyik > 0 && <path d={`M${-k * 11},-19 Q0,-27 ${k * 13},-17`} stroke="#fff" strokeWidth={7 * biyik} strokeLinecap="round" fill="none" />}
            </g>
          ))}
          {agiz === "gul" && <path d="M-10,17 Q0,27 10,17" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />}
          {agiz === "duz" && <path d="M-8,20 L8,20" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
          {agiz === "endise" && <path d="M-9,23 Q0,14 9,23" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />}
          {agiz === "o" && <ellipse cy={20} rx={6} ry={8} fill={INK} />}
          {agiz === "sevinc" && <path d="M-13,13 Q0,18 13,13 Q10,32 0,32 Q-10,32 -13,13 Z" fill={INK} />}
          {biyik > 0 && <path d="M0,11 C-8,3 -24,8 -29,20 C-18,22 -6,22 0,15 C6,22 18,22 29,20 C24,8 8,3 0,11 Z" fill="#fff" transform={`scale(${biyik})`} />}
        </g>
        {eller.map((e, i) => (
          <g key={i}>
            {i ? elSag : elSol ? <g transform={`translate(${e[0]},${e[1]})`}>{elSol}</g> : null}
            <circle cx={e[0]} cy={e[1]} r={14} fill={renk} stroke={koyu} strokeWidth={4} />
          </g>
        ))}
      </g>
    </g>
  );
};
const Alti: React.FC<Omit<RakamP, "r" | "renk" | "koyu">> = (p) => <Rakam r="6" renk={ALTI} koyu="#a22f1c" acik="#f9c9a6" {...p} />;
const Yedi: React.FC<Omit<RakamP, "r" | "renk" | "koyu">> = (p) => <Rakam r="7" renk={YEDI} koyu="#1b7c74" {...p} />;

// ── Kar ──
const Kar: React.FC<{ t: number; n?: number; op?: number; kay?: number }> = ({ t, n = 130, op = 1, kay = 0 }) => (
  <g opacity={op}>
    {Array.from({ length: n }, (_, i) => {
      const z = 0.4 + random(`z${i}`) * 0.9;
      const y = ((random(`y${i}`) * 1140 + t * 75 * z) % 1140) - 30;
      const x = ((((random(`x${i}`) * 2000 + Math.sin(t * 0.8 + i) * 26 - kay * z) % 2000) + 2000) % 2000) - 40;
      return <circle key={i} cx={x} cy={y} r={2 + z * 3.4} fill="#fff" opacity={0.35 + z * 0.45} />;
    })}
  </g>
);

const Yazi: React.FC<{ t: number; a: number; b: number; y?: number; boy?: number; renk?: string; children: string }> = ({ t, a, b, y = 985, boy = 62, renk = INK, children }) => {
  if (t < a || t > b) return null;
  return <text x={960} y={y + ara(t, a, a + 0.5, 22, 0, cik)} opacity={gor(t, a, b)} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={boy} fill={renk}>{children}</text>;
};

const Balon: React.FC<{ t: number; a: number; b: number; x: number; y: number; renk: string; children: string }> = ({ t, a, b, x, y, renk, children }) => {
  if (t < a || t > b) return null;
  const k = Math.min(pop(t, a), ara(t, b - 0.2, b, 1, 0)), g = children.length * 25 + 76;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      <path d="M-16,-34 L4,4 L26,-34 Z" fill="#fff" />
      <rect x={-g / 2} y={-130} width={g} height={102} rx={40} fill="#fff" />
      <text y={-62} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={48} fill={renk}>{children}</text>
    </g>
  );
};

// ── Bavul ve hatıralar ──
const Bavul: React.FC<{ acik: number }> = ({ acik }) => (
  <g>
    {acik > 0.02 && <path d={`M-78,-72 L78,-72 L${78 - 6 * acik},${-72 - 92 * acik} L${-78 + 6 * acik},${-72 - 92 * acik} Z`} fill="#6d3b22" stroke="#4a2614" strokeWidth={6} strokeLinejoin="round" />}
    {acik < 0.05 && <path d="M-22,-76 v-20 h44 v20" fill="none" stroke="#4a2614" strokeWidth={9} strokeLinejoin="round" />}
    <rect x={-82} y={-76} width={164} height={80} rx={12} fill="#9c5a34" />
    <rect x={-82} y={-76} width={164} height={14} rx={7} fill="#7d4527" />
    {[-46, 46].map((x) => <g key={x}><rect x={x - 9} y={-76} width={18} height={80} fill="#7d4527" /><rect x={x - 10} y={-58} width={20} height={14} rx={3} fill={ISIK} /></g>)}
  </g>
);
const Cicek = () => <g>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-15} rx={11} ry={15} transform={`rotate(${a})`} fill="#f58fb0" />)}<circle r={9} fill={ISIK} /></g>;
const Kabuk = () => <g><path d="M0,24 C-38,8 -32,-28 0,-28 C32,-28 38,8 0,24 Z" fill="#ffd9b0" />{[-18, -7, 7, 18].map((x) => <path key={x} d={`M0,22 L${x},-23`} stroke="#e39a5c" strokeWidth={4} strokeLinecap="round" />)}</g>;
const Yaprak: React.FC<{ renk?: string }> = ({ renk = "#e5822a" }) => <g><path d="M0,-30 C26,-14 22,18 0,28 C-22,18 -26,-14 0,-30 Z" fill={renk} /><path d="M0,-18 L0,40" stroke="#8d451a" strokeWidth={4} strokeLinecap="round" /></g>;
const KarT = () => <g stroke="#dff1ff" strokeWidth={6} strokeLinecap="round">{[0, 60, 120].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0,-30 V30 M-9,-24 L0,-15 L9,-24 M-9,24 L0,15 L9,24" fill="none" /></g>)}</g>;
const Tas = () => <path d="M-30,16 C-36,-6 -16,-24 4,-22 C26,-20 36,0 30,16 Z" fill="#67727f" stroke="#48525e" strokeWidth={5} />;

// ── Sıcak hava balonu (sepet tabanı 0,0) ──
const HavaBalonu: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <g>
    <path d="M-70,-96 L-118,-430 M70,-96 L118,-430" stroke={INK} strokeWidth={5} />
    <path d="M0,-800 C-250,-800 -250,-560 -118,-428 L118,-428 C250,-560 250,-800 0,-800 Z" fill={KREM} />
    <path d="M0,-800 C-150,-800 -160,-560 -72,-428 L-24,-428 C-50,-560 -50,-800 0,-800 C50,-800 50,-560 24,-428 L72,-428 C160,-560 150,-800 0,-800 Z" fill={ALTI} />
    <rect x={-122} y={-436} width={244} height={18} rx={9} fill="#a22f1c" />
    {children}
    <path d="M-82,-104 L82,-104 L68,0 L-68,0 Z" fill="#b97a45" stroke="#7d4527" strokeWidth={6} strokeLinejoin="round" />
    {[-70, -38].map((y) => <path key={y} d={`M-76,${y} H76`} stroke="#7d4527" strokeWidth={5} />)}
    <rect x={-92} y={-114} width={184} height={20} rx={10} fill="#7d4527" />
  </g>
);

// ── Kasaba ──
const EVLER = Array.from({ length: 19 }, (_, i) => ({
  x: -230 + i * 128, w: 118 + random(`w${i}`) * 40, h: 120 + random(`h${i}`) * 150, renk: ["#2b4a68", "#35587a", "#27425e", "#3c5672"][Math.floor(random(`c${i}`) * 4)], baca: random(`b${i}`) > 0.5,
}));
const Kasaba: React.FC<{ t: number }> = ({ t }) => {
  const yanik = ara(t, 40, 50, 0.35, 1, (n) => n);
  return (
    <g>
      {EVLER.map((e, i) => {
        const ust = 800 - e.h;
        return (
          <g key={i}>
            {e.baca && <rect x={e.x + e.w * 0.66} y={ust - 74} width={20} height={60} fill="#1d344c" />}
            {e.baca && [0, 1, 2].map((k) => { const p = (t * 0.22 + k / 3 + i * 0.13) % 1; return <circle key={k} cx={e.x + e.w * 0.66 + 10 + Math.sin(p * 5 + i) * 12 + p * 24} cy={ust - 80 - p * 110} r={7 + p * 17} fill="#8fa9c0" opacity={0.22 * (1 - p)} />; })}
            <rect x={e.x} y={ust} width={e.w} height={360} fill={e.renk} />
            <path d={`M${e.x - 12},${ust + 4} L${e.x + e.w / 2},${ust - 66} L${e.x + e.w + 12},${ust + 4} Z`} fill="#dbe7ee" />
            <path d={`M${e.x + 6},${ust + 6} L${e.x + e.w / 2},${ust - 44} L${e.x + e.w - 6},${ust + 6} Z`} fill={e.renk} />
            {Array.from({ length: Math.floor(e.h / 64) * 2 }, (_, k) => {
              const ac = random(`p${i}-${k}`) < yanik;
              return <rect key={k} x={e.x + e.w * (k % 2 ? 0.58 : 0.18)} y={ust + 26 + Math.floor(k / 2) * 62} width={e.w * 0.24} height={34} rx={4} fill={ac ? ISIK : "#1b3047"} opacity={ac ? 0.92 : 1} />;
            })}
          </g>
        );
      })}
    </g>
  );
};
const Kule: React.FC<{ t: number }> = ({ t }) => {
  const kalan = t < 40 ? lerp(600, 10, t / 40) : Math.max(0, 50 - Math.floor(t + 0.001)) - (t > 50 ? (t - 50) : 0);
  const dk = -kalan / 10 , sa = -kalan / 120; // derece
  return (
    <g transform="translate(170,0)">
      <path d="M-104,236 L0,70 L104,236 Z" fill="#dbe7ee" /><path d="M-84,236 L0,102 L84,236 Z" fill="#8c3b2e" />
      <rect x={-86} y={232} width={172} height={640} fill="#496a88" /><rect x={-98} y={228} width={196} height={18} rx={5} fill="#dbe7ee" />
      <circle cy={350} r={104} fill={ISIK} opacity={0.18} /><circle cy={350} r={74} fill="#1b3047" /><circle cy={350} r={64} fill="#fff3d2" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-2.5} y={-59} width={5} height={i % 3 ? 7 : 13} transform={`translate(0,350) rotate(${i * 30})`} fill={INK} />)}
      <rect x={-4.5} y={-34} width={9} height={38} rx={4} transform={`translate(0,350) rotate(${sa})`} fill={INK} />
      <rect x={-3.5} y={-52} width={7} height={57} rx={3} transform={`translate(0,350) rotate(${dk})`} fill={ALTI} />
      <circle cy={350} r={6} fill={INK} />
      {[480, 580, 680].map((y) => <rect key={y} x={-18} y={y} width={36} height={54} rx={18} fill={ISIK} opacity={0.85} />)}
    </g>
  );
};

// ── Havai fişek: [an, x, y, yarıçap, renk] ──
const FISEK: [number, number, number, number, string][] = [
  [50.0, 960, 210, 330, ISIK], [50.7, 480, 260, 240, "#ff8f6b"], [51.3, 1430, 230, 260, "#7fe3d4"], [52.0, 230, 150, 220, KREM], [52.7, 1690, 330, 230, "#ff9fbe"], [53.3, 620, 110, 220, "#7fe3d4"],
  [54.0, 1300, 110, 240, ISIK], [54.7, 200, 330, 230, "#ff9fbe"], [55.3, 1740, 160, 230, "#ff8f6b"], [56.0, 420, 140, 240, ISIK], [56.8, 1500, 260, 230, "#7fe3d4"], [57.6, 960, 120, 280, "#ff9fbe"],
];
const Fisekler: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {FISEK.map(([a, x, y, r, renk], i) => {
      const d = t - a;
      if (d > -0.5 && d < 0 && i) { const p = (d + 0.5) / 0.5; return <path key={i} d={`M${x},${lerp(820, y, cik(p))} v${60 * (1 - p) + 10}`} stroke={renk} strokeWidth={6} strokeLinecap="round" />; }
      if (d < 0 || d > 2) return null;
      const n = 40;
      return (
        <g key={i} opacity={ara(d, 0.9, 2, 1, 0, (v) => v)}>
          <circle cx={x} cy={y} r={r * 1.7} fill={`url(#p${renk.slice(1)})`} opacity={0.6 * Math.max(0, 1 - d * 1.3)} />
          {Array.from({ length: n }, (_, k) => {
            const ang = (k / n) * Math.PI * 2 + i, hz = k % 2 ? 1 : 0.6 + random(`f${i}${k}`) * 0.12;
            const yer = (q: number): P => { const m = r * hz * (1 - Math.exp(-3.4 * q)); return [x + Math.cos(ang) * m, y + Math.sin(ang) * m + 42 * q * q]; };
            const b = yer(d), c = yer(Math.max(0, d - 0.18));
            return <path key={k} d={`M${c[0]},${c[1]} L${b[0]},${b[1]}`} stroke={k % 4 === 0 ? "#fff" : renk} strokeWidth={9 - d * 2.2} strokeLinecap="round" />;
          })}
        </g>
      );
    })}
  </g>
);

const YER = 836;
const Gece: React.FC<{ t: number }> = ({ t }) => {
  // kamera: [t, odakX, odakY, yakınlık]
  const kl = (i: number) => interpolate(t, KAM.map((k) => k[0]), KAM.map((k) => k[i]), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: yum });
  const fx = kl(1), fy = kl(2), z = kl(3);
  const kat = (p: number) => { const s = 1 + (z - 1) * p; return `translate(960,540) scale(${s}) translate(${-960 - (fx - 960) * p},${-540 - (fy - 540) * p})`; };
  const bitis = t >= 50;

  // 6
  const x6 = lerp(1260, 1400, ara(t, 35.5, 36.6)) + ara(t, 40.4, 42.4, 0, 340, (n) => n);
  const yuruyor6 = (t > 35.5 && t < 36.6) || (t > 40.4 && t < 42.4);
  const bindi = ara(t, 42.4, 43.0, 0, 1, (n) => n);
  const uzat = ara(t, 37.4, 38.2) * ara(t, 38.7, 39.1, 1, 0);
  const bavulda = ara(t, 28.6, 29.2);
  const acik = ara(t, 21.8, 22.3) * ara(t, 27.7, 28.0, 1, 0, Easing.in(Easing.cubic));
  const at = gor(t, 26.0, 27.6);
  const el6sag: P = [lerp(128, 146, uzat), lerp(-70, -150, uzat)];
  const elSal: P = [112 + Math.sin(t * 9) * 26, -290];
  const fener6 = t < 38.45;

  // 7
  const x7 = t < 38.9 ? lerp(2090, 1650, ara(t, 30, 33, 0, 1, Easing.out(Easing.quad))) : lerp(1650, 1262, ara(t, 40.4, 42.8));
  const yuruyor7 = (t > 30 && t < 32.9) || (t > 40.4 && t < 42.8);
  const buyu = ara(t, 50, 50.5, 0.8, 1, Easing.out(Easing.back(2.4)));
  const al = ara(t, 37.6, 38.3) * ara(t, 38.6, 39.2, 1, 0);
  const el7sol: P = [lerp(-46, -84, al), lerp(-125, -170, al)];
  const kaldir = ara(t, 49.6, 50.2);

  const zipla = (g: number) => (bitis ? Math.abs(Math.sin((t - 50) * Math.PI * 1.5 - g)) * 74 * ara(t, 50 + g / 5, 50.3 + g / 5) * ara(t, 56, 59, 1, 0.35) : 0);
  const ez = (g: number) => (bitis ? Math.max(0, 0.1 - zipla(g) / 260) * ara(t, 50.2, 50.6) : 0);

  // balon
  const by = t < 44 ? ara(t, 38.6, 41.2, -260, YER + 14, cik) : interpolate(t, [44, 50, 57], [YER + 14, 470, 150], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  const bx = t < 44 ? 1740 : interpolate(t, [44, 50, 57], [1740, 1735, 1640], { extrapolateRight: "clamp" }) + Math.sin(t) * 6;
  const bs = t < 44 ? 1 : interpolate(t, [44, 50, 57], [1, 0.52, 0.02], { extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const yildiz = ara(t, 56.4, 57.2);

  const bak6: P = t < 8 ? [Math.sin(t) * 0.6, -0.2] : t < 26 ? [-0.8, 0.7] : t < 28.6 ? [0.8, 0.3] : [0.8, 0];
  const altiKisi = (extra: Partial<RakamP>) => (
    <Alti x={x6} y={YER} t={t} biyik={1} bak={bak6} uyku={t < 8 ? 0.5 : 0} agiz="gul" {...extra} />
  );
  const digerBak: P = t < 40 ? [0.8, 0] : t < 50 ? [0.8, -0.8] : [0, -0.6];
  const fis = FISEK.reduce((m, [a]) => Math.max(m, t >= a ? Math.exp(-(t - a) * 3) : 0), 0);

  return (
    <g>
      <rect width={1920} height={1080} fill="url(#gok)" />
      <g transform={kat(0.35)}>
        {Array.from({ length: 150 }, (_, i) => <circle key={i} cx={-300 + random(`sx${i}`) * 2500} cy={-1300 + random(`sy${i}`) * 1950} r={1.4 + random(`sr${i}`) * 2.6} fill="#fff6df" opacity={0.35 + 0.45 * Math.abs(Math.sin(t * (0.5 + random(`ss${i}`)) + i))} />)}
      </g>
      <g transform={kat(0.55)}>
        <circle cx={1480} cy={-430} r={250} fill="#fff3d2" opacity={0.07} /><circle cx={1480} cy={-430} r={170} fill="#fff3d2" opacity={0.1} />
        <circle cx={1480} cy={-430} r={112} fill="#fff0cc" />{([[-36, -30, 20], [30, 18, 26], [-20, 48, 13]] as const).map(([a, b, c]) => <circle key={a} cx={1480 + a} cy={-430 + b} r={c} fill="#ecd9ab" />)}
      </g>
      {bitis && <Fisekler t={t} />}
      {t >= 40 && t < 50 && (() => {
        const n = 50 - Math.floor(t), d = t % 1;
        return <text x={960} y={400} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={420} fill={n <= 3 ? ISIK : KREM} opacity={ara(d, 0.75, 1, 1, 0.1)} transform={`translate(960,290) scale(${ara(d, 0, 0.28, 1.35, 1, Easing.out(Easing.back(2)))}) translate(-960,-290)`}>{n}</text>;
      })()}
      <g transform={kat(0.8)}>
        <path d="M-600,760 Q-100,560 420,700 T1300,660 T2500,700 V1600 H-600 Z" fill="#22405c" />
        <Kasaba t={t} /><Kule t={t} />
      </g>
      <g transform={kat(1)}>
        {t > 38.6 && t < 57.2 && bindi < 1 && <g transform={`translate(${bx},${by})`}><HavaBalonu /></g>}
        <path d="M-900,960 Q200,838 960,832 T2900,900 V2000 H-900 Z" fill="#e8f0f4" />
        <path d="M-900,1010 Q500,905 1300,930 T2900,960 V2000 H-900 Z" fill="#f7fafb" />
        {([["2", 640, 0], ["0", 850, 1], ["2", 1060, 2]] as const).map(([r, x, g]) => (
          <Rakam key={x} r={r} renk={KREM} koyu="#c5a56c" acik={r === "0" ? "#fff8e6" : undefined} x={x} y={YER - zipla(g)} t={t} tohum={g + 1} ezik={ez(g)} bak={t < 8 ? [Math.sin(t + g), 0] : digerBak}
            agiz={bitis ? "sevinc" : t > 40 ? "o" : "gul"} sag={bitis ? [118, -300] : t > 44 ? [110 + Math.sin(t * 8 + g) * 22, -270] : undefined} sol={bitis ? [-118, -300] : undefined} />
        ))}
        {t > 26 && [0, 1].map((k) => {
          const a = 26.1 + k * 0.65, p = ara(t, a, a + 0.65, 0, 1, (n) => n);
          return t > a && <g key={k} transform={`translate(${lerp(1110, 1525 + k * 66, p)},${lerp(790, 884 + k * 14, p) - Math.sin(p * Math.PI) * 330}) rotate(${p * 360})`}><Tas /></g>;
        })}
        {bindi < 1 && t < 57 && altiKisi({
          y: YER - Math.sin(bindi * Math.PI) * 170 - bindi * 40, s: lerp(1, 0.72, bindi), adim: yuruyor6 ? t * 1.9 : undefined,
          egim: at * 5, sag: fener6 ? el6sag : uzat > 0 ? el6sag : t > 38.8 && t < 40.3 ? elSal : undefined,
          sol: t > 22.3 && t < 28.2 ? [-120, -110 - Math.sin(t * 6) * 14 - at * 40] : t > 28.2 ? [-118, lerp(-40, -78, bavulda)] : undefined,
          elSol: t >= 28.6 && <g transform="translate(-6,92) scale(.9)"><Bavul acik={0} /></g>,
          elSag: fener6 && <Fener x={el6sag[0]} y={el6sag[1]} t={t} guc={t > 6.8 && t < 8.3 ? ara(t, 6.8, 7.8, 1, 1.6) : 1} />,
        })}
        {t > 21 && t < 28.6 && <g transform="translate(1108,886)"><Bavul acik={acik} /></g>}
        {t > 22 && t < 26 && [<Cicek key={0} />, <Kabuk key={1} />, <Yaprak key={2} />, <KarT key={3} />].map((e, i) => {
          const a = 22.6 + i * 0.7, p = ara(t, a + 0.25, a + 0.75, 0, 1, Easing.in(Easing.quad));
          return t > a && p < 1 && <g key={i} transform={`translate(${lerp(1190, 1108, p)},${lerp(440, 800, p) - Math.sin(p * Math.PI) * 60}) rotate(${p * 200}) scale(${ara(t, a, a + 0.25, 0, 1.5) * (1 - p * 0.5)})`}>{e}</g>;
        })}
        {t > 30 && (
          <Yedi x={x7} y={YER - zipla(3)} s={buyu} t={t} tohum={4} ezik={ez(3)} adim={yuruyor7 ? t * 2 : undefined} hiz={0.8}
            bak={t < 40.4 ? [-0.9, 0] : bitis ? [0, -0.5] : t > 43 ? [0.9, -0.7] : [-0.7, 0]} agiz={bitis ? "sevinc" : t < 35.4 ? "endise" : t < 38.4 ? "duz" : "gul"}
            sol={t > 34 && t < 40.4 ? el7sol : bitis ? [-120, -290] : undefined}
            sag={fener6 ? undefined : [lerp(98, 122, kaldir), lerp(-150, -330, kaldir)]}
            elSag={!fener6 && t > 39.1 && <Fener x={lerp(98, 122, kaldir)} y={lerp(-150, -330, kaldir)} t={t} guc={1 + kaldir * 0.15 + fis * 0.25} />}
            elSol={!fener6 && t <= 39.1 && <Fener x={0} y={0} t={t} />} />
        )}
        {bindi >= 1 && t < 57.2 && (
          <g transform={`translate(${bx},${by}) scale(${bs}) rotate(${Math.sin(t * 1.3) * 1.5})`}>
            <HavaBalonu>{altiKisi({ x: 0, y: -48, s: 0.72, bak: [-0.8, 0.5], agiz: "gul", sag: undefined, sol: [-135 - Math.sin(t * 8) * 24, -270] })}</HavaBalonu>
          </g>
        )}
        {yildiz > 0 && (
          <g transform={`translate(1640,150) scale(${yildiz * (1 + 0.15 * Math.sin(t * 5))}) rotate(${t * 8})`}>
            <circle r={80} fill="url(#isik)" /><path d="M0,-40 L8,-8 L40,0 L8,8 L0,40 L-8,8 L-40,0 L-8,-8 Z" fill="#fff6df" />
          </g>
        )}
        <Balon t={t} a={33.4} b={35.3} x={1650} y={520} renk="#1b7c74">Ya beceremezsem?</Balon>
        <Balon t={t} a={35.6} b={37.5} x={1390} y={478} renk="#a22f1c">Ben de öyle demiştim.</Balon>
        <Balon t={t} a={38.2} b={40.1} x={1390} y={478} renk="#a22f1c">Işık artık sende.</Balon>
      </g>
      <Kar t={t} />
      {bitis && <rect width={1920} height={1080} fill="#fff3d2" opacity={ara(t, 50, 50.6, 0.75, 0, cik) + fis * 0.05} />}
      <Yazi t={t} a={1.6} b={6.1} y={330} boy={132} renk={KREM}>2026’nın son gecesi</Yazi>
      <Yazi t={t} a={22.6} b={25.8}>Güzel ne varsa bavuluna koydu.</Yazi>
      <Yazi t={t} a={26.1} b={29.4}>Ağır gelenleri karda bıraktı.</Yazi>
      <Yazi t={t} a={30.2} b={33.2}>Derken küçük biri çıkageldi.</Yazi>
      {t > 51.6 && (
        <g>
          <text x={960} y={300} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={210} fill="#fffaf0" stroke="#17304b" strokeWidth={22} strokeLinejoin="round" paintOrder="stroke" transform={`translate(960,240) scale(${pop(t, 51.6)}) translate(-960,-240)`}>Mutlu yıllar!</text>
          <text x={960} y={405} opacity={ara(t, 53, 53.5)} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={78} fill={ISIK} stroke="#17304b" strokeWidth={14} strokeLinejoin="round" paintOrder="stroke">Hoş geldin 2027</text>
        </g>
      )}
    </g>
  );
};
const KAM = [
  [0, 960, -640, 1], [0.6, 960, -640, 1], [5, 960, 540, 1], [5.8, 960, 540, 1], [7.5, 1240, 640, 1.7], [21, 1240, 672, 1.65], [29.2, 1240, 672, 1.72], [31.2, 1430, 650, 1.45],
  [39.4, 1450, 650, 1.55], [41.2, 960, 540, 1], [60, 960, 540, 1],
];

// ── On iki ay yürüyüşü (8–22 sn) ──
const AYLAR = ["OCAK", "ŞUBAT", "MART", "NİSAN", "MAYIS", "HAZİRAN", "TEMMUZ", "AĞUSTOS", "EYLÜL", "EKİM", "KASIM", "ARALIK"];
const ARALIK = 480, X6 = 700;
const DUR = [0, 1.6, 2.6, 4.8, 5.6, 7.8, 8.8, 10.5, 11.3, 12];
const renkAy = (m: number, k: string, i: string, y: string, s: string) => interpolateColors(m, DUR, [k, k, i, i, y, y, s, s, k, k]);
const tepe = (uz: number, y: number, h: number, dal: number, f: number) => { let d = `M-400,1200 L-400,${y}`; for (let x = -400; x <= uz; x += 40) d += ` L${x},${y + Math.sin(x / dal + f) * h + Math.sin(x / (dal * 0.43) + f * 2) * h * 0.35}`; return d + ` L${uz},1200 Z`; };
const T1 = tepe(5200, 640, 60, 260, 1), T2 = tepe(7000, 745, 36, 210, 3);
const Yuruyus: React.FC<{ t: number }> = ({ t }) => {
  const m = ((t - 8) / 14) * 12, kay = m * ARALIK;
  const on = Math.max(ara(t, 8.4, 9.8, 1, 0), ara(t, 20.3, 21.7)); // gece sahnesindeki 6 ile aynı yerde başlar/biter
  const g = (p: number, renkler: [string, string, string, string]) => (
    <linearGradient id={`s${p * 100}`} gradientUnits="userSpaceOnUse" x1={X6} x2={X6 + 12 * ARALIK * p} y1={0} y2={0}>
      {DUR.map((d) => <stop key={d} offset={d / 12} stopColor={renkAy(d, ...renkler)} />)}
    </linearGradient>
  );
  const w = (a: number, b: number) => Math.max(0, Math.min(1, (m - a + 0.6) / 1.2, (b + 0.6 - m) / 1.2));
  const kis = Math.max(w(-3, 1.9), w(11, 15)), yaz = w(5.2, 8.1);
  const ucus = (ad: string, n: number, op: number, ciz: (i: number) => React.ReactNode, vx: number, vy: number) => op > 0 && (
    <g opacity={op}>{Array.from({ length: n }, (_, i) => {
      const z = 0.6 + random(ad + i) * 0.7, x = ((((random(ad + "x" + i) * 2100 - t * vx * z) % 2100) + 2100) % 2100) - 90, y = ((random(ad + "y" + i) * 1100 + t * vy * z) % 1100) - 50 + Math.sin(t * 2 + i) * 20;
      return <g key={i} transform={`translate(${x},${y}) rotate(${t * 90 * z + i * 50}) scale(${z})`}>{ciz(i)}</g>;
    })}</g>
  );
  return (
    <g>
      <defs>{g(0.35, ["#b9ccd8", "#a9cf9a", "#8fc07a", "#d9a562"])}{g(0.6, ["#d3e0e8", "#90c273", "#74ad54", "#cd8940"])}{g(1, ["#f3f7f9", "#a6d47c", "#e6cf74", "#e2a653"])}</defs>
      <rect width={1920} height={1080} fill={renkAy(m, "#9db9cc", "#bfe4ec", "#7fcbe8", "#f3cf9f")} />
      <g opacity={0.35 + yaz * 0.65} transform={`translate(1420,${lerp(330, 230, yaz)}) rotate(${t * 9})`}>
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-8} y={-178} width={16} height={40} rx={8} transform={`rotate(${i * 30})`} fill="#ffdf7e" opacity={yaz} />)}
        <circle r={lerp(84, 118, yaz)} fill={interpolateColors(yaz, [0, 1], ["#fff4d8", "#ffcf4a"])} />
      </g>
      {[0, 1, 2, 3].map((i) => <g key={i} opacity={0.75} transform={`translate(${((((i * 620 + 200 - kay * 0.12) % 2500) + 2500) % 2500) - 300},${130 + (i % 3) * 90})`} fill="#fff"><ellipse rx={110} ry={30} /><circle cx={-32} cy={-20} r={38} /><circle cx={26} cy={-30} r={48} /></g>)}
      <g transform={`translate(${-kay * 0.35},0)`}><path d={T1} fill="url(#s35)" /></g>
      <g transform={`translate(${-kay * 0.6},0)`}><path d={T2} fill="url(#s60)" /></g>
      <g transform={`translate(${-kay},0)`}>
        {Array.from({ length: 17 }, (_, i) => {
          const am = i - 2 + 0.98, x = X6 + am * ARALIK, a = Math.max(0, Math.min(11.99, am)), b = 0.88 + random(`ag${i}`) * 0.35;
          const kisM = a < 1.95 || a > 11, tac = a < 5.2 ? "#f6a9c0" : a < 8.2 ? "#4f9a4b" : i % 2 ? "#dc7428" : "#e09a35";
          if (x - kay < -300 || x - kay > 2250) return null;
          return (
            <g key={i} transform={`translate(${x},838) scale(${b}) rotate(${Math.sin(t * 1.4 + i) * 1.2})`}>
              <path d="M-15,14 L-9,-190 L9,-190 L15,14 Z M-4,-120 L-70,-230 M4,-150 L66,-250 M0,-180 L-14,-300" fill="#6d4a35" stroke="#6d4a35" strokeWidth={12} strokeLinecap="round" />
              {kisM ? <g stroke="#fff" strokeWidth={9} strokeLinecap="round"><path d="M-26,-168 L-72,-240 M22,-184 L62,-258 M-10,-240 L-20,-306" /></g>
                : <g fill={tac}><circle cx={-66} cy={-240} r={74} /><circle cx={64} cy={-250} r={78} /><circle cy={-320} r={88} /><circle cy={-226} r={74} /><g fill="#fff" opacity={0.16}><circle cx={-30} cy={-340} r={34} /><circle cx={-84} cy={-262} r={24} /></g></g>}
            </g>
          );
        })}
        <rect x={-900} y={836} width={9000} height={300} fill="url(#s100)" />
        {Array.from({ length: 46 }, (_, i) => { // çiçekler (ilkbahar) ve yapraklar (sonbahar) yerde
          const a = random(`ya${i}`) * 12, x = X6 + a * ARALIK, y = 862 + random(`yy${i}`) * 34;
          if (a > 2.4 && a < 5.4) return <g key={i} transform={`translate(${x},${y}) scale(.7)`}><Cicek /></g>;
          if (a > 8.5 && a < 11) return <g key={i} transform={`translate(${x},${y}) rotate(${i * 70}) scale(.6)`}><Yaprak renk={i % 2 ? "#c4511d" : "#e5822a"} /></g>;
          return null;
        })}
        {AYLAR.map((ad, i) => (
          <g key={ad} transform={`translate(${X6 + (i + 0.5) * ARALIK},846) rotate(${random(ad) * 5 - 2.5})`}>
            <rect x={-8} y={-190} width={16} height={196} rx={4} fill="#7d5236" />
            <rect x={-112} y={-216} width={224} height={78} rx={12} fill="#c98f58" stroke="#7d5236" strokeWidth={6} />
            {(i < 2 || i === 11) && <path d="M-112,-206 Q-108,-230 -60,-226 Q0,-236 60,-226 Q110,-230 112,-206 Q60,-212 0,-206 Q-60,-212 -112,-206 Z" fill="#fff" />}
            <text y={-163} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#3a2314">{ad}</text>
          </g>
        ))}
      </g>
      <Alti x={lerp(X6, 994, on)} y={lerp(880, t < 15 ? 873 : 811, on)} s={lerp(1.2, t < 15 ? 1.7 : 1.65, on)} t={t} adim={(t - 8) * 1.85} hiz={1.25} egim={lerp(6, -1, ara(t, 19.5, 21.5))} biyik={ara(t, 16.5, 20.5)} bak={[0.7, 0]} uyku={ara(t, 20, 21.5, 0, 0.6)} agiz={m > 5 && m < 8.2 ? "sevinc" : "gul"} />
      {ucus("pt", 26, w(2.6, 5), () => <ellipse rx={9} ry={14} fill="#fbd0dd" />, 170, 80)}
      {ucus("yp", 24, w(8.6, 10.9), (i) => <Yaprak renk={i % 3 ? "#d9651f" : "#f0b03c"} />, 420, 120)}
      <Kar t={t} op={kis} kay={kay * 0.5} n={150} />
      <Yazi t={t} a={8.5} b={10.5}>Ocakta yola çıktı.</Yazi>
      <Yazi t={t} a={10.7} b={13.8}>İlkbaharda çiçek açtı.</Yazi>
      <Yazi t={t} a={14.0} b={17.3}>Yazın güneşe koştu.</Yazi>
      <Yazi t={t} a={17.5} b={20.0}>Sonbaharda rüzgâra karıştı.</Yazi>
      <Yazi t={t} a={20.2} b={22.1}>Aralıkta yoruldu.</Yazi>
    </g>
  );
};

export const Yilbasi: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const ani = t > 7.4 && t < 22.1;
  const ac = ara(t, 7.4, 8.3, 0, 1500, Easing.in(Easing.quad)), kapa = ara(t, 21.4, 22.1, 1500, 0, Easing.out(Easing.quad));
  const r = t < 15 ? ac : kapa, cx = 994, cy = t < 15 ? 690 : 610;
  return (
    <AbsoluteFill style={{ background: "#0e1d33" }}>
      <Audio src={staticFile("yilbasi/muzik.mp3")} />
      <svg viewBox="0 0 1920 1080" width="100%" height="100%">
        <defs>
          <radialGradient id="isik"><stop offset="0" stopColor="#ffd98a" stopOpacity={0.75} /><stop offset="0.35" stopColor="#ffc857" stopOpacity={0.28} /><stop offset="1" stopColor="#ffc857" stopOpacity={0} /></radialGradient>
          <linearGradient id="gok" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#10233d" /><stop offset="1" stopColor="#3b6283" /></linearGradient>
          {["#ffc857", "#ff8f6b", "#7fe3d4", "#f4e6c9", "#ff9fbe"].map((c) => <radialGradient key={c} id={`p${c.slice(1)}`}><stop offset="0" stopColor={c} stopOpacity={0.7} /><stop offset="1" stopColor={c} stopOpacity={0} /></radialGradient>)}
          <clipPath id="iris"><circle cx={cx} cy={cy} r={r} /></clipPath>
        </defs>
        {(t < 8.35 || t > 21.35) && <Gece t={t} />}
        {ani && <><g clipPath="url(#iris)"><Yuruyus t={Math.max(8, t)} /></g>{r < 1490 && <circle cx={cx} cy={cy} r={r} fill="none" stroke={ISIK} strokeWidth={16} />}</>}
        <rect width={1920} height={1080} fill="#0a1526" opacity={Math.max(ara(t, 0, 0.7, 1, 0), ara(t, 59.2, 59.95))} />
      </svg>
    </AbsoluteFill>
  );
};
