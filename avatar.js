// Akşam Düellosu — avatar çizimi ve seçenekleri

const HAIR_COLORS = ["#1d1a1a", "#2c1608", "#4a2c1a", "#7b4a26", "#b8803f", "#ead08a", "#c2452d", "#a0a0a0", "#ececec", "#7e57c2", "#ec6aa0", "#3a7bd5", "#16a085"];

export const AV = {
  skin: ["#FFE8D2", "#FFE3C8", "#F6C9A2", "#EDB98A", "#E2AC80", "#C68863", "#9A6542", "#6A4028"],
  hair: ["kisa", "kazinmis", "fade", "yan", "pompadour", "kivircik", "afro", "sacak", "bob", "uzun", "ortadan", "dalgali", "uzunkivircik", "atkuyrugu", "ikikuyruk", "orgu", "topuz", "kel"],
  hairColor: HAIR_COLORS,
  brows: ["normal", "kalin", "ince", "kavisli", "catik"],
  eyeShape: ["normal", "buyuk", "badem", "kirpikli", "mutlu", "kirpma"],
  eyes: ["#3b2314", "#6b4423", "#8d6e3f", "#3f7d3a", "#2f80d0", "#6f8796", "#111111"],
  mouth: ["gulus", "kocaman", "sirit", "dil", "ruj", "opucuk", "saskin"],
  facial: ["yok", "biyik", "burma", "keci", "vandyke", "kirli", "cene", "kisasakal", "gursakal", "uzunsakal"],
  beardColor: HAIR_COLORS,
  face: ["yok", "cil", "ben", "allik", "bant"],
  glasses: ["yok", "gozluk", "yuvarlak", "gunes", "kalp"],
  head: ["yok", "bere", "sapka", "kulaklik", "tac", "cicek", "kedi"],
  jewel: ["yok", "kupe", "halka", "hizma", "kolye"],
  outfit: ["tisort", "hoodie", "kazak", "balikci", "gomlek", "ceket", "elbise", "forma"],
  outfitColor: ["#ff6b81", "#ffa94d", "#ffd43b", "#69db7c", "#20c997", "#4dabf7", "#3b5bdb", "#9775fa", "#f783ac", "#343a40", "#f1f3f5"],
  bg: ["#ffd6e7", "#d6e4ff", "#d3f9d8", "#fff3bf", "#e5dbff", "#ffe0cc", "#c5f6fa", "#ffc9c9"],
};

export const AV_LBL = {
  kisa: "Kısa", kazinmis: "Kazınmış", fade: "Fade", yan: "Yana", pompadour: "Kabarık ön", kivircik: "Kıvırcık", afro: "Afro", sacak: "Kakül",
  bob: "Küt", uzun: "Uzun", ortadan: "Ortadan ayrık", dalgali: "Dalgalı", uzunkivircik: "Uzun kıvırcık", atkuyrugu: "At kuyruğu",
  ikikuyruk: "İki kuyruk", orgu: "Örgü", topuz: "Topuz", kel: "Kel",
  normal: "Normal", kalin: "Kalın", ince: "İnce", kavisli: "Kavisli", catik: "Çatık",
  buyuk: "Büyük", badem: "Badem", kirpikli: "Kirpikli", mutlu: "Mutlu", kirpma: "Göz kırpma",
  gulus: "Gülüş", kocaman: "Kahkaha", sirit: "Sırıtma", dil: "Dil", ruj: "Ruj", opucuk: "Öpücük", saskin: "Şaşkın",
  yok: "Yok", biyik: "Bıyık", burma: "Burma bıyık", keci: "Keçi sakal", vandyke: "Bıyık + keçi", kirli: "Kirli sakal",
  cene: "Çene hattı", kisasakal: "Kısa sakal", gursakal: "Gür sakal", uzunsakal: "Uzun sakal",
  cil: "Çil", ben: "Ben", allik: "Allık", bant: "Yara bandı",
  gozluk: "Gözlük", yuvarlak: "Yuvarlak", gunes: "Güneş", kalp: "Kalp",
  bere: "Bere", sapka: "Şapka", kulaklik: "Kulaklık", tac: "Taç", cicek: "Çiçek", kedi: "Kedi kulağı",
  kupe: "Küpe", halka: "Halka küpe", hizma: "Hızma", kolye: "Kolye",
  tisort: "Tişört", hoodie: "Kapüşon", kazak: "Kazak", balikci: "Balıkçı yaka", gomlek: "Gömlek", ceket: "Ceket", elbise: "Elbise", forma: "Forma",
};

export const DEFAULT_AV = {
  m: { skin: 4, hair: "kisa", hairColor: 2, brows: "normal", eyeShape: "normal", eyes: 0, mouth: "gulus", facial: "kirli", face: "yok", glasses: "yok", head: "yok", jewel: "yok", outfit: "hoodie", outfitColor: 5, bg: 1 },
  e: { skin: 2, hair: "uzun", hairColor: 3, brows: "ince", eyeShape: "kirpikli", eyes: 1, mouth: "gulus", facial: "yok", face: "yok", glasses: "yok", head: "yok", jewel: "kupe", outfit: "kazak", outfitColor: 8, bg: 0 },
};

// Eski kayıtlardaki tek "acc" alanını yeni alanlara taşır
export function normalizeAv(a, def) {
  const out = { ...def, ...(a || {}) };
  if (a && a.acc && !a.glasses && !a.head && !a.jewel) {
    if (["gozluk", "gunes"].includes(a.acc)) out.glasses = a.acc;
    else if (["bere", "tac", "cicek"].includes(a.acc)) out.head = a.acc;
    else if (a.acc === "kupe") out.jewel = "kupe";
  }
  delete out.acc;
  if (a && !a.v) {
    // ilk sürümde paletler daha kısaydı: eski indeksleri yeni paletteki aynı renge taşı
    const MAP = { skin: [1, 2, 4, 5, 6, 7], hairColor: [0, 2, 3, 4, 5, 6, 7, 9, 10], eyes: [0, 1, 3, 4, 5, 6], outfitColor: [0, 1, 2, 3, 5, 7, 8, 9, 10] };
    for (const k in MAP) if (Number.isInteger(a[k]) && MAP[k][a[k]] !== undefined) out[k] = MAP[k][a[k]];
  }
  out.v = 2;
  return out;
}

function shade(hex, p) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = p < 0 ? 0 : 255, k = Math.abs(p);
  r = Math.round(r + (t - r) * k); g = Math.round(g + (t - g) * k); b = Math.round(b + (t - b) * k);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
const pick = (arr, i, d) => arr[Number.isInteger(i) && arr[i] ? i : d];
let uid = 0;

export function avatarSVG(a, size = 64) {
  const skin = pick(AV.skin, a.skin, 2), hc = pick(AV.hairColor, a.hairColor, 0);
  const bc = Number.isInteger(a.beardColor) ? pick(AV.beardColor, a.beardColor, 0) : hc;
  const ec = pick(AV.eyes, a.eyes, 0), oc = pick(AV.outfitColor, a.outfitColor, 5), bg = pick(AV.bg, a.bg, 1);
  const sd = shade(skin, -0.12), hd = shade(hc, -0.25), od = shade(oc, -0.2), bcd = shade(bc, -0.2);
  const browC = shade(Number.isInteger(a.beardColor) && a.hair === "kel" ? bc : hc, -0.25);
  const H = (d, extra = "") => `<path d="${d}" fill="${hc}" ${extra}/>`;

  // ---- saç ----
  const PART = H("M27,47 Q25,19 50,19 Q75,19 73,47 Q71,33 56,29 Q44,35 27,47 Z");
  const KISA = H("M28,42 Q27,18 50,18 Q73,18 72,42 Q69,29 50,28 Q31,29 28,42 Z");
  const SACAK = H("M26,48 Q24,18 50,18 Q76,18 74,48 L72,40 Q62,35 50,37 Q38,35 28,40 Z");
  const ORTA = H("M27,50 Q24,18 50,19 Q76,18 73,50 Q70,32 52,25 L48,25 Q30,32 27,50 Z");
  const curls = (pts, r) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hc}"/>`).join("");
  let back = "", front = "";
  switch (a.hair) {
    case "kazinmis": front = H("M28,40 Q27,19 50,19 Q73,19 72,40 Q68,27 50,26 Q32,27 28,40 Z", 'opacity=".6"'); break;
    case "fade": front = H("M31,34 Q30,12 52,12 Q72,13 70,34 Q62,24 50,25 Q38,24 31,34 Z") + H("M28,45 Q27,31 32,28 L32,41 Z", 'opacity=".45"') + H("M72,45 Q73,31 68,28 L68,41 Z", 'opacity=".45"'); break;
    case "yan": front = H("M27,44 Q26,18 50,18 Q74,18 73,44 Q71,31 62,29 Q46,37 30,35 Q28,39 27,44 Z"); break;
    case "pompadour": front = H("M28,41 Q25,14 45,10 Q61,6 71,15 Q77,22 72,41 Q69,27 52,26 Q34,27 28,41 Z") + `<path d="M40,14 Q52,9 64,15" stroke="${hd}" stroke-width="1.5" fill="none" opacity=".6"/>`; break;
    case "kivircik": front = KISA + curls([[30, 34], [34, 25], [42, 20], [50, 18], [58, 20], [66, 25], [70, 34], [27, 43], [73, 43]], 8); break;
    case "afro": back = `<circle cx="50" cy="34" r="31" fill="${hc}"/>`; front = H("M29,40 Q30,24 50,23 Q70,24 71,40 Q66,31 50,31 Q34,31 29,40 Z"); break;
    case "sacak": front = SACAK; break;
    case "bob": back = H("M24,42 Q22,74 31,76 L69,76 Q78,74 76,42 Z"); front = SACAK; break;
    case "uzun": back = H("M25,42 Q22,88 33,94 L67,94 Q78,88 75,42 Z"); front = PART; break;
    case "ortadan": back = H("M25,44 Q21,90 33,95 L67,95 Q79,90 75,44 Z"); front = ORTA; break;
    case "dalgali": back = H("M25,40 Q18,58 27,70 Q20,82 31,94 L69,94 Q80,82 73,70 Q82,58 75,40 Z"); front = PART; break;
    case "uzunkivircik":
      back = curls([[26, 40], [23, 50], [24, 61], [26, 72], [29, 83], [35, 91], [74, 40], [77, 50], [76, 61], [74, 72], [71, 83], [65, 91]], 9);
      front = KISA + curls([[31, 33], [37, 24], [45, 20], [53, 19], [61, 22], [67, 28], [71, 36]], 8); break;
    case "atkuyrugu": back = H("M68,28 Q94,38 84,80 Q80,60 70,46 Z"); front = PART; break;
    case "ikikuyruk": back = `<ellipse cx="21" cy="56" rx="7" ry="15" fill="${hc}"/><ellipse cx="79" cy="56" rx="7" ry="15" fill="${hc}"/><circle cx="25" cy="42" r="3" fill="${shade(hc, 0.4)}"/><circle cx="75" cy="42" r="3" fill="${shade(hc, 0.4)}"/>`; front = ORTA; break;
    case "orgu": back = H("M26,42 Q24,66 31,70 L69,70 Q76,66 74,42 Z"); front = PART + [62, 69, 76, 83, 90].map((y, k) => `<ellipse cx="${71 + k * 0.8}" cy="${y}" rx="4.6" ry="4.4" fill="${k % 2 ? hc : hd}"/>`).join(""); break;
    case "topuz": back = `<circle cx="50" cy="15" r="10" fill="${hc}"/>`; front = PART; break;
    case "kel": front = `<ellipse cx="42" cy="30" rx="6" ry="3" fill="#fff" opacity=".25"/>`; break;
    default: front = KISA;
  }

  // ---- kıyafet ----
  const outfits = {
    tisort: `<path d="M42,78.6 Q50,87 58,78.6 Z" fill="${sd}"/>`,
    hoodie: `<path d="M33,80 Q50,93 67,80 Q60,77 50,77 Q40,77 33,80 Z" fill="${od}"/><path d="M45,86 L44,96 M55,86 L56,96" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
    kazak: `<path d="M40,78 Q50,84 60,78 L60,83 Q50,89 40,83 Z" fill="${od}"/>`,
    balikci: `<path d="M41,66 L59,66 L60,81 Q50,84 40,81 Z" fill="${od}"/><path d="M41,70 L59,70 M41,74 L59,74 M41,78 L59,78" stroke="${oc}" stroke-width=".8"/>`,
    gomlek: `<path d="M42,78 L50,88 L46,92 L38,81 Z M58,78 L50,88 L54,92 L62,81 Z" fill="#fff"/><circle cx="50" cy="92" r="1.3" fill="${od}"/><circle cx="50" cy="97" r="1.3" fill="${od}"/>`,
    ceket: `<path d="M42,78.6 L50,97 L58,78.6 Z" fill="#fff"/><path d="M42,78.6 L48,93 L39,86 Z M58,78.6 L52,93 L61,86 Z" fill="${od}"/>`,
    elbise: `<path d="M41,78.5 L50,90 L59,78.5 Z" fill="${sd}"/>`,
    forma: `<path d="M43,78.6 L50,87 L57,78.6 Z" fill="${sd}"/><path d="M14,92 L86,92" stroke="#fff" stroke-width="2"/><text x="50" y="100" font-size="9" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">10</text>`,
  };

  // ---- sakal / bıyık ----
  const MUST = `<path d="M43,57.6 Q47,55 50,57 Q53,55 57,57.6 Q50,59.6 43,57.6 Z" fill="${bc}"/>`;
  const BURMA = `<path d="M42,57 Q46,54.5 50,56.5 Q54,54.5 58,57 Q61,56.5 62.5,53 Q64,58.5 58.5,59.3 Q54,59.6 50,58.2 Q46,59.6 41.5,59.3 Q36,58.5 37.5,53 Q39,56.5 42,57 Z" fill="${bc}"/>`;
  const KECI = `<path d="M45,64.5 Q50,63 55,64.5 Q55.5,72 50,75 Q44.5,72 45,64.5 Z" fill="${bc}"/>`;
  const SAKAL = (y, op = 1) => `<path d="M28,50 Q29,${y - 1} 50,${y} Q71,${y - 1} 72,50 Q68,64 58,64 Q50,58 42,64 Q32,64 28,50 Z" fill="${bc}" opacity="${op}"/>`;
  const beardUnder = {
    kirli: `<path d="M29,52 Q31,72 50,72 Q69,72 71,52 Q66,66 50,66 Q34,66 29,52 Z" fill="${bc}" opacity=".35"/><path d="M43,57.6 Q50,56 57,57.6 Q50,59.2 43,57.6 Z" fill="${bc}" opacity=".35"/>`,
    cene: `<path d="M28,47 Q29,74 50,75 Q71,74 72,47 L69.5,47 Q68.5,71 50,72 Q31.5,71 30.5,47 Z" fill="${bc}"/>`,
    kisasakal: SAKAL(75, 0.92),
    gursakal: SAKAL(79),
    uzunsakal: `<path d="M28,50 Q27,80 38,90 Q50,100 62,90 Q73,80 72,50 Q68,64 58,64 Q50,58 42,64 Q32,64 28,50 Z" fill="${bc}"/><path d="M44,78 Q50,84 56,78 M42,86 Q50,92 58,86" stroke="${bcd}" stroke-width="1" fill="none" opacity=".6"/>`,
  };
  const beardOver = { biyik: MUST, burma: BURMA, keci: KECI, vandyke: MUST + KECI, kisasakal: MUST, gursakal: MUST, uzunsakal: MUST };

  // ---- kaşlar ----
  const bw = { normal: 2.2, kalin: 3.6, ince: 1.3, kavisli: 2.2, catik: 2.6 }[a.brows] || 2.2;
  const brows = a.brows === "kavisli" ? ["M36,40 Q41,34.5 46,39", "M54,39 Q59,34.5 64,40"]
    : a.brows === "catik" ? ["M36,37.5 L46,41", "M54,41 L64,37.5"]
    : ["M36,40 Q41,37 46,40", "M54,40 Q59,37 64,40"];
  const browSvg = brows.map((d) => `<path d="${d}" stroke="${browC}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`).join("");

  // ---- gözler ----
  const eye = (x, kind) => {
    switch (kind) {
      case "buyuk": return `<ellipse cx="${x}" cy="47" rx="4.8" ry="5.4" fill="#fff"/><circle cx="${x}" cy="47.6" r="3.2" fill="${ec}"/><circle cx="${x + 1.2}" cy="46.2" r="1.1" fill="#fff"/>`;
      case "badem": return `<ellipse cx="${x}" cy="47.5" rx="3.9" ry="2.6" fill="${ec}"/><circle cx="${x + 1.2}" cy="46.8" r=".9" fill="#fff"/>`;
      case "mutlu": return `<path d="M${x - 3.6},48.5 Q${x},44 ${x + 3.6},48.5" stroke="#3a2418" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      case "kirpikli": return `<ellipse cx="${x}" cy="47" rx="3.2" ry="3.8" fill="${ec}"/><circle cx="${x + 1.2}" cy="45.6" r="1.1" fill="#fff"/><path d="M${x + (x < 50 ? -3 : 3)},44.5 l${x < 50 ? -2.4 : 2.4},-1.8 M${x + (x < 50 ? -1.5 : 1.5)},43.6 l${x < 50 ? -1.4 : 1.4},-2.2" stroke="#2a1a12" stroke-width="1.1" stroke-linecap="round"/>`;
      default: return `<ellipse cx="${x}" cy="47" rx="3.2" ry="3.8" fill="${ec}"/><circle cx="${x + 1.2}" cy="45.6" r="1.1" fill="#fff"/>`;
    }
  };
  const eyesSvg = a.eyeShape === "kirpma" ? eye(41, "normal") + eye(59, "mutlu") : eye(41, a.eyeShape) + eye(59, a.eyeShape);

  // ---- ağız ----
  const mouths = {
    gulus: `<path d="M43,60 Q50,66 57,60" stroke="#7a2e2e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    kocaman: `<path d="M42,59 Q50,70 58,59 Z" fill="#7a2e2e"/><path d="M44,59.6 L56,59.6 L55,61.6 L45,61.6 Z" fill="#fff"/>`,
    sirit: `<path d="M44,62 Q52,64 57,58" stroke="#7a2e2e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    dil: `<path d="M43,60 Q50,66 57,60" stroke="#7a2e2e" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M47.5,62.6 Q50,68 52.5,62.6 Z" fill="#ff6b81"/>`,
    ruj: `<path d="M43,60.2 Q46.5,57.6 50,59.4 Q53.5,57.6 57,60.2 Q50,66.5 43,60.2 Z" fill="#d6336c"/><path d="M43.5,60.4 Q50,62 56.5,60.4" stroke="#a61e4d" stroke-width=".8" fill="none"/>`,
    opucuk: `<ellipse cx="51" cy="61" rx="2.6" ry="3" fill="#d6336c"/><path d="M48.6,61 L53.4,61" stroke="#a61e4d" stroke-width=".7"/>`,
    saskin: `<ellipse cx="50" cy="61.5" rx="3" ry="3.8" fill="#7a2e2e"/>`,
  };

  // ---- yüz detayı ----
  const faces = {
    cil: [[34, 53], [37, 55], [33, 56.5], [36.5, 52], [66, 53], [63, 55], [67, 56.5], [63.5, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="#9c5b3b" opacity=".7"/>`).join(""),
    ben: `<circle cx="60" cy="58" r="1.1" fill="#3a2418"/>`,
    allik: `<circle cx="35" cy="56" r="5" fill="#ff6b8b" opacity=".45"/><circle cx="65" cy="56" r="5" fill="#ff6b8b" opacity=".45"/>`,
    bant: `<g transform="rotate(-25 64 54)"><rect x="58" y="51.5" width="12" height="5" rx="2.2" fill="#f4c99b"/><rect x="62" y="51.5" width="4" height="5" fill="#e8b27f"/></g>`,
  };

  // ---- gözlük ----
  const glasses = {
    gozluk: `<g fill="none" stroke="#222" stroke-width="1.8"><rect x="34" y="42" width="14" height="10" rx="3"/><rect x="52" y="42" width="14" height="10" rx="3"/><path d="M48,46 L52,46"/></g>`,
    yuvarlak: `<g fill="none" stroke="#c99a12" stroke-width="1.3"><circle cx="41" cy="47" r="6"/><circle cx="59" cy="47" r="6"/><path d="M47,46.5 Q50,44.5 53,46.5"/></g>`,
    gunes: `<g fill="#1a1a1a"><rect x="33.5" y="42" width="14" height="10" rx="4"/><rect x="52.5" y="42" width="14" height="10" rx="4"/><rect x="47" y="45" width="6" height="2"/></g>`,
    kalp: `<g fill="#ff2d6f">${[41, 59].map((x) => `<path d="M${x},52.5 L${x - 6},46.5 Q${x - 6},41.5 ${x - 3},41.5 Q${x},41.5 ${x},44.5 Q${x},41.5 ${x + 3},41.5 Q${x + 6},41.5 ${x + 6},46.5 Z"/>`).join("")}<rect x="46" y="45" width="8" height="1.6"/></g>`,
  };

  // ---- başlık ----
  const head = {
    bere: `<path d="M25,40 Q25,11 50,11 Q75,11 75,40 Z" fill="${oc}"/><rect x="23" y="35" width="54" height="8" rx="4" fill="${od}"/><circle cx="50" cy="10" r="5" fill="#fff"/>`,
    sapka: `<path d="M26,37 Q26,13 50,13 Q74,13 74,37 Z" fill="${oc}"/><path d="M50,33 Q74,29 88,36 Q75,41 50,38 Z" fill="${od}"/><circle cx="50" cy="13.5" r="2" fill="${od}"/>`,
    kulaklik: `<path d="M24,47 Q24,13 50,13 Q76,13 76,47" stroke="#2b2b2b" stroke-width="4" fill="none"/><rect x="19" y="41" width="10" height="15" rx="4.5" fill="${oc}"/><rect x="71" y="41" width="10" height="15" rx="4.5" fill="${oc}"/>`,
    tac: `<path d="M34,22 L37,9 L44,17 L50,6 L56,17 L63,9 L66,22 Z" fill="#f5c542" stroke="#c99a12" stroke-width="1"/><circle cx="50" cy="16" r="1.8" fill="#e03131"/>`,
    cicek: `<g transform="translate(69,25)">${[0, 72, 144, 216, 288].map((r) => `<circle cx="0" cy="-5" r="4" fill="#ff8fab" transform="rotate(${r})"/>`).join("")}<circle r="3" fill="#ffd43b"/></g>`,
    kedi: `<path d="M27,31 L29,9 L45,21 Z M73,31 L71,9 L55,21 Z" fill="${hc === "#ececec" ? "#bbb" : hc}"/><path d="M30,26 L31,14 L40,21 Z M70,26 L69,14 L60,21 Z" fill="#ffadc6"/>`,
  };

  // ---- takı ----
  const jewel = {
    kupe: `<circle cx="28" cy="57" r="2.2" fill="#f5c542"/><circle cx="72" cy="57" r="2.2" fill="#f5c542"/>`,
    halka: `<circle cx="28" cy="58.5" r="3.6" fill="none" stroke="#f5c542" stroke-width="1.4"/><circle cx="72" cy="58.5" r="3.6" fill="none" stroke="#f5c542" stroke-width="1.4"/>`,
    hizma: `<circle cx="52.6" cy="55.6" r="1.8" fill="none" stroke="#d9d9d9" stroke-width="1"/>`,
    kolye: `<path d="M40,79 Q50,92 60,79" stroke="#f5c542" stroke-width="1.3" fill="none"/><circle cx="50" cy="88.5" r="2.2" fill="#f5c542"/>`,
  };

  const id = "av" + uid++;
  const hairOverHead = a.head === "bere" || a.head === "sapka";
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#${id})">
<rect width="100" height="100" fill="${bg}"/>${back}
<rect x="44" y="62" width="12" height="18" fill="${sd}"/>
<path d="M14,101 Q14,80 50,78 Q86,80 86,101 Z" fill="${oc}"/>${outfits[a.outfit] || outfits.tisort}${a.jewel === "kolye" ? jewel.kolye : ""}
<circle cx="28" cy="49" r="5" fill="${skin}"/><circle cx="72" cy="49" r="5" fill="${skin}"/>
<ellipse cx="50" cy="47" rx="22" ry="24" fill="${skin}"/>
${beardUnder[a.facial] || ""}${hairOverHead ? "" : front}
${browSvg}${eyesSvg}
<path d="M50,50 Q48,55 51,56" stroke="${sd}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<circle cx="35" cy="56" r="4" fill="#ff8fa3" opacity=".3"/><circle cx="65" cy="56" r="4" fill="#ff8fa3" opacity=".3"/>
${faces[a.face] || ""}${mouths[a.mouth] || mouths.gulus}${beardOver[a.facial] || ""}
${a.jewel && a.jewel !== "kolye" ? jewel[a.jewel] || "" : ""}${glasses[a.glasses] || ""}${head[a.head] || ""}
</g></svg>`;
}

// Profil düzenleyicideki bölümler: [başlık, alan, tür]
export const EDITOR = [
  ["Ten rengi", "skin", "color"],
  ["Saç modeli", "hair", "style"],
  ["Saç rengi", "hairColor", "color"],
  ["Kaşlar", "brows", "style"],
  ["Gözler", "eyeShape", "style"],
  ["Göz rengi", "eyes", "color"],
  ["Ağız", "mouth", "style"],
  ["Sakal / bıyık", "facial", "style"],
  ["Sakal rengi", "beardColor", "color"],
  ["Yüz detayı", "face", "style"],
  ["Gözlük", "glasses", "style"],
  ["Şapka / başlık", "head", "style"],
  ["Takı", "jewel", "style"],
  ["Kıyafet", "outfit", "style"],
  ["Kıyafet rengi", "outfitColor", "color"],
  ["Arka plan", "bg", "color"],
];
