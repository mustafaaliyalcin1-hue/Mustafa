// Model kataloğu: ad, söyleniş kökleri, kaynak (glb ya da koddan üretim) ve "ayır" yönleri.
// ac: parça adının başı → ayrılma yönü (modelin kendi metresi; +x ön, +y yukarı, +z sağ). İlk uyan kazanır.
const ARABA = [
  [/^Kapi_On_Sol/, [0.15, 0, -1.05]], [/^Kapi_On_Sag/, [0.15, 0, 1.05]], [/^Kapi_Arka_Sol/, [-0.2, 0, -1.05]], [/^Kapi_Arka_Sag/, [-0.2, 0, 1.05]],
  [/^Kaput/, [0.55, 0.75, 0]], [/^Bagaj/, [-0.75, 0.55, 0]], [/^Cam/, [0, 1.15, 0]], [/^Ic/, [0, 0.62, 0]], [/^Direksiyon/, [0.1, 0.72, 0]], [/^Far/, [0.95, 0, 0]], [/^Stop/, [-0.8, 0, 0]], [/^Alt/, [0, -0.5, 0]],
  [/^(Teker|Fren)_On_Sol/, [0.5, -0.3, -0.65]], [/^(Teker|Fren)_On_Sag/, [0.5, -0.3, 0.65]], [/^(Teker|Fren)_Arka_Sol/, [-0.5, -0.3, -0.65]], [/^(Teker|Fren)_Arka_Sag/, [-0.5, -0.3, 0.65]],
];
const MOTO = [[/^Gidon/, [0.2, 0.55, 0]], [/^Far/, [0.75, 0.3, 0]], [/^Teker_On/, [0.42, -0.12, 0]], [/^Teker_Arka/, [-0.6, -0.1, 0]], [/^Stop/, [-0.5, 0.25, 0]]];
const DZ = 'Daniel Zhabotinsky', RY = 'REM_Yankee';
// kok: konuşmada aranacak kökler (sadeleştirilmiş harflerle). tekBasina:false → yalın hâli (ambulans, polis) komut sayılmaz; gerçek yardım isteğiyle karışmasın.
// malz: gövde düğümündeki malzeme → ayrı parça (kaput altı, iç mekân)
export const KATALOG = {
  sedan: { ad: 'Sedan', i: 'Sedanı', kok: ['sedan', 'sedan araba', 'araba', 'otomobil'], glb: 'sedan', ac: ARABA, malz: { UCB_Interiors_2: 'Ic' }, boya: '#8c9196', eser: DZ },
  spor: { ad: 'Spor araba', i: 'Spor arabayı', kok: ['spor', 'spor araba', 'yaris arabasi'], glb: 'spor', ac: ARABA, malz: { UCB_Interiors_2: 'Ic' }, eser: DZ },
  suv: { ad: 'SUV', i: 'SUV’u', kok: ['suv', 'esyuvi', 'suv araba', 'jip', 'arazi araci'], glb: 'suv', ac: ARABA, malz: { interior: 'Ic', seat: 'Ic' }, boya: '#3f6f86' },
  taksi: { ad: 'Taksi', i: 'Taksiyi', kok: ['taksi'], glb: 'taksi', ac: ARABA, malz: { interior_void: 'Ic' }, tekBasina: false, eser: DZ },
  polis: { ad: 'Polis arabası', i: 'Polis arabasını', kok: ['polis', 'polis arabasi', 'polis araci'], glb: 'polis', ac: ARABA, malz: { GEN4DR_INTERIOR: 'Ic' }, tekBasina: false, eser: DZ },
  ambulans: { ad: 'Ambulans', i: 'Ambulansı', kok: ['ambulans'], glb: 'ambulans', ac: ARABA, malz: { lamp__car: 'Cam', interior: 'Ic', headlght: 'Far', rearlght: 'Stop' }, renk: { lamp__car: '#14222b' }, isik: /^(headlght|headturn|rearlght|plastik)$/, tekBasina: false, eser: RY },
  moto: { ad: 'Motosiklet', i: 'Motosikleti', kok: ['moto', 'motor', 'motosiklet', 'motorsiklet'], glb: 'moto', ac: MOTO },
  gunes: { ad: 'Güneş sistemi', i: 'Güneş sistemini', kok: ['gunes sistemi', 'gezegenler', 'gezegen'], uret: 'gunes', boy: 0.62, don: true },
  dunya: { ad: 'Dünya’nın katmanları', i: 'Dünya’yı', kok: ['dunya', 'dunya katmanlari', 'dunyanin katmanlari', 'dunyanin ici', 'yerkure'], uret: 'dunya', boy: 0.3, ayirSoz: 'Soldan sağa: kabuk ve üst manto, alt manto, dış çekirdek, iç çekirdek.' },
  disli: { ad: 'Dişli düzeneği', i: 'Dişlileri', kok: ['disli', 'disliler', 'disli duzenegi', 'disli kutusu', 'disli sistemi', 'cark', 'carklar'], uret: 'disli', boy: 0.3, don: true },
};
export const BOY = 0.5;            // araçların ilk boyu (en uzun kenar, metre)
export const ESER = `Araç modelleri: ${DZ}, ${RY} (Sketchfab, CC BY 4.0; sadeleştirildi)`;
