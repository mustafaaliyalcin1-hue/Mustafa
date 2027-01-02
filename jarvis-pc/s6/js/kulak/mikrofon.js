// Mikrofon + ses iş parçacığı + işçi. Akış oturum boyunca sıcak kalır; kapı kapalıyken örnekler ses iş parçacığından dışarı çıkmaz.
export function mikrofonKur({ baglam, ileti, koptu }) {
  let akis = null, kaynak = null, dugum = null, sus = null, isci = null, kapi = false, acan = null, modulSoz = null;
  function isciAl() {
    if (isci) return isci;
    isci = new Worker(new URL('./isci.js', import.meta.url), { type: 'module', name: 'jarvis-kulak' });
    isci.onmessage = e => ileti(e.data); isci.onerror = e => ileti({ tip: 'hata', hata: 'işçi: ' + (e.message || 'yüklenemedi'), olumcul: true }); return isci;
  }
  async function ac() { // hata atar: NotAllowedError vb.
    if (akis?.active && dugum) { baglam().resume?.().catch(() => {}); return; }
    return acan ||= (async () => {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mikrofon yok'), { name: 'NotFoundError' });
      const a = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      birak(); akis = a; const c = baglam(); c.resume?.().catch(() => {});
      try {
        await (modulSoz ||= c.audioWorklet.addModule(new URL('./yakala.worklet.js', import.meta.url)).catch(e => { modulSoz = null; throw e; }));
        kaynak = c.createMediaStreamSource(a); dugum = new AudioWorkletNode(c, 'jarvis-yakala', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        sus = c.createGain(); sus.gain.value = 0; kaynak.connect(dugum).connect(sus).connect(c.destination); // sessiz bağ: düğümün işlemesi için
      } catch (e) { birak(); throw e; }
      const k = new MessageChannel(); dugum.port.postMessage({ port: k.port1, acik: kapi }, [k.port1]); isciAl().postMessage({ tip: 'kesinti' }); isci.postMessage({ tip: 'ses', port: k.port2 }, [k.port2]);
      a.getAudioTracks()[0].onended = () => { if (akis === a) { birak(); koptu(); } };
    })().finally(() => { acan = null; });
  }
  function birak() { akis?.getTracks().forEach(t => { t.onended = null; t.stop(); }); try { dugum?.port.postMessage({ bitir: true }); kaynak?.disconnect(); dugum?.disconnect(); sus?.disconnect(); } catch {} akis = kaynak = dugum = sus = null; }
  return { ac, birak, get acik() { return !!(akis?.active && dugum); }, yolla: m => isciAl().postMessage(m), isciVar: () => !!isci, isciOldur() { isci?.terminate(); isci = null; birak(); },
    kapi(v) { if (v === kapi) return; kapi = v; if (v) isci?.postMessage({ tip: 'kesinti' }); dugum?.port.postMessage({ acik: v }); } };
}
