// Ses üretimi ana işi durdurmasın diye ayrı iş parçacığında. Gelen: {t, L:[nota…], sr} → her nota için {t, n, L, R, dongu}
import { uret } from './tini.js';
onmessage = ({ data: { t, L, sr } }) => { for (const n of L) { const s = uret(t, n, sr); postMessage({ t, n, L: s.L, R: s.R, dongu: !!s.dongu }, [s.L.buffer, s.R.buffer]); } };
