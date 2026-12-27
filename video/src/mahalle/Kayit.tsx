import React from "react";
import { Composition } from "remotion";
import { Hikaye, Plan } from "./Hikaye";
import { KanalKapak } from "./Kanal";
import { Tanitim, TPlan } from "./Tanitim";

// Planlar video/mahalle/kurgu.py ile veri/ klasörüne yazılır; "-dik" ekli olanlar 9:16 sürümlerdir.
type Baglam = { keys(): string[]; (y: string): { sure: number } };
const veri = (require as unknown as { context(k: string, alt: boolean, r: RegExp): Baglam }).context("./veri", false, /\.json$/);

/** Mahalle Efsanesi videoları: Hikaye1–3, Tanitim ve dik sürümleri. */
export const MahalleVideolari: React.FC = () => (
  <>
    <Composition id="Mahalle-kapak" component={KanalKapak} durationInFrames={1} fps={30} width={2560} height={1440} defaultProps={{ kare: "kapak-kare.jpg" }} />
    {veri.keys().map((y) => {
      const p = veri(y), dik = y.includes("-dik"), ad = y.replace("./", "").replace(".json", ""), id = "Mahalle-" + ad, o = { durationInFrames: Math.round(p.sure * 30), fps: 30, width: dik ? 1080 : 1920, height: dik ? 1920 : 1080 };
      return ad.startsWith("tanitim") ? <Composition key={id} id={id} component={Tanitim} {...o} defaultProps={{ plan: p as unknown as TPlan }} /> : <Composition key={id} id={id} component={Hikaye} {...o} defaultProps={{ plan: p as unknown as Plan }} />;
    })}
  </>
);
