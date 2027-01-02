// Farenin modele ek becerileri: sağ tuşla çevir, tekerlekle büyüt/küçült. (Sol tuşla taşıma secim.js'ten gelir.)
import * as THREE from 'three';
export default function kur(J) {
  const tuval = J.isleyici.domElement, q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), don = { m: null, x: 0, y: 0, id: 0 };
  const altinda = () => { const o = J.el?.isin?.('sag')?.nesne; return o && (J.model?._liste || []).find(m => m.kutu === o && m.v) || null; };
  const tek = () => { const L = (J.model?._liste || []).filter(m => m.v); return L.length === 1 ? L[0] : null; };
  tuval.addEventListener('contextmenu', e => e.preventDefault());
  tuval.addEventListener('pointerdown', e => { if (e.button !== 2 || J.el?.sahne) return; const m = altinda() || tek(); if (!m) return; Object.assign(don, { m, x: e.clientX, y: e.clientY, id: e.pointerId }); m.don = false; tuval.setPointerCapture?.(e.pointerId); });
  tuval.addEventListener('pointermove', e => { if (!don.m || e.pointerId !== don.id) return; const k = 0.0075, m = don.m; m.yon.premultiply(q.setFromAxisAngle(Y, (e.clientX - don.x) * k)); m.yon.premultiply(q.setFromAxisAngle(J.bas.sag, (e.clientY - don.y) * k)).normalize(); don.x = e.clientX; don.y = e.clientY; J.model.tabanla(m); });
  for (const o of ['pointerup', 'pointercancel']) tuval.addEventListener(o, e => { if (e.pointerId === don.id) don.m = null; });
  tuval.addEventListener('wheel', e => { const m = altinda(); if (!m) return; e.preventDefault(); if (e.shiftKey) { const k = Math.min(1, Math.max(0, (m.patlaH || 0) - (e.deltaY || e.deltaX) * 0.0016)); m.patlaH = k < 0.03 ? 0 : k; m.sonT = performance.now(); return; } /* Shift: parçalarına ayır, topla */ J.model.boyAyarla(m, m.olcek * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0016)); J.model.tabanla(m); }, { passive: false });
  return {};
}
