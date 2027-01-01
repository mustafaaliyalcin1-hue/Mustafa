/** /esles — telefonda ya da bilgisayarda açılan onay sayfası. Tek HTML, dışarıdan hiçbir şey yüklemez. */
export function eslesSayfasi(nonce: string) {
  return {
    csp: `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`,
    html: `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"><title>Gözlüğü eşleştir</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#04101a;color:#eafaff;font:17px/1.5 system-ui,sans-serif;display:grid;place-items:center;padding:20px}
main{width:100%;max-width:420px}h1{font-size:26px;line-height:1.2;margin:0 0 8px}p{margin:0 0 18px;color:#a9c9d5}
label{display:block;margin:16px 0 6px;font-weight:600}
input[type=text],input[type=password]{width:100%;padding:14px;border:1px solid #2b6b86;border-radius:6px;background:#071c2a;color:#fff;font:inherit}
#kod{font-size:34px;letter-spacing:.32em;text-align:center;font-variant-numeric:tabular-nums}
input:focus-visible,button:focus-visible{outline:3px solid #37c8ff;outline-offset:2px}
.uyari{margin:20px 0;padding:14px;border-left:4px solid #ffb454;background:#1d1a12;color:#ffe2b8}
.sec{display:flex;gap:10px;align-items:center;font-weight:400;color:#a9c9d5}.sec input{width:20px;height:20px}
.dugme{display:flex;gap:12px}button{flex:1;min-height:52px;border:0;border-radius:6px;font:600 17px system-ui,sans-serif;cursor:pointer}
#izin{background:#37c8ff;color:#04101a}#ret{background:#123042;color:#eafaff}button:disabled{opacity:.5}
#sonuc{min-height:1.5em;margin-top:18px;color:#fff}#unut{background:none;color:#8fe9ff;min-height:44px;text-decoration:underline;padding:0;text-align:left}
</style></head><body><main>
<h1>Gözlüğü eşleştir</h1><p>Gözlüğünde görünen 6 haneli kodu yaz.</p>
<form id="f" autocomplete="off">
<label for="kod">Kod</label><input id="kod" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" required>
<div id="anahtarAlani"><label for="anahtar">Uygulama anahtarı</label><input id="anahtar" type="password" autocomplete="off" required>
<label class="sec"><input id="sakla" type="checkbox"> Bu tarayıcıda hatırla (yalnız kendi cihazında)</label></div>
<button type="button" id="unut" hidden>Kayıtlı anahtarı sil</button>
<div class="uyari"><b>Bu kodu kendi gözlüğünde görüyor musun?</b><br>Biri sana kodu mesajla ya da telefonla verdiyse izin verme. İzin alan gözlük Jarvis'ini kullanabilir.</div>
<div class="dugme"><button type="button" id="ret">Reddet</button><button type="submit" id="izin">Evet, izin ver</button></div>
</form><p id="sonuc" role="status" aria-live="polite"></p>
</main><script nonce="${nonce}">
(()=>{const $=i=>document.getElementById(i),K='jarvis-esles-anahtar';let kayitli='';
try{kayitli=localStorage.getItem(K)||''}catch{}
const goster=()=>{$('anahtarAlani').hidden=!!kayitli;$('anahtar').required=!kayitli;$('unut').hidden=!kayitli};goster();
const unut=()=>{kayitli='';try{localStorage.removeItem(K)}catch{}goster()};
$('unut').onclick=()=>{unut();$('sonuc').textContent='Kayıtlı anahtar silindi.'};
async function yolla(izin){
 const kod=$('kod').value.replace(/\\D/g,''),anahtar=kayitli||$('anahtar').value.trim();
 if(kod.length!==6){$('sonuc').textContent='Kod 6 haneli olmalı.';$('kod').focus();return}
 if(!anahtar){$('sonuc').textContent='Uygulama anahtarını yaz.';$('anahtar').focus();return}
 if(!/^[\\x21-\\x7e]+$/.test(anahtar)){$('sonuc').textContent='Anahtarda geçersiz karakter var.';return}
 $('izin').disabled=$('ret').disabled=true;$('sonuc').textContent='Gönderiliyor…';
 try{const r=await fetch('/api/vr/esles/onayla',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'content-type':'application/json','x-jarvis-key':anahtar},body:JSON.stringify({kod,izin})});
  const j=await r.json().catch(()=>({}));
  if(r.ok){if($('sakla').checked&&!kayitli){try{localStorage.setItem(K,anahtar);kayitli=anahtar}catch{}}
   $('kod').value='';$('anahtar').value='';goster();$('sonuc').textContent=izin?'Tamam, gözlüğün bağlandı. Bu sayfayı kapatabilirsin.':'Reddedildi. O gözlük bağlanamaz.'}
  else{if(r.status===401){if(kayitli)unut();$('sonuc').textContent='Uygulama anahtarı yanlış.'}else $('sonuc').textContent=j.error||'Olmadı ('+r.status+').'}
 }catch{$('sonuc').textContent='Sunucuya ulaşılamadı. Bir dakika sonra yeniden dene.'}
 $('izin').disabled=$('ret').disabled=false}
$('f').onsubmit=e=>{e.preventDefault();yolla(true)};$('ret').onclick=()=>yolla(false)})();
</script></body></html>`,
  }
}
