// AYNI CÜMLE — kâğıt tiyatroda sahne değişir, cümle aynı kalır; duygusu ve ses çizgisi değişir.
var TEN={a:'#f4d3b5',b:'#e3b38c',c:'#c58a60'},SAC={k:'#2c2322',h:'#5c3b28',g:'#c9c5bd'},KREM='#fbf4e4',AHSAP='#7d5233',CZ='#33231f',TAHTA='#a8713f',CAM='#5f8f86',YES='#5f8d57';
var K=['#c4523b','#e5a03a','#3d7f79','#354f79','#7a5a8b','#7f964f','#46525e','#eadfc8','#d98797','#6c8db2'];
function P(d,f){return'<path d="'+d+'" fill="'+f+'"/>'}
function R(x,y,w,h,f,k){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" rx="'+(k||0)+'"/>'}
function D(x,y,rx,f,ry){return'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+(ry||rx)+'" fill="'+f+'"/>'}
function C(d,r,k){return'<path d="'+d+'" fill="none" stroke="'+r+'" stroke-width="'+k+'" stroke-linecap="round" stroke-linejoin="round"/>'}
function kat(x,y,g,s){return'<g transform="translate('+x+' '+y+') scale('+(s||1)+')">'+g+'</g>'}
function cok(a,f){return a.map(f).join('')}
// Kol (yanda, belde, uzanmış, önde, yanakta, havada, göğüste, selamda): dirsek, el
var KOL={y:[32,-104,30,-76],b:[49,-106,23,-84],u:[46,-112,70,-116],o:[36,-98,12,-94],k:[42,-112,22,-146],h:[46,-148,52,-184],g:[40,-100,6,-116],r:[46,-116,56,-146]};
// Yüz: iç kaş, dış kaş, göz, ağız
var MUT='M-8-153q8 8 16 0',DUZ='M-6-149h12',YUZ={mut:[-181,-180,'n',MUT],gul:[-183,-181,'g'],uz:[-184,-178,'a','M-7-147q7-7 14 0'],kiz:[-175,-182,'n',DUZ],sas:[-187,-186,'b'],kay:[-185,-178,'n','M-8-149q4-5 8 0t8 0'],rah:[-181,-179,'k',MUT],dus:[-181,-178,'a',DUZ]};
// s: "x boy ten+saç+biçim+üst+alt yön yüz kollar"; el: elindeki
function kisi(s,el){
s=s.split(' ');var t=s[2],ten=TEN[t[0]],sac=SAC[t[1]],st=t[2],ust=K[t[3]],alt=K[t[4]],yon=+s[3],y=YUZ[s[4]],koyu='rgba(40,20,10,.2)',z,g='';
if(st==='U')g=P('M-31-170Q-34-203 0-203Q34-203 31-170L36-122Q18-114 0-118Q-18-114-36-122z',sac);
if(st==='A')g=P('M'+-10*yon+'-194Q'+-58*yon+'-198 '+-46*yon+'-132Q'+-32*yon+'-146 '+-24*yon+'-176z',sac);
if(st==='V')g=cok([-24,-180,-14,-196,2,-201,17,-195,26,-179,-29,-164,30,-163],(n,i,L)=>i % 2?'':D(n,L[i+1],13,sac));
g+=C('M-10-66L-11-10M10-66L11-10',alt,17)+D(-13+yon*3,-5,13,CZ,6)+D(13+yon*3,-5,13,CZ,6)+R(-7,-146,14,18,ten)+P('M-7-138h14l-3 7h-8z',koyu)+P('M-21-134Q0-141 21-134Q28-100 24-60H-24Q-28-100-21-134z',ust)+C('M-9-136q9 9 18 0',koyu,3);
if(st==='O')g+=P('M-24-74L-31-12Q0-6 31-12L24-74z',alt)+P('M0-204Q-37-203-35-160Q-34-132-26-124Q0-110 26-124Q34-132 35-160Q37-203 0-204z',K[8])+D(yon*2,-165,22,ten,25);
else g+=D(-27,-163,6,ten)+D(27,-163,6,ten)+D(0,-166,27,ten,29)+(st==='K'?P('M-29-164Q-33-201 0-201Q33-201 29-164Q25-180 12-184Q-4-177-20-182Q-26-176-29-164z',sac):st==='D'?P('M-29-158Q-34-184-22-190Q-26-172-23-158zM29-158Q34-184 22-190Q26-172 23-158zM-11-152Q0-160 11-152Q0-147-11-152z',sac):st==='V'?D(-16,-188,10,sac)+D(1,-192,11,sac)+D(18,-187,10,sac):P('M-29-160Q-32-200 0-200Q32-200 29-160Q23-178 6-187Q-15-180-29-160z',sac));
z=C('M-15 '+y[1]+'L-6 '+y[0]+'M15 '+y[1]+'L6 '+y[0],CZ,2.6)+C('M'+yon*2+'-163q'+(yon||1)*3+' 4 0 5',koyu,2)+D(-15,-156,4.5,'rgba(214,90,70,.22)',3)+D(15,-156,4.5,'rgba(214,90,70,.22)',3);
z+={n:D(-10,-168,3,CZ,3.8)+D(10,-168,3,CZ,3.8),b:D(-10,-169,4,CZ,5)+D(10,-169,4,CZ,5),g:C('M-14-167q4-5 8 0M6-167q4-5 8 0',CZ,2.6),k:C('M-14-168q4 4 8 0M6-168q4 4 8 0',CZ,2.6),a:C('M-14-169q4 2 8 0M6-169q4 2 8 0',CZ,2)+D(-10,-166,2.6,CZ)+D(10,-166,2.6,CZ)}[y[2]];
z+=y[3]?C(y[3],'#7d3430',2.6):y[2]==='b'?D(0,-148,4,'#8a2f2c',5):P('M-9-153h18q-1 11-9 11t-9-11z','#8a2f2c');
g+=kat(yon*6,0,z)+cok([-1,1],(q,i)=>{var k=KOL[s[5][i]],d='M'+20*q+'-126L'+k[0]*q+' '+k[1]+'L'+k[2]*q+' '+k[3];return C(d,koyu,17)+C(d,ust,14)+D(k[2]*q,k[3],7.5,ten)})+(el||'');
return kat(s[0],302,D(0,0,40,'rgba(30,15,10,.22)',7)+'<g class="ac-kes">'+g+'</g>'+g,s[1]);
}
/* Fonlar (640 x 340) */
function duvar(a,b){return R(0,0,640,340,a)+R(0,268,640,72,b)+R(0,262,640,8,'rgba(255,255,255,.45)')}
function pencere(x,y,w,h,f){return R(x-7,y-7,w+14,h+14,KREM,3)+R(x,y,w,h,f||'#bfe0ea')+C('M'+(x+w/2)+' '+y+'v'+h+'M'+x+' '+(y+h/2)+'h'+w,KREM,5)}
function agac(x,y,s){return kat(x,y,C('M0 0V-70M0-40l22-22M0-52l-18-16','#7a5236',11)+D(0,-112,48,YES,42)+D(-34,-90,30,YES,26)+D(36,-88,32,YES,26),s)}
function masa(x,w,y){return C('M'+(x+14)+' '+y+'V318M'+(x+w-14)+' '+y+'V318',AHSAP,9)+R(x,y-6,w,14,TAHTA,4)}
var FON={
kapi:g=>duvar(g?'#c99d73':'#e9c391','#a4683f')+R(248,44,144,226,KREM)+R(258,54,124,216,g?'#243b5c':'#a9d3d8')+(g?C('M272 70l-6 18m34 16l-6 18m34 16l-6 18m-40-8l-6 18m88-40l-6 18m-50 46l-6 18','#9fb9d6',3):D(350,90,15,'#fbe7a6')+agac(284,270,.8))+P('M382 54l54 16v216l-54-16z','#7c4b33')+D(429,180,4,'#f3cf74')+C('M66 92h120',AHSAP,8)+P('M84 96h34l8 84h-50z',K[2])+P('M142 96h28l8 66h-44z',K[0])+D(320,304,92,'#6a4130',11),
perde:()=>R(0,0,640,340,'#6d2430')+cok([0,1,2,3,4,5,6,7,8,9,10],i=>P('M'+i*60+' 0h26q-8 140 4 272h-30q10-130 0-272z','#83303b'))+P('M0 262H640V340H0z','#8d5b3a')+C('M0 288H640','#74472b',2)+P('M300 0h40l150 300H150z','rgba(255,236,180,.2)')+D(320,302,172,'rgba(255,236,180,.32)',26),
sinif:()=>duvar('#f0dcb4','#b88455')+R(150,50,340,146,AHSAP,4)+R(160,60,320,126,'#2f5c50')+C('M196 98q20-22 40 0t40 0M200 132h96M200 150h64M372 92l34 52h-68z','#cfe3d6',4)+pencere(34,66,74,104),
bahce:p=>R(0,0,640,340,'#b9dde2')+D(120,60,40,'#fff',14)+D(520,78,40,'#fff',13)+P('M0 214Q130 158 290 206T640 186V280H0z','#9dbd86')+R(208,128,190,110,'#efd2a0')+P('M196 130l107-36 107 36z',K[0])+cok([226,268,316,358],x=>R(x,146,24,26,'#5f8f9c')+R(x,190,24,26,'#5f8f9c'))+P('M0 236H640V340H0z',p?'#d49b6a':'#86ab68')+(p?C('M0 290Q320 246 640 290',KREM,5)+C('M566 262V96','#5a6068',9)+R(512,62,86,60,KREM,3)+C('M534 78h40v28h-40zM530 124h46',K[0],5)+C('M533 128l8 28h24l8-28m-32 0l12 28 12-28','#fff',2):C('M0 250H640M30 232v34m60 0v-34m60 0v34m340 0v-34m60 0v34m60 0v-34',KREM,7))+agac(62,262,1.15),
mutfak:()=>duvar('#f3e3c0','#c28d5f')+R(0,146,640,36,'#c7d9d2')+C('M80 146v36m80-36v36m80-36v36m80-36v36m80-36v36',KREM,3)+R(20,34,150,92,CAM,4)+pencere(238,42,130,88)+P('M232 34h142v22q-12 12-24 0-12 12-24 0-12 12-24 0-12 12-24 0-12 12-24 0-12 12-22 0z',K[0])+R(0,184,450,14,AHSAP)+R(0,198,450,70,CAM)+C('M95 40v80M112 206v56m112 0v-56m112 0v56','#4a766e',3)+R(480,56,116,212,'#e9edec',8)+C('M480 132h116M494 90v26M494 148v36','#b4c0bf',5)+R(526,74,34,40,'#fbe08c'),
oda:g=>duvar(g?'#8b8fb0':'#e6cfc0',g?'#6b5a62':'#b98a68')+pencere(60,58,104,104,g&&'#26395e')+D(138,84,11,'#f7e3a4')+P('M44 44h26q0 70-18 130h-14zM154 44h26l6 130h-14q-18-60-18-130z',K[0])+C('M430 128H596',AHSAP,8)+cok([2,1,4,0],(r,i)=>R(446+i*16,76+i % 2*8,14,48-i % 2*8,K[r]))+R(250,60,96,70,AHSAP,3)+R(258,68,80,54,'#bfd6cf')+P('M258 122l28-36 18 20 12-12 22 28z',YES),
raf:()=>{var g=duvar('#d9b98d','#8d5b3a')+R(20,24,600,244,'#7a4c30'),r,i,h;for(r=0;r<3;r++)for(g+=R(32,34+r*78,576,68,'#5b3823'),i=0;i<31;i++){h=42+(i*7+r*11)% 20;if((i+r*3)% 9!==7)g+=R(38+i*18,102+r*78-h,13+i % 3*2,h,K[(i*3+r)% 10])}return g},
durak:()=>R(0,0,640,340,'#33496d')+P('M0 170Q160 120 330 168T640 140V340H0z','#263a57')+P('M0 220h640v120H0z','#5b6b62')+D(92,66,19,'#f7e3a4')+C('M180 50v0M250 80v0M330 34v0M420 62v0M590 44v0',KREM,4)+P('M46 262l52-82 52 82z','#c98a3a')+P('M86 262l12-52 14 52z','#5d3a22')+R(330,112,290,160,K[1],18)+R(330,196,290,14,KREM)+cok([350,414,478],x=>R(x,130,54,50,'#fbe9b4',5))+R(546,130,52,126,'#3f5877',5)+D(394,272,24,'#22282f')+D(526,272,24,'#22282f'),
dukkan:g=>{var i=g?'#fbe08c':'#cfe6e2';return duvar(g?'#2c3b5c':'#b9dde2',g?'#59606e':'#c9bfae')+R(110,20,420,250,g?'#7a4a4f':'#e7c08e')+R(150,122,200,114,i,3)+R(396,118,92,150,i,3)+cok([0,1,2,3,4,5,6,7,8],i=>P('M'+(128+i*43)+' 66h43v40q-21 20-43 0z',i % 2?KREM:K[0])+(g?D(150+i*42,48,5,'#ffe9a6'):''))+(g?R(172,136,66,88,K[3])+D(205,170,18,K[1])+R(262,136,66,88,K[2]):R(150,226,200,42,TAHTA)+cok([164,186,208,230],x=>D(x,222,11,K[0])+D(x+106,222,11,K[1])))},
bekleme:()=>duvar('#d5e6e4','#9fb5b1')+R(432,50,124,220,KREM)+R(442,60,104,210,'#f6e6b8')+P('M546 60l44 14v210l-44-14z',K[9])+pencere(84,54,110,84)+cok([40,112,184],x=>R(x,178,60,54,K[2],8)+C('M'+(x+8)+' 234v34m44 0v-34',K[6],5))
};
function kedi(x){var g=C('M-18-8q-26-4-20-30','#d58a3c',8)+D(0,-20,22,'#d58a3c',20)+P('M4-54l2-16 12 10zM20-60l12-9 0 16z','#d58a3c')+D(16,-46,16,'#d58a3c',14);return kat(x,308,'<g class="ac-kes">'+g+'</g>'+g+C('M-10-34q5 6 3 14M0-38q5 6 3 14','#a9642a',3)+D(11,-48,2.3,CZ)+D(22,-48,2.3,CZ)+C('M13-41q3 3 4 0q2 3 4 0',CZ,2))}
function kagit(x,y){return R(x-13,y-17,26,34,KREM,2)+C('M'+(x-7)+' '+(y-9)+'h14m-14 7h14m-14 7h9','#9aa5a5',2)}
/* Ses renkleri: baş perde, son perde, vurgu, hız, güç, titreme, durak, anlatım */
var TON={
'Sevinç':[.52,.82,.3,1.15,.85,0,.1,'Canlı başlar, sonda yukarı açılır.'],
'Özlem':[.5,.3,.16,.74,.5,.1,.5,'Heceler uzar, araya yumuşak bir durak girer.'],
'Hayret':[.42,1,.22,.95,.8,0,.25,'Alçakta başlar, sona doğru hızla incelir.'],
'Rahatlama':[.62,.12,.1,.8,.5,0,.35,'Nefes verir gibi yavaşça iner.'],
'Öfke':[.44,.22,.42,1.08,1,0,.3,'Vurgulu sözcük öne fırlar, sonu serttir.'],
'Hayal kırıklığı':[.42,.06,.14,.78,.48,0,.45,'Ağır ağır iner, son hece zor duyulur.'],
'Merak':[.4,.72,.32,1,.62,0,.12,'Orta sesle başlar, sonda hafifçe kalkar.'],
'Kaygı':[.6,.56,.16,1.22,.5,.75,.1,'Hızlı ve ince, çizgisi titrer.'],
'Hayranlık':[.46,.62,.4,.82,.7,0,.35,'Vurgulu sözcük uzar, ses genişler.'],
'Kıskançlık':[.36,.3,.32,.92,.58,.1,.3,'Sıkı ve kısa çıkar.'],
'Üzüntü':[.34,.1,.1,.7,.4,.2,.5,'Kalın ve kısık, sonu aşağıda kalır.'],
'Gurur':[.5,.5,.32,.86,.85,0,.3,'Dolgun ve sakin, her sözcük yerini bulur.'],
'Şefkat':[.52,.34,.14,.82,.42,0,.2,'Alçak sesli, köşesiz bir çizgi.'],
'Umut':[.4,.66,.2,.92,.6,0,.2,'Sakin başlar, sonu açık kalır.'],
'Heyecan':[.66,.86,.28,1.3,.88,.22,.04,'Sözcükler birbirinin peşinden koşar.'],
'Yalnızlık':[.3,.14,.06,.72,.32,0,.6,'Kısık bir ses, sözcüklerin arası açık.'],
'Tedirginlik':[.5,.6,.14,.95,.42,.5,.4,'Temkinli ilerler, küçük küçük titrer.'],
'Utanç':[.56,.3,.1,1.05,.32,.35,.2,'Kısık ve çabuk, ağızdan kaçar gibi.'],
'Suçluluk':[.4,.18,.1,.78,.36,.3,.45,'Kısık başlar, gitgide içe çekilir.']
};
/* Sahne: ad, söyleyen, taban ses (Hz), vurgulu sözcük, metin, çizim [fon, …] (yıldızlı kişi konuşur), duygular "ad|ipucunun sözcük aralığı|açıklama" (ilki sahnedeki ses) */
var CUMLE=[
['Geldin demek.',
['Açılan kapı','Deniz',270,0,'Ablası üniversiteye gideli iki ay oldu. Kapı açılınca Deniz elindeki kaşığı bile bırakmadan koştu.',['kapi',C('M424 246v-24h24v24',CZ,4)+R(410,244,52,54,K[2],7),'388 1.02 akU03 -1 gul yr',['*214 .84 akK16 1 gul yu',C('M-30-76v26','#8b9aa0',5)+D(-30,-44,7,'#8b9aa0',10)]],
'Sevinç|9-14|Bu telaş sevinci düşündürüyor. Bir an bile beklememiş.','Özlem|3-5|Geçen süre özlemi büyütmüş olabilir. Özlem ile sevinç yan yana durabilir.','Hayret|6-8|Beklemiyorsa şaşırmıştır da. Metin, haberi olup olmadığını söylemiyor.'],
['Sinema önü','Umut',250,0,'Film on dakika önce başladı. Umut biletleri avucunda buruşturmuştu. Ece görününce önce saate, sonra ona baktı.',['dukkan1','432 .9 bhA82 -1 kay yr',['*226 .92 bkK36 1 kiz bo',R(5,-108,13,24,K[1])]],
'Öfke|7-9|Sıkılan avuç kızgınlığı düşündürüyor. “Demek” burada selam değil, sitem gibi.','Hayal kırıklığı|0-5|Filmi baştan izleyemedi. Kızgınlığın altında bu burukluk olabilir.','Merak|13-16|Neden geciktiğini bilmek istiyor olabilir. Buruşan biletler başka bir his daha düşündürüyor.'],
['Boş salon','Kaan',240,1,'Kaan provaya erken gelmişti. Gök gürledi, kapı gıcırdadı, Kaan irkildi. Sonra Lina’yı tanıdı ve omuzları indi.',['perde','486 .88 chV15 -1 mut yr','*232 .92 akK26 1 rah gy'],
'Rahatlama|14-16|İnen omuzlar, gerginliğin çözüldüğünü düşündürüyor.','Kaygı|8-10|Az önce kaygılanmış olabilir. Konuştuğunda ise Lina’yı çoktan tanımıştı.','Sevinç|11-13|Tanıdık bir yüz sevindirir. Belki sevinç, geçen korkunun ardından geliyor.']],
['Sen mi yaptın?',
['Sergi günü','Mina',275,0,'Minik pencerelerin içinde ışık bile yanıyordu. Mina makete uzun uzun baktı, sonra Baran’a döndü.',['sinif','448 .9 bkK16 -1 mut yg',masa(258,124,238)+kat(320,232,P('M-54-42L0-82 54-42z',K[0])+R(-46,-44,92,44,K[7])+cok([-36,-10,16],x=>R(x,-34,18,20,'#f9c94e'))),'*190 .9 ahU43 1 sas ko'],
'Hayranlık|8-11|Uzun bakmak beğeniyi düşündürüyor. Baran da gözünde büyümüş olabilir.','Hayret|3-6|“Bile” sözcüğü beklenmedik bir ayrıntıyı gösteriyor.','Kıskançlık|11-14|İçinden “Keşke ben yapsaydım” geçmiş olabilir. İmrenmek, beğenmeye engel değildir.'],
['Islak resim','Selin',265,2,'Selin’in üç gündür boyadığı resmin ortasında kocaman bir su lekesi vardı. Kardeşi elinde boş bir bardakla duruyordu.',['oda',masa(236,176,240)+kat(320,226,P('M-62 8l14-34h96l14 34z',KREM)+P('M-44 2l10-22h28l-4 22z',K[5])+P('M8 2l-2-22h30l8 22z',K[1])+D(4,-8,27,'#8fb9cc',10)),['462 .72 akK93 -1 kay yo',R(4,-112,15,22,'#d5eaf0',3)],'*182 .94 akA86 1 kiz bu'],
'Öfke|13-16|Selin kızmış olabilir. Kaza olup olmadığını henüz bilmiyoruz.','Üzüntü|1-4|Emeği dağılmış. Sesi yükselse bile altında üzüntü olabilir.','Merak|11-12|Gerçekten soruyor da olabilir. O zaman kardeşe anlatma fırsatı kalıyor.'],
['Kahvaltı masası','Dedesi',135,0,'Dedesi mutfağa girdiğinde sofra hazırdı. Peynirler biraz yamuk kesilmişti. Arda masanın yanında gülümsüyordu.',['mutfak','446 .8 bhK06 -1 mut oo','*170 1.04 bgD76 1 mut yr',masa(238,178,246)+kat(328,240,D(-52,-4,22,KREM,6)+R(-62,-14,24,8,'#fbe08c')+D(48,-4,22,KREM,6)+D(47,-9,9,K[0],5)+P('M-16 0q-4-28 6-30h20q10 2 6 30z',K[9])+C('M14-22q16-4 14-14M-14-20q-12 2-8 12',K[9],5))],
'Gurur|3-5|İnsan, sevdiği birinin emeğiyle de gururlanır.','Şefkat|6-9|Yamuk peynirler içini ısıtmış olabilir. Çabayı görmek şefkate yakındır.','Hayret|1-3|Beklemiyorsa önce şaşırmış, ardından başka bir şey hissetmiş olabilir.']],
['Bir şey olmaz.',
['Kırılan tabak','Anneannesi',205,2,'Tabak Elif’in elinden kaydı, yerde üç parça oldu. Anneannesi süpürgeden önce Elif’in ellerine baktı.',['mutfak','424 .82 akU13 -1 kay gg','*232 1 bgO26 1 mut yu',kat(326,312,P('M-34 0q4-14 20-14l4 14zM-4-2l4-14q14 0 16 12zM22 4l10-10q8 4 8 10z',KREM))],
'Şefkat|9-14|Önce Elif’e bakıyor. “Sen tabaktan önemlisin” der gibi.','Rahatlama|11-14|Kesik görmediyse içi rahatlamıştır. Belki cümlenin yarısını kendine söylüyor.','Kaygı|4-8|Bir an kaygılanması doğal. Söylediği söz ise yatıştırıyor.'],
['Kulis','Can',255,0,'Sahneye çıkmasına iki dakika vardı. Can elindeki kâğıdı üçüncü kez katladı, açtı ve kendi kendine mırıldandı.',['perde',R(0,0,210,340,'#3a1620'),['*320 .98 chK46 1 kay oo',kagit(0,-100)]],
'Kaygı|8-12|Oyalanan eller kaygıyı düşündürüyor. Belki sözüne kendisi de inanmak istiyor.','Umut|13-16|İnsan kendine de cesaret verir. “Belki iyi geçer” diyor olabilir.','Heyecan|2-5|Heyecan ile kaygı birbirine benzeyebilir. Hangisi olduğunu ancak Can bilir.'],
['Unutulan ad','Nehir',270,1,'Defne doğum gününe çağırdıklarını sayıyordu. Durdu, “Seni yazmayı unutmuşum,” dedi. Nehir ayakkabısının ucuna bakıyordu.',['bahce',['430 .92 ahA18 -1 kay ko',kagit(14,-96)],'*222 .92 bkU96 1 dus oo'],
'Hayal kırıklığı|6-9|Çağrılmayı beklemiş olabilir. “Olmaz” diyor ama sesi aşağı iniyor.','Yalnızlık|3-5|İnsan kendi adını duymayınca dışarıda kalmış gibi hissedebilir.','Üzüntü|11-14|Kaçan bakış üzüntüyü düşündürüyor. Kanıt sayılmaz, yine de sormaya değer.']],
['Sonunda bitti.',
['Tahtanın önü','Zeynep',268,1,'Zeynep sunumunun son cümlesini söyledi. Elindeki kâğıtları indirdi, sabahtan beri tuttuğu nefesi bıraktı.',['sinif',['*330 .98 bhA26 -1 rah yg',kagit(-34,-66)],P('M70 340q0-44 34-44t34 44zM470 340q0-44 34-44t34 44z',K[6])+D(104,284,21,SAC.h)+D(504,284,21,SAC.k)],
'Rahatlama|10-13|Bırakılan nefes, gerginliğin azaldığını düşündürüyor.','Gurur|2-5|Sonuna kadar anlatmak onu gururlandırmış olabilir.','Sevinç|5-8|Sevinmiş de olabilir. Hareketleri yavaş olduğuna göre belki sessiz bir sevinç.'],
['Kampın son akşamı','Emir',245,0,'Otobüsün motoru çalışıyordu. Emir arkadaşının çantasını taşırken adımlarını yavaşlattı, dönüp boş çadıra baktı.',['durak','300 .84 akV06 -1 uz yr',['*192 .92 bhK52 -1 uz yo',R(-52,-82,36,42,K[0],9)+C('M-44-82q8-16 20 0','#7e2f20',4)]],
'Üzüntü|7-9|Ayakları gitmek istemiyor gibi. “Sonunda” burada bir vedaya benziyor.','Özlem|9-13|Daha gitmeden özlemiş olabilir. İnsan bir yeri bazen içindeyken de özler.','Rahatlama|0-3|Evini özlediyse rahatlamıştır da. Yavaşlayan adımlar başka bir his daha düşündürüyor.'],
['Son parça','Berk',258,0,'Berk ile kuzeni üç akşamdır aynı yapbozun başındaydı. Son parça yerine oturunca ikisi birden ayağa fırladı.',['oda1','424 .88 chU18 -1 gul hh','*214 .92 chK13 1 gul yh',masa(226,190,252)+kat(320,240,P('M-64 6l16-26h96l16 26z',K[9])+P('M-56-6h38l-4-14h-26zM10 6l-4-26h26l12 26z',K[1])+C('M-20-20q6 8 0 13t0 13M10-20q-6 8 2 13t0 13M-56-7q14-6 28 0t28 0 28 0 28 0',KREM,1.8))],
'Gurur|3-5|Emek uzun sürmüş. “Sonunda” üç akşamı birden taşıyor.','Sevinç|12-16|Yerinde duramayan iki kişi. Sevinç paylaşılınca ses de yükseliyor.','Rahatlama|8-12|Ya son parça kaybolsaydı? O gerginlik de çözülmüş olabilir.']],
['Yine mi sen?',
['Saklambaç','Lina',280,0,'Ayaz üçüncü kez aynı ağacın arkasından çıktı. Ebe olan Lina gülmekten sayıyı karıştırdı.',['bahce','158 .88 bkK06 1 gul yr',agac(118,306,1.5),'*420 .92 chV23 -1 gul gu'],
'Sevinç|10-13|Söz azarlar gibi, ama gülüşü sevinci düşündürüyor.','Hayret|1-5|Aynı yere üç kez saklanmak şaşırtıcı bir taktik.','Öfke|11-13|Oyunda kızmak da olur. Burada sayıyı karıştıran şey ise gülmek.'],
['Kütüphane rafı','Mert',248,2,'Beklediği dergi nihayet raftaydı. Ama aynı çocuk bu hafta da ondan önce davrandı. Mert elini yavaşça geri çekti.',['raf',['404 .92 ahK26 -1 mut oy',R(-22,-116,26,34,K[1],2)],'*222 .92 bkK46 1 kiz yo'],
'Kıskançlık|10-13|Onun elindekini kendisi için de istiyor. Bu, düşmanlık demek değil.','Hayal kırıklığı|14-18|Uzanan el boş dönüyor. Beklediği bu hafta da olmadı.','Öfke|7-10|Tekrarlanması canını sıkmış olabilir. Öteki çocuk ise belki durumu bilmiyor bile.'],
['Yağmurlu eşik','Nazlı',262,1,'Yağmur başlayınca sokak kedisi dördüncü akşam da eşikteydi. Nazlı havluyu bu kez önceden hazırlamıştı.',['kapi1',['*216 .92 akA45 1 mut yo',P('M-10-104h34v34q-8 6-16 0-10 6-18 0z',K[7])+C('M-8-80h30',K[0],3)],kedi(338)],
'Şefkat|9-14|Hazır havlu, onu beklediğini düşündürüyor. Söz sitemli, el yumuşak.','Sevinç|4-7|Alıştığı misafiri yeniden görmek onu sevindirmiş olabilir.','Tedirginlik|0-2|Kedi üşüyecek diye tedirgin olmuş olabilir.']],
['Bana söylemedin.',
['Zilden sonra','Yusuf',245,0,'Yusuf, yakın arkadaşının taşınacağını başka birinden duydu. Zil çaldı, herkes çıktı. O, sırasının yanında bekledi.',['sinif','424 .92 ahV26 -1 kay yk','*214 .92 bkK36 1 uz yy',masa(268,104,250)+R(296,228,44,16,K[0],2)],
'Hayal kırıklığı|4-7|İlk duyan kişi olmayı beklemiş olabilir. Vurgu bu yüzden “bana” sözcüğünde.','Üzüntü|3-4|Ayrılık haberi zaten zor. Üstüne bunu geç öğrenmek de eklenmiş.','Öfke|12-15|Kızmış da olabilir. Beklemesi, konuşmak istediğini düşündürüyor.'],
['Yanan ışık','Ela',282,1,'Işık yandı, odadaki herkes el çırptı. Masada mumlu bir pasta duruyordu. Ela iki elini yanaklarına götürdü.',['oda1',C('M0 40Q160 78 320 44T640 40',KREM,2)+cok([51,60,60,52,45,40,38,38,40],(y,i)=>P('M'+(27+i*70)+' '+y+'h26l-13 24z',K[[1,0,2,8][i % 4]])),'486 .96 bkO43 -1 mut oo','400 .84 akK16 -1 gul hh','*186 .92 bkU82 1 sas kk',masa(252,104,252)+kat(304,246,R(-32,-26,64,26,KREM,4)+R(-32,-26,64,9,K[8],4)+C('M-16-28v-12M0-28v-12M16-28v-12',K[9],4)+cok([-16,0,16],x=>D(x,-45,3.4,'#f9c94e',5)))],
'Hayret|0-2|Her şey bir anda oluyor, beklemediği belli. Ses de bu yüzden sonda yükseliyor.','Sevinç|7-10|Birileri onun için hazırlık yapmış. Sitem gibi duran söz bir gülümseme olabilir.','Utanç|12-16|Bütün gözler üstündeyken utanmış da olabilir. Bu, sevinmediği anlamına gelmez.'],
['Alçılı kol','Ali',238,1,'Ali, arkadaşının kolundaki alçıyı görünce koştu. Dün akşam yarım saat yazışmışlardı, bu konu hiç geçmemişti.',['bahce',['424 .92 ahK95 -1 mut yo',C('M36-100L8-98',KREM,19)],'*216 .92 bkV06 1 kay yu'],
'Kaygı|3-6|Koşması kaygıyı düşündürüyor. Arkadaşının canı yanıyor mu, bilmiyor.','Üzüntü|11-15|Üzülmüş olabilir. Arkadaşının da belki bir nedeni vardı.','Suçluluk|8-11|“Keşke nasılsın diye sorsaydım” diye düşünüyor olabilir.']],
['Sıra sende.',
['Pota altı','Derya',260,1,'Takım, okula yeni gelen Arin’i ilk kez oyuna alıyordu. Kaptan Derya topu ona uzattı ve göz kırptı.',['bahce1','424 .9 bhU95 -1 sas yg',['*218 .94 chA03 1 mut bu',D(80,-124,16,'#dd7b34')+C('M64-124h32m-16-16v32','#7d3f16',2)]],
'Umut|11-14|Uzatılan top “Yapabilirsin” der gibi. Sesin sonu bu yüzden açık kalıyor.','Şefkat|15-17|Küçük bir “Yanındayım” işareti olabilir. Yeni gelen biri için değeri büyüktür.','Heyecan|5-9|Yeni biri oyunu da değiştirir. Derya bunun için heyecanlanmış olabilir.'],
['Bulaşık sırası','Kerem',246,0,'Çizelgeye göre bu akşam ablası yıkayacaktı. Üç akşamdır eli deterjanda olan Kerem süngeri ona uzattı.',['mutfak',kat(330,184,D(0,-3,26,KREM,6)+D(2,-11,23,'#dfe7ea',5)+D(-2,-19,24,KREM,6)),'436 1 akU43 -1 dus by',['*226 .9 akK27 1 kiz bu',R(62,-130,25,18,'#f0c24f',4)]],
'Öfke|6-8|Haksızlık olduğunu düşünüyor olabilir. Cümle kısa, ses keskin.','Rahatlama|2-6|Süngerden kurtulmak da güzel şey. Belki içinden sessizce “Oh” dedi.','Hayal kırıklığı|0-2|Belki hatırlatmadan olmasını beklemişti.'],
['Bekleme odası','Babası',128,0,'Diş hekiminin kapısı aralandı. Su, babasının kolunu biraz daha sıktı. Babası eğilip alçak sesle söyledi.',['bekleme','342 .74 bkA18 1 kay ug','*252 1.06 bkK36 1 mut yo'],
'Şefkat|11-15|Eğilmesi ve sesini kısması şefkati düşündürüyor.','Tedirginlik|6-10|Su’nun tedirginliği ona da geçmiş olabilir.','Umut|2-4|“Birazdan bitecek” diye düşünüyor olabilir.']],
['Hiç değişmemişsin.',
['Eski mahalle','Hasan amca',130,1,'Toprak iki yıl sonra eski mahallesine gelmişti. Bakkal Hasan amca gözlüğünü taktı, ona baktı ve kollarını açtı.',['dukkan','226 .86 bkK23 1 gul ry',['*424 1.02 agD73 -1 gul uu',P('M-22-122h44l3 60h-50z',K[0])+C('M-23-168a7 7 0 1 0 14 0a7 7 0 1 0-14 0M-3-168a7 7 0 1 0 14 0a7 7 0 1 0-14 0M-9-168h6',K[6],2)]],
'Sevinç|15-17|Açılan kollar sevinci düşündürüyor. O hâlâ tanıdığı çocuğu görüyor.','Özlem|1-4|Birini aynı bulmak eski günleri de getirir.','Hayret|10-12|Gözlerine inanamamış olabilir. Emin olmak için bir daha bakıyor.'],
['Lekeli kitap','İpek',264,1,'İpek’in ödünç verdiği kitap üçüncü kez çay lekesiyle geri döndü. Sayfaları çevirdi, iç geçirdi.',['raf','424 .94 bhK56 -1 kay ky',['*222 .92 akU43 1 dus oo',P('M0-108q-12-8-26-3v24q14-5 26 3q12-8 26-3v-24q-14-5-26 3z',KREM)+D(13,-99,6,'#b98a55',5)]],
'Hayal kırıklığı|12-14|Bu kez farklı olur diye beklemiş olabilir.','Öfke|4-6|Aynı şeyin tekrarlanması kızdırabilir. “Hiç” sertleşince cümle suçlamaya döner.','Şefkat|1-3|Arkadaşını dağınıklığıyla seviyor da olabilir. Hafif bir gülüş sözü yumuşatır.'],
['Eski albüm','Annesi',212,0,'Üç yaşındaki Yağız’ın saçı da tam bugünkü yerinden dikilmişti. Annesi parmağını fotoğrafın üstünde gezdirdi.',['oda',R(176,176,290,66,K[2],18)+R(164,214,314,60,'#4a928b',16),['386 .88 akK06 -1 mut ky',P('M4-198q0-18 12-20q-2 8 2 20z',SAC.k)],['*266 1 akA73 1 rah oo',R(-30,-114,60,36,AHSAP,3)+R(-26,-110,24,28,KREM)+R(2,-110,24,28,KREM)]],
'Şefkat|10-14|Bu yavaş hareket şefkati düşündürüyor. Söz büyük Yağız’a, bakış küçüğüne.','Özlem|0-3|İnsan, yanındaki birinin eski hâlini de özleyebilir.','Sevinç|5-9|İnatçı bir tutam saç ikisini de güldürmüş olabilir.']]
];
/* Çizim: fon adı (sonda 1: gece ya da pota), ham svg, "kişi", ["kişi", elindeki] */
function ciz(L){return cok(L,(x,i)=>{if(!i)return FON[x.replace('1','')](/1/.test(x));var k=x.push?x:[x];return k[0][0]==='<'?k[0]:kisi(k[0].replace('*',''),k[1])})}
/* Cümle + ses rengi v + sözcük başına vurgu vs → sözcük yerleri ve ses çubukları */
var olc=document.createElement('canvas').getContext('2d');
function hece(w){return w.toLocaleLowerCase('tr').match(/[aeıioöuü]/g)}
function dalga(cumle,v,vs){
var n=0,top=0,hepsi=hece(cumle).length,ara=11+v[6]*34,q=cumle.split(' ').map((w,j)=>{var b=34*(.92+.18*v[4])*(1+.13*vs[j]),g;olc.font='600 '+b+'px Literata, Georgia, serif';g=olc.measureText(w).width+(1/v[3]-.72)*5.5*w.length;top+=g+(j?ara:0);return{w:w,b:b,g:g,h:hece(w).length}}),k=Math.min(1,520/top),x=280-top*k/2;
q.forEach((o,j)=>{
if(j)x+=ara*k;o.x=x;o.g*=k;o.b*=k;o.d='';o.p=[];var N=Math.round(o.g/7),i,u,e,f,y,h,ort=0;
for(i=0;i<=N;i++){u=i/N;e=(n+u*o.h)/hepsi;f=Math.min(1.08,v[0]+(v[1]-v[0])*e*e*(3-2*e)+vs[j]*v[2]*Math.sin(Math.PI*(.12+u*.76)));y=(90-f*60+v[5]*(i % 2?5:-5)).toFixed(1);h=1+(3+17*v[4])*(1+.3*vs[j])*Math.pow(Math.abs(Math.sin(Math.PI*u*o.h)),.8)*(.76+.24*Math.sin(i*2.4));e=(x+u*o.g).toFixed(1);o.d+='M'+e+' '+(y-h).toFixed(1)+'v'+(2*h).toFixed(1);o.p.push(f);ort+=f/(N+1)}
o.y=158-(ort-.4)*24;x+=o.g;n+=o.h;
});return q;
}
function vur(c,j){return c.split(' ').map((w,i)=>{return+(i===j)})}
function mini(c,ad,j){return'<path d="'+cok(dalga(c,TON[ad],vur(c,j)),o=>o.d)+'"/>'}
var KAPAK='<svg viewBox="0 0 640 360">'+R(0,0,640,360,'#22343c')+C('M0 26H640',AHSAP,10)+cok([[18,'kapi','rr 309 170','gul','Sevinç','#f2a600'],[226,'dukkan1','bb 257 118','kiz','Öfke','#f47230'],[434,'perde','yg 319 180','rah','Rahatlama','#22c9a6']],(n,i)=>{
var k=n[2].split(' ');return C('M'+(n[0]+36)+' 26v26m116 0v-26','#d9c9a4',3)+R(n[0],48,188,208,KREM,5)+'<svg x="'+(n[0]+8)+'" y="56" width="172" height="192" viewBox="'+k[2]+' 26 278 310" preserveAspectRatio="xMidYMid slice">'+ciz([n[1],k[1]+' 1.12 akU13 0 '+n[3]+' '+k[0]])+'</svg><svg x="'+(n[0]-6)+'" y="264" width="200" height="82" viewBox="110 -6 340 124"><g stroke="'+n[5]+'" stroke-width="5" stroke-linecap="round">'+mini('Geldin demek.',n[4],+(i>1))+'</g></svg>';
})+'</svg>';
var CERCEVE=P('M0 0h34q4 170-16 300H0zM640 0h-34q-4 170 16 300h18z','#9c3531')+C('M12 0q4 150-4 296M628 0q-4 150 4 296','#7f2927',3)+cok([1,0,1,0,1,0,1,0],(t,i)=>P('M'+i*80+' 0h80v14q-40 24-80 0z',t?'#a83c37':'#b84740'))+C('M0 14'+'q40 24 80 0'.repeat(8),'#f0c867',3)+R(0,324,640,16,'#5d3a26');

DO.atolye.ekle({
id:'ayni-cumle',ad:'Aynı Cümle',oda:'oku',ikon:'theater',sure:'3 dk',sira:9,kapak:KAPAK,
ozet:'Sahne değişince aynı söz bambaşka duyulur. Tonunu sen seç.',
kur:(kok,a)=>{
var el=a.el,no,sh,S,c,sec={},kayit=a.yukle(0),simdi,anim,calan,sesTr,sen=window.speechSynthesis;
kok.innerHTML='<p class="giris">Aynı cümle üç ayrı sahnede söyleniyor. Her sahnede metni oku, duyguyu seç. Ses çizgisinin nasıl değiştiğine bak, istersen dinle.</p><div class="ac-kartlar" role="group" aria-label="Sahneler"></div><div class="ac-duzen"><div class="ac-tiyatro"></div><div class="ac-sag"><div class="ac-anlat"><h3 class="ac-ad" tabindex="-1"></h3><p class="ac-metin"></p></div><div class="ac-sor"><fieldset><legend></legend><div class="ac-secler"></div></fieldset><div class="ac-yanit" role="status"></div><div class="ac-ileri"></div></div></div><div class="ac-serit"><svg class="ac-ses" viewBox="0 0 560 184" role="img"><path class="ac-kil" d="M14 30H546M14 60H546M14 90H546"/><g class="ac-iz"></g></svg><p class="ac-ton"></p><div class="ac-alt"></div></div></div><section class="ac-yan" hidden></section>';
function q(s){return kok.querySelector(s)}
function koy(s,L){var d=q(s);d.replaceChildren.apply(d,L)}
function dug(ic,f,sinif,ek){return el('button',Object.assign({type:'button',class:'dugme '+(sinif||''),onclick:f},ek),ic)}
function nokta(){return el('span',{class:'nokta','aria-hidden':'true'})}
function kume(ad){return DO.duygu(ad).kume}
function kucuk(x){return x.toLocaleLowerCase('tr')}
function secim(s){return sec[no+'-'+s]}
function tamam(n){return[0,1,2].every(s=>sec[n+'-'+s])}
function sakla(){a.kaydet({no:no,sec:sec})}
function tonAd(){return secim(sh)||S[6].split('|')[0]}
var kay={behavior:a.sakin?'auto':'smooth'},svg=q('.ac-ses'),iz=q('.ac-iz'),yan=q('.ac-yan'),sayac=el('strong',{});

/* Dinleme: sözcüksüz mırıltı; cihazda Türkçe ses varsa cümlenin kendisi */
var mirD=dug('',()=>{if(calan)sus();else mirilda()},'ikincil'),sozD=dug([a.ikon('message-circle'),'Sözle dinle'],soyle,'ikincil',{hidden:true});
koy('.ac-alt',[mirD,sozD,el('div',{class:'ac-gez',role:'group','aria-label':'Cümle seçimi'},[dug(a.ikon('arrow-left'),()=>{cumleye(no+7)},'ikincil',{'aria-label':'Önceki cümle'}),sayac,dug(a.ikon('arrow-right'),()=>{cumleye(no+1)},'ikincil',{'aria-label':'Sonraki cümle'})])]);
function sesBak(){sesTr=sen.getVoices().filter(x=>{return/^tr/i.test(x.lang)&&x.localService})[0];sozD.hidden=!sesTr}
if(sen){sesBak();if(sen.addEventListener)a.dinle(sen,'voiceschanged',sesBak)}
function soyle(){sus();var t=TON[tonAd()],u=new SpeechSynthesisUtterance(c);u.voice=sesTr;u.lang='tr-TR';u.rate=t[3];u.pitch=(S[2]<180?.4:.9)+(t[0]+t[1])*.35+t[2]*.3;u.volume=.45+t[4]*.55;sen.speak(u)}
function isaret(j){[].forEach.call(iz.children,(g,i)=>{g.classList.toggle('ac-sol',j>=0&&i!==j)});mirD.replaceChildren(calan?a.ikon('square'):a.ikon('volume-2'),calan?'Durdur':'Mırıltıyı dinle')}
function sus(){if(sen)sen.cancel();if(calan)calan();calan=null;isaret(-1)}
var UNLU={a:[760,1250],e:[520,1850],'ı':[390,1400],i:[310,2200],o:[490,880],'ö':[430,1500],u:[340,780],'ü':[310,1750]};
function mirilda(){
sus();var x=a.sesAc();if(!x){a.bildir('Ses açılamadı. Çizgiye bakarak da okuyabilirsin.');return}
var t=TON[tonAd()],o=x.createOscillator(),z=x.createGain(),F=[x.createBiquadFilter(),x.createBiquadFilter()],bas=x.currentTime+.08,T=bas,L=[],son=-1,biter;
o.type='sawtooth';F.forEach((f,i)=>{f.type='bandpass';f.Q.value=5+i*4;o.connect(f);f.connect(z)});z.gain.setValueAtTime(0,x.currentTime);z.connect(x.cikis);
dalga(c,t,vur(c,S[3])).forEach((w,j)=>{
if(j)T+=.04+t[6]*.4;L.push(T-bas);var U=hece(w.w),h=.2/t[3]*(j===S[3]?1.25:1);
U.forEach((u,i)=>{F.forEach((f,m)=>{f.frequency.setTargetAtTime(UNLU[u][m],T,.025)});for(var k=0;k<6;k++)o.frequency.linearRampToValueAtTime(S[2]*Math.pow(2,(w.p[Math.round((i+k/6)/U.length*(w.p.length-1))]-.45)*1.1+t[5]*(k % 2?.1:-.1)),T+k/6*h+.001);z.gain.linearRampToValueAtTime(.12+t[4]*.42,T+h*.3);T+=h;z.gain.linearRampToValueAtTime(.05+t[4]*.1,T-.01)});z.gain.linearRampToValueAtTime(0,T+.05);
});o.start(bas);o.stop(T+.15);
biter=a.kare(s=>{if(s>T-bas+.1){calan=null;isaret(-1);return false}var j=L.filter(l=>s>=l).length-1;if(j!==son)isaret(son=j)});
calan=()=>{biter();z.gain.cancelScheduledValues(0);z.gain.setTargetAtTime(0,x.currentTime,.02);o.stop(x.currentTime+.12)};isaret(0);
}

/* Ses çizgisi */
function tonla(birden){
var ad=tonAd(),ilk=S[6].split('|')[0],hed=TON[ad].slice(0,7).concat(vur(c,S[3])),v0=simdi,NS='http://www.w3.org/2000/svg',bas=ad===ilk?'Sahnedeki ses: ':ad+' ile okununca: ';
if(anim)anim();if(secim(sh))svg.dataset.kume=kume(ad);else delete svg.dataset.kume;
koy('.ac-ton',[el('strong',{},bas),TON[ad][7]]);svg.setAttribute('aria-label','“'+c+'” '+bas+TON[ad][7]);
function ara(k){
simdi=hed.map((x,i)=>v0[i]+(x-v0[i])*k);
dalga(c,simdi,simdi.slice(7)).forEach((o,j)=>{var g=iz.children[j],t;if(!g){g=document.createElementNS(NS,'g');g.append(document.createElementNS(NS,'path'),document.createElementNS(NS,'text'));iz.append(g)}t=g.lastChild;t.textContent=o.w;g.firstChild.setAttribute('d',o.d);t.setAttribute('x',o.x);t.setAttribute('y',o.y);t.setAttribute('font-size',o.b);t.setAttribute('textLength',o.g)});
}
if(birden||a.sakin||!v0){v0=hed;ara(1)}else anim=a.kare(t=>{var k=Math.min(1,t/.55);ara(1-Math.pow(1-k,3));return k<1});
}

/* Sahne ve seçim */
function sahneye(i,odak){
sh=i;S=CUMLE[no][i+1];sus();
var k=S[5].map(x=>x.push?x[0]:x).filter(x=>x[0]==='*')[0].slice(1).split(' '),x=+k[0],yon=x<330?-1:1,bx=x+yon*78,by=Math.max(62,296-208*k[1]);
q('.ac-tiyatro').innerHTML='<svg viewBox="0 0 640 340" role="img" aria-label="'+S[0]+' sahnesinin kâğıt kesme çizimi. Konuşan: '+S[1]+'."><g class="ac-inen">'+ciz(S[5])+'</g><g class="ac-balon">'+P('M'+(bx-yon*6)+' '+(by+16)+'L'+(x+yon*34)+' '+(by+42)+'L'+(bx-yon*36)+' '+(by+8)+'z',KREM)+R(bx-58,by-25,116,50,KREM,23)+C(cok([5,12,20,10,17,25,14,8,4],(h,i)=>{return'M'+(bx-32+i*8)+' '+(by-h/2)+'v'+h}),CZ,3.4)+'</g>'+CERCEVE+'</svg>';
q('.ac-ad').textContent=S[0];q('legend').textContent=S[1]+' bu cümleyi hangi duyguyla söylüyor?';
koy('.ac-secler',[0,1,2].map(j=>{var d=S[6+(j+no+sh*2+1)% 3].split('|')[0];return el('label',{'data-kume':kume(d)},[el('input',{type:'radio',name:'ac-duygu',value:d,checked:secim(sh)===d,onchange:()=>{sus();sec[no+'-'+sh]=d;sakla();sonuc();tonla()}}),nokta(),d])}));
sonuc();tonla();if(odak){q('.ac-ad').focus({preventScroll:true});q('.ac-kartlar').scrollIntoView(Object.assign({block:'nearest'},kay))}
}
function sonuc(){
var eski=q('.at-bitis');if(eski)eski.remove();
var ad=secim(sh),d=S.slice(6).map(x=>x.split('|')).filter(x=>x[0]===ad)[0],m=S[4],i,bos=[1,2].map(k=>{return(sh+k)% 3}).filter(s=>{return!secim(s)})[0];
i=d?d[1].split('-'):[0,0];m=m.split(' ');koy('.ac-metin',[m.slice(0,i[0]).join(' ')+' ',el('mark',{},m.slice(i[0],i[1]).join(' ')),' '+m.slice(i[1]).join(' ')]);
koy('.ac-yanit',[d?d[2]:'Metinde bir ipucu ara. Birkaç duygu bir arada olabilir, en baskın bulduğunu seç.']);
koy('.ac-ileri',!d?[]:[el('p',{class:'kucuk soluk'},'Öteki duyguları da seçip ses çizgisini karşılaştırabilirsin.'),bos!=null?dug(['Sahneyi değiştir',a.ikon('arrow-right')],()=>{sahneye(bos,true)}):dug(['Üç sesi yan yana gör',a.ikon('chevron-down')],()=>{yan.scrollIntoView(kay);q('.ac-yan h3').focus({preventScroll:true})})]);
[].forEach.call(q('.ac-kartlar').children,(b,i)=>{var s=secim(i),k=b.lastChild;b.setAttribute('aria-pressed',String(i===sh));k.dataset.kume=s?kume(s):'';k.replaceChildren(s?nokta():'',s||(i===sh?'Şimdi burada':'Bakılmadı'))});
yan.hidden=!(d&&bos==null);if(!yan.hidden)yanYana();
}
function cumleye(n,odak){
no=n % 8;c=CUMLE[no][0];simdi=null;iz.replaceChildren();sakla();sayac.textContent='Cümle '+(no+1)+' / 8';
koy('.ac-kartlar',CUMLE[no].slice(1).map((s,i)=>el('button',{type:'button',class:'ac-kart',onclick:()=>{sahneye(i)}},[el('span',{class:'ac-kucuk','aria-hidden':'true',html:'<svg viewBox="100 40 440 270" preserveAspectRatio="xMidYMid slice">'+ciz(s[5])+'</svg>'}),el('strong',{},s[0]),el('small',{})])));sahneye(0,odak);
}

/* Üç ses yan yana ve bitiş */
function yanYana(){
koy('.ac-yan',[el('h3',{tabindex:'-1'},'“'+c+'” üç ayrı ses'),el('ul',{},CUMLE[no].slice(1).map((s,i)=>{var ad=secim(i);return el('li',{'data-kume':kume(ad)},[el('div',{class:'ac-mini','aria-hidden':'true',html:'<svg viewBox="70 0 420 118">'+mini(c,ad,s[3])+'</svg>'}),el('div',{},[el('strong',{},s[0]),el('p',{class:'ac-mad'},[nokta(),ad]),el('p',{class:'kucuk soluk'},TON[ad][7])])])})),
el('p',{class:'ac-dene'},[el('strong',{},'Sıra sende: '),'Cümleyi bu duygularla, yüksek sesle ya da içinden söyle. Sesin nerede yükseliyor, nerede yavaşlıyor?']),
el('div',{class:'at-dugmeler'},[dug(['Sıradaki cümle',a.ikon('arrow-right')],()=>{cumleye(no+1,true)}),dug('Burada bitir',bitti,'ikincil')])]);
}
function bitti(){
sus();var L=[0,1,2].map(secim),tek=L.filter((x,i)=>L.indexOf(x)===i),kac=CUMLE.filter((x,i)=>tamam(i)).length;
if(kac<8)a.kaydet({no:(no+1)% 8,sec:sec});else a.kaydet(null); /* hepsi bittiyse “Baştan” temiz başlar */
a.bitir({baslik:'Sözcükler aynı, ses başka',metin:'“'+c+'” sözünü üç sahnede '+(tek.length>1?kucuk(tek.slice(0,-1).join(', ')+' ve '+tek[tek.length-1]):'de '+kucuk(tek[0]))+' ile okudun. Başka biri aynı sahnelerde başka bir ses duyabilir. Bir sözün nasıl söylendiğinden emin olamazsan sormak iyi bir yoldur. '+(kac<8?'Sekiz cümleden '+kac+' tanesini tamamladın.':'Sekiz cümlenin hepsini tamamladın.'),duygular:tek,not:'Aynı Cümle: “'+c+'” '+L.map((x,i)=>CUMLE[no][i+1][0]+': '+kucuk(x)).join('; ')+'.'});
}
if(kayit&&kayit.sec)Object.keys(kayit.sec).forEach(k=>{if(/^[0-7]-[0-2]$/.test(k)&&TON[kayit.sec[k]])sec[k]=kayit.sec[k]});
cumleye(+(kayit&&kayit.no!=null?kayit.no:kayit)||0);if(document.fonts)document.fonts.load('600 34px Literata').then(()=>{if(kok.isConnected)tonla(true)});
return ()=>{if(sen)sen.cancel()};
}
});
