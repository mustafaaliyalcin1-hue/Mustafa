// DEYİMLER DUVARI — duygu deyimleri sözcüğü sözcüğüne çizilip duvara asılmış; dokununca asıl anlamı görünür. İkinci oyun: düşen etiketleri asmak.
/* Çizimler kısa bir dille yazıldı: ilk harf arka plan, öğeler | ile ayrılır: "biçim,dolgu,kalınlık,çizgi,saydamlık".
 M yol, o elips, d nokta, q dikdörtgen, b boru, e göz, t damla, a bulut, z zil, : yüz, B baş, K yürek, (sınıf,yer grup, [yerler| yineleme, [=| aynalama. Renkler RENK'te üçer haneli. */
var RENK = 'ebad86d44fdb432397ec9322fffeb3ed9adc8bbd97e73fd647ae878addef8b7fec853d65d85595cbeffeeeee78bcdc95a747beb7458cda778b46986b323723b52ca6347bd9423ac5fb6ea67437a5cec5ade93abd63789ceab';
var CIZ = {
ici: 'ao100 184 62 8,b,,-|(,156 50 30|(s|M-33 6c0-38 14-50 33-50s33 12 33 50z,c|o0-18 16,d|M-16-20c6-16 26-16 32 0-10-2-14-5-16-8-3 4-8 7-16 8z,e|d-5-15 2|d5-15 2|M-4-9q4 3 8 0))|M56 128c-10-34 4-44 12-54-10-32 8-52 32-52s42 20 32 52c8 10 22 20 12 54z,f|o100 62 25,g|M75 60c2-32 48-32 50 0-14-2-22-7-25-14-4 7-12 12-25 14z,h|d91 65 3|d109 65 3|M91 74q9 9 18 0,i|M74 100q26 16 52 0|o100 112 7,j|M46 118c-6 46 12 64 54 64s60-18 54-64c-20 12-88 12-108 0z,c|[100 154;100 154 60;100 154 120;100 154 180;100 154 240;100 154 300|o0-9 5.5 7,k]o100 154 5,j|M46 92l-14-8M44 74l-10-14M58 48L50 34',
etek: 'lo100 188 46 6,m,,-|[=|bM88 148v30,n,8|M92 178v8H72c0-8 8-9 14-9z,c]bM84 84Q56 72 48 44,n,8|bM116 84q28-12 36-40,n,8|M80 80h40l-4 28H84z,i|B100 52 .6 n 1 h|:0|:1|M-13 15q13 18 26 0z,i)|(s|M84 104h32c10 14 34 26 48 44q-12 12-25 4-13 12-26 2-13 10-26 0-13 8-26-2-14 6-25-4c14-18 38-30 48-44z,o|M92 106q-6 26-22 42M108 106q6 26 22 42M100 106v44|z38 156 14|z62 162 6|z87 164|z113 164|z139 162-6|z163 156-14)|[=|M18 142q-7 10 0 20M8 136q-11 16 0 32]',
kulaklar: 'pM40 200c0-36 24-46 60-46s60 10 60 46z,q|B100 92 1.45 g 2 e|:0|o-22 13 5 3.4,r,,-|o22 13 5 3.4,r,,-)|M38 100c12 66 112 66 124 0-28 24-96 24-124 0z,i|M44 118c30 22 82 22 112 0M66 114l-1 24M84 118v29M100 118v31M116 118v29M134 114l1 24|[=|M30 92q-6 10 4 14M18 66l-10-6M16 92H4]',
dort: 'sq22 14 156 150,t|d140 44 13,p|M24 124q40-22 80-8t74-10v56H24z,u,,-|M120 162c-4-22 20-26 14-48,,9,v|B94 104 1.05 d 3 w|M-9 28q9 7 18 0)|e78 98 10.5 4 0|e110 98 10.5 4 0|e78 120 10.5 4 0|e110 120 10.5 4 0|[=|M22 14h34c0 60-10 90-34 104z,x]q12 160 176 16 3,v|o66 158 11 8,d|o122 158 11 8,d|M10 14h180,,7|q148 134 22 26 3,y|M159 134c-10-6-8-18-4-22 4 6 5 14 4 22zM159 134c2-10 8-14 13-14 0 8-6 13-13 14z,z',
dil: 'AM0 142h200v58H0z,B|M0 142h200M20 142v58M60 142v58M100 142v58M140 142v58M180 142v58M0 170h200,,5,x,.55|o100 152 72 17,i|o100 149 50 10,C|(z|M78 150c8-8 8-14 8-24 0-22 28-22 28 0 0 10 0 16 8 24-8 7-36 7-44 0z,D|M100 112v10|d94 131 2.8|d106 131 2.8|M95 139q5 4 10 0)|(,104 82-13|(u|M-58 0c0-40 24-58 58-58S58-40 58 0z,E|M-40-6c0-24 10-34 24-39,,6,i|o0-64 7,j|q-64-3 128 9 4,C))|M22 108v26q0 8 7 8t7-8v-26M29 108v72,,4.5|M172 180v-40c-8-8-6-30 4-36z,C|M66 112q-6-8 0-15M136 116q-6-8 0-15',
koltuk: 'mM0 150h200v50H0z,F|M0 150h200|o100 184 84 8,G,,-|(,r-16 30 32|q12 18 36 28,i|M16 42l9-12 7 7 5-5 8 10z,H,2.5)|M56 170v14M144 170v14,,9|(z|M44 116C22 44 60 20 100 20s78 24 56 96z,x|M100 22v84|[=|M72 28q-12 34-4 76|d84 52 4.4,j|d84 82 4.4,j]M44 128c0-32 112-32 112 0v30H44z,r|[=|M46 176c-42 2-46-34-34-54 10-18 40-16 42 6 2 16 0 32 4 48z,x]M42 150h116v26H42z,c)|M166 24l12-12M178 44l16-4M154 14l4-12|d184 22 4,j',
kulak: 'kM0 160h200v40H0z,I|M0 160h200|(z|M66 128C44 96 40 22 100 16c56-2 64 52 44 78-12 16-14 20-14 34z,g|M68 88C54 52 74 34 100 34c34 0 42 32 24 50M84 90c-6-24 2-38 18-38 14 0 18 14 8 22-10 6-12 12-8 18 4 8-6 16-14 10)|M50 116q10-14 24-4 12-12 26-1 12-12 26 0 14-10 24 5-2 14-14 12H64q-12 2-14-12z,g|M38 124h124c0 34-20 50-62 50s-62-16-62-50z,J|M48 142q52 20 104 0,,5,i|(,158 180-9|q-26-8 52 16 7,K|q-38-4 12 8 3,G|q26-4 12 8 3,G)|M30 74q-8-14 0-28M16 82q-14-22 0-44M176 60l8-3M178 76l9 4',
tablo: 'LM0 172h200v28H0z,M,,-|q98 14 90 82 4,j|q107 23 72 64,B|(,143 52|M0 0c-8-24-30-22-28-6 1 12 14 14 28 6zM0 0c8-24 30-22 28-6-1 12-14 14-28 6z,o|M0 2c-16 0-22 10-16 18 8 6 14-6 16-18zM0 2c16 0 22 10 16 18-8 6-14-6-16-18z,N|M0-8v26,,5)|M14 200c0-32 14-42 42-42s42 10 42 42z,f|B56 122 .95 n 0 h|o-15 2 9 7,O|o15 2 9 7,O|:1|o0 25 7 8,P)|bM42 122l8-16 2 14 10-18 3 14 10-18 3 14 10-18 3 13 12-14M70 124l12-12 1 13 12-16 2 14 12-17 2 14 12-17 2 13 10-9,i,2.5|e110 84 12 4-4|e142 91 12 0-5',
dolas: 'ao100 186 62 7,b,,-|[=|bM90 112c-4 26 34 34 26 66,q,13|M112 176h22c4 10-4 12-10 12h-14z,i]bM80 78C36 78 30 122 62 136c36 14 82-6 80 14-2 16-34 12-60 8,d,9|bM120 78c44 0 52 44 18 58-30 12-86 0-82 20 4 12 30 8 52 4,d,9|M78 74h44l-3 44H81z,j|M79 88h42M80 102h40,,5,o|(s|M100 146c-22-20-34-8-30 6 4 10 20 4 30-6zM100 146c22-20 34-8 30 6-4 10-20 4-30-6z,d|d100 146 6,d|o100 146 6)|B100 46 .72 d 0 Q|e-15 3 9 3 3|e15 3 9-3 3|M-12 26q6-7 12 0t12 0)|t146 26|t50 30',
yurek: 'sM36 200c0-26 22-36 64-36s64 10 64 36z,N|B100 94 1.65 g 1 e|e-15-4 8.5 0-1|e15-4 8.5 0-1|M-26-18q8-7 16-3M26-18q-8-7-16-3)|o100 130 32 27,P|M72 118q28-14 56 0,i|(z|K100 134 .98|d-7-3 2.6|d7-3 2.6|M-4 4q4-3 8 0))|[=|M22 60L8 52M20 84H4]',
diken: 'pM0 168h200v32H0z,R,,-|M56 24v162M144 24v162,,9|q56 32 88 16 4,Q|q56 60 88 14 4,Q|M82 74h36l5 32H77z,L|[=|bM84 82L58 66,n,8]M44 122c0-18 24-22 56-22s56 4 56 22-24 20-56 20-56-2-56-20z,z|[=|M100 101v40M80 102q-10 18 0 38M58 104q-8 16 0 34,,3,u|M52 106l-8-12M46 114l-14-6M44 124l-14 2M50 134l-10 9M70 140l-4 12M100 142v13,,2.8|bM88 102c-6 10-14 6-14 34v14,S,11|M80 150v8H60c0-8 6-10 12-10z,i]M152 104c-10-2-8-12 0-11 2-8 12-6 11 1 8 0 8 10 0 11-3 6-10 5-11-1z,D,2.6|B100 46 .72 n 2 h|e-15 2 8 0 3|e15 2 8 0 3|M-14 25l5-5 5 5 5-5 5 5 5-5)|t146 18|t158 34',
kurt: 'TM26 200c0-76 20-110 74-110s74 34 74 110z,c|M82 92q18 14 36 0|M30 184h140,,7,v|B100 50 .98 d 3 h|d-13 9 4.6|d17 9 4.6|M-25-7q9-5 17 0M9-9q9-5 17 2M-10 27q10-6 20 1)|q74 112 52 58 5,U|(s|bM100 164c-12-6 10-14 2-24,V,17|o101 136 14 13,V|e96 132 5.4 1 1|e108 132 5.4 1 1|M97 142q5 4 10 0|bM112 152q10-2 11-12,V,4)|M74 112l-28 10v60l28-12z,r|d52 150,j|M72 170h56,,5',
kup: 'Wo100 188 60 7,y,,-|M64 84c-34 22-42 66-14 100h100c28-34 20-78-14-100z,I|M42 126q58 22 116 0M40 142q60 22 120 0,,5,k|M70 88c-22-4-36 10-30 28M130 88c22-4 36 10 30 28,,7|q60 74 80 14 6,y|M82 48h36l4 28H78z,q|[=|bM88 74c-22 4-26 24-24 44,S,12|M70 116v10H50c0-9 8-10 12-10z,i|bM84 56c-14 4-16 14-8 22,g,7|M76 80c-22 6-34 14-38 24,,3,B]B100 37 .66 r 0 h|d-14 6 4.4|d14 6 4.4|M-25-9l17 7M25-9l-17 7|M-12 26q12-12 24 0z,i)|(u|a48 26 .56|a152 26 .56)',
tepe: 'XM40 200c0-24 20-34 60-34s60 10 60 34z,S|o46 120 11,r|o154 120 11,r|M48 98v16c0 38 22 60 52 60s52-22 52-60V98z,r|o100 98 52 12,P|(u|a76 84 .9|a124 80 .95|a100 68 1)|M48 98c10 16 94 16 104 0|(,104 48 12 .92|(s|M-50 0c-2-34 18-48 50-48s52 14 50 48c-20 12-80 12-100 0z,e|o0 0 50 9,Y))|d82 128 5.4|d118 128 5.4|M66 112l24 8M134 112l-24 8,,6|M80 156q20-18 40 0z,i|M94 149v7M106 149v7',
yer: 'tM0 50h200v150H0z,G,,-|M0 92q50-10 100 0t100 0v108H0z,w,,-|M0 150q50 12 100 0t100 0v50H0z,Y,,-|M0 50q8-14 14 0 6-16 14 0 8-14 14 0 6-16 16 0h28c0 0 24 0 28 0 8-16 14 0 14 0 8-14 14 0 14 0 8-16 14 0 14 0 8-14 16 0 16 0h28v12H0z,Z,3|M86 50c2 20-8 40-10 56-34 6-42 74 0 82h48c42-8 34-76 0-82-2-16-12-36-10-56z,e|M86 62V44M114 62V44,,5,Z|M66 190c0-28 12-36 34-36s34 8 34 36z,f|B100 136 .8 r 1 h|M-22 4q7 5 14 0M8 4q7 5 14 0|:1|M-7 24q7-5 14 0)|o76 156 9,r|o124 156 9,r|o28 124 13,v|M28 124c4-6-8-8-8 2s16 8 14-4|M160 116l22 12M158 121c-7-3 0-13 4-7M184 123c7 3 0 13-4 7,,6,v|bM32 30v12M50 30v12,S,7|M26 44h14v6H22zM44 44h14v6H40z,i|bM150 30v12M168 30v12,c,7|M144 44h14v6h-18zM162 44h14v6h-18z,i|M96 14v16M96 40v.5,,6',
dere: '0M62 132c14-8 62-8 76 0-4 22 10 40 14 68H48c4-28 18-46 14-68z,1|M78 146q8-6 16 0t16 0M70 182q10-7 20 0t20 0 20 0,,,i|(u|M88 166c10-12 30-10 36 0-6 10-26 12-36 0zM88 166l-14-8v16z,2|d114 163 2.6)|[=|M0 118c30-8 56 0 62 14 4 22-10 40-14 68H0z,Z|bM92 94Q60 104 38 128,S,13|M44 128l-4 12H16c0-10 10-10 14-14z,c|bM82 66Q56 70 40 52,g,8|M20 118V84,,5|M34 72H14L4 82l10 10h20z,v]M80 60h40l-2 40H82z,j|B100 41 .6 g 3 w|e-15 3 8-4 0|e15 3 8 4 0|M-9 24h18)',
baca: '3M34 200c0-24 22-32 66-32s66 8 66 32z,f|B100 130 1.32 n 0 h|M-27 8q7 6 14 0M13 8q7 6 14 0|M-9 32q9 6 18 0)|(u|M88 78c-10-6-8-18 2-20-4-8 4-12 10-10,,8,i|M66 58c-12 0-12-16-2-18-2-10 6-12 10-8l26-24 26 24c6-4 12 0 10 8 10 2 10 18-2 18z,i|M92 58V42h16v16M80 40h.5M120 40h.5,,3|o100 26 4)|q87 86 26 48,x|M87 98h26M87 110h26M87 122h26M100 86v12M94 98v12M106 98v12M100 110v12,,2.2,v|q82 78 36 10 2,Q|M76 146c0-16 12-22 24-22s24 6 24 22c0 9-10 11-15 6-5 5-13 5-18 0-5 5-15 3-15-6z,n',
dut: '0M0 146c50-10 130 4 200-14,,13,Y|M150 138c6-20 20-24 30-22-2 14-14 22-30 22zM30 142c-14-10-14-26-8-32 12 6 16 20 8 32zM170 134c10 10 24 8 28 2-8-8-18-8-28-2z,z|[36 168;58 172;160 162;182 160|M0-16v-8|o0 0 9 14,4|d-3-5 2,A|d3 1 2,A|d-2 7 2,A]M136 118l44 6-34 16z,Y|M58 88c-4-34 24-50 48-42 30 10 44 40 42 72-10 26-68 30-84 0-4-10-4-20-6-30z,G|M66 118c10 24 50 26 64 8-8-34-52-40-64-8z,v|M104 88c24-4 40 14 38 34-20 4-38-10-38-34z,Y|o74 92 15 13,F|o80 72 7,i|d80 74 3.4|M71 62q9-6 16 0|M58 80l-22 6 22 8z,4|d50 100 3,4|d42 106 2,4|M94 142v8M112 142v8,,5|M16 16h52c10 0 10 30 0 30H50L52 58 38 46H16c-10 0-10-30 0-30z,i|d28 31 3|d42 31 3|d56 31 3',
kabuk: '5M0 160q100-14 200 0v40H0z,M|d24 24 2.4,i|d60 12 1.8,i|d178 30 2.4,i|M186 172c-50 14-120 12-140 4-14-8 10-22 24-22z,K|o114 100 66,y|M114 34c36 0 62 30 62 64 0 30-22 52-50 52-24 0-42-18-42-40 0-20 14-34 32-34 14 0 26 10 26 24 0 12-8 20-18 20-8 0-14-6-14-12,,7,Q|M22 176c-4-52 14-74 44-74s42 24 36 74z,U|(|M62 108v8|M52 128l4-12h12l4 12z,p|o62 130 26 16,p,,-,.3)|M34 178c0-12 10-20 28-20s28 8 28 20z,f|B62 144 .6 d 1 w|M-22 4q7 5 14 0M8 4q7 5 14 0|M-7 22h14)|q26 176 74 9 3,c',
hayal: 'da148 28 .8,B|M0 104q12-9 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0v96H0z,J|(,r-10 48 84|(u|M18 96c-16-2-14-28 4-28 0-20 28-24 36-8 16-6 28 10 20 22 12 10 2 26-10 26-14 12-40 8-50-12z,i|M34 96c0-18 10-28 16-30 6 4 14 14 12 30z,x|o48 82 5,t|M36 96l-6 6M60 96l6 6|d26 116 5,i))|(,r14 138 108|M112 118c-14-4-12-28 4-28 2-16 26-18 32-4 16-4 24 12 16 22 8 12-2 22-14 20-12 8-32 4-38-10z,i|M138 94l14 14-14 18-14-18z,j|M138 94v32M124 108h28M138 126q6 8 0 12)|M0 134q12-9 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0v66H0z,1,,,.72|M88 118l-4-14M98 116V98M108 118l6-14|(u|M46 170c12-14 36-12 42 0-8 12-30 14-42 0zM46 170l-16-10v20z,2|e74 166 5 1-2)|M166 176c-10-11-29-10-34 0 6 10 24 12 34 0zM166 176l13-8v16z,x|e142 173 4.5 0-2|o106 160 4,i|o114 148 3,i',
incir: 'kM0 150h200v50H0z,F,,-|M0 150h200|M30 62C12 54 8 70 22 82 8 100 10 132 24 146c30 12 74 10 100 2 14-20 14-62-4-84-28-10-60-12-90-2z,R|M22 82q8-4 14 2M44 78l8 60M62 74l6 68M80 74l4 68M32 100l84-4M32 122l88-2,,2.4,G|q50 84 44 36 3,v|o122 106 17 43,e|[72 103 0 .75;136 128 20;164 148-30;128 158 60;96 176-10 1.1;176 178 30|M0-17c4 6 16 10 16 21 0 9-7 13-16 13s-16-4-16-13c0-11 12-15 16-21z,4|M0-17v-5M-7 0q-2 6 1 11M7 0q2 6-1 11,,2.2]M44 182c-20 2-22-12-8-14 0-12 18-14 22-6 12-6 20 6 12 12 6 10-12 14-26 8z,D|M42 172h.5M50 176h.5M56 170h.5M48 167h.5M36 176h.5,,4,k|M100 44l-6-12M118 40l2-14M138 48l10-10',
vitrin: 'Sq18 52 164 120,k|o100 158 82 12,k,,-|M18 150h164v22H18z,G|[10 26;28 26;46 26;64 26;82 26;100 26;118 26;136 26;154 26;172 26|M0 0h18v22q-9 14-18 0z,i][10 26;46 26;82 26;118 26;154 26|M0 0h18v22q-9 14-18 0z,x]M126 148v-16M108 148h36,,6|o126 130 38 6,C|M98 126V98c0-8 56-8 56 0v28q-28 8-56 0z,6|M98 98c0 14 9 16 11 6 3 12 13 12 14 2 3 12 13 10 15 0 4 10 16 6 16-8 0-9-56-9-56 0z,B|d126 88 6,c|o126 88 6|M127 82q2-8 9-9|(z|e44 134 15 5-5|e75 134 15 5-5|M32 116q12-9 22-3M64 113q12-5 22 4)|M30 62l20 0M30 74h10,,5,i|M0 190h200,,5,5',
su: 'dM0 170h200v30H0z,u,,-|M0 170h200|M74 144V108,,7,z|M74 134c-22 4-32-8-34-18 18-2 30 6 34 18zM74 128c18 0 26-10 28-20-16 0-26 8-28 20z,z|(z|K74 82 1.7|M-11-4q4-4 8 0M3-4q4-4 8 0M-4 3q4 4 8 0,,1.9))|M44 144h60l-7 40H51z,y|q38 138 72 13 3,K|(,142 46-22|M-2-26h46l4 48h-54z,J|M44-18c26-4 28 32 4 32,,6|M-3 4l-30-26,,13|M-3 4l-30-26,,6.5,J|M-44-20l18-18 4 14-10 10z,j|M2-26c2-16 36-16 38 0)|(u|t84 26|t98 34|t72 34|t90 48|t108 52|t56 44)',
kanat: 'sa50 22 .95,C|a148 20 1.05,C|M0 176h200v24H0z,Z|[12 60;188 56;26 84;176 86;8 118;192 122;60 48;140 48|t0 0,t][=|bM90 150v28,S,11]M80 98h40l4 58H76z,x|[=|M84 104C56 78 26 88 12 130q10 8 17-4 0 18 15 8 2 16 16 6 4 12 14 2 8-14 10-38z,B|M30 126q6-16 18-22M45 134q4-16 14-24M60 140q4-16 12-26]B100 72 .72 n 2 h|:0|:1|M-13 17q13 13 26 0)|[36 168;62 172;140 172;166 168|o0 0 13 12,p|d-4-3 2.2|d5-3 2.2|M-3 1h7l-3.5 5z,c,2|M-4 12v5M4 12v5]'
};
var MUR = '#2b2638';
var SAC = [['', 'M-41 0c-6-34 14-52 42-52s46 16 40 52c-9-3-14-10-17-21-18 8-40 8-51 2-2 9-7 16-14 19z'], // kısa, uzun, kıvırcık, topuz
 ['M-45-6c-2-34 20-48 45-48s47 14 45 48l7 50c-30 10-74 10-104 0z', 'M-40 0c-2-28 14-46 40-46s42 18 40 46c-17-4-30-14-36-27-8 14-24 24-44 27z'],
 ['M-40 6c-16-2-18-20-8-26-6-14 8-26 18-22 4-14 24-16 30-8 6-8 26-6 30 8 10-4 24 8 18 22 10 6 8 24-8 26z', 'M-40-4c4-14 10-22 18-20 4-8 14-8 20-3 8-6 18-4 22 4 10-2 18 8 20 19 4-30-14-40-40-40s-44 12-40 40z'],
 ['M-16-46c-6-26 38-26 32 0z', 'M-41 0c-4-32 14-48 41-48s45 16 41 48c-12-8-20-16-24-28-10 12-36 12-58 28z']];
var YUZ = ['M-22 6q7-9 14 0M8 6q7-9 14 0', 'o-24 17 6 4,r,,-|o24 17 6 4,r,,-']; // gülen göz, yanak
function renk(h) { var c = h.charCodeAt(0), i = 3 * (c > 96 ? c - 97 : c > 64 ? c - 39 : c + 4); return h === '-' ? 'none' : '#' + RENK.slice(i, i + 3); }
function sayi(s) { return (s.match(/-?(\d+\.?\d*|\.\d+)/g) || []).map(Number); }
function yer(s) { if (s[0] === 'r') return ' transform="rotate(' + s.slice(1) + ')"'; var n = sayi(s); return n.length ? ' transform="translate(' + n[0] + ' ' + n[1] + ') rotate(' + (n[2] || 0) + ') scale(' + (n[3] || 1) + ' ' + Math.abs(n[3] || 1) + ')"' : ''; }
function ciz(s) { return s.replace(/\[([^|]*)\|([^\]]*)\]/g, function (_, t, ic) { return (t === '=' ? ';200 0 0-1' : t).split(';').map(function (k) { return '(,' + k + '|' + ic + ')|'; }).join(''); }).split('|').map(oge).join(''); }
function oge(s) {
 if (!s) return ''; var son = /\)*$/.exec(s)[0]; if (son) return oge(s.slice(0, -son.length)) + son.replace(/./g, '</g>');
 var b = s.split(','), h = s[0], n = sayi(b[0]), f = b[1], w = b[2], x = (f ? ' fill="' + renk(f) + '"' : '') + (w ? ' stroke-width="' + w + '"' : '') + (b[3] ? ' stroke="' + renk(b[3]) + '"' : '') + (b[4] ? ' opacity="' + b[4] + '"' : '');
 function g(t, o) { return '<g transform="translate(' + n[0] + ' ' + n[1] + ') scale(' + o + ')" stroke-width="' + (3.4 / o).toFixed(1) + '">' + t; }
 switch (h) {
 case 'M': return '<path d="' + b[0] + '"' + x + '/>';
 case 'o': return '<ellipse cx="' + n[0] + '" cy="' + n[1] + '" rx="' + n[2] + '" ry="' + (n[3] || n[2]) + '"' + x + '/>';
 case 'd': return '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="' + (n[2] || 3.6) + '" fill="' + (f ? renk(f) : MUR) + '" stroke="none"/>';
 case 'q': return '<rect x="' + n[0] + '" y="' + n[1] + '" width="' + n[2] + '" height="' + n[3] + '" rx="' + (n[4] || 0) + '"' + x + '/>';
 case 'b': return '<path d="' + b[0].slice(1) + '" stroke-width="' + (+w + 6.5) + '"/><path d="' + b[0].slice(1) + '" stroke="' + renk(f) + '" stroke-width="' + w + '"/>';
 case 'e': return ciz('o' + n[0] + ' ' + n[1] + ' ' + n[2] + ',i|d' + (n[0] + (n[3] || 0)) + ' ' + (n[1] + (n[4] || 0)) + ' ' + n[2] * .46);
 case 't': return '<path d="M' + n[0] + ' ' + n[1] + 'c-5 8-6 14 0 14s5-6 0-14z" stroke-width="2.5" fill="' + renk(f || 'H') + '"/>';
 case 'a': return g(ciz('M-26 14c-14 0-14-19-1-19 0-15 20-18 26-7 10-7 24 1 21 11 12 1 11 15-1 15z,' + (f || 'i')) + '</g>', n[2]);
 case 'z': return ciz('(,' + b[0].slice(1) + ',2.8|d0 9 4|M-9 7c4-4 2-17 9-17s5 13 9 17z,j)');
 case ':': return ciz(YUZ[s[1]]);
 case 'K': return g(ciz('M0 16C-26 0-22-18-10-18c6 0 9 4 10 8 1-4 4-8 10-8 12 0 16 18-10 34z,c'), n[2]);
 case 'B': var q = b[0].split(' ').slice(-3), t = ',' + q[0], r = ',' + q[2] + '|'; return g(ciz((SAC[q[1]][0] ? SAC[q[1]][0] + r : '') + 'o-40 6 8' + t + '|o40 6 8' + t + '|M-40-4c0-26 18-40 40-40s40 14 40 40c0 28-18 44-40 44s-40-16-40-44z' + t + '|' + SAC[q[1]][1] + r), n[2]);
 case '(': return '<g' + (b[0][1] ? ' class="dv-' + b[0][1] + '"' : '') + yer(f || '') + (w ? ' stroke-width="' + w + '"' : '') + '>';
 }
}
function cizim(k, x) { return '<svg viewBox="0 0 200 200" aria-hidden="true"' + (x || '') + '><rect width="200" height="200" fill="' + renk(CIZ[k][0]) + '"/><g fill="none" stroke="' + MUR + '" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' + ciz(CIZ[k].slice(1)) + '</g></svg>'; }

/* Deyimler: ad | çizim | duygular | çizimde görünen | asıl anlam | cümle (* arası son turda boş kalır) | ince not */
var DUVAR = [['Kıpır kıpır', 'Sevinç, heyecan, merak ve şaşkınlık bu duvarda.', [
 'İçi içine sığmamak|ici|Heyecan,Sevinç|Matruşkanın içindeki bebek büyümüş, dıştakine sığmıyor.|Coşkusunu tutamamak, yerinde duramayacak kadar heyecanlanmak.|Gezi sabahı *Elif’in içi içine sığmıyordu*, çantasını üç kez baştan yerleştirdi.|Sevinçten de olur, sabırsızlıktan da.',
 'Etekleri zil çalmak|etek|Sevinç|Eteğin ucuna küçük ziller dikilmiş, her adımda çınlıyor.|Çok sevinmek, sevinci her hâlinden belli olmak.|Ablasının akşam döneceğini duyunca *Baran’ın etekleri zil çaldı*, evde şarkı söyleyerek dolaştı.|Etek giymeyen biri için de söylenir.',
 'Ağzı kulaklarına varmak|kulaklar|Sevinç,Gurur|Gülümseme o kadar uzamış ki iki kulağa birden değmiş.|Çok sevindiği yüzündeki kocaman gülümsemeden belli olmak.|Kardeşi ilk kez desteksiz bisiklet sürünce *Zehra’nın ağzı kulaklarına vardı*. Fotoğrafta bütün dişleri görünüyor.',
 'Dört gözle beklemek|dort|Heyecan,Özlem|Pencerede bir yüz, yüzde dört göz var. Dördü de yolda.|Birini ya da bir şeyi büyük bir istekle, sabırsızlanarak beklemek.|Mert, yaz boyunca görmediği arkadaşlarını *dört gözle bekliyordu*, takvimde günleri işaretlemişti.',
 'Küçük dilini yutmak|dil|Hayret|Tabakta, gümüş kapağın altında minicik bir dil servis edilmiş.|Çok şaşırmak, şaşkınlıktan konuşamayacak gibi olmak.|Sessiz sakin Umut sahnede taklit yapmaya başlayınca *bütün sınıf küçük dilini yuttu*.|Küçük dil, boğazın girişinde sarkan küçük parçanın adıdır.',
 'Koltukları kabarmak|koltuk|Gurur|Salondaki koltuk hamur gibi kabarmış, odaya sığmaz olmuş.|Övülünce ya da bir yakını başarılı olunca gurur duymak.|Torununun okul girişine asılan resmini herkes övünce *Hasan Dede’nin koltukları kabardı*.|Buradaki koltuk, oturulan eşya değil koltuk altıdır.',
 'Kulak kabartmak|kulak|Merak|Kocaman bir kulak, mayalı hamur gibi kâseden taşıyor.|Belli etmeden dinlemeye, ne konuşulduğunu duymaya çalışmak.|Yan masada adının geçtiğini duyan Deniz, kitap okuyor gibi yapıp *kulak kabarttı*.',
 'Gözünü alamamak|tablo|Hayranlık|Gözler yay gibi uzayıp tabloya yapışmış, geri dönmüyor.|Çok beğendiği ya da ilgisini çeken bir şeye bakmayı bırakamamak.|Nehir, kar küresinin içindeki küçük köyden *gözünü alamadı*, zilin çaldığını bile fark etmedi.|Gözü kalmakla karıştırma. Burada beğeni var, elde edememe yok.']],
['Düğüm düğüm', 'Telaş, öfke, utanç ve tedirginlik bu duvarda.', [
 'Eli ayağına dolaşmak|dolas|Kaygı,Heyecan|Kollar uzayıp bacaklara dolanmış, bir de fiyonk olmuş.|Telaştan ne yapacağını şaşırmak, işini düzgün yapamamak.|Tahtaya çağrılınca *Kerem’in eli ayağına dolaştı*, kalemini iki kez düşürdü.|Yalnızca korkudan değil, sevinçten ve heyecandan da olur.',
 'Yüreği ağzına gelmek|yurek|Kaygı,Hayret|Ağız bir açılmış, içinden kıpkırmızı bir yürek bakıyor.|Birdenbire çok korkmak ya da çok heyecanlanmak.|Kapı rüzgârla birden çarpınca *Asya’nın yüreği ağzına geldi*.',
 'Diken üstünde oturmak|diken|Tedirginlik,Kaygı|Sandalyede minder yok, yerine kaktüs konmuş.|Her an bir şey olacakmış gibi tedirgin olmak, bulunduğu yerde rahat edememek.|Adlar okunana kadar *hepimiz diken üstünde oturduk*, kapı her açıldığında irkildik.',
 'İçine kurt düşmek|kurt|Tedirginlik|Kazağın göbeğindeki kapıdan küçük bir kurt el sallıyor.|Kötü bir durum çıkacağından kuşkulanmak, içi rahat etmemek.|Arkadaşı bütün gün onunla göz göze gelmeyince *Selin’in içine kurt düştü*. Acaba bir şeye mi kırılmıştı?|Elmanın içindeki küçük kurdu düşünebilirsin: dışarıdan görünmez ama oradadır.',
 'Küplere binmek|kup|Öfke|Koca bir toprak küpe at gibi binilmiş, dizginler elde.|Çok öfkelenmek, öfkeden yerinde duramamak.|Günlerce uğraştığı maketin izinsiz alındığını görünce *Emir küplere bindi*, yatışması epey sürdü.|Küp burada büyük toprak kaptır, geometrideki küp değil.',
 'Tepesi atmak|tepe|Öfke|Başın tepesi tencere kapağı gibi fırlamış, içinden buhar çıkıyor.|Birdenbire öfkelenmek.|Bir dakika önce sakindi. Üçüncü kez sözü kesilince *Duru’nun tepesi attı*.|Tepesi atmak öfkenin aniden parladığını, küplere binmek ne kadar büyük olduğunu öne çıkarır.',
 'Yerin dibine geçmek|yer|Utanç|Çimenin altında, taşların arasında kızarmış biri saklanıyor.|Çok utanmak, o an ortadan kaybolmak istemek.|Öğretmenine yanlışlıkla “anne” deyince *Yiğit yerin dibine geçti*, bir an görünmez olmak istedi.|Böyle anlar herkesin başına gelir. Çoğu kez sandığımızdan çabuk unutulur.',
 'İki arada bir derede kalmak|dere|Kararsızlık|Bir ayak bir kıyıda, öbür ayak karşı kıyıda. Altından dere akıyor.|Zor, sıkışık bir durumda kalmak, ne yapacağını bilememek.|Küs olan iki arkadaşı da onu yanına çağırınca *Ada iki arada bir derede kaldı*.']],
['Derinden derine', 'Özlem, üzüntü, pişmanlık ve şefkat bu duvarda.', [
 'Burnunda tütmek|baca|Özlem|Burnun üstüne baca kurulmuş, dumanı bir eve benziyor.|Bir kişiyi, bir yeri ya da bir şeyi çok özlemek.|Taşınalı üç ay olmuştu. Eski mahallesi *Can’ın burnunda tütüyordu*.',
 'Dut yemiş bülbüle dönmek|dut|Üzüntü,Utanç|Bülbül dutları yemiş, gagası mosmor. Şarkıdan eser yok.|Konuşkanken susup kalmak, neşesi kaçmak.|Sabah herkesi güldüren Arda, arkadaşının taşınacağını öğrenince *dut yemiş bülbüle döndü*.|Susmanın nedeni üzüntü de olabilir, utanma ya da şaşkınlık da. Sormadan bilemeyiz.',
 'Kabuğuna çekilmek|kabuk|Yalnızlık,Üzüntü|Salyangoz kabuğu eve dönüşmüş, kapısında tek başına biri var.|Çevresiyle ilişkisini kesip kendi içine kapanmak.|Yeni okulundaki ilk haftalarda *Rüya kabuğuna çekildi*, teneffüslerde de sırasından kalkmadı.|Bazen insan dinlenmek için de çekilir. Uzun sürer ve ağır gelirse güvendiğin bir yetişkinle konuşabilirsin.',
 'Hayalleri suya düşmek|hayal|Hayal kırıklığı|Hayal balonları göle düşmüş, balıklar ne olduğunu anlamaya çalışıyor.|Umduğu, beklediği şey gerçekleşmemek.|Yağmur dinmeyince uçurtma şenliği iptal oldu, *Defne’nin hayalleri suya düştü*.',
 'Bir çuval inciri berbat etmek|incir|Pişmanlık,Suçluluk|Çuval devrilmiş, incirler saçılmış, biri de fena hâlde ezilmiş.|Yolunda giden bir işi yersiz bir söz ya da davranışla bozmak.|Tam barışacaklardı ki Okan eski konuyu açıp *bir çuval inciri berbat etti*.|Ardından çoğu kez pişmanlık gelir. Onarmak da çoğu kez mümkündür.',
 'Gözü kalmak|vitrin|Kıskançlık|Dükkân kapanmış, bir çift göz pastanın yanında kalmış.|İsteyip de elde edemediği bir şeye imrenmek, onu aklından çıkaramamak.|Kuzeninin yeni uçurtmasında *Ece’nin gözü kaldı*, eve gidince de onu düşündü.|Gözünü alamamakla karıştırma. Orada beğeni var, burada elde edememe.',
 'Yüreğine su serpilmek|su|Rahatlama|Yürek saksıya dikilmiş, süzgeçli kovayla sulanıyor.|Üzüntüsü ya da kaygısı hafifleyip içi ferahlamak.|Kayıp kedinin bulunduğunu duyunca *İrem’in yüreğine su serpildi*, derin bir nefes aldı.|Önce bir kaygı vardır. İyi haber gelince söylenir.',
 'Kol kanat germek|kanat|Şefkat|Kolların yerinde kocaman kanatlar var, civcivler yağmurdan korunuyor.|Birini koruyup gözetmek, ona destek olmak.|Sınıfa yeni gelen Sami’ye ilk gün *bütün sıra kol kanat gerdi*, onu hiç yalnız bırakmadılar.']]];
var HEPSI = [];
DUVAR.forEach(function (w, i) { w[2] = w[2].map(function (s) { var b = s.split('|'), x = { w: i, ad: b[0], k: b[1], d: b[2].split(','), s: b[3], m: b[4], c: b[5], n: b[6] }; HEPSI.push(x); return x; }); });

function asili(k, x, y, w, r) { return '<path d="M' + (x + 6) + ' ' + y + 'l' + (w / 2 - 6) + '-16l' + (w / 2 - 6) + ' 16" stroke="#d9d2ec" fill="none"/><path d="M' + (x - 4) + ' ' + (y - 4) + 'h' + (w + 8) + 'v' + (w + 8) + 'h-' + (w + 8) + 'z" fill="#fdf6e6" stroke="' + r + '" stroke-width="6"/>' + cizim(k, ' x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '"'); }
var KAPAK = '<svg viewBox="0 0 320 180"><path d="M0 0h320v180H0z" fill="#4a4580"/><path d="M0 75h320" stroke="#565093" stroke-width="150" stroke-dasharray="12 28"/><path d="M0 154h320" stroke="#f6ead2" stroke-width="8"/><path d="M0 158h320v22H0z" fill="#b97b4b"/>' + asili('kup', 20, 42, 82, '#8a4f2a') + asili('kulaklar', 122, 28, 76, '#d99a2b') + asili('baca', 218, 46, 82, '#2f7d6b') + '<path d="M140 170c-4-22 6-34 8-46l6 6h12l6-6c2 12 12 24 8 46 16 0 18-12 10-18" fill="#2b2638" stroke="#2b2638" stroke-width="3" stroke-linejoin="round"/><path d="M155 141h.1M165 141h.1" stroke="#f8d568" stroke-width="4" stroke-linecap="round"/></svg>';

var TUR = [['Çizim hangi deyimi anlatıyor?', 'Etiketler çerçevelerden düşmüş. Elindeki etiketin ait olduğu çizimi bul.'], ['Peki asıl anlamı ne?', 'Bu kez etiketlerde anlamlar yazıyor. Hangi deyimin altına asılır?'], ['Cümleye hangisi yakışır?', 'Etiketlerdeki cümlelerde boş kalan yeri hangi deyim doldurur?']];
function karistir(d) { return d.map(function (x) { return [Math.random(), x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); }

DO.atolye.ekle({
 id: 'deyimler-duvari', ad: 'Deyimler Duvarı', oda: 'adlandir', ikon: 'frame', sure: '4 dk', sira: 2, kapak: KAPAK,
 ozet: 'Deyimler sözcüğü sözcüğüne çizilseydi ne olurdu? Bak, gül, anlamını bul.',
 kur: function (kok, a) {
 var el = a.el, kay = a.yukle(null) || {}, acilan = kay.acilan || [], cumle = kay.cumle || {}, son = kay.son || [], duvar = 0, bugun = [], cikan = [], tus = null;
 var yuz = el('div', { class: 'dv-yer' }); kok.append(yuz);
 function sakla() { a.kaydet({ acilan: acilan, cumle: cumle, son: son }); }
 function resim(x) { var s = el('span', { class: 'dv-resim' }); s.innerHTML = cizim(x.k); return s; }
 function lamba() { return el('span', { class: 'dv-lamba' }); }
 function dugme(ic, f, tur, ad) { return el('button', { type: 'button', class: 'dugme' + (tur ? ' ' + tur : ''), 'aria-label': ad, onclick: f }, ic); }
 function satir(ic, ek) { return el('div', { class: 'at-dugmeler' + (ek || '') }, ic); }
 function baslik(m) { return el('h3', { tabindex: '-1' }, m); }
 function gor(x) { if (bugun.indexOf(x) < 0) bugun.push(x); }
 // Ekranı değiştirir; odak yeni başlığa ya da geri dönülen çerçeveye gider
 function koy(ic, odak, ust) { var b = kok.querySelector('.at-bitis'); if (b) b.remove(); tus = null; yuz.replaceChildren.apply(yuz, ic); if (ust && kok.parentElement) kok.parentElement.scrollTop = 0; if (odak) { odak.focus({ preventScroll: true }); if (!ust) odak.scrollIntoView({ block: 'center' }); } }
 a.dinle(kok, 'keydown', function (e) { if (!tus) return; var y = e.target.tagName === 'TEXTAREA', i = e.key === 'Escape' ? 0 : y ? null : { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (i == null) return; e.preventDefault(); e.stopPropagation(); tus(i); });

 /* Duvar */
 function yanan(w) { return w[2].filter(function (x) { return acilan.indexOf(x.ad) >= 0; }).length; }
 function duvarCiz(don, ilk) {
  var w = DUVAR[duvar], hedef = null, n = yanan(w);
  var sekme = el('div', { class: 'dv-sekme', role: 'group', 'aria-label': 'Duvar seç' }, DUVAR.map(function (x, i) { return el('button', { type: 'button', 'aria-pressed': String(i === duvar), onclick: function () { duvar = i; duvarCiz(); } }, [x[0], el('small', {}, yanan(x) + '/8')]); }));
  var liste = el('ul', { class: 'dv-duvar dv-w' + duvar }, w[2].map(function (x) {
   var y = acilan.indexOf(x.ad) >= 0, b = el('button', { type: 'button', class: 'dv-cerceve' + (y ? ' dv-yanik' : ''), 'aria-label': x.ad + (y ? ', ışığı yanıyor' : ''), onclick: function () { yakin(x); } }, [lamba(), resim(x), el('span', { class: 'dv-plaka' }, x.ad)]);
   if (x === don) hedef = b; return el('li', {}, b);
  }));
  koy([el('p', { class: 'giris' }, 'Bu duvardaki deyimler sözcüğü sözcüğüne çizilmiş. Birine dokun, ışığı yansın ve asıl anlamı görünsün.'), sekme, el('p', { class: 'soluk', role: 'status' }, w[1] + (acilan.length >= HEPSI.length ? ' Üç duvardaki 24 ışığın hepsini yaktın.' : n === 8 ? ' Bu duvarın sekiz ışığı da yanıyor.' : n ? ' ' + n + ' / 8 ışık yanıyor.' : ' Henüz ışık yanmadı.')), liste,
   satir([dugme([a.ikon('tags'), 'Düşen etiketleri as'], function () { esle(0); }), dugme('Bugünün deyimini seç', sec, 'sade')])], hedef || (ilk ? null : sekme.children[duvar]));
 }

 /* Yakından */
 function yakin(x) {
  var w = DUVAR[x.w][2], h = baslik(x.ad), alan = el('textarea', { class: 'alan', id: 'dv-cumle', rows: '2', maxlength: '240', placeholder: 'Kendi gününden bir cümle olabilir.' });
  duvar = x.w; gor(x); if (acilan.indexOf(x.ad) < 0) { acilan.push(x.ad); sakla(); }
  alan.value = cumle[x.ad] || ''; alan.addEventListener('input', function () { cumle[x.ad] = alan.value.trim(); sakla(); });
  function git(y) { if (y) yakin(w[(w.indexOf(x) + y + 8) % 8]); else duvarCiz(x); }
  function bilgi(ad, ic, s) { return el('div', { class: s }, [el('dt', {}, ad), el('dd', {}, ic)]); }
  koy([el('div', { class: 'dv-yakin' }, [
   el('div', { class: 'dv-duvar dv-tek dv-w' + x.w }, el('div', { class: 'dv-cerceve dv-yanik' }, [lamba(), resim(x)])),
   el('div', { class: 'dv-bilgi' }, [h, el('dl', {}, [bilgi('Çizimde', x.s), bilgi('Asıl anlamı', x.m, 'dv-asil'), bilgi('Cümle içinde', x.c.split('*').map(function (p, i) { return i === 1 ? el('strong', {}, p) : p; }))]),
    x.n ? el('p', { class: 'not kucuk' }, x.n) : null, el('p', { class: 'dv-duygu' }, [el('span', { class: 'kucuk soluk' }, 'Akla gelen duygu:')].concat(x.d.map(a.duygu))),
    el('div', { class: 'dv-yaz' }, [el('label', { for: 'dv-cumle' }, 'Sen bu deyimi nerede kullanırdın? (istersen)'), alan, el('p', { class: 'kucuk soluk' }, 'Yazdığın yalnızca bu cihazda saklanır.')])])]),
   satir([dugme(a.ikon('arrow-left'), function () { git(-1); }, 'ikincil', 'Önceki deyim (sol ok tuşu)'), dugme('Duvara dön', function () { git(0); }), dugme(a.ikon('arrow-right'), function () { git(1); }, 'ikincil', 'Sonraki deyim (sağ ok tuşu)')])], h, true);
  a.guvenli(alan); tus = git;
 }

 /* Düşen etiketler: 3 tur, her turda 4 çerçeve */
 function dortlu() { // aynı duygudan iki deyim yan yana gelmez, yeni çıkanlar sona kalır
  var r = [], dy = []; karistir(HEPSI).filter(function (x) { return cikan.indexOf(x) < 0; }).sort(function (x, y) { return son.indexOf(x.ad) - son.indexOf(y.ad); }).forEach(function (x) { if (r.length < 4 && !x.d.some(function (q) { return dy.indexOf(q) >= 0; })) { r.push(x); dy = dy.concat(x.d); } }); return r;
 }
 function esle(t) {
  if (!t) cikan = []; var d = dortlu(), elde = karistir(d), h = baslik(TUR[t][0]); cikan = cikan.concat(d); d.forEach(function (x) { son = son.filter(function (q) { return q !== x.ad; }).concat(x.ad); }); sakla();
  var soz = el('p', { class: 'dv-ipucu', role: 'status' }, 'Etiketi asmak için ait olduğu çerçeveye dokun.'), etiket = el('p', { class: 'dv-etiket', 'aria-live': 'polite' }), baska = dugme([a.ikon('refresh-cw'), 'Başka etiket'], function () { elde.push(elde.shift()); eldeki(); }, 'ikincil');
  var tut = el('div', { class: 'dv-el' }, [el('span', { class: 'kucuk soluk' }, 'Elindeki etiket'), baska, etiket, soz]), ileri = satir(dugme('Duvara dön', function () { duvarCiz(); }, 'sade'));
  var ilkte = 0, kacti = false;
  function eldeki() { var x = elde[0]; kacti = false; etiket.textContent = !t ? x.ad : t < 2 ? x.m : x.c.replace(/\*.*\*/, '………'); baska.hidden = elde.length < 2; } eldeki();
  function cerceve(x, i) {
   var plaka = el('span', { class: 'dv-plaka' + (t ? '' : ' dv-bos') }, t ? x.ad : ''), b = el('button', { type: 'button', class: 'dv-cerceve', 'aria-label': t ? x.ad : (i + 1) + '. çerçeve: ' + x.s, onclick: as }, [lamba(), resim(x), plaka]), oldu = false;
   function as() {
    var iyi = elde[0] === x, c = x.c.replace(/\*/g, ''); if (oldu) { soz.textContent = x.ad + ': ' + x.m; return; }
    if (!iyi) { kacti = true; b.classList.remove('dv-hayir'); void b.offsetWidth; b.classList.add('dv-hayir'); soz.textContent = (t ? '“' + x.ad + '” başka bir şey anlatıyor: ' + x.m : 'Bu çizim başka bir deyimin. ' + x.s) + ' Elindeki etiketi bir daha oku.'; return; }
    oldu = true; if (!kacti) ilkte++; elde.shift(); gor(x); a.nota(523, .5, { guc: .05 }); b.classList.add('dv-yanik'); plaka.classList.remove('dv-bos'); plaka.textContent = x.ad; if (t) b.append(el('span', { class: 'dv-alt' }, t < 2 ? x.m : c));
    b.setAttribute('aria-label', x.ad + ', etiketi asıldı'); soz.textContent = 'Yerini buldu. ' + (t === 1 ? c : x.ad + ': ' + x.m);
    if (elde.length) { eldeki(); return; }
    var g = dugme(t < 2 ? 'Sıradaki etiketler' : 'Bugünün deyimini seç', function () { if (t < 2) esle(t + 1); else sec(); }); tut.replaceChildren(el('p', { class: 'dv-tamam' }, 'Dört etiket de yerinde.'), ilkte ? el('p', { class: 'soluk' }, ['', 'Birini', 'İkisini', 'Üçünü', 'Dördünü de'][ilkte] + ' ilk denemede astın.') : null, soz); ileri.prepend(g); g.focus({ preventScroll: true }); g.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
   }
   return el('li', {}, b);
  }
  koy([el('div', {}, [el('p', { class: 'kucuk soluk' }, 'Tur ' + (t + 1) + ' / 3'), h, el('p', {}, TUR[t][1])]), tut, el('ul', { class: 'dv-duvar dv-w' + t }, d.map(cerceve)), ileri], h, true);
 }

 /* Bugünün deyimi ve kapanış */
 function sec() {
  var h = baslik('Bugünün deyimi'), l = bugun.slice(-6).concat(karistir(HEPSI).filter(function (x) { return bugun.indexOf(x) < 0; })).slice(0, 6);
  var dugmeler = l.map(function (x) { return el('button', { type: 'button', onclick: function () { bitis(x, this); } }, [resim(x), el('strong', {}, x.ad), el('small', {}, x.m)]); });
  function bitis(x, b) {
   dugmeler.forEach(function (q) { q.setAttribute('aria-pressed', String(q === b)); }); var ozet = bugun.length > 1 ? ' Bugün bu duvarlarda ' + bugun.length + ' deyimle karşılaştın.' : '';
   a.bitir(x ? { baslik: x.ad, metin: x.m + ' Bir deyim, duyguyu tek bakışta resme çevirir. Karşındaki anlamazsa duygunun adını da ekleyebilirsin.' + ozet, duygular: x.d, not: 'Bugünün deyimi: ' + x.ad + '. ' + x.m + (cumle[x.ad] ? ' Benim cümlem: ' + cumle[x.ad] : '') } : { baslik: 'Bugün deyimsiz bir gün', metin: 'Her hâlin hazır bir deyimi yok. Kendi sözcüklerinle anlatmak da olur.' + ozet });
  }
  koy([h, el('p', {}, 'Bu altısından hangisi bugünkü hâline biraz olsun benziyor? Hiçbiri de olabilir.'), el('div', { class: 'dv-secim' }, dugmeler), satir([dugme('Hiçbiri tam uymadı', function () { bitis(null, this); }, 'ikincil'), dugme('Duvara dön', function () { duvarCiz(); }, 'sade')])], h, true);
 }
 duvarCiz(null, true);
 }
});
