// Denemeler için küçük yerel MQTT 3.1.1 sunucusu (WebSocket, yalnızca QoS 0, ek paket gerekmez).
//   node arac/mqtt-yerel.cjs [port]      oyunu şu sorguyla aç: ?mqtt=ws://127.0.0.1:9001
const http = require('http'), crypto = require('crypto');
function yayinci(port) {
  const baglar = new Set(), s = http.createServer((q, r) => { r.statusCode = 404; r.end(); });
  const cerceve = (op, b) => { const n = b.length; return Buffer.concat([n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.from([0x80 | op, 127, 0, 0, 0, 0, n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255]), b]); };
  function mqtt(c) { for (;;) { const b = c.mq; if (b.length < 2) return; let n = 0, k = 1, o = 1, d; do { if (o >= b.length) return; d = b[o++]; n += (d & 127) * k; k *= 128; } while (d & 128); if (b.length < o + n) return; const g = b.subarray(o, o + n), tur = b[0] >> 4, ham = b.subarray(0, o + n); c.mq = b.subarray(o + n);
    if (tur === 1) c.yolla(Buffer.from([0x20, 2, 0, 0])); else if (tur === 8) { const u = g.readUInt16BE(2); c.konu.add(g.subarray(4, 4 + u).toString()); c.yolla(Buffer.from([0x90, 3, g[0], g[1], 0])); }
    else if (tur === 3) { const t = g.subarray(2, 2 + g.readUInt16BE(0)).toString(); Y.sayac++; Y.bayt += ham.length; for (const e of baglar) if (e.konu.has(t)) e.yolla(Buffer.from(ham)); } else if (tur === 12) c.yolla(Buffer.from([0xd0, 0])); else if (tur === 14) c.so.end(); } }
  s.on('upgrade', (q, so) => {
    so.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Protocol: mqtt\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const c = { so, konu: new Set(), ham: Buffer.alloc(0), mq: Buffer.alloc(0), son: 0, yolla(b) { const g = Y.gecikme, y = () => so.writable && so.write(cerceve(2, b)); if (!g) return y(); const t = Date.now(); c.son = Math.max(c.son, t + g[0] + Math.random() * g[1] * (Math.random() < .06 ? 4 : 1)); setTimeout(y, c.son - t); } }; baglar.add(c); so.setNoDelay(true); const bit = () => baglar.delete(c); so.on('close', bit); so.on('error', bit);
    so.on('data', v => { c.ham = Buffer.concat([c.ham, v]); for (;;) { const h = c.ham; if (h.length < 2) return; let n = h[1] & 127, o = 2; if (n === 126) { if (h.length < 4) return; n = h.readUInt16BE(2); o = 4; } else if (n === 127) { if (h.length < 10) return; n = h.readUInt32BE(6); o = 10; } const m = h[1] >> 7; if (h.length < o + 4 * m + n) return; const a = h.subarray(o, o + 4), g = Buffer.from(h.subarray(o + 4 * m, o + 4 * m + n)); if (m) for (let i = 0; i < n; i++) g[i] ^= a[i & 3]; c.ham = h.subarray(o + 4 * m + n);
      const op = h[0] & 15; if (op === 8) { so.end(cerceve(8, g.subarray(0, 2))); return; } if (op === 9) so.write(cerceve(10, g)); else if (op < 3) { c.mq = Buffer.concat([c.mq, g]); mqtt(c); } } }); });
  // yay: odadaki herkese ham bir paket yollar (bozuk paket denemeleri için)
  const yay = (konu, veri) => { const k = Buffer.from(konu), v = Buffer.from(veri), g = Buffer.concat([Buffer.from([k.length >> 8, k.length & 255]), k, v]), u = []; let n = g.length; do { u.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); const p = Buffer.concat([Buffer.from([0x30, ...u]), g]); for (const e of baglar) if (e.konu.has(konu)) e.yolla(p); };
  // gecikme: [taban, dalgalanma] ms; her alıcıya ayrı, sıra bozulmadan (TCP gibi), arada bir dört kat takılma
  const Y = { sayac: 0, bayt: 0, gecikme: null, yay, get bagli() { return baglar.size; }, ac: () => new Promise((t, r) => { s.once('error', r); s.listen(port, '127.0.0.1', t); }), kopar() { for (const c of baglar) c.so.destroy(); baglar.clear(); }, kapat: () => new Promise(t => { Y.kopar(); s.close(t); }) }; return Y;
}
module.exports = { yayinci };
if (require.main === module) { const p = +process.argv[2] || 9001; yayinci(p).ac().then(() => console.log(`MQTT hazır: ws://127.0.0.1:${p}`)); }
