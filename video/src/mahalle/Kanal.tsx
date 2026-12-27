import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { R, Tabela, useYazi } from "./Parca";

/** Kanal kapağı 2560x1440: telefonda görünen orta şerit 1546x423, tabela o alanın içinde kalır. */
export const KanalKapak: React.FC<{ kare: string }> = ({ kare }) => {
  useYazi();
  return (
    <AbsoluteFill style={{ background: R.gece }}>
      <Img src={staticFile(`mahalle/kanal/${kare}`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <div style={{ position: "absolute", left: 507, top: 1440 / 2 - 423 / 2, width: 1546, height: 423, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ filter: "drop-shadow(0 16px 26px rgba(0,0,0,.35))" }}><Tabela en={690} /></div>
      </div>
    </AbsoluteFill>
  );
};
