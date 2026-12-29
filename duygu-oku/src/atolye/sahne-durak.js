// YAĞMURDA DURAK: aynı sekiz kişi, günün üç saatinde
// P yol, S çizgi, C daire, E elips, R dikdörtgen, G yer, açı, ölçek; Y yazı
var P=(d,f,x='')=>`<path d="${d}" fill="${f}"${x}/>`,S=(d,c,w=2,x='')=>P(d,'none',` stroke="${c}" stroke-width="${w}"${x}`),
E=(x,y,a,b,f,q='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${q}/>`,C=(x,y,r,f,q)=>E(x,y,r,r,f,q),
R=(x,y,w,h,f,r=0,q='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}"${q}/>`,
G=(x,y,s,a=0,b=1)=>`<g transform="translate(${x} ${y})rotate(${a})scale(${b})">${s}</g>`,op=n=>` opacity="${n}"`,
Y=(x,y,b,f,s)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${b}" font-weight="600" fill="${f}" font-family="Lexend,sans-serif" xml:space="preserve">${s}</text>`,
ton=(h,p)=>'#'+[0,1,2].map(i=>{var v=parseInt(h[4]?h.substr(2*i+1,2):h[i+1]+h[i+1],16);return('0'+Math.round(p<0?v*(1+p):v+(255-v)*p).toString(16)).slice(-2)}).join(''),
MUR='#332',KIR='#c33',TEL='#223',dam=d=>S(d,'#cee',2.4),iki=f=>f(-1)+f(1);
// Yüz e: 'x y göz ağız iç-kaş dış-kaş'; göz: açık gülen kapalı süzük yana
var AGIZ={d:'M-4 0H4',g:'M-6-1q6 6 12 0',u:'M-5 2q5-5 10 0',b:'M-5 1q2-3 5-1t5-1',i:'M-5 0q5-2 10 0',I:'M-5 0H5'};
function sac(o,on){
var c=o.sac,t=o.tip,m=o.mont,f=P('M-20 3C-25-28 25-28 20 3C17-6 8-12-2-15C-8-10-16-6-20 3Z',c),k=l=>l.map(p=>C(p[0],p[1],8,c)).join('');
if(!on)return t=='uzun'?P('M-22-4C-26-31 26-31 22-4C25 12 26 24 23 35Q0 42-23 35C-26 24-25 12-22-4Z',c):t=='kapuson'?P('M-25 26C-32-2-28-32 0-33S32-2 25 26Z',ton(m,-.1))+P('M-21 20C-25-2-22-26 0-27S25-2 21 20Z',ton(m,-.28)):t=='kivir'?k([[-20,-4],[20,-4],[-21,7],[21,7]]):'';
if(t=='orgu')return f+iki(i=>S(`M${19*i} 5q${6*i} 14 ${3*i} 32`,c,9)+C(22*i,36,4,'#ea4'));
if(t=='kivir')return k([[-16,-13],[-8,-20],[2,-22],[11,-19],[17,-11],[0,-14],[-9,-13],[9,-13]]);
if(t=='bere')return P('M-20 6C-21-4-18-8-14-10H14C18-8 21-4 20 6C17-2 14-5 0-5S-17-2-20 6Z',c)+P('M-22-6C-25-36 25-36 22-6Z','#c54')+R(-24,-11,48,10,'#d75',5)+C(0,-31,6,'#edb');
if(t=='kisa'||t=='sakal')return P('M-20 1C-26-30 26-30 20 1C18-7 13-12 7-13C-3-10-12-9-15-10Q-19-6-20 1Z',c)+(t=='sakal'?P('M-19 2C-20 22-8 27 0 27S20 22 19 2C15 12 10 6 0 6S-15 12-19 2Z',c):'');
return f;
}
// İnsan: ayakları (0,0); H kalça, l/r kol [dirsek, el], b baş [x,y,açı]; ar arkada, on elin altında, on2 en önde
function kisi(o){
var H=o.H,sy=-H-70,hy=(o.etek||8)-H,m=o.mont,ten=o.ten,b=o.b,[fx,fy,gz,ag,k1,k2]=o.e.split(' ').map(q=>isNaN(q)?q:+q),
l=o.l||[-31,sy+42,-28,sy+74],r=o.r||[31,sy+42,28,sy+74],kol=(p,i)=>S(`M${21*i} ${sy+13}L${p}`,ton(m,-.13),15),
s=(o.bac||[[-11,-H,-13,-H/2,-12,-8],[11,-H,13,-H/2,12,-8]]).map((q,i)=>{var x=q[4]+(o.ay||i*8-4),y=q[5];return S('M'+q,ton(o.pant,-.12*(1-i)),17)+E(x,y+4,13,6.5,o.ayak)+R(x-13,y+7,26,3.4,'#edd',2)}).join(''),
u=R(-7,sy-12,14,20,ton(ten,-.12),5)+P(`M-11 ${sy}Q-27 ${sy+1}-28 ${sy+20}L-29 ${hy}Q0 ${hy+6} 29 ${hy}L28 ${sy+20}Q27 ${sy+1} 11 ${sy}Q0 ${sy+9}-11 ${sy}Z`,m)+(o.ic||S(`M0 ${sy+8}V${hy}M-20 ${hy-20}l9 3M20 ${hy-20}l-9 3`,ton(m,-.22)))+(o.otur?iki(i=>C(14*i,-51,12,o.pant)):''),
f=iki(i=>{var x=fx+7.5*i,y=fy-1,q=x-3.4;return(gz=='a'?C(x,y,2.5,MUR):gz=='g'?S(`M${q} ${y+1.4}q3.4-4.4 6.8 0`,MUR):gz=='k'?S(`M${q} ${y}q3.4 3 6.8 0`,MUR):gz=='s'?S(`M${q} ${y}q3.4 2 6.8 0`,MUR)+C(x,y+2.4,1.7,MUR):E(x,y,4.2,3.2,'#fff')+C(x+(fx<0?-1.7:1.7),y+.4,2.2,MUR))+S(`M${x-4*i} ${y-8+k1}L${x+4*i} ${y-8+k2}`,o.kas||ton(o.sac,-.1))+E(fx+11*i,7+fy,4,2.8,'#d75',op(o.al||.28))})+S(`M${fx+1} ${1+fy}q2.6 4-1.4 4.6`,ton(ten,-.28),1.6)+G(fx,11+fy,ag=='A'?P('M-6-2H6Q5 6 0 6T-6-2Z','#733')+R(-5,-2,10,2,'#fff'):S(AGIZ[ag],'#733')+(ag=='I'?R(-3,-.6,6,2.6,'#fff',1):'')),
es=o.esarp,sk=o.tip=='sakal'?sac(o,1):'',kafa=es?P('M-24 4C-30-32 30-32 24 4C24 20 13 30 0 30S-24 20-24 4Z',es)+P('M-8 27h16l5 16q-13 8-26 0Z',ton(es,-.12))+[[-18,-10],[-8,-21],[6,-22],[17,-12]].map(p=>C(p[0],p[1],2.2,'#fdc')).join('')+E(0,2,16,18,ten)+P('M-13-7Q0-19 13-7Q0-12-13-7Z',o.sac):sac(o)+iki(i=>E(19*i+fx*.3,2,4,5,ton(ten,-.08)))+E(0,0,19,21,ten)+sk;
u=(o.ar2||'')+(o.once?kol(r,1):'')+u+(o.go||'')+G(b[0],sy-28+b[1],kafa+f+(es||sk?'':sac(o,1))+(o.bo||''),b[2])+kol(l,-1)+(o.once?'':kol(r,1))+(o.on||'')+C(l[2],l[3],7.4,ten)+C(r[2],r[3],7.4,ten);
return(o.ar||'')+s+(o.egik?`<g transform="rotate(${o.egik} 0 ${-H})">${u}</g>`:u)+(o.on2||'');
}
var SAP='#544',
semsiye=(x,y,b,c,a)=>G(x,y,S(`M0 ${-b-43}V6q0 9 7 8`,SAP,3.4)+G(0,-b,P('M-70 6C-62-48 62-48 70 6Q58-6 46.7 6Q35-6 23.3 6Q11-6 0 6Q-11-6-23.3 6Q-35-6-46.7 6Q-58-6-70 6Z',c)+S('M-23.3 6Q-18-24 0-35Q18-24 23.3 6M-46.7 6Q-40-22 0-35Q40-22 46.7 6',ton(c,-.22))),a),
kapali=(x,y,c,a)=>G(x,y,S('M8-18q-8-1-8 8V70',SAP,3.4)+P('M-3 0H3L8 12L2 64H-2L-8 12Z',c)+S('M7 14L-6 24',ton(c,-.24)),a),
maket=(x,y,n)=>G(x,y,P('M-46 0H46V30H37V7H20V30H13V7H-13V30H-20V7H-37V30H-46Z','#b85')+S('M-44 0Q-30-34-16 0Q0-34 16 0Q30-34 44 0M-30-17V0M0-17V0M30-17V0','#863',2.6)+(n?P('M-54-28Q0-44 44-28L58-36L53 34Q0 42-52 34Z','#dee',op(.45)+' stroke="#fff" stroke-width="3"')+S('M-34-28L-40 24M20-30L28 28','#fff'):G(41,18,R(-9,-4,18,7,'#eec')+R(-8,4,16,5,'#edb'),-12))),
paket=(x,y)=>G(x,y,R(-25,-20,50,28,'#edb',3)+P('M-4 8V-20C-22-20-16-36 0-21C16-36 22-20 4-20V8Z','#b46')),
kagit=(x,y,a,w=26,h=32,s)=>G(x,y,R(-w/2,-h/2,w,h,'#fee',1.5)+(s||S(`M${5-w/2} ${8-h/2}h${w-10}m${10-w} 7h${w-13}`,'#889')),a),
telefon=(x,y,a,s='',c='#eee')=>G(x,y,R(-9,-16,18,32,TEL,3.5)+R(-7,-13,14,25,c)+s,a),
top=(x,y,s)=>G(x,y,C(0,0,16,'#d73')+S('M-16 0H16M0-16V16M-11-11Q-3 0-11 11M11-11Q3 0 11 11','#731')+(s?S('M-10-5q3-4 5 0t5-1M3 5q3-4 5 0M-9 7q3-3 6 0','#fff'):'')),
bebek=(x,y)=>G(x,y,C(0,0,13,'#eab890')+P('M-13-3Q0-20 13-3Q0-10-13-3Z','#ec6')+S('M-7 0q2.5 2 5 0M2 0q2.5 2 5 0M-2 7q2 2 4 0',MUR,1.6)),
araba=d=>G(108,0,S('M-40-66L-58-92h-6','#556',4.5)+(d?bebek(-12,-70)+E(-32,-66,5,7,'#eab890'):'')+P('M40-62A44 44 0 0 0-4-106L0-62Z','#588')+S('M0-62L18-101M0-62L34-86','#476')+P('M-42-62H40C40-34 22-26 0-26S-42-34-42-62Z','#6a9')+P('M-38-62H22Q10-46-10-48T-38-62Z','#eda')+(d?'':E(-22,-60,8,5,'#d75'))+S('M-26-28L24-14M26-28L-24-14','#556',3.4)+iki(i=>C(26*i,-11,11,TEL)+C(26*i,-11,5,'#bbc'))),
kedi=(x,y,o,g)=>G(x,y,E(0,0,26,4,'#223',op(.22))+S(o?'M14-6Q30-4 28-22':'M20-8Q24 2 0 0','#889',7)+P(o?'M-13 0Q-16-30 0-36Q16-30 15 0Z':'M-24 0Q-26-24 0-24Q24-24 23 0Z','#889')+(o?P('M-6 0Q-7-18 0-20Q6-18 6 0Z','#ddd'):'')+G(o?0:-14,o?-42:-20,P('M-13-4L-12-18L-4-11H4L12-18L13-4Q13 11 0 11T-13-4Z','#889')+(g?iki(i=>C(5*i,-1,2.2,TEL)):S('M-8-1q3 2.5 5 0M3-1q3 2.5 5 0',TEL))+P('M-2 3h4l-2 2.5Z','#b66')+S('M-9 5h-9M9 5h9','#eee',1))),
kulaklik=b=>S(b?'M-15 31Q0 44 15 31':'M-21 0C-24-32 24-32 21 0','#333',4.5)+iki(i=>R((b?15:21)*i-5,b?24:-5,9,15,'#ea4',4)),
kilif=(x,y,a)=>G(x,y,P('M-24 0C-24-22-14-26-15-40C-16-52-6-54-6-60V-112Q0-128 6-112V-60C6-54 16-52 15-40C14-26 24-22 24 0C24 20-24 20-24 0Z','#334'),a),
gitar=(x,y,a)=>G(x,y,R(-4,-96,8,70,'#642')+R(-7,-112,14,18,'#531',3)+P('M-22 0C-22-18-12-20-13-30C-14-42 14-42 13-30C12-20 22-18 22 0C22 20-22 20-22 0Z','#c84')+C(0,-16,6.5,'#531')+R(-9,6,18,4,'#531')+S('M0-108V7','#edc',1.5),a),
teker=C(-2,-34,33,'none',` stroke="${TEL}" stroke-width="6"`)+S('M-2-61V-7M-29-34H25M-21-53L17-15M17-53L-21-15','#abb')+C(-2,-34,5,'#d53'),
GOM=P('M-10-161L0-146L10-161L13-84H-13Z','#eee'),
KISI={
zeynep:['Zeynep','7. sınıf, Defne’nin arkadaşı','e',.93,'#e3aa80','#322','#75a','#345','#b57',{tip:'orgu'}],
defne:['Defne','7. sınıf, Zeynep’in arkadaşı','ye',.95,'#f2c7a3','#a53','#388','#456','#edc',{tip:'uzun'}],
elif:['Elif','6. sınıf','e',.88,'#d99a6c','#322','#eb4','#468','#b46',{tip:'kapuson'}],
hatice:['Hatice Teyze','mahalleden','ye',1,'#ecbf9b','#ddc','#565','#655','#433',{otur:1,esarp:'#a56',kas:'#aa9'}],
selim:['Selim','Ada’nın babası','e',1.07,'#dba47a','#322','#568','#554','#542',{tip:'sakal',etek:14}],
deniz:['Deniz','gitar çalıyor','e',1.04,'#c98a5e','#221','#a53','#334','#dca',{tip:'kivir'}],
arda:['Arda','8. sınıf, basketbol oynuyor','ya',1,'#eebd95','#642','#369','#334','#d53',{tip:'kisa',H:58,etek:4,on2:teker,bac:[[-2,-56,34,-58,44,-20],[4,-52,38,-54,50,-18]],ay:6,ic:P('M-9-127L0-114L9-127L13-56H-13Z','#d53')+Y(0,-80,19,'#fff',8),ar:S('M-37-118h10V-52H26L42-14H56','#456',5)+R(-26,-58,54,8,TEL,3)+C(38,-9,8,TEL)}],
kerem:['Kerem','7. sınıf, mahallede yeni','e',.95,'#d6a07a','#222','#455','#345','#dcc',{tip:'bere'}]},
// Kişi: [kim, x, y, çevre merceği, çizim, beden, çevre, [duygu, neden…], devamı]
AN={
sabah:{ad:'Sabah',ne:'sabah',saat:'07.40',tab:'12  OKUL  +9 dk',gok:['#789','#ccc'],bina:['#899','#a99','#999'],cam:'#688',isik:.22,yer:'#999',yol:'#556',yag:.62,soz:'Sağanak var, otobüs gecikti. Kırmızı şemsiyeyi gözden kaçırma, bugün epey dolaşacak.',kisi:[
['zeynep',128,486,[58,-238,84],{b:[4,0,7],e:'4 0 g A 0 0',r:[34,-128,30,-146],once:1,ar2:semsiye(38,-146,104,'#57b',14),on:E(-24,-140,8,17,'#537',op(.7))+dam('M-34-112v7M-38-96v6')},'Gülüyor, başını Defne’ye doğru eğmiş. Bir omzu sırılsıklam.','Şemsiyeyi öyle eğmiş ki neredeyse tamamı Defne’nin üstünde.',['Şefkat','Kendi omzu ıslanırken şemsiyeyi arkadaşına eğmesi bunu düşündürüyor.','Sevinç','Gülüşü ve arkadaşına sokulması buna uyuyor.'],'“Bugün koro listesi asılıyor. İkimiz de seçilirsek yan yana dururuz,” diyor.'],
['defne',206,488,[20,-104,34],{e:'3 0 s g -2 1',r:[33,-122,19,-98],on:kagit(23,-112,14,15,20)+R(8,-104,24,22,'#388')+S('M8-104H32','#266')},'Gülümsüyor ama gözleri yere kayıyor. Bir eli cebinde, bir şeyi sıkı sıkı tutuyor.','Cebinden katlanmış bir kâğıdın köşesi görünüyor.',['Kararsızlık','Kâğıdı çıkarmıyor ama elini de ondan ayırmıyor. “Söylesem mi?” diye düşünüyor olabilir.','Suçluluk','Zeynep’e bakamaması, ondan bir şey sakladığı için rahatsız olduğunu düşündürebilir.','Kaygı','Kâğıtta ne yazdığını bilmiyoruz. Olacak bir şeyden çekiniyor da olabilir.'],'Öğretmeni dün akşam söylemiş: Korodaki solo Defne’nin. Zeynep’e nasıl anlatacağını bulamıyor.'],
['elif',428,474,[6,-112,62],{b:[0,5,-4],e:'-1 -2 y I -3 1',l:[-38,-122,-34,-86],r:[38,-122,34,-86],on:maket(0,-112,1)},'Dudağını ısırmış, öne eğilmiş. Kollarıyla kucağındakini sarmış.','Naylona sarılı, karton bir köprü maketi taşıyor. Naylonun bir köşesi açık kalmış.',['Kaygı','Açık kalan köşe ve siper olan kollar, maket ıslanacak diye endişelendiğini düşündürüyor.','Heyecan','Uğraştığı işi bugün gösterecekse içi kıpır kıpır olabilir. Kaygı ile heyecan yan yana gelebilir.','Gurur','Bir şeyi bu kadar özenle korumak, ona verilen emeği de anlatır.'],'Hatice Teyze kırmızı şemsiyesini uzatıyor: “Al kızım, köprün ıslanmasın. Ben akşam yine buradayım.”'],
['hatice',548,470,[4,-64,42],{e:'5 0 y g -2 0',l:[-40,-98,-52,-112],r:[34,-92,18,-74],on:paket(2,-58)+kapali(-54,-106,KIR,16)},'Bankın ucunda, sırtı dik oturuyor. İki de bir otobüsün geleceği yöne bakıyor.','Kucağında kurdeleli bir paket var. Kurdele düzgün, ama eli yine onu düzeltiyor.',['Heyecan','Arkasına yaslanmaması ve yola bakıp durması, bir an önce varmak istediğini düşündürüyor.','Özlem','Özenle hazırlanmış paket, uzun zamandır görmediği birine gidiyor olabilir.'],'“Torunum yedi durak ötede. Üç aydır görmedim,” diyor yanındakine.'],
['selim',690,474,[74,-40,52],{b:[2,3,4],e:'3 0 s d -1 2',ic:GOM+[-4,4,-3,5].map((x,i)=>C(x,13*i-136,2,'#567')).join(''),r:[38,-112,44,-92],on2:araba(1)+S('M50-4h10l3-8','#d75',8)},'Göz kapakları ağır, gömleğinin düğmeleri kaymış. Bir eliyle bebek arabasını sallıyor.','Bebeğin bir ayağı çıplak. Çorabı, arabanın tekerleğinin yanında.',['Tedirginlik','Kayan düğmeler ve düşen çorap aceleyle çıkılmış bir sabahı anlatıyor. “Bir şey unuttum mu?” diye huzursuz olabilir.','Şefkat','Bu kadar yorgun görünürken bile elini arabadan çekmiyor.','Kaygı','Yorgun bir yüz, kaygılı bir yüze benzeyebilir. Sormadan ayırmak zor.'],'Ada bugün ilk kez babaannesinde kalacak. Selim öğleden sonra işe başlıyor.'],
['deniz',912,474,[26,-96,32],{ar:kilif(14,-104,10),e:'-3 0 k b -2 0',l:[-34,-118,-10,-138],r:[32,-116,20,-92],on:S('M-18-160L16-88','#223',6)+kagit(27,-92,8,20,24)},'Dudakları sessizce kıpırdıyor. Parmakları kılıfın askısında, tele basar gibi.','Elinde bir kâğıt var: “Müzik okulu seçmeleri, 10.30”.',['Heyecan','Parmakları durmadığına göre aklı şimdiden sahnede olabilir.','Kaygı','Aynı yeri tekrar tekrar çalışması, unutmaktan çekindiğini düşündürebilir.','Umut','Bu yağmurda gitarıyla yola çıkmış. Olabileceğine inanan biri de böyle görünebilir.'],'“Sözleri ezbere biliyorum,” diye mırıldanıyor. Sonra baştan alıyor.'],
['arda',1088,486,[33,-152,34],{e:'-4 -2 y g 0 0',r:[40,-100,34,-138],l:[-32,-88,-8,-66],on:top(33,-160)+S('M12-172q8-14 22-12M56-150q4 10-4 18','#eed')},'Dimdik oturuyor, gülümsüyor. Topu parmağının ucunda döndürüyor, gözü tabelada.','Montunun altından forması görünüyor. Tabelaya göre otobüs dokuz dakika gecikmeli.',['Heyecan','Forma, top ve durmayan eller bir maç gününü anlatıyor olabilir.','Kaygı','Gözünü tabeladan ayırmaması, geç kalmaktan endişelendiğini düşündürebilir.'],'“Maç üçte. Önce okul, sonra doğru salona,” diyor.'],
['kerem',1290,482,[-12,-122,26],{b:[-2,7,-5],e:'-3 3 s u -2 1',l:[-34,-114,-15,-110],bo:kulaklik(),on:telefon(-12,-124,6,R(-7,-4,14,16,'#38a')+P('M-7 12V0L0 6L7-2V12Z','#d96'),'#9ce')},'Herkesten uzakta, ağacın altında. Omuzları düşük, gözü telefonunda.','Kulaklığı takılı ama ekranda müzik yok. Denize inen bir sokağın fotoğrafı açık.',['Özlem','Uzaktaki bir yerin fotoğrafına uzun uzun bakması bunu düşündürüyor.','Yalnızlık','Durakta yer varken ağacın altını seçmiş. Kendini buraya ait hissetmiyor olabilir.'],'Kerem geçen hafta Ordu’dan taşındı. Durakta kimsenin adını bilmiyor.']],
kedi:[632,474,0,0,'Bankın altında, kuyruğu patilerine sarılı. Üşüyor da olabilir, dinleniyor da. Bir kedinin ne hissettiğini bilmek, insanınkinden de zor.']},
ogle:{ad:'Öğle',ne:'öğlen',saat:'13.10',tab:'12  RAMPA ARIZALI',gok:['#8ab','#eed'],bina:['#abb','#cba','#aba'],cam:'#8aa',isik:.06,yer:'#abb',yol:'#677',yag:.3,soz:'Okullar bugün yarım gün. Yağmur çiselemeye döndü. Sabahtan beri çok şey değişmiş.',kisi:[
['zeynep',96,486,[30,-76,48],{b:[-3,0,-3],e:'-8 0 a u 3 -1',l:[-36,-122,8,-118],r:[36,-120,-6,-126],on2:kapali(30,-104,'#57b',-6)},'Defne’ye sırtını dönmüş. Çenesi sıkı, kolları kavuşturulmuş.','Şemsiyesi kolunda asılı duruyor. Çiseliyor, ama açmamış.',['Öfke','Sıkılmış çene ve kavuşan kollar bunu düşündürüyor. Üşüyor da olabilirdi; dönük sırtı ilk okumayı güçlendiriyor.','Hayal kırıklığı','Sabah “yan yana dururuz” demişti. Beklediği şey olmamış gibi.','Kıskançlık','Belki arkadaşına çıkan şeyi kendisi için de istiyordu. Bu, arkadaşını sevmediğini göstermez.'],'“Soloyu panodan öğrendim. Keşke sen söyleseydin,” diyor, yola bakarak.'],
['defne',238,488,[-4,-122,27],{b:[-3,8,-7],e:'-4 3 y u -3 1',l:[-34,-120,-12,-114],r:[33,-112,4,-110],on:telefon(-4,-126,0,R(-5,-9,10,6,'#7ca',2)),bo:dam('M-24 20l-1 9M24 24l1 9')},'Saçları ıslanmış, başı önde. Zeynep’in sırtına bakıp gözünü kaçırıyor.','Telefonunda yarım bir mesaj var: “Zeynep, ben”. Yazıyor, siliyor.',['Pişmanlık','Silip yeniden yazması, sabah söylemediği sözü şimdi aradığını düşündürüyor.','Suçluluk','Arkadaşını kırdığını düşünüp sorumluluk hissediyor olabilir.','Utanç','Başını kaldırmaması, dışarıdan nasıl göründüğünü düşündüğünü de anlatabilir.'],'Elif kırmızı şemsiyeyi ona uzatıyor: “Benim köprü kurudu. Sen ıslanıyorsun.”'],
['elif',412,476,[54,-110,46],{e:'-3 -2 g g 0 0',r:[36,-124,30,-92],l:[-40,-126,-62,-132],on:maket(34,-122)+kapali(-64,-128,KIR,14)},'Omuzları gevşek, başı yukarıda. Maketi bu kez herkes görsün ister gibi tutuyor.','Naylon yok. Köprünün bir ayağı bantla tutturulmuş.',['Gurur','Sabah sakladığını şimdi göstererek taşıyor. Emeğinden memnun olabilir.','Rahatlama','Gevşek omuzlar, zor kısmın geride kaldığını düşündürüyor.','Hayal kırıklığı','Kopan ayağa üzülmüş de olabilir. Gülümsemek, her şeyin yolunda gittiğini kanıtlamaz.'],'“Ayağı sunumda koptu. Elimle tuttum, öyle anlattım. Sonra herkes köprünün altından kalem geçirdi.”'],
['hatice',562,470,[10,-66,42],{b:[-2,5,-5],e:'-2 2 s i -3 1',r:[36,-88,26,-60],l:[-34,-88,-20,-62],on:paket(-2,-56)+telefon(28,-70,14,'','#444')},'Sırtını banka yaslamış. Omuzları inmiş, dudakları ince bir çizgi.','Paket hâlâ kucağında. Telefonunu kapatmış, avucunda tutuyor.',['Hayal kırıklığı','Paketin geri dönmüş olması, beklediği buluşmanın gerçekleşmediğini düşündürüyor.','Umut','Paketi bırakmamış. İçinde hâlâ bir beklenti olabilir.'],'“Oğlumun işi uzamış, ‘Akşama gel anne,’ dedi. Ben de çarşıda oyalanırım artık.”'],
['deniz',704,474,[54,-12,34],{H:44,ar:kilif(56,-16,-90),b:[0,14,0],e:'0 5 k u -3 1',bac:[[-11,-44,-24,-66,-20,-8],[11,-44,24,-66,20,-8]],l:[-32,-70,-19,-126],r:[32,-70,19,-126],on2:G(62,-6,P('M-10 4L-12-5L-4-12L4-9L11-11L12 1L5 7L-3 5Z','#fee')+S('M-6 1L-1-6L4 1L9-4','#aa9'))},'Gitar kılıfının üstüne çökmüş, başı ellerinin arasında.','Yanında buruşturulmuş bir kâğıt var. Sonuna kadar okumuş mu, belli değil.',['Hayal kırıklığı','Buruşuk kâğıt, umduğu gibi gitmeyen bir sabahı düşündürüyor.','Pişmanlık','Başını tutması, “keşke şöyle yapsaydım” diye düşündüğünü de anlatabilir.'],'“İkinci kıtada durdum. Sözler uçup gitti,” diyor kendi kendine.'],
['selim',838,474,[94,-60,46],{e:'3 0 s b -2 1',ic:GOM,r:[38,-112,44,-92],l:[-34,-116,-11,-120],on:telefon(-6,-132,8,R(-5,-9,10,5,'#9b7',2)),on2:araba()},'Eli arabayı sallamaya devam ediyor. Bir an durup eline bakıyor.','Araba boş. İçinde yalnızca bir battaniye ve tek bir çorap var.',['Özlem','Eli alıştığı hareketi arıyor. Ada’yı birkaç saatte özlemiş olabilir.','Rahatlama','Biraz dinlenmek iyi gelmiş de olabilir. Hem özlemek hem rahatlamak mümkün.'],'Babaanneden mesaj geliyor: “Mamasını yedi, uyuyor.” Selim mesajı iki kez okuyor.'],
['arda',1096,486,0,{e:'-4 0 a A 3 -2',al:.5,l:[-34,-90,-14,-86],r:[34,-90,16,-85],on:top(1,-86)},'Kaşları çatık, topu iki eliyle sıkıyor. Konuşurken sesi yükseliyor.','Az önce bir otobüs geçti. Rampası bozuk olduğu için Arda binemedi.',['Öfke','Herkesin bindiği otobüse binememiş. Haksızlık karşısında kızmak anlaşılır.','Kaygı','Maç üçte. Geç kalmaktan endişeleniyor da olabilir.','Hayal kırıklığı','Sabahki gülüşü yok. Günün böyle gitmesi canını sıkmış olabilir.'],'“Rampa bozuksa onarılsın. Hep ben mi bekleyeceğim?” Selim durak hattını arıyor, rampası çalışan bir otobüs yola çıkıyor.'],
['kerem',1238,484,[28,-88,30],{b:[-3,0,-4],e:'-6 0 y d -2 -1',l:[-32,-118,-21,-146],on:S('M-19-158L-21-98','#643',6)+S('M27-108v16','#eed')+G(27,-84,top(0,0),0,.6),bo:kulaklik(1)},'Ağaçtan ayrılmış, durağa birkaç adım yaklaşmış. Başını Arda’ya çevirmiş.','Kulaklığı boynuna inmiş. Belinde küçük bir basketbol topu anahtarlığı sallanıyor.',['Merak','Kulaklığı çıkarması ve başını çevirmesi, olanlarla ilgilendiğini düşündürüyor.','Kararsızlık','Yaklaşmış ama yanlarına varmamış. “Konuşsam mı?” diye tartıyor olabilir.','Umut','Ortak bir ilgi görmüş. Belki biriyle tanışabileceğini düşünüyordur.'],'“Hangi mevkide oynuyorsun?” diye soruyor sonunda. Arda topu ona atıyor.']],
kedi:[1010,476,1,1,'Boş bebek arabasına göz dikmiş, kulakları dik. Belki kuru bir yer bulduğunu düşünüyordur.']},
aksam:{ad:'Akşam',ne:'akşam',saat:'18.30',tab:'12  GELİYOR  2 dk',gok:['#224','#557'],bina:['#346','#446','#446'],cam:'#235',isik:.5,yer:'#567',yol:'#335',yag:.55,gece:1,soz:'Hava karardı, yağmur geri geldi. Herkes evine dönüyor; kimisi eli boş, kimisi eli dolu.',kisi:[
['elif',150,462,[0,-8,62],{b:[0,0,5],e:'0 -2 g A 0 0',l:[-42,-150,-58,-176],r:[42,-150,58,-176],bac:[[-11,-92,-22,-56,-14,-26],[11,-92,24,-58,18,-24]],on2:dam('M-40 8q-14-10-16-26M40 8q14-10 16-26M-22 6q-4-8-12-14M22 6q4-8 12-14M-60-26v-2M62-30v-2M-40-14v-2M44-18v-2')},'Elleri boş, kolları havada. Bir su birikintisinin ortasında zıplıyor.','Maket yanında değil. Koruyacak bir şeyi yok, ayakları suyun içinde.',['Sevinç','Islanmayı umursamadan zıplaması buna uyuyor.','Rahatlama','Sabah sımsıkı duran kollar şimdi serbest.','Gurur','Maketin nerede olduğunu bilsek daha iyi anlardık. İyi bir yere bırakmış da olabilir.'],'“Köprüyü okulun girişine koydular. Bantlı ayağıyla,” diyor.'],
['deniz',418,474,[92,-20,34],{b:[3,2,7],e:'3 0 k g -1 0',on:gitar(6,-96,-62),l:[-40,-118,-58,-134],r:[36,-112,14,-98],ar:kilif(66,-10,86)+kagit(92,-22,-6)},'Gözleri kapalı, gitar çalıyor. Omuzları gevşek.','Buruşturduğu kâğıdı açıp düzeltmiş, kılıfının üstüne koymuş.',['Rahatlama','Burada onu değerlendiren kimse yok. Öğlenki gerginlikten iz yok.','Umut','Attığı kâğıdı geri almış. Orada yeni bir şey okumuş olabilir.'],'Kâğıdın altında küçük bir satır varmış: “İkinci tur haftaya.” Öğlen yalnızca ilk satırı okumuş.'],
['hatice',574,470,[0,-82,32],{e:'0 1 g A -2 0',al:.55,l:[-36,-92,-22,-76],r:[36,-92,22,-76],on:kagit(0,-82,-3,44,36,C(-6,-4,5,'#da7')+P('M-12 14L-6 1L0 14Z','#a56')+R(6,5,9,9,'#58b')+P('M4 5l6.5-6 6.5 6Z',KIR)+C(13,-11,3.5,'#eb3'))},'Yanakları kızarmış, gözlerinin kenarı kırışmış. Elindeki kâğıda bakıp gülüyor.','Paket yok. Elinde boya kalemiyle yapılmış bir resim var: kocaman bir kadın, küçücük bir ev.',['Sevinç','Gülüşü ve elindeki resim, beklediği buluşmanın gerçekleştiğini düşündürüyor.','Minnettarlık','Resmi iki eliyle, incitmeden tutuyor.','Özlem','Daha yeni ayrılmış olabilir. Mutluyken özlemek de olur.'],'“Beni evden büyük çizmiş,” diyor. Şemsiyeyi geri vermek isteyene de: “Sende kalsın oğlum, yarın yine yağacak.”'],
['zeynep',690,470,[56,-72,44],{otur:1,b:[2,0,5],e:'6 0 y g -1 0',r:[38,-96,50,-112],l:[-32,-88,-16,-68],on2:G(56,-62,R(-20,-36,40,36,'#c83',7)+R(-14,-20,28,15,'#a73',4)+S('M-8-36q8-12 16 0','#862',4))},'Defne’ye dönmüş, usulca bir ezgi mırıldanıyor. Kolları artık kavuşuk değil.','Aralarında bir çanta duruyor. Sabahki kadar yakın oturmuyorlar.',['Rahatlama','İçindekini söylemiş, karşılık da görmüş olabilir. Açılan kollar bunu düşündürüyor.','Şefkat','Solonun zor yerini Defne’ye gösteriyor. Kırgınken de destek olunabilir.','Kararsızlık','Aradaki çanta, her şeyin bir anda düzelmediğini anlatıyor olabilir.'],'“Hâlâ biraz kırgınım,” diyor. “Ama o yüksek notadan önce nefesi burada al.”'],
['defne',806,470,[-42,-122,34],{otur:1,b:[-2,2,-4],e:'-6 0 y i -3 0',l:[-36,-98,-45,-119],r:[34,-92,22,-72],on:kagit(8,-58,6,30,20)+S('M-56-124A13 13 0 0 1-38-140M26-80A11 11 0 0 1 36-64','#b73',9)+S('M-55-128l1-2M-50-135l2-1M-43-139h2','#eec')},'Simidi ikiye bölmüş, büyük parçayı uzatıyor. Zeynep’in yüzüne bakıyor.','Kâğıt artık cebinde değil, dizinin üstünde açık duruyor.',['Umut','Uzattığı simit bir soru gibi: “Hâlâ arkadaş mıyız?”','Minnettarlık','Zeynep ona yardım ediyor. Teşekkürünü böyle söylüyor olabilir.','Tedirginlik','Karşılık gelene kadar eli havada. Hâlâ çekiniyor olabilir.'],'“Sana sabah söylemeliydim. Özür dilerim.” Zeynep simidi alıyor.'],
['selim',920,474,[0,-108,40],{b:[0,5,-5],e:'-2 3 s g -1 0',go:E(0,-116,19,32,'#eda')+bebek(-1,-134)+iki(i=>P(`M${28*i}-150Q${16*i}-128 ${14*i}-84H${29*i}Z`,'#568')),l:[-34,-114,-8,-104],r:[34,-116,8,-112],on:iki(i=>E(9*i,-84,5,8,'#d75')),bo:dam('M-20 14v7M21 10v7')},'Montunun önünü Ada’nın üstüne kapatmış. Kendi saçından su damlıyor.','Bebek göğsünde uyuyor. Bu kez iki ayağında da çorap var.',['Şefkat','Kendisi ıslanırken bebeği örtmesi bunu düşündürüyor.','Rahatlama','Sabahki telaş yok. Ada yanında, omuzları inmiş.'],'“İlk günümüz geçti kızım,” diye fısıldıyor. Hangisi için daha zordu, belli değil.'],
['arda',1092,486,[33,-200,26],{e:'-2 0 g A 0 0',al:.6,r:[42,-134,30,-184],l:[-32,-88,-10,-66],on:top(33,-200,1)},'Yanakları kıpkırmızı, saçı dağınık. Topu havaya kaldırmış, kahkaha atıyor.','Topun üstünde keçeli kalemle atılmış imzalar var.',['Sevinç','Kahkahası buna uyuyor. Maçın sonucunu ise gülüşünden çıkaramayız.','Gurur','İmzalı topu göstermesi, takımının parçası olmaktan memnun olduğunu düşündürüyor.'],'“İki sayıyla kaybettik! Ama son dakikayı görecektiniz.” Takımdakiler, bozuk rampa için yazdığı dilekçeyi de imzalamış.'],
['kerem',1236,484,[84,-52,62],{H:40,egik:8,b:[6,4,8],e:'6 2 g g 0 0',bac:[[-10,-40,-26,-44,-22,-8],[8,-40,34,-50,24,-8]],r:[40,-80,56,-78],l:[-30,-72,-8,-56],on:semsiye(58,-74,58,KIR,4)+dam('M-36-96v7M-38-76v6')},'Çömelmiş, gülümsüyor. Sırtı ıslanıyor ama yerinden kalkmıyor.','Kırmızı şemsiyeyi durağın kedisine tutuyor.',['Şefkat','Islanmayı göze alıp kediyi koruması bunu düşündürüyor.','Sevinç','Bugün yüzünde ilk kez böyle bir gülümseme görüyoruz.','Özlem','Belki eski mahallesinde de tanıdığı bir kedi vardı. Bilmiyoruz, ama sorulabilir.'],'Telefonunda yeni bir fotoğraf var: kedi. Ordu’daki arkadaşına yazıyor: “Burada da biri var.”']],
kedi:[1322,488,1,0,'Şemsiyenin altında gözlerini kısmış. Kerem buna gülümseme diyor. Belki öyledir, belki ışık gözüne geliyordur.']}},
ANLAR=Object.keys(AN);
for(var kk in KISI){var kd=KISI[kk];KISI[kk]=kd[9];'ad kim ek o ten sac mont pant ayak'.split(' ').forEach((q,i)=>{KISI[kk][q]=kd[i]})}
function bina(x,w,y,c,A,n){
var s=R(x,y,w,420-y,c)+R(x-5,y-8,w+10,10,ton(c,-.16)),k=Math.floor((w-20)/46),i,j;
for(j=0;y+26+j*62<268;j++)for(i=0;i<k;i++){var a=x+(w-k*46)/2+i*46+9,b=y+22+j*62;s+=R(a,b,28,38,(i*7+j*5+n*3)%10<A.isik*10?'#ec8':A.cam,2)+S(`M${a+14} ${b}v38M${a} ${b+16}h28`,ton(c,-.1))+((i+j+n)%3?'':R(a-5,b+27,38,13,ton(c,-.22),2)+S(`M${a+2} ${b+27}v13m8-13v13m8-13v13m8-13v13`,ton(c,.1)))}
return s;
}
function dukkan(x,w,c,A,raf){
var n=Math.round(w/26),g=w/n,s=R(x,296,w,112,ton(A.bina[1],-.3))+R(x+12,318,w-92,78,A.gece?'#ec7':'#cdc',3)+R(x+w-66,316,46,92,A.gece?'#db6':'#bcb',3)+raf;
for(var i=0;i<n;i++)s+=P(`M${x+i*g} 288h${g}v22a${g/2} 9 0 0 1-${g} 0Z`,i%2?'#edc':c);return s;
}
function arka(A,id){
var g=A.gece,c=g?'#344':'#787',y=A.yer,k=A.gok,d='#445';
return `<defs><linearGradient id="yd-g${id}" x2="0" y2="1"><stop stop-color="${k[0]}"/><stop offset="1" stop-color="${k[1]}"/></linearGradient></defs>`+R(0,0,1400,430,`url(#yd-g${id})`)+
[[120,40],[470,26],[860,46],[1230,30]].map(p=>G(p[0],p[1],P('M-110 22C-120-4-80-14-62-6C-52-32 0-34 12-12C40-28 84-14 78 6C110 6 112 26 92 26H-96Z',g?'#346':'#eee',op(.55)),0,1.2)).join('')+
[[-20,340,96,1],[346,246,60,0],[600,200,118,2],[808,236,74,1],[1056,380,104,0]].map((p,i)=>bina(p[0],p[1],p[2],A.bina[p[3]],A,i+1)).join('')+
dukkan(20,290,'#c74',A,[52,86,120,154,188].map((x,i)=>E(x,372,14,8,i%2?'#a63':'#c84')+E(x+2,346,12,7,i%2?'#c84':'#a63')).join(''))+
dukkan(1066,300,'#579',A,[1086,1104,1118,1136,1158,1172,1192,1214,1236,1252].map((x,i)=>R(x,346-i%3*5,11,46+i%3*5,['#b46','#476','#da4','#569'][i%4])).join(''))+
R(0,404,1400,104,y)+S('M0 430H1400M0 462H1400'+[...Array(10)].map((_,i)=>`M${60+140*i} 404l${9*i-40} 104`).join(''),ton(y,-.1),1.6)+R(0,506,1400,9,ton(y,.22))+R(0,515,1400,5,ton(y,-.3))+R(0,520,1400,40,A.yol)+S('M20 544H1400',ton(A.yol,.35),4,' stroke-dasharray="90 90"')+
SU.map(p=>E(p[0],p[1],p[2],p[2]/9,ton(k[1],.15),op(.6))+S(`M${p[0]-p[2]/2} ${p[1]-1}h${p[2]*.6}`,'#fff',1.5,op(.45))).join('')+
(g?P('M1156 160L1050 500H1290L1180 160Z','#fd9',op(.13))+E(1168,492,120,14,'#fd9',op(.18)):'')+
G(1346,440,S('M0 0C2-60-4-110 0-190M0-130L-34-176M0-110L36-160','#544',13)+[[-44,-196,42],[40,-188,44],[-8,-236,52],[-70,-170,28],[70,-160,28],[4,-180,46],[-20,-250,26,1]].map(p=>C(p[0],p[1],p[2],p[3]?ton(c,.12):c)).join(''))+
S('M1168 446V150q0-16-16-16h-10',d,7)+P('M1126 134h30l-4 14h-22Z',d)+E(1141,149,10,4,g?'#fea':'#ddd');
}
var SU=[[150,474,96],[330,498,52],[1010,500,74],[1180,496,60],[560,534,100],[900,548,80]],TAH='#a74';
function durak(A){
var m='#456',f='#eed',v='#368';
return(A.gece?P('M380 206H962L980 480H360Z','#fd9',op(.2)):'')+R(378,212,584,206,A.gece?'#8ab':'#eee',0,op(A.gece?.2:.4))+S('M640 262L606 330M740 230L690 330','#fff',5,op(.28))+S('M572 212V418M768 212V418M378 418H962',m,3.5)+S('M378 200V474M962 200V474',m,9)+
P('M352 184Q670 162 988 184V206H352Z','#c64')+S('M354 187Q670 165 986 187','#e86',5)+R(352,200,636,6,'#842')+dam('M372 208v7M640 208v5M842 208v6M968 208v8')+
R(440,214,176,32,'#222',4)+Y(528,236,16,'#fc5',A.tab)+S('M470 206v8M586 206v8',m,4)+
R(492,408,366,11,TAH,4)+R(492,372,366,9,TAH,4)+S('M520 419V472M680 419V472M830 419V472','#456',7)+
S('M1014 484V214','#566',6)+C(1014,200,23,v,` stroke="${f}" stroke-width="3"`)+R(1002,189,24,18,f,3)+R(1005,192,8,7,v)+R(1015,192,8,7,v)+C(1007,209,3,f)+C(1021,209,3,f)+R(996,236,36,46,f,3)+S('M1002 248h24m-24 11h18m-18 11h24','#578',2.5);
}
function ayar(z){var o=Object.assign({},KISI[z[0]],z[4]);o.H=o.H||(o.otur?62:92);o.b=o.b||[0,0,0];return o}
function koy(z){var o=ayar(z);return G(z[1],z[2],E(4,4,44,7,'#223',op(.25))+kisi(o),0,o.o)}
function yag(id,o,on){return `<pattern id="yd-p${id}" width="120" height="160" patternUnits="userSpaceOnUse">${S('M14 6l-5 24M52 40l-5 24M96 14l-5 24M30 84l-5 24M76 96l-5 24M112 120l-5 24','#eff')}</pattern><g${on?' clip-path="url(#yd-k)"':''}>${R(-60,-200,1560,800,`url(#yd-p${id})`,0,` class="yd-yag${on?' on':''}"`+op(o))}</g>`}
var UC=' stroke-linecap="round" stroke-linejoin="round"',KAPAK=`<svg viewBox="636 108 764 430"${UC}>${arka(AN.aksam,'k')+durak(AN.aksam)+AN.aksam.kisi.slice(3,7).map(koy).join('')+kedi(1322,488,1)+koy(AN.aksam.kisi[7])+yag('k',.45)}</svg>`;

DO.atolye.ekle({
id:'sahne-durak',ad:'Yağmurda Durak',oda:'fark',ikon:'bus',sure:'4 dk',sira:5,kapak:KAPAK,
ozet:'Aynı durak, sekiz kişi, üç ayrı saat. Küçük ipuçlarından okumaya çalış.',
kur:function(kok,a){
var el=a.el,v=a.yukle(null),secili,iz,yavas=a.sakin?'auto':'smooth';if(!v||!v.g||!AN[v.an])v={an:'sabah',g:{},s:{}};
var no=(n,k)=>n+'-'+k,bakilan=n=>AN[n].kisi.filter(z=>v.g[no(n,z[0])]).length,hazir=()=>ANLAR.every(n=>bakilan(n)>1),dugme=(c,f,i)=>el('button',{type:'button',class:c,onclick:f},i),bul=s=>kayan.querySelector(s);
var anlar=el('div',{class:'yd-anlar',role:'group','aria-label':'Günün saati'},ANLAR.map((n,i)=>{var b=dugme('',()=>git(n),[[a.ikon('sunrise'),a.ikon('sun'),a.ikon('moon')][i],el('span',{},[el('strong',{},AN[n].ad),el('small',{},AN[n].saat)])]);b.dataset.an=n;return b})),
soz=el('p',{class:'yd-soz'}),kayan=el('div',{class:'yd-kayan'}),panel=el('section',{class:'yd-panel'}),durum=el('p',{class:'soluk'}),canli=el('p',{class:'gizli-metin',role:'status'}),kapa=dugme('dugme ikincil',bitis,[a.ikon('moon'),'Günü kapat']);
kok.append(el('p',{class:'giris'},'Birine dokun, bedenine ve çevresine yakından bak. Kesin cevap yok; ipuçları neyi düşündürüyor?'),anlar,el('div',{class:'yd-cerceve'},kayan),el('p',{class:'yd-kaydir kucuk soluk'},'Sahneyi yana kaydırabilirsin.'),soz,panel,el('div',{class:'yd-alt'},[durum,kapa]),canli);
function ciz(){
var A=AN[v.an],d=A.kedi,dg=(k,s)=>`<g class="yd-kisi" data-k="${k}" role="button" tabindex="0">${s}</g>`;
kayan.innerHTML=`<svg viewBox="0 0 1400 560" role="group" aria-label="Yağmurlu otobüs durağı, ${A.ne}"><clipPath id="yd-k"><path d="M0 0H1400V560H0V484H990V178H350V484H0Z"/></clipPath><g id="yd-dunya"${UC}>${arka(A,'s')+yag('a',A.yag/2)+durak(A)+dg('kedi',R(d[0]-34,d[1]-62,70,70,'transparent')+kedi(...d))+A.kisi.map(z=>dg(z[0],koy(z))).join('')}</g><g pointer-events="none">${(A.gece?R(0,0,1400,560,'#124',0,op(.16)):'')+yag('b',A.yag,1)+(a.sakin?'':SU.map((p,i)=>E(p[0],p[1],26,5,'none',` class="yd-halka" style="animation-delay:${i*.37}s"`)).join(''))}<ellipse class="yd-sec" rx="60" ry="12"/><g class="yd-im"${UC}></g></g></svg>`;
var L=[...kayan.querySelectorAll('.yd-kisi')];
L.forEach((g,i)=>{var k=g.dataset.k;g.onclick=()=>ac(k);g.onfocus=()=>ortala(k);g.onkeydown=e=>{var y={ArrowRight:1,ArrowLeft:-1}[e.key];if(y)L[(i+y+L.length)%L.length].focus({preventScroll:true});else if(e.key=='Enter'||e.key==' ')ac(k);else return;e.preventDefault()}});
isaretle();
}
var yer=k=>k=='kedi'?[k].concat(AN[v.an].kedi):AN[v.an].kisi.find(z=>z[0]==k);
function ortala(k){var w=kayan.firstChild.getBoundingClientRect().width;if(w>kayan.clientWidth+4)kayan.scrollTo({left:yer(k)[1]/1400*w-kayan.clientWidth/2,behavior:yavas})}
function isaretle(){
var A=AN[v.an],n=bakilan(v.an),s=bul('.yd-sec'),q=secili&&yer(secili);
bul('.yd-im').innerHTML=A.kisi.map(z=>{var o=ayar(z),g=v.g[no(v.an,z[0])],K=KISI[z[0]],b=o.b;bul(`[data-k=${z[0]}]`).setAttribute('aria-label',K.ad+', '+K.kim+(g?' (baktın)':''));
return G(z[1]+b[0]*o.o-(o.once?16:0),z[2]-(o.H+138-b[1])*o.o-8,C(0,0,14,g?'#265':'#ffe',` stroke="${g?'#ffe':'#234'}" stroke-width="2.5"`)+(g?S('M-5.5 0l4 4.5 7-8.5','#fff',3):C(-1.5,-1.5,5,'none',' stroke="#234" stroke-width="2.6"')+S('M2.2 2.2l4 4','#234',3)))}).join('');
bul('[data-k=kedi]').setAttribute('aria-label','Durağın kedisi');
s.style.display=q?'':'none';if(q){s.setAttribute('cx',q[1]);s.setAttribute('cy',q[2]+2)}
anlar.childNodes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.an==v.an));
durum.textContent=A.ad+(n?`: sekiz kişiden ${n} kişiye baktın. `:': durakta sekiz kişi var. ')+(hazir()?'Sürdürebilir ya da günü kapatabilirsin.':n>1?'Başka bir saate de geçebilirsin.':'Günü kapatmak için her saatte en az iki kişiye bak.');kapa.disabled=!hazir();
}
function git(n,k){v.an=n;secili=null;a.kaydet(v);soz.textContent=AN[n].soz;ciz();if(k)return ac(k);panel.replaceChildren(el('p',{class:'soluk'},'Başının üstünde büyüteç olan birine dokun.'));kayan.scrollLeft=0;canli.textContent=AN[n].ad+', saat '+AN[n].saat+'.'}
function mercek(x,y,r,ad,m){var d=el('figure',{class:'yd-mercek',html:`<svg viewBox="${x-r} ${y-r} ${2*r} ${2*r}" aria-hidden="true"><use href="#yd-dunya"/></svg>`});d.append(el('figcaption',{},[el('strong',{},ad),m]));return d}
function siradaki(){var L=AN[v.an].kisi,i=L.findIndex(z=>z[0]==secili),z=L.slice(i+1).concat(L).find(z=>!v.g[no(v.an,z[0])]);return z&&z[0]}
function ac(k){
secili=k;var z=yer(k),x=z[1],y=z[2],K=KISI[k],i=no(v.an,k),q=z[3];
if(!K)panel.replaceChildren(el('h3',{},'Durağın kedisi'),mercek(x,y-28,48,'Kedi',z[5]));else{
var o=ayar(z),b=o.o,r=z[7],yanit=el('div',{class:'yd-yanit',role:'status'}),git2=el('div',{class:'at-dugmeler'}),
sec=el('div',{class:'at-dugmeler',role:'group','aria-label':'Olası okumalar'},r.filter((_,j)=>j%2<1).map((q,j)=>{var d=dugme('secim',()=>{v.s[i]=q;a.kaydet(v);yaz(1)},[el('span',{class:'nokta','aria-hidden':'true'}),q]);d.dataset.kume=DO.duygu(q).kume;return d})),
yaz=yeni=>{
var s=v.s[i],n=ANLAR[ANLAR.indexOf(v.an)+1],t=siradaki();sec.childNodes.forEach((d,j)=>d.setAttribute('aria-pressed',r[j*2]==s));if(!s)return;
yanit.replaceChildren(el('p',{},r[r.indexOf(s)+1]),el('p',{class:'yd-devam'},z[8]));
git2.replaceChildren(t?dugme('dugme',()=>ac(t),[KISI[t].ad+'’'+KISI[t].ek+' bak',a.ikon('arrow-right')]):'',n?dugme('dugme'+(t?' ikincil':''),()=>git(n,k),[a.ikon('clock'),'Aynı kişi, '+AN[n].ne]):'');
if(yeni)git2.scrollIntoView({block:'nearest',behavior:yavas})};
v.g[i]=1;a.kaydet(v);
panel.replaceChildren(el('div',{class:'yd-kimlik'},[el('h3',{},K.ad),el('p',{class:'soluk'},K.kim)]),
el('div',{class:'yd-ipucu'},[mercek(x+o.b[0]*b,y-(o.H+78)*b,58*b,'Bedeni',z[5]),q?mercek(x+q[0]*b,y+q[1]*b,q[2]*b,'Çevresi',z[6]):mercek(528,240,96,'Çevresi',z[6])]),
el('div',{},[el('h4',{},'Sana hangisini düşündürüyor?'),el('p',{class:'kucuk soluk'},'Hepsi olabilir. Birini seç, sonra ötekilere de bak.')]),sec,yanit,git2);yaz()}
isaretle();ortala(k);canli.textContent=K?K.ad+', ipuçları sahnenin altında.':z[5];
if(kok.clientWidth<700)kayan.scrollIntoView({block:'start',behavior:yavas});
}
function bitis(){
var say={},yazi=[],satir=[];if(iz)iz.remove();
Object.keys(KISI).forEach(k=>{var ad=KISI[k].ad,h=ANLAR.map(n=>[AN[n],v.s[no(n,k)]]).filter(x=>x[1]);if(!h.length)return;h.forEach(x=>{say[x[1]]=(say[x[1]]||0)+1});
satir.push(el('li',{},[el('strong',{},ad),el('span',{},h.map(x=>el('span',{class:'yd-an'},[el('small',{class:'soluk'},x[0].ad),a.duygu(x[1])])))]));yazi.push(`${ad} (${h.map(x=>x[0].ne+' '+x[1]).join(', ')})`)});
if(satir[0])kok.append(iz=el('section',{class:'yd-iz'},[el('h3',{},'Senin okumaların'),el('ul',{},satir)]));
var en=Object.keys(say).sort((p,q)=>say[q]-say[p]).slice(0,3);
a.bitir({baslik:'Son otobüs geldi',metin:'Kırmızı şemsiye sabah Hatice Teyze’nindi. Elif’in köprüsünü, Defne’nin saçlarını, en son da bir kediyi yağmurdan korudu. Aynı insanlar üç saatte üç ayrı hâldeydi; bir bakışta gördüğümüz, bir günün yalnızca küçük bir parçası.'+(ANLAR.every(n=>bakilan(n)>7)?'':' Bakmadığın anlar da kaldı, istersen sürdür.'),duygular:en.length?en:['Merak'],not:'Yağmurda Durak: '+yazi.concat('Bir bakış, günün yalnızca bir parçası.').join('; ')});a.kaydet(null);
}
git(v.an);
}
});
