import base64,sys,re
src=open('/mnt/project-files/jarvis/index.html',encoding='utf-8').read()
names=['greet','look','cal','true','fake','mis','unk','err']
clips=',\n'.join(f"  {n}:'data:audio/mpeg;base64,{base64.b64encode(open(f'/home/user/jv/clips/{n}.mp3','rb').read()).decode()}'" for n in names)
def rep(old,new,count=1):
    global src
    assert src.count(old)==count,(old,src.count(old))
    src=src.replace(old,new)
rep('Iron Man filmlerindeki J.A.R.V.I.S. tarzı bir HUD ekranı.">','Iron Man filmlerindeki J.A.R.V.I.S. tarzı bir HUD ekranı. Selamlama, takvim ve haber damgası cümleleri ElevenLabs ile seslendirilmiş derin bir Türkçe erkek sesiyle konuşur.">')
rep('<div id="say" aria-live="polite">Merhaba Mali. Mikrofona bas ve konuş, ya da aşağıya yaz.</div>',
    '<div id="say" aria-live="polite">Merhaba Mali. Çekirdeğe dokun, Jarvis selam versin. Sonra mikrofona bas ve konuş, ya da aşağıya yaz.</div>')
# stamp -> verdict clip
rep("  stage.classList.remove('shake');void stage.offsetWidth;stage.classList.add('shake');\n}",
    "  stage.classList.remove('shake');void stage.offsetWidth;stage.classList.add('shake');\n  playClip({'DOĞRU':'true','SAHTE':'fake','YANILTICI':'mis','BELİRSİZ':'unk'}[k]);\n}")
# takvim -> cal clip
rep("  if(!mcp)throw new Error('Takvim bağlantısı yok');\n","  if(!mcp)throw new Error('Takvim bağlantısı yok');\n  playClip('cal');\n")
# ask think -> look clip
rep("  stopSpeak();setMode('think');sayEl.textContent='…';","  stopSpeak();setMode('think');sayEl.textContent='…';playClip('look');")
rep(":'Bir sorun çıktı, tekrar dener misin?',true);",":'Bir sorun çıktı efendim, tekrar dener misiniz?',true);\n    if(c!=='not_granted'&&c!=='rate_limited')playClip('err');")
# audio engine
rep("function stopSpeak(){try{tts&&tts.stop()}catch(e){}try{speechSynthesis.cancel()}catch(e){}}",
"""/* ElevenLabs ile önceden seslendirilmiş cümleler (ses: Enes) */
const CLIPS={
"""+clips+"""
};
let clipAudio=null,clipDone=Promise.resolve();
function stopClip(){if(clipAudio){try{clipAudio.pause()}catch(e){}clipAudio=null}}
function playClip(n){
  if(muted||!CLIPS[n])return clipDone;
  stopClip();const a=new Audio(CLIPS[n]);clipAudio=a;
  clipDone=new Promise(r=>{const end=()=>{if(clipAudio===a)clipAudio=null;r()};a.onended=end;a.onerror=end;a.play().catch(end);setTimeout(end,9000)});
  return clipDone;
}
function stopSpeak(){stopClip();try{tts&&tts.stop()}catch(e){}try{speechSynthesis.cancel()}catch(e){}}""")
rep("""  setMode('speak');
  const done=()=>{if(mode==='speak')setMode('idle')};
  if(tts){tts.speak(text.slice(0,2000)).then(done,()=>browserSpeak(text,done));return}
  browserSpeak(text,done);
}""","""  setMode('speak');
  const done=()=>{if(mode==='speak')setMode('idle')};
  clipDone.then(()=>{
    if(mode!=='speak'||sayEl.textContent!==text)return;
    if(tts){tts.speak(text.slice(0,2000)).then(done,()=>browserSpeak(text,done));return}
    browserSpeak(text,done);
  });
}""")
# greet on core tap
rep("/* ---------- form ---------- */","""/* ---------- selamlama: çekirdeğe dokununca ---------- */
stage.style.cursor='pointer';
stage.addEventListener('click',()=>{
  if(listening||mode==='think')return;
  stopSpeak();sayEl.textContent='Merhaba Mali. Bütün sistemler çevrimiçi. Emrinizdeyim efendim.';
  if(muted)return;
  setMode('speak');playClip('greet').then(()=>{if(mode==='speak')setMode('idle')});
});

/* ---------- form ---------- */""")
rep("    <div id=\"note\"></div>","    <div id=\"note\"></div>\n    <div id=\"credit\">Ses: ElevenLabs (Enes) · cevaplar: Claude</div>")
rep("#go,#mute{","#credit{margin-top:6px;font-size:11px;opacity:.55;text-align:center}\n#go,#mute{")
open('/home/user/jv/build/index.html','w',encoding='utf-8').write(src)
print(len(src))
