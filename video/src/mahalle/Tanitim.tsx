import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Altyazi, Kapanis, Klip, Klipler, R, Soz, TABELA, YAZI, useYazi } from "./Parca";

export type Yazi = { t: number; sn: number; m: string; alt?: string; yer?: "sol" | "orta" };
export type TPlan = { klasor: string; sure: number; kapanis: number; klip: Klip[]; soz: Soz[]; yazi: Yazi[] };

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const golge = Array.from({ length: 9 }, (_, i) => `${(i + 1) * 0.35}px ${i + 1}px 0 ${R.cayK}`).join(",");

/** Büyük tabela harfleri: kesmeyle aynı karede gelir, ufak bir oturma payı vardır. */
const BuyukYazi: React.FC<{ l: Yazi[] }> = ({ l }) => {
  const { fps, width, height } = useVideoConfig(); const f = useCurrentFrame(); const dik = height > width;
  return (
    <>
      {l.map((y, i) => {
        const a = f - Math.round(y.t * fps); if (a < 0 || a >= Math.round(y.sn * fps)) return null;
        const v = interpolate(a, [0, 4], [1.12, 1], { ...cl, easing: Easing.out(Easing.cubic) }), orta = y.yer === "orta", b = dik ? (y.m.length > 14 ? 92 : 112) : y.m.length > 18 ? 104 : 128;
        return (
          <div key={i} style={{ position: "absolute", left: dik ? 60 : 96, right: dik ? 60 : 96, bottom: orta ? undefined : dik ? 430 : 84, top: orta ? (dik ? 820 : 430) : undefined, textAlign: orta ? "center" : "left", transform: `scale(${v})`, transformOrigin: orta ? "50% 50%" : "0 100%", color: R.krem }}>
            <div style={{ fontFamily: TABELA, fontSize: b, lineHeight: 1, textShadow: golge + ", 0 18px 34px rgba(0,0,0,.4)" }}>{y.m.toLocaleUpperCase("tr")}</div>
            {y.alt ? <div style={{ display: "inline-block", fontFamily: YAZI, fontSize: dik ? 42 : 38, color: R.gece, background: R.sari, borderRadius: 6, padding: "5px 18px 8px", marginTop: 26, transform: "rotate(-1.2deg)", boxShadow: `2px 6px 0 ${R.petK}` }}>{y.alt}</div> : null}
          </div>
        );
      })}
    </>
  );
};

/** Oyunun tanıtım filmi. Ses render'dan sonra video/mahalle/ses.py çıktısıyla eklenir. */
export const Tanitim: React.FC<{ plan: TPlan }> = ({ plan }) => {
  useYazi();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Klipler klip={plan.klip} klasor={plan.klasor} />
      <BuyukYazi l={plan.yazi} />
      <Altyazi soz={plan.soz} />
      <Kapanis t={plan.kapanis} yazi="Tarayıcıda aç, oyna. Ücretsiz." alt="Link açıklamada" />
    </AbsoluteFill>
  );
};
