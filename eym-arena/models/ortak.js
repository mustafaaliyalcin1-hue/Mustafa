// Eym Dr. Arena 3D · model kayıt defteri (her model kendi dosyasında, oyun bunları buradan çağırır).
// Dosya yoksa ya da hata verirse oyun eski basit modele döner.
window.EYM = {
  guns: [],      // guns[t] = (v, M) => THREE.Group   · t: 0 Tabanca, 1 Keskin Nişancı, 2 Pompalı, 3 Taramalı, 4 Hafif Makineli
  bot: null,     // (g, i) => { l, r, ms, hs }      · asker botu
  bandage: null, // () => THREE.Group                · sargı bezi (can paketi)
  maps: [],      // maps[mi] = { atmo, floor, wall, towers, decor } · 0 Çöl Kalesi, 1 Neon Depo

  // Silah malzemeleri: renk = enderlik rengi. Bütün silah dosyaları yalnızca bunları kullanır.
  // Sahnede ortam haritası yok: metalikliği düşük tutuyoruz, yoksa koyu metal simsiyah görünür.
  gunMats(color, r) {
    const S = (o) => new THREE.MeshStandardMaterial(o);
    return {
      d: S({ color: 0x3b414d, roughness: 0.45, metalness: 0.4 }),            // koyu metal (gövde, namlu)
      a: S({ color: color, roughness: 0.3, metalness: 0.7, emissive: color, emissiveIntensity: r > 1 ? 0.2 + r * 0.1 : 0.05 }), // enderlik rengi
      p: S({ color: 0x24272e, roughness: 0.72, metalness: 0.1 }),           // mat polimer (kabza, dipçik)
      s: S({ color: 0xa7aeb8, roughness: 0.3, metalness: 0.7 }),           // parlak çelik (sürgü detayı, vida)
      l: S({ color: 0x1d4f9a, emissive: 0x0a2a55, emissiveIntensity: 0.6, roughness: 0.08, metalness: 0.3 }), // dürbün camı
      v: S({ color: 0x9fd8ee, emissive: 0x3aa8d8, emissiveIntensity: 0.7, roughness: 0.2 }),                  // vizör (yalnızca v=10)
    };
  },
};
