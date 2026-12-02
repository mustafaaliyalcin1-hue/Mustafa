// Eym Dr. Arena 3D — çevrim içi oda (sunucusuz).
// Oyunun Claude'daki 'room' yeteneğiyle aynı arayüz: join(ad) → { presence(obj), peers(), leave() }.
// Taşıma: herkese açık MQTT sunucuları (WebSocket/WSS). Aynı anda birkaçına bağlanılır, mesajlar hepsine
// gönderilir; gelen mesajlar oyuncu başına sıra numarasıyla ayıklanır. Böylece iki oyuncu aynı sunucuya
// düşmese bile en az bir ortak sunucu üzerinden buluşur. Durum her mesajda tam gönderilir (kayıp önemsiz).
// Test için: ?mqtt=ws://127.0.0.1:9001 (virgülle birden fazla adres).
(function () {
  'use strict';
  var BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ];
  var q = null;
  try { q = new URLSearchParams(location.search).get('mqtt'); } catch (e) {}
  var LIST = q ? q.split(',').filter(Boolean) : BROKERS;

  var ENC = new TextEncoder(), DEC = new TextDecoder();
  var MIN_GAP = 60;      // ms: en fazla ~16 mesaj/sn
  var BEAT = 1000;       // ms: değişiklik yoksa da durumu yenile
  var EXPIRE = 4000;     // ms: bu kadar ses gelmeyen oyuncu odadan düşer

  function str(s) { var b = ENC.encode(s), o = [b.length >> 8, b.length & 255]; for (var i = 0; i < b.length; i++) o.push(b[i]); return o; }
  function vlen(n) { var o = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; }
  function pkt(h, body) { return new Uint8Array([h].concat(vlen(body.length), body)); }
  function rid(n) { var A = 'abcdefghijklmnopqrstuvwxyz0123456789', s = ''; for (var i = 0; i < n; i++) s += A[Math.random() * A.length | 0]; return s; }

  // Tek bir sunucuya MQTT 3.1.1 bağlantısı (yalnızca QoS 0 yayın/abonelik).
  function Mq(url, topic, onMsg, onUp) {
    var ws = null, buf = new Uint8Array(0), ok = false, ping = 0, dead = false, retry = 0, wait = 0;
    var self = {
      get ok() { return ok; },
      pub: function (s) { if (ok && ws && ws.readyState === 1) try { ws.send(pkt(0x30, str(topic).concat(Array.from(ENC.encode(s))))); } catch (e) {} },
      close: function () {
        dead = true; ok = false; clearInterval(ping); clearTimeout(wait);
        try { if (ws && ws.readyState === 1) ws.send(new Uint8Array([0xe0, 0])); } catch (e) {}
        try { ws && ws.close(); } catch (e) {}
      }
    };
    function later() {
      if (dead || wait) return;
      wait = setTimeout(function () { wait = 0; open(); }, Math.min(10000, 800 * Math.pow(2, retry++)));
    }
    function open() {
      if (dead) return;
      buf = new Uint8Array(0);
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { later(); return; }
      ws.binaryType = 'arraybuffer';
      var mine = ws, to = setTimeout(function () { if (!ok) try { mine.close(); } catch (e) {} }, 7000);
      ws.onopen = function () { ws.send(pkt(0x10, str('MQTT').concat([4, 2, 0, 60], str('eym' + rid(10))))); };
      ws.onmessage = function (e) {
        if (!(e.data instanceof ArrayBuffer)) return;
        var d = new Uint8Array(e.data), n = new Uint8Array(buf.length + d.length);
        n.set(buf); n.set(d, buf.length); buf = n; parse();
      };
      ws.onerror = function () { try { mine.close(); } catch (e) {} };
      ws.onclose = function () { clearTimeout(to); if (mine !== ws) return; ok = false; clearInterval(ping); later(); };
    }
    function parse() {
      while (buf.length >= 2) {
        var m = 1, v = 0, i = 1, b;
        do { if (i >= buf.length || i > 4) return; b = buf[i++]; v += (b & 127) * m; m *= 128; } while (b & 128);
        if (buf.length < i + v) return;
        var h = buf[0], p = buf.subarray(i, i + v);
        buf = buf.slice(i + v);
        handle(h, p);
      }
    }
    function handle(h, p) {
      var t = h >> 4;
      if (t === 2) {                           // CONNACK
        if (p[1] === 0) ws.send(pkt(0x82, [0, 1].concat(str(topic), [0])));
        else try { ws.close(); } catch (e) {}
      } else if (t === 9) {                    // SUBACK
        ok = true; retry = 0; clearInterval(ping);
        ping = setInterval(function () { try { ws.readyState === 1 && ws.send(new Uint8Array([0xc0, 0])); } catch (e) {} }, 25000);
        onUp();
      } else if (t === 3) {                    // PUBLISH
        var tl = (p[0] << 8) | p[1], o = 2 + tl + ((h >> 1) & 3 ? 2 : 0);
        if (p.length - o > 4096) return;
        try { onMsg(DEC.decode(p.subarray(o))); } catch (e) {}
      }
    }
    open();
    return self;
  }

  // Oyunun kullandığı alanlar dışında hiçbir şey kabul edilmez (oda kodu bilen herkes yazabilir).
  var NUM = ['mp', 'x', 'z', 'y', 'yw', 'pt', 'hp', 'dl', 'sc', 'dd', 'k', 'rn', 'ay', 'ap'];
  function clean(p) {
    var o = {};
    if (!p || typeof p !== 'object') return o;
    if (p.r === 'h' || p.r === 'g') o.r = p.r;
    for (var i = 0; i < NUM.length; i++) {
      var k = NUM[i], v = p[k];
      if (typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e6) o[k] = v;
    }
    return o;
  }

  function join(name) {
    return new Promise(function (resolve, reject) {
      var topic = 'eym-arena/v1/' + String(name).replace(/[^a-z0-9]/gi, '').slice(0, 24);
      var me = rid(8), pres = {}, seq = 0, others = {}, left = false, last = 0, timer = 0, settled = false;
      var room = {
        id: me,
        presence: function (obj) {
          if (obj && typeof obj === 'object') for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) pres[k] = obj[k];
          schedule();
          return Promise.resolve();
        },
        peers: function () {
          var now = Date.now(), a = [{ id: me, isMe: true, presence: pres }];
          for (var id in others) {
            if (now - others[id].t > EXPIRE) { delete others[id]; continue; }
            a.push({ id: id, isMe: false, presence: others[id].p });
          }
          return a;
        },
        leave: function () {
          if (left) return;
          left = true; clearTimeout(timer); clearInterval(beat);
          var s = JSON.stringify({ i: me, bye: 1 });
          cl.forEach(function (c) { c.pub(s); });
          setTimeout(function () { cl.forEach(function (c) { c.close(); }); }, 150);
          removeEventListener('pagehide', room.leave);
        },
        get links() { return cl.filter(function (c) { return c.ok; }).length; }
      };
      function send() {
        timer = 0;
        if (left) return;
        seq++; last = Date.now();
        var s = JSON.stringify({ i: me, s: seq, p: pres });
        cl.forEach(function (c) { c.pub(s); });
      }
      function schedule() {
        if (left || timer) return;
        var gap = Date.now() - last;
        if (gap >= MIN_GAP) send(); else timer = setTimeout(send, MIN_GAP - gap);
      }
      function onMsg(s) {
        if (left) return;
        var m; try { m = JSON.parse(s); } catch (e) { return; }
        if (!m || typeof m.i !== 'string' || m.i === me || m.i.length > 16) return;
        if (m.bye) { delete others[m.i]; return; }
        if (typeof m.s !== 'number') return;
        var o = others[m.i];
        if (o && m.s <= o.s) { o.t = Date.now(); return; }   // başka sunucudan gelen kopya
        others[m.i] = { s: m.s, t: Date.now(), p: clean(m.p) };
        if (!o) schedule();                                    // yeni gelene hemen kendini tanıt
      }
      function onUp() {
        schedule();
        if (!settled) { settled = true; clearTimeout(fail); resolve(room); }
      }
      var cl = LIST.map(function (u) { return Mq(u, topic, onMsg, onUp); });
      var beat = setInterval(function () { if (Date.now() - last >= BEAT) schedule(); }, 250);
      var fail = setTimeout(function () {
        if (settled) return;
        settled = true; left = true; clearInterval(beat);
        cl.forEach(function (c) { c.close(); });
        reject(new Error('Sunuculara bağlanılamadı'));
      }, 12000);
      addEventListener('pagehide', room.leave);
    });
  }

  window.EYMNET = { join: join, brokers: LIST };
})();
