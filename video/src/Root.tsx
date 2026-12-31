import { Yilbasi, YILBASI_LEN } from "./yilbasi/Yilbasi";
import { Composition } from "remotion";
import { EfektDemo } from "./EfektDemo";
import { Fragman } from "./fragman/Fragman";
import { Tanitim } from "./fragman/Tanitim";
import { Guncelleme2 } from "./fragman/Guncelleme2";
import { Guncelleme3 } from "./fragman/Guncelleme3";
import { Guncelleme4, G4_LEN } from "./fragman/Guncelleme4";
import { Guncelleme5, G5_LEN } from "./fragman/Guncelleme5";
import { Guncelleme6, G6_LEN } from "./fragman/Guncelleme6";
import { Guncelleme7, G7_LEN } from "./fragman/Guncelleme7";
import { Guncelleme8, G8_LEN } from "./fragman/Guncelleme8";
import { Guncelleme9, G9_LEN } from "./fragman/Guncelleme9";
import { Guncelleme10, G10_LEN } from "./fragman/Guncelleme10";
import { Guncelleme11, G11_LEN } from "./fragman/Guncelleme11";
import { Guncelleme12, G12_LEN } from "./fragman/Guncelleme12";
import { Guncelleme13, G13_LEN } from "./fragman/Guncelleme13";
import { Guncelleme14, G14_LEN } from "./fragman/Guncelleme14";
import { Guncelleme15, G15_LEN } from "./fragman/Guncelleme15";
import { Guncelleme16, G16_LEN } from "./fragman/Guncelleme16";
import { Guncelleme17, G17_LEN } from "./fragman/Guncelleme17";
import { Guncelleme18, G18_LEN } from "./fragman/Guncelleme18";
import { Guncelleme19, G19_LEN } from "./fragman/Guncelleme19";
import { Guncelleme20, G20_LEN } from "./fragman/Guncelleme20";
import { AcikDunya, AD_LEN } from "./fragman/AcikDunya";
import { Surprizler, SRP_LEN } from "./fragman/Surprizler";
import { KameraKaza, KK_LEN } from "./fragman/KameraKaza";
import { KacakPlaka, KP_LEN } from "./fragman/KacakPlaka";
import { GtaGuncelleme, GG_LEN } from "./fragman/GtaGuncelleme";
import { Gercekcilik, GR_LEN } from "./fragman/Gercekcilik";
import { KameraKapiKaza, KKK_LEN } from "./fragman/KameraKapiKaza";
import { Fizik, FZ_LEN } from "./fragman/Fizik";
import { TanitimTR, TR_LEN } from "./fragman/TanitimTR";
import { TanitimDE, DE_LEN } from "./fragman/TanitimDE";
import { TanitimReels, REELS_LEN } from "./reels/TanitimReels";
import { Stadyum, STADYUM_LEN } from "./fragman/Stadyum";
import { StadyumReels } from "./reels/StadyumReels";
import { EymArena, EYM_LEN } from "./fragman/EymArena";
import { DuyguOku, DUYGU_LEN } from "./fragman/DuyguOku";

export const Root: React.FC = () => {
  return (
    <>
    <Composition
      id="EfektDemo"
      component={EfektDemo}
      durationInFrames={360}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition id="Fragman" component={Fragman} durationInFrames={1200} fps={30} width={1280} height={720} />
    <Composition id="Tanitim" component={Tanitim} durationInFrames={1260} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme2" component={Guncelleme2} durationInFrames={720} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme3" component={Guncelleme3} durationInFrames={580} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme4" component={Guncelleme4} durationInFrames={G4_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme5" component={Guncelleme5} durationInFrames={G5_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme6" component={Guncelleme6} durationInFrames={G6_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme7" component={Guncelleme7} durationInFrames={G7_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme8" component={Guncelleme8} durationInFrames={G8_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme9" component={Guncelleme9} durationInFrames={G9_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme10" component={Guncelleme10} durationInFrames={G10_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme11" component={Guncelleme11} durationInFrames={G11_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme12" component={Guncelleme12} durationInFrames={G12_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme13" component={Guncelleme13} durationInFrames={G13_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme14" component={Guncelleme14} durationInFrames={G14_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme15" component={Guncelleme15} durationInFrames={G15_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme16" component={Guncelleme16} durationInFrames={G16_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme17" component={Guncelleme17} durationInFrames={G17_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme18" component={Guncelleme18} durationInFrames={G18_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme19" component={Guncelleme19} durationInFrames={G19_LEN} fps={30} width={1280} height={720} />
    <Composition id="Guncelleme20" component={Guncelleme20} durationInFrames={G20_LEN} fps={30} width={1280} height={720} />
    <Composition id="AcikDunya" component={AcikDunya} durationInFrames={AD_LEN} fps={30} width={1280} height={720} />
    <Composition id="Surprizler" component={Surprizler} durationInFrames={SRP_LEN} fps={30} width={1280} height={720} />
    <Composition id="KameraKaza" component={KameraKaza} durationInFrames={KK_LEN} fps={30} width={1280} height={720} />
    <Composition id="KacakPlaka" component={KacakPlaka} durationInFrames={KP_LEN} fps={30} width={1920} height={1080} />
    <Composition id="GtaGuncelleme" component={GtaGuncelleme} durationInFrames={GG_LEN} fps={30} width={1920} height={1080} />
    <Composition id="Gercekcilik" component={Gercekcilik} durationInFrames={GR_LEN} fps={30} width={1920} height={1080} />
    <Composition id="KameraKapiKaza" component={KameraKapiKaza} durationInFrames={KKK_LEN} fps={30} width={1920} height={1080} />
    <Composition id="Fizik" component={Fizik} durationInFrames={FZ_LEN} fps={30} width={1920} height={1080} />
    <Composition id="TanitimTR" component={TanitimTR} durationInFrames={TR_LEN} fps={30} width={1920} height={1080} />
    <Composition id="TanitimDE" component={TanitimDE} durationInFrames={DE_LEN} fps={30} width={1920} height={1080} />
    <Composition id="TanitimReels" component={TanitimReels} durationInFrames={REELS_LEN} fps={30} width={1080} height={1920} />
    <Composition id="Stadyum" component={Stadyum} durationInFrames={STADYUM_LEN} fps={30} width={1920} height={1080} />
    <Composition id="StadyumReels" component={StadyumReels} durationInFrames={STADYUM_LEN} fps={30} width={1080} height={1920} />
    <Composition id="EymArena" component={EymArena} durationInFrames={EYM_LEN} fps={30} width={1920} height={1080} />
    <Composition id="DuyguOku" component={DuyguOku} durationInFrames={DUYGU_LEN} fps={30} width={1920} height={1080} />
    <Composition id="Yilbasi" component={Yilbasi} durationInFrames={YILBASI_LEN} fps={30} width={1920} height={1080} />
    </>
  );
};
