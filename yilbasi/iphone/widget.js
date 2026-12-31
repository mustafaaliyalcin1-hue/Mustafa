// 2027 geri sayımı: yıl sayacı + iPhone'un kendi saydığı canlı süre + 2027'nin sırayla girdiği şehirler.
const MIN = 60000, HOUR = 3600000, DAY = 86400000;
const P = (light, dark) => ({ light, dark }), WIDE = { maxWidth: "infinity" }, LEFT = { ...WIDE, frameAlign: "leading" };
const GROUND = P("#B5122B", "#7E0C1D"), INK = "#FFFFFF", SOFT = "#FFFFFFD9", PALE = P("#FFF4EE", "#F3DFD8"), DEEP = "#26040A";
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };

// 1 Ocak 2027 00:00'ın o saat dilimindeki anı (ms)
const STARTS = new Map();
const startIn = zone => {
  if (STARTS.has(zone)) return STARTS.get(zone);
  const utc = Date.UTC(2027, 0, 1), p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(utc)) p[type] = +value;
  const at = utc - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - utc);
  STARTS.set(zone, at);
  return at;
};
const CITIES = [["Auckland", "Pacific/Auckland"], ["Sidney", "Australia/Sydney"], ["Tokyo", "Asia/Tokyo"], ["Pekin", "Asia/Shanghai"], ["Delhi", "Asia/Kolkata"],
  ["Dubai", "Asia/Dubai"], ["Berlin", "Europe/Berlin"], ["Londra", "Europe/London"], ["Rio", "America/Sao_Paulo"], ["New York", "America/New_York"]];
const SIX = ["Auckland", "Sidney", "Tokyo", "Dubai", "Londra", "New York"];

const t = (s, font, weight = "regular", o = {}) => Text(s, { font, weight, color: INK, lineLimit: 1, ...o });
const timer = (end, o) => Text({ date: end, style: "timer" }, { color: INK, lineLimit: 1, monospacedDigit: true, ...o });

// Dört tambur: üçü açık, sonuncusu koyu; gece yarısı 6 yerine 7 gelir
const drums = (done, height, font, spacing) => HStack({ spacing, height, ...WIDE, label: done ? "Yıl 2027" : "Yıl 2026" },
  ["2", "0", "2", done ? "7" : "6"].map((d, i) => Text(d, {
    font, weight: "bold", color: i === 3 ? INK : DEEP, height, ...WIDE,
    background: i === 3 ? DEEP : PALE, cornerRadius: 10, contentTransition: "numericText", accentable: i === 3, border: i === 3 ? { color: INK, width: 2 } : undefined,
  })));

const hero = (done, end, font) => VStack({ align: "leading", spacing: 2, ...LEFT },
  t(done ? "2027 başladı" : "2027’ye kalan süre", 15, "regular", { color: SOFT }),
  done ? t("Mutlu yıllar!", font > 34 ? 34 : font, "bold", { height: font * 1.2, accentable: true })
    : timer(end, { font, weight: "bold", height: font * 1.2, accentable: true, ...LEFT }));

const cities = (ctx, names, rowHeight) => {
  const hm = at => formatOf("tr-TR", { timeStyle: "short", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(at);
  const cell = ([name, zone]) => {
    const at = startIn(zone), here = ctx.now >= at;
    return HStack({ spacing: 4, height: rowHeight, ...WIDE }, t(name, 13, "semibold", LEFT),
      t(here ? "2027" : hm(at), 13, here ? "bold" : "regular", { color: here ? INK : SOFT, fixedSize: true }));
  };
  const list = CITIES.filter(([name]) => names.includes(name)), half = Math.ceil(list.length / 2);
  return VStack({ align: "leading", spacing: 4, ...LEFT }, t("2027 oraya kaçta varıyor?", 15, "semibold"),
    HStack({ align: "top", spacing: 20 }, VStack({ spacing: 0, ...WIDE }, list.slice(0, half).map(cell)), VStack({ spacing: 0, ...WIDE }, list.slice(half).map(cell))));
};

// Yılın son günü: gece yarısından gece yarısına
const lastDay = (now, end) => {
  return VStack({ align: "leading", spacing: 6, ...LEFT }, t("Yılın son günü", 15, "semibold"),
    Progress({ ...(now >= end ? { value: 1, total: 1 } : { timerInterval: [end - DAY, end] }), tint: INK, label: "Yılın son gününün geçen kısmı" }),
    HStack({}, t("31 Aralık 00.00", 13, "regular", { color: SOFT }), Spacer(), t("Gece yarısı", 13, "regular", { color: SOFT })));
};

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline({ now, timeZone }) {
    const end = startIn(timeZone);
    const at = [end - HOUR, end, end + HOUR, ...CITIES.map(c => startIn(c[1]))];
    return [...new Set(at)].filter(x => x > now && x < now + 3 * DAY).sort((a, b) => a - b).map(x => ({ at: x, state: {} }));
  },
  relevantNow({ now, timeZone }) { const end = startIn(timeZone); return now >= end - HOUR && now < end + HOUR; },
  render(ctx) {
    const { family: f, now } = ctx, end = startIn(ctx.timeZone), done = now >= end;
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: INK, color: INK, lineGap: 3, padding: 4, maxWidth: "infinity", maxHeight: "infinity", align: "leading", spacing: 0 };
    if (f === "small") return VStack(root, drums(done, 56, 34, 4), Spacer(),
      t(done ? "2027 başladı" : "2027’ye kalan", 13, "regular", { color: SOFT }),
      done ? t("Mutlu yıllar!", 17, "bold", { height: 34, accentable: true }) : timer(end, { font: 28, weight: "bold", height: 34, minScale: 0.7, accentable: true, ...LEFT }));
    if (f === "medium") return VStack(root, drums(done, 52, 34, 8), Spacer(), hero(done, end, 34));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 },
      VStack({ align: "leading", spacing: 0, ...WIDE, maxHeight: "infinity" }, drums(done, 200, 48, 8), Spacer(), hero(done, end, 48)),
      VStack({ align: "leading", spacing: 0, ...WIDE, maxHeight: "infinity" }, lastDay(now, end), Spacer(), cities(ctx, CITIES.map(c => c[0]), 40)));
    if (f === "large") return VStack(root, drums(done, 92, 48, 8), Spacer(), hero(done, end, 48), Spacer(), cities(ctx, SIX, 28));
    return VStack(root, drums(done, 130, 48, 8), Spacer(), hero(done, end, 48), Spacer(), lastDay(now, end), Spacer(), cities(ctx, CITIES.map(c => c[0]), 30));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const end = startIn(ctx.timeZone); return VStack({ spacing: 0 }, Text("2027", { font: 15, weight: "semibold", lineLimit: 1 }),
      ctx.now >= end ? Icon("sparkle", { font: 17, style: "fill", label: "2027 başladı" }) : Text({ date: end, style: "timer" }, { font: 13, lineLimit: 1, minScale: 0.6, monospacedDigit: true, textAlign: "center", width: 50 })); },
    rectangular: ctx => { const end = startIn(ctx.timeZone), done = ctx.now >= end; return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(done ? "2027 başladı" : "2027’ye kalan", { font: 15, weight: "semibold", lineLimit: 1 }),
      done ? Text("Mutlu yıllar!", { font: 20, lineLimit: 1 }) : Text({ date: end, style: "timer" }, { font: 28, weight: "bold", lineLimit: 1, minScale: 0.6, monospacedDigit: true, maxWidth: "infinity", frameAlign: "leading" })); },
    inline: ctx => { const end = startIn(ctx.timeZone); return ctx.now >= end ? Text("Mutlu yıllar 2027!") : HStack(Text("2027’ye"), Text({ date: end, style: "timer" })); },
  },
};
