import React from "react";
import { AbsoluteFill } from "remotion";
import { Altyazi, BolumAdi, Fis, FisKarti, Kapanis, Kimlikler, Klip, Klipler, Soz, useYazi } from "./Parca";

export type Plan = { ad: string; no: number; klasor: string; sure: number; kapanis: number; klip: Klip[]; soz: Soz[]; kimlik: { t: number; ad: string; alt: string }[]; kart: { t: number; ad: string; alt: string; sn: number }[]; fis: Fis };
/** Oyunun içinde geçen hikâye bölümü. Ses render'dan sonra video/mahalle/ses.py çıktısıyla eklenir. */
export const Hikaye: React.FC<{ plan: Plan }> = ({ plan }) => {
  useYazi();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Klipler klip={plan.klip} klasor={plan.klasor} />
      <Altyazi soz={plan.soz} />
      <Kimlikler l={plan.kimlik} />
      <BolumAdi l={plan.kart} />
      <FisKarti fis={plan.fis} />
      <Kapanis t={plan.kapanis} yazi="Bu mahalle bir oyun. Tarayıcıda aç, oyna." alt="Link açıklamada" />
    </AbsoluteFill>
  );
};
