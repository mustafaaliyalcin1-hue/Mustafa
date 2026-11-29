import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Font, FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";

/** "Freed from Desire" 3D kinetik söz videosu (motion showreel tarzı).
 *  Tek bir 3D dünya: her söz grubu dünyanın farklı bir yerinde durur, kamera sahneler arasında uçar (aynı yerde durmaz).
 *  Her grupta farklı harf girişi (düşme, yerden çıkma, uçarak gelme, devrilme, parçacıklardan toplanma, kayma, patlama)
 *  ve farklı kamera hareketi (itme, yörünge, takip, alçak açı, vinç, geri çekilme, dönme, dalış, eğme, iniş). */
export const S0 = 13.35;
export const SON = 58.6;
export const FPS = 30;
export const FREED_SURE = Math.round((SON - S0) * FPS);

type Giris = "drop" | "rise" | "fly" | "flip" | "assemble" | "slide" | "pop";
type Kam = "push" | "orbit" | "track" | "low" | "crane" | "dollyback" | "spin" | "dive" | "tilt" | "descend";
type Satir = [string, number][];
type Sahne = { a: number; b: number; o: [number, number, number]; ry: number; tema: number; giris: Giris; kam: Kam;
  satir: Satir[]; vurgu?: number[]; patla?: number; top?: boolean; nabiz?: boolean };

const TEMA = [
  { bg: "#f0a23b", zemin: "#e58f2b", cizgi: "#b8681a", harf: "#25252c", vurgu: "#d7263d", p: ["#d7263d", "#25252c", "#ffd28a", "#a8501a"] },
  { bg: "#0b1633", zemin: "#0d1c40", cizgi: "#3157b8", harf: "#f4efe6", vurgu: "#4fc3ff", p: ["#4fc3ff", "#ffffff", "#3157b8", "#ff4f7b"] },
  { bg: "#c91f37", zemin: "#b01a30", cizgi: "#ff7a8c", harf: "#fff4e2", vurgu: "#151515", p: ["#151515", "#fff4e2", "#ffb02e", "#7a0f1f"] },
  { bg: "#f2ece0", zemin: "#e7dfcf", cizgi: "#c9bda6", harf: "#151515", vurgu: "#4f6bff", p: ["#4f6bff", "#151515", "#ff8a3d", "#cfc5b2"] },
];

// nakarat satırları 8 vuruşta bir (129.2 BPM): FREED F, FROM F+.94, DESIRE F+1.30, MIND F+2.12, AND F+2.80, SENSES F+3.04, PURIFIED F+3.30
const BEAT = 60 / 129.2;
const NK = [0, 1, 2, 3].map((k) => 44.52 + 8 * BEAT * k);
const nak = (k: number, o: [number, number, number], ry: number, g1: Giris, k1: Kam, g2: Giris, k2: Kam, o2: [number, number, number], ry2: number): Sahne[] => {
  const F = typeof k === "number" && k < 10 ? NK[k] : k;
  return [
    { a: F - 0.08, b: F + 2.05, o, ry, tema: 3, giris: g1, kam: k1, nabiz: true, vurgu: [2],
      satir: [[["FREED", F]], [["FROM", F + 0.94]], [["DESIRE", F + 1.3]]] },
    { a: F + 2.05, b: F + 8 * BEAT - 0.08, o: o2, ry: ry2, tema: 3, giris: g2, kam: k2, nabiz: true, vurgu: [2],
      satir: [[["MIND", F + 2.12], ["AND", F + 2.8]], [["SENSES", F + 3.04]], [["PURIFIED", F + 3.3]]] },
  ];
};

const SAHNE_HAM: Sahne[] = [
  { a: S0, b: 16.05, o: [0, 0, 0], ry: 0, tema: 0, giris: "drop", kam: "push", top: true, vurgu: [2],
    satir: [[["MY", 13.9], ["LOVE", 14.42]], [["HAS", 14.76], ["GOT", 14.94]], [["NO", 15.18], ["MONEY", 15.38]]] },
  { a: 16.05, b: 17.45, o: [34, 0, -14], ry: -0.5, tema: 0, giris: "rise", kam: "orbit", vurgu: [1],
    satir: [[["HE'S", 16.12], ["GOT", 16.4], ["HIS", 16.6]], [["STRONG", 16.76]], [["BELIEFS", 17.06]]] },
  { a: 17.45, b: 19.85, o: [60, 0, -46], ry: -0.9, tema: 0, giris: "fly", kam: "track", vurgu: [2],
    satir: [[["MY", 17.52], ["LOVE", 18.12]], [["HAS", 18.46], ["GOT", 18.64]], [["NO", 18.88], ["POWER", 19.06]]] },
  { a: 19.85, b: 21.2, o: [70, 0, -88], ry: -1.4, tema: 0, giris: "flip", kam: "low", vurgu: [1],
    satir: [[["HE'S", 19.92], ["GOT", 20.16], ["HIS", 20.36]], [["STRONG", 20.52]], [["BELIEFS", 20.82]]] },
  // kıtanın 3. ve 4. satırı (gece teması)
  { a: 21.2, b: 23.25, o: [58, 0, -118], ry: -0.6, tema: 1, giris: "pop", kam: "crane", vurgu: [2],
    satir: [[["MY", 21.26], ["LOVE", 21.78]], [["HAS", 22.18], ["GOT", 22.36]], [["NO", 22.62], ["FAME", 22.8]]] },
  { a: 23.25, b: 24.9, o: [40, 0, -138], ry: -0.1, tema: 1, giris: "assemble", kam: "orbit", vurgu: [1],
    satir: [[["HE'S", 23.3], ["GOT", 23.82], ["HIS", 24.02]], [["STRONG", 24.2]], [["BELIEFS", 24.5]]] },
  { a: 24.9, b: 26.95, o: [56, 0, -158], ry: 0.4, tema: 1, giris: "slide", kam: "track", vurgu: [2],
    satir: [[["MY", 24.98], ["LOVE", 25.56]], [["HAS", 25.88], ["GOT", 26.08]], [["NO", 26.32], ["MONEY", 26.52]]] },
  { a: 26.95, b: 29.05, o: [36, 0, -170], ry: 0, tema: 1, giris: "drop", kam: "push", patla: 28.75, vurgu: [1],
    satir: [[["HE'S", 27.02], ["GOT", 27.58], ["HIS", 27.78]], [["STRONG", 27.94]], [["BELIEFS", 28.24]]] },
  { a: 29.05, b: 31.65, o: [18, 0, -176], ry: 0.3, tema: 2, giris: "pop", kam: "dollyback", vurgu: [3],
    satir: [[["WANT", 29.18]], [["MORE", 29.78]], [["AND", 30.08]], [["MORE", 30.26]]] },
  { a: 31.65, b: 33.2, o: [-22, 0, -186], ry: 0.9, tema: 2, giris: "slide", kam: "track", vurgu: [2],
    satir: [[["PEOPLE", 31.72], ["JUST", 32.02]], [["WANT", 32.36], ["MORE", 32.62]], [["AND", 32.9], ["MORE", 33.04]]] },
  { a: 33.2, b: 35.55, o: [-54, 0, -214], ry: 0.5, tema: 2, giris: "assemble", kam: "spin", vurgu: [2],
    satir: [[["FREEDOM", 33.28]], [["AND", 33.58]], [["LOVE", 33.98]]] },
  { a: 35.55, b: 37.05, o: [-66, 0, -256], ry: 0.1, tema: 2, giris: "pop", kam: "dive", vurgu: [1],
    satir: [[["WHAT", 35.64], ["HE'S", 36.06]], [["LOOKING", 36.34]], [["FOR", 36.58]]] },
  { a: 37.05, b: 38.95, o: [-60, 0, -300], ry: -0.3, tema: 1, giris: "drop", kam: "tilt", vurgu: [1],
    satir: [[["WANT", 37.1], ["MORE", 37.26]], [["AND", 37.52], ["MORE", 37.68]]] },
  { a: 38.95, b: 40.65, o: [-28, 0, -328], ry: -0.8, tema: 1, giris: "fly", kam: "orbit", vurgu: [2],
    satir: [[["PEOPLE", 39.04], ["JUST", 39.48]], [["WANT", 39.84], ["MORE", 40.08]], [["AND", 40.34], ["MORE", 40.52]]] },
  { a: 40.65, b: 43.05, o: [6, 0, -356], ry: -0.4, tema: 1, giris: "flip", kam: "spin", vurgu: [2],
    satir: [[["FREEDOM", 40.72]], [["AND", 41.08]], [["LOVE", 41.42]]] },
  { a: 43.05, b: 44.44, o: [24, 0, -396], ry: 0, tema: 1, giris: "rise", kam: "dive", vurgu: [1],
    satir: [[["WHAT", 43.14], ["HE'S", 43.5]], [["LOOKING", 43.8]], [["FOR", 44.02]]] },
  ...nak(0, [24, 0, -450], 0, "assemble", "descend", "drop", "push", [52, 0, -470], -0.6),
  ...nak(1, [80, 0, -500], -1.0, "slide", "spin", "rise", "low", [90, 0, -545], -1.5),
  ...nak(2, [70, 0, -592], -0.3, "fly", "track", "flip", "orbit", [40, 0, -620], 0.5),
  { a: NK[3] - 0.08, b: SON, o: [8, 0, -660], ry: 0.2, tema: 3, giris: "assemble", kam: "dollyback", nabiz: true, top: true, patla: 57.75, vurgu: [2],
    satir: [[["FREED", NK[3]]], [["FROM", NK[3] + 0.94]], [["DESIRE", NK[3] + 1.3]]] },
];

// sahneler birbirine yakın: geçişte önceki ve sonraki söz aynı kadrajda görünür
export const SAHNELER: Sahne[] = SAHNE_HAM.map((s) => ({ ...s, o: [s.o[0] * 0.5, s.o[1], s.o[2] * 0.5] as [number, number, number] }));

// ---------- yardımcılar ----------
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const kel = (x: number) => Math.min(1, Math.max(0, x));
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = (x: number) => 1 - Math.pow(1 - kel(x), 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const dunya = (s: Sahne, p: THREE.Vector3) => p.clone().applyAxisAngle(V(0, 1, 0), s.ry).add(V(...s.o));

type Harf = { ch: string; x: number; y: number; s: number; t: number; j: number; vurgu: boolean; si: number; id: number };
type Duzen = { harfler: Harf[]; H: number; cy: number; kelimeler: { x: number; y: number; t: number; s: number }[] };

const MAXW = 4.6;
function duzenle(font: Font, s: Sahne, si: number): Duzen {
  const res = font.data.resolution;
  const adv = (ch: string) => ((font.data.glyphs[ch]?.ha ?? 500) / res);
  const satirlar = s.satir.map((st) => {
    const gen = st.reduce((a, [w]) => a + [...w].reduce((b, c) => b + adv(c), 0), 0) + 0.28 * (st.length - 1);
    const harfSay = st.reduce((a, [w]) => a + w.length, 0);
    const sc = Math.min(MAXW / gen, harfSay <= 3 ? 1.3 : 1.7);
    return { st, gen, sc };
  });
  const CAP = 1.194; // Anton büyük harf yüksekliği (size=1; "H" glifi 1194/1000)
  const H = satirlar.reduce((a, r) => a + r.sc * CAP * 1.34, 0);
  const cy = Math.max(H / 2 + 0.25, 3.0);
  let y = cy + H / 2;
  const harfler: Harf[] = []; const kelimeler: Duzen["kelimeler"] = [];
  let id = si * 1000;
  satirlar.forEach((r, li) => {
    y -= r.sc * CAP * 1.34;
    let x = -r.gen * r.sc / 2;
    r.st.forEach(([w, t]) => {
      const bas = x;
      [...w].forEach((ch, j) => { harfler.push({ ch, x, y, s: r.sc, t, j, vurgu: (s.vurgu ?? []).includes(li), si, id: id++ }); x += adv(ch) * r.sc; });
      kelimeler.push({ x: (bas + x) / 2, y, t, s: r.sc });
      x += 0.28 * r.sc;
    });
  });
  return { harfler, H, cy, kelimeler };
}

/** harfin yerel dönüşümü (sahne koordinatında) */
function harfAnim(h: Harf, s: Sahne, t: number, fps: number) {
  const u = t - h.t - h.j * 0.035;
  const p = V(h.x, h.y, 0); const r = V(0, 0, 0); let sc = h.s;
  if (u < 0) return null;
  const sp = (d: number, m = 1) => spring({ frame: u * fps, fps, config: { damping: d, mass: m, stiffness: 140 } });
  switch (s.giris) {
    case "drop": { const k = sp(9); p.y += (1 - k) * 7; r.z = (1 - k) * (rnd(h.id) - 0.5) * 0.8; break; }
    case "rise": { const k = sp(14); p.y -= (1 - k) * (h.y + h.s * 1.1); r.x = (1 - k) * 0.6; break; }
    case "fly": { const k = sp(16, 0.8); p.z -= (1 - k) * 30; p.x += (1 - k) * (rnd(h.id) - 0.5) * 10; r.y = (1 - k) * 3; break; }
    case "flip": { const k = sp(11); r.x = -(1 - k) * Math.PI / 2; break; }
    case "assemble": {
      const k = eo(u / 0.55);
      const a = rnd(h.id) * Math.PI * 2, d = 6 + rnd(h.id + 9) * 6;
      p.x += Math.cos(a) * d * (1 - k); p.y += (rnd(h.id + 3) * 8 - 2) * (1 - k); p.z += Math.sin(a) * d * (1 - k);
      r.set((1 - k) * 4 * rnd(h.id + 1), (1 - k) * 5 * rnd(h.id + 2), (1 - k) * 3 * rnd(h.id + 4)); sc *= 0.2 + 0.8 * k; break;
    }
    case "slide": { const k = sp(15); p.x += (1 - k) * 12; r.y = -(1 - k) * 1.2; break; }
    case "pop": { const k = sp(8); sc *= k; r.z = (1 - k) * 0.5; break; }
  }
  if (s.nabiz) { const f = ((t - s.satir[0][0][1]) % BEAT + BEAT) % BEAT; sc *= 1 + 0.06 * Math.exp(-f * 9); }
  if (s.patla !== undefined && t > s.patla) {
    const e = t - s.patla; const a = rnd(h.id + 5) * Math.PI * 2;
    p.add(V(Math.cos(a) * e * 9, e * 6 - e * e * 9 + rnd(h.id + 6) * e * 4, Math.sin(a) * e * 9 + e * 5));
    r.x += e * 7 * rnd(h.id + 7); r.y += e * 6; sc *= Math.max(0, 1 - e * 1.4);
  }
  return { p, r, sc };
}

/** kamera (sahne yerel) */
function kamYerel(s: Sahne, d: Duzen, t: number) {
  const p = kel((t - s.a) / (s.b - s.a)); const c = d.cy; const D = Math.max(12.5, d.H * 2.1);
  let pos = V(0, c, D), bak = V(0, c, 0);
  switch (s.kam) {
    case "push": pos = V(0.6 - 1.2 * p, c + 0.4, D + 2 - 3.5 * p); break;
    case "orbit": { const a = -0.55 + 1.1 * p; pos = V(Math.sin(a) * D, c + 1.2, Math.cos(a) * D); break; }
    case "track": pos = V(-3.2 + 6.4 * p, c - 0.6, D); bak = V(-1 + 2 * p, c, 0); break;
    case "low": pos = V(0.8, 0.5, D - 1 - 2 * p); bak = V(0, c + 0.8, 0); break;
    case "crane": { const a = -0.7 + 1.0 * p; pos = V(Math.sin(a) * (D + 3), 0.8 + 7 * eio(p), Math.cos(a) * (D + 3)); bak = V(0, c + 0.3, 0); break; }
    case "dollyback": pos = V(0, c + 0.3, D - 1.5 + 6 * eo(p)); break;
    case "spin": { const a = 0.9 - 1.6 * eio(p); pos = V(Math.sin(a) * D, c + 0.6 + Math.sin(p * Math.PI) * 2, Math.cos(a) * D); break; }
    case "dive": pos = V(0, c + 0.2, D + 1 - D * 0.55 * Math.pow(p, 2.2)); break;
    case "tilt": pos = V(0, c + 6 - 6 * eio(p), D); bak = V(0, c + 1 - p, 0); break;
    case "descend": pos = V(1 - 2 * p, c + 7 - 7 * eio(p), D + 1); break;
  }
  return { pos: dunya(s, pos), bak: dunya(s, bak) };
}

const TR0 = 0.12, TR1 = 0.24;
function sahneNo(t: number, L: Sahne[]) { let i = 0; while (i < L.length - 1 && t >= L[i + 1].a) i++; return i; }

function kamera(t: number, D: Duzen[], L: Sahne[]) {
  const i = sahneNo(t, L);
  // geçiş: önceki sahneden bir sonrakine uçuş
  const sonraki = i + 1 < L.length && t > L[i + 1].a - TR0 && L[i].b > L[i + 1].a - 0.5 ? i + 1 : i;
  const j = sonraki;
  const s = L[j];
  if (j > 0 && L[j - 1].b > s.a - 0.5 && t < s.a + TR1 && t > s.a - TR0) {
    const k = eio(kel((t - (s.a - TR0)) / (TR0 + TR1)));
    const A = kamYerel(L[j - 1], D[j - 1], t), B = kamYerel(s, D[j], s.a + TR1);
    const pos = A.pos.clone().lerp(B.pos, k); pos.y += Math.sin(k * Math.PI) * 2;
    const bak = A.bak.clone().lerp(B.bak, eo(kel((t - (s.a - TR0)) / (TR0 + TR1)) * 1.5));
    return { pos, bak, roll: Math.sin(k * Math.PI) * 0.35 * (j % 2 ? 1 : -1), j, k, onceki: j - 1 };
  }
  const c = kamYerel(L[i], D[i], t);
  return { ...c, roll: 0, j: i, k: 1, onceki: i };
}

// ---------- 3D bileşenler ----------
const Sahnem: React.FC<{ t: number; font: Font; D: Duzen[]; L: Sahne[] }> = ({ t, font, D, L }) => {
  const { fps } = useVideoConfig();
  const { camera, scene } = useThree();
  const kam = kamera(t, D, L);
  const tA = TEMA[L[kam.onceki].tema], tB = TEMA[L[kam.j].tema];
  const renk = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), kam.k);
  const bg = renk(tA.bg, tB.bg), zemin = renk(tA.zemin, tB.zemin), cizgi = renk(tA.cizgi, tB.cizgi);
  useLayoutEffect(() => {
    camera.position.copy(kam.pos); camera.up.set(Math.sin(kam.roll), Math.cos(kam.roll), 0); camera.lookAt(kam.bak);
    camera.updateProjectionMatrix();
    scene.background = bg; scene.fog = new THREE.Fog(bg, 15, 42);
  });
  // harf geometrileri (önbellek)
  const geo = useMemo(() => {
    const m = new Map<string, THREE.BufferGeometry>();
    const al = (ch: string) => {
      if (!m.has(ch)) m.set(ch, new TextGeometry(ch, { font, size: 1, depth: 0.32, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.018, bevelSegments: 2 }));
      return m.get(ch)!;
    };
    return al;
  }, [font]);
  const malz = useMemo(() => new Map<string, THREE.MeshStandardMaterial>(), []);
  const mat = (c: string, emis = 0) => {
    const k = c + emis; if (!malz.has(k)) malz.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.05, emissive: c, emissiveIntensity: emis }));
    return malz.get(k)!;
  };
  const gorunur = new Set([kam.j - 1, kam.j, kam.j + 1, kam.onceki]);
  const hedef = kam.bak;
  return (
    <>
      <hemisphereLight args={["#ffffff", zemin.getHex(), 1.25]} />
      <directionalLight position={[hedef.x + 7, 16, hedef.z + 9]} intensity={2.3} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-16} shadow-camera-right={16}
        shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-far={60} shadow-bias={-0.0005}
        target-position={[hedef.x, 0, hedef.z]} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow position={[0, 0, -300]}>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial color={zemin} emissive={zemin} emissiveIntensity={0.45} roughness={0.9} />
      </mesh>
      <Izgara renk={cizgi} />
      {L.map((s, si) => gorunur.has(si) && (
        <group key={si} position={s.o} rotation-y={s.ry}>
          {D[si].harfler.map((h) => {
            const a = harfAnim(h, s, t, fps); if (!a || a.sc <= 0.001) return null;
            const T = TEMA[s.tema];
            return <mesh key={h.id} geometry={geo(h.ch)} material={mat(h.vurgu ? T.vurgu : T.harf, s.tema === 1 || s.tema === 2 ? 0.22 : 0)}
              position={a.p} rotation={[a.r.x, a.r.y, a.r.z]} scale={a.sc} castShadow receiveShadow />;
          })}
          <Parcaciklar s={s} si={si} d={D[si]} t={t} kam={kam.pos.clone().sub(V(...s.o)).applyAxisAngle(V(0, 1, 0), -s.ry)} />
          {s.top && <Top s={s} t={t} />}
        </group>
      ))}
    </>
  );
};

const Izgara: React.FC<{ renk: THREE.Color }> = ({ renk }) => {
  const g = useMemo(() => {
    const v: number[] = [];
    for (let i = -700; i <= 700; i += 4) { v.push(i, 0.01, -1000, i, 0.01, 400, -700, 0.01, i - 300, 700, 0.01, i - 300); }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return b;
  }, []);
  return <lineSegments geometry={g}><lineBasicMaterial color={renk} transparent opacity={0.45} /></lineSegments>;
};

/** sahne çevresinde süzülen küp/küreler + kelime inişinde fırlayan kırıntılar */
const Parcaciklar: React.FC<{ s: Sahne; si: number; d: Duzen; t: number; kam: THREE.Vector3 }> = ({ s, si, d, t, kam }) => {
  const T = TEMA[s.tema];
  const els: React.ReactNode[] = [];
  for (let n = 0; n < 70; n++) {
    const id = si * 500 + n;
    const kure = n % 4 === 0;
    const x = (rnd(id) - 0.5) * 22, z = (rnd(id + 1) - 0.5) * 16 - 3;
    const y = ((rnd(id + 2) * 9 + (t - s.a) * (0.25 + rnd(id + 3) * 0.5)) % 9) + 0.2;
    const r = 0.08 + rnd(id + 4) * 0.22;
    if (kam.distanceTo(V(x, y, z)) < 6) continue; // kameranın önünü kapatmasın
    els.push(<mesh key={id} position={[x, y, z]} rotation={[t * rnd(id + 5) * 2, t * rnd(id + 6) * 2, 0]} castShadow>
      {kure ? <sphereGeometry args={[r * 0.8, 12, 10]} /> : <boxGeometry args={[r, r, r]} />}
      <meshStandardMaterial color={T.p[n % 4]} roughness={0.5} />
    </mesh>);
  }
  // kırıntılar: kelime oturunca etrafa saçılır
  d.kelimeler.forEach((k, ki) => {
    const u = t - k.t - 0.18;
    if (u < 0 || u > 1.4) return;
    for (let n = 0; n < 12; n++) {
      const id = si * 900 + ki * 20 + n;
      const a = rnd(id) * Math.PI * 2, v = 2 + rnd(id + 1) * 4;
      const x = k.x + Math.cos(a) * v * u, z = Math.sin(a) * v * u * 0.6 + 0.3;
      const y = Math.max(0.05, k.y + (3 + rnd(id + 2) * 3) * u - 7 * u * u);
      const r = (0.06 + rnd(id + 3) * 0.12) * (1 - u / 1.4);
      els.push(<mesh key={"k" + id} position={[x, y, z]} rotation={[u * 9, u * 7, 0]}>
        <boxGeometry args={[r, r, r]} /><meshStandardMaterial color={T.p[n % 4]} />
      </mesh>);
    }
  });
  return <>{els}</>;
};

const Top: React.FC<{ s: Sahne; t: number }> = ({ s, t }) => {
  const u = t - s.a; const x = -6 + u * 3.2; const y = 0.4 + Math.abs(Math.sin(u * 4.2)) * 3.2 * Math.exp(-u * 0.15);
  return <mesh position={[x, y, -2.5]} castShadow><sphereGeometry args={[0.35, 32, 24]} /><meshStandardMaterial color="#e8322b" roughness={0.35} /></mesh>;
};

export const Freed: React.FC = () => {
  const f = useCurrentFrame(); const { fps, width, height } = useVideoConfig();
  const t = S0 + f / fps;
  const [font, setFont] = useState<Font | null>(null);
  const [h] = useState(() => delayRender("font"));
  useEffect(() => {
    fetch(staticFile("freed/anton.json")).then((r) => r.json()).then((j) => { setFont(new FontLoader().parse(j)); continueRender(h); });
  }, [h]);
  const D = useMemo(() => (font ? SAHNELER.map((s, i) => duzenle(font, s, i)) : null), [font]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {font && D && (
        <ThreeCanvas width={width} height={height} shadows flat camera={{ fov: 48, near: 0.1, far: 200 }} gl={{ antialias: true }}>
          <Sahnem t={t} font={font} D={D} L={SAHNELER} />
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};

// ---------- tam şarkı videosu için 3D bölümler (verse 1, nakarat 1, pre-chorus 2) ----------
const P2 = (a: number, b: number, o: [number, number, number], ry: number, tema: number, giris: Giris, kam: Kam, satir: Satir[], vurgu: number[]): Sahne =>
  ({ a, b, o, ry, tema, giris, kam, satir, vurgu });
export const SAHNELER_TAM: Sahne[] = [
  ...SAHNELER.filter((x) => x.a < 21),
  ...SAHNELER.filter((x) => x.a >= 44.4),
  ...[
    P2(103.45, 105.75, [0, 0, -1500], 0.2, 2, "pop", "dollyback", [[["WANT", 103.66]], [["MORE", 104.22]], [["AND", 104.5]], [["MORE", 104.7]]], [3]),
    P2(105.75, 107.72, [-40, 0, -1530], 0.8, 2, "slide", "track", [[["PEOPLE", 105.86], ["JUST", 106.42]], [["WANT", 106.8], ["MORE", 107.06]], [["AND", 107.34], ["MORE", 107.52]]], [2]),
    P2(107.72, 109.85, [-70, 0, -1570], 0.4, 2, "assemble", "spin", [[["FREEDOM", 107.8]], [["AND", 108.18]], [["LOVE", 108.4]]], [2]),
    P2(109.85, 111.4, [-80, 0, -1615], 0, 2, "pop", "dive", [[["WHAT", 109.94], ["HE'S", 110.5]], [["LOOKING", 110.76]], [["FOR", 111.02]]], [1]),
    P2(111.4, 113.5, [-74, 0, -1660], -0.3, 1, "drop", "tilt", [[["WANT", 111.5], ["MORE", 111.8]], [["AND", 111.98], ["MORE", 112.16]]], [1]),
    P2(113.5, 115.15, [-40, 0, -1690], -0.8, 1, "fly", "orbit", [[["PEOPLE", 113.6], ["JUST", 113.88]], [["WANT", 114.26], ["MORE", 114.52]], [["AND", 114.8], ["MORE", 114.98]]], [2]),
    P2(115.15, 117.42, [-6, 0, -1720], -0.4, 1, "flip", "spin", [[["FREEDOM", 115.22]], [["AND", 115.68]], [["LOVE", 115.85]]], [2]),
    P2(117.42, 118.9, [14, 0, -1760], 0, 1, "rise", "dive", [[["WHAT", 117.52], ["HE'S", 118.02]], [["LOOKING", 118.24]], [["FOR", 118.5]]], [1]),
  ].map((s) => ({ ...s, o: [s.o[0] * 0.5, 0, s.o[2] * 0.5] as [number, number, number] })),
];

/** dış kompozisyonun içine gömülen 3D dünya (t = şarkı saniyesi) */
export const Dunya3D: React.FC<{ t: number; L: Sahne[] }> = ({ t, L }) => {
  const { width, height } = useVideoConfig();
  const [font, setFont] = useState<Font | null>(null);
  const [h] = useState(() => delayRender("font3d"));
  useEffect(() => {
    fetch(staticFile("freed/anton.json")).then((r) => r.json()).then((j) => { setFont(new FontLoader().parse(j)); continueRender(h); });
  }, [h]);
  const D = useMemo(() => (font ? L.map((s, i) => duzenle(font, s, i)) : null), [font, L]);
  if (!font || !D) return null;
  return (
    <ThreeCanvas width={width} height={height} shadows flat camera={{ fov: 48, near: 0.1, far: 200 }} gl={{ antialias: true }}>
      <Sahnem t={t} font={font} D={D} L={L} />
    </ThreeCanvas>
  );
};
