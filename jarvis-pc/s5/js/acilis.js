// Açılış: karanlık → ufuk çizgisi → uyanan ekran → plakalar görüntüye döner → süpürme → odak kilidi → HUD.
import { perdeYap, ZAMAN as Z } from './acilis/perde.js';

// Çizelge: [an, olay, veri, kısa biçimde de çalsın mı]
const CIZELGE = [
  [Z.guc, 'efekt', { ad: 'acilis-guc' }, true],
  [0.95, 'konus:klip', { ad: 'acilis-1' }, false],
  [Z.hucre, 'efekt', { ad: 'acilis-plaka', guc: 1 }, true],
  [Z.hucre + 0.6, 'efekt', { ad: 'acilis-plaka', guc: 0.75 }, false],
  [Z.hucre + 1.15, 'efekt', { ad: 'acilis-plaka', guc: 0.55 }, false],
  [Z.hucre + 1.7, 'efekt', { ad: 'acilis-plaka', guc: 0.4 }, false],
  [3.7, 'konus:klip', { ad: 'acilis-2' }, false],
  [Z.supur, 'efekt', { ad: 'acilis-tarama' }, true],
  [Z.kilit, 'efekt', { ad: 'acilis-hazir' }, true],
  [Z.kilit + 0.15, 'konus:klip', { ad: 'hosgeldin' }, true],
];
const ASAMA = [[0, 'karanlik'], [Z.cizgi, 'guc'], [Z.uyan, 'uyanis'], [Z.hucre, 'plaka'], [Z.supur, 'tarama'], [Z.odak, 'odak'], [Z.cekil, 'cekilme']];

export default function kur(J) {
  const { THREE, bus, durum, tema } = J;
  let o = null; // çalan açılış
  let ellerSol = false, ellerSag = false, mik = 'bekliyor', mikSor = null;

  // --- gerçek denetimler (uydurma yok: bilinmiyorsa "bekleniyor")
  const mikOku = async () => {
    try { mikSor ||= await navigator.permissions.query({ name: 'microphone' }); mikSor.onchange = mikOku; mik = { granted: 'var', denied: 'yok' }[mikSor.state] || 'bekliyor'; } catch { mik = durum.mikrofon || 'bekliyor'; }
    if (o) o.kirli = true;
  };
  function satirlar() {
    const g = durum.girdi, el = g === 'el' ? (ellerSol && ellerSag ? 'iki el' : ellerSag ? 'sağ el' : ellerSol ? 'sol el' : 'hazır') : g === 'kol' ? 'kumanda' : g === 'fare' ? 'fare' : null;
    const mk = durum.mikrofon && mik === 'bekliyor' ? durum.mikrofon : mik;
    return [
      { ad: 'El takibi', deger: el || 'bekleniyor', iyi: !!el },
      ...(J.misafir ? [{ ad: 'Mod', deger: 'misafir', iyi: true }, { ad: 'Hesap', deger: 'gerekmez', iyi: true }, { ad: 'Modeller', deger: 'hazır', iyi: true }] : [{ ad: 'Mikrofon', deger: mk === 'var' ? 'açık' : mk === 'yok' ? 'izin yok' : 'bekleniyor', iyi: mk === 'var', kotu: mk === 'yok' },
      { ad: 'Sunucu', deger: durum.sunucu ? 'bağlı' : 'bekleniyor', iyi: !!durum.sunucu },
      durum.eslesti ? { ad: 'Bilgisayar', deger: durum.kopru ? 'bağlı' : 'bekleniyor', iyi: !!durum.kopru } : { ad: 'Hesap', deger: 'eşleşmedi', kotu: true }]),
    ];
  }

  function seritYap(ipucu) {
    const t = J.tuval({ gen: 1.34, yuk: 0.215 });
    const eski = t.mesh.material;
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { h: { value: t.doku }, ac: { value: 0 }, guc: { value: 1 } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D h; uniform float ac, guc; varying vec2 v;
        void main(){ float x = abs(v.x - 0.5) * 2.0; float k = smoothstep(0.0, 0.25, ac * 1.25 - x); gl_FragColor = texture2D(h, v); gl_FragColor.a *= k * guc; if (gl_FragColor.a < 0.004) discard;
        #include <colorspace_fragment>
        }` });
    eski.dispose(); t.mesh.material = m; t.mesh.renderOrder = 180; t.mesh.position.set(0, -0.155, -1.25); t.mesh.rotation.x = -0.12;
    let son = '';
    const ciz = () => {
      const s = satirlar(), anahtar = JSON.stringify(s); if (anahtar === son) return; son = anahtar;
      t.ciz((x, G, Y) => {
        const w = G / 4, yk = 186, dar = J.yaziTipi('dar', 62), kucuk = J.yaziTipi('yaziTipi', 36);
        s.forEach((r, i) => {
          const X = i * w + 7, W = w - 14;
          x.fillStyle = 'rgba(4,14,22,0.82)'; x.beginPath(); x.moveTo(X, 0); x.lineTo(X + W, 0); x.lineTo(X + W, yk - 26); x.lineTo(X + W - 26, yk); x.lineTo(X, yk); x.closePath(); x.fill();
          const renk = r.iyi ? tema.buz : r.kotu ? tema.uyari : tema.amber;
          x.fillStyle = renk; x.fillRect(X, 0, r.iyi ? W : W * 0.22, 5);
          x.textBaseline = 'alphabetic'; x.font = kucuk; x.fillStyle = '#b6d3de'; x.fillText(r.ad, X + 26, 66);
          x.font = dar; x.fillStyle = r.iyi ? tema.yazi : renk; x.fillText(r.deger, X + 26, 142);
        });
        if (ipucu) { x.font = J.yaziTipi('yaziTipi', 36); x.textAlign = 'center'; const gz = 'Geçmek için tıkla', gg = x.measureText(gz).width; x.fillStyle = 'rgba(4,14,22,0.82)'; x.fillRect(G / 2 - gg / 2 - 24, yk + 28, gg + 48, Y - yk - 28); x.fillStyle = '#b6d3de'; x.fillText(gz, G / 2, yk + 72); }
      });
    };
    ciz();
    return { mesh: t.mesh, ciz, ayarla(ac, guc) { m.uniforms.ac.value = ac; m.uniforms.guc.value = guc; t.mesh.visible = ac > 0.001 && guc > 0.004; }, birak() { t.mesh.removeFromParent(); t.birak(); } };
  }

  function basla() {
    temizle();
    const kisa = !!J.ayar.get('kisaAcilis', false), sayi = J.ayar.get('acilisSayisi', 0) | 0, gecilir = sayi > 0 && !kisa;
    const grup = new THREE.Group(); grup.name = 'acilis';
    const perde = perdeYap(tema), serit = kisa ? null : seritYap(gecilir);
    grup.add(perde.mesh); J.sahne.add(grup); if (serit) J.kok.kafa.add(serit.mesh);
    // Oda ilk karede görünüp kaçmasın: karanlık hemen yerinde
    grup.position.copy(J.bas.konum); grup.quaternion.copy(J.bas.yon);
    perde.ayarla(0, 0); serit?.ayarla(0, 0);
    o = { grup, perde, serit, T: kisa ? 0.3 : 0, gercek: 0, kisa, gecilir, hizli: false, sira: 0, onceki: performance.now(), asama: '', ilerleme: 0, bitti: false, kirli: false, dur: null };
    mikOku();
    bus.emit('acilis:basla', { kisa });
  }
  function temizle() { if (!o) return; o.perde.birak(); o.serit?.birak(); o.grup.removeFromParent(); o = null; }
  function gec() { if (!o || o.hizli || o.bitti || o.gercek < 0.9) return false; o.hizli = true; bus.emit('konus:sus'); return true; }

  function oynat(T) {
    const i = o.sira;
    for (; o && o.sira < CIZELGE.length && CIZELGE[o.sira][0] <= T; o.sira++) {
      const [, ad, veri, kisada] = CIZELGE[o.sira];
      if ((o.kisa || o.hizli) && !kisada) continue;
      if (o.hizli && veri.ad === 'acilis-plaka') continue;
      if (J.misafir && ad === 'konus:klip') { if (veri.ad === 'hosgeldin') { const metin = 'Hoş geldin. “Konuş”a bas ya da yaz. “Neler yapabilirsin” dersen hepsini gösteririm.'; bus.emit('altyazi', { kim: 'jarvis', metin, bitti: true }); bus.emit('konus', { metin, sira: true }); } continue; } // hazır sözler Mali'ye sesleniyor
      bus.emit(ad, { ...veri });
    }
    return i;
  }

  function tick() {
    if (!o) return;
    const s = performance.now(), dt = Math.min(0.2, (s - o.onceki) / 1000); o.onceki = s; o.gercek += dt; // ses ile eş kalsın diye gerçek saat
    if (o.dur === null) {
      // kısa biçim ve geçme aynı çizelgeyi hızlı okur; son bölüm (kilit → HUD) doğal hızına yaklaşır
      const hiz = o.T > Z.kilit ? (o.kisa || o.hizli ? 1.6 : 1) : o.hizli ? 11 : o.kisa ? 4.2 : 1;
      o.T += dt * hiz;
    } else o.T = o.dur;
    const T = o.T;
    o.grup.position.copy(J.bas.konum); o.grup.quaternion.copy(J.bas.yon);
    o.perde.ayarla(T, o.gercek, durum.kalite);
    if (o.serit) {
      if (o.kirli) { o.kirli = false; o.serit.ciz(); }
      const ac = Math.min(1, Math.max(0, (T - 1.7) / 0.9)), g = 1 - Math.min(1, Math.max(0, (T - Z.supur - 0.25) / 0.45));
      o.serit.ayarla(ac * ac * (3 - 2 * ac), g);
    }
    if (o.dur !== null) return;
    oynat(T); if (!o) return;
    let as = 'karanlik'; for (const [an, ad] of ASAMA) if (T >= an) as = ad;
    if (as !== o.asama || o.gercek - o.ilerleme > 0.1) { o.asama = as; o.ilerleme = o.gercek; bus.emit('acilis:ilerleme', { k: Math.min(1, T / Z.bitti), asama: as }); if (!o) return; }
    if (T >= Z.bitti && !o.bitti) { o.bitti = true; J.ayar.set('acilisSayisi', (J.ayar.get('acilisSayisi', 0) | 0) + 1); bus.emit('acilis:bitti', {}); bus.emit('hud:ac', { kaynak: 'acilis' }); }
    if (o && T >= Z.son) temizle();
  }

  const kirlet = () => { if (o) o.kirli = true; };
  bus.on('xr:basladi', basla); bus.on('onizleme:basladi', basla);
  bus.on('xr:bitti', temizle); bus.on('onizleme:bitti', temizle);
  bus.on('hud:kapa', v => { if (v.kaynak === 'cikis') temizle(); });
  bus.on('el:cimdik', v => { if (v.basladi && o?.gecilir) gec(); });
  bus.on('acilis:gec', gec);
  bus.on('el:durum', v => { ellerSol = !!v.sol; ellerSag = !!v.sag; kirlet(); });
  bus.on('baglanti', kirlet);
  mikOku();

  return { tick, gec, get oynuyor() { return !!o; }, get an() { return o?.T ?? null; }, dondur(T) { if (o) o.dur = T; } }; // dondur: yalnız deneme için
}
