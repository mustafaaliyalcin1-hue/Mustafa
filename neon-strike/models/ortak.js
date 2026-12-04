// Neon Strike: Arena Zero · model kayıt defteri. Her model kendi dosyasında; oyun bunları buradan çağırır.
// Dosya yoksa ya da hata verirse oyun eski basit modele döner. three.js r128 (global THREE), derlemesiz.
window.NS = {
  // guns[sinif] = (id, M) => { g, mag, muzzle, sight, dot, eye, hip, screen, grip, fore, pistol, scope, zoom }
  //   sinif: tufek · hassas · keskin · hafif · pompali · agir · tabanca   (id: silahın kimliği, ör. 'vandal')
  //   M: oyunun silah malzemeleri { steel (desen/kaplama buraya), graph (polimer), dark (koyu metal), glow (vurgu ışığı) }
  guns: {},
  // arms(M) => { g, pose(grip, fore, pistol) }   · birinci şahıs kollar/eldivenler (kostüm renkleri M'den)
  //   M: { sleeveA, sleeveB, glove, trim }
  arms: null,
  // bot(col) => THREE.Group  · userData { torso, ring, head, tick(dt, hiz, ates), hit(acik) }
  bot: null,
  // maps[anahtar] = (ctx) => void  · haritayı süsler; çarpışma kutuları (ctx.boxes) değişmez
  //   anahtar: arena · koridor · reaktor · gokdelen · liman · buz · rastgele · endustri
  maps: {},
};
