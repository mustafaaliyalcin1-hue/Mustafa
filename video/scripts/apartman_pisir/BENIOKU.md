# Apartman cephesi pişirme

Poly Haven "Modular Urban Apartments Facade" (CC0) kitinden apartman cepheleri kurup dokuya (ortografik JPG) pişirir.
Çıktılar `rampa/models/hazir/binalar/apt-*/` (pz kapılı ön, nz arka, px yan; top.jpg ayrıca üretildi).

1. Kit: raw.githubusercontent.com/zuujis-cc0/polyhaven-models-*/main/ aynasından 1k glTF indir,
   gltf-transform ile birleştir → weld → `simplify --error 0.002` → `/tmp/ph/ks.glb`.
2. three@0.170.0 `npm pack` → `/tmp/three170/package`.
3. Sayfa ve betik `/tmp/bake/` altında beklenir: `node run.cjs <çıktı> [ad]` (`variants.json`: cols, depth, floors, plaster, trim, up, piers, stagger, seed).
4. Dokuları ≤1024 px'e küçült, `binalar.js` DEF listesine `{f, front:true, s:[.78,1.3], kutu:{w,d,h,yan:1}}` ekle.
