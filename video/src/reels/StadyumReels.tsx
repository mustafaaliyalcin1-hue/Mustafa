import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, DISPLAY, EndCard, FPS, GOLD, STADYUM_LEN, TOUR, capState, useStadyumFonts } from "../fragman/Stadyum";

// Arena 2030 · Instagram Reels (1080x1920): karanlık odada monitör, altında mavi LED, masada yansıma.
// Görüntü yatay sürümle aynı: public/stadyum/tur.mp4 (+ son.jpg). Müzik render sonrası ffmpeg ile eklenir.

const W = 1080;
const MW = 1000, MH = 562, MX = (W - 1000) / 2, MY = 720;
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const out3 = (x: number) => 1 - Math.pow(1 - c01(x), 3);

const Screen: React.FC<{ flip?: boolean }> = ({ flip }) => (
  <div style={{ position: "absolute", inset: 0, transform: flip ? "scaleY(-1)" : undefined }}>
    <Sequence durationInFrames={TOUR}>
      <OffthreadVideo src={staticFile("stadyum/tur.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </Sequence>
    <Sequence from={TOUR}>
      <Img src={staticFile("stadyum/son.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </Sequence>
  </div>
);

export const StadyumReels: React.FC = () => {
  useStadyumFonts();
  const f = useCurrentFrame();
  const t = f / FPS;
  const push = interpolate(f, [0, STADYUM_LEN], [1.0, 1.07]);
  const titleIn = out3((t - 0.2) / 0.9);
  const st = capState(f);
  const glowPulse = 0.85 + Math.sin(t * 1.3) * 0.05;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 120% 70% at 50% 42%, #1c1a28 0%, #0d0c14 52%, #050508 100%)", overflow: "hidden" }}>
      {/* duvarda yumuşak ışık süzmesi */}
      <div style={{ position: "absolute", left: -260, top: -420, width: 1100, height: 1100, background: "linear-gradient(140deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0) 55%)", transform: "rotate(-14deg)" }} />
      <div style={{ position: "absolute", right: -300, top: 120, width: 700, height: 700, background: "radial-gradient(circle, rgba(232,198,106,0.06) 0%, rgba(232,198,106,0) 70%)" }} />

      {/* başlık */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", opacity: titleIn, transform: `translateY(${(1 - titleIn) * 20}px)` }}>
        <div style={{ font: `600 28px ${DISPLAY}`, letterSpacing: "0.24em", color: GOLD }}>2030 FİNALİ · KONSEPT DEMO</div>
        <div style={{ font: `700 112px/1 ${DISPLAY}`, color: "#fff", marginTop: 14 }}>Biletin geleceği</div>
        <div style={{ font: `400 32px ${BODY}`, color: "#b9bfcc", marginTop: 16 }}>Koltuğunu seç, sahayı oradan gör</div>
      </div>

      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 52%" }}>
        {/* masa yüzeyi */}
        <div style={{ position: "absolute", left: -100, right: -100, top: MY + MH + 70, bottom: -100, background: "linear-gradient(180deg, #17151f 0%, #0b0a10 40%, #050508 100%)" }} />
        {/* ayak */}
        <div style={{ position: "absolute", left: W / 2 - 70, top: MY + MH - 10, width: 140, height: 92, background: "linear-gradient(90deg, #0a0a0e, #1a1a22, #0a0a0e)" }} />
        <div style={{ position: "absolute", left: W / 2 - 210, top: MY + MH + 74, width: 420, height: 16, borderRadius: 8, background: "linear-gradient(90deg, #0a0a0e, #22222c, #0a0a0e)" }} />
        {/* mavi LED */}
        <div style={{ position: "absolute", left: MX + 60, top: MY + MH + 40, width: MW - 120, height: 70, borderRadius: 40, background: "#2f55ff", filter: "blur(34px)", opacity: 0.75 * glowPulse }} />
        <div style={{ position: "absolute", left: MX + 110, top: MY + MH + 66, width: MW - 220, height: 4, borderRadius: 2, background: "#7c95ff", filter: "blur(1.5px)", opacity: 0.9 }} />
        {/* yansıma */}
        <div style={{ position: "absolute", left: MX + 20, top: MY + MH + 96, width: MW - 40, height: MH * 0.62, overflow: "hidden", opacity: 0.2, filter: "blur(5px)", WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 85%)", maskImage: "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 85%)" }}>
          <div style={{ position: "absolute", left: 0, top: -MH * 0.38, width: MW - 40, height: MH }}><Screen flip /></div>
        </div>
        {/* monitör */}
        <div style={{ position: "absolute", left: MX, top: MY, width: MW, height: MH, transform: "perspective(2200px) rotateX(3deg)", transformOrigin: "50% 100%" }}>
          <div style={{ position: "absolute", inset: -12, borderRadius: 16, background: "#050506", boxShadow: "0 40px 110px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.07)" }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: 4, overflow: "hidden", background: "#000" }}>
            <Screen />
            {/* cam parlaması */}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 32%)" }} />
          </div>
        </div>
      </AbsoluteFill>

      {/* adım yazısı */}
      {st && st.v > 0 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1560, display: "flex", justifyContent: "center", opacity: st.v, transform: `translateY(${(1 - st.v) * 18}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "18px 32px 18px 20px", borderRadius: 22, background: "rgba(10,12,17,0.92)", border: "1px solid rgba(255,255,255,0.12)" }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: GOLD, color: "#17130a", display: "grid", placeItems: "center", font: `700 30px ${DISPLAY}` }}>{st.c.n}</div>
            <div>
              <div style={{ font: `700 46px/1 ${DISPLAY}`, color: "#fff" }}>{st.c.t}</div>
              <div style={{ font: `400 22px ${BODY}`, color: "#a9afbd", marginTop: 7 }}>{st.c.s}</div>
            </div>
          </div>
        </div>
      ) : null}

      <EndCard scale={0.78} bottom={330} />
    </AbsoluteFill>
  );
};
