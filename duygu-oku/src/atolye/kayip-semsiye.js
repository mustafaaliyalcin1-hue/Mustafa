// KAYIP ŞEMSİYE — dallanan resimli öykü: 6 yol ayrımı, 6 son. Çizimler aşağıdaki küçük parçalardan kurulur (400x300).
var KOYU='#24323b',HARDAL='#e2a52b',HARDAL2='#c4861a',YAMA='#3f74a8',TEN='#e9b791',TEN2='#f0c6a4';
function cz(d,renk,k,ek){return '<path d="'+d+'" fill="none" stroke="'+renk+'" stroke-width="'+k+'" stroke-linecap="round" stroke-linejoin="round"'+(ek||'')+'/>';}
function dolu(d,renk,ek){return '<path d="'+d+'" fill="'+renk+'"'+(ek||'')+'/>';}
function kutu(x,y,g,h,renk,r){return '<rect x="'+x+'" y="'+y+'" width="'+g+'" height="'+h+'" fill="'+renk+'"'+(r?' rx="'+r+'"':'')+'/>';}
function yer(x,y,s,ic,don){return '<g transform="translate('+x+' '+y+') scale('+(Array.isArray(s)?s.join(' '):s)+')'+(don?' rotate('+don+')':'')+'">'+ic+'</g>';}
function yag(x,y,g,h,n,renk){ // yağmur: aynı desen iki kez, aşağı kayar
var d='',i,s=7;function r(){s=(s*73+41)% 997;return s / 997;}
for(i=0;i<n;i++){var px=r()*(g+30),py=r()* 300,b=9+r()* 11;d+='M'+px.toFixed(0)+' '+(py-300).toFixed(0)+'l-3 '+b.toFixed(0)+'M'+px.toFixed(0)+' '+py.toFixed(0)+'l-3 '+b.toFixed(0);}
return '<svg x="'+x+'" y="'+y+'" width="'+g+'" height="'+h+'"><g class="ks-yag">'+cz(d,renk||'#d7e8ec',1.5,' opacity=".6"')+'</g></svg>';
}
/* Şemsiye: tutma yeri 0,0 */
function acikS(x,y,s,don){
return yer(x,y,s,cz('M0 -108V26q0 9 8 9t8 -8','#5a3c28',4)+dolu('M-66 -52Q-62 -106 0 -110Q62 -106 66 -52Q55 -62 44 -52Q33 -62 22 -52Q11 -62 0 -52Q-11 -62 -22 -52Q-33 -62 -44 -52Q-55 -62 -66 -52Z',HARDAL)+
 dolu('M0 -110Q24 -92 22 -52Q33 -62 44 -52Q42 -92 0 -110Z',YAMA)+'<g fill="#e8f0f6"><circle cx="24" cy="-84" r="2.2"/><circle cx="32" cy="-73" r="2.2"/><circle cx="28" cy="-63" r="2.2"/><circle cx="37" cy="-61" r="2"/></g>'+
 dolu('M0 -110Q-62 -106 -66 -52Q-55 -62 -44 -52Q-42 -92 0 -110Z',HARDAL2)+cz('M0 -110Q-24 -92 -22 -52M0 -110V-53',HARDAL2,1.5)+cz('M0 -110Q24 -92 22 -53M0 -110Q42 -92 44 -53','#f7e6bd',1.6,' stroke-dasharray="3 3"')+cz('M0 -110v-7','#5a3c28',3.5),don);
}
function kapaliS(x,y,s,don){
return yer(x,y,s,cz('M0 14V-4q0 -10 8 -10t8 8','#5a3c28',4)+cz('M0 84v10','#5a3c28',3)+dolu('M-6 12Q-13 36 0 88Q13 36 6 12Z',HARDAL)+dolu('M1 12Q9 40 0 88Q13 36 6 12Z',YAMA)+'<g fill="#e8f0f6"><circle cx="7" cy="26" r="1.5"/><circle cx="8" cy="38" r="1.5"/><circle cx="6" cy="50" r="1.5"/></g>'+cz('M-9 32Q0 37 10 32','#8a5b12',2.5),don);
}
/* İnsan: ayak ucu 0,0; boy ~150. o: kim, yuz, sol/sag (kol yolu), bacak, sirt, bak */
var KISI={
s:{mont:'#2f7f74',kol:'#276a61',pan:'#34435a',sac:'#33241d',ten:TEN,ayak:'#c8553d'},
h:{mont:'#a24a63',kol:'#873b51',pan:'#3d3a55',sac:'#7a4426',ten:TEN2,ayak:'#e8d9bb'},
r:{mont:'#51657a',kol:'#8fa6b8',pan:'#39444f',sac:'#c9cdd0',ten:TEN,ayak:KOYU}
};
var AGIZ={duz:'M-4 -112H4',gulus:'M-6 -114Q0 -107 6 -114',kizgin:'M-5 -110.5Q0 -113 5 -111.5',endise:'M-4 -111.5Q0 -113.5 4 -111.5',saskin:'M-1 -111h2'};
var KAS={duz:'M-10 -130h6M4 -130h6',gulus:'M-10 -130q3 -2 6 0M4 -130q3 -2 6 0',endise:'M-10 -128l6 -3M4 -131l6 3',saskin:'M-10 -132q3 -3 6 -1M4 -133q3 -2 6 1',kizgin:'M-10 -132l6 3M4 -129l6 -3'};
function kafa(o){
var k=KISI[o.kim],b=o.bak||0,y=o.yuz||'duz',c='';
if(o.kim==='h')c+=dolu(o.sirt?'M-5 -128Q-12 -100 -6 -80Q0 -74 6 -80Q12 -100 5 -128Z':b<0?'M10 -136Q28 -132 24 -104Q22 -96 17 -98Q18 -116 8 -122Z':'M-10 -136Q-28 -132 -24 -104Q-22 -96 -17 -98Q-18 -116 -8 -122Z','#693920');
c+='<ellipse cx="0" cy="-122" rx="16" ry="18" fill="'+k.ten+'"/>';
if(o.sirt)return c+dolu('M-17 -118Q-20 -143 0 -143Q20 -143 17 -118Q12 -106 0 -105Q-12 -106 -17 -118Z',k.sac)+(o.kim==='h'?cz('M-5 -124H5','#e8d9bb',4)+dolu('M-5 -122Q-11 -100 -6 -82Q0 -76 6 -82Q11 -100 5 -122Z','#693920'):'');
c+='<circle cx="'+(b<0?15:-15)+'" cy="-120" r="4" fill="'+k.ten+'"/>';
c+=yer(b,0,1,'<circle cx="-6" cy="-122" r="2" fill="#2a211d"/><circle cx="6" cy="-122" r="2" fill="#2a211d"/>'+cz(KAS[y],'#4a3227',1.8)+cz(AGIZ[y],'#8c4a3c',y==='saskin'?5:1.9)+cz('M1 -120l1.5 4h-2.5','#c58a68',1.2)+(o.kim==='r'?cz('M-12 -122a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0M1 -122a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0',KOYU,1.3)+dolu('M-8 -112Q0 -119 8 -112Q0 -111 -8 -112Z','#aeb4b8'):'<g fill="#e08e73" opacity=".5"><circle cx="-9" cy="-116" r="2.6"/><circle cx="9" cy="-116" r="2.6"/></g>'));
if(o.kim==='s')c+=o.kapsun?dolu('M-18 -104Q-24 -147 0 -147Q24 -147 18 -104L12 -108Q17 -134 0 -136Q-17 -134 -12 -108Z',k.kol):dolu('M-17 -121Q-21 -144 -2 -144Q8 -148 14 -140Q20 -134 17 -121Q14 -131 7 -133Q-2 -127 -12 -132Q-15 -128 -17 -121Z',k.sac);
else if(o.kim==='h')c+=dolu('M-17 -120Q-20 -143 0 -143Q20 -143 17 -120Q14 -130 5 -135Q-6 -128 -14 -130Q-16 -126 -17 -120Z',k.sac);
else c+=dolu('M-17 -118Q-20 -136 -11 -138Q-14 -128 -14 -118ZM17 -118Q20 -136 11 -138Q14 -128 14 -118Z',k.sac);
return c;
}
function kisi(x,y,s,o){
var k=KISI[o.kim],b={dur:['M-8 -50V-7','M8 -50V-7',-8,-5,8,-5],yuru:['M-6 -50L-13 -28L-19 -8','M6 -50L12 -28L13 -7',-20,-6,14,-5],kos:['M-5 -50L-13 -30L-32 -24','M5 -50L17 -31L14 -8',-34,-22,15,-6]}[o.bacak||'dur'],yn=(o.bak||0)<0?-1:1,ic='';
function ayak(ax,ay){return o.sirt?cz('M'+(ax-2)+' '+ay+'h4',k.ayak,10):cz('M'+(ax-1)+' '+ay+'h'+6*yn,k.ayak,9);}
function kol(d){var u=d.split(/[ L]/).slice(-2);return cz(d,k.kol,11)+'<circle cx="'+u[0]+'" cy="'+u[1]+'" r="5.6" fill="'+k.ten+'"/>';}
var sol=kol(o.sol||'M-17 -95L-23 -74L-21 -54'),sag=kol(o.sag||'M17 -95L23 -74L21 -54');
ic+=cz(b[0],k.pan,13)+cz(b[1],k.pan,13)+ayak(b[2],b[3])+ayak(b[4],b[5]);
if(o.sirt||o.arkaSol)ic+=o.arkaSol?sol:sol+sag;
ic+=kutu(-5,-110,10,12,o.sirt?k.sac:k.ten)+dolu('M-19 -97Q-17 -106 -6 -106H6Q17 -106 19 -97L22 -46Q0 -39 -22 -46Z',k.mont);
if(o.sirt)ic+=kutu(-15,-98,30,40,o.kim==='s'?'#d8a13c':'#4b5c8c',9)+kutu(-10,-78,20,15,o.kim==='s'?'#c18a28':'#3e4d78',4);
else{ic+=cz('M0 -101V-45',k.kol,1.6);if(o.kim!=='r')ic+=cz('M-12 -104Q-14 -84 -13 -70M12 -104Q14 -84 13 -70',o.kim==='s'?'#d8a13c':'#4b5c8c',4);if(o.kim==='s'&&!o.kapsun)ic+=cz('M-10 -102Q0 -95 10 -102',k.kol,6);}
ic+=kafa(o);if(!o.sirt)ic+=o.arkaSol?sag:sol+sag;if(o.ust)ic+=o.ust;
return yer(x,y,s,ic);
}
/* Mekânlar */
function sokak(gok){
var c=kutu(0,0,400,300,gok||'#6d8c99'),i,H=[[0,70,84,'#587583'],[84,48,74,'#4d6876'],[158,86,70,'#5b7986'],[228,58,88,'#506c7a'],[316,78,84,'#587583']];
H.forEach(function(h,n){c+=kutu(h[0],h[1],h[2],170,h[3])+kutu(h[0] - 2,h[1] - 6,h[2]+4,8,'#42596a');for(i=0;i<6;i++)c+=kutu(h[0]+13+(i%2)*(h[2] / 2-4),h[1]+16+Math.floor(i / 2)* 32,17,20,(i+n)% 3?'#3d5463':'#f1cf86',2);});
c+=kutu(0,190,400,10,'#8b9ba0')+kutu(0,200,400,38,'#4c5d67')+cz('M10 219h46M110 219h46M210 219h46M310 219h46','#9fb0b5',3)+kutu(0,238,400,6,'#a9b5b5')+kutu(0,244,400,56,'#7b8b90');
return c+cz('M0 270H400M70 244L48 300M170 244L160 300M270 244L276 300M360 244L388 300','#6c7c82',1.6)+'<g fill="#a3b9c0" opacity=".7"><ellipse cx="70" cy="286" rx="42" ry="5"/><ellipse cx="318" cy="258" rx="40" ry="4"/></g>';
}
function saganak(n){return yag(0,0,400,300,n);}
function lamba(x){return cz('M'+x+' 250V70q0 -14 16 -14h6','#2f4250',5)+dolu('M'+(x+14)+' 54h22l5 12h-32z','#2f4250')+dolu('M'+(x+11)+' 66h28l-4 6h-20z','#ffe0a0');}
function koridor(sabah){
var g=sabah?'#cfe3e6':'#7b98a4',c=kutu(0,0,400,300,sabah?'#f3e8d0':'#e3dac6')+kutu(0,128,400,100,sabah?'#9dbfb1':'#86a99d')+kutu(0,124,400,6,'#6d9084')+kutu(0,228,400,72,'#b9a68a')+kutu(0,224,400,6,'#8f7d64');
c+=dolu('M0 262H400M90 230L40 300M200 230V300M310 230L360 300','none',' stroke="#a59275" stroke-width="2"');
c+=kutu(258,34,128,194,'#5b4333',3)+kutu(266,42,53,178,g)+kutu(325,42,53,178,g);
c+=dolu('M266 172q20 -14 53 -8v56h-53zM325 162q30 -8 53 6v52h-53z',sabah?'#8fb58a':'#5d7f78')+dolu('M284 150a15 17 0 1 1 1 0zM284 148v24h4v-24z',sabah?'#6f9f6c':'#4c6d68');
if(sabah)c+='<circle cx="352" cy="78" r="13" fill="#fbe3a0"/>'+dolu('M258 228L190 300H330L386 228Z','#fff3cf',' opacity=".35"');else c+=yag(266,42,53,178,26)+yag(325,42,53,178,24);
return c+kutu(311,124,5,26,'#d9b15a',2)+kutu(328,124,5,26,'#d9b15a',2);
}
function pano(x,y){return kutu(x,y,92,58,'#8a6242',3)+kutu(x+4,y+4,84,50,'#d9b98a')+kutu(x+11,y+11,22,28,'#f7f1e1')+kutu(x+39,y+10,19,19,'#9fc3cf')+kutu(x+64,y+14,18,26,'#f0c9b1')+cz('M'+(x+15)+' '+(y+19)+'h14m-14 6h14m-14 6h9','#a99b85',1.6)+kutu(x+40,y+35,18,12,'#f3dc9a');}
function stant(x,y,ic){return '<ellipse cx="'+x+'" cy="'+(y+2)+'" rx="30" ry="6" fill="#8d7b60"/>'+cz('M'+(x-24)+' '+(y-40)+'h48','#2c4a52',5)+(ic||'')+dolu('M'+(x-25)+' '+(y-31)+'h50l-5 32h-40z','#3b646e')+cz('M'+(x-25)+' '+(y-31)+'V'+(y-40)+'M'+(x+25)+' '+(y-31)+'V'+(y-40)+'M'+(x-10)+' '+(y-25)+'l1 20M'+(x+10)+' '+(y-25)+'l-1 20','#2c4a52',3);}
function sacakta(ara){
var c=kutu(0,0,400,300,ara?'#a9c5c9':'#76939e')+dolu('M150 150q40 -34 80 -8q44 -40 90 -4q44 -22 80 6v70H150z',ara?'#6f9a80':'#56786f')+(ara?'<circle cx="318" cy="72" r="20" fill="#fbe7b0"/>'+dolu('M222 92a16 16 0 0 1 28 -12a20 20 0 0 1 37 6a13 13 0 0 1 2 26h-62a11 11 0 0 1 -5 -20z','#e4ecea'):'');
c+=cz('M190 206V160M222 206V160M254 206V160M286 206V160M318 206V160M350 206V160M382 206V160M176 170H400','#3c5560',4)+kutu(0,206,400,94,ara?'#97a5a2':'#75878c')+'<g fill="'+(ara?'#c6dadb':'#8fa8b0')+'"><ellipse cx="318" cy="250" rx="52" ry="8"/><ellipse cx="236" cy="282" rx="40" ry="6"/></g>';
c+=yag(150,22,250,278,ara?12:60);
c+=kutu(0,0,160,300,'#b9785a')+cz('M0 60H160M0 90H160M0 120H160M0 150H160M0 180H160M0 210H160M90 60V90M130 90V120M130 150V180','#a5684c',2)+kutu(28,78,92,160,'#5b4333',3)+kutu(36,86,36,146,'#e9cf94')+kutu(77,86,36,146,'#e9cf94')+kutu(0,236,178,64,'#a39a8b')+kutu(0,234,180,6,'#867d6f');
c+=dolu('M0 0H214L200 34H0Z','#4a5f69')+kutu(0,32,202,8,'#35474f');for(var i=0;i<(ara?3:8);i++)c+=cz('M'+(ara?60+i*62:12+i*26)+' 44v'+(ara?5:11),'#dceaed',2.6);return c;
}
var ELUZAT='M17 -95L32 -84L46 -78',ELSOL='M-17 -95L-32 -84L-46 -78',TUTSAG='M17 -95L30 -80L25 -99',TUTSOL='M-17 -95L-30 -80L-25 -99',ELBAS='M17 -95L31 -118L16 -142',ELBASS='M-17 -95L-31 -118L-16 -142';
var CANTA=kutu(-28,-158,56,17,'#4b5c8c',7)+cz('M-12 -158q12 -10 24 0','#3e4d78',3);
var CIZ={
basla:function(){return koridor()+pano(26,44)+stant(222,246,kapaliS(228,154,.95,5))+kisi(126,272,1.06,{kim:'s',yuz:'endise',bak:4});},
al:function(){return sokak()+lamba(196)+kisi(318,200,.66,{kim:'h',yuz:'endise',bak:-4,bacak:'kos',sol:ELBASS,sag:ELBAS,ust:CANTA})+saganak(70)+acikS(131,185,1.12)+kisi(104,288,1.06,{kim:'s',yuz:'endise',bak:5,bacak:'yuru',sag:TUTSAG});},
ara:function(){return koridor()+pano(22,40)+'<circle cx="182" cy="66" r="21" fill="#f7f1e1" stroke="#5b4333" stroke-width="4"/>'+cz('M182 66V53M182 66l9 5',KOYU,3)+kisi(98,250,1.12,{kim:'r',yuz:'duz',bak:4,sag:'M17 -95L34 -80L52 -78'})+kutu(24,190,150,12,'#7d5638',3)+kutu(32,202,134,76,'#9a6d48')+kutu(44,214,50,52,'#865c3b',3)+kutu(104,214,50,52,'#865c3b',3)+kutu(40,178,40,12,'#e9e2d0',2)+kisi(232,280,1.02,{kim:'s',yuz:'endise',bak:-5,sol:ELSOL})+kapaliS(184,196,.86,14);},
bekle:function(){return sacakta()+kisi(50,268,1,{kim:'s',yuz:'saskin',bak:5,sol:'M-17 -95L-20 -72L-4 -70',sag:'M17 -95L20 -74L6 -66'})+acikS(228,178,1.05)+kisi(253,276,1,{kim:'h',yuz:'gulus',bak:-5,sol:TUTSOL});},
seslen:function(){return sokak()+lamba(20)+acikS(151,182,1.1)+kisi(124,284,1.05,{kim:'s',yuz:'endise',bak:5,sag:TUTSAG})+saganak(64)+kisi(272,284,1.05,{kim:'h',yuz:'kizgin',bak:-5,sol:ELSOL})+'<g fill="#cfe4ea"><path d="M250 158q-4 7 0 9q4 -2 0 -9zM296 150q-4 7 0 9q4 -2 0 -9zM290 172q-4 7 0 9q4 -2 0 -9z"/></g>';},
sabah:function(){return koridor(1)+pano(22,44)+stant(196,244)+kisi(138,270,1.02,{kim:'h',yuz:'endise',bak:5,sag:'M17 -95L31 -86L41 -70'})+kisi(330,284,1.08,{kim:'s',yuz:'endise',bak:-5,sol:'M-17 -95L-24 -76L-25 -62'})+kapaliS(303,218,.72,4);},
birlikte:function(){return sokak('#7f95a0')+lamba(306)+saganak(40)+kisi(172,284,1.02,{kim:'s',sirt:1,bacak:'yuru'})+kisi(234,284,.98,{kim:'h',sirt:1,bacak:'yuru',sol:TUTSOL})+acikS(207,182,1.42)+'<g fill="#8fa9b2" opacity=".8"><ellipse cx="204" cy="292" rx="66" ry="5"/></g>';},
not:function(){return koridor()+pano(26,30)+yer(300,206,.42,KACAN)+yag(266,42,53,178,18)+yer(120,268,1.7,stant(0,0,kapaliS(6,-86,.92,6)))+cz('M130 116Q148 118 158 130','#8a5b12',2)+'<g transform="translate(0 -18) rotate(7 190 164)">'+kutu(152,140,82,58,'#fffaf0',2)+cz('M162 153h58M162 164h62M162 175h52M162 186h30','#7c8a94',2.2)+'</g>';},
sacak:function(){return sacakta(1)+kutu(24,226,118,9,'#7d5638',3)+cz('M36 234v32M130 234v32','#5f4029',6)+kisi(150,274,1.04,{kim:'s',yuz:'gulus',bak:5,sag:'M17 -95L33 -92L48 -98'})+cz('M206 152v7M200 170v5','#e6f1f2',3);},
soz:function(once){var d=once==='seslen';return(d?sokak()+lamba(16)+saganak(34)+kutu(0,0,400,26,'#4a5f69')+dolu('M0 26H400L388 44H12Z','#a24a4a')+dolu('M52 26h40l-4 18h-38zM132 26h40l-1 18h-39zM212 26h40l2 18h-39zM292 26h40l6 18h-40z','#f0e4cc'):koridor(1)+pano(150,30))+kisi(138,284,1.1,{kim:'s',yuz:'endise',bak:4,sag:ELUZAT})+kisi(252,284,1.08,{kim:'h',yuz:'duz',bak:-4,sol:ELSOL})+kapaliS(195,190,.86,0);},
sessiz:function(){return koridor(1)+pano(120,34)+kutu(0,0,66,300,'#d9c9a8')+kutu(60,0,8,300,'#b7a582')+kisi(98,262,.9,{kim:'s',yuz:'endise',bak:5,sol:'M-17 -95L-24 -80L-32 -78'})+kutu(0,0,60,300,'#d9c9a8')+stant(282,262)+kisi(226,284,1.1,{kim:'h',yuz:'saskin',bak:5,sag:'M17 -95L28 -76L16 -72',sol:'M-17 -95L-22 -74L-4 -66'})+kapaliS(238,184,.8,12)+'<g fill="#f0c6a4"><circle cx="238" cy="200" r="6"/><circle cx="228" cy="212" r="6"/></g>';},
yarim:function(){return sokak('#64818e')+lamba(24)+acikS(312,182,.82)+kisi(292,262,.8,{kim:'h',sirt:1,bacak:'yuru',sag:TUTSAG})+saganak(80)+kisi(120,290,1.12,{kim:'s',yuz:'endise',bak:5,kapsun:1,sol:'M-17 -95L-23 -76L-12 -62',sag:'M17 -95L23 -76L12 -62'});}
};
var KACAN=kisi(0,0,1,{kim:'s',sirt:1,bacak:'yuru',sol:ELBASS,sag:ELBAS});
var GIZ=' aria-hidden="true">';
function resim(ic){return '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"'+GIZ+ic+'</svg>';}
var KAPAK='<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#6d8c99"/>'+yer(-6,-62,.84,sokak())+dolu('M0 118H320V180H0Z','#4f7063')+dolu('M112 180Q128 146 44 118H84Q150 140 140 180ZM144 180Q160 146 152 118H178Q180 146 196 180ZM200 180Q196 142 246 118H286Q214 146 228 180Z','#a9b5b5')+lamba(276).replace('250V70','134V70')+yag(0,0,320,180,60)+kisi(138,173,.68,{kim:'s',sirt:1})+kisi(186,173,.67,{kim:'h',sirt:1,sol:TUTSOL})+acikS(169,107,.86)+'</svg>';

/* ---------- Öykü ---------- */
// t: metin, d: Sarp’ın aklından geçen, s: [seçenek, gidilecek yer]; sonlarda S/H: [duygu, nedeni], soru
var O={
basla:{ad:'Kapının Önü',yer:'Sarp’ın şemsiyeyi ilk gördüğü an',alt:'Okul koridorunda Sarp, şemsiyelikteki tek şemsiyeye bakıyor. Dışarısı yağmurlu.',
 t:['Son zil çalalı on dakika oldu. Sarp dolabını toplarken oyalandı; şimdi koridorda ondan başka kimse yok. Yağmur, kapının camına avuç avuç vuruyor.','Şemsiyelikte tek bir şemsiye duruyor. Hardal sarısı, bir dilimi mavi puantiyeli kumaşla yamanmış. Sarp’ınki evde, portmantoda asılı. Otobüs yedi dakika sonra geçecek.'],
 d:'Herkes çıktı. Demek ki biri bunu unutmuş. Ya da unutmamış.',s:[['Şemsiyenin kimin olduğunu sor.','ara'],['Saçağın altına çık, yağmurun hafiflemesini bekle.','bekle'],['Şemsiyeyi al. Yarın geri getirirsin.','al']]},
al:{ad:'Köşe Başı',yer:'şemsiyeyle sokakta yürürken',alt:'Sarp sarı şemsiyeyle yürüyor. Karşıda Hazal, çantası başında koşuyor.',
 t:['Şemsiye tok bir sesle açılıyor. Damlalar yamalı dilimden kayıp Sarp’ın omzunun yanına düşüyor. Kuru kalmak güzel. Yine de sap, elinde olduğundan ağır duruyor.','Köşeyi dönünce karşı kaldırımda Hazal’ı görüyor; okul kütüphanesinde kitap yerleştiren kız. Çantasını başına tutmuş, koşuyor. İki adımda bir dönüp okula doğru bakıyor.'],
 d:'Neden okula bakıyor? Belki birini bekliyor. Belki de bir şey arıyor.',s:[['Hazal’a seslen.','seslen'],['Başını eğ, durağa yürümeyi sürdür.','sabah']]},
ara:{ad:'Nöbetçi Masası',yer:'Rıza Amca’ya sorduğu an',alt:'Sarp, nöbetçi masasındaki Rıza Amca’ya kapalı şemsiyeyi gösteriyor.',
 t:['Sarp şemsiyeyi nöbetçi masasına götürüyor. Rıza Amca gözlüğünü düzeltip yamaya bakıyor.','“Bunu bir kızın elinde gördüm,” diyor. “Kütüphanede kitap yerleştirenlerden. Çıktı mı, hâlâ yukarıda mı, bilemedim.” Duvardaki saat ilerliyor. Otobüse dört dakika kaldı.'],
 d:'Kütüphane üst katta. Çıkarsam otobüsü kaçırabilirim. Çıkmazsam da bir yolu vardır belki.',s:[['Kütüphaneye çık, sahibini bul.','birlikte'],['Şemsiyeyi yerine koy, sapına bir not bağla.','not']]},
bekle:{ad:'Saçağın Altı',yer:'yağmurun dinmesini beklerken',alt:'Sarp saçağın altında bekliyor. Hazal sarı şemsiyeyi açmış, ona bakıyor.',
 t:['Saçaktan inen su, kapının önüne ince bir perde çekmiş. Sarp kollarını önünde kavuşturup duvara yaslanıyor. Otobüsü önünden geçip gidiyor.','Arkasındaki kapı açılıyor. Kütüphanede kitap yerleştiren Hazal, elinde hardal sarısı şemsiyeyle çıkıyor. Şemsiyeyi açıp bir adım atıyor, sonra dönüyor. “Durağa mı?” diye soruyor.'],
 d:'Aslında sığarız. Ama ya sırf nazik olmak için sorduysa?',s:[['“Evet. İkimiz sığar mıyız?” de.','birlikte'],['“Sağ ol, ben biraz daha beklerim,” de.','sacak']]},
seslen:{ad:'Karşı Kaldırım',yer:'Hazal’la yüz yüze geldiği an',alt:'Hazal yağmurda ıslanmış, kaşları çatık, Sarp’ın elindeki şemsiyeye uzanıyor.',
 t:['“Hazal!” Kız duruyor. Önce Sarp’ı, sonra şemsiyeyi görüyor. Karşıya geçerken kaşları çatık.','“O benim,” diyor nefes nefese. “Kütüphanede işim bitince indim, yoktu. Her yere baktım.” Eli yamalı dilime uzanıyor, havada kalıyor. Sarp’tan bir söz bekliyor.'],
 d:'Yüzüm yanıyor. Kötü bir niyetim yoktu. Ama o benim niyetimi göremez ki.',s:[['“Ben aldım. Sorup öğrenmem gerekirdi,” de.','soz'],['“Sahipsiz sandım,” de, şemsiyeyi uzat.','yarim']]},
sabah:{ad:'Ertesi Sabah',yer:'şemsiyeliğin boş durduğu sabah',alt:'Hazal boş şemsiyeliğe bakıyor. Sarp kapıda, şemsiye elinde.',
 t:['O akşam Sarp şemsiyeyi kurusun diye banyoda açık bırakıyor. Ders çalışırken iki kez gidip bakıyor. Yamanın dikişleri elle, küçük küçük atılmış.','Sabah okula erken geliyor. Hazal, boş şemsiyeliğin başında. Arkasına bakıyor, dolapların yanına bakıyor. Sarp’ı henüz görmedi.'],
 d:'Söylersem kızabilir. Söylemezsem dün geceden beri kafamda dönen şey dönmeye devam eder.',s:[['Yanına git, olanı anlat.','soz'],['O gidince şemsiyeyi sessizce yerine bırak.','sessiz']]},
birlikte:{ad:'Tek Şemsiye, İki Kişi',son:1,renk:'#e2a52b',alt:'Sarp ile Hazal aynı sarı şemsiyenin altında yürüyor.',
 once:{ara:'Hazal üst katta, son kitabı rafa koyuyor. Şemsiyeyi Sarp’ın elinde görünce şaşırıyor, sonra gülüyor. “Sahibini mi aradın?” Merdivenleri birlikte iniyorlar. Otobüs çoktan gitmiş, bir sonrakine yirmi dakika var.',bekle:'“Sığarız,” diyor Hazal, şemsiyeyi biraz yukarı kaldırarak. “Herkesin bir omzu ıslanır, o kadar.”'},
 t:['Yolda yamayı anlatıyor. Rüzgârda yırtılmış, anneannesi elle dikmiş. “Yenisini alalım dediler, istemedim.” Durağa vardıklarında Sarp’ın sol omzu, Hazal’ın sağ omzu ıslak. İkisi de bunu söylemiyor.'],
 S:[['Tedirginlik','İlk adımlarda ne konuşacağımı bilemedim. Yürüdükçe azaldı ama hemen kaybolmadı.'],['Merak','Yamanın bir hikâyesi varmış. Şemsiyeye başka gözle bakmaya başladım.'],['Rahatlama','Bir yere kadar tek başıma idare ediyordum. Yanımda biri olunca omuzlarım gevşedi.']],
 H:[['Sevinç','Anneannemin yamasını birine anlatmak hoşuma gitti.'],['Özlem','Anlatırken anneannemi özlediğimi fark ettim. Hafta sonu onu arayacağım.']],ek:['Hayret','Öfke'],soru:'İkisi de ıslanan omzunu söylemedi. Sence neden?'},
not:{ad:'Sapta Bir Not',son:1,renk:'#4f8fbf',alt:'Şemsiyenin sapına bir kâğıt bağlı. Sarp yağmurda durağa gidiyor.',
 t:['Sarp defterinden bir sayfa koparıp yazıyor: “Bu şemsiyenin sahibi kütüphanede olabilir. Lütfen yerinde kalsın.” Kâğıdı sapa bağlıyor, çantasını başına tutup çıkıyor. Otobüse ucu ucuna yetişiyor. Saçlarından damlayan su ensesine iniyor.','Hazal merdivenlerden indiğinde koridor boş. Notu iki kez okuyor. Etrafına bakıyor, el yazısını tanımıyor. Kâğıdı katlayıp cebine koyuyor.'],
 S:[['Rahatlama','Islandım ama aklım şemsiyede kalmadı.'],['Merak','Notu kim okudu? Belki hiç öğrenemeyeceğim. Otobüste hep bunu düşündüm.'],['Gurur','Kimse görmedi. Yine de yaptığım şey içime sindi.']],
 H:[['Hayret','Biri benim şemsiyemi düşünmüş, adını da yazmamış.'],['Minnettarlık','Teşekkür edecek birini aradım, bulamadım. Notu o yüzden sakladım.']],ek:['Pişmanlık','Kıskançlık'],soru:'Hazal notu yazanı bulsa ona ilk ne derdi?'},
sacak:{ad:'Dinen Yağmur',son:1,renk:'#6f9a80',alt:'Güneş görünüyor. Sarp saçağın altından elini uzatmış.',
 t:['“Peki,” diyor Hazal. Birkaç adım sonra dönüp el sallıyor. Sarı şemsiye köşede kayboluyor.','Sarp yağmuru dinliyor. Önce oluktan akan suyun sesi azalıyor, sonra damlalar seyreliyor. Yirmi dakika sonra bulutların arasında açık bir yer var. Elini uzatıyor, avucuna tek bir damla düşüyor. Durağa kuru varıyor. Aklında bir soru var: “Sığar mıydık?”'],
 S:[['Kararsızlık','“Evet” ile “beklerim” arasında kaldım. Karar vermeden ağzımdan “beklerim” çıktı.'],['Pişmanlık','Küçük bir pişmanlık. Belki yolda konuşurduk.'],['Rahatlama','Yağmuru tek başıma dinlemek iyi de geldi. İnsan bazen yalnız kalmak istiyor.']],
 H:[['Merak','Neden gelmedi acaba? Belki yürümek istemedi, belki benden çekindi. Bilmiyorum.'],['Tedirginlik','Sorduğuma pişman değilim ama “hayır” duyunca bir an ne yapacağımı bilemedim.']],ek:['Kıskançlık','Öfke'],soru:'Sarp ertesi gün Hazal’ı görse aklındaki soruyu nasıl sorardı?'},
soz:{ad:'Geç Gelen Söz',son:1,renk:'#a24a63',alt:'Sarp kapalı şemsiyeyi Hazal’a uzatıyor.',
 once:{seslen:'Bir dükkânın tentesi altına geçiyorlar. Hazal bir süre konuşmuyor. “Kızdım,” diyor sonunda. “Ama böyle söylemen iyi oldu.”',sabah:'“Dün ben aldım,” diyor Sarp. “Yağmur çoktu, otobüs kaçıyordu. Kimseye sormadım.” Hazal önce şemsiyeye, sonra ona bakıyor. “Dün eve sırılsıklam gittim. Hâlâ kızgınım,” diyor. “Ama söylemen iyi oldu.”'},
 t:['Şemsiye bir elden ötekine geçiyor. Yamayı anneannesi dikmiş; Hazal onu bu yüzden o kadar aramış. “Bilmiyordum,” diyor Sarp. “Özür dilerim.” Hazal başını sallıyor. Her şey bir anda düzelmiyor ama artık ikisi de neyin bozulduğunu biliyor.'],
 S:[['Suçluluk','Hazal’ın ıslandığını öğrenince yaptığımın ona neye mal olduğunu anladım.'],['Utanç','Söylerken yüzüne bakmak zor geldi.'],['Rahatlama','Söz ağzımdan çıkınca içimdeki düğüm biraz çözüldü.']],
 H:[['Öfke','Şemsiyem bana sorulmadan alınmış. Özrü duyunca kızgınlığım hemen geçmedi.'],['Rahatlama','Kaybolmamış. Yama da yerinde.'],['Umut','Saklamadı, geldi söyledi. Zamanla ona güvenebilirim belki.']],ek:['Heyecan','Kıskançlık'],soru:'Hazal hem kızgın hem rahatlamış. Bu iki duygu sende hiç yan yana durdu mu?'},
sessiz:{ad:'Sessiz Geri Dönüş',son:1,renk:'#8a7fb5',alt:'Hazal şemsiyesini bulmuş, etrafına bakıyor. Sarp duvarın köşesinden onu izliyor.',
 t:['Zil çalıyor, Hazal sınıfına gidiyor. Sarp şemsiyeyi yerine bırakıp geri çekiliyor. Kumaşı kuru, düzgünce sarılmış.','Teneffüste Hazal onu buluyor. Eliyle yamayı yokluyor, koridora bakıyor. Duvarın köşesinde duran Sarp bir adım atıyor, duruyor, sonra kalabalığa karışıyor.'],
 S:[['Rahatlama','Şemsiye yerine döndü. Bu iyi geldi, ama yarım.'],['Suçluluk','Anlatmadığım kısım bende kaldı.'],['Kaygı','Ya anladıysa? Bütün gün bunu düşündüm.']],
 H:[['Sevinç','Anneannemin diktiği yamaya yeniden dokundum.'],['Hayret','Dün burada yoktu. Bugün kuru, üstelik sarılmış.'],['Tedirginlik','Biri aldı, biri bıraktı, kim olduğunu bilmiyorum. Onu buraya koyarken artık iki kez düşünürüm.']],ek:['Merak','Gurur'],soru:'Sarp o adımı atsaydı ağzından çıkan ilk cümle ne olurdu?'},
yarim:{ad:'Yarım Kalan Cümle',son:1,renk:'#587583',alt:'Hazal şemsiyesiyle uzaklaşıyor. Sarp kapüşonunu çekmiş, yağmurda duruyor.',
 t:['“Sahipsiz sandım.” Cümlede bir doğru payı var ama tamamı değil. Hazal şemsiyeyi alıyor. “Üstünde yama var,” diyor. “Sahipsiz şeyi kim yamar?”','Sarı şemsiye uzaklaşıyor. Sarp kapüşonunu çekiyor. Durağa kadar söylemediği öteki cümleyi içinden kuruyor: “Sormadan aldım.” Bunu yarın söylemek için hâlâ vakit var.'],
 S:[['Utanç','Yamayı söyleyince verecek cevap bulamadım.'],['Pişmanlık','Cümlenin öteki yarısını da söylemek isterdim.'],['Umut','Yarın ilk teneffüste onu bulabilirim. Cümle hazır.']],
 H:[['Öfke','Bana sormadan almış, bir de kolayına kaçmış gibi geldi.'],['Hayal kırıklığı','Olanı anlatmasını bekledim, eksiğini duydum.'],['Rahatlama','Kızgındım ama şemsiyem elimdeydi.']],ek:['Sevinç','Hayranlık'],soru:'Sarp’ın yerinde olsan yarın cümleye nasıl başlardın?'}
};
/* Harita: x yüzde, y piksel */
var YER={basla:[44,34],ara:[20,120],bekle:[44,120],al:[78,120],not:[9,210],birlikte:[31,210],sacak:[51,210],seslen:[71,210],sabah:[90,210],yarim:[58,300],soz:[76,300],sessiz:[93,300]};
var KENAR=[];Object.keys(O).forEach(function(k){(O[k].s||[]).forEach(function(x){KENAR.push(k+'>'+x[1]);});});
function simge(k){var o=O[k];return '<svg viewBox="0 0 32 32"'+GIZ+(o.son?dolu('M3 17Q4 5 16 4Q28 5 29 17Q25 13.5 20.5 17Q16 13.5 11.5 17Q7 13.5 3 17Z',o.renk)+cz('M16 4V25q0 3 3 3t3 -3M16 2.5V4','currentColor',2.2):dolu('M16 3Q26 15 26 20.5A10 9.5 0 0 1 6 20.5Q6 15 16 3Z','#4f8fbf')+cz('M11 21q1 4 5 4.5','#e8f4fa',2))+'</svg>';}

DO.atolye.ekle({
id:'kayip-semsiye',ad:'Kayıp Şemsiye',oda:'oku',ikon:'umbrella',sure:'5 dk',sira:1,kapak:KAPAK,
ozet:'Yağmurlu bir çıkış, başkasının şemsiyesi. Yolu sen seçersin.',
kur:function(kok,a){
 var el=a.el,kayit=a.yukle(null)||{},gez=(Array.isArray(kayit.yol)?kayit.yol:[]).filter(function(k){return KENAR.indexOf(k)>=0;}),iz=['basla'],secN='basla',sesD=null,cevap=kayit.cevap&&typeof kayit.cevap==='object'?kayit.cevap:{};
 function sakla(){a.kaydet({yol:gez,cevap:cevap});}
 var giris=el('p',{class:'giris'},'Bu öykünün yönünü sen seçiyorsun: metni oku, sonra Sarp’ın ne yapacağına karar ver. Altı ayrı son var; birine varınca geri dönüp öteki yolları da deneyebilirsin.');
 var kitap=el('article',{class:'ks-kitap'}),harita=el('section',{class:'ks-harita','aria-labelledby':'ks-h'}),durum=el('p',{class:'gizli-metin',role:'status'});
 kok.append(giris,kitap,durum,harita);
 function son(){return iz[iz.length - 1];}
 function gidildi(k){return k==='basla'||gez.some(function(x){return x.split('>')[1]===k;});}
 function tus(o,c){o.type='button';return el('button',o,c);}
 function sira(c){return el('div',{class:'at-dugmeler'},c);}
 function dug(b,f,c,i){return tus({class:'dugme '+c,onclick:f},i?[i,b]:b);}

/* Yağmur sesi (isteğe bağlı) */
 var sesB=tus({class:'ks-ses','aria-pressed':'false',onclick:function(){if(sesD){sesKapat();}else sesAc();}});
 function sesYaz(){sesB.replaceChildren(sesD?a.ikon('volume-2'):a.ikon('volume-x'),'Yağmur sesi');sesB.setAttribute('aria-pressed',String(!!sesD));}
 function sesKapat(){var s=sesD;sesD=null;if(s){try{s.n.stop();}catch(h){/* durmuş olabilir */}}sesYaz();}
 function sesAc(){
 var c=a.sesAc();if(!c){a.bildir('Bu tarayıcıda ses açılamadı.');return;}
 var b=c.createBuffer(1,c.sampleRate * 3,c.sampleRate),v=b.getChannelData(0),o=0;for(var i=0;i<v.length;i++){o=o * .82+(Math.random()* 2 - 1)* .18;v[i]=o+(Math.random()<.0006?(Math.random()- .5)* .9:0);}
 var n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=b;n.loop=true;f.type='lowpass';n.connect(f);f.connect(g);g.connect(c.cikis);g.gain.value=0;n.start();sesD={n:n,f:f,g:g,c:c};sesAyar();sesYaz();
 }
 function sesAyar(){if(!sesD)return;var k=son(),hafif=/sabah|sessiz/.test(k)||(k==='soz'&&iz[iz.length - 2]==='sabah')?0:k==='sacak'?.08:/basla|ara|not/.test(k)?.16:.34,t=sesD.c.currentTime;sesD.g.gain.setTargetAtTime(hafif,t,.5);sesD.f.frequency.setTargetAtTime(/basla|ara|not/.test(k)?900:2600,t,.4);}

/* Sayfa */
 function git(k){var e=son()+'>'+k;if(gez.indexOf(e)<0){gez.push(e);sakla();}iz.push(k);sayfa(true);}
 function don(k){ // yolu baştan kur
 var y=[k];while(y[0]!=='basla'){var h=y[0],b=gez.filter(function(x){return x.split('>')[1]===h;});y.unshift((b[b.length - 1]||'basla>').split('>')[0]);}iz=y;sayfa(true);
 }
 function geri(){iz.pop();sayfa(true);}
 function sayfa(odak){
 var k=son(),n=O[k],once=iz[iz.length - 2],eski=kok.querySelector('.at-bitis');if(eski)eski.remove();
 var bas=el('h3',{tabindex:'-1'},n.ad),res=el('div',{class:'ks-resim',role:'img','aria-label':n.alt,html:resim(CIZ[k](once))});
 var metin=(n.once?[n.once[once]]:[]).concat(n.t).map(function(t){return el('p',{},t);}),sag,alt=null;
 if(n.s){
  var dus=el('p',{class:'ks-dusun',id:'ks-d',hidden:true},n.d),db=tus({class:'ks-ac','aria-expanded':'false','aria-controls':'ks-d',onclick:function(){dus.hidden=!dus.hidden;db.setAttribute('aria-expanded',String(!dus.hidden));}},[a.ikon('message-circle'),'Sarp’ın aklından geçen']);
  alt=el('div',{class:'ks-alt'},[db,dus]);
  sag=[el('h4',{id:'ks-ne'},'Sarp ne yapsın?'),el('div',{class:'ks-secim',role:'group','aria-labelledby':'ks-ne'},n.s.map(function(s){var g=gez.indexOf(k+'>'+s[1])>=0;return tus({'data-git':s[1],onclick:function(){git(s[1]);}},[a.ikon('footprints'),el('span',{},[s[0],g?el('small',{},'Bu yoldan geçmiştin'):null])]);})),once?sira(dug('Bir önceki ayrıma dön',geri,'sade',a.ikon('undo-2'))):null];
 }else sag=sonuc(k,n);
 giris.hidden=k!=='basla';
 kitap.className='ks-kitap'+(n.son?' ks-son':'');kitap.replaceChildren(el('div',{class:'ks-sol'},[res,sesB,alt]),el('div',{class:'ks-sag'},[el('div',{class:'ks-metin'},[n.son?el('p',{class:'ks-ust'},'Bir son'):null,bas].concat(metin))].concat(sag)));
 if(!a.sakin&&odak){kitap.classList.remove('ks-cevir');void kitap.offsetWidth;kitap.classList.add('ks-cevir');}
 secN=k;haritaCiz();sesAyar();
 if(odak){durum.textContent=n.ad;bas.focus({preventScroll:true});(giris.hidden?kitap:giris).scrollIntoView({block:'start',behavior:'auto'});}
 }
 function sonuc(k,n){
 var sec=[],say=n.S.map(function(x){return x[0];}).concat(n.ek).sort(function(x,y){return x.localeCompare(y,'tr');});
 var kutu2=el('div',{class:'ks-cips',role:'group','aria-labelledby':'ks-ne'},say.map(function(d){var b=tus({'aria-pressed':'false','data-kume':(DO.duygu(d)||{}).kume,onclick:function(){var i=sec.indexOf(d);if(i<0)sec.push(d);else sec.splice(i,1);b.setAttribute('aria-pressed',String(i<0));}},[el('span',{class:'nokta','aria-hidden':'true'}),d]);return b;}));
 var yer2=el('div',{class:'ks-anlat',tabindex:'-1'}),din=dug('İkisini de dinle',dinlet,'ks-dinle',a.ikon('ear'));
 function kart2(kim,ad,l){return el('section',{class:'ks-ic'},[el('div',{class:'ks-kim'},[el('span',{html:'<svg viewBox="-30 -152 60 60"'+GIZ+kisi(0,0,1,{kim:kim,yuz:'duz'})+'</svg>'}),el('h4',{},ad+' anlatıyor')]),el('ul',{},l.map(function(x){return el('li',{},[a.duygu(x[0]),el('p',{},x[1])]);}))]);}
 function dinlet(){
  var bizim=n.S.map(function(x){return x[0];}),ortak=sec.filter(function(d){return bizim.indexOf(d)>=0;}),baska=sec.filter(function(d){return bizim.indexOf(d)<0;}),eksik=bizim.filter(function(d){return sec.indexOf(d)<0;}),y='';
  if(ortak.length)y='Senin sezdiklerinden '+sirala(ortak)+', Sarp’ın anlattıklarında da var. ';
  if(baska.length)y+=DO.buyuk(sirala(baska))+(baska.length>1?' için Sarp bir şey söylemedi. Bunları':' için Sarp bir şey söylemedi. Bunu')+' sana düşündüren yer neresiydi? Dönüp o satıra bir daha bakabilirsin. ';
  if(!sec.length)y='Seçmeden dinledin. Okurken aklından geçen duygu aşağıda var mı, bir bak.';
  else if(eksik.length)y+='Sarp ayrıca '+sirala(eksik)+' duyduğunu anlatıyor.';else y+='Sarp’ın anlattığı her duyguyu sezmişsin.';
  var alan=el('textarea',{class:'alan',id:'ks-yazi',rows:'3',maxlength:'400',oninput:function(){cevap[k]=alan.value.trim();sakla();}});alan.value=cevap[k]||'';
  var yaz=el('div',{class:'ks-yaz'},[el('label',{for:'ks-yazi'},'İstersen cevabını yaz'),el('p',{class:'kucuk soluk',id:'ks-yb'},'Yazmak zorunda değilsin. Yazdığın yalnızca bu cihazda kalır.'),alan]);alan.setAttribute('aria-describedby','ks-yb');
  yer2.replaceChildren(y?el('p',{class:'not'},y):'',el('div',{class:'ks-iki'},[kart2('s','Sarp',n.S),kart2('h','Hazal',n.H)]),el('p',{class:'ks-soru'},n.soru),yaz,
  sira([dug('Son ayrıma dön, başka yolu dene',geri,'',a.ikon('undo-2')),dug('Öyküyü burada bitir',function(){bitir(k,n);},'ikincil')]));
  kitap.append(yer2);a.guvenli(alan);din.hidden=true;kutu2.querySelectorAll('button').forEach(function(b){b.disabled=true;});yer2.focus({preventScroll:true});yer2.scrollIntoView({block:'start',behavior:a.sakin?'auto':'smooth'});
 }
 return [el('h4',{id:'ks-ne'},'Sence Sarp’ın içinde neler var?'),el('p',{class:'kucuk soluk'},'Birden çok seçebilir ya da seçmeden dinleyebilirsin.'),kutu2,sira(din)];
 }
 function sirala(l){l=l.map(function(x){return x.toLocaleLowerCase('tr');});return l.length>1?l.slice(0,-1).join(', ')+' ve '+l[l.length - 1]:l[0];}
 function bitir(k,n){
 var sonlar=Object.keys(O).filter(function(x){return O[x].son&&gidildi(x);}).map(function(x){return O[x].ad;}),hep=sonlar.length===6,yazi=(cevap[k]||'').trim(),duy=[];
 n.S.concat(n.H).forEach(function(x){if(duy.indexOf(x[0])<0&&duy.length<4)duy.push(x[0]);});
 a.bitir({baslik:'Şemsiyeyi kapatalım',metin:(sonlar.length>1?'Okuduğun sonlar: ':'Okuduğun son: ')+sonlar.join('; ')+'. '+(hep?'Aynı yağmur, aynı şemsiye. Küçük bir seçim iki kişinin gününü başka yerlere götürdü.':'Altı sondan '+sonlar.length+' tanesini okudun. Haritada soru işaretiyle duran yerler başka bir gün için bekliyor.'),duygular:duy,not:'Kayıp Şemsiye, okuduğum son: '+n.ad+'. Düşündüğüm soru: '+n.soru+(yazi?' Cevabım: '+yazi:'')});
 }

/* Yol haritası */
 function haritaCiz(){
 var cizgi=KENAR.map(function(e){var u=e.split('>'),p=YER[u[0]],q=YER[u[1]],o=(p[1]+q[1])/ 2,g=gez.indexOf(e)>=0;return '<path class="'+(g?'ks-g':'ks-y')+'" vector-effect="non-scaling-stroke" d="M'+p[0]+' '+p[1]+'C'+p[0]+' '+o+' '+q[0]+' '+o+' '+q[0]+' '+q[1]+'"/>';}).join('');
 var bilgi=el('div',{class:'ks-bilgi',role:'status'});
 var nok=Object.keys(YER).map(function(k){
  var g=gidildi(k),b=son()===k,ad=g?O[k].ad+(O[k].son?', son':', yol ayrımı'):'Henüz gidilmemiş '+(O[k].son?'son':'yol ayrımı');
  return tus({class:'ks-n'+(g?'':' ks-bos')+(b?' ks-bu':''),'data-n':k,style:'left:'+YER[k][0]+'%;top:'+YER[k][1]+'px','aria-label':ad+(b?', buradasın':''),onclick:function(){secN=k;bilgiYaz(bilgi);}},[el('span',{class:'ks-s',html:g?simge(k):'<b aria-hidden="true">?</b>'}),g?el('span',{class:'ks-ad','aria-hidden':'true'},O[k].ad):null]);
 });
 harita.replaceChildren(el('h3',{id:'ks-h'},'Gittiğin yollar'),el('p',{class:'soluk'},'Damlalar yol ayrımı, şemsiyeler son. '+(function(n){return n===6?'Altı sonun hepsini okudun.':n?'Altı sondan '+n+' tanesini okudun.':'Henüz bir sona varmadın.';})(Object.keys(O).filter(function(x){return O[x].son&&gidildi(x);}).length)+' Gittiğin bir yere dokunursan oraya dönebilirsin.'),
  el('div',{class:'ks-cizim'},[el('span',{html:'<svg viewBox="0 0 100 334" preserveAspectRatio="none"'+GIZ+cizgi+'</svg>'})].concat(nok)),bilgi);
 bilgiYaz(bilgi);
 if(gez.length)harita.append(sira(dug('Haritayı temizle',function(){gez=[];iz=['basla'];cevap={};sakla();sayfa(true);a.bildir('Harita temizlendi, öykü başa döndü.');},'sade',a.ikon('rotate-ccw'))));
 }
 function bilgiYaz(b){
 var k=secN,g=gidildi(k),bu=k===son(),y=!g?'Buraya giden yolu henüz seçmedin.':(O[k].son?'Bir son.':DO.buyuk(O[k].yer)+'.');
 harita.querySelectorAll('.ks-n').forEach(function(x){x.classList.toggle('ks-sec',x.dataset.n===k);});
 b.replaceChildren(el('p',{},[g?el('strong',{},O[k].ad+': '):null,y+(bu?' Şimdi buradasın.':'')]),g&&!bu?dug('Buraya dön',function(){don(k);},'ikincil'):'');
 }
 sesYaz();sayfa(false);
 return function(){var s=sesD;sesD=null;if(s){try{s.n.stop();}catch(h){/* durmuş olabilir */}}};
}
});
