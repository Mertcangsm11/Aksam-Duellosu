import { DATASETS, ESTIMATES } from "./questions.js";
import { firebaseConfig } from "./config.js";

/* =========================================================
   Sabitler
   ========================================================= */
const H = 3600e3, D = 24 * H;
const N = 10;               // günlük soru sayısı
const QTIME = 17000;        // soru süresi
const REVEAL = 4500;        // cevap gösterim süresi
const OPP_GRACE = 2500;     // rakip cevabı için ek tolerans
const READY_FRESH = 15000;  // hazır sinyali geçerlilik süresi
const IDS = ["m", "e"];
const DEFAULT_NAMES = { m: "1. Oyuncu", e: "2. Oyuncu" };
const REACTS = ["😂", "🔥", "😏", "❤️", "😘", "😤", "👀", "🥱"];

const params = new URLSearchParams(location.search);
const LOCAL = params.has("local");
const TEST = params.has("test") || LOCAL;
const ROOM_KEY = "duello-room";
const validRoom = (c) => /^[A-Za-z0-9_-]{6,40}$/.test(c || "");
function getRoom() {
  if (LOCAL) return "yerel-deneme";
  const h = decodeURIComponent(location.hash.slice(1)).trim();
  if (validRoom(h)) { try { localStorage.setItem(ROOM_KEY, h); } catch {} return h; }
  const s = localStorage.getItem(ROOM_KEY);
  return validRoom(s) ? s : null;
}
let ROOM = getRoom();
// users oda genelinde ortak; geri kalan her şey canlı/test olarak ayrı
const fullPath = (p) => `rooms/${ROOM}/` + (p === "users" || p.startsWith("users/") ? p : `${TEST ? "test" : "live"}/${p}`);
const store = TEST ? sessionStorage : localStorage;
const ME_KEY = "duello-me";
const other = (id) => (id === "m" ? "e" : "m");
const nf = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 });
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* =========================================================
   Zaman — her gün 19:00 (İstanbul, UTC+3) yenilenir
   ========================================================= */
let db = null;
const now = () => (db ? db.now() : Date.now());
function dayInfo(t) {
  const k = Math.floor((t + 3 * H - 19 * H) / D);
  return { key: new Date(k * D).toISOString().slice(0, 10), num: k, next: (k + 1) * D + 19 * H - 3 * H };
}
const prevKey = (key) => new Date(Date.parse(key) - D).toISOString().slice(0, 10);
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const dayLabel = (key) => { const [, m, d] = key.split("-").map(Number); return `${d} ${AYLAR[m - 1]}`; };
function hms(ms) {
  ms = Math.max(0, ms); const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`;
}
const sec = (t) => `${(t ?? 17).toFixed(1).replace(".", ",")} sn`;

/* =========================================================
   Veritabanı katmanı (Firebase veya yerel deneme)
   ========================================================= */
async function makeFirebase(cfg) {
  const V = "10.12.2";
  const A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`);
  const app = A.initializeApp(cfg);
  const d = F.getDatabase(app);
  let off = 0;
  F.onValue(F.ref(d, ".info/serverTimeOffset"), (s) => { off = s.val() || 0; });
  let connT = null;
  F.onValue(F.ref(d, ".info/connected"), (s) => {
    clearTimeout(connT);
    if (s.val()) setConn(true); else connT = setTimeout(() => setConn(false), 4000);
  });
  const r = (p) => F.ref(d, fullPath(p));
  return {
    now: () => Date.now() + off,
    on: (p, cb) => F.onValue(r(p), (s) => cb(s.val())),
    get: async (p) => (await F.get(r(p))).val(),
    set: (p, v) => F.set(r(p), v),
    update: (p, v) => F.update(r(p), v),
    remove: (p) => F.remove(r(p)),
    push: (p, v) => F.push(r(p), v),
    tx: (p, fn) => F.runTransaction(r(p), fn),
  };
}

function makeLocal() {
  const KEY = "duello-local-db";
  const clone = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let tree = load();
  const subs = new Set();
  const split = (p) => fullPath(p).split("/").filter(Boolean);
  const getAt = (p) => { let c = tree; for (const k of split(p)) { if (c == null || typeof c !== "object") return null; c = c[k]; } return c === undefined ? null : c; };
  const setAt = (p, v) => {
    const ks = split(p); let c = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (c[ks[i]] == null || typeof c[ks[i]] !== "object") c[ks[i]] = {}; c = c[ks[i]]; }
    if (v == null) delete c[ks[ks.length - 1]]; else c[ks[ks.length - 1]] = clone(v);
  };
  const notify = () => { for (const s of subs) { const v = clone(getAt(s.p)); const j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(v); } } };
  const commit = () => { localStorage.setItem(KEY, JSON.stringify(tree)); notify(); };
  window.addEventListener("storage", (e) => { if (e.key === KEY) { tree = load(); notify(); } });
  let pid = 0;
  return {
    now: () => Date.now(),
    on: (p, cb) => { const s = { p, cb, last: undefined }; subs.add(s); setTimeout(() => { const v = clone(getAt(p)); s.last = JSON.stringify(v); cb(v); }); return () => subs.delete(s); },
    get: async (p) => { tree = load(); return clone(getAt(p)); },
    set: async (p, v) => { tree = load(); setAt(p, v); commit(); },
    update: async (p, o) => { tree = load(); for (const k in o) setAt(p + "/" + k, o[k]); commit(); },
    remove: async (p) => { tree = load(); setAt(p, null); commit(); },
    push: async (p, v) => { tree = load(); setAt(p + "/" + Date.now().toString(36) + (pid++) + Math.random().toString(36).slice(2, 6), v); commit(); },
    tx: async (p, fn) => { tree = load(); const nv = fn(clone(getAt(p))); if (nv !== undefined) { setAt(p, nv); commit(); return { committed: true }; } return { committed: false }; },
  };
}

/* =========================================================
   Günlük sorular — tarihten üretilen ortak tohumla
   ========================================================= */
function rngFrom(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const EST_ORDER = shuffle(ESTIMATES.map((_, i) => i), rngFrom("tahmin-sirasi-v1"));
const qCache = {};
function questionsFor(key) {
  if (qCache[key]) return qCache[key];
  const r = rngFrom("duello-" + key);
  const num = Math.round(Date.parse(key) / D);
  const used = new Set();
  const makeCompare = (ds) => {
    for (let tries = 0; tries < 300; tries++) {
      const a = ds.items[Math.floor(r() * ds.items.length)], b = ds.items[Math.floor(r() * ds.items.length)];
      if (a === b || used.has(ds.id + a[0]) || used.has(ds.id + b[0])) continue;
      const ok = ds.isYear ? Math.abs(a[1] - b[1]) >= ds.minDiff : Math.max(a[1], b[1]) / Math.min(a[1], b[1]) >= ds.minRatio;
      if (!ok) continue;
      used.add(ds.id + a[0]); used.add(ds.id + b[0]);
      const c = ds.lowerWins ? (a[1] < b[1] ? 0 : 1) : (a[1] > b[1] ? 0 : 1);
      return { k: "c", ask: ds.ask, opts: [{ n: a[0], v: a[1] }, { n: b[0], v: b[1] }], c, unit: ds.unit, isYear: !!ds.isYear, note: ds.note || "" };
    }
  };
  const makeDsEst = (ds) => {
    for (let tries = 0; tries < 300; tries++) {
      const a = ds.items[Math.floor(r() * ds.items.length)];
      if (used.has(ds.id + a[0])) continue;
      used.add(ds.id + a[0]);
      return { k: "e", text: ds.estQ(a[0]), ans: a[1], unit: ds.unit, isYear: !!ds.isYear, note: ds.note || "" };
    }
  };
  const cmpSets = shuffle(DATASETS.concat(DATASETS), r).slice(0, 6);
  const estSets = shuffle(DATASETS.filter((d) => d.est), r).slice(0, 2);
  const list = [];
  for (const ds of cmpSets) list.push(makeCompare(ds));
  for (const ds of estSets) list.push(makeDsEst(ds));
  for (let j = 0; j < 2; j++) {
    const e = ESTIMATES[EST_ORDER[(((num * 2 + j) % EST_ORDER.length) + EST_ORDER.length) % EST_ORDER.length]];
    list.push({ k: "e", text: e[0], ans: e[1], unit: e[2] });
  }
  return (qCache[key] = shuffle(list.filter(Boolean), r).slice(0, N));
}
const fmtVal = (v, q) => (v == null ? "—" : q.isYear ? String(v) : nf.format(v) + (q.unit ? " " + q.unit : ""));
function parseNum(s) {
  s = String(s).trim().replace(/\s/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/* =========================================================
   Puanlama
   ========================================================= */
function scoreQ(q, a) {
  const pts = { m: 0, e: 0 };
  if (!a) return pts;
  if (q.k === "c") {
    for (const id of IDS) { const x = a[id]; if (x && x.v === q.c) pts[id] = x.j ? 2 : 1; }
  } else {
    const d = {};
    for (const id of IDS) { const x = a[id]; d[id] = x && x.v != null ? Math.abs(x.v - q.ans) : Infinity; }
    const win = (id) => { const x = a[id]; pts[id] = x && x.j ? 2 : 1; };
    if (d.m === Infinity && d.e === Infinity) { /* kimse cevaplamadı */ }
    else if (d.m < d.e) win("m"); else if (d.e < d.m) win("e"); else { win("m"); win("e"); }
  }
  return pts;
}
function totals(g, upto) {
  const qs = questionsFor(S.day), s = { m: 0, e: 0 }, t = { m: 0, e: 0 };
  for (let i = 0; i <= upto && i < N; i++) {
    const a = g?.a?.[i];
    if (!a || !a.m || !a.e) continue;
    const p = scoreQ(qs[i], a);
    for (const id of IDS) { s[id] += p[id]; t[id] += a[id].t ?? 17; }
  }
  t.m = Math.round(t.m * 10) / 10; t.e = Math.round(t.e * 10) / 10;
  return { s, t };
}

/* =========================================================
   Avatar
   ========================================================= */
const AV = {
  skin: ["#FFE3C8", "#F6C9A2", "#E2AC80", "#C68863", "#9A6542", "#6A4028"],
  hair: ["kisa", "yan", "kivircik", "sacak", "uzun", "dalgali", "bob", "atkuyrugu", "topuz", "kel"],
  hairColor: ["#1d1a1a", "#4a2c1a", "#7b4a26", "#b8803f", "#ead08a", "#c2452d", "#a0a0a0", "#7e57c2", "#ec6aa0"],
  eyes: ["#3b2314", "#6b4423", "#3f7d3a", "#2f80d0", "#6f8796", "#111111"],
  mouth: ["gulus", "kocaman", "dil", "sirit"],
  outfit: ["tisort", "hoodie", "kazak", "gomlek", "elbise", "ceket"],
  outfitColor: ["#ff6b81", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#9775fa", "#f783ac", "#343a40", "#f1f3f5"],
  facial: ["yok", "biyik", "kirli", "sakal"],
  acc: ["yok", "gozluk", "gunes", "kupe", "bere", "tac", "cicek"],
  bg: ["#ffd6e7", "#d6e4ff", "#d3f9d8", "#fff3bf", "#e5dbff", "#ffe0cc"],
};
const AV_LBL = {
  kisa: "Kısa", yan: "Yana", kivircik: "Kıvırcık", sacak: "Kakül", uzun: "Uzun", dalgali: "Dalgalı", bob: "Küt", atkuyrugu: "At kuyruğu", topuz: "Topuz", kel: "Kel",
  gulus: "Gülüş", kocaman: "Kahkaha", dil: "Dil", sirit: "Sırıtma",
  tisort: "Tişört", hoodie: "Kapüşon", kazak: "Kazak", gomlek: "Gömlek", elbise: "Elbise", ceket: "Ceket",
  yok: "Yok", biyik: "Bıyık", kirli: "Kirli sakal", sakal: "Sakal",
  gozluk: "Gözlük", gunes: "Güneş gözlüğü", kupe: "Küpe", bere: "Bere", tac: "Taç", cicek: "Çiçek",
};
const DEFAULT_AV = {
  m: { skin: 2, hair: "kisa", hairColor: 1, eyes: 0, mouth: "gulus", outfit: "hoodie", outfitColor: 4, facial: "kirli", acc: "yok", bg: 1 },
  e: { skin: 1, hair: "uzun", hairColor: 2, eyes: 1, mouth: "gulus", outfit: "kazak", outfitColor: 6, facial: "yok", acc: "kupe", bg: 0 },
};
function shade(hex, p) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = p < 0 ? 0 : 255, k = Math.abs(p);
  r = Math.round(r + (t - r) * k); g = Math.round(g + (t - g) * k); b = Math.round(b + (t - b) * k);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
let avUid = 0;
function avatarSVG(a, size = 64) {
  const pick = (arr, i, d) => arr[Number.isInteger(i) && arr[i] ? i : d];
  const skin = pick(AV.skin, a.skin, 1), hc = pick(AV.hairColor, a.hairColor, 0), ec = pick(AV.eyes, a.eyes, 0);
  const oc = pick(AV.outfitColor, a.outfitColor, 4), bg = pick(AV.bg, a.bg, 1);
  const sd = shade(skin, -0.12), hd = shade(hc, -0.25), od = shade(oc, -0.2);
  const PART = `<path d="M27,47 Q25,19 50,19 Q75,19 73,47 Q71,33 56,29 Q44,35 27,47 Z" fill="${hc}"/>`;
  const KISA = `<path d="M28,42 Q27,18 50,18 Q73,18 72,42 Q69,29 50,28 Q31,29 28,42 Z" fill="${hc}"/>`;
  const SACAK = `<path d="M26,48 Q24,18 50,18 Q76,18 74,48 L72,40 Q62,35 50,37 Q38,35 28,40 Z" fill="${hc}"/>`;
  let back = "", front = "";
  switch (a.hair) {
    case "yan": front = `<path d="M27,44 Q26,18 50,18 Q74,18 73,44 Q71,31 62,29 Q46,37 30,35 Q28,39 27,44 Z" fill="${hc}"/>`; break;
    case "kivircik": front = KISA + [[30, 34], [34, 25], [42, 20], [50, 18], [58, 20], [66, 25], [70, 34], [27, 43], [73, 43]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${hc}"/>`).join(""); break;
    case "sacak": front = SACAK; break;
    case "uzun": back = `<path d="M25,42 Q22,88 33,94 L67,94 Q78,88 75,42 Z" fill="${hc}"/>`; front = PART; break;
    case "dalgali": back = `<path d="M25,40 Q18,58 27,70 Q20,82 31,94 L69,94 Q80,82 73,70 Q82,58 75,40 Z" fill="${hc}"/>`; front = PART; break;
    case "bob": back = `<path d="M24,42 Q22,74 31,76 L69,76 Q78,74 76,42 Z" fill="${hc}"/>`; front = SACAK; break;
    case "atkuyrugu": back = `<path d="M68,28 Q94,38 84,80 Q80,60 70,46 Z" fill="${hc}"/>`; front = PART; break;
    case "topuz": back = `<circle cx="50" cy="15" r="10" fill="${hc}"/>`; front = PART; break;
    case "kel": front = `<ellipse cx="42" cy="30" rx="6" ry="3" fill="#fff" opacity=".25"/>`; break;
    default: front = KISA;
  }
  const outfits = {
    tisort: `<path d="M42,78.6 Q50,87 58,78.6 Z" fill="${sd}"/>`,
    hoodie: `<path d="M33,80 Q50,93 67,80 Q60,77 50,77 Q40,77 33,80 Z" fill="${od}"/><path d="M45,86 L44,96 M55,86 L56,96" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
    kazak: `<path d="M40,78 Q50,84 60,78 L60,83 Q50,89 40,83 Z" fill="${od}"/>`,
    gomlek: `<path d="M42,78 L50,88 L46,92 L38,81 Z M58,78 L50,88 L54,92 L62,81 Z" fill="#fff"/><circle cx="50" cy="92" r="1.3" fill="${od}"/><circle cx="50" cy="97" r="1.3" fill="${od}"/>`,
    elbise: `<path d="M41,78.5 L50,90 L59,78.5 Z" fill="${sd}"/><path d="M42,80 Q50,91 58,80" stroke="#f5c542" stroke-width="1.3" fill="none"/>`,
    ceket: `<path d="M42,78.6 L50,97 L58,78.6 Z" fill="#fff"/><path d="M42,78.6 L48,93 L39,86 Z M58,78.6 L52,93 L61,86 Z" fill="${od}"/>`,
  };
  const mouths = {
    gulus: `<path d="M43,60 Q50,66 57,60" stroke="#7a2e2e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    kocaman: `<path d="M42,59 Q50,70 58,59 Z" fill="#7a2e2e"/><path d="M44,59.6 L56,59.6 L55,61.6 L45,61.6 Z" fill="#fff"/>`,
    dil: `<path d="M43,60 Q50,66 57,60" stroke="#7a2e2e" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M47.5,62.6 Q50,68 52.5,62.6 Z" fill="#ff6b81"/>`,
    sirit: `<path d="M44,62 Q52,64 57,58" stroke="#7a2e2e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  };
  const facial = {
    biyik: `<path d="M43,57.6 Q47,55 50,57 Q53,55 57,57.6 Q50,59.6 43,57.6 Z" fill="${hc}"/>`,
    kirli: `<path d="M29,52 Q31,72 50,72 Q69,72 71,52 Q66,66 50,66 Q34,66 29,52 Z" fill="${hc}" opacity=".35"/>`,
    sakal: `<path d="M28,50 Q29,77 50,78 Q71,77 72,50 Q68,64 58,64 Q50,58 42,64 Q32,64 28,50 Z" fill="${hc}"/>`,
  };
  const acc = {
    gozluk: `<g fill="none" stroke="#222" stroke-width="1.8"><circle cx="41" cy="47" r="6"/><circle cx="59" cy="47" r="6"/><path d="M47,47 L53,47"/></g>`,
    gunes: `<g fill="#1a1a1a"><rect x="33.5" y="42" width="14" height="10" rx="4"/><rect x="52.5" y="42" width="14" height="10" rx="4"/><rect x="47" y="45" width="6" height="2"/></g>`,
    kupe: `<circle cx="28" cy="57" r="2.2" fill="#f5c542"/><circle cx="72" cy="57" r="2.2" fill="#f5c542"/>`,
    bere: `<path d="M25,40 Q25,11 50,11 Q75,11 75,40 Z" fill="${oc}"/><rect x="23" y="35" width="54" height="8" rx="4" fill="${od}"/><circle cx="50" cy="10" r="5" fill="#fff"/>`,
    tac: `<path d="M34,22 L37,9 L44,17 L50,6 L56,17 L63,9 L66,22 Z" fill="#f5c542" stroke="#c99a12" stroke-width="1"/>`,
    cicek: `<g transform="translate(69,25)">${[0, 72, 144, 216, 288].map((r) => `<circle cx="0" cy="-5" r="4" fill="#ff8fab" transform="rotate(${r})"/>`).join("")}<circle r="3" fill="#ffd43b"/></g>`,
  };
  const id = "c" + avUid++;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#${id})">
<rect width="100" height="100" fill="${bg}"/>${back}
<rect x="44" y="62" width="12" height="18" fill="${sd}"/>
<path d="M14,101 Q14,80 50,78 Q86,80 86,101 Z" fill="${oc}"/>${outfits[a.outfit] || outfits.tisort}
<circle cx="28" cy="49" r="5" fill="${skin}"/><circle cx="72" cy="49" r="5" fill="${skin}"/>
<ellipse cx="50" cy="47" rx="22" ry="24" fill="${skin}"/>
${a.facial === "kirli" || a.facial === "sakal" ? facial[a.facial] : ""}${front}
<path d="M36,40 Q41,37 46,40" stroke="${hd}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M54,40 Q59,37 64,40" stroke="${hd}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
<ellipse cx="41" cy="47" rx="3.2" ry="3.8" fill="${ec}"/><circle cx="42.2" cy="45.6" r="1.1" fill="#fff"/>
<ellipse cx="59" cy="47" rx="3.2" ry="3.8" fill="${ec}"/><circle cx="60.2" cy="45.6" r="1.1" fill="#fff"/>
<path d="M50,50 Q48,55 51,56" stroke="${sd}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<circle cx="35" cy="56" r="4" fill="#ff8fa3" opacity=".35"/><circle cx="65" cy="56" r="4" fill="#ff8fa3" opacity=".35"/>
${mouths[a.mouth] || mouths.gulus}${a.facial === "biyik" ? facial.biyik : ""}${acc[a.acc] || ""}
</g></svg>`;
}

/* =========================================================
   Durum
   ========================================================= */
const S = {
  me: null, users: {}, game: null, days: {}, badges: {},
  day: null, tab: "oyun", overlay: null, prevGame: undefined,
  joker: false, jokerQ: -1, viewKey: "", draft: null, bot: false,
  seenReact: null, unsubGame: null, botQ: -1, botReadyT: null, sniperDone: false, lastBeat: 0,
};
const name = (id) => S.users?.[id]?.name || DEFAULT_NAMES[id];
const avOf = (id) => ({ ...DEFAULT_AV[id], ...(S.users?.[id]?.av || {}) });
const avHTML = (id, size, cls = "") => `<span class="av ${cls}">${avatarSVG(avOf(id), size)}</span>`;
const ans = (g, i, id) => g?.a?.[i]?.[id] || null;
const gp = (p = "") => `games/${S.day}${p ? "/" + p : ""}`;

function currentIndex(g) { let i = -1; for (let k = 0; k < N; k++) if (g?.q?.[k]) i = k; return i; }
function readyFresh(g, id) { const t = g?.ready?.[id]; return !!t && now() - t < READY_FRESH; }
function jokerUsed(g, id) { for (let i = 0; i < N; i++) if (ans(g, i, id)?.j) return true; return false; }

function phase() {
  const g = S.game, me = S.me, op = other(me), t = now();
  if (g?.result) return t < (g.result.showAt || 0) ? { p: "reveal", i: N - 1 } : { p: "results" };
  if (!g?.q?.[0]) {
    if (!g?.ready?.[me]) return { p: "home" };
    return { p: "lobby" };
  }
  const i = currentIndex(g), st = g.q[i].start;
  if (t < st) return i === 0 ? { p: "countdown", i: 0 } : { p: "reveal", i: i - 1 };
  if (!ans(g, i, me)) return { p: "question", i };
  if (!ans(g, i, op)) return { p: "waitq", i };
  return { p: "reveal", i };
}
const inGame = (ph) => ["countdown", "question", "waitq", "reveal"].includes(ph.p);

/* =========================================================
   Oyun motoru — her 100 ms çalışır, gereken yazmaları yapar
   ========================================================= */
async function answerAs(id, i, v, j) {
  const g = S.game; const st = g?.q?.[i]?.start; if (!st) return;
  const t = Math.min(17, Math.max(0, (now() - st) / 1000));
  const rec = { v: v == null ? null : v, t: Math.round(t * 100) / 100 };
  if (j) rec.j = true;
  if (v == null) rec.to = true;
  await db.tx(gp(`a/${i}/${id}`), (cur) => (cur ? undefined : rec));
}

const pending = new Set();
function once(key, fn) {
  if (pending.has(key)) return;
  pending.add(key);
  Promise.resolve().then(fn).catch(() => {}).finally(() => setTimeout(() => pending.delete(key), 1500));
}
function drive() {
  const g = S.game; if (!g || !S.me) return;
  const me = S.me, op = other(me), t = now();
  if (TEST && S.bot) runBot(currentIndex(g));
  // hazır sinyalini canlı tut
  if (g.ready?.[me] && !g.q?.[0] && t - S.lastBeat > 5000) { S.lastBeat = t; db.set(gp(`ready/${me}`), t); }
  // ikisi de hazır → başlat
  if (!g.q?.[0] && readyFresh(g, me) && readyFresh(g, op)) {
    once("q0", () => db.tx(gp("q/0"), (cur) => (cur ? undefined : { start: now() + 3500 })));
    return;
  }
  if (g.result) { maybeSniper(); return; }
  const i = currentIndex(g); if (i < 0) return;
  const st = g.q[i].start;
  if (t > st + QTIME + 300 && !ans(g, i, me)) once("to" + me + i, () => answerAs(me, i, null));
  if (t > st + QTIME + OPP_GRACE && !ans(g, i, op)) once("to" + op + i, () => answerAs(op, i, null));
  if (ans(g, i, me) && ans(g, i, op)) {
    if (i < N - 1 && !g.q[i + 1]) once("q" + (i + 1), () => db.tx(gp(`q/${i + 1}`), (cur) => (cur ? undefined : { start: now() + REVEAL })));
    if (i === N - 1 && !g.result) once("fin", finish);
  }
}

async function finish() {
  const g = S.game; const { s, t } = totals(g, N - 1);
  const w = s.m !== s.e ? (s.m > s.e ? "m" : "e") : t.m !== t.e ? (t.m < t.e ? "m" : "e") : "d";
  const res = { w, s, t, showAt: now() + REVEAL };
  const r = await db.tx(gp("result"), (cur) => (cur ? undefined : res));
  if (r?.committed) db.update(`days/${S.day}`, { w, s, t });
}
function maybeSniper() {
  if (S.sniperDone || S.badges?.[S.me]?.sniper) return;
  S.sniperDone = true;
  const qs = questionsFor(S.day);
  for (let i = 0; i < N; i++) {
    const q = qs[i], x = ans(S.game, i, S.me);
    if (q.k === "e" && x && x.v != null && q.ans && Math.abs(x.v - q.ans) / Math.abs(q.ans) <= 0.01) { db.set(`badges/${S.me}/sniper`, true); break; }
  }
}

/* Test botu */
function runBot(i) {
  const g = S.game, op = other(S.me);
  if (g.result) return;
  if (g.ready?.[S.me] && !readyFresh(g, op) && !g.q?.[0] && !S.botReadyT) {
    S.botReadyT = setTimeout(() => { db.set(gp(`ready/${op}`), now()); S.botReadyT = null; }, 1500);
  }
  if (i >= 0 && S.botQ !== i && !ans(g, i, op) && now() >= g.q[i].start) {
    S.botQ = i;
    const q = questionsFor(S.day)[i];
    const v = q.k === "c" ? (Math.random() < 0.6 ? q.c : 1 - q.c) : (q.isYear ? Math.round(q.ans + (Math.random() - 0.5) * 60) : Math.round(q.ans * (0.5 + Math.random()) * 100) / 100);
    setTimeout(() => answerAs(op, i, v, i === 3), 1500 + Math.random() * 8000);
  }
}

/* =========================================================
   Görünümler
   ========================================================= */
function viewSetup() {
  return `<div class="card center" style="margin-top:20vh"><h2>Kurulum bekleniyor</h2>
  <p class="mut">Firebase ayarları henüz eklenmedi (config.js).</p>
  <a class="btn" style="text-decoration:none;margin-top:12px" href="?local=1">Yerel deneme modunu aç</a></div>`;
}
function viewRoom() {
  return `<div class="center" style="padding-top:10vh"><div class="logo">Akşam <span>Düellosu</span></div>
  <div class="card" style="margin-top:28px;text-align:left"><h2 style="margin-bottom:6px">Oyun kodu</h2>
  <p class="mut small">İkinizin de aynı kodu girmesi gerekiyor. En az 6 karakter; harf, rakam, - veya _ kullanabilirsin. Kodu bilmeyen kimse verilerinizi göremez.</p>
  <form data-act="roomform"><label class="field"><input id="roomin" autocomplete="off" autocapitalize="off" placeholder="ör. gizli-kod-2026"></label>
  <p class="small" id="roomerr" style="color:var(--bad);min-height:18px"></p><button class="btn" type="submit">Devam</button></form></div></div>`;
}
const namesSet = () => !!(S.users?.m?.name && S.users?.e?.name);
function viewNames() {
  return `<div class="center" style="padding-top:8vh"><div class="logo">Akşam <span>Düellosu</span></div>
  <div class="card" style="margin-top:24px;text-align:left"><h2 style="margin-bottom:6px">Oyuncuların isimleri</h2>
  <p class="mut small">Bunu bir kez ayarlaman yeterli, sonra Profilim sekmesinden değiştirebilirsiniz.</p>
  <form data-act="namesform">${IDS.map((id) => `<label class="field"><span>${DEFAULT_NAMES[id]}</span><input id="nm-${id}" maxlength="20" value="${esc(S.users?.[id]?.name || "")}" placeholder="İsim"></label>`).join("")}
  <p class="small" id="nmerr" style="color:var(--bad);min-height:18px"></p><button class="btn" type="submit">Kaydet</button></form></div></div>`;
}
function viewSelect() {
  if (!namesSet()) return viewNames();
  return `<div class="center" style="padding-top:8vh"><div class="logo">Akşam <span>Düellosu</span></div>
  <h2 style="margin-top:28px">Kullanıcını seç</h2><p class="mut small">Bu seçim bu telefonda hatırlanır.</p>
  <div class="pick">${IDS.map((id) => `<button data-act="pick" data-id="${id}">${avHTML(id, 96)}<span>${esc(name(id))}</span></button>`).join("")}</div>
  <button class="btn ghost" style="margin-top:18px" data-act="editnames">İsimleri düzenle</button></div>`;
}
function testBar() {
  if (!TEST) return "";
  return `<div class="testbar">🧪 TEST MODU${LOCAL ? " (yerel)" : ""} — gerçek skorları etkilemez
  <div class="row"><button data-act="bot" class="${S.bot ? "on" : ""}">🤖 Bot rakip: ${S.bot ? "Açık" : "Kapalı"}</button>
  <button data-act="reset">♻️ Bugünü sıfırla</button><button data-act="switch">👥 Kullanıcı değiştir</button></div></div>`;
}
function header() {
  return `${testBar()}<div class="top"><div class="logo">Akşam <span>Düellosu</span></div><span class="chip">${dayLabel(S.day)} akşamı</span></div>`;
}
function reactBar() {
  return `<div class="reacts">${REACTS.map((e) => `<button data-act="react" data-e="${e}">${e}</button>`).join("")}</div>`;
}
function scoreBar(upto) {
  const { s } = totals(S.game, upto); const me = S.me, op = other(me);
  return `<div class="score"><div class="p">${avHTML(me, 34)}<span>${esc(name(me))}</span></div>
  <div class="center"><div class="n">${s[me]} – ${s[op]}</div></div>
  <div class="p" style="justify-content:flex-end"><span>${esc(name(op))}</span>${avHTML(op, 34)}</div></div>`;
}

function viewHome() {
  const g = S.game, op = other(S.me), di = dayInfo(now());
  const oppWaiting = readyFresh(g, op);
  return `${header()}<div class="card hero">
    <div class="vs">${avHTML(S.me, 72)}<i>VS</i>${avHTML(op, 72, oppWaiting ? "pulse" : "")}</div>
    <h2>Bugünün düellosu</h2>
    <div class="rules"><span class="chip">10 soru</span><span class="chip">⏱ 17 sn</span><span class="chip">🃏 1 joker</span></div>
    ${oppWaiting ? `<div class="notice">🔥 ${esc(name(op))} hazır, seni bekliyor!</div>` : ""}
    <button class="btn" data-act="start">Başla</button>
  </div>
  <div class="card center"><div class="mut small">Yeni düello saat 19:00'da</div><div class="cdbig" data-to="${di.next}" data-fmt="hms">${hms(di.next - now())}</div></div>
  ${prevButton()}`;
}
function prevButton() { return `<button class="btn ghost" data-act="dun">📜 Dünkü maça bak</button>`; }

function viewLobby() {
  const op = other(S.me);
  return `${header()}<div class="wait">${avHTML(op, 120, "pulse")}
    <h2><span>${esc(name(op))} bekleniyor</span><span class="dots"></span></h2>
    <p class="mut">O da Başla'ya basınca düello aynı anda başlayacak.</p>
    ${reactBar()}
    <button class="btn ghost" style="margin-top:20px" data-act="cancel">Vazgeç</button></div>`;
}
function viewCountdown() {
  const st = S.game.q[0].start;
  return `<div class="wait"><div class="mut">Düello başlıyor</div><div class="count" data-to="${st}" data-fmt="s">${Math.ceil((st - now()) / 1000)}</div></div>`;
}
function viewQuestion(i) {
  const q = questionsFor(S.day)[i], g = S.game, st = g.q[i].start, op = other(S.me);
  const canJoker = !jokerUsed(g, S.me);
  if (S.jokerQ !== i) { S.joker = false; S.jokerQ = i; }
  let body;
  if (q.k === "c") {
    body = `<span class="qtag">Hangisi?</span><div class="qtext">${esc(q.ask)}</div>
    <div class="opts"><button class="opt" data-act="pickopt" data-v="0">${esc(q.opts[0].n)}</button><div class="or">yoksa</div>
    <button class="opt" data-act="pickopt" data-v="1">${esc(q.opts[1].n)}</button></div>`;
  } else {
    body = `<span class="qtag">Tahmin et · en yakın kazanır</span><div class="qtext">${esc(q.text)}</div>
    <form data-act="estform"><div class="est"><input id="estin" inputmode="decimal" autocomplete="off" placeholder="${q.isYear ? "Yıl" : "Sayı"}">${q.unit ? `<b>${esc(q.unit)}</b>` : ""}</div>
    <div class="preview" id="estprev"></div><button class="btn" type="submit">Gönder</button></form>`;
  }
  return `${scoreBar(i - 1)}
  <div class="qmeta"><span>Soru ${i + 1}/${N}</span><span id="qsec" data-to="${st + QTIME}" data-fmt="s">17</span></div>
  <div class="timer"><div data-bar="${st + QTIME}" style="width:100%"></div></div>
  ${body}
  ${canJoker ? `<button class="joker ${S.joker ? "on" : ""}" data-act="joker">🃏 Çift puan jokeri ${S.joker ? "— AKTİF" : ""}</button>` : ""}
  <div class="oppst" id="oppst">${ans(g, i, op) ? `✅ ${esc(name(op))} cevapladı` : ""}</div>`;
}
function viewWaitQ(i) {
  const op = other(S.me), mine = ans(S.game, i, S.me), st = S.game.q[i].start;
  return `${scoreBar(i - 1)}<div class="wait" style="padding-top:4vh">${avHTML(op, 104, "pulse")}
  <h2><span>${esc(name(op))} bekleniyor</span><span class="dots"></span></h2>
  <p class="mut">${mine?.to ? "⏰ Süre doldu" : `✅ Cevabın ${sec(mine?.t)} içinde kaydedildi`}${mine?.j ? " · 🃏 joker" : ""}</p>
  <p class="mut small">Kalan süre: <span data-to="${st + QTIME}" data-fmt="s">–</span> sn</p>
  ${reactBar()}</div>`;
}
function answerText(q, x) {
  if (!x || x.v == null) return "⏰ Cevap yok";
  return q.k === "c" ? esc(q.opts[x.v]?.n ?? "?") : esc(fmtVal(x.v, q));
}
function viewReveal(i) {
  const g = S.game, q = questionsFor(S.day)[i], a = g.a?.[i] || {}, pts = scoreQ(q, a);
  const me = S.me, op = other(me);
  const nextAt = i < N - 1 ? g.q?.[i + 1]?.start : g.result?.showAt;
  let top;
  if (q.k === "c") {
    top = `<div class="qtext" style="font-size:18px;margin:8px 0 14px">${esc(q.ask)}</div><div class="opts" style="margin-bottom:14px">
    ${q.opts.map((o, k) => `<div class="opt ${k === q.c ? "right" : "wrong"}">${k === q.c ? "✅ " : ""}${esc(o.n)}<span class="val">${esc(fmtVal(o.v, q))}</span></div>`).join("")}</div>`;
  } else {
    top = `<div class="qtext" style="font-size:18px;margin:8px 0 6px">${esc(q.text)}</div><div class="answer"><div class="mut small">Doğru cevap</div><div class="big">${esc(fmtVal(q.ans, q))}</div></div>`;
  }
  const row = (id) => {
    const x = a[id]; const diff = q.k === "e" && x?.v != null ? ` <span class="tm">(fark: ${esc(fmtVal(Math.abs(x.v - q.ans), q))})</span>` : "";
    return `<div class="pr ${pts[id] ? "win" : ""}">${avHTML(id, 40)}<div class="grow"><div class="nm">${esc(name(id))}${x?.j ? " 🃏" : ""}</div>
    <div class="an">${answerText(q, x)}${diff}</div><div class="tm">⏱ ${sec(x?.t)}</div></div><div class="pts ${pts[id] ? "" : "z"}">+${pts[id]}</div></div>`;
  };
  return `${scoreBar(i)}<div class="qmeta"><span>Soru ${i + 1}/${N}</span><span>${q.note ? esc(q.note) : ""}</span></div>${top}
  <div class="pres">${row(me)}${row(op)}</div>
  ${nextAt ? `<div class="next">${i < N - 1 ? "Sonraki soru" : "Sonuçlar"} <span data-to="${nextAt}" data-fmt="s">${Math.max(0, Math.ceil((nextAt - now()) / 1000))}</span> sn içinde</div>` : `<div class="next">${esc(name(op))} bekleniyor<span class="dots"></span></div>`}
  ${reactBar()}`;
}
function resultCard(g, key) {
  const r = g.result, me = S.me, op = other(me);
  const byTime = r.s.m === r.s.e && r.w !== "d";
  const head = r.w === "d" ? `<div class="crown">🤝</div><h2>Berabere!</h2>` :
    `<div class="crown">👑</div><h2>${esc(name(r.w))} kazandı!</h2>${byTime ? `<div class="mut small">Puanlar eşit, toplam süre belirledi</div>` : ""}`;
  return `<div class="card winner">${r.w !== "d" ? avHTML(r.w, 96) : ""}${head}
  <div class="vsres">${[me, op].map((id) => `<div class="c">${avHTML(id, 44)}<div class="small">${esc(name(id))}</div><div class="n">${r.s[id]}</div><div class="mut small">⏱ ${sec(r.t[id])}</div></div>`).join("")}</div></div>
  ${qList(g, key)}`;
}
function qList(g, key) {
  const qs = questionsFor(key);
  return `<div class="list">${qs.map((q, i) => {
    const a = g.a?.[i] || {}, p = scoreQ(q, a);
    const qt = q.k === "c" ? `${q.ask} ${q.opts[0].n} / ${q.opts[1].n}` : q.text;
    const right = q.k === "c" ? q.opts[q.c].n : fmtVal(q.ans, q);
    return `<div class="li"><div class="q">${i + 1}. ${esc(qt)}</div><div class="r"><span>Doğru: <b>${esc(right)}</b></span></div>
    ${IDS.map((id) => `<div class="r"><span class="${p[id] ? "w" : ""}">${esc(name(id))}: ${answerText(q, a[id])}${a[id]?.j ? " 🃏" : ""}</span><span>${sec(a[id]?.t)} · +${p[id]}</span></div>`).join("")}</div>`;
  }).join("")}</div>`;
}
function viewResults() {
  const di = dayInfo(now());
  return `${header()}${resultCard(S.game, S.day)}
  <div class="card center" style="margin-top:14px"><div class="mut small">Yeni düello saat 19:00'da</div><div class="cdbig" data-to="${di.next}" data-fmt="hms">${hms(di.next - now())}</div></div>
  ${reactBar()}${prevButton()}`;
}
function viewPrev() {
  const key = prevKey(S.day), g = S.prevGame;
  let body;
  if (g === undefined) body = `<div class="card center mut">Yükleniyor…</div>`;
  else if (!g?.result) body = `<div class="card center mut">${dayLabel(key)} akşamı tamamlanmış bir maç yok.</div>`;
  else body = resultCard(g, key);
  return `${header()}<button class="overlay-back" data-act="back">‹ Geri</button><h2 style="margin-bottom:12px">${dayLabel(key)} akşamı</h2>${body}`;
}

/* Skor tablosu */
function stats() {
  const keys = Object.keys(S.days || {}).sort();
  const desc = keys.slice().reverse();
  const res = { m: { duel: 0, wordle: 0, playus: 0, overall: 0, streak: 0, best: 0 }, e: { duel: 0, wordle: 0, playus: 0, overall: 0, streak: 0, best: 0 } };
  const run = { m: 0, e: 0 };
  for (const k of keys) {
    const d = S.days[k];
    if (d.w === "m" || d.w === "e") res[d.w].duel++;
    if (d.wordle === "m" || d.wordle === "e") res[d.wordle].wordle++;
    if (d.playus === "m" || d.playus === "e") res[d.playus].playus++;
    const o = overallOf(d); if (o === "m" || o === "e") res[o].overall++;
    if (d.w) { for (const id of IDS) { run[id] = d.w === id ? run[id] + 1 : 0; res[id].best = Math.max(res[id].best, run[id]); } }
  }
  for (const id of IDS) { let c = 0; for (const k of desc) { const w = S.days[k].w; if (!w) continue; if (w === id) c++; else break; } res[id].streak = c; }
  // haftanın şampiyonu: son 7 oyun günü
  const weekStart = new Date(Date.parse(S.day) - 6 * D).toISOString().slice(0, 10);
  const wk = { m: 0, e: 0 };
  for (const k of keys) if (k >= weekStart && (S.days[k].w === "m" || S.days[k].w === "e")) wk[S.days[k].w]++;
  res.week = wk.m > wk.e ? "m" : wk.e > wk.m ? "e" : null;
  res.wk = wk;
  return res;
}
function overallOf(d) {
  let m = 0, e = 0;
  for (const f of ["w", "wordle", "playus"]) { if (d?.[f] === "m") m++; if (d?.[f] === "e") e++; }
  if (!m && !e) return null;
  return m > e ? "m" : e > m ? "e" : "d";
}
function badgesOf(id, st) {
  const b = [];
  if (st[id].streak >= 7) b.push(`<span class="badge g">👑 ${st[id].streak} seri</span>`);
  else if (st[id].streak >= 3) b.push(`<span class="badge">🔥 ${st[id].streak} seri</span>`);
  if (st.week === id) b.push(`<span class="badge">🏆 Haftanın şampiyonu</span>`);
  if (S.badges?.[id]?.sniper) b.push(`<span class="badge">🎯 Keskin nişancı</span>`);
  if (st[id].best >= 7 && st[id].streak < 7) b.push(`<span class="badge">⭐ Rekor ${st[id].best}</span>`);
  return b.join("");
}
function seg(field, cur) {
  return `<div class="seg">${["m", "e", "d"].map((v) => `<button class="${cur === v ? "on" : ""}" data-act="setday" data-f="${field}" data-v="${v}">${v === "d" ? "Berabere" : esc(name(v))}</button>`).join("")}</div>`;
}
function viewBoard() {
  const st = stats(), today = S.days?.[S.day] || {};
  const me = S.me, op = other(me);
  const plCard = (id) => `<div class="pl ${st[id].streak >= 7 ? "goldf" : ""}">${avHTML(id, 76, st[id].streak >= 7 ? "gold" : "")}
    <div class="nm">${esc(name(id))}</div><div class="big">${st[id].duel}</div><div class="mut small">düello galibiyeti</div>
    <div class="badges">${badgesOf(id, st)}</div></div>`;
  const ov = overallOf(today);
  const cnt = (f) => (today[f] === "m" || today[f] === "e" ? today[f] : null);
  const tm = ["w", "wordle", "playus"].filter((f) => cnt(f) === "m").length, te = ["w", "wordle", "playus"].filter((f) => cnt(f) === "e").length;
  const keys = Object.keys(S.days || {}).sort().reverse().slice(0, 7);
  const cell = (v) => (v === "m" ? `<span class="dm">${esc(name("m")).slice(0, 1)}</span>` : v === "e" ? `<span class="de">${esc(name("e")).slice(0, 1)}</span>` : v === "d" ? "<span>🤝</span>" : `<span class="mut">·</span>`);
  return `${header()}<div class="board">${plCard(me)}${plCard(op)}</div>
  <div class="card"><h3 style="margin-bottom:10px">Bugün · ${dayLabel(S.day)}</h3>
    <div class="gamerow"><div class="row between"><span class="lbl">⚔️ Düello</span><span class="small">${today.w ? (today.w === "d" ? "Berabere" : esc(name(today.w)) + " kazandı") : '<span class="mut">henüz oynanmadı</span>'}</span></div></div>
    <div class="gamerow"><span class="lbl">🟩 Wordle</span>${seg("wordle", today.wordle)}</div>
    <div class="gamerow"><span class="lbl">🎮 Playus</span>${seg("playus", today.playus)}</div>
    <div class="stat"><span>Günün skoru</span><b><span class="dm">${tm}</span> – <span class="de">${te}</span>${ov && ov !== "d" ? ` · ${esc(name(ov))} 👑` : ""}</b></div>
  </div>
  <div class="card"><h3 style="margin-bottom:6px">Genel</h3>
    ${[["⚔️ Düello", "duel"], ["🟩 Wordle", "wordle"], ["🎮 Playus", "playus"], ["👑 Günlük genel", "overall"]].map(([l, f]) => `<div class="stat"><span>${l}</span><b><span class="dm">${st.m[f]}</span> – <span class="de">${st.e[f]}</span></b></div>`).join("")}
    <div class="stat"><span>🔥 En uzun seri</span><b><span class="dm">${st.m.best}</span> – <span class="de">${st.e.best}</span></b></div>
    <div class="stat"><span>📅 Bu hafta (son 7 gün)</span><b><span class="dm">${st.wk.m}</span> – <span class="de">${st.wk.e}</span></b></div>
  </div>
  ${keys.length ? `<div class="card days"><h3 style="margin-bottom:6px">Son 7 gün</h3>
    <div class="d h"><span style="text-align:left">Gün</span><span>Düello</span><span>Wordle</span><span>Playus</span><span>👑</span></div>
    ${keys.map((k) => { const d = S.days[k]; return `<div class="d"><span style="text-align:left">${dayLabel(k)}</span>${cell(d.w)}${cell(d.wordle)}${cell(d.playus)}${cell(overallOf(d))}</div>`; }).join("")}</div>` : ""}`;
}

/* Profil */
function viewProfile() {
  if (!S.draft) S.draft = { name: name(S.me), av: avOf(S.me) };
  const d = S.draft, a = d.av;
  const swatches = (field, arr) => `<div class="opts-row">${arr.map((c, i) => `<button class="sw ${a[field] === i ? "on" : ""}" style="background:${c}" data-act="av" data-f="${field}" data-v="${i}" data-n="1"></button>`).join("")}</div>`;
  const styles = (field) => `<div class="opts-row">${AV[field].map((v) => `<button class="sty ${a[field] === v ? "on" : ""}" data-act="av" data-f="${field}" data-v="${v}">${avatarSVG({ ...a, [field]: v }, 54)}<span>${AV_LBL[v]}</span></button>`).join("")}</div>`;
  return `${header()}<div class="card prof"><span id="bigav"><span class="av">${avatarSVG(a, 128)}</span></span>
  <label class="field"><span>Kullanıcı adı</span><input id="nm" maxlength="20" value="${esc(d.name)}"></label>
  <div class="sec"><h3>Ten rengi</h3>${swatches("skin", AV.skin)}</div>
  <div class="sec"><h3>Saç modeli</h3>${styles("hair")}</div>
  <div class="sec"><h3>Saç rengi</h3>${swatches("hairColor", AV.hairColor)}</div>
  <div class="sec"><h3>Göz rengi</h3>${swatches("eyes", AV.eyes)}</div>
  <div class="sec"><h3>Ağız</h3>${styles("mouth")}</div>
  <div class="sec"><h3>Kıyafet</h3>${styles("outfit")}</div>
  <div class="sec"><h3>Kıyafet rengi</h3>${swatches("outfitColor", AV.outfitColor)}</div>
  <div class="sec"><h3>Sakal / bıyık</h3>${styles("facial")}</div>
  <div class="sec"><h3>Aksesuar</h3>${styles("acc")}</div>
  <div class="sec"><h3>Arka plan</h3>${swatches("bg", AV.bg)}</div>
  <button class="btn" style="margin-top:18px" data-act="save">Kaydet</button>
  <p class="mut small" id="saved" style="min-height:18px"></p></div>`;
}

function nav() {
  const t = (id, ic, l) => `<button class="${S.tab === id ? "on" : ""}" data-act="tab" data-t="${id}"><b>${ic}</b>${l}</button>`;
  return `<nav class="nav"><div class="in">${t("oyun", "⚔️", "Oyun")}${t("skor", "🏆", "Skor")}${t("profil", "👤", "Profilim")}</div></nav>`;
}

/* =========================================================
   Çizim
   ========================================================= */
function render(soft = false) {
  const app = $("#app");
  if (!S.me) {
    const k = "select|" + namesSet() + "|" + S.editNames;
    if (soft && k === S.viewKey && (S.editNames || !namesSet())) return;
    S.viewKey = k; app.innerHTML = S.editNames ? viewNames() : viewSelect(); return;
  }
  const ph = phase();
  const key = `${S.me}|${S.tab}|${ph.p}|${ph.i}|${S.overlay}|${inGame(ph)}`;
  if (soft && key === S.viewKey) {
    if (ph.p === "question") { const el = $("#oppst"); const op = other(S.me); if (el) el.textContent = ans(S.game, ph.i, op) ? `✅ ${name(op)} cevapladı` : ""; return; }
    if (S.tab === "profil" && !inGame(ph) && !S.overlay) return;
    if (["lobby", "waitq", "countdown"].includes(ph.p)) return;
  }
  const changed = key !== S.viewKey;
  S.viewKey = key;
  let html;
  if (inGame(ph)) {
    html = ph.p === "countdown" ? viewCountdown() : ph.p === "question" ? viewQuestion(ph.i) : ph.p === "waitq" ? viewWaitQ(ph.i) : viewReveal(ph.i);
  } else if (S.overlay === "dun") html = viewPrev() + nav();
  else if (S.tab === "skor") html = viewBoard() + nav();
  else if (S.tab === "profil") html = viewProfile() + nav();
  else html = (ph.p === "lobby" ? viewLobby() : ph.p === "results" ? viewResults() : viewHome()) + nav();
  const y = window.scrollY;
  app.innerHTML = html;
  if (changed) window.scrollTo(0, 0); else window.scrollTo(0, y);
  if (ph.p === "question" && changed) { const inp = $("#estin"); if (inp) setTimeout(() => inp.focus(), 50); }
  updateTimers();
}
function updateTimers() {
  const t = now();
  for (const el of $$("[data-to]")) {
    const left = Number(el.dataset.to) - t;
    el.textContent = el.dataset.fmt === "hms" ? hms(left) : String(Math.max(0, Math.ceil(left / 1000)));
  }
  for (const el of $$("[data-bar]")) el.style.width = Math.max(0, Math.min(100, ((Number(el.dataset.bar) - t) / QTIME) * 100)) + "%";
}

/* =========================================================
   Etkileşim
   ========================================================= */
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act;
  if (act === "estform") return;
  const op = S.me ? other(S.me) : null;
  switch (act) {
    case "pick": S.me = b.dataset.id; store.setItem(ME_KEY, S.me); S.draft = null; render(); break;
    case "tab": S.tab = b.dataset.t; S.overlay = null; S.draft = null; render(); break;
    case "start": {
      const t = now(); S.lastBeat = t;
      await db.set(gp(`ready/${S.me}`), t); break;
    }
    case "cancel": await db.remove(gp(`ready/${S.me}`)); break;
    case "react": sendReact(b.dataset.e); break;
    case "joker": S.joker = !S.joker; b.classList.toggle("on", S.joker); b.textContent = `🃏 Çift puan jokeri ${S.joker ? "— AKTİF" : ""}`; break;
    case "pickopt": { const ph = phase(); if (ph.p !== "question") return; $$(".opt").forEach((o) => (o.disabled = true)); await answerAs(S.me, ph.i, Number(b.dataset.v), S.joker); break; }
    case "dun": S.overlay = "dun"; S.prevGame = undefined; render(); S.prevGame = await db.get(`games/${prevKey(S.day)}`); render(); break;
    case "back": S.overlay = null; render(); break;
    case "setday": {
      const f = b.dataset.f, v = b.dataset.v, cur = S.days?.[S.day]?.[f];
      await db.set(`days/${S.day}/${f}`, cur === v ? null : v); break;
    }
    case "av": {
      const f = b.dataset.f, v = b.dataset.n ? Number(b.dataset.v) : b.dataset.v;
      const nmEl = $("#nm"); if (nmEl) S.draft.name = nmEl.value;
      S.draft.av = { ...S.draft.av, [f]: v };
      const y = window.scrollY; const rows = $$(".opts-row").map((r) => r.scrollLeft);
      $("#app").innerHTML = viewProfile() + nav();
      $$(".opts-row").forEach((r, i) => (r.scrollLeft = rows[i] || 0)); window.scrollTo(0, y);
      break;
    }
    case "save": {
      const nm = ($("#nm")?.value || "").trim().slice(0, 20) || DEFAULT_NAMES[S.me];
      S.draft.name = nm;
      await db.update(`users/${S.me}`, { name: nm, av: S.draft.av });
      const s = $("#saved"); if (s) s.textContent = "✅ Kaydedildi";
      break;
    }
    case "bot": S.bot = !S.bot; S.viewKey = ""; render(); break;
    case "reset":
      if (!TEST) return;
      await db.remove(gp()); await db.remove(`days/${S.day}`); S.botQ = -1; S.sniperDone = false; break;
    case "editnames": S.editNames = true; render(); break;
    case "switch": store.removeItem(ME_KEY); S.me = null; S.draft = null; render(); break;
  }
});
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (ev.target.dataset.act === "roomform") {
    const c = ($("#roomin")?.value || "").trim();
    if (!validRoom(c)) { $("#roomerr").textContent = "En az 6 karakter; sadece harf, rakam, - ve _"; return; }
    localStorage.setItem(ROOM_KEY, c);
    location.hash = encodeURIComponent(c); location.reload(); return;
  }
  if (ev.target.dataset.act === "namesform") {
    const v = {}; for (const id of IDS) v[id] = ($("#nm-" + id)?.value || "").trim().slice(0, 20);
    if (!v.m || !v.e) { $("#nmerr").textContent = "İki ismi de yaz"; return; }
    if (v.m === v.e) { $("#nmerr").textContent = "İsimler farklı olmalı"; return; }
    await db.update("users", { "m/name": v.m, "e/name": v.e });
    S.editNames = false; S.viewKey = ""; render(); return;
  }
  const ph = phase(); if (ph.p !== "question") return;
  const v = parseNum($("#estin")?.value);
  if (v == null) { $("#estprev").textContent = "Bir sayı yaz"; return; }
  ev.target.querySelector("button").disabled = true;
  await answerAs(S.me, ph.i, v, S.joker);
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "estin") {
    const ph = phase(); const q = questionsFor(S.day)[ph.i]; const v = parseNum(ev.target.value);
    $("#estprev").textContent = v == null || !q ? "" : "= " + fmtVal(v, q);
  }
  if (ev.target.id === "nm" && S.draft) S.draft.name = ev.target.value;
});

function sendReact(e) {
  if (!S.game && !S.day) return;
  floatEmoji(e);
  db.push(gp("react"), { f: S.me, em: e, ts: now() });
}
function floatEmoji(e, from) {
  const fx = $("#fx");
  for (let k = 0; k < (from ? 5 : 3); k++) {
    const d = document.createElement("div"); d.className = "fly"; d.textContent = e;
    d.style.left = 10 + Math.random() * 80 + "%"; d.style.animationDelay = k * 0.15 + "s";
    fx.appendChild(d); setTimeout(() => d.remove(), 3200);
  }
  if (from) { const t = document.createElement("div"); t.className = "toast"; t.textContent = `${from}: ${e}`; fx.appendChild(t); setTimeout(() => t.remove(), 2700); }
}
function onGame() {
  const r = S.game?.react || {};
  if (!S.seenReact) { S.seenReact = new Set(Object.keys(r)); return; }
  for (const [k, v] of Object.entries(r)) {
    if (S.seenReact.has(k)) continue;
    S.seenReact.add(k);
    if (v && v.f && v.f !== S.me && EMOJI_OK(v.em)) floatEmoji(v.em, name(v.f));
  }
}
const EMOJI_OK = (e) => REACTS.includes(e);
let connEl = null;
function setConn(ok) {
  if (ok) { connEl?.remove(); connEl = null; return; }
  if (!connEl) { connEl = document.createElement("div"); connEl.className = "conn"; connEl.textContent = "Bağlantı yok — tekrar bağlanıyor…"; document.body.appendChild(connEl); }
}

/* =========================================================
   Başlangıç
   ========================================================= */
function subscribeDay() {
  S.day = dayInfo(now()).key;
  S.unsubGame?.();
  S.game = null; S.seenReact = null; S.botQ = -1; S.sniperDone = false;
  S.unsubGame = db.on(`games/${S.day}`, (v) => { S.game = v; onGame(); drive(); render(true); });
}
async function cleanup() {
  try {
    const games = await db.get("games"); if (!games) return;
    const keep = prevKey(S.day);
    for (const k of Object.keys(games)) if (k < keep) db.remove(`games/${k}`);
  } catch {}
}
let lastKey = "";
function tick() {
  if (dayInfo(now()).key !== S.day) { subscribeDay(); S.overlay = null; }
  if (!S.me) return;
  drive();
  const ph = phase(); const k = `${ph.p}|${ph.i}`;
  if (k !== lastKey) { lastKey = k; render(true); } else updateTimers();
}
async function init() {
  if (!ROOM) { $("#app").innerHTML = viewRoom(); return; }
  if (!LOCAL && !location.hash) history.replaceState(null, "", location.pathname + location.search + "#" + encodeURIComponent(ROOM));
  if (LOCAL) db = makeLocal();
  else if (!firebaseConfig) { $("#app").innerHTML = viewSetup(); return; }
  else {
    try { db = await makeFirebase(firebaseConfig); }
    catch (e) { $("#app").innerHTML = `<div class="card center" style="margin-top:20vh">Bağlanılamadı. İnterneti kontrol edip sayfayı yenile.</div>`; return; }
  }
  S.me = store.getItem(ME_KEY);
  if (S.me && !IDS.includes(S.me)) S.me = null;
  S.day = dayInfo(now()).key;
  db.on("users", (v) => { S.users = v || {}; render(true); });
  db.on("days", (v) => { S.days = v || {}; render(true); });
  db.on("badges", (v) => { S.badges = v || {}; render(true); });
  subscribeDay();
  render();
  setInterval(tick, 100);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { S.viewKey = ""; render(); } });
  cleanup();
}
init();
