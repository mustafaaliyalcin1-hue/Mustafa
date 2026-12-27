import React from "react";
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

// Mahalle Efsanesi videolarının ortak parçaları: altyazı, tabela biçimli yazılar, bölüm sonu fişi, kapanış.
// Renk ve yazı tipleri oyunun kendisinden; zamanlar video/mahalle/kurgu.py planından gelir.

export const R = { gece: "#0d2839", pet: "#1d4f6d", petK: "#06161f", krem: "#fff3d6", kagit: "#f7ecd2", mur: "#2b2118", cay: "#d8501a", cayK: "#b83f10", sari: "#f2b91f" };
export const TABELA = "MahalleTabela, sans-serif", YAZI = "MahalleYazi, sans-serif", KALIN = "MahalleKalin, sans-serif";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

let yuklendi = false;
export const useYazi = () => {
  const [h] = React.useState(() => (yuklendi ? null : delayRender("yazı tipleri")));
  React.useEffect(() => {
    if (h === null) return;
    Promise.all(([["MahalleTabela", "Baslik"], ["MahalleYazi", "Govde"], ["MahalleKalin", "Kalin"]] as const).map(([ad, d]) => new FontFace(ad, `url(${staticFile(`mahalle/yazi/${d}.ttf`)})`).load())).then((l) => {
      l.forEach((f) => document.fonts.add(f)); yuklendi = true; continueRender(h);
    });
  }, [h]);
};

export type Klip = { ad: string; bas: number; son: number; t: number; hiz?: number; yakin?: number };
/** Çekimler arka arkaya, düz kesmeyle. */
export const Klipler: React.FC<{ klip: Klip[]; klasor: string }> = ({ klip, klasor }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {klip.map((c, i) => (
        <Sequence key={i} from={Math.round(c.t * fps)} durationInFrames={Math.max(1, Math.round((c.son - c.bas) * fps))} premountFor={fps}>
          <OffthreadVideo src={staticFile(`mahalle/${klasor}/${c.ad}.mp4`)} trimBefore={Math.round(c.bas * fps)} playbackRate={c.hiz ?? 1} muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: c.yakin ? `scale(${c.yakin})` : undefined }} />
        </Sequence>
      ))}
    </>
  );
};

export type Soz = { t: number; sn: number; kim: string; m: string };
export const Altyazi: React.FC<{ soz: Soz[] }> = ({ soz }) => {
  const { fps, width, height } = useVideoConfig(); const t = useCurrentFrame() / fps; const dik = height > width;
  let s: Soz | undefined; for (const q of soz) if (t >= q.t - 0.02 && t < q.t + q.sn + 0.18) s = q;
  if (!s) return null;
  const b = dik ? 58 : 52, k = dik ? 3.4 : 3, g: string[] = []; for (let i = 0; i < 16; i++) g.push(`${(Math.cos((i * Math.PI) / 8) * k).toFixed(2)}px ${(Math.sin((i * Math.PI) / 8) * k).toFixed(2)}px 0 #101418`);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: dik ? 400 : 74, display: "flex", justifyContent: "center" }}>
      <div style={{ maxWidth: dik ? 900 : 1400, textAlign: "center", fontFamily: KALIN, fontSize: b, lineHeight: 1.2, color: "#fff", textShadow: g.join(",") + ", 0 5px 10px rgba(0,0,0,.45)", textWrap: "balance" }}>{s.m}</div>
    </div>
  );
};

/** Dükkân tabelası gibi levha: kişi adları. */
export const Levha: React.FC<{ ust: string; alt?: string; renk?: string; b?: number }> = ({ ust, alt, renk = R.pet, b = 1 }) => (
  <div style={{ display: "inline-block", background: renk, borderRadius: 9 * b, padding: 6 * b, boxShadow: `${3 * b}px ${7 * b}px 0 ${R.petK}` }}>
    <div style={{ border: `${3 * b}px solid ${R.krem}`, borderRadius: 5 * b, padding: `${9 * b}px ${22 * b}px ${11 * b}px`, color: R.krem }}>
      <div style={{ fontFamily: TABELA, fontSize: 38 * b, lineHeight: 1.05, whiteSpace: "nowrap" }}>{ust.toLocaleUpperCase("tr")}</div>
      {alt ? <div style={{ fontFamily: YAZI, fontSize: 25 * b, lineHeight: 1.15, marginTop: 3 * b, opacity: 0.92 }}>{alt}</div> : null}
    </div>
  </div>
);
export const Kimlikler: React.FC<{ l: { t: number; ad: string; alt: string }[] }> = ({ l }) => {
  const { fps, width, height } = useVideoConfig(); const f = useCurrentFrame(); const dik = height > width; const SN = 2.3;
  return (
    <>
      {l.map((k, i) => {
        const a = f - k.t * fps - 4; if (a < 0 || a > SN * fps) return null; const gir = interpolate(a, [0, 7], [0, 1], { ...cl, easing: Easing.out(Easing.back(1.5)) }), cik = interpolate(a, [SN * fps - 5, SN * fps], [1, 0], cl);
        return <div key={i} style={{ position: "absolute", left: dik ? 60 : 90, bottom: dik ? 560 : 176, transformOrigin: "0 100%", transform: `translateY(${(1 - gir) * 50}px) rotate(${-1.6 + (1 - gir) * -5}deg)`, opacity: Math.min(1, gir * 2) * cik }}><Levha ust={k.ad} alt={k.alt} b={dik ? 1.15 : 1} /></div>;
      })}
    </>
  );
};

const golge = (d: number, r: string) => Array.from({ length: d }, (_, i) => `${(i + 1) * 0.35}px ${i + 1}px 0 ${r}`).join(",");
/** Bölüm adı. */
export const BolumAdi: React.FC<{ l: { t: number; ad: string; alt: string; sn: number }[] }> = ({ l }) => {
  const { fps, width, height } = useVideoConfig(); const f = useCurrentFrame(); const dik = height > width;
  return (
    <>
      {l.map((k, i) => {
        const a = f - k.t * fps; if (a < 0 || a >= k.sn * fps) return null; const v = interpolate(a, [0, 5], [1.16, 1], { ...cl, easing: Easing.out(Easing.cubic) });
        return (
          <div key={i} style={{ position: "absolute", left: dik ? 60 : 110, right: 60, bottom: dik ? 420 : 110, transform: `scale(${v})`, transformOrigin: "0 100%", color: R.krem }}>
            <div style={{ display: "inline-block", fontFamily: TABELA, fontSize: dik ? 40 : 36, background: R.sari, color: R.gece, padding: "7px 18px 9px", borderRadius: 6, transform: "rotate(-1.8deg)", boxShadow: `2px 6px 0 ${R.petK}` }}>{k.alt.toLocaleUpperCase("tr")}</div>
            <div style={{ fontFamily: TABELA, fontSize: dik ? 124 : 148, lineHeight: 0.98, marginTop: 20, textShadow: golge(11, R.cayK) + ", 0 24px 40px rgba(0,0,0,.35)" }}>{k.ad.toLocaleUpperCase("tr")}</div>
          </div>
        );
      })}
    </>
  );
};

export type Fis = { t: number; ust: string; alt: string; satir: [string, string][]; toplam: string; dip: string; pati?: boolean; sol?: boolean };
const Pati: React.FC = () => <svg width={92} height={92} viewBox="0 0 24 24" fill={R.cayK} style={{ transform: "rotate(-14deg)", opacity: 0.85 }}><ellipse cx="6" cy="10" rx="2.2" ry="2.9" /><ellipse cx="10" cy="6" rx="2.2" ry="3" /><ellipse cx="14.6" cy="6" rx="2.2" ry="3" /><ellipse cx="18.4" cy="10" rx="2.2" ry="2.9" /><path d="M12.2 11.2c3 0 5.8 3.4 5.8 6 0 2-1.600 2.900-3 2.900-1.200 0-1.800-.5-2.800-.5s-1.600.5-2.800.5c-1.400 0-3-.900-3-2.900 0-2.600 2.800-6 5.800-6z" /></svg>;
/** Yazıcıdan çıkar gibi adım adım yükselen fiş. */
export const FisKarti: React.FC<{ fis: Fis }> = ({ fis }) => {
  const { fps, width, height } = useVideoConfig(); const f = useCurrentFrame() - fis.t * fps; const dik = height > width; if (f < 0) return null;
  const adim = 7, n = fis.satir.length + 3, i = Math.min(n, Math.floor(f / adim)), k = Math.min(1, i + interpolate(f % adim, [0, 3], [0, 1], cl) > n ? 1 : (i + interpolate(f % adim, [0, 3], [0, 1], cl)) / n), en = dik ? 700 : 560, dis = 16, boy = 210 + fis.satir.length * 62 + (fis.toplam ? 80 : 0) + (fis.pati ? 120 : 70);
  const uc: string[] = []; for (let x = 0; x <= en; x += dis) uc.push(`${x}px ${(x / dis) % 2 ? 0 : 10}px`); for (let x = en; x >= 0; x -= dis) uc.push(`${x}px ${boy - ((x / dis) % 2 ? 0 : 10)}px`);
  return (
    <div style={{ position: "absolute", ...(dik ? { right: (width - en) / 2 } : fis.sol ? { left: 130 } : { right: 130 }), bottom: dik ? 520 : 0, height: dik ? boy + 20 : 1080, width: en + 30, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, bottom: (dik ? 10 : 200) - (1 - k) * (boy + (dik ? 20 : 220)), filter: "drop-shadow(0 14px 18px rgba(0,0,0,.35))", transform: "rotate(-1.2deg)" }}>
        <div style={{ width: en, height: boy, background: "#fbf7ec", clipPath: `polygon(${uc.join(",")})`, padding: "38px 44px 0", boxSizing: "border-box", color: "#23262b", fontFamily: YAZI, fontSize: 34 }}>
          <div style={{ fontFamily: TABELA, fontSize: 34, textAlign: "center" }}>{fis.ust}</div>
          <div style={{ fontSize: 26, textAlign: "center", marginTop: 4, paddingBottom: 14, borderBottom: "3px dashed #9a968b" }}>{fis.alt}</div>
          <div style={{ marginTop: 14 }}>{fis.satir.map(([a, b]) => <div key={a} style={{ display: "flex", justifyContent: "space-between", height: 62, alignItems: "center" }}><span>{a}</span><span style={{ fontFamily: KALIN, fontVariantNumeric: "tabular-nums" }}>{b}</span></div>)}</div>
          {fis.toplam ? <div style={{ display: "flex", justifyContent: "space-between", height: 72, alignItems: "center", borderTop: "3px dashed #9a968b", fontFamily: KALIN, fontSize: 42 }}><span>TOPLAM</span><span>{fis.toplam}</span></div> : null}
          <div style={{ fontSize: 26, textAlign: "center", paddingTop: 14, borderTop: "3px dashed #9a968b", display: "flex", justifyContent: "center", alignItems: "center", gap: 22 }}>{fis.pati ? <Pati /> : null}{fis.dip}</div>
        </div>
      </div>
    </div>
  );
};

/** Oyunun açılış tabelası (index.html'deki çizimin aynısı). */
export const Tabela: React.FC<{ en: number }> = ({ en }) => (
  <svg width={en} viewBox="0 -14 604 340" style={{ overflow: "visible", display: "block" }}>
    <rect x="2" y="7" width="280" height="44" rx="8" fill={R.petK} /><rect width="280" height="44" rx="8" fill={R.pet} /><rect x="5.8" y="5.8" width="268.4" height="32.4" rx="4.5" fill="none" stroke={R.krem} strokeWidth="2.6" />
    <text x="140" y="30.6" fontSize="25" textAnchor="middle" fill={R.krem} fontFamily={KALIN}>Kavaklıdere Mah.</text>
    <rect x="2" y="59" width="600" height="216" rx="13" fill={R.petK} /><rect y="52" width="600" height="216" rx="13" fill={R.pet} /><rect x="10.8" y="62.8" width="578.4" height="194.4" rx="8" fill="none" stroke={R.krem} strokeWidth="3.6" />
    <g fill="#ebdcb8"><circle cx="23" cy="75" r="5" /><circle cx="577" cy="75" r="5" /><circle cx="23" cy="245" r="5" /><circle cx="577" cy="245" r="5" /></g>
    <g fontFamily={TABELA}>
      <g fill={R.cayK} transform="translate(0 5)"><text x="44" y="142.4" fontSize="100.2">MAHALLE</text><text x="44" y="247.8" fontSize="96.3">EFSANESİ</text></g>
      <g fill={R.krem}><text x="44" y="142.4" fontSize="100.2">MAHALLE</text><text x="44" y="247.8" fontSize="96.3">EFSANESİ</text></g>
      <g transform="rotate(-2.2 420 290)"><rect x="264" y="271" width="316" height="50" rx="6" fill={R.petK} /><rect x="262" y="265" width="316" height="50" rx="6" fill={R.sari} /><text x="420" y="302.2" fontSize="34" textAnchor="middle" fill={R.gece}>SIFIRDAN ABİ</text></g>
    </g>
    <g transform="translate(470 53)" fill="#ebdcb8"><path d="M-22 0c-5-21 4-40 22-42 18 2 27 21 22 42z" /><path d="M-15-49l-1-22 12 9h8l12-9-1 22a15 14 0 0 1-30 0z" /><path d="M-8-33H8M-11-23h22M-12-13h24" fill="none" stroke="#c9b27c" strokeWidth="3.6" strokeLinecap="round" /><path d="M14-4c17 1 22 17 15 33" fill="none" stroke="#ebdcb8" strokeWidth="8" strokeLinecap="round" /></g>
  </svg>
);
export const Kapanis: React.FC<{ t: number; yazi: string; alt?: string }> = ({ t, yazi, alt }) => {
  const { fps, width, height } = useVideoConfig(); const f = useCurrentFrame() - Math.round(t * fps); const dik = height > width; if (f < 0) return null;
  const y = interpolate(f, [0, 9], [-90, 0], { ...cl, easing: Easing.out(Easing.back(1.6)) });
  return (
    <AbsoluteFill style={{ background: R.gece, alignItems: "center", justifyContent: "center" }}>
      <div style={{ transform: `translateY(${y}px)`, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Tabela en={dik ? 860 : 900} />
        <div style={{ fontFamily: KALIN, fontSize: dik ? 54 : 48, color: R.krem, marginTop: 58, textAlign: "center", opacity: interpolate(f, [12, 18], [0, 1], cl) }}>{yazi}</div>
        {alt ? <div style={{ fontFamily: YAZI, fontSize: dik ? 42 : 36, color: "#b5ccd7", marginTop: 12, textAlign: "center", opacity: interpolate(f, [18, 24], [0, 1], cl) }}>{alt}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
