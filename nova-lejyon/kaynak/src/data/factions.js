// Original factions of NOVA LEJYON. All names are original to this game. (owner: registry)
// v1 factions (first 8) are unchanged; v2 adds 9 factions that generated heroes belong to
// (class → faction mapping lives in data/classmap.js). `cls` lists the classes that mostly fill a faction.
export const FACTIONS = {
  kalkan:   { id: 'kalkan',   name: 'Gök Kalkanı',        color: '#3b82f6', desc: 'Dünyayı koruyan seçkin kahraman timi.' },
  akademi:  { id: 'akademi',  name: 'Uyanış Akademisi',   color: '#f59e0b', desc: 'Doğuştan güçlerle uyanan gençlerin okulu.' },
  sokak:    { id: 'sokak',    name: 'Sokak Bekçileri',    color: '#ef4444', desc: 'Şehrin karanlık sokaklarını koruyan gece kahramanları.' },
  kacak:    { id: 'kacak',    name: 'Yıldız Kaçakları',   color: '#10b981', desc: 'Galakside dolaşan, ödül avcısı bir tayfa.' },
  kuantum:  { id: 'kuantum',  name: 'Kuantum Ailesi',     color: '#06b6d4', desc: 'Bir deney kazasıyla element güçleri kazanan aile.' },
  coklu:    { id: 'coklu',    name: 'Çoklu Evren',        color: '#a855f7', desc: 'Başka evrenlerden gelen kahraman çeşitlemeleri.' },
  kozmik:   { id: 'kozmik',   name: 'Kozmik Varlıklar',   color: '#e879f9', desc: 'Yıldızlar kadar eski, akıl almaz güçteki varlıklar.' },
  konsey:   { id: 'konsey',   name: 'Karanlık Konsey',    color: '#64748b', desc: 'Evreni ele geçirmek isteyen kötüler birliği.' },
  // ---- v2
  nebula:     { id: 'nebula',     name: 'Nebula Muhafızları',  color: '#8b5cf6', v2: true, cls: ['kozmik', 'uzayli'],
                desc: 'Doğan yıldızların kreşlerini, gezegen yutucu tehditlere karşı koruyan gezgin muhafızlar.' },
  panteon:    { id: 'panteon',    name: 'Göksel Panteon',      color: '#fbbf24', v2: true, cls: ['tanrisal', 'efsanevi'],
                desc: 'Unutulmuş tapınakların bekçileri; kadim yeminlerle bağlı yarı tanrılar ve efsane silah ustaları.' },
  demirocak:  { id: 'demirocak',  name: 'Demir Ocak',          color: '#0ea5e9', v2: true, cls: ['teknolojik'],
                desc: 'Yeraltı atölyelerinde zırh, drone ve taret döken mucitler loncası.' },
  runcember:  { id: 'runcember',  name: 'Rün Çemberi',         color: '#6366f1', v2: true, cls: ['buyucu'],
                desc: 'Gerçekliğin dokusuna yazılmış rünleri okuyan ve koruyan gizli büyücü meclisi.' },
  evrim:      { id: 'evrim',      name: 'Evrim Sürüsü',        color: '#16a34a', v2: true, cls: ['mutant'],
                desc: 'Kendi bedenini yeniden şekillendirebilen, birbirini aile bilen uyanmışlar topluluğu.' },
  yarik:      { id: 'yarik',      name: 'Yarık Gezginleri',    color: '#db2777', v2: true, cls: ['boyutlar'],
                desc: 'Boyutlar arasındaki çatlakları kapatmak için evrenden evrene atlayan kaşifler.' },
  celikyemin: { id: 'celikyemin', name: 'Çelik Yemin Tarikatı', color: '#ea580c', v2: true, cls: ['savasci'],
                desc: 'Dağ manastırlarında yetişen; kılıç, mızrak ve çıplak elle dövüşen disiplinli savaşçılar.' },
  safak:      { id: 'safak',      name: 'Şafak Şifacıları',    color: '#34d399', v2: true, cls: ['destek'],
                desc: 'Savaş alanında yaralıları iyileştiren, kalkan ören ve takımlarını hiç yalnız bırakmayan yoldaşlar.' },
  simsek:     { id: 'simsek',     name: 'Şimşek Kuryeleri',    color: '#facc15', v2: true, cls: ['hiz'],
                desc: 'Ses hızını aşan haberciler; tehlikeye herkesten önce varır, herkesten önce vururlar.' },
};
