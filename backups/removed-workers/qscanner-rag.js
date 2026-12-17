var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/classify.js
function PARTS_ALIAS() {
  return { sites: 0, social: 1, domestic: 2, all: [0, 1, 2] };
}
function isDirectoryHost(host) {
  const h = String(host || "").toLowerCase().replace(/^www\./, "");
  return FINDER_DIRECTORIES.some((d) => h === d || h.endsWith(`.${d}`));
}
function canonicalPathKey(path) {
  try {
    return decodeURIComponent(path).toLowerCase();
  } catch {
    return path.toLowerCase();
  }
}
function webAddressOf(href) {
  const s = String(href || "").trim();
  if (!s) return null;
  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.hostname !== "resolve") return null;
  const domain = (u.searchParams.get("domain") || "").trim();
  if (!domain) return null;
  if (u.protocol === "tg:") return `https://t.me/${domain}`;
  if (u.protocol === "et:") return `https://eitaa.com/${domain}`;
  return null;
}
function classifyLink(raw) {
  const text = String(raw || "").trim();
  if (!text || text.length > 400) return null;
  let u;
  try {
    u = new URL(text);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.username || u.password) return null;
  if (u.port) return null;
  if (!u.hostname) return null;
  let host = u.hostname.toLowerCase();
  if (host.startsWith("web.")) return null;
  if (host.startsWith("www.")) host = host.slice(4);
  if (!host.includes(".") || /^[\d.]+$/.test(host)) return null;
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  const seg = u.pathname.split("/").filter(Boolean);
  const messenger = MESSENGERS[host];
  if (messenger) {
    const [kind, part, readable] = messenger;
    if (kind === "whatsapp") {
      if (seg.length < 2 || seg[0] !== "channel") return null;
      const id = seg[1];
      if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
      return {
        url: `https://whatsapp.com/channel/${id}`,
        kind,
        key: `whatsapp:${id}`,
        part,
        readable: false,
        host: "",
        handle: id
      };
    }
    const path2 = seg[0] === "s" ? seg.slice(1) : seg.slice();
    if (!path2.length) return null;
    let h = path2[0];
    if (h.startsWith("@")) h = h.slice(1);
    const low = h.toLowerCase();
    if (RESERVED.has(low)) return null;
    if (kind === "instagram") {
      if (!IG_HANDLE.test(h) || h.startsWith(".")) return null;
      return {
        url: `https://www.instagram.com/${low}/`,
        kind,
        key: `instagram:${low}`,
        part,
        readable: false,
        host: "",
        handle: low
      };
    }
    if (path2.length > 2 || path2.length === 2 && !/^\d+$/.test(path2[1])) return null;
    if (!HANDLE.test(h) || low.endsWith("bot") || low.includes("admin") || low.includes("marketing")) {
      return null;
    }
    return {
      url: `https://${CANONICAL_HOST[kind]}/${h}`,
      kind,
      key: `${kind}:${low}`,
      part,
      readable,
      host: "",
      handle: h
    };
  }
  if (NOT_SITES.some((x) => host === x || host.endsWith(`.${x}`))) return null;
  if (FILE_LIKE.test(u.pathname)) return null;
  const rawQuery = {};
  for (const [k, v] of u.searchParams.entries()) {
    const lk = k.toLowerCase();
    if (lk.startsWith("utm_") || TRACKING.has(lk)) continue;
    rawQuery[k] = v;
  }
  const sortedKeys = Object.keys(rawQuery).sort();
  const qs = sortedKeys.map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(rawQuery[k])}`).join("&");
  let path = u.pathname ? u.pathname.replace(/\/+/g, "/") : "/";
  const lowerPath = path.toLowerCase();
  for (const idx of ["/index.html", "/index.htm", "/index.php"]) {
    if (lowerPath.endsWith(idx)) {
      path = path.slice(0, path.length - idx.length);
      if (!path) path = "/";
      break;
    }
  }
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  const url = `${u.protocol}//${host}${path}${qs ? `?${qs}` : ""}`;
  if (url.length > 220) return null;
  const queryPart = qs ? `?${qs.toLowerCase()}` : "";
  return {
    url,
    kind: "site",
    key: `site:${host}${canonicalPathKey(path)}${queryPart}`,
    part: 0,
    readable: true,
    host,
    handle: ""
  };
}
function previewUrl(kind, url) {
  if (kind !== "telegram" && kind !== "bale" && kind !== "eitaa") return url;
  try {
    const u = new URL(url);
    const seg = u.pathname.split("/").filter(Boolean).pop() || "";
    return `https://${u.host}/s/${seg}`;
  } catch {
    return url;
  }
}
var FinderPart, FINDER_DIRECTORIES, MESSENGERS, CANONICAL_HOST, RESERVED, NOT_SITES, FILE_LIKE, HANDLE, IG_HANDLE, TRACKING;
var init_classify = __esm({
  "src/classify.js"() {
    FinderPart = PARTS_ALIAS();
    __name(PARTS_ALIAS, "PARTS_ALIAS");
    FINDER_DIRECTORIES = [
      "mychannels.ir",
      "canaljoo.ir",
      "canalha.ir",
      "joinchannel.ir",
      "cafechannel.ir",
      "linkdoniwebsit.ir"
    ];
    __name(isDirectoryHost, "isDirectoryHost");
    MESSENGERS = {
      "t.me": ["telegram", 1, true],
      "telegram.me": ["telegram", 1, true],
      "telegram.dog": ["telegram", 1, true],
      "instagram.com": ["instagram", 1, false],
      "whatsapp.com": ["whatsapp", 1, false],
      "eitaa.com": ["eitaa", 2, true],
      "ble.ir": ["bale", 2, true],
      "rubika.ir": ["rubika", 2, true],
      "splus.ir": ["soroush", 2, false],
      "igap.net": ["igap", 2, false],
      "gap.im": ["gap", 2, false]
    };
    CANONICAL_HOST = {
      telegram: "t.me",
      instagram: "www.instagram.com",
      eitaa: "eitaa.com",
      bale: "ble.ir",
      rubika: "rubika.ir",
      soroush: "splus.ir",
      igap: "igap.net",
      gap: "gap.im"
    };
    RESERVED = /* @__PURE__ */ new Set([
      "share",
      "join",
      "joinchat",
      "joing",
      "joinc",
      "s",
      "search",
      "proxy",
      "socks",
      "addstickers",
      "addemoji",
      "addlist",
      "iv",
      "c",
      "login",
      "contact",
      "setlanguage",
      "boost",
      "giftcode",
      "invoice",
      "confirmphone",
      "k",
      "a",
      "z",
      "web",
      "download",
      "apps",
      "faq",
      "privacy",
      "blog",
      "dl",
      "about",
      "app",
      "home",
      "index",
      "channel",
      "channels",
      "terms",
      "support",
      "help",
      "tos",
      "static",
      "assets",
      "api",
      "auth",
      "p",
      "reel",
      "reels",
      "explore",
      "accounts",
      "stories",
      "tv",
      "direct",
      "developer",
      "legal",
      "tags",
      "locations",
      "challenge",
      "landing",
      "rules",
      "features",
      "security"
    ]);
    NOT_SITES = [
      "google.com",
      "google.ir",
      "googleapis.com",
      "gstatic.com",
      "googletagmanager.com",
      "bing.com",
      "microsoft.com",
      "msn.com",
      "live.com",
      "duckduckgo.com",
      "yahoo.com",
      "yimg.com",
      "yahooapis.com",
      "yandex.com",
      "yandex.ru",
      "naver.com",
      "naver.net",
      "pstatic.net",
      "seznam.cz",
      "qwant.com",
      "dogpile.com",
      "ecosia.org",
      "metager.org",
      "mojeek.com",
      "marginalia.nu",
      "search.marginalia.nu",
      "searx.be",
      "priv.au",
      "rismoon.com",
      "apple.com",
      "facebook.com",
      "fb.com",
      "twitter.com",
      "x.com",
      "youtube.com",
      "youtu.be",
      "linkedin.com",
      "pinterest.com",
      "aparat.com",
      "wikipedia.org",
      "wikimedia.org",
      "github.com",
      "githubusercontent.com",
      "huggingface.co",
      "hf.co",
      "cafebazaar.ir",
      "myket.ir",
      "enamad.ir",
      "samandehi.ir",
      "zarinpal.com",
      "shaparak.ir",
      "neshan.org",
      "balad.ir",
      "waze.com",
      "wa.me",
      "telegram.org",
      "w3.org",
      "schema.org",
      "gravatar.com",
      "wordpress.org",
      "wordpress.com",
      "cloudflare.com",
      "cloudflareinsights.com",
      "bale.ai",
      "eitaa.ir",
      "rubika.app",
      "archive.org",
      "zarebin.ir",
      "gerdoo.me",
      "tgstat.com",
      "telegramchannels.me",
      "tlgrm.eu",
      "youtube-nocookie.com",
      "cdninstagram.com",
      "instagram.com",
      "whatsapp.com",
      "bit.ly",
      "t.co",
      "goo.gl",
      "s.id",
      ...FINDER_DIRECTORIES
    ];
    FILE_LIKE = /\.(?:jpe?g|png|gif|svg|webp|ico|pdf|zip|rar|apk|exe|dmg|mp4|mp3|avi|mov|css|js|xml|json|xlsx?|docx?|pptx?)$/i;
    HANDLE = /^[a-zA-Z][a-zA-Z0-9_]{2,63}$/;
    IG_HANDLE = /^[a-zA-Z0-9._]{2,30}$/;
    TRACKING = /* @__PURE__ */ new Set([
      "fbclid",
      "gclid",
      "srsltid",
      "yclid",
      "msclkid",
      "igshid",
      "igsh",
      "ref",
      "share",
      "_ga",
      "_gl",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content"
    ]);
    __name(canonicalPathKey, "canonicalPathKey");
    __name(webAddressOf, "webAddressOf");
    __name(classifyLink, "classifyLink");
    __name(previewUrl, "previewUrl");
  }
});

// src/util.js
function normalizeText(value) {
  return String(value ?? "").replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, "").replace(/[یيى]/g, "\u06CC").replace(/[كک]/g, "\u06A9").replace(/[أإآٱ]/g, "\u0627").replace(/[ة]/g, "\u0647").replace(/[ؤ]/g, "\u0648").replace(/[ئ]/g, "\u06CC").replace(/\u0640/g, "").replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).replace(/[\u064b-\u0652]/g, "").toLowerCase();
}
function normRe(src, flags = "i") {
  return new RegExp(normalizeText(src), flags);
}
function collapseSpaces(s) {
  return String(s ?? "").replace(/\r\n?/g, "\n").replace(/[ \t\u00a0\u2000-\u200a]+/g, " ").replace(/ ?\n[ \n]*/g, "\n").replace(/\n{2,}/g, "\n").trim();
}
function oneLine(s, max = 200) {
  const clean = String(s ?? "").replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max);
}
function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}
function fnv1a(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function hash64(str) {
  const a = fnv1a(str);
  const b = fnv1a(`${String(str)}salt`);
  return a * 4294967296 + b;
}
function splitSentences(text) {
  const parts = String(text ?? "").replace(/\s+/g, " ").split(/(?<=[.!؟?!])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 1);
  return parts;
}
function parseJsonSafe(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === "object") return value;
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}
function tokenize(text) {
  return normalizeText(text).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length >= 3);
}
var init_util = __esm({
  "src/util.js"() {
    __name(normalizeText, "normalizeText");
    __name(normRe, "normRe");
    __name(collapseSpaces, "collapseSpaces");
    __name(oneLine, "oneLine");
    __name(clampInt, "clampInt");
    __name(fnv1a, "fnv1a");
    __name(hash64, "hash64");
    __name(splitSentences, "splitSentences");
    __name(parseJsonSafe, "parseJsonSafe");
    __name(tokenize, "tokenize");
  }
});

// src/lex.js
function usesSiteOperator(query) {
  return /\bsite:/i.test(String(query || ""));
}
function queryTokens(query) {
  return tokenize(query).filter((t) => !["\u0642\u06CC\u0645\u062A", "\u0627\u0645\u0631\u0648\u0632", "the", "and", "for", "with"].includes(t) || t === "\u0642\u06CC\u0645\u062A");
}
function buildTermRe(src, flags = "i") {
  const alts = String(src).split("|").map((a) => a.trim()).filter(Boolean).map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(alts.map((a) => `${LEFT}(?:${a})${RIGHT}`).join("|"), flags);
}
function productCategory(text) {
  const norm = normalizeText(text);
  const test = /* @__PURE__ */ __name((re) => normRe(re).test(norm), "test");
  if (test("\u0645\u06CC\u0644\u06AF\u0631\u062F|\u0622\u0631\u0645\u0627\u062A\u0648\u0631")) return "rebar";
  if (test("\u0648\u0631\u0642|\u0634\u06CC\u062A|\u06AF\u0627\u0644\u0648\u0627\u0646\u06CC\u0632\u0647|\u0631\u0648\u063A\u0646\u06CC")) return "sheet";
  if (test("\u062A\u06CC\u0631\u0622\u0647\u0646|\u0627\u0647\u0631\u0627\u0632|\u0646\u0628\u0634\u06CC|\u0628\u0627\u0644\u0627\u0646\u0633|\u0646\u0627\u0648\u062F\u0627\u0646\u06CC|\u0627\u0628\u0631\u06CC")) return "structural";
  if (test("\u067E\u0631\u0648\u0641\u06CC\u0644|\u0642\u0648\u0637\u06CC|\u0644\u0648\u0644\u0647|\u0627\u062A\u0635\u0627\u0644|\u0641\u0644\u0646\u062C")) return "pipe_profile";
  if (test("\u0636\u0627\u06CC\u0639\u0627\u062A|\u0642\u0631\u0627\u0636\u0647|\u0628\u0627\u0632\u06CC\u0627\u0641\u062A|\u0627\u0633\u06A9\u0631\u0627\u067E")) return "scrap";
  if (test("\u0627\u0633\u062A\u06CC\u0644|\u0636\u062F ?\u0632\u0646\u06AF|\u0627\u0633\u062A\u0646\u0644\u0633")) return "stainless";
  if (test("\u0645\u0633|\u0628\u0631\u0646\u062C|\u0627\u0644\u0648\u0645\u06CC\u0646\u06CC\u0648\u0645|\u0622\u0644\u0648\u0645\u06CC\u0646\u06CC\u0648\u0645|\u0631\u0648\u06CC|\u0633\u0631\u0628|\u0646\u06CC\u06A9\u0644")) return "nonferrous";
  if (test("\u0645\u0627\u0634\u06CC\u0646\u200C?\u0622\u0644\u0627\u062A|\u062F\u0633\u062A\u06AF\u0627\u0647|cnc|\u067E\u0631\u0633|\u062A\u0631\u0627\u0634|\u0647\u06CC\u062F\u0631\u0648\u0644\u06CC\u06A9")) return "machinery";
  if (test("\u0633\u06CC\u0645\u0627\u0646|\u062E\u0627\u06A9|\u0634\u0646|\u0645\u0627\u0633\u0647")) return "construction";
  return "other";
}
function tradeEvidence(text) {
  const norm = normalizeText(text);
  const products = /* @__PURE__ */ new Set();
  for (const m of norm.matchAll(PRODUCT_RE_ALL)) products.add(m[0]);
  const tradeHits = (norm.match(new RegExp(TRADE_RE.source, "gi")) || []).length;
  const wholesale = WHOLESALE_RE.test(norm);
  const hasUnits = UNIT_RE.test(norm);
  const nonMetal = isNonIndustry(norm);
  const goods = products.size;
  const score = Math.max(0, Math.min(1, goods * 0.18 + Math.min(tradeHits, 6) * 0.1 + (wholesale ? 0.18 : 0) + (hasUnits ? 0.16 : 0) - (nonMetal ? 0.5 : 0)));
  return { goods, tradeHits, wholesale, hasUnits, nonMetal, score };
}
function isNonIndustry(normText) {
  return normRe(
    "\u0642\u0631\u0635 \u0622\u0647\u0646|\u06A9\u067E\u0633\u0648\u0644|\u0634\u0631\u0628\u062A|\u0645\u06A9\u0645\u0644|\u0641\u0631\u06CC\u062A\u06CC\u0646|\u0647\u0645\u0648\u06AF\u0644\u0648\u0628\u06CC\u0646|\u0622\u0646\u0645\u06CC|mdf|pvc|\u06A9\u0627\u0628\u06CC\u0646\u062A|\u0645\u0648\u06A9\u062A|\u06A9\u062A\u0627\u0646|\u062A\u0632\u06CC\u06CC\u0646\u06CC|\u0628\u0627\u0632\u06CC \u0641\u06A9\u0631\u06CC|\u0645\u062F\u0644 \u0645\u062C\u0633\u0645\u0647|\u0645\u0627\u06A9\u062A|\u067E\u0631\u06CC\u0646\u062A\u0631 \u0633\u0647.?\u0628\u0639\u062F\u06CC|\u06A9\u0627\u0645\u067E\u06CC\u0648\u062A\u0631|\u0644\u067E\u200C\u062A\u0627\u067E|\u0645\u0648\u0628\u0627\u06CC\u0644|\u06AF\u0648\u0634\u06CC \u0645\u0648\u0628\u0627\u06CC\u0644|\u0637\u0644\u0627 \u0648 \u0633\u06A9\u0647|\u0633\u06A9\u0647 \u0627\u0645\u0627\u0645\u06CC|\u0622\u0631\u0627\u06CC\u0634\u06CC|\u0628\u0647\u062F\u0627\u0634\u062A\u06CC|\u0628\u0644\u06CC\u0637|\u0631\u0632\u0631\u0648|\u0647\u062A\u0644|\u062A\u0648\u0631 \u0645\u0633\u0627\u0641\u0631\u062A\u06CC|\u0628\u06CC\u0645\u0647|\u0648\u0627\u0645|\u0642\u0631\u0636\u200C\u0627\u0644\u062D\u0633\u0646\u0647"
  ).test(normText);
}
function knownCity(text) {
  const norm = normalizeText(text);
  for (const c of KNOWN_CITIES) {
    if (!c) continue;
    const nc = normalizeText(c);
    if (nc && norm.includes(nc)) return c.trim();
  }
  return "";
}
function placeMentions(text) {
  const norm = normalizeText(text);
  return PLACES.filter((p) => norm.includes(normalizeText(p))).length;
}
function isPhoneLike(chunk) {
  const d = String(chunk || "").replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 1776)).replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 1632)).replace(/[^0-9]/g, "").replace(/^(?:0098|98)/, "");
  if (/^0?9\d{9}$/.test(d)) return true;
  return /^0[1-8]\d{8,9}$/.test(d);
}
function contactLines(text, { max = 3 } = {}) {
  const s = String(text || "");
  const out = [];
  const phones = s.match(PHONE_RE);
  if (phones) out.push(...[...new Set(phones)].slice(0, max));
  const addr = s.match(ADDRESS_RE);
  if (addr) out.push(...addr.slice(0, max).map((a) => a.replace(/\s+/g, " ").trim().slice(0, 140)));
  return out.slice(0, max * 2).join(" | ");
}
var LEFT, RIGHT, PRODUCT_RE, WHOLESALE_RE, TRADE_RE, UNIT_RE, PRODUCT_RE_ALL, KNOWN_CITIES, PLACES, PHONE_RE, PDI, PND, PEND, PSEP, PHONE_SPACED_RE, CARD_RE, EMAIL_RE, ADDRESS_RE, CONTACT_PATTERNS;
var init_lex = __esm({
  "src/lex.js"() {
    init_util();
    __name(usesSiteOperator, "usesSiteOperator");
    __name(queryTokens, "queryTokens");
    LEFT = String.raw`(?<=^|[\s،.؛:!?()"“”\u200c/\-])`;
    RIGHT = String.raw`(?=$|[\s،.؛:!?()"'‌\-/ِـ])`;
    __name(buildTermRe, "buildTermRe");
    PRODUCT_RE = buildTermRe(
      normalizeText(
        "\u0645\u06CC\u0644\u06AF\u0631\u062F|\u0622\u062C\u062F\u0627\u0631|\u0634\u0645\u0634|\u0628\u0644\u062A|\u0628\u06CC\u0644\u062A|\u0627\u0633\u0644\u0628|\u0648\u0631\u0642|\u06AF\u0627\u0644\u0648\u0627\u0646\u06CC\u0632\u0647|\u0622\u0646\u06CC\u0644|\u0631\u0648\u063A\u0646\u06CC|\u0633\u06CC\u0627\u0647|\u062A\u06CC\u0631\u0622\u0647\u0646|\u0627\u0647\u0631\u0627\u0632|\u0646\u0628\u0634\u06CC|\u0628\u0627\u0644\u0627\u0646\u0633|\u067E\u0631\u0648\u0641\u06CC\u0644|\u0642\u0648\u0637\u06CC|\u0644\u0648\u0644\u0647|\u0645\u0627\u0646\u06CC\u0633\u0645\u0627\u0646|\u0627\u062A\u0635\u0627\u0644|\u0641\u0644\u0646\u062C|\u0632\u0627\u06CC\u067E|\u0633\u06CC\u0645\u0627\u0646|\u0622\u0647\u0646 ?\u0622\u0644\u0627\u062A|\u0622\u0647\u0646 ?\u0641\u0631\u0648\u0634|\u0641\u0648\u0644\u0627\u062F|\u0627\u0633\u062A\u0646\u0644\u0633|\u0627\u0633\u062A\u06CC\u0644|\u0636\u062F ?\u0632\u0646\u06AF|\u0645\u0633|\u0628\u0631\u0646\u062C|\u0627\u0644\u0648\u0645\u06CC\u0646\u06CC\u0648\u0645|\u0622\u0644\u0648\u0645\u06CC\u0646\u06CC\u0648\u0645|\u0628\u0631\u0648\u0646\u0632|\u0631\u0648\u06CC|\u0633\u0631\u0628|\u0646\u06CC\u06A9\u0644|\u062A\u06CC\u062A\u0646\u06CC\u0645|\u062A\u06CC\u062A\u0627\u0646\u06CC\u0648\u0645|\u062A\u0646\u06AF\u0633\u062A\u0646|\u0645\u0648\u0644\u06CC\u0628\u062F\u0646|\u06A9\u0628\u0627\u0644\u062A|\u0627\u0633\u0641\u0646\u062C|\u0642\u0631\u0627\u0636\u0647|\u0636\u0627\u06CC\u0639\u0627\u062A|\u0646\u0627\u0648\u062F\u0627\u0646\u06CC|\u0627\u0628\u0631\u06CC|machine|cnc|\u062A\u062C\u0647\u06CC\u0632\u0627\u062A"
      )
    );
    WHOLESALE_RE = normRe("\u0622\u0647\u0646\u200C?\u0622\u0644\u0627\u062A|\u0622\u0647\u0646\u200C?\u0641\u0631\u0648\u0634|\u0628\u0646\u06AF\u0627\u0647|\u067E\u062E\u0634 \u0639\u0645\u062F\u0647|\u062A\u0648\u0632\u06CC\u0639|\u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC|\u06A9\u0627\u0631\u062E\u0627\u0646\u0647|\u0645\u062C\u0645\u0648\u0639\u0647|\u0628\u0627\u0632\u0627\u0631|\u0628\u0648\u0631\u0633|\u0627\u0646\u0628\u0627\u0631|\u0628\u0646\u0627\u062F\u0631|\u0634\u0631\u06A9\u062A", "i");
    TRADE_RE = normRe(
      "\u0642\u06CC\u0645\u062A|\u0646\u0631\u062E|\u0628\u0647\u0627\u06CC|\u0641\u0631\u0648\u0634|\u0641\u0631\u0648\u0634\u0646\u062F\u0647|\u062E\u0631\u06CC\u062F|\u062E\u0631\u06CC\u062F\u0627\u0631|\u0639\u0631\u0636\u0647|\u0639\u0645\u062F\u0647|\u062A\u0646|\u06A9\u06CC\u0644\u0648|\u06A9\u0627\u0631\u062A\u0646|\u067E\u0627\u0644\u062A|\u0645\u062A\u0631|\u0641\u0628\u0631\u06CC\u06A9|\u0628\u0646\u062F\u0644|\u0634\u06CC\u062A|\u0645\u0646\u0627\u0642\u0635\u0647|\u0645\u0632\u0627\u06CC\u062F\u0647|\u067E\u06CC\u0634.?\u0641\u0627\u06A9\u062A\u0648\u0631|\u0627\u06CC\u0646\u0648\u06CC\u0633|\u0641\u0627\u06A9\u062A\u0648\u0631|\u062D\u0642\u0648\u0642\u06CC|\u062A\u0645\u0627\u0633|\u0648\u06CC\u0631\u0645\u0627\u0646\u062A|\u0627\u0631\u0633\u0627\u0644|\u0628\u0627\u0631\u06AF\u06CC\u0631\u06CC|\u062A\u062D\u0648\u06CC\u0644",
      "i"
    );
    UNIT_RE = buildTermRe(
      normalizeText("\u062A\u0648\u0645|\u062A\u0648\u0645\u0627\u0646|\u0631\u06CC\u0627\u0644|\u062F\u0644\u0627\u0631|\u06CC\u0648\u0627\u0646|\u06CC\u0624\u0648\u0627\u0646|yuan|usd|euro|kg|\u06A9\u06CC\u0644\u0648\u06AF\u0631\u0645|\u06A9\u06CC\u0644\u0648|\u062A\u0646|\u0628\u0631\u06AF|\u0628\u0633\u062A\u0647|\u0628\u0646\u062F\u0644|\u0631\u0648\u0644|\u0645\u062A\u0631|\u0633\u0627\u0646\u062A\u06CC|\u0645\u06CC\u0644\u06CC|\u0627\u06CC\u0646\u0686|\u0639\u0631\u0636|\u0636\u062E\u0627\u0645\u062A|\u0634\u0627\u062E\u0647|\u0641\u0628\u0631\u06CC\u06A9|\u0628\u0627\u0646\u062F\u0644")
    );
    PRODUCT_RE_ALL = new RegExp(PRODUCT_RE.source, "gi");
    __name(productCategory, "productCategory");
    __name(tradeEvidence, "tradeEvidence");
    __name(isNonIndustry, "isNonIndustry");
    KNOWN_CITIES = [
      "\u062A\u0647\u0631\u0627\u0646",
      "\u0627\u0635\u0641\u0647\u0627\u0646",
      "\u062A\u0628\u0631\u06CC\u0632",
      "\u0645\u0634\u0647\u062F",
      "\u0627\u0647\u0648\u0627\u0632",
      "\u0634\u06CC\u0631\u0627\u0632",
      "\u06A9\u0631\u062C",
      "\u0627\u0631\u0627\u06A9",
      "\u06CC\u0632\u062F",
      "\u06A9\u0631\u0645\u0627\u0646",
      "\u0628\u0646\u062F\u0631\u0639\u0628\u0627\u0633",
      "\u0631\u0634\u062A",
      "\u0642\u0645",
      "\u0633\u0646\u0646\u062F\u062C",
      "\u06A9\u0631\u0645\u0627\u0646\u0634\u0627\u0647",
      "\u0647\u0645\u062F\u0627\u0646",
      "\u0632\u0627\u0647\u062F\u0627\u0646",
      "\u0627\u0631\u062F\u0628\u06CC\u0644",
      "\u0628\u062C\u0646\u0648\u0631\u062F",
      "\u0646\u062C\u0641\u200C\u0622\u0628\u0627\u062F",
      "\u0634\u0647\u0631\u06A9\u0631\u062F",
      "\u06AF\u0631\u06AF\u0627\u0646",
      "\u0628\u06CC\u0631\u062C\u0646\u062F",
      "\u0633\u0627\u0631\u06CC",
      "\u06AF\u0646\u0628\u062F\u06A9\u0627\u0648\u0633",
      "\u0627\u0628\u0647\u0631",
      "\u0632\u0631\u06CC\u0646\u200C\u0634\u0647\u0631",
      "\u0627\u0644\u06CC\u06AF\u0648\u062F\u0631\u0632",
      "\u062E\u0631\u0645\u200C\u0622\u0628\u0627\u062F",
      "\u0628\u0646\u062F\u0631 \u0627\u0646\u0632\u0644\u06CC",
      "\u0644\u0646\u06AF\u0631\u0648\u062F",
      "\u0631\u0648\u062F\u0633\u0631",
      "\u062A\u0646\u06A9\u0627\u0628\u0646",
      "\u0686\u0627\u062F\u06AF\u0627\u0646",
      "\u0645\u0644\u0627\u06CC\u0631"
    ];
    PLACES = [
      "\u0628\u0627\u0632\u0627\u0631",
      "\u0628\u0648\u0631\u0633",
      "\u0627\u0646\u0628\u0627\u0631",
      "\u06A9\u0627\u0631\u062E\u0627\u0646\u0647",
      "\u0628\u0646\u06AF\u0627\u0647",
      "\u0634\u0647\u0631\u06A9 \u0635\u0646\u0639\u062A\u06CC",
      "\u0628\u0646\u062F\u0631",
      "\u06AF\u0645\u0631\u06A9",
      "\u067E\u0627\u06CC\u0627\u0646\u0647",
      "\u062F\u0641\u062A\u0631",
      "\u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC"
    ];
    __name(knownCity, "knownCity");
    __name(placeMentions, "placeMentions");
    PHONE_RE = /(?:\+98|0098|0)?9\d{9}|(?:0[1-8]\d{9})/g;
    PDI = "[0-9\u06F0-\u06F9\u0660-\u0669]";
    PND = `(?<!${PDI})`;
    PEND = `(?!${PDI})`;
    PSEP = "[ \\t\xA0\u2009\u200A\u200C\u200E\u200F\\-/\u2012-\u2015]";
    PHONE_SPACED_RE = new RegExp(
      `${PND}(?:\\+\\s?98|00\\s?98)?[0\u06F0\u0660]?${PSEP}?[9\u06F9\u0669](?:${PDI}|${PSEP}){7,12}${PDI}${PEND}|${PND}[0\u06F0\u0660][1-8\u06F1-\u06F8\u0661-\u0668](?:${PDI}|${PSEP}){7,12}${PDI}${PEND}`,
      "g"
    );
    __name(isPhoneLike, "isPhoneLike");
    CARD_RE = /\b(?:6037|6104|6219|6221|5022|5057|6273|5058)\d{12}\b/g;
    EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]{2,}/g;
    ADDRESS_RE = /(?:آدرس|نشانی|خـیابان|خیابان|بلوار|بزرگراه|کوچه|پلاک|طبقه|واحد|انبار|کارخانه)[^\n]{0,120}/g;
    __name(contactLines, "contactLines");
    CONTACT_PATTERNS = { PHONE_RE, PHONE_SPACED_RE, EMAIL_RE, CARD_RE, ADDRESS_RE };
  }
});

// src/engines.js
function activeProviders(list = ALL_PROVIDERS) {
  return list.filter((p) => p.enabled !== false);
}
function rememberHost(u) {
  try {
    const h = new URL(u).hostname.toLowerCase().replace(/^www\./, "");
    if (h.includes(".")) PROVIDER_HOSTS.add(h);
  } catch {
  }
}
function decodeEntities(s) {
  return String(s || "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, h) => {
    const n = parseInt(h, 16);
    return Number.isFinite(n) && n <= 1114111 ? String.fromCodePoint(n) : "";
  }).replace(/&#(\d+);/g, (_, d) => {
    const n = parseInt(d, 10);
    return Number.isFinite(n) && n <= 1114111 ? String.fromCodePoint(n) : "";
  });
}
function stripTags(s) {
  return decodeEntities(String(s || "").replace(/<[^>]{0,400}>/g, " ")).replace(/\s+/g, " ").trim();
}
function oneLine2(s, max = 280) {
  const clean = String(s || "").replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max);
}
function unwrapResultLink(href) {
  let h = decodeEntities(String(href || "").trim());
  if (!h) return null;
  if (h.startsWith("//")) h = `https:${h}`;
  let u;
  try {
    u = new URL(h);
  } catch {
    return null;
  }
  if ((u.protocol === "tg:" || u.protocol === "et:") && u.hostname === "resolve") {
    const domain = (u.searchParams.get("domain") || "").trim();
    if (!domain) return null;
    return u.protocol === "tg:" ? `https://t.me/${domain}` : `https://eitaa.com/${domain}`;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();
  if (host.endsWith("duckduckgo.com") && u.pathname.startsWith("/l/")) {
    return u.searchParams.get("uddg") || null;
  }
  if (host.endsWith("yahoo.com")) {
    const m = u.pathname.match(YAHOO_RU_RE);
    if (!m) return null;
    try {
      const decoded = decodeURIComponent(m[1]);
      return decoded.startsWith("http") ? decoded : null;
    } catch {
      return null;
    }
  }
  if (host.endsWith("bing.com") && u.pathname.startsWith("/ck/")) {
    const raw = u.searchParams.get("u");
    if (!raw || !raw.startsWith("a1")) return null;
    try {
      let b64 = raw.slice(2).replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const decoded = new TextDecoder("utf-8").decode(bytes);
      return decoded.startsWith("http") ? decoded : null;
    } catch {
      return null;
    }
  }
  return h;
}
function collectJsonAnchors(node, add, depth = 0) {
  if (!node || depth > 8) return;
  if (Array.isArray(node)) {
    for (const item of node.slice(0, 60)) collectJsonAnchors(item, add, depth + 1);
    return;
  }
  if (typeof node === "object") {
    const pick = /* @__PURE__ */ __name((keys) => {
      for (const k of keys) if (typeof node[k] === "string" && node[k].trim()) return node[k].trim();
      return "";
    }, "pick");
    const link = pick(["url", "link", "href", "web_link", "uri"]);
    const title = pick(["title", "name", "heading"]);
    const desc = pick(["content", "description", "snippet", "summary", "text"]);
    if (link.startsWith("http")) add(link, `${title} ${desc}`);
    for (const v of Object.values(node)) if (v && typeof v === "object") collectJsonAnchors(v, add, depth + 1);
  }
}
function readSearchResults(body, providerId = "") {
  const raw = String(body || "").slice(0, 22e4);
  const out = [];
  const index = /* @__PURE__ */ new Map();
  function add(href, text) {
    const url = unwrapResultLink(href);
    if (!url) return;
    let host = "";
    try {
      host = new URL(url).hostname.toLowerCase();
    } catch {
      return;
    }
    if (!host || ENGINE_HOSTS.some((e) => host === e || host.endsWith(`.${e}`))) return;
    const clean = oneLine2(text, 280);
    const idx = index.get(url);
    if (idx == null) {
      index.set(url, out.length);
      out.push({ url, text: clean });
    } else if (clean.length > out[idx].text.length) {
      out[idx].text = clean;
    }
  }
  __name(add, "add");
  const trimmed = raw.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      collectJsonAnchors(JSON.parse(trimmed), add);
      if (out.length) return out;
    } catch {
    }
  }
  if (/class=["'][^"']*result/i.test(raw)) {
    const blocks = raw.split(/<article\b/i).slice(1, 40);
    for (const block of blocks) {
      const chunk = block.slice(0, 4e3);
      const a = chunk.match(/<a\b[^>]{0,300}href=["']([^"']{1,500})["'][^>]{0,200}>([\s\S]{0,400}?)<\/a>/i);
      if (!a) continue;
      const p = chunk.match(/<p[^>]{0,200}>([\s\S]{0,700}?)<\/p>/i);
      add(a[1], `${stripTags(a[2])} ${p ? stripTags(p[1]) : ""}`);
    }
    if (out.length) return out;
  }
  if (trimmed.startsWith("<?xml") || raw.includes("<rss") || raw.includes("<item>")) {
    const items = raw.match(/<item\b[^>]*>[\s\S]{0,3000}?<\/item>/gi) || [];
    for (const item of items.slice(0, 30)) {
      const link = item.match(/<link>([\s\S]{0,500}?)<\/link>/i);
      const title = item.match(/<title>([\s\S]{0,500}?)<\/title>/i);
      const desc = item.match(/<description>([\s\S]{0,1200}?)<\/description>/i);
      if (link) add(decodeEntities(link[1].trim()), `${title ? stripTags(title[1]) : ""} ${desc ? stripTags(desc[1]) : ""}`);
    }
    if (out.length) return out;
  }
  if (providerId === "bing-html" || providerId === "bing") {
    const blocks = raw.split(/class=["'][^"']*b_algo[^"']*["']/).slice(1, 25);
    for (const block of blocks) {
      const chunk = block.slice(0, 3500);
      const a = chunk.match(/<h2[^>]{0,200}>\s*<a[^>]{0,300}href=["']([^"']{1,500})["'][^>]{0,200}>([\s\S]{0,400}?)<\/a>/i);
      if (!a) continue;
      const snippet = chunk.match(/<p[^>]{0,200}>([\s\S]{0,600}?)<\/p>/i);
      add(a[1], `${stripTags(a[2])} ${snippet ? stripTags(snippet[1]) : ""}`);
    }
    if (out.length) return out;
  }
  const anchorRe = /<a\b[^>]{0,350}href=["']([^"']{1,500})["'][^>]{0,250}>([\s\S]{0,450}?)<\/a>/gi;
  let m;
  let count = 0;
  while ((m = anchorRe.exec(raw)) !== null && count < 120 && out.length < 30) {
    count++;
    const href = m[1];
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) continue;
    if (/search\.yahoo\.com\/search\/srpcache/i.test(href)) continue;
    const label = stripTags(m[2]);
    const tail = stripTags(raw.slice(m.index + m[0].length, m.index + m[0].length + 320));
    add(href, `${label} ${tail.slice(0, 140)}`);
  }
  return out;
}
function saysNoResults(body) {
  return NO_RESULTS_RE.test(String(body || "").slice(0, 8e4));
}
function answersQuestion(query, results) {
  if (!results || !results.length) return false;
  const tokens = queryTokens(query);
  if (!tokens.length) return true;
  let matches = 0;
  for (const r of results) {
    const norm = normalizeText(`${r.url} ${r.text}`);
    if (tokens.some((t) => norm.includes(t))) matches++;
  }
  return matches > 0;
}
function isChallengeOrBlocked(status, body) {
  if (status === 429 || status === 403 || status === 202 || status === 503) return true;
  const head = String(body || "").slice(0, 3e4);
  return /anomaly-modal|cc=captcha|captcha-delivery|cf-browser-verification|please verify you are a human|unusual traffic|bot detection|are you a robot|access denied/i.test(head);
}
function cooldownMsFor(provider, reason) {
  const tier = provider.tier || 1;
  const base = reason === "rate_limit_429" ? 30 : reason === "blocked" ? 25 : reason === "empty" ? 45 : 8;
  return (tier === 1 ? base : base * 1.6) * 6e4;
}
async function timedFetch(url, { timeoutMs = 9e3, headers = {}, method = "GET", body = null } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method,
      body,
      signal: ctrl.signal,
      redirect: "follow",
      cf: { cacheTtl: 0 },
      headers: {
        "User-Agent": SEARCH_UA,
        "Accept-Language": "fa-IR,fa;q=0.9,en;q=0.7",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7",
        ...headers
      }
    });
  } finally {
    clearTimeout(timer);
  }
}
async function querySearchProvider(provider, query, fetchFn = timedFetch) {
  if (provider.siteOperator === false && /\bsite:/i.test(query)) {
    return { status: "skipped", results: [], reason: "no_site_op" };
  }
  const target = provider.buildUrl(query);
  let res;
  try {
    res = await fetchFn(target, {
      timeoutMs: provider.timeoutMs,
      headers: provider.format === "json" ? { Accept: "application/json,text/html;q=0.8" } : {}
    });
  } catch (err) {
    return { status: "network", results: [], reason: err?.name === "AbortError" ? "timeout" : "network" };
  }
  let text = "";
  try {
    text = await res.text();
  } catch {
    return { status: "network", results: [], reason: "read_error" };
  }
  if (isChallengeOrBlocked(res.status, text)) {
    return {
      status: "blocked",
      httpStatus: res.status,
      results: [],
      reason: res.status === 429 ? "rate_limit_429" : "blocked"
    };
  }
  if (res.status >= 400) {
    if (provider.fallbackUrl) {
      const fb = await tryFetch(fetchFn, provider, provider.fallbackUrl(query));
      if (fb) return fb;
    }
    return { status: "http_error", httpStatus: res.status, results: [], reason: `http_${res.status}` };
  }
  let results = readSearchResults(text, provider.id);
  if (!results.length && provider.fallbackUrl) {
    const fb = await tryFetch(fetchFn, provider, provider.fallbackUrl(query));
    if (fb?.results?.length) return fb;
  }
  return { status: "ok", httpStatus: res.status, results, body: text };
}
async function tryFetch(fetchFn, provider, url) {
  try {
    const fb = await fetchFn(url, { timeoutMs: provider.timeoutMs });
    if (!fb.ok) return null;
    const text = await fb.text();
    if (isChallengeOrBlocked(fb.status, text)) return null;
    return { status: "ok", httpStatus: fb.status, results: readSearchResults(text, provider.id), body: text };
  } catch {
    return null;
  }
}
var SEARCH_UA, SEARCH_PROVIDERS, DIRECTORY_PROVIDERS, ALL_PROVIDERS, PROVIDER_HOSTS, ENGINE_HOSTS, YAHOO_RU_RE, NO_RESULTS_RE;
var init_engines = __esm({
  "src/engines.js"() {
    init_lex();
    SEARCH_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    SEARCH_PROVIDERS = [
      {
        id: "ddg-lite",
        title: "DuckDuckGo Lite",
        tier: 1,
        siteOperator: true,
        timeoutMs: 9e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(q)}&kl=fa-ir`, "buildUrl")
      },
      {
        id: "ddg",
        title: "DuckDuckGo HTML",
        tier: 1,
        siteOperator: true,
        timeoutMs: 9e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "bing",
        title: "Bing RSS",
        tier: 1,
        siteOperator: true,
        timeoutMs: 9e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}&format=rss`, "buildUrl")
      },
      {
        id: "bing-html",
        title: "Bing \u0648\u0628",
        tier: 1,
        siteOperator: true,
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}&setlang=fa&mkt=fa-IR&count=30`, "buildUrl")
      },
      {
        id: "yahoo",
        title: "Yahoo UK",
        tier: 1,
        siteOperator: true,
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://uk.search.yahoo.com/search?p=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "yahoo-ca",
        title: "Yahoo CA",
        tier: 1,
        siteOperator: true,
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://ca.search.yahoo.com/search?p=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "gerdoo",
        title: "\u06AF\u0631\u062F\u0648",
        tier: 1,
        siteOperator: false,
        timeoutMs: 12e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://gerdoo.me/search/?query=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "zarebin",
        title: "\u0630\u0631\u0647\u200C\u0628\u06CC\u0646",
        tier: 1,
        siteOperator: true,
        timeoutMs: 11e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://zarebin.ir/gse/api/search/?q=${encodeURIComponent(q)}&page=1&query_source=user`, "buildUrl"),
        fallbackUrl: /* @__PURE__ */ __name((q) => `https://zarebin.ir/search?q=${encodeURIComponent(q)}`, "fallbackUrl")
      },
      {
        id: "naver",
        title: "Naver",
        tier: 2,
        siteOperator: false,
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://search.naver.com/search.naver?where=web&query=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "mojeek",
        title: "Mojeek",
        tier: 2,
        siteOperator: true,
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://www.mojeek.com/search?q=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "ecosia",
        title: "Ecosia",
        tier: 2,
        siteOperator: true,
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://www.ecosia.org/search?q=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "marginalia",
        title: "Marginalia",
        tier: 2,
        siteOperator: false,
        timeoutMs: 12e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://search.marginalia.nu/search?query=${encodeURIComponent(q)}&profile=feeling-lucky`, "buildUrl")
      },
      {
        id: "searx-be",
        title: "SearX.be (JSON)",
        tier: 2,
        siteOperator: true,
        timeoutMs: 11e3,
        format: "json",
        buildUrl: /* @__PURE__ */ __name((q) => `https://searx.be/search?q=${encodeURIComponent(q)}&format=json`, "buildUrl"),
        fallbackUrl: /* @__PURE__ */ __name((q) => `https://searx.be/search?q=${encodeURIComponent(q)}`, "fallbackUrl")
      },
      {
        id: "privau",
        title: "Priv.au (SearX)",
        tier: 2,
        siteOperator: true,
        timeoutMs: 11e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://priv.au/search?q=${encodeURIComponent(q)}`, "buildUrl")
      },
      // tier 2 چون سنجیده شد: پاسخِ ۲۰۰، ۵ میزبانِ بیرونیِ واقعی در ۱٫۷ ثانیه (پرسشِ فارسیِ آهن،
      // با پارسرِ خودِ پروژه). قاعدهٔ مخزن: هر موتورِ tier 3 پیش‌فرض خاموش است تا اندازه‌گیری نشود.
      {
        id: "metager",
        title: "MetaGer",
        tier: 2,
        siteOperator: false,
        timeoutMs: 12e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://metager.org/meta/meta.ger3?fqr=1&eingabe=${encodeURIComponent(q)}`, "buildUrl")
      },
      // مثالِ نقض: startpage پاسخِ ۲۰۰ با ۲۲KB می‌دهد ولی **صفرِ نتیجه** (صفحهٔ رضایت/ضدبات)؛
      // همچین موتوری فقط کول‌داون و شمارشِ «خالی» می‌سازد، پس خاموش می‌ماند.
      {
        id: "startpage",
        title: "Startpage",
        tier: 3,
        siteOperator: true,
        timeoutMs: 12e3,
        enabled: false,
        buildUrl: /* @__PURE__ */ __name((q) => `https://www.startpage.com/sp/search?query=${encodeURIComponent(q)}`, "buildUrl")
      }
    ];
    DIRECTORY_PROVIDERS = [
      {
        id: "dir:mychannels.ir",
        title: "\u0645\u0627\u06CC\u200C\u0686\u0646\u0644\u0632",
        tier: 1,
        group: "directory",
        host: "mychannels.ir",
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://mychannels.ir/search?q=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "dir:canaljoo.ir",
        title: "\u06A9\u0627\u0646\u0627\u0644\u200C\u062C\u0648",
        tier: 1,
        group: "directory",
        host: "canaljoo.ir",
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://canaljoo.ir/search?q=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "dir:canalha.ir",
        title: "\u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627",
        tier: 1,
        group: "directory",
        host: "canalha.ir",
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://canalha.ir/search?q=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "dir:joinchannel.ir",
        title: "\u062C\u0648\u06CC\u0646\u200C\u0686\u0646\u0644",
        tier: 2,
        group: "directory",
        host: "joinchannel.ir",
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://joinchannel.ir/?s=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "dir:cafechannel.ir",
        title: "\u06A9\u0627\u0641\u0647\u200C\u0686\u0646\u0644",
        tier: 2,
        group: "directory",
        host: "cafechannel.ir",
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://cafechannel.ir/?s=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "dir:linkdoniwebsit.ir",
        title: "\u0644\u06CC\u0646\u06A9\u062F\u0648\u0646\u06CC",
        tier: 2,
        group: "directory",
        host: "linkdoniwebsit.ir",
        timeoutMs: 1e4,
        buildUrl: /* @__PURE__ */ __name((q) => `https://linkdoniwebsit.ir/?s=${encodeURIComponent(q)}`, "buildUrl")
      },
      {
        id: "dir:telegramchannels.me",
        title: "TelegramChannels",
        tier: 2,
        group: "directory",
        host: "telegramchannels.me",
        timeoutMs: 12e3,
        buildUrl: /* @__PURE__ */ __name((q) => `https://telegramchannels.me/search?query=${encodeURIComponent(q)}`, "buildUrl")
      }
    ];
    ALL_PROVIDERS = [...SEARCH_PROVIDERS, ...DIRECTORY_PROVIDERS.map((d) => ({ ...d, group: d.group || "directory" }))];
    for (const p of SEARCH_PROVIDERS) if (!p.group) p.group = "engine";
    for (const p of ALL_PROVIDERS) if (p.tier === 3 && p.enabled === void 0) p.enabled = false;
    __name(activeProviders, "activeProviders");
    PROVIDER_HOSTS = /* @__PURE__ */ new Set();
    __name(rememberHost, "rememberHost");
    for (const p of ALL_PROVIDERS) {
      if (p.host) rememberHost(`https://${p.host}`);
      const probe = `https://probe.example/q`;
      for (const fn of [p.buildUrl, p.fallbackUrl]) {
        if (typeof fn !== "function") continue;
        try {
          rememberHost(fn(probe));
          const enc = fn(encodeURIComponent("\u0642\u06CC\u0645\u062A \u0645\u06CC\u0644\u06AF\u0631\u062F"));
          rememberHost(enc);
        } catch {
        }
      }
    }
    ENGINE_HOSTS = [
      // میزبان‌هایِ کمکیِ همان موتورها (آینه‌ها، CDN، زیردامه‌هایِ «دربارهٔ ما») که در buildUrl نیستند:
      "duckduckgo.com",
      "duckduckgo.co",
      "microsoft.com",
      "msn.com",
      "live.com",
      "bing.com",
      "yahoo.com",
      "yimg.com",
      "yahooapis.com",
      "naver.com",
      "naver.net",
      "pstatic.net",
      "google.com",
      "gstatic.com",
      "ecosia.org",
      "searx.be",
      "api31.cc",
      "metager.de",
      "marginalia.nu",
      "marginalia-search.com",
      "brave.com",
      "qwant.com",
      "qwant-data.com",
      "startpage.com",
      "priv.au",
      "presearch.com",
      "yep.com",
      ...PROVIDER_HOSTS
    ].filter((h, i, a) => h && a.indexOf(h) === i);
    YAHOO_RU_RE = /\/RU=([\s\S]*?)\/R[KO]=/;
    __name(decodeEntities, "decodeEntities");
    __name(stripTags, "stripTags");
    __name(oneLine2, "oneLine");
    __name(unwrapResultLink, "unwrapResultLink");
    __name(collectJsonAnchors, "collectJsonAnchors");
    __name(readSearchResults, "readSearchResults");
    NO_RESULTS_RE = /no\s+results\s+found|did\s+not\s+match\s+any|there are no results|نتیجه‌ای\s+یافت\s+نشد|هیچ\s+نتیجه‌ای|یافت\s+نشد/i;
    __name(saysNoResults, "saysNoResults");
    __name(answersQuestion, "answersQuestion");
    __name(isChallengeOrBlocked, "isChallengeOrBlocked");
    __name(cooldownMsFor, "cooldownMsFor");
    __name(timedFetch, "timedFetch");
    __name(querySearchProvider, "querySearchProvider");
    __name(tryFetch, "tryFetch");
  }
});

// src/targets.js
function normalizeTarget(input) {
  const t = input || {};
  const asList = /* @__PURE__ */ __name((v) => Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, 40) : String(v || "").split(/[,،\n]+/).map((x) => x.trim()).filter(Boolean).slice(0, 40), "asList");
  const key = String(t.key || t.label || "").trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-\u0600-\u06ff]/g, "").slice(0, 40);
  return {
    key,
    label: String(t.label || key).trim().slice(0, 60),
    keywords: asList(t.keywords),
    synonyms: asList(t.synonyms),
    negatives: asList(t.negatives),
    category: String(t.category || "industrial").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 30) || "industrial",
    parts: Array.isArray(t.parts) && t.parts.length ? t.parts.filter((p) => [0, 1, 2].includes(Number(p))).map(Number) : [0, 1, 2],
    per_cycle: Math.min(4, Math.max(1, Number(t.per_cycle) || 2)),
    priority: Number.isFinite(Number(t.priority)) ? Number(t.priority) : 50,
    harvest_interval_hours: Math.min(24 * 30, Math.max(1, Number(t.harvest_interval_hours) || 24)),
    enabled: t.enabled === false ? 0 : Number(t.enabled ?? 1)
  };
}
function seedTargets(now = Date.now()) {
  return DEFAULT_TARGETS.map((t) => ({
    ...normalizeTarget(t),
    created_at: now,
    updated_at: now
  }));
}
function rotate(list, round, count) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(list[(round + i) % list.length]);
  return out;
}
function targetQueries(target, round = 0, part = PARTS.sites) {
  const kws = target.keywords?.length ? target.keywords : [target.label];
  const syn = target.synonyms?.length ? target.synonyms : [];
  const patterns = INTENT_PATTERNS[part] || INTENT_PATTERNS[0];
  const per = target.per_cycle || 2;
  const kw = rotate(kws, round * per, 1)[0];
  const out = [];
  const useSyn = Boolean(syn.length) && round % 3 === 2;
  const token = useSyn ? rotate(syn, round, 1)[0] : kw;
  for (const p of rotate(patterns, Math.floor(round / patterns.length), Math.min(2, patterns.length))) {
    out.push(p.replace("{k}", token).replace("{s}", token).replace(/\s+/g, " ").trim());
  }
  return out;
}
function directoryQueries(target, round = 0) {
  const kw = rotate(target.keywords?.length ? target.keywords : [target.label], round, 1)[0];
  return [kw, `${kw} \u0642\u06CC\u0645\u062A`];
}
function targetTerms(target) {
  return [...target.keywords || [], ...target.synonyms || []].map((w) => String(w).trim()).filter(Boolean);
}
function hitsNegative(text, target) {
  const norm = normalizeText(text);
  return (target.negatives || []).some((n) => normalizeText(n) && norm.includes(normalizeText(n)));
}
function matchTarget(text, targets) {
  const norm = normalizeText(text);
  let best = null;
  let bestScore = 0;
  for (const t of targets) {
    if (t.enabled === 0) continue;
    if (hitsNegative(text, t)) continue;
    let score = 0;
    for (const term of targetTerms(t)) {
      const nt = normalizeText(term);
      if (nt && norm.includes(nt)) score += t.keywords?.includes(term) ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = { key: t.key, label: t.label, category: t.category, score };
    }
  }
  return best;
}
function isIndustryRelevant(text) {
  const norm = normalizeText(text);
  if (NON_INDUSTRY_RE.test(norm)) return false;
  return TRADE_RE2.test(norm);
}
var PARTS, TRADE_RE2, NON_INDUSTRY_RE, DEFAULT_NEGATIVES, DEFAULT_TARGETS, INTENT_PATTERNS;
var init_targets = __esm({
  "src/targets.js"() {
    init_util();
    PARTS = {
      sites: 0,
      social: 1,
      domestic: 2,
      all: [0, 1, 2],
      titles: [
        "\u0648\u0628\u200C\u0633\u0627\u06CC\u062A\u200C\u0647\u0627 \u0648 \u067E\u0644\u062A\u0641\u0631\u0645\u200C\u0647\u0627\u06CC \u0641\u0631\u0648\u0634",
        "\u0634\u0628\u06A9\u0647\u200C\u0647\u0627\u06CC \u0627\u062C\u062A\u0645\u0627\u0639\u06CC (\u062A\u0644\u06AF\u0631\u0627\u0645/\u0627\u06CC\u0646\u0633\u062A\u0627/\u0648\u0627\u062A\u0633\u0627\u067E)",
        "\u067E\u06CC\u0627\u0645\u200C\u0631\u0633\u0627\u0646\u200C\u0647\u0627\u06CC \u062F\u0627\u062E\u0644\u06CC (\u0627\u06CC\u062A\u0627/\u0628\u0644\u0647/\u0631\u0648\u0628\u06CC\u06A9\u0627/\u2026)"
      ]
    };
    TRADE_RE2 = normRe(
      "\u0642\u06CC\u0645\u062A|\u0641\u0631\u0648\u0634|\u0641\u0631\u0648\u0634\u0646\u062F\u0647|\u062E\u0631\u06CC\u062F|\u062E\u0631\u06CC\u062F\u0627\u0631|\u0639\u0631\u0636\u0647|\u062A\u0648\u0644\u06CC\u062F|\u0648\u0627\u0631\u062F\u0627\u062A|\u0635\u0627\u062F\u0631\u0627\u062A|\u0628\u0647\u0627\u06CC|\u0646\u0631\u062E|\u0642\u06CC\u0645\u062A\u200C\u0646\u0627\u0645\u0647|\u0644\u06CC\u0633\u062A.?\u0642\u06CC\u0645\u062A|\u067E\u06CC\u0634.?\u0641\u0627\u06A9\u062A\u0648\u0631|\u0627\u06CC\u0646\u0648\u06CC\u0633|\u0645\u0646\u0627\u0642\u0635\u0647|\u0645\u0632\u0627\u06CC\u062F\u0647|\u0642\u06CC\u0645\u062A \u0631\u0648\u0632|\u0641\u0648\u0631\u06CC|\u062A\u0645\u0627\u0633 \u0628\u06AF\u06CC\u0631\u06CC\u062F|wholesale|price|for sale|supplier|manufacturer|export|quotation",
      "i"
    );
    NON_INDUSTRY_RE = normRe(
      "\u0642\u0631\u0635 \u0622\u0647\u0646|\u06A9\u067E\u0633\u0648\u0644|\u0634\u0631\u0628\u062A|\u0645\u06A9\u0645\u0644 \u063A\u0630\u0627\u06CC\u06CC|\u0622\u0647\u0646 \u062E\u0648\u0646|\u0641\u0631\u06CC\u062A\u06CC\u0646|\u0647\u0645\u0648\u06AF\u0644\u0648\u0628\u06CC\u0646|mdf|pvc|\u0627\u0645\u200C\u062F\u06CC\u200C\u0627\u0641|\u06A9\u0627\u0628\u06CC\u0646\u062A|\u06A9\u062A\u0627\u0646|\u0645\u0628\u0644|\u0645\u0648\u06A9\u062A|\u06A9\u0627\u0634\u06CC \u0648 \u0633\u0631\u0627\u0645\u06CC\u06A9|\u0645\u062F\u0644 \u0645\u062C\u0633\u0645\u0647|\u0628\u0627\u0632\u06CC \u0641\u06A9\u0631\u06CC",
      "i"
    );
    DEFAULT_NEGATIVES = [
      "\u0642\u0631\u0635 \u0622\u0647\u0646",
      "\u06A9\u067E\u0633\u0648\u0644",
      "\u0634\u0631\u0628\u062A",
      "\u0641\u0631\u06CC\u062A\u06CC\u0646",
      "\u0647\u0645\u0648\u06AF\u0644\u0648\u0628\u06CC\u0646",
      "MDF",
      "PVC",
      "\u06A9\u0627\u0628\u06CC\u0646\u062A",
      "\u0622\u0645\u0648\u0632\u0634 \u0632\u0628\u0627\u0646",
      "\u0633\u0626\u0648",
      "\u062A\u0641\u0631\u06CC\u062D\u06CC"
    ];
    DEFAULT_TARGETS = [
      {
        key: "rebar",
        label: "\u0645\u06CC\u0644\u06AF\u0631\u062F \u0648 \u0622\u0631\u0645\u0627\u062A\u0648\u0631",
        category: "steel_long",
        priority: 100,
        keywords: ["\u0645\u06CC\u0644\u06AF\u0631\u062F", "\u0645\u06CC\u0644\u06AF\u0631\u062F\u0647", "\u0622\u0631\u0645\u0627\u062A\u0648\u0631", "\u0645\u06CC\u0644\u06AF\u0631\u062F \u0622\u062C\u062F\u0627\u0631", "\u0645\u06CC\u0644\u06AF\u0631\u062F \u0633\u0627\u06CC\u0632"],
        synonyms: ["rebar", "deformed bar", "reinforcing bar", "A400", "A500"],
        negatives: DEFAULT_NEGATIVES,
        per_cycle: 3
      },
      {
        key: "sheet",
        label: "\u0648\u0631\u0642 \u0641\u0648\u0644\u0627\u062F\u06CC \u0648 \u06AF\u0627\u0644\u0648\u0627\u0646\u06CC\u0632\u0647",
        category: "steel_flat",
        priority: 95,
        keywords: ["\u0648\u0631\u0642", "\u0648\u0631\u0642 \u06AF\u0627\u0644\u0648\u0627\u0646\u06CC\u0632\u0647", "\u0648\u0631\u0642 \u0633\u06CC\u0627\u0647", "\u0648\u0631\u0642 \u0631\u0648\u063A\u0646\u06CC", "\u0648\u0631\u0642 \u0627\u0633\u062A\u06CC\u0644"],
        synonyms: ["sheet", "steel sheet", "galvanized sheet", "cold rolled", "hot rolled", "CRC", "HRC"],
        negatives: [...DEFAULT_NEGATIVES, "\u0648\u0631\u0642 \u062F\u06CC\u0648\u0627\u0631\u06A9\u0648\u0628", "\u06A9\u0627\u063A\u0630 \u062F\u06CC\u0648\u0627\u0631\u06CC"],
        per_cycle: 3
      },
      {
        key: "beam",
        label: "\u062A\u06CC\u0631\u0622\u0647\u0646 \u0648 \u067E\u0631\u0648\u0641\u06CC\u0644",
        category: "steel_structural",
        priority: 90,
        keywords: ["\u062A\u06CC\u0631\u0622\u0647\u0646", "\u0627\u0647\u0631\u0627\u0632", "\u0646\u0628\u0634\u06CC", "\u0628\u0627\u0644\u0627\u0646\u0633", "\u067E\u0631\u0648\u0641\u06CC\u0644", "\u0642\u0648\u0637\u06CC"],
        synonyms: ["beam", "IPE", "UNP", "INP", "angle", "square tube", "profile"],
        negatives: DEFAULT_NEGATIVES,
        per_cycle: 3
      },
      {
        key: "pipe",
        label: "\u0644\u0648\u0644\u0647 \u0648 \u0627\u062A\u0635\u0627\u0644\u0627\u062A",
        category: "steel_pipe",
        priority: 80,
        keywords: ["\u0644\u0648\u0644\u0647", "\u0644\u0648\u0644\u0647 \u0641\u0648\u0644\u0627\u062F\u06CC", "\u0627\u062A\u0635\u0627\u0644\u0627\u062A", "\u0644\u0648\u0644\u0647 \u0645\u0627\u0646\u06CC\u0633\u0645\u0627\u0646", "\u0644\u0648\u0644\u0647 \u06AF\u0627\u0644\u0648\u0627\u0646\u06CC\u0632\u0647"],
        synonyms: ["pipe", "tube", "seamless pipe", "ERW", "fitting", "flange"],
        negatives: [...DEFAULT_NEGATIVES, "\u0644\u0648\u0644\u0647 \u06AF\u0627\u0632 \u06A9\u0634\u0648\u0631\u06CC", "\u0644\u0648\u0644\u0647 \u0622\u0628 \u0648 \u0641\u0627\u0636\u0644\u0627\u0628 \u062E\u0628\u0631"],
        per_cycle: 3
      },
      {
        key: "scrap",
        label: "\u0636\u0627\u06CC\u0639\u0627\u062A \u0641\u0644\u0632\u0627\u062A",
        category: "scrap",
        priority: 75,
        keywords: ["\u0636\u0627\u06CC\u0639\u0627\u062A", "SCRAP", "\u0636\u0627\u06CC\u0639\u0627\u062A \u0622\u0647\u0646", "\u0642\u0631\u0627\u0636\u0647", "\u0628\u0627\u0632\u06CC\u0627\u0641\u062A \u0641\u0644\u0632"],
        synonyms: ["scrap", "metal scrap", "steel scrap", "recycling", "copper scrap"],
        negatives: [...DEFAULT_NEGATIVES, "\u0636\u0627\u06CC\u0639\u0627\u062A \u062F\u06CC\u062C\u06CC\u062A\u0627\u0644", "\u0628\u0627\u0632\u06CC\u0627\u0641\u062A \u06AF\u0648\u0634\u06CC"]
      },
      {
        key: "copper",
        label: "\u0645\u0633\u060C \u0628\u0631\u0646\u062C \u0648 \u0622\u0644\u0648\u0645\u06CC\u0646\u06CC\u0648\u0645",
        category: "nonferrous",
        priority: 70,
        keywords: ["\u0645\u0633", "\u0634\u0645\u0634 \u0645\u0633", "\u0628\u0631\u0646\u062C", "\u0627\u0644\u0648\u0645\u06CC\u0646\u06CC\u0648\u0645", "\u0634\u0645\u0634 \u0622\u0644\u0648\u0645\u06CC\u0646\u06CC\u0648\u0645", "\u0648\u0631\u0642 \u0645\u0633"],
        synonyms: ["copper", "brass", "aluminum", "aluminium", "ingot", "cathode", "LME"],
        negatives: [...DEFAULT_NEGATIVES, "\u0645\u0633\u06A9\u0646", "\u0645\u0633\u0626\u0648\u0644"]
      },
      {
        key: "stainless",
        label: "\u0641\u0648\u0644\u0627\u062F \u0636\u062F \u0632\u0646\u06AF (\u0627\u0633\u062A\u06CC\u0644)",
        category: "stainless",
        priority: 65,
        keywords: ["\u0627\u0633\u062A\u06CC\u0644", "\u0641\u0648\u0644\u0627\u062F \u0636\u062F \u0632\u0646\u06AF", "\u0644\u0648\u0644\u0647 \u0627\u0633\u062A\u06CC\u0644", "\u0648\u0631\u0642 \u0627\u0633\u062A\u06CC\u0644 304", "\u0627\u0633\u062A\u06CC\u0644 316"],
        synonyms: ["stainless", "stainless steel", "304", "316L", "duplex"],
        negatives: [...DEFAULT_NEGATIVES, "\u0627\u0633\u062A\u06CC\u0644 \u0627\u06CC\u0646\u0633\u062A\u0627\u06AF\u0631\u0627\u0645"]
      },
      {
        key: "machinery",
        label: "\u0645\u0627\u0634\u06CC\u0646\u200C\u0622\u0644\u0627\u062A \u0648 \u0627\u0628\u0632\u0627\u0631 \u0635\u0646\u0639\u062A\u06CC",
        category: "machinery",
        priority: 55,
        keywords: ["\u0645\u0627\u0634\u06CC\u0646\u200C\u0622\u0644\u0627\u062A", "\u062F\u0633\u062A\u06AF\u0627\u0647 \u0628\u0631\u0634", "\u062A\u0631\u0627\u0634", "\u0647\u06CC\u062F\u0631\u0648\u0644\u06CC\u06A9", "\u067E\u0631\u0633", "\u0627\u0628\u0632\u0627\u0631 \u0635\u0646\u0639\u062A\u06CC", "\u0628\u06CC\u0644 \u0645\u06A9\u0627\u0646\u06CC\u06A9\u06CC", "\u0644\u0648\u062F\u0631", "\u06A9\u0645\u067E\u0631\u0633\u0648\u0631"],
        synonyms: ["machine", "CNC", "lathe", "press brake", "hydraulic", "industrial equipment"],
        negatives: [...DEFAULT_NEGATIVES, "\u0645\u0627\u0634\u06CC\u0646 \u0644\u0628\u0627\u0633\u0634\u0648\u06CC\u06CC", "\u0645\u0627\u0634\u06CC\u0646 \u0638\u0631\u0641\u0634\u0648\u06CC\u06CC", "\u062E\u0648\u062F\u0631\u0648 \u0633\u0648\u0627\u0631\u06CC"]
      },
      {
        key: "wire_mesh",
        label: "\u0633\u06CC\u0645 \u0645\u0641\u062A\u0648\u0644\u060C \u062A\u0648\u0631\u06CC \u0648 \u0645\u0634",
        category: "steel_wire",
        priority: 85,
        keywords: ["\u0633\u06CC\u0645 \u0645\u0641\u062A\u0648\u0644", "\u0633\u06CC\u0645 \u0622\u0646\u06CC\u0644", "\u062A\u0648\u0631\u06CC \u0641\u0644\u0632\u06CC", "\u0645\u0634", "\u062A\u0648\u0631\u06CC \u067E\u0631\u0633\u06CC", "\u0633\u06CC\u0645 \u062E\u0627\u0631\u062F\u0627\u0631", "\u062A\u0627\u0631\u200C\u0628\u0646\u062F"],
        synonyms: ["wire", "wire mesh", "galvanized wire", "annealed wire", "chain link", "mesh"],
        negatives: [...DEFAULT_NEGATIVES, "\u0633\u06CC\u0645 \u0634\u0627\u0631\u0698\u0631", "\u0633\u06CC\u0645 \u0638\u0631\u0641\u0634\u0648\u06CC\u06CC", "\u062A\u0648\u0631\u06CC \u0641\u0648\u062A\u0628\u0627\u0644"],
        per_cycle: 3
      },
      {
        key: "tools_steel",
        label: "\u0641\u0648\u0644\u0627\u062F \u0627\u0628\u0632\u0627\u0631 \u0648 \u0645\u0642\u0627\u0637\u0639 \u0648\u06CC\u0698\u0647",
        category: "steel_tools",
        priority: 60,
        keywords: ["\u0641\u0648\u0644\u0627\u062F \u0627\u0628\u0632\u0627\u0631", "CK45", "DC53", "SPCC", "\u0648\u0631\u0642 SPHC", "\u0645\u06CC\u0644\u06AF\u0631\u062F \u0633\u0627\u062F\u0647", "\u0641\u0648\u0644\u0627\u062F \u0645\u0627\u0634\u06CC\u0646\u200C\u0627\u0628\u0632\u0627\u0631", "XA"],
        synonyms: ["tool steel", "die steel", "CK45", "C45", "DC53", "O1", "D2"],
        negatives: [...DEFAULT_NEGATIVES, "\u0627\u0628\u0632\u0627\u0631 \u0628\u0627\u063A\u0628\u0627\u0646\u06CC \u062F\u0633\u062A \u062F\u0648\u0645"]
      },
      {
        key: "cutting_services",
        label: "\u0628\u0631\u0634\u060C \u062E\u0645 \u0648 \u062E\u062F\u0645\u0627\u062A \u0641\u0648\u0644\u0627\u062F\u06CC",
        category: "services",
        priority: 50,
        keywords: ["\u0628\u0631\u0634 \u0644\u06CC\u0632\u0631 \u0648\u0631\u0642", "\u0628\u0631\u0634 \u06AF\u0627\u0632", "\u062E\u0645\u200C\u06A9\u0627\u0631\u06CC", "\u06AF\u0627\u0632\u0628\u0631\u06CC", "\u0633\u0648\u0631\u0627\u062E\u200C\u06A9\u0627\u0631\u06CC CNC", "\u0628\u0631\u0634 \u067E\u0644\u0627\u0633\u0645\u0627", "\u067E\u0631\u0633\u062E\u0645", "\u0627\u0628\u0631\u06CC\u0634\u06CC", "\u0633\u0646\u0628\u0647\u200C\u0632\u0646\u06CC"],
        synonyms: ["laser cutting", "plasma cutting", "bending", "CNC cutting", "shearing"],
        negatives: [...DEFAULT_NEGATIVES, "\u0628\u0631\u0634 \u0645\u0648", "\u0644\u06CC\u0632\u0631 \u067E\u0648\u0633\u062A"]
      },
      {
        key: "energy_metals_macro",
        label: "\u0628\u0627\u0632\u0627\u0631 \u062C\u0647\u0627\u0646\u06CC \u0641\u0644\u0632\u0627\u062A (LME/\u0634\u0627\u062E\u0635)",
        category: "market_macro",
        priority: 40,
        keywords: ["\u0634\u0627\u062E\u0635 \u0622\u0647\u0646", "\u0628\u0647\u0627\u06CC \u0641\u0648\u0644\u0627\u062F", "LME", "\u0628\u0627\u0632\u0627\u0631 \u062C\u0647\u0627\u0646\u06CC \u0641\u0648\u0644\u0627\u062F", "\u0642\u06CC\u0645\u062A \u0633\u0646\u06AF \u0622\u0647\u0646"],
        synonyms: ["LME", "iron ore", "HRC price", "scrap price", "steel index", "TRSRI", "CSCPI"],
        negatives: [...DEFAULT_NEGATIVES, "\u0628\u0627\u0632\u06CC \u0633\u0647\u0627\u0645", "\u067E\u06CC\u0634\u200C\u0628\u06CC\u0646\u06CC \u0627\u0631\u0632 \u062F\u06CC\u062C\u06CC\u062A\u0627\u0644"]
      }
    ];
    DEFAULT_TARGETS[5].negatives = [...DEFAULT_NEGATIVES, "\u0645\u0633\u06A9\u0646", "\u0645\u0633\u0626\u0648\u0644", "\u067E\u06CC\u0627\u0645\u06A9"];
    __name(normalizeTarget, "normalizeTarget");
    __name(seedTargets, "seedTargets");
    INTENT_PATTERNS = {
      0: [
        "{k} \u0642\u06CC\u0645\u062A \u0627\u0645\u0631\u0648\u0632",
        "\u0644\u06CC\u0633\u062A \u0642\u06CC\u0645\u062A {k}",
        "{k} \u06A9\u0627\u0631\u062E\u0627\u0646\u0647 \u0642\u06CC\u0645\u062A",
        "{k} \u0639\u0645\u062F\u0647 \u0641\u0631\u0648\u0634",
        "\u062E\u0631\u06CC\u062F {k} \u0628\u0627 \u0642\u06CC\u0645\u062A",
        "{k} \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC \u0641\u0631\u0648\u0634",
        "\u0642\u06CC\u0645\u062A {k} \u0647\u0631 \u06A9\u06CC\u0644\u0648",
        "{k} \u0628\u0647 \u0631\u0648\u0632 \u0642\u06CC\u0645\u062A \u0633\u0627\u06CC\u062A"
      ],
      1: [
        "t.me {k} \u0642\u06CC\u0645\u062A",
        "\u06A9\u0627\u0646\u0627\u0644 \u062A\u0644\u06AF\u0631\u0627\u0645 \u0642\u06CC\u0645\u062A {k}",
        "t.me {s} price",
        "{k} \u062A\u0644\u06AF\u0631\u0627\u0645 \u06A9\u0627\u0646\u0627\u0644 \u0641\u0631\u0648\u0634"
      ],
      2: [
        "eitaa {k} \u0642\u06CC\u0645\u062A",
        "ble.ir {k} \u0641\u0631\u0648\u0634",
        "rubika \u06A9\u0627\u0646\u0627\u0644 {k}",
        "{k} \u0627\u06CC\u062A\u0627 \u0628\u0644\u0647 \u06A9\u0627\u0646\u0627\u0644 \u0642\u06CC\u0645\u062A"
      ]
    };
    __name(rotate, "rotate");
    __name(targetQueries, "targetQueries");
    __name(directoryQueries, "directoryQueries");
    __name(targetTerms, "targetTerms");
    __name(hitsNegative, "hitsNegative");
    __name(matchTarget, "matchTarget");
    __name(isIndustryRelevant, "isIndustryRelevant");
  }
});

// src/verifier.js
function stripSilentBlocks(html2) {
  const tags = ["script", "style", "noscript", "svg", "template", "head", "iframe", "form", "button"];
  let cur = html2;
  for (const tag of tags) {
    const open = `<${tag}`;
    const close = `</${tag}>`;
    let curLow = cur.toLowerCase();
    if (!curLow.includes(open)) continue;
    let out = "";
    let pos = 0;
    while (pos < cur.length) {
      const start = curLow.indexOf(open, pos);
      if (start === -1) {
        out += cur.slice(pos);
        break;
      }
      const after = curLow[start + open.length];
      if (after && !/[\s>/]/.test(after)) {
        out += cur.slice(pos, start + open.length);
        pos = start + open.length;
        continue;
      }
      out += cur.slice(pos, start);
      const end = curLow.indexOf(close, start + open.length);
      if (end === -1) pos = cur.length;
      else pos = end + close.length;
    }
    cur = out;
  }
  return cur;
}
function oneLine3(s, max = 120) {
  const clean = String(s || "").replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max);
}
function stripAllTags(s) {
  return decodeEntities(String(s || "").replace(/<[^>]{0,400}>/g, " ")).replace(/\s+/g, " ").trim();
}
function extractMeta(headChunk, attrName, attrValue) {
  const re = new RegExp(
    `<meta\\b[^>]{0,250}${attrName}=["']${attrValue}["'][^>]{0,250}content=["']([^"']{1,400})["'][^>]{0,120}>|<meta\\b[^>]{0,250}content=["']([^"']{1,400})["'][^>]{0,250}${attrName}=["']${attrValue}["'][^>]{0,120}>`,
    "i"
  );
  const m = headChunk.match(re);
  return m ? decodeEntities((m[1] || m[2] || "").trim()) : "";
}
function detectDateHint(text) {
  const s = String(text || "");
  const iso = s.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return { type: "iso", value: `${iso[1]}-${iso[2]}-${iso[3]}`, raw: iso[0] };
  const fa2 = s.match(/\b(1[34]\d{2})[\/-](\d{1,2})[\/-](\d{1,2})\b/);
  if (fa2) return { type: "jalali", value: `${fa2[1]}/${fa2[2]}/${fa2[3]}`, raw: fa2[0] };
  const ym = s.match(/\b(1[34]\d{2}|20\d{2})\b/);
  if (ym) return { type: "year", value: ym[1], raw: ym[0] };
  return { type: "none", value: "", raw: "" };
}
function parsePage(pageUrl, rawHtml, { maxText = 4e4 } = {}) {
  const html2 = String(rawHtml || "").slice(0, 22e4);
  const headChunk = html2.slice(0, 35e3);
  const ogTitle = extractMeta(headChunk, "property", "og:title");
  const titleTag = headChunk.match(/<title\b[^>]{0,100}>([\s\S]{0,300}?)<\/title>/i);
  const title = oneLine3(ogTitle || (titleTag ? stripAllTags(titleTag[1]) : ""), 160);
  const site = oneLine3(extractMeta(headChunk, "property", "og:site_name"), 60);
  const desc = [
    extractMeta(headChunk, "property", "og:description"),
    extractMeta(headChunk, "name", "description"),
    extractMeta(headChunk, "name", "twitter:description")
  ].filter(Boolean).join("\n");
  let hasPriceTable = false;
  const tableRe = /<table\b[^>]{0,200}>([\s\S]{0,25000}?)<\/table>/gi;
  let tm;
  let checked = 0;
  while ((tm = tableRe.exec(html2)) !== null && checked < 25) {
    checked++;
    if (tm[1].includes("\u0642\u06CC\u0645\u062A") || /price|تومان|toman/i.test(tm[1])) {
      hasPriceTable = true;
      break;
    }
  }
  let base;
  try {
    base = new URL(pageUrl);
  } catch {
    base = null;
  }
  const links = [];
  const seen = /* @__PURE__ */ new Set();
  const anchorRe = /<a\b[^>]{0,300}href=["']([^"']{1,400})["'][^>]{0,200}>([\s\S]{0,400}?)<\/a>/gi;
  let am;
  while ((am = anchorRe.exec(html2)) !== null && links.length < 400) {
    const href = decodeEntities(am[1].trim());
    if (!href || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("data:"))
      continue;
    let resolved = webAddressOf(href);
    if (!resolved && base) {
      try {
        resolved = new URL(href, base).toString();
      } catch {
        continue;
      }
    }
    if (!resolved) continue;
    if (!seen.has(resolved)) {
      seen.add(resolved);
      links.push({ url: resolved, text: oneLine3(stripAllTags(am[2]), 120) });
    }
  }
  const visibleHtml = stripSilentBlocks(html2);
  const withBreaks = visibleHtml.replace(BLOCK_TAG_RE, "\n");
  const plain = decodeEntities(withBreaks.replace(/<[^>]{0,400}>/g, " ")).replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n[ \n]*/g, "\n").trim().slice(0, maxText);
  WRITTEN_CHANNELS_RE.lastIndex = 0;
  let wm;
  let written = 0;
  while ((wm = WRITTEN_CHANNELS_RE.exec(plain)) !== null && written < 60) {
    written++;
    const resolved = `https://${wm[1]}`;
    if (!seen.has(resolved)) {
      seen.add(resolved);
      links.push({ url: resolved, text: "" });
    }
  }
  return {
    title,
    site,
    desc,
    table: hasPriceTable,
    text: [desc, plain].filter(Boolean).join("\n"),
    plain,
    textLength: plain.length,
    links,
    dateHint: detectDateHint(`${title}
${plain.slice(0, 4e3)}`),
    navHeavy: NAV_HINT_RE.test(html2.slice(0, 2e4)) && plain.length < 900
  };
}
function judgePage(pageUrl, rawHtml, { targetKeywords = [] } = {}) {
  const page = parsePage(pageUrl, rawHtml);
  const haystack = `${page.title}
${page.text}`;
  const evidence = tradeEvidence(haystack);
  const targetHit = targetKeywords.length ? targetKeywords.some((k) => evidence.goods >= 0 && haystack.toLowerCase().includes(String(k).toLowerCase())) : true;
  const contact = contactLines(page.text);
  const city = knownCity(`${page.title}
${page.site}
${contact}`);
  const places = placeMentions(haystack);
  return {
    ...page,
    evidence,
    sells: evidence.goods >= 1 && evidence.score >= 0.3 || page.table && evidence.goods >= 1,
    targetHit,
    contact,
    city,
    places,
    links: page.links
  };
}
var BLOCK_TAG_RE, NAV_HINT_RE, WRITTEN_CHANNELS_RE;
var init_verifier = __esm({
  "src/verifier.js"() {
    init_engines();
    init_classify();
    init_lex();
    BLOCK_TAG_RE = /<\/?(?:p|div|br|li|tr|h[1-6]|section|article|footer|header|address|table|ul|ol|td|th|dd|dt)\b[^>]{0,200}>/gi;
    NAV_HINT_RE = /<(nav|menu|sidebar)\b|class=["'][^"']*(?:menu|nav|footer|breadcrumb|social|share|related|comment)[^"']*["']/i;
    __name(stripSilentBlocks, "stripSilentBlocks");
    __name(oneLine3, "oneLine");
    __name(stripAllTags, "stripAllTags");
    __name(extractMeta, "extractMeta");
    WRITTEN_CHANNELS_RE = /(?:https?:\/\/)?((?:t\.me|telegram\.me|eitaa\.com|ble\.ir|rubika\.ir|splus\.ir)\/[A-Za-z0-9_@/]{3,80})/g;
    __name(detectDateHint, "detectDateHint");
    __name(parsePage, "parsePage");
    __name(judgePage, "judgePage");
  }
});

// src/usage.js
function todayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}
async function gql(env, query) {
  const token = env.CF_API_TOKEN;
  const accountTag = env.CF_ACCOUNT_ID;
  if (!token || !accountTag) return null;
  try {
    const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    });
    return await res.json();
  } catch {
    return null;
  }
}
async function fetchD1Analytics(env, dateStr) {
  const data = await gql(env, `{
    viewer { accounts(filter: {accountTag: "${env.CF_ACCOUNT_ID}"}) {
      d1AnalyticsAdaptiveGroups(limit: 1, filter: {date_geq: "${dateStr}"}) { sum { rowsRead rowsWritten } }
    } } }`);
  const groups = data?.data?.viewer?.accounts?.[0]?.d1AnalyticsAdaptiveGroups || [];
  if (!groups.length) return null;
  return { rowsRead: groups[0]?.sum?.rowsRead || 0, rowsWritten: groups[0]?.sum?.rowsWritten || 0 };
}
async function fetchWorkerRequests(env, dateStr) {
  const data = await gql(env, `{
    viewer { accounts(filter: {accountTag: "${env.CF_ACCOUNT_ID}"}) {
      workersInvocationsAdaptive(limit: 1, filter: {date_geq: "${dateStr}", date_leq: "${dateStr}"}) { sum { requests } }
    } } }`);
  const groups = data?.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive || [];
  return groups.length ? groups[0]?.sum?.requests || 0 : null;
}
async function fetchD1FileSize(env) {
  if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID || !env.CF_D1_ID) return null;
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/d1/database/${env.CF_D1_ID}`,
      { headers: { Authorization: `Bearer ${env.CF_API_TOKEN}` } }
    );
    const data = await res.json();
    return data?.result?.file_size ?? null;
  } catch {
    return null;
  }
}
async function estimateBytes(env) {
  try {
    const pc = await env.DB.prepare("PRAGMA page_count").first();
    const ps = await env.DB.prepare("PRAGMA page_size").first();
    const pageCount = Number(pc?.page_count || 0);
    const pageSize = Number(ps?.page_size || 0);
    if (pageCount > 0 && pageSize > 0) return pageCount * pageSize;
  } catch {
  }
  try {
    const row = await env.DB.prepare(
      `SELECT COALESCE((SELECT SUM(LENGTH(text)) FROM docs), 0) +
              COALESCE((SELECT SUM(LENGTH(text)) FROM chunks), 0) AS bytes`
    ).first();
    return Number(row?.bytes || 0);
  } catch {
    return 0;
  }
}
function state(used, guardCap, hardCap) {
  if (used == null) return "unknown";
  if (used >= guardCap) return "blocked";
  if (used >= hardCap * 0.65) return "warning";
  return "ok";
}
function evaluateGuards(usage = {}, env = null) {
  const subCap = Math.min(40, Math.max(6, Number(env?.MAX_SUBREQUESTS_PER_TICK) || GUARD_THRESHOLDS.workers_subrequests_per_invocation));
  const d1Mb = Number(usage.d1_mb ?? 0);
  const rowsRead = typeof usage.rows_read === "number" ? usage.rows_read : null;
  const rowsWritten = typeof usage.rows_written === "number" ? usage.rows_written : null;
  const requests = typeof usage.requests === "number" ? usage.requests : null;
  const backlog = typeof usage.pending_docs === "number" ? usage.pending_docs : 0;
  const backlogCap = Math.max(200, Number(env?.MAX_PENDING_DOCS) || 4e3);
  const items = [
    {
      id: "d1_storage",
      title: "\u062D\u062C\u0645 \u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 D1",
      used: d1Mb,
      unit: "MB",
      guard: GUARD_THRESHOLDS.d1_storage_mb,
      limit: FREE_TIER_LIMITS.d1_storage_mb,
      pct: +Math.min(100, d1Mb / FREE_TIER_LIMITS.d1_storage_mb * 100).toFixed(2),
      status: state(d1Mb, GUARD_THRESHOLDS.d1_storage_mb, FREE_TIER_LIMITS.d1_storage_mb),
      note: "\u062A\u0648\u0642\u0641 \u0628\u0631\u062F\u0627\u0634\u062A \u062F\u0631 \u06F4\u06F2\u06F0MB\u061B \u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC payload \u0622\u067E\u0644\u0648\u062F\u0634\u062F\u0647 \u062E\u0648\u062F\u06A9\u0627\u0631"
    },
    {
      id: "d1_rows_read",
      title: "\u062E\u0648\u0627\u0646\u062F\u0646 \u0631\u0648\u0632\u0627\u0646\u0647 D1",
      used: rowsRead,
      unit: "\u0631\u062F\u06CC\u0641",
      guard: GUARD_THRESHOLDS.d1_rows_read_daily,
      limit: FREE_TIER_LIMITS.d1_rows_read_daily,
      pct: rowsRead == null ? null : +Math.min(100, rowsRead / FREE_TIER_LIMITS.d1_rows_read_daily * 100).toFixed(2),
      status: state(rowsRead, GUARD_THRESHOLDS.d1_rows_read_daily, FREE_TIER_LIMITS.d1_rows_read_daily),
      note: "\u0631\u06CC\u0633\u062A \u06F0\u06F0:\u06F0\u06F0 UTC \u2022 \u062A\u0648\u0642\u0641 \u062F\u0631 \u06F4\u066B\u06F2M"
    },
    {
      id: "d1_rows_written",
      title: "\u0646\u0648\u0634\u062A\u0646 \u0631\u0648\u0632\u0627\u0646\u0647 D1",
      used: rowsWritten,
      unit: "\u0631\u062F\u06CC\u0641",
      guard: GUARD_THRESHOLDS.d1_rows_written_daily,
      limit: FREE_TIER_LIMITS.d1_rows_written_daily,
      pct: rowsWritten == null ? null : +Math.min(100, rowsWritten / FREE_TIER_LIMITS.d1_rows_written_daily * 100).toFixed(2),
      status: state(rowsWritten, GUARD_THRESHOLDS.d1_rows_written_daily, FREE_TIER_LIMITS.d1_rows_written_daily),
      note: "\u0631\u06CC\u0633\u062A \u06F0\u06F0:\u06F0\u06F0 UTC \u2022 \u062A\u0648\u0642\u0641 \u062F\u0631 \u06F8\u06F2K"
    },
    {
      id: "workers_requests",
      title: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A\u200C\u0647\u0627\u06CC Worker \u0631\u0648\u0632\u0627\u0646\u0647",
      used: requests,
      unit: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A",
      guard: GUARD_THRESHOLDS.workers_requests_daily,
      limit: FREE_TIER_LIMITS.workers_requests_daily,
      pct: requests == null ? null : +Math.min(100, requests / FREE_TIER_LIMITS.workers_requests_daily * 100).toFixed(2),
      status: state(requests, GUARD_THRESHOLDS.workers_requests_daily, FREE_TIER_LIMITS.workers_requests_daily),
      note: "\u0631\u06CC\u0633\u062A \u06F0\u06F0:\u06F0\u06F0 UTC \u2022 \u062A\u0648\u0642\u0641 \u06A9\u0631\u0648\u0646 \u062F\u0631 \u06F8\u06F5K"
    },
    {
      id: "subrequests",
      title: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u062E\u0631\u0648\u062C\u06CC \u0647\u0631 \u062A\u06CC\u06A9",
      used: subCap,
      unit: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A/\u062A\u06CC\u06A9",
      guard: subCap,
      limit: FREE_TIER_LIMITS.workers_subrequests_per_invocation,
      pct: +Math.min(100, subCap / FREE_TIER_LIMITS.workers_subrequests_per_invocation * 100).toFixed(1),
      status: "ok",
      note: `\u0633\u0642\u0641 \u06A9\u062F\u0634\u062F\u0647 ${subCap} \u0627\u0632 \u06F5\u06F0`
    },
    {
      id: "dataset_backlog",
      title: "\u067E\u0634\u062A\u200C\u067E\u0627\u06CC \u0622\u0645\u0627\u062F\u0647\u0654 \u0622\u067E\u0644\u0648\u062F",
      used: backlog,
      unit: "\u0631\u062F\u06CC\u0641",
      guard: backlogCap,
      limit: backlogCap,
      pct: +Math.min(100, backlog / backlogCap * 100).toFixed(1),
      status: state(backlog, backlogCap, backlogCap * 1.5),
      note: "\u0628\u0627\u0644\u0627\u062A\u0631 \u0627\u0632 \u0633\u0642\u0641 \u2192 \u0628\u0631\u062F\u0627\u0634\u062A \u0635\u0641\u062D\u0647 \u0645\u062A\u0648\u0642\u0641 \u0645\u06CC\u200C\u0634\u0648\u062F \u062A\u0627 \u0622\u067E\u0644\u0648\u062F \u062C\u0644\u0648 \u0628\u06CC\u0641\u062A\u062F"
    },
    {
      id: "cpu_cron",
      title: "CPU \u0648 \u06A9\u0631\u0648\u0646",
      used: 1,
      unit: "Cron",
      guard: FREE_TIER_LIMITS.workers_cron_triggers,
      limit: FREE_TIER_LIMITS.workers_cron_triggers,
      pct: 20,
      status: "ok",
      note: "\u06A9\u0627\u0631 \u062E\u0631\u062F \u062F\u0631 \u0647\u0631 \u0645\u0631\u062D\u0644\u0647 (< \u06F1\u06F0ms) \u2022 \u06F1 \u0627\u0632 \u06F5 Cron"
    }
  ];
  const blockedItems = items.filter((i) => i.status === "blocked");
  const warningItems = items.filter((i) => i.status === "warning");
  const blocked = blockedItems.length > 0;
  let reason;
  if (blocked) {
    const f = blockedItems[0];
    reason = `\u062A\u0648\u0642\u0641 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0646\u06AF\u0647\u0628\u0627\u0646 \u06A9\u0644\u0627\u062F\u0641\u0644\u0631: \xAB${f.title}\xBB (${Number(f.used).toLocaleString("en-US")} \u0627\u0632 ${Number(f.limit).toLocaleString("en-US")} ${f.unit})`;
  } else if (warningItems.length) {
    reason = `\u0646\u0632\u062F\u06CC\u06A9 \u0628\u0647 \u0633\u0642\u0641: ${warningItems.map((w) => w.title).join("\u060C ")}`;
  } else {
    reason = "\u0647\u0645\u0647\u0654 \u0633\u0642\u0641\u200C\u0647\u0627\u06CC \u067E\u0644\u0646 \u0631\u0627\u06CC\u06AF\u0627\u0646 \u062F\u0631 \u0645\u062D\u062F\u0648\u062F\u0647\u0654 \u0627\u0645\u0646 \u0647\u0633\u062A\u0646\u062F.";
  }
  return {
    overall: blocked ? "blocked" : warningItems.length ? "warning" : "ok",
    blocked,
    blocked_by: blocked ? blockedItems[0].id : "",
    reason,
    thresholds: GUARD_THRESHOLDS,
    items
  };
}
async function refreshUsage(env, { now = Date.now(), force = false } = {}) {
  const date = todayKey(now);
  const cachedRow = await env.DB.prepare("SELECT value FROM meta WHERE key = ?1").bind("usage_daily").first().catch(() => null);
  if (!force && cachedRow?.value) {
    try {
      const v = JSON.parse(cachedRow.value);
      if (v.date === date && now - (v.updated_at || 0) < 10 * 6e4) {
        const out = { ...v, limits: FREE_TIER_LIMITS, guard_thresholds: GUARD_THRESHOLDS };
        out.guards = evaluateGuards(out, env);
        return out;
      }
    } catch {
    }
  }
  const [apiSize, d1Analytics, requests, backlogRow, payloadRow] = await Promise.all([
    fetchD1FileSize(env),
    fetchD1Analytics(env, date),
    fetchWorkerRequests(env, date),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM docs WHERE status = 'ready'`).first().catch(() => null),
    env.DB.prepare(`SELECT COALESCE(SUM(LENGTH(text)),0) AS b FROM docs`).first().catch(() => null)
  ]);
  const d1Bytes = apiSize ?? await estimateBytes(env);
  const snap = {
    date,
    updated_at: now,
    d1_bytes: d1Bytes,
    d1_mb: +(d1Bytes / (1024 * 1024)).toFixed(3),
    cap_mb: FREE_TIER_LIMITS.d1_storage_mb,
    cap_percent: +(d1Bytes / FREE_D1_CAP_BYTES * 100).toFixed(2),
    rows_read: d1Analytics?.rowsRead ?? null,
    rows_written: d1Analytics?.rowsWritten ?? null,
    requests,
    pending_docs: Number(backlogRow?.c || 0),
    payload_bytes: Number(payloadRow?.b || 0),
    estimated_only: apiSize == null,
    cf_api: Boolean(env.CF_API_TOKEN && env.CF_ACCOUNT_ID),
    limits: FREE_TIER_LIMITS,
    guard_thresholds: GUARD_THRESHOLDS
  };
  snap.guards = evaluateGuards(snap, env);
  await env.DB.prepare(
    `INSERT INTO meta (key, value, updated_at) VALUES ('usage_daily', ?1, ?2)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).bind(JSON.stringify(snap), now).run().catch(() => {
  });
  return snap;
}
async function getUsage(env, { now = Date.now() } = {}) {
  return refreshUsage(env, { now, force: false });
}
async function checkFreeTierGuards(env, { now = Date.now(), maxAgeMs = 15 * 6e4 } = {}) {
  const date = todayKey(now);
  let snap = null;
  try {
    const row = await env.DB.prepare("SELECT value FROM meta WHERE key = ?1").bind("usage_daily").first();
    if (row?.value) snap = JSON.parse(row.value);
  } catch {
  }
  const fresh = snap && snap.date === date && now - (snap.updated_at || 0) < maxAgeMs && typeof snap.d1_mb === "number";
  if (!fresh) snap = await refreshUsage(env, { now, force: true });
  else {
    snap.limits = FREE_TIER_LIMITS;
    snap.guard_thresholds = GUARD_THRESHOLDS;
    snap.guards = evaluateGuards(snap, env);
  }
  return {
    blocked: Boolean(snap.guards?.blocked),
    blocked_by: snap.guards?.blocked_by || "",
    overall: snap.guards?.overall || "ok",
    reason: snap.guards?.reason || "",
    guards: snap.guards,
    usage: snap
  };
}
var FREE_TIER_LIMITS, GUARD_THRESHOLDS, FREE_D1_CAP_BYTES;
var init_usage = __esm({
  "src/usage.js"() {
    FREE_TIER_LIMITS = {
      d1_storage_mb: 500,
      d1_rows_read_daily: 5e6,
      d1_rows_written_daily: 1e5,
      workers_requests_daily: 1e5,
      workers_subrequests_per_invocation: 50,
      workers_cpu_ms_per_invocation: 10,
      workers_cron_triggers: 5,
      workers_ai_neurons_daily: 1e4
    };
    GUARD_THRESHOLDS = {
      d1_storage_mb: 420,
      d1_rows_read_daily: 42e5,
      d1_rows_written_daily: 82e3,
      workers_requests_daily: 85e3,
      workers_subrequests_per_invocation: 26,
      workers_cpu_ms_per_invocation: 10
    };
    FREE_D1_CAP_BYTES = FREE_TIER_LIMITS.d1_storage_mb * 1024 * 1024;
    __name(todayKey, "todayKey");
    __name(gql, "gql");
    __name(fetchD1Analytics, "fetchD1Analytics");
    __name(fetchWorkerRequests, "fetchWorkerRequests");
    __name(fetchD1FileSize, "fetchD1FileSize");
    __name(estimateBytes, "estimateBytes");
    __name(state, "state");
    __name(evaluateGuards, "evaluateGuards");
    __name(refreshUsage, "refreshUsage");
    __name(getUsage, "getUsage");
    __name(checkFreeTierGuards, "checkFreeTierGuards");
  }
});

// src/db.js
async function getMeta(env, key) {
  try {
    const row = await env.DB.prepare("SELECT value FROM meta WHERE key = ?1").bind(key).first();
    return row?.value ?? null;
  } catch {
    return null;
  }
}
async function setMeta(env, key, value, now = Date.now()) {
  await env.DB.prepare(
    `INSERT INTO meta (key, value, updated_at) VALUES (?1, ?2, ?3)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).bind(key, typeof value === "string" ? value : JSON.stringify(value), now).run();
}
async function getMetaJson(env, key, fallback = {}) {
  const raw = await getMeta(env, key);
  if (raw == null) return { ...fallback };
  return { ...fallback, ...parseJsonSafe(raw, fallback) };
}
async function setMetaJson(env, key, obj, now = Date.now()) {
  await setMeta(env, key, JSON.stringify(obj), now);
}
function bumpStmt(env, name, delta, now = Date.now()) {
  return env.DB.prepare(
    `INSERT INTO counters (name, value, updated_at) VALUES (?1, ?2, ?3)
     ON CONFLICT(name) DO UPDATE SET value = counters.value + ?2, updated_at = ?3`
  ).bind(name, delta, now);
}
async function bumpMany(env, deltas = {}, now = Date.now()) {
  const stmts = Object.entries(deltas).filter(([, v]) => Number(v)).map(([k, v]) => bumpStmt(env, k, Number(v), now));
  for (let i = 0; i < stmts.length; i += 20) {
    await env.DB.batch(stmts.slice(i, i + 20));
  }
}
async function loadCounters(env) {
  const rows = (await env.DB.prepare("SELECT name, value FROM counters").all()).results || [];
  const out = {};
  for (const n of COUNTER_NAMES) out[n] = 0;
  for (const r of rows) out[r.name] = Number(r.value || 0);
  return out;
}
async function resetCounters(env, now = Date.now()) {
  await env.DB.prepare("DELETE FROM counters").run();
  await setMeta(env, "counters_reset_at", String(now), now);
}
async function loadCapacitySnapshot(env, caps = SOURCE_CAPS) {
  const perPart = [0, 0, 0];
  const perHost = /* @__PURE__ */ new Map();
  const known = /* @__PURE__ */ new Set();
  const [partRows, hostRows, keyRows] = await Promise.all([
    env.DB.prepare(`SELECT part, COUNT(*) AS c FROM sources WHERE state IN ('new', 'ok') GROUP BY part`).all(),
    env.DB.prepare(
      `SELECT host, COUNT(*) AS c FROM sources WHERE kind = 'site' AND state IN ('new', 'ok') GROUP BY host`
    ).all(),
    env.DB.prepare(`SELECT key FROM sources`).all()
  ]);
  for (const r of partRows.results || []) {
    if (r.part >= 0 && r.part < 3) perPart[r.part] = Number(r.c || 0);
  }
  for (const r of hostRows.results || []) {
    if (r.host) perHost.set(r.host, Number(r.c || 0));
  }
  for (const r of keyRows.results || []) known.add(r.key);
  return { perPart, perHost, known, caps };
}
async function insertSources(env, rows, { harvestIntervalMs = 864e5 } = {}) {
  if (!rows.length) return 0;
  const stmt = SOURCE_INSERT(env);
  let inserted = 0;
  for (let i = 0; i < rows.length; i += 30) {
    const slice = rows.slice(i, i + 30);
    const batch = slice.map((c) => {
      const readable = c.kind === "site" || ["telegram", "bale", "eitaa", "rubika"].includes(c.kind) ? 1 : 0;
      return stmt.bind(
        c.key,
        c.url,
        c.kind,
        c.part,
        c.host || "",
        c.handle || "",
        c.name || "",
        readable,
        c.depth || 0,
        c.is_inner ? 1 : 0,
        c.hinted ? 1 : 0,
        c.origin || "search",
        c.matched_target || "",
        c.discovered_from || "",
        c.provider || "",
        c.now,
        harvestIntervalMs
      );
    });
    const res = await env.DB.batch(batch);
    inserted += countInserted(res, slice.length);
  }
  return inserted;
}
function countInserted(batchRes, fallback) {
  if (!Array.isArray(batchRes)) return 0;
  let n = 0;
  let any = false;
  for (const r of batchRes) {
    const meta = r?.meta;
    if (meta && typeof meta.changes === "number") {
      any = true;
      n += meta.changes > 0 ? 1 : 0;
    }
  }
  return any ? n : fallback;
}
async function mergeSourceTarget(env, key, target, now = Date.now()) {
  await env.DB.prepare(
    `UPDATE sources SET
       matched_target = CASE
         WHEN matched_target = '' THEN ?2
         WHEN instr(matched_target, ?2) = 0 THEN matched_target || ',' || ?2
         ELSE matched_target
       END,
       updated_at = ?3
     WHERE key = ?1`
  ).bind(key, target, now).run();
}
async function listTargets(env, { enabledOnly = false } = {}) {
  const sql = enabledOnly ? `SELECT * FROM targets WHERE enabled = 1 ORDER BY priority DESC, key ASC` : `SELECT * FROM targets ORDER BY priority DESC, key ASC`;
  const rows = (await env.DB.prepare(sql).all()).results || [];
  return rows.map((r) => ({
    ...r,
    keywords: parseTargetList(r.keywords),
    synonyms: parseTargetList(r.synonyms),
    negatives: parseTargetList(r.negatives),
    parts: parseTargetParts(r.parts),
    enabled: Number(r.enabled || 0)
  }));
}
function serializeTargetList(value) {
  const one = /* @__PURE__ */ __name((x) => typeof x === "number" && Number.isFinite(x) ? x : String(x ?? "").trim(), "one");
  const arr = Array.isArray(value) ? value.map(one).filter((x) => x !== "" && x != null) : String(value ?? "").split(/[,،\n]+/).map((x) => x.trim()).filter(Boolean);
  return JSON.stringify(arr.slice(0, 40));
}
function parseTargetParts(value) {
  const list = parseTargetList(value, []).map((x) => Number(x)).filter((x) => [0, 1, 2].includes(x));
  return list.length ? [...new Set(list)] : [0, 1, 2];
}
function parseTargetList(value, fallback = []) {
  if (value == null || value === "") return [...fallback];
  if (Array.isArray(value)) return value;
  if (typeof value === "object") return [...fallback];
  const txt = String(value).trim();
  if (txt.startsWith("[")) {
    try {
      const parsed = JSON.parse(txt);
      if (Array.isArray(parsed)) return parsed;
    } catch {
    }
  }
  return txt.split(/[,،]+/).map((x) => x.trim()).filter(Boolean);
}
async function upsertTarget(env, t, now = Date.now()) {
  await env.DB.prepare(
    `INSERT INTO targets (
       key, label, keywords, synonyms, negatives, parts, category, per_cycle,
       priority, harvest_interval_hours, enabled, created_at, updated_at
     ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?12)
     ON CONFLICT(key) DO UPDATE SET
       label = excluded.label, keywords = excluded.keywords, synonyms = excluded.synonyms,
       negatives = excluded.negatives, parts = excluded.parts, category = excluded.category,
       per_cycle = excluded.per_cycle, priority = excluded.priority,
       harvest_interval_hours = excluded.harvest_interval_hours,
       enabled = excluded.enabled, updated_at = excluded.updated_at`
  ).bind(
    t.key,
    t.label,
    serializeTargetList(t.keywords),
    serializeTargetList(t.synonyms),
    serializeTargetList(t.negatives),
    serializeTargetList(t.parts.length ? t.parts : [0, 1, 2]),
    t.category || "industrial",
    t.per_cycle || 2,
    t.priority ?? 50,
    t.harvest_interval_hours || 24,
    Number(t.enabled ?? 1) ? 1 : 0,
    now
  ).run();
}
async function ensureSeedTargets(env, { now = Date.now(), force = false, seedTargets: seedTargets2, normalizeTarget: normalizeTarget2 } = {}) {
  const list = (seedTargets2 ? seedTargets2(now) : []).map((t) => normalizeTarget2 ? normalizeTarget2(t) : t);
  if (!list.length) return { seeded: 0, repaired: 0 };
  const rows = (await env.DB.prepare(`SELECT key, keywords FROM targets`).all().catch(() => null))?.results || [];
  if (!rows.length) {
    for (const t of list) await upsertTarget(env, { ...t, key: t.key }, now);
    return { seeded: list.length, repaired: 0 };
  }
  const crippled = new Set(rows.filter((r) => parseTargetList(r.keywords).length === 0).map((r) => String(r.key)));
  const present = new Set(rows.map((r) => String(r.key)));
  const missing = list.filter((t) => !present.has(String(t.key)));
  const wantedKeys = force ? null : /* @__PURE__ */ new Set([...missing.map((t) => String(t.key)), ...crippled]);
  if (!force && !crippled.size && !missing.length) return { seeded: 0, repaired: 0 };
  const wanted = list.filter((t) => force || wantedKeys.has(String(t.key)));
  let seeded = 0;
  for (const t of wanted) {
    if (!present.has(String(t.key))) seeded++;
    await upsertTarget(env, { ...t, key: t.key }, now);
  }
  return { seeded, repaired: wanted.length - seeded, repaired_keys: wanted.filter((t) => present.has(String(t.key))).map((t) => t.key), added_keys: wanted.filter((t) => !present.has(String(t.key))).map((t) => t.key) };
}
async function insertDoc(env, d) {
  const res = await env.DB.prepare(
    `INSERT INTO docs (
       doc_key, source_key, url, host, target, category, subcategory, title, lang,
       text, raw_head, raw_len, text_len, content_hash, sig, dup_of, quality, signals,
       published_hint, status, reject_reason, batch_id, fetched_at, first_seen_at, updated_at
     ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,0,?22,?22,?22)
     ON CONFLICT(doc_key) DO NOTHING`
  ).bind(
    d.doc_key,
    d.source_key,
    d.url,
    d.host,
    d.target,
    d.category,
    d.subcategory,
    d.title,
    d.lang,
    d.text,
    d.raw_head || "",
    d.raw_len,
    d.text_len,
    d.content_hash,
    d.sig,
    d.dup_of ?? null,
    d.quality,
    JSON.stringify(d.signals || {}),
    d.published_hint,
    d.status,
    d.reject_reason || "",
    d.fetched_at
  ).run();
  const changes = res?.meta?.changes;
  return changes === 0 ? null : { ...d };
}
async function insertChunks(env, rows) {
  if (!rows.length) return 0;
  const stmt = env.DB.prepare(
    `INSERT INTO chunks (
       chunk_key, doc_id, source_key, url, target, category, subcategory, title,
       idx, n_chunks, text, chars, est_tokens, overlap_chars, offset, lang,
       quality, meta, batch_id, created_at
     ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,0,?19)
     ON CONFLICT(chunk_key) DO NOTHING`
  );
  let written = 0;
  for (let i = 0; i < rows.length; i += 12) {
    const batch = rows.slice(i, i + 12).map(
      (c) => stmt.bind(
        c.chunk_key,
        c.doc_id,
        c.source_key,
        c.url,
        c.target,
        c.category,
        c.subcategory,
        c.title,
        c.idx,
        c.n_chunks,
        c.text,
        c.chars,
        c.est_tokens,
        c.overlap_chars,
        c.offset,
        c.lang,
        c.quality,
        JSON.stringify(c.meta || {}),
        c.created_at
      )
    );
    const res = await env.DB.batch(batch);
    written += countInserted(res, batch.length) || batch.length;
  }
  return written;
}
async function recentSignatures(env, { window = 600, target = "", before = Infinity } = {}) {
  const rows = (await env.DB.prepare(
    target ? `SELECT id, sig, content_hash, source_key, target FROM docs WHERE sig != '' AND target = ?2 AND id < ?1 ORDER BY id DESC LIMIT ?3` : `SELECT id, sig, content_hash, source_key, target FROM docs WHERE sig != '' AND id < ?1 ORDER BY id DESC LIMIT ?2`
  ).bind(...target ? [before, target, window] : [before, window]).all()).results || [];
  return rows;
}
var COUNTER_NAMES, SOURCE_CAPS, SOURCE_INSERT;
var init_db = __esm({
  "src/db.js"() {
    init_util();
    COUNTER_NAMES = [
      "sources_discovered",
      "sources_confirmed",
      "sources_rejected",
      "sources_unreachable",
      "searches_run",
      "pages_harvested",
      "harvest_failed",
      "docs_stored",
      "docs_duplicate",
      "docs_near_duplicate",
      "docs_rejected_low_quality",
      "docs_off_target",
      "docs_ready",
      "chunks_written",
      "export_batches_open",
      "export_batches_uploaded",
      "export_batches_failed",
      "records_uploaded",
      "rows_purged_after_upload",
      "uploads_bytes"
    ];
    __name(getMeta, "getMeta");
    __name(setMeta, "setMeta");
    __name(getMetaJson, "getMetaJson");
    __name(setMetaJson, "setMetaJson");
    __name(bumpStmt, "bumpStmt");
    __name(bumpMany, "bumpMany");
    __name(loadCounters, "loadCounters");
    __name(resetCounters, "resetCounters");
    SOURCE_CAPS = { MAX_PER_PART: 600, MAX_PER_HOST: 10, MAX_DEPTH: 2 };
    __name(loadCapacitySnapshot, "loadCapacitySnapshot");
    SOURCE_INSERT = /* @__PURE__ */ __name((env) => env.DB.prepare(
      `INSERT INTO sources (
       key, url, kind, part, host, handle, name, title, site_name, contact, city,
       has_table, readable, state, verify_tries, depth, is_inner, hinted,
       origin, matched_target, discovered_from, provider, note,
       next_retry_at, next_harvest_at, harvest_interval_ms,
       discovered_at, verified_at, updated_at
     ) VALUES (
       ?1, ?2, ?3, ?4, ?5, ?6, ?7, '', '', '', '\u0646\u0627\u0645\u0634\u062E\u0635',
       0, ?8, 'new', 0, ?9, ?10, ?11,
       ?12, ?13, ?14, ?15, '',
       0, 0, ?17, ?16, 0, ?16
     )
     ON CONFLICT(key) DO NOTHING`
    ), "SOURCE_INSERT");
    __name(insertSources, "insertSources");
    __name(countInserted, "countInserted");
    __name(mergeSourceTarget, "mergeSourceTarget");
    __name(listTargets, "listTargets");
    __name(serializeTargetList, "serializeTargetList");
    __name(parseTargetParts, "parseTargetParts");
    __name(parseTargetList, "parseTargetList");
    __name(upsertTarget, "upsertTarget");
    __name(ensureSeedTargets, "ensureSeedTargets");
    __name(insertDoc, "insertDoc");
    __name(insertChunks, "insertChunks");
    __name(recentSignatures, "recentSignatures");
  }
});

// src/finder.js
var finder_exports = {};
__export(finder_exports, {
  DAY_MS: () => DAY_MS,
  defaultConfig: () => defaultConfig,
  defaultState: () => defaultState,
  getConfig: () => getConfig,
  getEngineStats: () => getEngineStats,
  getState: () => getState,
  makeAcceptor: () => makeAcceptor,
  probeEngines: () => probeEngines,
  purgeSources: () => purgeSources,
  runDiscoverySlice: () => runDiscoverySlice,
  setConfig: () => setConfig,
  setState: () => setState,
  startCycle: () => startCycle
});
function defaultConfig(env) {
  return {
    refresh_hours: clampInt(env?.DEFAULT_REFRESH_HOURS, 1, 168, 24),
    upload_hours: clampInt(env?.DEFAULT_UPLOAD_HOURS, 1, 168, 24),
    harvest_hours: clampInt(env?.DEFAULT_HARVEST_HOURS, 1, 24 * 14, 24),
    auto_enabled: true,
    harvest_enabled: true,
    rag_enabled: true,
    export_enabled: true,
    retention_months: clampInt(env?.DEFAULT_RETENTION_MONTHS, 1, 36, 6),
    auto_prune_enabled: true
  };
}
async function getConfig(env) {
  return getMetaJson(env, "scanner_config", defaultConfig(env));
}
async function setConfig(env, patch = {}, now = Date.now()) {
  const cur = await getConfig(env);
  const next = { ...cur };
  for (const k of NUM_KEYS) {
    if (patch[k] != null) {
      const [lo, hi] = k === "retention_months" ? [1, 36] : [1, 168];
      next[k] = clampInt(patch[k], lo, hi, cur[k]);
    }
  }
  for (const k of BOOL_KEYS) if (patch[k] != null) next[k] = Boolean(patch[k]);
  await setMetaJson(env, "scanner_config", next, now);
  const state2 = await getState(env);
  const anchor = state2.last_cycle_started_at || now;
  state2.next_scan_at = anchor + next.refresh_hours * 36e5;
  state2.next_upload_at = (state2.last_upload_at || now) + next.upload_hours * 36e5;
  await setMetaJson(env, "scanner_state", state2, now);
  return next;
}
function defaultState(now = Date.now(), refreshHours = 24) {
  return {
    round: 0,
    cycle_id: 0,
    active: false,
    phase: "idle",
    last_cycle_started_at: 0,
    last_cycle_finished_at: 0,
    next_scan_at: now + refreshHours * 36e5,
    // صفر = «هنوز هیچ ریتمی شروع نشده»: به‌محضِ آماده‌شدنِ ردیف، اولین بسته چیده می‌شود.
    // (قبل‌تر `now` بود که یعنی «همین حالا» — ولی چون هر بار با ساعتِ واقعی ساخته می‌شد،
    // هر محاسبهٔ زمان‌بندی به Date.now()ِ پنهان وابسته می‌شد و تست‌ها ساعتی سبز/قرمز می‌شدند.)
    next_upload_at: 0,
    last_upload_at: 0,
    last_tick_at: 0,
    last_tick_summary: "\u0622\u0645\u0627\u062F\u0647\u0654 \u0634\u0631\u0648\u0639 \u0627\u0648\u0644\u06CC\u0646 \u0686\u0631\u062E\u0647",
    searches_total: 0,
    pages_verified_total: 0,
    cycle_searches: 0,
    cycle_verifications: 0,
    engine_cursor: 0,
    directory_cursor: 0,
    epoch: 1,
    last_error: ""
  };
}
async function getState(env) {
  const cfg = await getConfig(env);
  return getMetaJson(env, "scanner_state", defaultState(Date.now(), cfg.refresh_hours));
}
async function setState(env, state2, now = Date.now()) {
  await setMetaJson(env, "scanner_state", state2, now);
}
async function getEngineStats(env, providers = null) {
  const list = providers || activeProviders([...SEARCH_PROVIDERS, ...DIRECTORY_PROVIDERS]);
  const base = {};
  for (const p of list) {
    base[p.id] = {
      id: p.id,
      title: p.title,
      group: p.group || "engine",
      tier: p.tier || 1,
      status: "ready",
      note: "\u0622\u0645\u0627\u062F\u0647",
      cooldown_until: 0,
      empty_streak: 0,
      ok_count: 0,
      fail_count: 0,
      last_hits: 0,
      last_run_at: 0,
      sources_added: 0
    };
  }
  const saved = await getMetaJson(env, "engine_stats", {});
  for (const id of Object.keys(base)) if (saved[id]) base[id] = { ...base[id], ...saved[id] };
  return base;
}
async function saveEngineStats(env, stats, now) {
  await setMetaJson(env, "engine_stats", stats, now);
}
function pickProvider(providers, stats, cursor, now, query) {
  const needsSite = usesSiteOperator(query);
  for (let i = 0; i < providers.length; i++) {
    const idx = (cursor + i) % providers.length;
    const p = providers[idx];
    if (needsSite && p.siteOperator === false) continue;
    if ((stats[p.id]?.cooldown_until || 0) <= now) return { provider: p, nextCursor: (idx + 1) % providers.length };
  }
  return null;
}
async function startCycle(env, { now = Date.now(), force = false } = {}) {
  const cfg = await getConfig(env);
  const state2 = await getState(env);
  await ensureSeedTargets(env, { now, seedTargets, normalizeTarget });
  const targets = await listTargets(env, { enabledOnly: true });
  const cycleId = (state2.cycle_id || 0) + 1;
  const round = (state2.round || 0) + 1;
  const tasks = [];
  for (const t of targets) {
    const parts = t.parts?.length ? t.parts : PARTS.all;
    for (const part of parts) {
      for (const q of targetQueries(t, round, part)) {
        tasks.push({ kind: "search", part, target_key: t.key, query: q });
      }
    }
    for (const q of directoryQueries(t, round)) {
      tasks.push({ kind: "directory", part: PARTS.social, target_key: t.key, query: q });
    }
  }
  const insert = env.DB.prepare(
    `INSERT INTO search_tasks (kind, part, target_key, query, status, tries, cycle_id, created_at)
     VALUES (?1, ?2, ?3, ?4, 'pending', 0, ?5, ?6)
     ON CONFLICT(kind, query) DO UPDATE SET status = 'pending', tries = 0, cycle_id = excluded.cycle_id,
       target_key = CASE WHEN excluded.target_key != '' THEN excluded.target_key ELSE search_tasks.target_key END`
  );
  for (let i = 0; i < tasks.length; i += 40) {
    await env.DB.batch(tasks.slice(i, i + 40).map((t) => insert.bind(t.kind, t.part, t.target_key, t.query, cycleId, now)));
  }
  await env.DB.prepare(
    `UPDATE sources SET state = 'new', verify_tries = 0, next_retry_at = 0
     WHERE state = 'unreachable' AND next_retry_at <= ?1`
  ).bind(now).run();
  const nextState = {
    ...state2,
    round,
    cycle_id: cycleId,
    active: true,
    phase: "search",
    last_cycle_started_at: now,
    next_scan_at: now + cfg.refresh_hours * 36e5,
    cycle_searches: 0,
    cycle_verifications: 0,
    last_tick_summary: `\u0686\u0631\u062E\u0647 #${cycleId} \u0628\u0627 ${tasks.length} \u067E\u0631\u0633\u0634 \u0628\u0631\u0627\u06CC ${targets.length} \u0647\u062F\u0641`,
    last_error: ""
  };
  await setState(env, nextState, now);
  return { cycleId, round, queued: tasks.length, targets: targets.length, state: nextState };
}
function makeAcceptor(cap, { targetIndex, now, harvestIntervalMs }) {
  return /* @__PURE__ */ __name(function accept(link, extra = {}) {
    if (!link) return null;
    if (cap.known.has(link.key)) return { duplicate: true, key: link.key, target: extra.target || "" };
    if (cap.perPart[link.part] >= (cap.caps?.MAX_PER_PART ?? SOURCE_CAPS.MAX_PER_PART)) return null;
    if (link.kind === "site" && link.host) {
      const hostCap = cap.caps?.MAX_PER_HOST ?? SOURCE_CAPS.MAX_PER_HOST;
      if ((cap.perHost.get(link.host) || 0) >= hostCap) return null;
      cap.perHost.set(link.host, (cap.perHost.get(link.host) || 0) + 1);
    }
    cap.perPart[link.part]++;
    cap.known.add(link.key);
    return {
      key: link.key,
      url: link.url,
      kind: link.kind,
      part: link.part,
      host: link.host || "",
      handle: link.handle || "",
      name: extra.name || "",
      depth: extra.depth || 0,
      is_inner: extra.isInner ? 1 : 0,
      hinted: extra.hinted === false ? 0 : 1,
      origin: extra.origin || "search",
      matched_target: extra.target || "",
      discovered_from: extra.from || "",
      provider: extra.provider || "",
      now,
      harvestIntervalMs
    };
  }, "accept");
}
async function runDiscoverySlice(env, { now = Date.now(), fetchFn = timedFetch, maxSearches = 3, maxVerifies = 5, subrequests = { used: 0, cap: 26 }, targetRows = [] } = {}) {
  const cfg = await getConfig(env);
  const harvestIntervalMs = (cfg.harvest_hours || 24) * 36e5;
  let state2 = await getState(env);
  const engineStats = await getEngineStats(env);
  const cap = await loadCapacitySnapshot(env);
  const targets = targetRows.length ? targetRows : await listTargets(env, { enabledOnly: true });
  const targetIndex = new Map(targets.map((t) => [t.key, t]));
  const accept = makeAcceptor(cap, { targetIndex, now, harvestIntervalMs });
  const out = { searches: 0, verified: 0, confirmed: 0, rejected: 0, added: 0, subrequestsUsed: 0, notes: [] };
  const consume = /* @__PURE__ */ __name((n = 1) => {
    out.subrequestsUsed += n;
    subrequests.used += n;
    return subrequests.used < subrequests.cap;
  }, "consume");
  const tasks = (await env.DB.prepare(`SELECT * FROM search_tasks WHERE status = 'pending' ORDER BY id ASC LIMIT ?1`).bind(maxSearches).all()).results || [];
  for (const task of tasks) {
    if (subrequests.used >= subrequests.cap - 3) break;
    const isDir = task.kind === "directory";
    const providers = activeProviders(isDir ? DIRECTORY_PROVIDERS : SEARCH_PROVIDERS);
    const picked = pickProvider(providers, engineStats, isDir ? state2.directory_cursor || 0 : state2.engine_cursor || 0, now, task.query);
    if (!picked) {
      await env.DB.prepare(
        `UPDATE search_tasks SET tries = tries + 1, status = CASE WHEN tries + 1 >= 3 THEN 'done' ELSE 'pending' END WHERE id = ?1`
      ).bind(task.id).run();
      continue;
    }
    const { provider, nextCursor } = picked;
    if (isDir) state2.directory_cursor = nextCursor;
    else state2.engine_cursor = nextCursor;
    const st = engineStats[provider.id];
    st.last_run_at = now;
    const target = targetIndex.get(task.target_key);
    out.searches++;
    out.subrequestsUsed++;
    subrequests.used++;
    if (isDir) {
      let res;
      try {
        res = await fetchFn(provider.buildUrl(task.query), { timeoutMs: provider.timeoutMs });
      } catch {
        res = null;
      }
      const body = res && res.ok ? await res.text().catch(() => "") : "";
      if (!res || !res.ok || isChallengeOrBlocked(res.status, body)) {
        st.fail_count++;
        st.status = "cooldown";
        st.cooldown_until = now + cooldownMsFor(provider, "blocked");
        st.note = `\u067E\u0627\u0633\u062E \u0646\u0627\u0645 (${res?.status || "net"}) \u2014 \u0627\u0633\u062A\u0631\u0627\u062D\u062A`;
        await touchTask(env, task, true);
      } else {
        const page = judgePage(provider.buildUrl(task.query), body, { targetKeywords: target ? [...target.keywords || [], ...target.synonyms || []] : [] });
        const batch = [];
        for (const a of page.links) {
          const link = classifyLink(a.url);
          if (!link || link.kind === "site") continue;
          const relevant = isIndustryRelevant(a.text) || isIndustryRelevant(page.text);
          if (!relevant) continue;
          const c = accept(link, { depth: 1, origin: "directory", target: target?.key || "", from: `${provider.title}: ${task.query}`, provider: provider.id, name: a.text });
          if (c) batch.push(c);
        }
        const inserted = await insertSources(env, batch.filter((b) => !b.duplicate), { harvestIntervalMs });
        await mergeDuplicates(env, batch);
        out.added += inserted;
        st.ok_count++;
        st.status = "ready";
        st.last_hits = batch.length;
        st.sources_added = (st.sources_added || 0) + inserted;
        st.note = `${batch.length} \u06A9\u0627\u0646\u0627\u0644 \u062F\u06CC\u062F\u0647\u200C\u0634\u062F \u2022 ${inserted} \u062A\u0627\u0632\u0647`;
        await touchTask(env, task, false);
      }
      continue;
    }
    const outcome = await querySearchProvider(provider, task.query, fetchFn);
    if (outcome.status === "blocked") {
      st.fail_count++;
      st.status = "cooldown";
      st.cooldown_until = now + cooldownMsFor(provider, outcome.reason);
      st.note = `\u0645\u062D\u062F\u0648\u062F\u06CC\u062A ${outcome.httpStatus || ""} \u2014 \u0627\u0633\u062A\u0631\u0627\u062D\u062A \u062E\u0648\u062F\u06A9\u0627\u0631`;
      await touchTask(env, task, true);
    } else if (outcome.status === "network" || outcome.status === "http_error") {
      st.fail_count++;
      st.status = "cooldown";
      st.cooldown_until = now + cooldownMsFor(provider, "network");
      st.note = `${outcome.reason} \u2014 \u0627\u0633\u062A\u0631\u0627\u062D\u062A \u06A9\u0648\u062A\u0627\u0647`;
      await touchTask(env, task, true);
    } else if (!outcome.results.length) {
      if (saysNoResults(outcome.body)) {
        st.empty_streak = 0;
        st.status = "ready";
        st.last_hits = 0;
        st.note = "\u067E\u0627\u0633\u062E \u0645\u0639\u062A\u0628\u0631 \u0628\u062F\u0648\u0646 \u0646\u062A\u06CC\u062C\u0647";
        await touchTask(env, task, false);
      } else {
        st.empty_streak = (st.empty_streak || 0) + 1;
        if (st.empty_streak >= 3) {
          st.empty_streak = 0;
          st.status = "cooldown";
          st.cooldown_until = now + cooldownMsFor(provider, "empty");
          st.note = "\u06F3 \u067E\u0627\u0633\u062E \u062E\u0627\u0644\u06CC \u067E\u06CC\u0627\u067E\u06CC \u2014 \u0627\u0633\u062A\u0631\u0627\u062D\u062A \u06F4\u06F5 \u062F\u0642\u06CC\u0642\u0647";
        }
        await touchTask(env, task, true);
      }
    } else if (!answersQuestion(task.query, outcome.results)) {
      st.fail_count++;
      st.status = "cooldown";
      st.cooldown_until = now + cooldownMsFor(provider, "blocked");
      st.note = "\u0646\u062A\u06CC\u062C\u0647 \u0628\u06CC\u200C\u0631\u0628\u0637 (\u0627\u062D\u062A\u0645\u0627\u0644 \u0635\u0641\u062D\u0647\u0654 \u0686\u0627\u0644\u0634) \u2014 \u0627\u0633\u062A\u0631\u0627\u062D\u062A";
      await touchTask(env, task, true);
    } else {
      st.empty_streak = 0;
      st.ok_count++;
      st.status = "ready";
      st.last_hits = outcome.results.length;
      const batch = [];
      for (const r of outcome.results) {
        const link = classifyLink(r.url);
        if (!link) continue;
        const haystack = `${r.text} ${link.handle || link.host}`;
        if (!isIndustryRelevant(haystack) && link.kind === "site") continue;
        const m = matchTarget(haystack, targets);
        const targetKey = task.target_key || m?.key || "";
        const c = accept(link, {
          depth: 0,
          hinted: m || isIndustryRelevant(haystack),
          origin: "search",
          target: targetKey,
          from: `${provider.title}: ${task.query}`,
          provider: provider.id
        });
        if (c) batch.push(c);
      }
      const inserted = await insertSources(env, batch.filter((b) => !b.duplicate), { harvestIntervalMs });
      await mergeDuplicates(env, batch);
      out.added += inserted;
      st.sources_added = (st.sources_added || 0) + inserted;
      st.note = `${outcome.results.length} \u0646\u062A\u06CC\u062C\u0647 \u2022 ${inserted} \u0645\u0646\u0628\u0639 \u062A\u0627\u0632\u0647`;
      await touchTask(env, task, false);
    }
  }
  const pending = (await env.DB.prepare(
    `SELECT * FROM sources WHERE state = 'new' AND next_retry_at <= ?1
         ORDER BY depth ASC, discovered_at ASC LIMIT ?2`
  ).bind(now, maxVerifies * 2).all()).results || [];
  const hostCooldowns = await getMetaJson(env, "host_cooldowns", {});
  let verified = 0;
  for (const entry of pending) {
    if (verified >= maxVerifies || subrequests.used >= subrequests.cap) break;
    const hostKey = entry.kind === "site" ? entry.host : entry.kind;
    if ((hostCooldowns[`c:${hostKey}`] || 0) > now) continue;
    if (!entry.readable) {
      await env.DB.prepare(
        `UPDATE sources SET state = 'ok', verified_at = ?2, updated_at = ?2, next_harvest_at = 0,
         note = '\u0634\u0628\u06A9\u0647 \u0628\u062F\u0648\u0646 \u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 \u0639\u0645\u0648\u0645\u06CC \u2014 \u062B\u0628\u062A\u200C\u0634\u062F\u0647 \u0627\u0632 \u0633\u0631\u0646\u062E' WHERE key = ?1`
      ).bind(entry.key, now).run();
      out.confirmed++;
      verified++;
      continue;
    }
    const targetUrl = previewUrlOf(entry);
    subrequests.used++;
    out.subrequestsUsed++;
    let res = null;
    let body = "";
    try {
      res = await fetchFn(targetUrl, { timeoutMs: Number(env?.FETCH_TIMEOUT_MS) || 9e3 });
      if (res.status === 200) body = await res.text();
    } catch {
    }
    const target = targetIndex.get(entry.matched_target);
    const keywords = target ? [...target.keywords || [], ...target.synonyms || []] : [];
    if (!res || res.status === 404 || res.status === 410) {
      if (res && (res.status === 404 || res.status === 410)) {
        await env.DB.prepare(`UPDATE sources SET state = 'rejected', note = ?2, updated_at = ?3 WHERE key = ?1`).bind(entry.key, `\u0639\u062F\u0645 \u0648\u062C\u0648\u062F \u0635\u0641\u062D\u0647 (${res.status})`, now).run();
        out.rejected++;
        verified++;
        continue;
      }
      const tries = (entry.verify_tries || 0) + 1;
      const failKey = `f:${hostKey}`;
      const fails = (hostCooldowns[failKey] || 0) + 1;
      hostCooldowns[failKey] = fails;
      if (fails >= 2) {
        hostCooldowns[`c:${hostKey}`] = now + 10 * 6e4;
        hostCooldowns[failKey] = 0;
      } else {
        hostCooldowns[`c:${hostKey}`] = now + 3 * 6e4;
      }
      await env.DB.prepare(
        `UPDATE sources SET state = CASE WHEN ?2 >= 3 THEN 'unreachable' ELSE 'new' END,
         verify_tries = ?2, next_retry_at = ?3, note = '\u062E\u0637\u0627\u06CC \u0627\u062A\u0635\u0627\u0644\u061B \u062A\u0644\u0627\u0634 \u0645\u062C\u062F\u062F', updated_at = ?4 WHERE key = ?1`
      ).bind(entry.key, tries, tries >= 3 ? now + DAY_MS : now + 5 * 6e4, now).run();
      verified++;
      continue;
    }
    if (res.status !== 200 || isChallengeOrBlocked(res.status, body)) {
      const tries = (entry.verify_tries || 0) + 1;
      await env.DB.prepare(
        `UPDATE sources SET verify_tries = ?2, state = CASE WHEN ?2 >= 3 THEN 'unreachable' ELSE 'new' END,
         next_retry_at = ?3, note = ?4, updated_at = ?5 WHERE key = ?1`
      ).bind(entry.key, tries, tries >= 3 ? now + DAY_MS : now + 10 * 6e4, `\u067E\u0627\u0633\u062E ${res.status}`, now).run();
      verified++;
      continue;
    }
    delete hostCooldowns[`c:${hostKey}`];
    delete hostCooldowns[`f:${hostKey}`];
    const finalUrl = res.url || targetUrl;
    if (entry.kind === "site" && finalUrl !== targetUrl) {
      const re = classifyLink(finalUrl);
      if (!re || isDirectoryHost(re.host)) {
        await env.DB.prepare(`UPDATE sources SET state = 'rejected', note = '\u0631\u06CC\u062F\u0627\u06CC\u0631\u06A9\u062A \u0628\u0647 \u062F\u0627\u0645\u0646\u0647\u0654 \u0646\u0627\u0645\u0631\u062A\u0628\u0637', updated_at = ?2 WHERE key = ?1`).bind(entry.key, now).run();
        out.rejected++;
        verified++;
        continue;
      }
    }
    const judged = judgePage(finalUrl, body, { targetKeywords: keywords });
    const targetOk = !keywords.length || judged.targetHit;
    if (!judged.sells || !targetOk) {
      if (entry.kind !== "site" && entry.hinted && judged.textLength < 200) {
        await env.DB.prepare(
          `UPDATE sources SET state = 'ok', title = ?2, site_name = ?3, note = '\u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 \u062E\u0627\u0644\u06CC\u061B \u062B\u0628\u062A \u0628\u0627 \u0633\u0631\u0646\u062E',
           verified_at = ?4, next_harvest_at = ?5, updated_at = ?4 WHERE key = ?1`
        ).bind(entry.key, judged.title || entry.name, judged.site || "", now, now + harvestIntervalMs).run();
        out.confirmed++;
      } else {
        await env.DB.prepare(
          `UPDATE sources SET state = 'rejected', note = ?2, updated_at = ?3 WHERE key = ?1`
        ).bind(entry.key, judged.sells ? "\u0645\u0631\u062A\u0628\u0637 \u0628\u0627 \u0647\u062F\u0641 \u0646\u0628\u0648\u062F" : "\u0634\u0648\u0627\u0647\u062F \u0639\u0631\u0636\u0647/\u062A\u0642\u0627\u0636\u0627\u06CC \u0635\u0646\u0639\u062A\u06CC \u0646\u0628\u0648\u062F", now).run();
        out.rejected++;
      }
      verified++;
      continue;
    }
    await env.DB.prepare(
      `UPDATE sources SET state = 'ok', name = ?2, title = ?3, site_name = ?4, contact = ?5,
       city = ?6, has_table = ?7, note = ?8, verified_at = ?9, next_harvest_at = ?10,
       harvest_interval_ms = ?11, updated_at = ?9 WHERE key = ?1`
    ).bind(
      entry.key,
      judged.site || judged.title || entry.name || entry.host || entry.handle,
      (judged.title || "").slice(0, 160),
      judged.site || "",
      "",
      // شماره تماس در فهرست منبع نمی‌ماند؛ فقط «دارد/ندارد» در note
      judged.city || "\u0646\u0627\u0645\u0634\u062E\u0635",
      judged.table ? 1 : 0,
      `\u062A\u0623\u06CC\u06CC\u062F\u0634\u062F\u0647 \u2022 \u0634\u0648\u0627\u0647\u062F ${judged.evidence.goods} \u06A9\u0627\u0644\u0627${judged.table ? " \u2022 \u062C\u062F\u0648\u0644 \u0642\u06CC\u0645\u062A" : ""}${judged.city ? ` \u2022 ${judged.city}` : ""}`,
      now,
      now,
      // همین حالا آمادهٔ برداشت
      harvestIntervalMs
    ).run();
    out.confirmed++;
    verified++;
    if ((entry.depth ?? 0) < (cap.caps?.MAX_DEPTH ?? SOURCE_CAPS.MAX_DEPTH)) {
      const batch = [];
      const sameHost = entry.kind === "site" ? entry.host : "";
      let inner = 0;
      for (const a of judged.links) {
        const link = classifyLink(a.url);
        if (!link) continue;
        if (link.kind !== "site") {
          const c = accept(link, { depth: (entry.depth ?? 0) + 1, origin: "referral", target: entry.matched_target || "", from: entry.url, provider: "crawl", name: a.text });
          if (c) batch.push(c);
        } else if (sameHost && link.host === sameHost && inner < 8 && /قیمت|price|list|محصول|product/i.test(a.text)) {
          const c = accept(link, { depth: (entry.depth ?? 0) + 1, isInner: true, origin: "inner", target: entry.matched_target || "", from: entry.url, provider: "crawl", name: a.text });
          if (c) {
            batch.push(c);
            inner++;
          }
        }
        if (batch.length >= 12) break;
      }
      const inserted = await insertSources(env, batch.filter((b) => !b.duplicate), { harvestIntervalMs });
      await mergeDuplicates(env, batch);
      out.added += inserted;
    }
  }
  await saveEngineStats(env, engineStats, now);
  await setMetaJson(env, "host_cooldowns", hostCooldowns, now);
  state2 = await getState(env);
  state2.searches_total = (state2.searches_total || 0) + out.searches;
  state2.cycle_searches = (state2.cycle_searches || 0) + out.searches;
  state2.pages_verified_total = (state2.pages_verified_total || 0) + verified;
  state2.cycle_verifications = (state2.cycle_verifications || 0) + verified;
  state2.last_tick_at = now;
  const stillPending = await env.DB.prepare(`SELECT 1 AS ok FROM search_tasks WHERE status = 'pending' LIMIT 1`).first();
  const stillNew = await env.DB.prepare(`SELECT 1 AS ok FROM sources WHERE state = 'new' LIMIT 1`).first();
  if (!stillPending && !stillNew) {
    state2.active = false;
    state2.phase = "idle";
    state2.last_cycle_finished_at = now;
    state2.last_tick_summary = `\u0686\u0631\u062E\u0647 #${state2.cycle_id} \u062A\u0645\u0627\u0645 \u0634\u062F \u2022 ${out.searches} \u062C\u0633\u062A\u062C\u0648 \u2022 ${verified} \u0628\u0631\u0631\u0633\u06CC \u2022 ${out.confirmed} \u062A\u0623\u06CC\u06CC\u062F`;
  } else {
    state2.phase = stillPending ? "search" : "verify";
  }
  await setState(env, state2, now);
  await bumpMany(
    env,
    {
      sources_discovered: out.added,
      sources_confirmed: out.confirmed,
      sources_rejected: out.rejected,
      searches_run: out.searches
    },
    now
  );
  return { ...out, verified, active: Boolean(state2.active), phase: state2.phase };
}
async function touchTask(env, task, failed) {
  await env.DB.prepare(
    failed ? `UPDATE search_tasks SET tries = tries + 1, status = CASE WHEN tries + 1 >= 3 THEN 'done' ELSE 'pending' END WHERE id = ?1` : `UPDATE search_tasks SET status = 'done' WHERE id = ?1`
  ).bind(task.id).run();
}
async function mergeDuplicates(env, batch) {
  const dups = (batch || []).filter((b) => b.duplicate && b.target);
  if (!dups.length) return;
  const seen = /* @__PURE__ */ new Set();
  for (const d of dups) {
    const k = `${d.key}|${d.target}`;
    if (seen.has(k)) continue;
    seen.add(k);
    await mergeSourceTarget(env, d.key, d.target, d.now || Date.now());
  }
}
function previewUrlOf(entry) {
  if (["telegram", "bale", "eitaa"].includes(entry.kind)) {
    try {
      const u = new URL(entry.url);
      const seg = u.pathname.split("/").filter(Boolean).pop() || "";
      return `https://${u.host}/s/${seg}`;
    } catch {
      return entry.url;
    }
  }
  return entry.url;
}
async function purgeSources(env, { mode = "older", months, now = Date.now() } = {}) {
  const cfg = await getConfig(env);
  const retMonths = clampInt(months ?? cfg.retention_months, 1, 36, 6);
  let deleted = 0;
  if (mode === "all") {
    const row = await env.DB.prepare("SELECT COUNT(*) AS c FROM sources").first();
    deleted = Number(row?.c || 0);
    await env.DB.batch([env.DB.prepare("DELETE FROM sources"), env.DB.prepare("DELETE FROM search_tasks")]);
  } else {
    const cutoff = now - retMonths * 30 * DAY_MS;
    const row = await env.DB.prepare(
      `SELECT COUNT(*) AS c FROM sources WHERE COALESCE(NULLIF(verified_at, 0), NULLIF(discovered_at, 0), updated_at) < ?1`
    ).bind(cutoff).first();
    deleted = Number(row?.c || 0);
    if (deleted) {
      await env.DB.prepare(
        `DELETE FROM sources WHERE COALESCE(NULLIF(verified_at, 0), NULLIF(discovered_at, 0), updated_at) < ?1`
      ).bind(cutoff).run();
    }
  }
  const usage = await refreshUsage(env, { now, force: true }).catch(() => null);
  const state2 = await getState(env);
  state2.last_tick_at = now;
  state2.last_tick_summary = mode === "all" ? `\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 \u0641\u0647\u0631\u0633\u062A \u0645\u0646\u0627\u0628\u0639: ${deleted}` : `\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u0645\u0646\u0627\u0628\u0639 \u0642\u062F\u06CC\u0645\u06CC\u200C\u062A\u0631 \u0627\u0632 ${retMonths} \u0645\u0627\u0647: ${deleted}`;
  await setState(env, state2, now);
  return { ok: true, mode, retention_months: retMonths, deleted, guards: usage?.guards || null };
}
async function probeEngines(env, { now = Date.now(), fetchFn = timedFetch, query = "\u0642\u06CC\u0645\u062A \u0645\u06CC\u0644\u06AF\u0631\u062F \u0627\u0645\u0631\u0648\u0632", only = null } = {}) {
  const list = activeProviders([...SEARCH_PROVIDERS, ...DIRECTORY_PROVIDERS]).filter(
    (p) => !only || only.split(",").includes(p.id)
  );
  const results = [];
  for (const p of list) {
    const t0 = Date.now();
    let entry = { id: p.id, title: p.title, group: p.group || "engine", tier: p.tier || 1, ms: 0, status: "unknown", results: 0, hosts: 0, note: "" };
    try {
      const res = await fetchFn(p.buildUrl(query), { timeoutMs: p.timeoutMs });
      const body = await res.text().catch(() => "");
      entry.ms = Date.now() - t0;
      if (isChallengeOrBlocked(res.status, body)) {
        entry.status = "blocked";
        entry.note = `HTTP ${res.status} + \u0646\u0634\u0627\u0646\u0647\u0654 \u0686\u0627\u0644\u0634`;
      } else if (res.status >= 400) {
        entry.status = "http_error";
        entry.note = `HTTP ${res.status}`;
      } else {
        const hits = p.group === "directory" ? [] : readResultsOf(p, body);
        const hosts = /* @__PURE__ */ new Set();
        for (const h of hits) {
          try {
            hosts.add(new URL(h.url).hostname);
          } catch {
          }
        }
        entry.status = hits.length ? "ok" : saysNoResults(body) ? "empty_valid" : "no_parse";
        entry.results = hits.length;
        entry.hosts = hosts.size;
        entry.note = hosts.size ? [...hosts].slice(0, 4).join("\u060C ") : "\u0628\u0631\u062F\u0627\u0634\u062A \u0635\u0641\u0631 \u0627\u0632 \u0628\u062F\u0646\u0647";
      }
    } catch (err) {
      entry.ms = Date.now() - t0;
      entry.status = "error";
      entry.note = err?.name === "AbortError" ? "timeout" : String(err?.message || err).slice(0, 80);
    }
    results.push(entry);
  }
  return { probed_at: new Date(now).toISOString(), query, engines: results, usable: results.filter((r) => r.status === "ok").length };
}
function readResultsOf(provider, body) {
  return readSearchResults(body, provider.id);
}
var DAY_MS, NUM_KEYS, BOOL_KEYS;
var init_finder = __esm({
  "src/finder.js"() {
    init_classify();
    init_engines();
    init_lex();
    init_targets();
    init_verifier();
    init_usage();
    init_db();
    init_util();
    init_targets();
    init_targets();
    DAY_MS = 24 * 36e5;
    __name(defaultConfig, "defaultConfig");
    __name(getConfig, "getConfig");
    NUM_KEYS = ["refresh_hours", "upload_hours", "harvest_hours", "retention_months"];
    BOOL_KEYS = ["auto_enabled", "harvest_enabled", "rag_enabled", "export_enabled", "auto_prune_enabled"];
    __name(setConfig, "setConfig");
    __name(defaultState, "defaultState");
    __name(getState, "getState");
    __name(setState, "setState");
    __name(getEngineStats, "getEngineStats");
    __name(saveEngineStats, "saveEngineStats");
    __name(pickProvider, "pickProvider");
    __name(startCycle, "startCycle");
    __name(makeAcceptor, "makeAcceptor");
    __name(runDiscoverySlice, "runDiscoverySlice");
    __name(touchTask, "touchTask");
    __name(mergeDuplicates, "mergeDuplicates");
    __name(previewUrlOf, "previewUrlOf");
    __name(purgeSources, "purgeSources");
    __name(probeEngines, "probeEngines");
    __name(readResultsOf, "readResultsOf");
  }
});

// src/api.js
init_finder();

// src/tick.js
init_engines();
init_finder();

// src/harvest.js
init_classify();
init_lex();
init_verifier();
init_targets();
init_finder();
init_db();
function harvestDocKey(sourceKey, url, now) {
  const day = new Date(now).toISOString().slice(0, 10);
  const path = String(url || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `${sourceKey}|${normalizeText(path)}|${day}`;
}
__name(harvestDocKey, "harvestDocKey");
async function runHarvestSlice(env, { now = Date.now(), fetchFn, maxPages = 3, subrequests = { used: 0, cap: 26 } } = {}) {
  const out = { harvested: 0, docs: 0, failed: 0, skipped: 0, channels_found: 0, subrequestsUsed: 0, notes: [] };
  if (!fetchFn) return { ...out, error: "no_fetch_fn" };
  const cfg = await getConfig(env);
  if (cfg.harvest_enabled === false) return { ...out, disabled: true };
  const due = await env.DB.prepare(
    `SELECT 1 AS ok FROM sources WHERE state = 'ok' AND readable = 1 AND next_harvest_at <= ?1 LIMIT 1`
  ).bind(now).first();
  if (!due) return { ...out, idle: true };
  const targets = await listTargets(env, { enabledOnly: true });
  const maxDocChars = Number(env?.MAX_DOC_CHARS) || 16e3;
  const harvestIntervalMs = (cfg.harvest_hours || 24) * 36e5;
  const cap = await loadCapacitySnapshot(env);
  const accept = makeAcceptor(cap, { now, harvestIntervalMs });
  const candidates = (await env.DB.prepare(
    `SELECT * FROM sources
         WHERE state = 'ok' AND readable = 1 AND next_harvest_at <= ?1
         ORDER BY next_harvest_at ASC LIMIT ?2`
  ).bind(now, maxPages * 2).all()).results || [];
  for (const entry of candidates) {
    if (out.harvested >= maxPages || subrequests.used >= subrequests.cap) break;
    subrequests.used++;
    out.subrequestsUsed++;
    const url = previewUrl(entry.kind, entry.url);
    const interval = Number(entry.harvest_interval_ms) || harvestIntervalMs;
    let res = null;
    let body = "";
    try {
      res = await fetchFn(url, { timeoutMs: Number(env?.FETCH_TIMEOUT_MS) || 9e3 });
      if (res.status === 200) body = await res.text();
    } catch {
      res = null;
    }
    if (!res || !res.ok) {
      const tries = (entry.harvest_tries || 0) + 1;
      out.failed++;
      await env.DB.prepare(
        `UPDATE sources SET harvest_tries = ?2, harvest_failures = harvest_failures + 1,
         next_harvest_at = ?3, last_harvest_at = ?4, updated_at = ?4,
         harvest_interval_ms = CASE WHEN ?2 >= 4 THEN ?5 ELSE harvest_interval_ms END,
         note = CASE WHEN ?2 >= 4 THEN '\u0686\u0647\u0627\u0631 \u0628\u0631\u062F\u0627\u0634\u062A \u0646\u0627\u0645\u0648\u0641\u0642 \u2014 \u0641\u0627\u0635\u0644\u0647 \u062F\u0648\u0628\u0631\u0627\u0628\u0631 \u0634\u062F' ELSE note END
         WHERE key = ?1`
      ).bind(entry.key, tries, now + interval * (tries >= 4 ? 2 : 1), now, interval * 2).run();
      continue;
    }
    const page = parsePage(url, body, { maxText: Math.max(maxDocChars * 2, 2e4) });
    const target = targets.find((t) => (entry.matched_target || "").split(",").includes(t.key));
    const keywords = target ? [...target.keywords || [], ...target.synonyms || []] : [];
    const judged = judgePage(url, body, { targetKeywords: keywords });
    if (page.textLength < 180 || isNonIndustry(normalizeText(page.text))) {
      out.skipped++;
      await env.DB.prepare(
        `UPDATE sources SET last_harvest_at = ?2, next_harvest_at = ?3, updated_at = ?2, note = ?4 WHERE key = ?1`
      ).bind(entry.key, now, now + interval, page.textLength < 180 ? "\u0645\u062A\u0646 \u06A9\u0627\u0641\u06CC \u0628\u0631\u0627\u06CC \u062F\u0627\u062F\u0647\u200C\u06AF\u06CC\u0631\u06CC \u0646\u062F\u0627\u0634\u062A" : "\u0645\u062D\u062A\u0648\u0627\u06CC \u063A\u06CC\u0631\u0635\u0646\u0639\u062A\u06CC").run();
      continue;
    }
    const match = matchTarget(`${page.title}
${page.text}`, targets);
    const doc = {
      doc_key: harvestDocKey(entry.key, entry.url, now),
      source_key: entry.key,
      url: entry.url,
      host: entry.host || entry.kind,
      target: entry.matched_target || match?.key || "general",
      category: "raw",
      subcategory: "",
      title: (page.title || entry.title || "").slice(0, 160),
      lang: "fa",
      text: page.text.slice(0, maxDocChars),
      raw_head: page.text.slice(0, 900),
      raw_len: page.text.length,
      text_len: Math.min(page.text.length, maxDocChars),
      content_hash: "",
      sig: "",
      dup_of: null,
      quality: 0,
      signals: {
        kind: entry.kind,
        part: entry.part,
        origin: entry.origin,
        depth: entry.depth || 0,
        provider: entry.provider || "",
        has_table: Boolean(page.table),
        city: entry.city || "",
        evidence_goods: judged.evidence?.goods || 0,
        evidence_score: judged.evidence?.score || 0,
        page_links: page.links.length
      },
      published_hint: page.dateHint?.type === "none" ? "" : String(page.dateHint?.value || "").slice(0, 40),
      status: "raw",
      fetched_at: now
    };
    if (await insertDoc(env, doc)) out.docs++;
    out.harvested++;
    await env.DB.prepare(
      `UPDATE sources SET last_harvest_at = ?2, next_harvest_at = ?3, harvest_tries = 0, updated_at = ?2,
       docs_total = docs_total + 1, title = CASE WHEN title = '' THEN ?4 ELSE title END,
       has_table = ?5 WHERE key = ?1`
    ).bind(entry.key, now, now + interval, (page.title || "").slice(0, 160), page.table ? 1 : 0).run();
    const batch = [];
    for (const a of page.links.slice(0, 80)) {
      const link = classifyLink(a.url);
      if (!link || link.kind === "site") continue;
      const c = accept(link, {
        depth: Math.min(2, (entry.depth ?? 0) + 1),
        origin: "harvest_referral",
        target: doc.target === "general" ? "" : doc.target,
        from: entry.url,
        provider: "harvest",
        name: a.text
      });
      if (c && !c.duplicate) batch.push(c);
      else if (c?.duplicate) out.channels_found++;
      if (batch.length >= 6) break;
    }
    if (batch.length) {
      out.channels_found += await insertSources(env, batch, { harvestIntervalMs });
    }
    out.notes.push(`${entry.host}: +${batch.length} \u06A9\u0627\u0646\u0627\u0644 \u0627\u0632 \u0647\u0645\u06CC\u0646 \u0628\u0631\u062F\u0627\u0634\u062A`);
  }
  const state2 = await getState(env);
  state2.last_tick_at = now;
  state2.last_tick_summary = `\u0628\u0631\u062F\u0627\u0634\u062A ${out.harvested} \u0635\u0641\u062D\u0647 \u2022 ${out.docs} \u0631\u062F\u06CC\u0641 \u062E\u0627\u0645 \u2022 ${out.channels_found} \u06A9\u0627\u0646\u0627\u0644 \u062A\u0627\u0632\u0647`;
  await setState(env, state2, now);
  await bumpMany(env, { pages_harvested: out.harvested, harvest_failed: out.failed, docs_stored: out.docs, sources_discovered: out.channels_found }, now);
  return out;
}
__name(runHarvestSlice, "runHarvestSlice");

// src/pipeline.js
init_db();
init_finder();

// src/clean.js
init_util();
init_lex();
var CATEGORIES = [
  "price_list",
  "market_report",
  "specs",
  "standards",
  "supplier_ad",
  "buy_request",
  "tender",
  "news",
  "forum_qa",
  "company_profile",
  "logistics",
  "other"
];
var CATEGORY_LABELS = {
  price_list: "\u062C\u062F\u0648\u0644/\u0644\u06CC\u0633\u062A \u0642\u06CC\u0645\u062A",
  market_report: "\u06AF\u0632\u0627\u0631\u0634 \u0631\u0648\u0632 \u0628\u0627\u0632\u0627\u0631",
  specs: "\u0645\u0634\u062E\u0635\u0627\u062A \u0641\u0646\u06CC",
  standards: "\u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F \u0648 \u0645\u0647\u0646\u062F\u0633\u06CC",
  supplier_ad: "\u0622\u06AF\u0647\u06CC \u0639\u0631\u0636\u0647/\u0641\u0631\u0648\u0634",
  buy_request: "\u0622\u06AF\u0647\u06CC \u0637\u0644\u0628/\u062E\u0631\u06CC\u062F",
  tender: "\u0645\u0646\u0627\u0642\u0635\u0647 \u0648 \u0645\u0632\u0627\u06CC\u062F\u0647",
  news: "\u062E\u0628\u0631 \u0648 \u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u0627\u0631",
  forum_qa: "\u067E\u0631\u0633\u0634 \u0648 \u067E\u0627\u0633\u062E",
  company_profile: "\u0645\u0639\u0631\u0641\u06CC \u0634\u0631\u06A9\u062A/\u06A9\u0627\u0631\u062E\u0627\u0646\u0647",
  logistics: "\u062D\u0645\u0644\u060C \u0628\u0646\u062F\u0631 \u0648 \u06AF\u0645\u0631\u06A9",
  other: "\u0645\u062A\u0641\u0631\u0642\u0647"
};
var SECRET_RES = [
  ["jwt", /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{6,}\b/g],
  ["bearer", /\bBearer\s+[A-Za-z0-9._-]{16,}\b/gi],
  ["api_key", /\b(?:api[_-]?key|secret|token|passwd|password)\s*[:=]\s*\S{6,}/gi],
  ["hf_token", /\bhf_[A-Za-z0-9]{20,}\b/g],
  ["gh_token", /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g],
  ["cf_token", /\b(?:cfut|v)[_-]?[A-Za-z0-9]{30,}\b/g],
  ["private_key", /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]{0,400}?-----END [A-Z ]*PRIVATE KEY-----/g],
  ["aws", /\bAKIA[0-9A-Z]{16}\b/g],
  ["ip", /\b(?:\d{1,3}\.){3}\d{1,3}\b/g]
];
function scrub(text, { keepContact = false } = {}) {
  let out = String(text || "");
  const removed = { jwt: 0, bearer: 0, api_key: 0, hf_token: 0, gh_token: 0, cf_token: 0, private_key: 0, aws: 0, ip: 0, email: 0, phone: 0, card: 0 };
  for (const [name, re] of SECRET_RES) {
    out = out.replace(re, () => {
      removed[name]++;
      return "[REDACTED]";
    });
  }
  out = out.replace(CONTACT_PATTERNS.CARD_RE, () => {
    removed.card++;
    return "[REDACTED_CARD]";
  });
  if (!keepContact) {
    out = out.replace(CONTACT_PATTERNS.EMAIL_RE, () => {
      removed.email++;
      return "[REDACTED_EMAIL]";
    });
    out = out.replace(CONTACT_PATTERNS.PHONE_RE, (m) => {
      removed.phone++;
      return m.length >= 11 ? "[REDACTED_PHONE]" : m;
    });
    const { PHONE_SPACED_RE: PHONE_SPACED_RE2 } = CONTACT_PATTERNS;
    if (PHONE_SPACED_RE2) {
      out = out.replace(new RegExp(PHONE_SPACED_RE2.source, "g"), (m) => {
        if (!/[\s\u00a0\u200c/\-\u2012-\u2015]/.test(m)) return m;
        if (!isPhoneLike(m)) return m;
        removed.phone++;
        return "[REDACTED_PHONE]";
      });
    }
  }
  return { text: out, removed, removedAny: Object.values(removed).some((n) => n > 0) };
}
__name(scrub, "scrub");
var BOILERPLATE_LINES = [
  /^کلیه حقوق محفوظ است/i,
  /^تمامی حقوق/i,
  /^طراحی و پشتیبانی/i,
  /^بالای صفحه/i,
  /^ورود | ثبت نام/i,
  /^جستجو$/i,
  /^پیام خود را بنویسید/i,
  /^تماس با ما$/i,
  /^درباره ما$/i,
  /^قوانین و مقررات$/i,
  /^سبد خرید/i,
  /^افزودن به سبد/i,
  /^ثبت نظر/i,
  /^error \d{3}$/i,
  /^\s*$/g
];
var MARKUP_RESIDUE_RE = /<\\?\/?[a-zA-Z!][^<>]*>/g;
var NAMED_ENTITIES = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  acute: "\xB4",
  ndash: "\u2013",
  mdash: "\u2014",
  laquo: "\xAB",
  raquo: "\xBB",
  ldquo: "\u201C",
  rdquo: "\u201D",
  lsquo: "\u2018",
  rsquo: "\u2019",
  hellip: "\u2026",
  bull: "\u2022",
  middot: "\xB7",
  copy: "\xA9",
  reg: "\xAE",
  trade: "\u2122",
  times: "\xD7",
  divide: "\xF7",
  deg: "\xB0",
  plusmn: "\xB1",
  frac12: "\xBD",
  sup2: "\xB2",
  sup3: "\xB3",
  euro: "\u20AC",
  pound: "\xA3",
  larr: "\u2190",
  rarr: "\u2192",
  harr: "\u2194",
  sect: "\xA7",
  para: "\xB6",
  dagger: "\u2020",
  permil: "\u2030",
  prime: "\u2032"
};
var ENTITY_RE = /&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z][a-zA-Z0-9]{1,9});/g;
function decodeEntity(_, body) {
  if (body[0] === "#") {
    const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
    if (!Number.isFinite(code) || code < 32) return " ";
    try {
      return String.fromCodePoint(code);
    } catch {
      return " ";
    }
  }
  const v = NAMED_ENTITIES[body.toLowerCase()];
  return v === void 0 ? " " : v;
}
__name(decodeEntity, "decodeEntity");
function isCodeLine(line) {
  const t = String(line || "").trim();
  if (t.length < 4 || t.length > 400) return false;
  if (/[\u0600-\u06FF]/.test(t)) return false;
  if (/[{}]/.test(t) && /[;:]|class=|id=/.test(t)) return true;
  if ((t.match(/\\u[0-9a-f]{4}/g) || []).length >= 3) return true;
  if ((t.match(/\"/g) || []).length >= 6) return true;
  if (/^(?:@media|@import|@keyframes|!\[CDATA\[)/.test(t)) return true;
  if (/(?:function\s*\(|=>|\bvar\s+\w+\s*=|document\.|window\.|jQuery|\$\()/.test(t)) return true;
  if (/^[#.]?[\w-]{1,40}\s*(?::\s*[^:\n]{1,90}\s*;?)+$/.test(t)) return true;
  return false;
}
__name(isCodeLine, "isCodeLine");
function stripMarkup(text) {
  let out = String(text || "");
  for (let i = 0; i < 3; i++) {
    const next = out.replace(ENTITY_RE, decodeEntity).replace(MARKUP_RESIDUE_RE, " ");
    if (next === out) break;
    out = next;
  }
  return out;
}
__name(stripMarkup, "stripMarkup");
var CONTACT_ONLY_RE = /^(?:\[(?:REDACTED_[A-Z_]+|email|phone|contact)\]|[(),.:;+/\-\u2013\u2014\u060C\u066B\u066C\u06F0-\u06F9\s]|\d|\u06F0-\u06F9)+$/;
function isContactOnlyLine(line) {
  const raw = String(line).trim();
  if (!raw) return false;
  const ascii = raw.replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 1776));
  if (/\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}/.test(ascii)) return false;
  const digits = (ascii.match(/\d/g) || []).length;
  const hasMarker = /\[(?:REDACTED_[A-Z_]+|email|phone|contact)\]/i.test(raw);
  if (!hasMarker && digits < 9) return false;
  return CONTACT_ONLY_RE.test(raw);
}
__name(isContactOnlyLine, "isContactOnlyLine");
function dropBoilerplate(text) {
  const kept = [];
  let dropped = 0;
  const seenLines = /* @__PURE__ */ new Set();
  for (const line of String(text || "").split("\n")) {
    const t = line.trim();
    if (t.length > 12) {
      const key = normalizeText(t).replace(/\s/g, "");
      if (seenLines.has(key)) {
        dropped++;
        continue;
      }
      seenLines.add(key);
    }
    if (t.length <= 2) {
      dropped++;
      continue;
    }
    if (BOILERPLATE_LINES.some((re) => re.test(t))) {
      dropped++;
      continue;
    }
    if (isCodeLine(t) || isContactOnlyLine(t)) {
      dropped++;
      continue;
    }
    if (t.split(/\s+/).length === 1 && t.length < 7 && /[^۰-۹\d]/.test(t) === false) {
      dropped++;
      continue;
    }
    kept.push(t);
  }
  return { text: kept.join("\n"), dropped };
}
__name(dropBoilerplate, "dropBoilerplate");
function prepareText(raw, { maxChars = 16e3 } = {}) {
  const collapsed = collapseSpaces(stripMarkup(String(raw || "")));
  const { text, dropped } = dropBoilerplate(collapsed);
  const clean = collapseSpaces(text).slice(0, maxChars);
  return { text: clean, droppedLines: dropped, truncated: collapsed.length > maxChars };
}
__name(prepareText, "prepareText");
var MINHASH_PERM = 8;
function signature(text, perms = MINHASH_PERM) {
  const sentences = splitSentences(collapseSpaces(text).replace(/\n/g, " "));
  if (!sentences.length) return "";
  const normalized = sentences.map((s) => normalizeText(s).replace(/\s/g, "")).filter((s) => s.length >= 24);
  if (!normalized.length) return "";
  const mins = new Array(perms).fill(Infinity);
  for (const s of normalized) {
    for (let p = 0; p < perms; p++) {
      const h = hash64(`${p}:${s}`);
      if (h < mins[p]) mins[p] = h;
    }
  }
  return mins.map((m) => m.toString(36)).join(".");
}
__name(signature, "signature");
function sigSimilarity(a, b) {
  if (!a || !b || a === b) return a && b && a === b ? 1 : 0;
  const xa = String(a).split(".");
  const xb = String(b).split(".");
  if (xa.length !== xb.length || !xa.length) return 0;
  let same = 0;
  for (let i = 0; i < xa.length; i++) if (xa[i] === xb[i]) same++;
  return same / xa.length;
}
__name(sigSimilarity, "sigSimilarity");
var CATEGORY_RULES = [
  ["price_list", "\u0642\u06CC\u0645\u062A (?:\u0627\u0645\u0631\u0648\u0632|\u0631\u0648\u0632|\u0628\u0647\u200C?\u0631\u0648\u0632|\u0644\u062D\u0638\u0647|\u062D\u062F\u0648\u062F)|\u0644\u06CC\u0633\u062A \u0642\u06CC\u0645\u062A|\u062C\u062F\u0648\u0644 \u0642\u06CC\u0645\u062A|\u0641\u0647\u0631\u0633\u062A \u0628\u0647\u0627|\u0642\u06CC\u0645\u062A\u200C\u0646\u0627\u0645\u0647|rate.?card|price list", 1],
  ["market_report", "\u06AF\u0632\u0627\u0631\u0634 (?:\u0631\u0648\u0632|\u0647\u0641\u062A\u06AF\u06CC|\u0628\u0627\u0632\u0627\u0631)|\u062A\u062D\u0644\u06CC\u0644 \u0628\u0627\u0632\u0627\u0631|\u0628\u0627\u0632\u0627\u0631 (?:\u0622\u0647\u0646|\u0641\u0648\u0644\u0627\u062F)|weekly report|market (?:report|update)", 0.95],
  ["tender", "\u0645\u0646\u0627\u0642\u0635\u0647|\u0645\u0632\u0627\u06CC\u062F\u0647|\u0645\u0646\u0627\u0642\u0635\u0627\u062A|\u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0628\u0647\u0627|tender|auction|rfq|boq", 0.95],
  ["buy_request", "(?:\u0646\u06CC\u0627\u0632|\u0637\u0644\u0628|\u062F\u0631\u062E\u0648\u0627\u0633\u062A|\u062E\u0648\u0631\u0627\u06A9)s+(?:\u0628\u0647s+)?(?:\u062F\u0627\u0631\u0645|\u062F\u0627\u0631\u06CC\u062F|\u0627\u0633\u062A|\u0645\u06CC\u0634\u0647)|\u062E\u0631\u06CC\u062F\u0627\u0631|\u062E\u0631\u06CC\u062Fs+(?:\u0645\u06CC?\u06A9\u0646\u06CC\u0645|\u062A\u0636\u0645\u06CC\u0646\u06CC|\u0639\u0645\u062F\u0647)|wanted|buying", 0.85],
  ["supplier_ad", "(?:\u0641\u0631\u0648\u0634|\u0639\u0631\u0636\u0647|\u0641\u0631\u0648\u0634\u0646\u062F\u0647|\u0622\u0645\u0627\u062F\u0647 \u0641\u0631\u0648\u0634|\u0642\u06CC\u0645\u062A \u0641\u0631\u0648\u0634)|for sale|supplier|manufacturer|export", 0.7],
  ["standards", "\u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F|astm|isiri|\u0645\u0642\u0627\u0648\u0645\u062A \u062A\u0633\u0644\u06CC\u0645|\u062D\u062F \u062C\u0627\u0631\u06CC|\u0622\u0632\u0645\u0648\u0646 \u06A9\u0634\u0634|\u06A9\u0631\u0628\u0646 \u0645\u0639\u0627\u062F\u0644|spec sheet", 0.9],
  ["specs", "\u0645\u0634\u062E\u0635\u0627\u062A \u0641\u0646\u06CC|\u0648\u06CC\u0698\u06AF\u06CC\u200C\u0647\u0627\u06CC \u0641\u0646\u06CC|\u0627\u0628\u0639\u0627\u062F|\u0648\u0632\u0646 \u0647\u0631 \u0645\u062A\u0631|\u06A9\u06CC\u0644\u0648\u200C\u0628\u0631.?\u0645\u062A\u0631|\u0686\u06AF\u0627\u0644\u06CC|\u0636\u062E\u0627\u0645\u062A|\u0639\u0631\u0636|\u0622\u0644\u06CC\u0627\u0698|grading", 0.8],
  ["logistics", "\u062D\u0645\u0644s+(?:\u0648|\u0628\u0647)|\u0628\u0627\u0631\u0628\u0631\u06CC|\u06A9\u0631\u0627\u06CC\u0647|\u0628\u0646\u062F\u0631|\u06AF\u0645\u0631\u06A9|\u062A\u0631\u0627\u0646\u0632\u06CC\u062A|\u0627\u06CC\u0646\u06A9\u0648\u062A\u0631\u0645\u0632|fob|cfr|\u062D\u0645\u0644 \u0628\u06CC\u0646\u200C\u0627\u0644\u0645\u0644\u0644\u06CC", 0.85],
  ["forum_qa", "\u067E\u0631\u0633\u0634 \u0648 \u067E\u0627\u0633\u062E|\u0633\u0648\u0627\u0644|\u067E\u0627\u0633\u062E\\s+\u0633\u0648\u0627\u0644|\u0646\u0638\u0631 \u0634\u0645\u0627|\u062A\u0627\u0644\u0627\u0631 \u06AF\u0641\u062A\u06AF\u0648|\u0641\u0631\u0648\u0645|forum|q/a", 0.8],
  ["company_profile", "\u062F\u0631\u0628\u0627\u0631\u0647 (?:\u0645\u0627|\u0634\u0631\u06A9\u062A)|\u0645\u0639\u0631\u0641\u06CC \u0634\u0631\u06A9\u062A|\u062A\u0627\u0631\u06CC\u062E\u0686\u0647|\u0627\u0641\u062A\u062A\u0627\u062D\u06CC\u0647|\u0638\u0631\u0641\u06CC\u062A \u062A\u0648\u0644\u06CC\u062F|\u06A9\u0627\u0631\u062E\u0627\u0646\u0647|about us", 0.8],
  ["news", "\u062E\u0628\u0631|\u0627\u062E\u0628\u0627\u0631|\u0648\u0632\u0627\u0631\u062A|\u0647\u06CC\u0626\u062A \u062F\u0648\u0644\u062A|\u0645\u0635\u0648\u0628\u0647|\u0633\u062A\u0627\u062F|\u06AF\u0632\u0627\u0631\u0634 \u06A9\u0631\u062F|\u0627\u0639\u0644\u0627\u0645 \u0634\u062F", 0.6]
].map(([category, src, weight]) => [category, normRe(src, "gi"), weight]);
function detectLang(text) {
  const s = String(text || "").slice(0, 4e3);
  const fa2 = (s.match(/[\u0600-\u06ff]/g) || []).length;
  const en = (s.match(/[a-z]/gi) || []).length;
  if (fa2 === 0 && en === 0) return "other";
  return fa2 >= en * 0.6 ? "fa" : "en";
}
__name(detectLang, "detectLang");
function classifyDoc(text, { hasTable = false, host = "" } = {}) {
  const sample = String(text || "").slice(0, 12e3);
  const norm = normalizeText(sample);
  const scores = {};
  for (const [category, re, weight] of CATEGORY_RULES) {
    const hits = (norm.match(re) || []).length;
    if (!hits) continue;
    scores[category] = +(weight * Math.min(3, hits)).toFixed(2);
  }
  const priceMentions = (norm.match(/قیمت|نرخ|بهای|تومان|ریال|توم|yuan|usd/g) || []).length;
  if (priceMentions) scores.price_list = +((scores.price_list || 0) + Math.min(6, priceMentions) * 0.12).toFixed(2);
  if (hasTable && priceMentions) scores.price_list = +((scores.price_list || 0) + 0.55).toFixed(2);
  else if (hasTable) scores.price_list = +((scores.price_list || 0) + 0.2).toFixed(2);
  let best = { category: "other", score: 0 };
  for (const [category, score] of Object.entries(scores)) {
    if (score > best.score) best = { category, score };
  }
  const product = productCategory(sample);
  const evidence = tradeEvidence(sample);
  return {
    category: best.category,
    subcategory: product,
    scores,
    evidence,
    price_mentions: priceMentions,
    lang: detectLang(sample),
    industrial: !isNonIndustry(norm) && (evidence.goods >= 1 || /lme|بورس کالا|بازار جهانی/.test(norm) || hasTable && priceMentions > 2)
  };
}
__name(classifyDoc, "classifyDoc");
function qualityScore({ text, classification, hasTable = false, title = "", url = "" }) {
  const len = String(text || "").length;
  const tokens = tokenize(text).length;
  const numbers = (String(text || "").match(/\d/g) || []).length;
  const lines = String(text || "").split("\n").filter((l) => l.trim().length > 40).length;
  const uniqueWords = new Set(tokenize(text)).size;
  const parts = [
    { name: "length", w: 0.28, v: clamp01((len - 240) / 1600) },
    { name: "density", w: 0.18, v: clamp01(len ? uniqueWords / Math.max(40, tokens) * 3 : 0) },
    { name: "numbers", w: 0.16, v: clamp01(numbers / 40) },
    { name: "structure", w: 0.16, v: clamp01(lines / 6 + (hasTable ? 0.5 : 0)) },
    { name: "relevance", w: 0.22, v: clamp01(classification?.industrial ? 0.55 + classification.evidence?.score * 0.6 : 0.05) }
  ];
  let score = 0;
  for (const p of parts) score += p.w * p.v;
  if (len < 220) score -= 0.25;
  if (!title && len < 600) score -= 0.1;
  if (/404|not found|access denied|just a moment|enable javascript/i.test(`${title} ${url}`)) score = 0;
  return { score: +Math.max(0, Math.min(1, score)).toFixed(3), parts: parts.map((p) => ({ k: p.name, v: +p.v.toFixed(3) })) };
}
__name(qualityScore, "qualityScore");
function clamp01(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}
__name(clamp01, "clamp01");
function docKeyOf(sourceKey, url, dayKey) {
  const norm = normalizeText(String(url || "")).replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
  return `${sourceKey}|${norm}|${dayKey}`;
}
__name(docKeyOf, "docKeyOf");

// src/hash.js
function fnv1a2(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
__name(fnv1a2, "fnv1a");
function SHA(text, salt = "q1") {
  const s = String(text || "");
  const a = fnv1a2(s);
  const b = fnv1a2(`${s}${salt}`);
  return `${a.toString(16).padStart(8, "0")}${b.toString(16).padStart(8, "0")}`;
}
__name(SHA, "SHA");

// src/rag.js
init_util();
var RAG_DEFAULTS = {
  targetChars: 900,
  overlapChars: 140,
  minChars: 200,
  maxChunks: 20
};
function estimateTokens(text) {
  const len = String(text || "").length;
  return Math.round(len / 2.2);
}
__name(estimateTokens, "estimateTokens");
function scanSentences(text) {
  const src = String(text || "");
  const out = [];
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    let boundary = false;
    if (ch === "\n") boundary = true;
    else if (ch === "." || ch === "!" || ch === "?" || ch === "\u061B") {
      const prev = src[i - 1] || "";
      const next = src[i + 1] || "";
      if (ch === "." && /\d/.test(prev) && /\d/.test(next)) boundary = false;
      else boundary = true;
    }
    if (!boundary) continue;
    let j = i + 1;
    while (j < src.length && /\s/.test(src[j])) j++;
    const seg = src.slice(start, i + 1).trim();
    if (seg.length > 1) out.push({ text: seg.replace(/\s+/g, " "), start, end: i + 1 });
    start = j;
    i = j - 1;
  }
  const tail = src.slice(start).trim();
  if (tail.length > 1) out.push({ text: tail.replace(/\s+/g, " "), start, end: src.length });
  return out;
}
__name(scanSentences, "scanSentences");
function hardSplit(sentence, maxChars) {
  const words = String(sentence).split(" ");
  const out = [];
  let buf = "";
  for (const w of words) {
    if (buf && buf.length + w.length + 1 > maxChars) {
      out.push(buf);
      buf = w;
    } else {
      buf = buf ? `${buf} ${w}` : w;
    }
  }
  if (buf) out.push(buf);
  return out;
}
__name(hardSplit, "hardSplit");
function chunkText(text, options = {}) {
  const cfg = { ...RAG_DEFAULTS, ...options };
  const clean = collapseSpaces(String(text || ""));
  if (clean.length < cfg.minChars) return [];
  const sentences = [];
  for (const s of scanSentences(clean)) {
    if (s.text.length > cfg.targetChars * 1.8) {
      for (const piece of hardSplit(s.text, cfg.targetChars)) sentences.push({ text: piece, start: s.start });
    } else {
      sentences.push(s);
    }
  }
  if (!sentences.length) return [];
  const chunks = [];
  let buf = [];
  let bufLen = 0;
  let bufStart = sentences[0]?.start ?? 0;
  let carry = "";
  let carryStart = bufStart;
  const flush = /* @__PURE__ */ __name(() => {
    const body = [carry, ...buf.map((s) => s.text)].filter(Boolean).join(" ").trim();
    if (body.length < cfg.minChars) {
      carry = "";
      buf = [];
      bufLen = 0;
      return;
    }
    chunks.push({
      idx: chunks.length,
      text: body,
      chars: body.length,
      estTokens: estimateTokens(body),
      offset: carryStart,
      overlapChars: carry.length
    });
    const tailStart = Math.max(0, body.length - cfg.overlapChars);
    const cut = body.indexOf(" ", body.lastIndexOf(" ", tailStart) + 1);
    carry = cut > 0 ? body.slice(cut + 1) : body.slice(tailStart);
    carryStart = bufStart;
    buf = [];
    bufLen = 0;
  }, "flush");
  for (const s of sentences) {
    if (!buf.length) bufStart = s.start;
    if (bufLen + s.text.length + 1 > cfg.targetChars && bufLen >= cfg.minChars * 0.55) {
      flush();
      if (chunks.length >= cfg.maxChunks) {
        carry = "";
        break;
      }
    }
    buf.push(s);
    bufLen += s.text.length + 1;
  }
  flush();
  const kept = chunks.slice(0, cfg.maxChunks).map((c) => ({ ...c, nChunks: Math.min(chunks.length, cfg.maxChunks) }));
  if (kept.length >= 2 && kept[kept.length - 1].chars < cfg.minChars) {
    const last = kept.pop();
    const prev = kept[kept.length - 1];
    prev.text = `${prev.text} ${last.text}`.trim();
    prev.chars = prev.text.length;
    prev.estTokens = estimateTokens(prev.text);
  }
  return kept.map((c, i) => ({ ...c, idx: i }));
}
__name(chunkText, "chunkText");
function chunkHeader({ host = "", title = "", target = "", category = "", publishedHint = "", fetchedAt = 0 }) {
  const parts = [];
  if (host) parts.push(`\u0645\u0646\u0628\u0639: ${host}`);
  if (title) parts.push(`\u0639\u0646\u0648\u0627\u0646: ${oneLine(title, 90)}`);
  if (target) parts.push(`\u0647\u062F\u0641: ${target}`);
  if (category) parts.push(`\u062F\u0633\u062A\u0647: ${category}`);
  if (publishedHint) parts.push(`\u062A\u0627\u0631\u06CC\u062E \u062F\u0631 \u0645\u062A\u0646: ${publishedHint}`);
  else parts.push("\u062A\u0627\u0631\u06CC\u062E \u062F\u0631 \u0645\u062A\u0646 \u0646\u0627\u0645\u0634\u062E\u0635");
  if (fetchedAt) parts.push(`\u0628\u0631\u062F\u0627\u0634\u062A: ${new Date(fetchedAt).toISOString().slice(0, 10)}`);
  return parts.join(" | ");
}
__name(chunkHeader, "chunkHeader");
var SCHEMA_VERSION = "qscanner-rag-v1";
function chunkRecord(doc, chunk, { withHeader = true } = {}) {
  const header = chunkHeader(doc);
  const body = withHeader ? `${header}
${chunk.text}` : chunk.text;
  return {
    schema_version: SCHEMA_VERSION,
    doc_id: doc.id ?? 0,
    source_key: doc.source_key,
    url: doc.url,
    host: doc.host,
    target: doc.target,
    category: doc.category,
    subcategory: doc.subcategory,
    title: doc.title || "",
    site_name: doc.site_name || "",
    lang: doc.lang || "fa",
    idx: chunk.idx,
    n_chunks: chunk.nChunks,
    chars: body.length,
    est_tokens: estimateTokens(body),
    overlap_chars: chunk.overlapChars,
    offset: chunk.offset,
    body_chars: body.length,
    text: body,
    text_without_header: chunk.text,
    quality: Number(doc.quality || 0),
    published_hint: doc.published_hint || "",
    fetched_at: doc.fetched_at ? new Date(Number(doc.fetched_at)).toISOString() : null,
    embedding: null,
    // پر می‌شود: tools/hf_upload.py یا Workers AI
    meta: {
      title: doc.title || "",
      site_name: doc.site_name || "",
      city: doc.city || "",
      has_table: Boolean(doc.has_table),
      chunker: {
        target_chars: chunk.chars + chunk.overlapChars,
        overlap_chars: chunk.overlapChars,
        token_ratio: 2.2
      }
    }
  };
}
__name(chunkRecord, "chunkRecord");
var TASK_CLASSIFY = "classify";
var TASK_GROUNDED_QA = "grounded_extract";
var TASK_UNCERTAINTY = "abstain";
function groundedOk(completion, evidenceText) {
  const numbers = String(completion || "").match(/\d[\d.,]{1,}/g) || [];
  if (!numbers.length) return true;
  const hay = normalizeText(evidenceText);
  return numbers.every((n) => {
    const core = normalizeText(n.replace(/[.,]/g, ""));
    return core.length > 0 && hay.includes(core.replace(/\d/g, (d) => d));
  });
}
__name(groundedOk, "groundedOk");
function draftTrainPair(doc, chunk, { task = TASK_CLASSIFY, labelStatus = "auto_draft", categories = [] } = {}) {
  const base = {
    schema_version: SCHEMA_VERSION,
    doc_id: doc.id ?? 0,
    chunk_idx: chunk.idx,
    url: doc.url,
    host: doc.host,
    target: doc.target,
    task,
    label_status: labelStatus,
    provenance: "derived_from_source_text"
  };
  if (task === TASK_CLASSIFY) {
    const opts = (categories.length ? categories : ["price_list", "market_report", "specs", "supplier_ad", "other"]).join(" | ");
    const reasons = [];
    if (Number(doc.has_table)) reasons.push("\u062C\u062F\u0648\u0644 \u0642\u06CC\u0645\u062A \u062F\u0631 \u0635\u0641\u062D\u0647");
    if (doc.published_hint) reasons.push(`\u062A\u0627\u0631\u06CC\u062E \xAB${doc.published_hint}\xBB \u062F\u0631 \u0645\u062A\u0646`);
    if (chunk && /\d/.test(chunk.text)) reasons.push("\u062F\u0627\u0631\u0627\u06CC \u062F\u0627\u062F\u0647 \u0639\u062F\u062F\u06CC");
    const prompt2 = `\u0645\u062A\u0646 \u0632\u06CC\u0631 \u0627\u0632 ${doc.host || "\u06CC\u06A9 \u0645\u0646\u0628\u0639"} \u062F\u0631\u0628\u0627\u0631\u0647\u0654 \xAB${doc.target || "\u06A9\u0627\u0644\u0627\u06CC \u0635\u0646\u0639\u062A\u06CC"}\xBB \u0627\u0633\u062A. \u062F\u0633\u062A\u0647\u0654 \u0622\u0646 \u0631\u0627 \u0627\u0632 \u0645\u06CC\u0627\u0646 \u0627\u06CC\u0646\u200C\u0647\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646: ${opts}. \u062F\u0631 \u062E\u0637 \u0627\u0648\u0644 \u0641\u0642\u0637 \u0646\u0627\u0645 \u062F\u0633\u062A\u0647 \u0648 \u062F\u0631 \u062E\u0637 \u062F\u0648\u0645 \u062F\u0644\u06CC\u0644 \u06A9\u0648\u062A\u0627\u0647 \u0628\u0631 \u067E\u0627\u06CC\u0647\u0654 \u0634\u0648\u0627\u0647\u062F \u0645\u0648\u062C\u0648\u062F \u062F\u0631 \u0645\u062A\u0646 \u0628\u0646\u0648\u06CC\u0633.`;
    const completion2 = `${doc.category}
${reasons.length ? `\u0634\u0648\u0627\u0647\u062F: ${reasons.join("\u061B ")}.` : "\u0634\u0648\u0627\u0647\u062F \u0635\u0631\u06CC\u062D \u0642\u06CC\u0645\u062A\u200C\u0646\u0627\u0645\u0647 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F\u061B \u062F\u0633\u062A\u0647 \u0627\u0632 \u0648\u0627\u0698\u06AF\u0627\u0646 \u0645\u062A\u0646 \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A."}`;
    return { ...base, messages: [{ role: "user", content: `${prompt2}

"""
${chunk.text}
"""` }], prompt: prompt2, completion: completion2 };
  }
  if (task === TASK_GROUNDED_QA) {
    const line = pickEvidenceLine(chunk.text);
    if (!line) return null;
    const prompt2 = `\u0628\u0631 \u0627\u0633\u0627\u0633 \u0645\u062A\u0646 \u0645\u0646\u0628\u0639\u060C \u062F\u0631\u0628\u0627\u0631\u0647\u0654 \xAB${line.topic}\xBB \u0686\u0647 \u0639\u062F\u062F \u06CC\u0627 \u0627\u0637\u0644\u0627\u0639\u0627\u062A\u06CC \u0630\u06A9\u0631 \u0634\u062F\u0647\u061F \u0641\u0642\u0637 \u0627\u0632 \u0645\u062A\u0646 \u062C\u0648\u0627\u0628 \u0628\u062F\u0647 \u0648 \u0627\u06AF\u0631 \u0646\u0628\u0648\u062F \u0628\u06AF\u0648 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A.`;
    const completion2 = line.text;
    if (!groundedOk(completion2, chunk.text)) return null;
    return {
      ...base,
      messages: [{ role: "user", content: `${prompt2}

"""
${chunk.text}
"""` }],
      prompt: prompt2,
      completion: completion2,
      evidence: { url: doc.url, quoted: true }
    };
  }
  if (hasPriceLike(chunk.text)) return null;
  const prompt = `\u067E\u0631\u0633\u0634: \u062F\u0642\u06CC\u0642\u0627\u064B \u0642\u06CC\u0645\u062A \u0631\u0648\u0632 ${doc.target || "\u0627\u06CC\u0646 \u06A9\u0627\u0644\u0627"} \u0686\u0642\u062F\u0631 \u0627\u0633\u062A\u061F
\u0645\u062A\u0646 \u0645\u0646\u0628\u0639:
"""
${chunk.text}
"""`;
  const completion = "\u062F\u0631 \u0627\u06CC\u0646 \u0645\u0646\u0628\u0639 \u0639\u062F\u062F \u0642\u06CC\u0645\u062A\u0650 \u0631\u0648\u0632 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F\u061B \u0628\u0646\u0627\u0628\u0631\u0627\u06CC\u0646 \u067E\u0627\u0633\u062E \u0642\u0627\u0628\u0644\u200C\u0627\u0633\u062A\u0646\u0627\u062F\u06CC \u0646\u062F\u0627\u0631\u0645. \u0628\u0631\u0627\u06CC \u0642\u06CC\u0645\u062A \u0631\u0648\u0632 \u0628\u0627\u06CC\u062F \u0645\u0646\u0628\u0639 \u062F\u0627\u0631\u0627\u06CC \u062C\u062F\u0648\u0644 \u0642\u06CC\u0645\u062A \u06CC\u0627 \u06AF\u0632\u0627\u0631\u0634 \u0631\u0648\u0632\u0627\u0646\u0647 \u0628\u0631\u0631\u0633\u06CC \u0634\u0648\u062F.";
  return { ...base, messages: [{ role: "user", content: prompt }], prompt, completion };
}
__name(draftTrainPair, "draftTrainPair");
function hasPriceLike(text) {
  return /قیمت\s*:?\s*[\d۰-۹]|[\d۰-۹][\d۰-۹.,]*\s*(?:تومان|ریال|توم)/i.test(String(text || ""));
}
__name(hasPriceLike, "hasPriceLike");
function pickEvidenceLine(text) {
  const lines = String(text || "").split("\n").map((l) => l.trim()).filter((l) => l.length > 12 && /\d/.test(l) && /قیمت|تومان|ریال|تن|کیلو|kg|price/i.test(l));
  if (!lines.length) return null;
  const line = lines.sort((a, b) => b.length - a.length)[0].slice(0, 320);
  const topicMatch = line.match(/(میلگرد|ورق|تیرآهن|پروفیل|لوله|شمش|ضایعات|مس|برنج|آلومینیوم|استیل)/i);
  return { topic: topicMatch ? topicMatch[0] : "\u06A9\u0627\u0644\u0627", text: line };
}
__name(pickEvidenceLine, "pickEvidenceLine");

// src/pipeline.js
init_db();
init_util();
var MIN_READY_QUALITY = 0.34;
function processRawDoc(raw, { maxDocChars = 16e3, now = Date.now(), near = [], dedupThreshold = 0.72, keepContact = false } = {}) {
  const signals = typeof raw.signals === "string" ? JSON.parse(raw.signals || "{}") : raw.signals || {};
  const prepared = prepareText(raw.text, { maxChars: maxDocChars });
  const scrubbed = scrub(prepared.text, { keepContact });
  const hasTable = Boolean(signals.has_table);
  const cls = classifyDoc(scrubbed.text, { hasTable, host: raw.host });
  const quality = qualityScore({ text: scrubbed.text, classification: cls, hasTable, title: raw.title, url: raw.url });
  const sig = signature(scrubbed.text);
  const hash = SHA(SCRUB_PREFIX + scrubbed.text);
  let dup = null;
  let nearDup = null;
  for (const row of near) {
    if (row.content_hash && row.content_hash === hash) {
      dup = { kind: "exact", doc_id: row.id || row.doc_id, via: "content_hash" };
      break;
    }
    const sim = sigSimilarity(sig, row.sig);
    if (sim >= dedupThreshold) {
      nearDup = { kind: "near", doc_id: row.id || row.doc_id, sim: +sim.toFixed(3), via: `minhash8>=${dedupThreshold}` };
      break;
    }
  }
  let status = "ready";
  let rejectReason = "";
  if (!cls.industrial) {
    status = "rejected";
    rejectReason = "\u0628\u0647 \u0647\u06CC\u0686 \u0647\u062F\u0641 \u0635\u0646\u0639\u062A\u06CC \u0645\u0631\u062A\u0628\u0637 \u0646\u0628\u0648\u062F (\u0628\u062F\u0648\u0646 \u0648\u0627\u0698\u06AF\u0627\u0646 \u06A9\u0627\u0644\u0627/\u0645\u0639\u0627\u0645\u0644\u0647)";
  } else if (dup) {
    status = "duplicate";
    rejectReason = `\u062A\u06A9\u0631\u0627\u0631\u06CC \u062F\u0642\u06CC\u0642 \u0628\u0627 \u0631\u062F\u06CC\u0641 #${dup.doc_id}`;
  } else if (nearDup) {
    status = "duplicate";
    rejectReason = `\u0634\u0628\u0647\u200C\u062A\u06A9\u0631\u0627\u0631\u06CC \u0628\u0627 \u0631\u062F\u06CC\u0641 #${nearDup.doc_id} (\u0634\u0628\u0627\u0647\u062A ${nearDup.sim})`;
  } else if (quality.score < MIN_READY_QUALITY) {
    status = "rejected";
    rejectReason = `\u06A9\u06CC\u0641\u06CC\u062A ${quality.score} \u0632\u06CC\u0631 \u0622\u0633\u062A\u0627\u0646\u0647\u0654 ${MIN_READY_QUALITY}`;
  }
  return {
    doc_key: raw.doc_key || docKeyOf(raw.source_key, raw.url, new Date(now).toISOString().slice(0, 10)),
    status,
    reject_reason: rejectReason,
    category: cls.category,
    subcategory: cls.subcategory,
    lang: cls.lang,
    quality: quality.score,
    sig,
    content_hash: hash,
    dup_of: dup?.doc_id ?? nearDup?.doc_id ?? null,
    published_hint: raw.published_hint || "",
    text: scrubbed.text,
    text_len: scrubbed.text.length,
    signals: {
      ...signals,
      dropped_boilerplate_lines: prepared.droppedLines,
      truncated: prepared.truncated,
      scrub: scrubbed.removed,
      scrubbed: scrubbed.removedAny,
      categories: cls.scores,
      evidence: { goods: cls.evidence.goods, trade_hits: cls.evidence.tradeHits, score: +cls.evidence.score.toFixed(2) },
      quality_parts: quality.parts,
      duplicate: dup || nearDup || null,
      schema_version: SCHEMA_VERSION
    }
  };
}
__name(processRawDoc, "processRawDoc");
var SCRUB_PREFIX = "q1:";
async function runRagSlice(env, { now = Date.now(), maxDocs = 3 } = {}) {
  const out = { processed: 0, ready: 0, duplicate: 0, rejected: 0, chunks: 0, notes: [] };
  const rows = (await env.DB.prepare(`SELECT * FROM docs WHERE status = 'raw' ORDER BY id ASC LIMIT ?1`).bind(maxDocs).all()).results || [];
  if (!rows.length) return { ...out, idle: true };
  const maxDocChars = clampInt(env?.MAX_DOC_CHARS, 2e3, 4e4, 16e3);
  const targetChars = clampInt(env?.CHUNK_TARGET_CHARS, 300, 3e3, 900);
  const overlapChars = clampInt(env?.CHUNK_OVERLAP_CHARS, 0, 600, 140);
  const minChars = clampInt(env?.CHUNK_MIN_CHARS, 60, 800, 200);
  const maxChunks = clampInt(env?.MAX_CHUNKS_PER_DOC, 1, 60, 20);
  const dedupWindow = clampInt(env?.DEDUP_WINDOW, 60, 2e3, 600);
  const dedupThreshold = Math.min(0.98, Math.max(0.4, Number(env?.DEDUP_MIN_SIMILARITY) || 0.72));
  for (const rawRow of rows) {
    const raw = { ...rawRow, signals: parseJsonSafe(rawRow.signals, {}) };
    let near = [];
    try {
      near = await recentSignatures(env, { window: dedupWindow, target: raw.target || "", before: raw.id });
    } catch {
      near = [];
    }
    const processed = processRawDoc(raw, { maxDocChars, now, near, dedupThreshold });
    await env.DB.prepare(
      `UPDATE docs SET text = ?2, text_len = ?3, content_hash = ?4, sig = ?5, dup_of = ?6,
       quality = ?7, signals = ?8, category = ?9, subcategory = ?10, lang = ?11,
       status = ?12, reject_reason = ?13, updated_at = ?14
       WHERE id = ?1`
    ).bind(
      raw.id,
      processed.text,
      processed.text_len,
      processed.content_hash,
      processed.sig,
      processed.dup_of,
      processed.quality,
      JSON.stringify(processed.signals),
      processed.category,
      processed.subcategory,
      processed.lang,
      processed.status,
      processed.reject_reason,
      now
    ).run();
    out.processed++;
    if (processed.status === "duplicate") {
      out.duplicate++;
      await bumpMany(env, { docs_duplicate: processed.dup_of ? 0 : 1, docs_near_duplicate: processed.dup_of ? 1 : 0 }, now);
      continue;
    }
    if (processed.status === "rejected") {
      out.rejected++;
      await bumpMany(
        env,
        { docs_rejected_low_quality: /کیفیت/.test(processed.reject_reason) ? 1 : 0, docs_off_target: /مرتبط/.test(processed.reject_reason) ? 1 : 0 },
        now
      );
      continue;
    }
    const pieces = chunkText(processed.text, { targetChars, overlapChars, minChars, maxChunks });
    const docForRecord = {
      id: raw.id,
      source_key: raw.source_key,
      url: raw.url,
      host: raw.host,
      target: raw.target,
      category: processed.category,
      subcategory: processed.subcategory,
      title: raw.title,
      lang: processed.lang,
      quality: processed.quality,
      published_hint: processed.published_hint,
      has_table: raw.signals?.has_table,
      city: raw.signals?.city,
      site_name: "",
      fetched_at: raw.fetched_at || now
    };
    const records = pieces.map((c) => {
      const rec = chunkRecord(docForRecord, c);
      return {
        ...rec,
        chunk_key: `${raw.id}:${c.idx}`,
        created_at: now,
        meta: { ...rec.meta, doc_key: processed.doc_key, categories_allowed: CATEGORIES.length }
      };
    });
    if (records.length) {
      const written = await insertChunks(env, records);
      out.chunks += written || records.length;
    }
    await env.DB.prepare(`UPDATE docs SET chunk_count = ?2, updated_at = ?3 WHERE id = ?1`).bind(raw.id, records.length, now).run();
    await env.DB.prepare(`UPDATE sources SET docs_ready = docs_ready + 1 WHERE key = ?1`).bind(raw.source_key).run();
    out.ready++;
    await bumpMany(env, { docs_ready: 1, chunks_written: records.length }, now);
  }
  const state2 = await getState(env);
  state2.last_tick_at = now;
  state2.last_tick_summary = `\u067E\u0631\u062F\u0627\u0632\u0634 ${out.processed} \u0631\u062F\u06CC\u0641 \u2022 ${out.ready} \u0622\u0645\u0627\u062F\u0647 \u2022 ${out.duplicate} \u062A\u06A9\u0631\u0627\u0631\u06CC \u2022 ${out.chunks} \u0686\u0627\u0646\u06A9`;
  await setState(env, state2, now);
  return out;
}
__name(runRagSlice, "runRagSlice");

// src/export.js
init_db();
init_finder();
init_util();
function pubText(v, max = 300) {
  return String(scrub(oneLine(stripMarkup(v || ""))).text || "").slice(0, max);
}
__name(pubText, "pubText");
function pubBlock(v, max = 4e4) {
  return String(scrub(stripMarkup(v || "")).text || "").slice(0, max);
}
__name(pubBlock, "pubBlock");
var EXPORT_LAYERS = ["raw", "clean", "rag", "train"];
async function dueUpload(env, { now = Date.now() } = {}) {
  const cfg = await getConfig(env);
  if (cfg.export_enabled === false) return { due: false, reason: "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644" };
  const state2 = await getState(env);
  const next = state2.next_upload_at ?? 0;
  const ready = await env.DB.prepare(`SELECT COUNT(*) AS c FROM docs WHERE status = 'ready' AND batch_id = 0`).first();
  const c = Number(ready?.c || 0);
  if (!c) return { due: false, reason: "\u0631\u062F\u06CC\u0641 \u0622\u0645\u0627\u062F\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0627\u0631\u0633\u0627\u0644 \u0646\u06CC\u0633\u062A", ready: 0 };
  if (!next) {
    return { due: true, reason: "\u0631\u0633\u06CC\u062F\u0647 (\u0627\u0648\u0644\u06CC\u0646 \u0628\u0633\u062A\u0647 \u2014 \u0631\u06CC\u062A\u0645 \u0628\u0639\u062F \u0627\u0632 \u0627\u0648\u0644\u06CC\u0646 \u062A\u0623\u06CC\u06CC\u062F \u0634\u0631\u0648\u0639 \u0645\u06CC\u200C\u0634\u0648\u062F)", ready: c, next_upload_at: 0 };
  }
  return { due: now >= next, reason: now >= next ? "\u0631\u0633\u06CC\u062F\u0647" : `${Math.ceil((next - now) / 6e4)} \u062F\u0642\u06CC\u0642\u0647 \u062A\u0627 \u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0628\u0639\u062F\u06CC`, ready: c, next_upload_at: next };
}
__name(dueUpload, "dueUpload");
async function packBatch(env, { now = Date.now(), maxRows = 500, layers = EXPORT_LAYERS.join(",") } = {}) {
  const open = await env.DB.prepare(`SELECT * FROM export_batches WHERE status = 'open' ORDER BY id DESC LIMIT 1`).first();
  if (open) {
    const stats2 = await batchStats(env, open.id);
    return { batch: { ...open, ...stats2 }, reused: true };
  }
  const rows = (await env.DB.prepare(
    `SELECT id, text_len FROM docs WHERE status = 'ready' AND batch_id = 0 ORDER BY id ASC LIMIT ?1`
  ).bind(maxRows).all()).results || [];
  if (!rows.length) return { batch: null, reason: "\u0686\u06CC\u0632\u06CC \u0628\u0631\u0627\u06CC \u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0646\u06CC\u0633\u062A" };
  const ids = rows.map((r) => Number(r.id)).filter(Number.isFinite);
  const idList = ids.join(",");
  await env.DB.prepare(`INSERT INTO export_batches (status, records, docs_rows, chunks_rows, bytes, layers, created_at)
                        VALUES ('open', 0, 0, 0, 0, ?1, ?2)`).bind(layers, now).run();
  const inserted = await env.DB.prepare(`SELECT id FROM export_batches WHERE status = 'open' ORDER BY id DESC LIMIT 1`).first();
  const batchId = Number(inserted?.id || 0);
  await env.DB.prepare(`UPDATE docs SET batch_id = ?1 WHERE id IN (${idList})`).bind(batchId).run();
  await env.DB.prepare(`UPDATE chunks SET batch_id = ?1 WHERE doc_id IN (${idList})`).bind(batchId).run();
  const stats = await batchStats(env, batchId);
  await env.DB.prepare(
    `UPDATE export_batches SET records = ?2, docs_rows = ?3, chunks_rows = ?4, bytes = ?5, packed_at = ?6 WHERE id = ?1`
  ).bind(batchId, 0, stats.docs_rows, stats.chunks_rows, stats.bytes, now).run();
  await bumpMany(env, { export_batches_open: 1 }, now);
  const state2 = await getState(env);
  state2.phase = "packing";
  state2.last_tick_summary = `\u0628\u0633\u062A\u0647 #${batchId} \u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0634\u062F: ${stats.docs_rows} \u0631\u062F\u06CC\u0641\u060C ${stats.chunks_rows} \u0686\u0627\u0646\u06A9`;
  await setState(env, state2, now);
  return { batch: { id: batchId, status: "open", created_at: now, ...stats }, reused: false };
}
__name(packBatch, "packBatch");
async function batchStats(env, batchId) {
  const [docsRow, chunkRow, docsBytes, chunkBytes] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS c FROM docs WHERE batch_id = ?1`).bind(batchId).first(),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM chunks WHERE batch_id = ?1`).bind(batchId).first(),
    env.DB.prepare(`SELECT COALESCE(SUM(LENGTH(text)), 0) AS b FROM docs WHERE batch_id = ?1`).bind(batchId).first(),
    env.DB.prepare(`SELECT COALESCE(SUM(LENGTH(text)), 0) AS b FROM chunks WHERE batch_id = ?1`).bind(batchId).first()
  ]);
  const docsRows = Number(docsRow?.c || 0);
  const chunksRows = Number(chunkRow?.c || 0);
  const bytes = Number(docsBytes?.b || 0) + Number(chunkBytes?.b || 0);
  return { docs_rows: docsRows, chunks_rows: chunksRows, records: docsRows * 2 + chunksRows, bytes };
}
__name(batchStats, "batchStats");
function envelope(d, id) {
  const iso = /* @__PURE__ */ __name((v) => v ? new Date(Number(v)).toISOString() : null, "iso");
  return {
    id,
    scanned_at: iso(d.fetched_at),
    updated_at: iso(d.updated_at || d.fetched_at),
    source: d.source_key || "",
    target: d.target || "",
    category: d.category || "other",
    schema_version: SCHEMA_VERSION,
    validation_status: "format_validated",
    validated_by: "pipeline:auto"
  };
}
__name(envelope, "envelope");
function docRawRecord(d) {
  const head = pubText(d.raw_head || "", 1200);
  return {
    ...envelope({ ...d, category: d.category }, d.doc_key),
    record_type: "raw",
    doc_id: d.id,
    source_key: d.source_key,
    url: pubText(d.url, 400),
    host: d.host,
    target: d.target,
    title: pubText(d.title),
    raw_head: head,
    raw_len: Number(d.raw_len || 0),
    fetched_at: d.fetched_at ? new Date(Number(d.fetched_at)).toISOString() : null,
    pii_redacted: true,
    note: "\u0628\u0631\u062F\u0627\u0634\u062A \u062E\u0627\u0645\u061B \u062A\u0646\u0647\u0627 \u062A\u0645\u0627\u0633\u200C\u0647\u0627/\u06A9\u0644\u06CC\u062F\u0647\u0627 \u062D\u0630\u0641 \u0634\u062F\u0647\u200C\u0627\u0646\u062F. \u0645\u062A\u0646 \u06A9\u0627\u0645\u0644 \u0646\u06AF\u0647 \u062F\u0627\u0634\u062A\u0647 \u0646\u0645\u06CC\u200C\u0634\u0648\u062F (\u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 \u0635\u0641 \u0627\u0633\u062A\u060C \u0646\u0647 \u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC)"
  };
}
__name(docRawRecord, "docRawRecord");
function docCleanRecord(d, labels) {
  let signals = {};
  try {
    signals = JSON.parse(d.signals || "{}");
  } catch {
    signals = {};
  }
  const label = labels?.get(Number(d.id));
  return {
    ...envelope(d, d.doc_key),
    record_type: "clean",
    validated_by: label ? `human:${label.reviewer || "reviewer"}` : "pipeline:auto",
    validation_status: label ? "human_verified" : "format_validated",
    doc_id: d.id,
    source_key: d.source_key,
    url: d.url,
    host: d.host,
    target: d.target,
    category: label?.category || d.category,
    subcategory: label?.subcategory || d.subcategory,
    category_auto: d.category,
    label_status: label ? "verified" : "auto_draft",
    reviewer: label?.reviewer || "",
    lang: d.lang,
    quality: Number(d.quality || 0),
    published_hint: d.published_hint || "",
    chars: Number(d.text_len || 0),
    text: pubBlock(d.text),
    title: pubText(d.title),
    dedupe: { content_hash: d.content_hash, minhash_sig: d.sig, dup_of: d.dup_of ?? null },
    signals: {
      has_table: signals.has_table ?? false,
      city: signals.city || "",
      evidence: signals.evidence || {},
      scrubbed: signals.scrub && Object.values(signals.scrub).some((n) => Number(n) > 0) ? true : Boolean(signals.scrubbed),
      dropped_boilerplate_lines: signals.dropped_boilerplate_lines || 0
    },
    provenance: {
      origin: signals.origin || "",
      provider: signals.provider || "",
      discovered_via: signals.kind || "",
      harvested_at: d.fetched_at ? new Date(Number(d.fetched_at)).toISOString() : null
    }
  };
}
__name(docCleanRecord, "docCleanRecord");
function chunkLine(c) {
  let meta = {};
  try {
    meta = JSON.parse(c.meta || "{}");
  } catch {
    meta = {};
  }
  return {
    ...envelope({ ...c, fetched_at: c.created_at, updated_at: c.created_at }, c.chunk_key),
    record_type: "rag",
    chunk_key: c.chunk_key,
    doc_id: c.doc_id,
    url: pubText(c.url, 400),
    host: c.host || "",
    target: c.target,
    category: c.category,
    subcategory: c.subcategory,
    title: pubText(c.title),
    lang: c.lang,
    idx: Number(c.idx),
    n_chunks: Number(c.n_chunks),
    chars: Number(c.chars),
    est_tokens: Number(c.est_tokens),
    overlap_chars: Number(c.overlap_chars),
    offset: Number(c.offset),
    quality: Number(c.quality || 0),
    text: pubBlock(c.text, 8e3),
    embedding: null,
    meta
  };
}
__name(chunkLine, "chunkLine");
async function batchPayload(env, batchId, { offset = 0, limit = 300, includeTrain = true, now = Date.now() } = {}) {
  const batch = await env.DB.prepare(`SELECT * FROM export_batches WHERE id = ?1`).bind(batchId).first();
  if (!batch) return { error: "batch not found", status: 404 };
  const pageSize = clampInt(limit, 10, 1e3, 300);
  const docs = (await env.DB.prepare(
    `SELECT * FROM docs WHERE batch_id = ?1 AND id > ?2 AND status = 'ready' ORDER BY id ASC LIMIT ?3`
  ).bind(batchId, offset, pageSize).all()).results || [];
  const lines = [];
  const ids = docs.map((d) => Number(d.id)).filter(Boolean);
  const labels = /* @__PURE__ */ new Map();
  if (ids.length) {
    const labelRows = (await env.DB.prepare(`SELECT * FROM labels WHERE doc_id IN (${ids.join(",")})`).all()).results || [];
    for (const l of labelRows) labels.set(Number(l.doc_id), l);
  }
  let chunks = [];
  if (ids.length) {
    chunks = (await env.DB.prepare(
      `SELECT * FROM chunks WHERE batch_id = ?1 AND doc_id IN (${ids.join(",")}) ORDER BY doc_id ASC, idx ASC LIMIT 4000`
    ).bind(batchId).all()).results || [];
  }
  const chunksByDoc = /* @__PURE__ */ new Map();
  for (const c of chunks) {
    const k = Number(c.doc_id);
    if (!chunksByDoc.has(k)) chunksByDoc.set(k, []);
    chunksByDoc.get(k).push(c);
  }
  for (const d of docs) {
    lines.push(docRawRecord(d));
    lines.push(docCleanRecord(d, labels));
    if (includeTrain) {
      const label = labels.get(Number(d.id));
      const docChunks = chunksByDoc.get(Number(d.id)) || [];
      const seedChunk = docChunks[0] || { idx: 0, text: String(d.text || "").slice(0, 1400) };
      const docForPair = {
        ...d,
        url: pubText(d.url, 400),
        title: pubText(d.title),
        category: label?.category || d.category,
        has_table: 0
      };
      for (const task of [TASK_CLASSIFY, TASK_GROUNDED_QA, TASK_UNCERTAINTY]) {
        const pair = draftTrainPair(docForPair, { ...seedChunk, text: pubBlock(seedChunk.text, 1600) }, {
          task,
          labelStatus: label ? "verified" : "auto_draft"
        });
        if (pair) {
          lines.push({
            ...envelope(d, `${d.doc_key}#train:${pair.task}`),
            ...pair,
            record_type: "train",
            source_chunk_idx: seedChunk.idx ?? 0,
            validation_status: label ? "human_verified" : "auto_draft"
          });
        }
      }
    }
  }
  for (const c of chunks) lines.push(chunkLine(c));
  const chunkCursor = chunks.length;
  const lastId = docs.length ? Number(docs[docs.length - 1].id) : offset;
  const done = docs.length < pageSize;
  const stats = await batchStats(env, batchId);
  const manifest = {
    record_type: "batch_meta",
    schema_version: SCHEMA_VERSION,
    batch_id: Number(batchId),
    status: batch.status,
    layers: String(batch.layers || "").split(","),
    docs_total: stats.docs_rows,
    chunks_total: stats.chunks_rows,
    bytes: stats.bytes,
    offset,
    returned_docs: docs.length,
    returned_chunks: chunkCursor,
    next_offset: done ? null : lastId,
    done,
    generated_at: new Date(now).toISOString(),
    contact_redaction: "publication",
    counters: await loadCounters(env)
  };
  return { lines, manifest, stats, batch, next_offset: manifest.next_offset, done };
}
__name(batchPayload, "batchPayload");
async function markUploaded(env, batchId, { records = 0, bytes = 0, sha256 = "", note = "", now = Date.now() } = {}) {
  await env.DB.prepare(
    `UPDATE export_batches SET status = 'uploaded', uploaded_at = ?2, records = ?3, bytes = ?4, sha256 = ?5, note = ?6 WHERE id = ?1`
  ).bind(batchId, now, records, bytes, sha256, note).run();
  return { ok: true, batch_id: Number(batchId), status: "uploaded" };
}
__name(markUploaded, "markUploaded");
async function ackBatch(env, batchId, { now = Date.now(), purge = true } = {}) {
  const batch = await env.DB.prepare(`SELECT * FROM export_batches WHERE id = ?1`).bind(batchId).first();
  if (!batch) return { ok: false, error: "batch not found" };
  if (batch.status === "acked") return { ok: true, already: true, batch_id: Number(batchId) };
  const cfg = await getConfig(env);
  let purged = 0;
  if (purge) {
    const [cRows, dRows] = [
      await env.DB.prepare(`SELECT COUNT(*) AS c FROM chunks WHERE batch_id = ?1`).bind(batchId).first(),
      await env.DB.prepare(`SELECT COUNT(*) AS c FROM docs WHERE batch_id = ?1`).bind(batchId).first()
    ];
    await env.DB.prepare(`DELETE FROM chunks WHERE batch_id = ?1`).bind(batchId).run();
    await env.DB.prepare(`DELETE FROM docs WHERE batch_id = ?1`).bind(batchId).run();
    purged = Number(cRows?.c || 0) + Number(dRows?.c || 0);
    await env.DB.prepare(`DELETE FROM labels WHERE doc_id NOT IN (SELECT id FROM docs)`).run().catch(() => {
    });
  }
  await env.DB.prepare(
    `UPDATE export_batches SET status = 'acked', acked_at = ?2, purged_rows = ?3 WHERE id = ?1`
  ).bind(batchId, now, purged).run();
  const wasReported = String(batch.status || "") === "uploaded";
  await bumpMany(
    env,
    {
      export_batches_uploaded: wasReported ? 1 : 0,
      // شمارنده فقط چیزی را می‌نویسد که آپلودر واقعاً دیده است (markUploaded)؛
      // تخمین تعداد رکورد از روی شمار ردیف‌های D1 «مشاهده» نیست و ساخته نمی‌شود.
      // قاعدهٔ یکی برای همهٔ شمارنده‌های آپلود: فقط آنچه آپلودر در markUploaded
      // گزارش کرده شمرده می‌شود؛ ack یک بستهٔ گزارش‌نشده داده نمی‌سازد.
      records_uploaded: wasReported ? Number(batch.records || 0) : 0,
      rows_purged_after_upload: purged,
      uploads_bytes: wasReported ? Number(batch.bytes || 0) : 0
    },
    now
  );
  const state2 = await getState(env);
  state2.last_upload_at = now;
  state2.next_upload_at = now + (cfg.upload_hours || 24) * 36e5;
  state2.phase = "search";
  state2.last_tick_summary = `\u0628\u0633\u062A\u0647 #${batchId} \u062A\u0623\u06CC\u06CC\u062F \u0648 payload \u067E\u0627\u06A9 \u0634\u062F (${purged} \u0631\u062F\u06CC\u0641) \u2022 \u0634\u0645\u0627\u0631\u0646\u062F\u0647\u200C\u0647\u0627 \u0645\u062D\u0641\u0648\u0638`;
  await setState(env, state2, now);
  return {
    ok: true,
    batch_id: Number(batchId),
    purged_rows: purged,
    records: wasReported ? Number(batch.records || 0) : 0,
    reported: wasReported,
    note: wasReported ? "" : "\u0628\u0633\u062A\u0647 \u0628\u062F\u0648\u0646 markUploaded \u062A\u0623\u06CC\u06CC\u062F \u0634\u062F\u061B \u0634\u0645\u0627\u0631\u0646\u062F\u0647\u200C\u0647\u0627\u06CC \u0622\u067E\u0644\u0648\u062F \u0627\u0641\u0632\u0627\u06CC\u0634 \u0646\u06CC\u0627\u0641\u062A\u0646\u062F",
    counters_intact: true
  };
}
__name(ackBatch, "ackBatch");
async function failBatch(env, batchId, { note = "\u0622\u067E\u0644\u0648\u062F \u0646\u0627\u0645\u0648\u0641\u0642", now = Date.now() } = {}) {
  await env.DB.prepare(`UPDATE export_batches SET status = 'failed', note = ?2 WHERE id = ?1`).bind(batchId, note).run();
  await env.DB.prepare(`UPDATE docs SET batch_id = 0 WHERE batch_id = ?1 AND status = 'ready'`).bind(batchId).run();
  await env.DB.prepare(`UPDATE chunks SET batch_id = 0 WHERE batch_id = ?1`).bind(batchId).run();
  await bumpMany(env, { export_batches_failed: 1 }, now);
  return { ok: true, batch_id: Number(batchId), reopened: true };
}
__name(failBatch, "failBatch");
async function listBatches(env, { limit = 20 } = {}) {
  const rows = (await env.DB.prepare(`SELECT * FROM export_batches ORDER BY id DESC LIMIT ?1`).bind(clampInt(limit, 1, 100, 20)).all()).results || [];
  return rows.map((r) => ({
    ...r,
    created_at_iso: r.created_at ? new Date(Number(r.created_at)).toISOString() : null,
    acked_at_iso: r.acked_at ? new Date(Number(r.acked_at)).toISOString() : null
  }));
}
__name(listBatches, "listBatches");
async function notifyUploader(env, { batchId, now = Date.now() } = {}) {
  const url = env.UPLOAD_WEBHOOK_URL;
  if (!url) return { sent: false, reason: "UPLOAD_WEBHOOK_URL \u062A\u0646\u0638\u06CC\u0645 \u0646\u0634\u062F\u0647" };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batch_id: batchId, at: new Date(now).toISOString() })
    });
    return { sent: res.ok, status: res.status };
  } catch (err) {
    return { sent: false, error: String(err?.message || err).slice(0, 120) };
  }
}
__name(notifyUploader, "notifyUploader");
async function uploadCadence(env) {
  const cfg = await getConfig(env);
  const state2 = await getState(env);
  return {
    upload_hours: cfg.upload_hours,
    auto_enabled: cfg.export_enabled !== false,
    next_upload_at: state2.next_upload_at ?? null,
    last_upload_at: state2.last_upload_at ?? null
  };
}
__name(uploadCadence, "uploadCadence");

// src/tick.js
init_usage();

// src/limits.js
init_db();
function clampEnvInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}
__name(clampEnvInt, "clampEnvInt");

// src/tick.js
init_finder();
var TICK_PHASES = ["discover", "harvest", "rag", "pack"];
async function runTick(env, { now = Date.now(), forceTrigger = false, fetchFn = timedFetch, onlyPhase = null, maxPagesOverride = null } = {}) {
  const cfg = await getConfig(env);
  const state2 = await getState(env);
  const startedAt = Date.now();
  const budgetMs = Math.max(5e3, Number(env?.TICK_BUDGET_MS) || 12e4);
  const timeLeft = /* @__PURE__ */ __name(() => budgetMs - (Date.now() - startedAt), "timeLeft");
  const cap = clampEnvInt(env?.MAX_SUBREQUESTS_PER_TICK, 6, 40, 26);
  const budget = { used: 0, cap };
  const dueScan = cfg.auto_enabled !== false && now >= (state2.next_scan_at || 0);
  const dueUploadInfo = await dueUpload(env, { now });
  if (!forceTrigger && !onlyPhase) {
    const [pendingTask, pendingVerify, pendingRaw, pendingHarvest] = await Promise.all([
      env.DB.prepare(`SELECT 1 AS ok FROM search_tasks WHERE status = 'pending' LIMIT 1`).first(),
      env.DB.prepare(`SELECT 1 AS ok FROM sources WHERE state = 'new' AND next_retry_at <= ?1 LIMIT 1`).bind(now).first(),
      env.DB.prepare(`SELECT 1 AS ok FROM docs WHERE status = 'raw' LIMIT 1`).first(),
      env.DB.prepare(`SELECT 1 AS ok FROM sources WHERE state = 'ok' AND readable = 1 AND next_harvest_at <= ?1 LIMIT 1`).bind(now).first()
    ]);
    const work = Boolean(pendingTask || pendingVerify || pendingRaw || pendingHarvest) || state2.active || dueUploadInfo.due || dueScan;
    if (!work) {
      const light = { ...state2, last_tick_at: now };
      await setState(env, light, now);
      return {
        idle: true,
        active: false,
        next_scan_at: state2.next_scan_at,
        next_upload_at: state2.next_upload_at,
        ms: Date.now() - startedAt
      };
    }
  }
  let guard = await checkFreeTierGuards(env, { now });
  if (guard.blocked && guard.blocked_by === "d1_storage" && cfg.auto_prune_enabled !== false) {
    await env.DB.prepare(`DELETE FROM sources WHERE state IN ('rejected', 'unreachable')`).run();
    await purgeSources(env, { mode: "older", months: cfg.retention_months, now });
    await refreshUsage(env, { now, force: true });
    guard = await checkFreeTierGuards(env, { now, maxAgeMs: 0 });
  }
  if (guard.blocked && !forceTrigger) {
    const s = await getState(env);
    s.last_tick_at = now;
    s.last_tick_summary = guard.reason;
    s.last_error = guard.reason;
    await setState(env, s, now);
    return { idle: true, budget_paused: true, guard_blocked: true, blocked_by: guard.blocked_by, reason: guard.reason, guards: guard.guards };
  }
  const summary = { phases: {}, subrequests: 0, guard: guard.overall };
  const wantDiscover = !onlyPhase || onlyPhase === "discover";
  const hasPendingTasks = await env.DB.prepare(`SELECT 1 AS ok FROM search_tasks WHERE status = 'pending' LIMIT 1`).first();
  if (wantDiscover && timeLeft() > 15e3 && (forceTrigger || dueScan || state2.active || hasPendingTasks)) {
    if (!hasPendingTasks && !state2.active && (forceTrigger || dueScan)) {
      const started = await startCycle(env, { now, force: forceTrigger });
      summary.phases.cycle = { queued: started.queued, targets: started.targets, cycle_id: started.cycleId };
    }
    const maxSearches = clampEnvInt(env?.SEARCH_QUERIES_PER_TICK, 1, 6, 3);
    const maxVerifies = clampEnvInt(env?.VERIFIES_PER_TICK, 1, 12, 5);
    const d = await runDiscoverySlice(env, {
      now,
      fetchFn,
      maxSearches,
      maxVerifies,
      subrequests: budget
    });
    summary.phases.discover = d;
  }
  if ((!onlyPhase || onlyPhase === "harvest") && cfg.harvest_enabled !== false && timeLeft() > 12e3) {
    const backlog = Number(guard.usage?.pending_docs || 0);
    const backlogCap = Math.max(200, Number(env?.MAX_PENDING_DOCS) || 4e3);
    if (backlog >= backlogCap) {
      summary.phases.harvest = { skipped: true, reason: `\u067E\u0634\u062A\u200C\u067E\u0627\u06CC ${backlog} \u0631\u062F\u06CC\u0641 \u0628\u0647 \u0633\u0642\u0641 ${backlogCap} \u0631\u0633\u06CC\u062F \u2014 \u0622\u067E\u0644\u0648\u062F \u0631\u0627 \u062C\u0644\u0648 \u0628\u06CC\u0646\u062F\u0627\u0632\u06CC\u062F` };
    } else {
      const maxPages = maxPagesOverride ?? clampEnvInt(env?.HARVEST_PER_TICK, 1, 10, 3);
      summary.phases.harvest = await runHarvestSlice(env, { now, fetchFn, maxPages, subrequests: budget });
    }
  }
  if ((!onlyPhase || onlyPhase === "rag") && cfg.rag_enabled !== false && timeLeft() > 6e3) {
    summary.phases.rag = await runRagSlice(env, { now, maxDocs: clampEnvInt(env?.RAG_DOCS_PER_TICK, 1, 12, 3) });
  }
  if ((!onlyPhase || onlyPhase === "pack") && cfg.export_enabled !== false && (dueUploadInfo.due || onlyPhase === "pack" || forceTrigger === "pack")) {
    const packed = await packBatch(env, {
      now,
      maxRows: clampEnvInt(env?.EXPORT_ROWS_PER_BATCH, 50, 2e3, 500)
    });
    summary.phases.pack = packed.batch ? { batch_id: packed.batch.id, docs: packed.batch.docs_rows, chunks: packed.batch.chunks_rows, bytes: packed.batch.bytes, reused: packed.reused } : { skipped: true, reason: packed.reason };
    if (packed.batch && !packed.reused) {
      summary.phases.pack.notify = await notifyUploader(env, { batchId: packed.batch.id, now });
    }
  }
  if (!onlyPhase && cfg.auto_prune_enabled !== false && now - (state2.last_prune_at || 0) > 7 * DAY_MS) {
    const pruned = await purgeSources(env, { mode: "older", months: cfg.retention_months, now });
    const s = await getState(env);
    s.last_prune_at = now;
    await setState(env, s, now);
    summary.phases.prune = { deleted: pruned.deleted, retention_months: pruned.retention_months };
    await bumpMany(env, {}, now);
  }
  summary.subrequests = budget.used;
  summary.wall_clock_ms = Date.now() - startedAt;
  summary.state = await getState(env);
  return summary;
}
__name(runTick, "runTick");

// src/api.js
init_db();
init_targets();
init_usage();

// src/preflight.js
init_db();
init_finder();
init_usage();

// src/access.js
init_db();
var PW_KEY = "panel:password";
var COOKIE = "qs_panel";
var SESSION_DAYS = 30;
var PBKDF2_MAX_ITER = 1e5;
var PBKDF2_MIN_ITER = 1e3;
var PBKDF2_ITER = 25e3;
function safeIters(v) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n <= 0) return PBKDF2_ITER;
  return Math.min(PBKDF2_MAX_ITER, Math.max(PBKDF2_MIN_ITER, n));
}
__name(safeIters, "safeIters");
var THROTTLE_MAX = 6;
var THROTTLE_WINDOW_S = 900;
async function storeGet(env, key) {
  if (env?.PANEL_KV?.get) {
    try {
      const v = await env.PANEL_KV.get(key);
      if (v != null) return v;
    } catch {
    }
  }
  return await getMeta(env, key.replace(":", "_"));
}
__name(storeGet, "storeGet");
function d1MirrorKey(key) {
  return String(key).replace(":", "_");
}
__name(d1MirrorKey, "d1MirrorKey");
async function storeSet(env, key, value, now = Date.now()) {
  if (env?.PANEL_KV?.put) {
    try {
      await env.PANEL_KV.put(key, value);
      return { where: "kv", kv: true };
    } catch {
    }
  }
  await setMeta(env, d1MirrorKey(key), value, now);
  return { where: "d1", kv: false };
}
__name(storeSet, "storeSet");
async function storeDelete(env, key) {
  if (env?.PANEL_KV?.delete) {
    try {
      await env.PANEL_KV.delete(key);
    } catch {
    }
  }
  await env.DB.prepare("DELETE FROM meta WHERE key = ?1").bind(d1MirrorKey(key)).run().catch(() => {
  });
}
__name(storeDelete, "storeDelete");
function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(toHex, "toHex");
function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
__name(fromHex, "fromHex");
function te(s) {
  return new TextEncoder().encode(s);
}
__name(te, "te");
function safeEqual(a, b) {
  const s = String(a || "");
  const t = String(b || "");
  if (s.length !== t.length) return false;
  let diff = 0;
  for (let i = 0; i < s.length; i++) diff |= s.charCodeAt(i) ^ t.charCodeAt(i);
  return diff === 0;
}
__name(safeEqual, "safeEqual");
async function pbkdf2(password, saltBytes, iters) {
  const key = await crypto.subtle.importKey("raw", te(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: iters, hash: "SHA-256" },
    key,
    256
  );
  return toHex(bits);
}
__name(pbkdf2, "pbkdf2");
var HAS_ARGON2 = typeof crypto !== "undefined" && typeof crypto.argon2?.hash === "function";
async function hashPassword(password, { iters = PBKDF2_ITER } = {}) {
  const pw = String(password ?? "");
  if (HAS_ARGON2) return await crypto.argon2.hash(pw);
  const it = safeIters(iters);
  const salt = crypto.getRandomValues(new Uint8Array(32));
  const hash = await pbkdf2(pw, salt, it);
  return `pbkdf2$${it}$${toHex(salt)}$${hash}`;
}
__name(hashPassword, "hashPassword");
async function verifyPasswordRecord(record, password) {
  if (!record) return false;
  const rec = String(record).trim();
  const pw = String(password ?? "");
  if (rec.startsWith("$argon2")) {
    if (!crypto.argon2?.verify) {
      const e = new Error("runtime \u0627\u06CC\u0646 \u0646\u0633\u062E\u0647 \u0627\u0632 crypto.argon2 \u0631\u0627 \u0646\u062F\u0627\u0631\u062F");
      e.code = "KDF_UNAVAILABLE";
      throw e;
    }
    try {
      return await crypto.argon2.verify(pw, rec);
    } catch (err) {
      const e = new Error(`argon2 verify \u0646\u0627\u0645\u0648\u0641\u0642: ${err?.message || err}`);
      e.code = "KDF_FAILED";
      throw e;
    }
  }
  const parts = rec.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iters = Number(parts[1]) || PBKDF2_ITER;
  if (iters > PBKDF2_MAX_ITER) {
    const e = new Error(
      `\u0631\u06A9\u0648\u0631\u062F\u0650 \u0631\u0645\u0632 \u0628\u0627 ${iters} \u062A\u06A9\u0631\u0627\u0631 \u0633\u0627\u062E\u062A\u0647 \u0634\u062F\u0647 \u06A9\u0647 \u0628\u0627\u0644\u0627\u06CC \u0633\u0642\u0641\u0650 runtime (${PBKDF2_MAX_ITER}) \u0627\u0633\u062A \u2014 \u0628\u0627 POST /api/access \u0631\u0645\u0632 \u0631\u0627 \u0627\u0632 \u0646\u0648 \u0628\u06AF\u0630\u0627\u0631\u06CC\u062F`
    );
    e.code = "KDF_ITERS_TOO_HIGH";
    throw e;
  }
  let got = "";
  try {
    got = await pbkdf2(pw, fromHex(parts[2]), iters);
  } catch (err) {
    const e = new Error(`pbkdf2 \u0646\u0627\u0645\u0648\u0641\u0642: ${err?.message || err}`);
    e.code = "KDF_FAILED";
    throw e;
  }
  return safeEqual(got, parts[3]);
}
__name(verifyPasswordRecord, "verifyPasswordRecord");
async function sessionKey(env) {
  const base = `${env?.ADMIN_TOKEN || "qscanner-no-admin-token"}|${env?.PANEL_GATE_VERSION || "v1"}`;
  const material = await crypto.subtle.importKey("raw", te(base), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return material;
}
__name(sessionKey, "sessionKey");
async function issueSession(env, { days = SESSION_DAYS } = {}) {
  const exp = Date.now() + Math.max(1, Number(days) || SESSION_DAYS) * 864e5;
  const sig = toHex(await crypto.subtle.sign("HMAC", await sessionKey(env), te(String(exp))));
  return `${exp}.${sig}`;
}
__name(issueSession, "issueSession");
async function verifySession(env, token) {
  if (!token || !String(token).includes(".")) return false;
  const [expStr, sig] = String(token).split(".", 2);
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  let want = "";
  try {
    want = toHex(await crypto.subtle.sign("HMAC", await sessionKey(env), te(expStr)));
  } catch {
    return false;
  }
  return safeEqual(want, sig);
}
__name(verifySession, "verifySession");
async function getPasswordRecord(env) {
  return await storeGet(env, PW_KEY);
}
__name(getPasswordRecord, "getPasswordRecord");
function recordHint(record) {
  const str = String(record || "");
  return str ? str.slice(0, 12) + "\u2026" : null;
}
__name(recordHint, "recordHint");
async function gateStatus(env) {
  const record = await storeGet(env, PW_KEY);
  return { enabled: Boolean(record), where: env?.PANEL_KV?.put ? "kv" : "d1" };
}
__name(gateStatus, "gateStatus");
async function setPanelPassword(env, password, now = Date.now()) {
  const pw = String(password ?? "");
  if (pw.length < 8) throw new Error("\u0631\u0645\u0632 \u0628\u0627\u06CC\u062F \u0644\u0627\u0627\u0642\u0644 \u06F8 \u0646\u0648\u06CC\u0633\u06CC \u0628\u0627\u0634\u062F");
  if (pw.length > 200) throw new Error("\u0631\u0645\u0632 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0628\u0644\u0646\u062F \u0627\u0633\u062A");
  const record = await hashPassword(pw);
  const loc = await storeSet(env, PW_KEY, record, now);
  return { ok: true, enabled: true, ...loc, hashed: recordHint(record) };
}
__name(setPanelPassword, "setPanelPassword");
async function clearPanelPassword(env) {
  await storeDelete(env, PW_KEY);
  return { ok: true, enabled: false };
}
__name(clearPanelPassword, "clearPanelPassword");
function sessionCookie(token, { maxAgeDays = SESSION_DAYS } = {}) {
  const age = Math.max(60, Math.round(Number(maxAgeDays) || SESSION_DAYS) * 86400);
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}`;
}
__name(sessionCookie, "sessionCookie");
function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
__name(clearCookie, "clearCookie");
function readSession(request) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === COOKIE) return rest.join("=");
  }
  return "";
}
__name(readSession, "readSession");
async function isAuthorizedRequest(request, env) {
  return await verifySession(env, readSession(request));
}
__name(isAuthorizedRequest, "isAuthorizedRequest");
function throttleKey(request) {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-real-ip") || "unknown";
  return `login_fail:${ip}`.slice(0, 120);
}
__name(throttleKey, "throttleKey");
async function loginThrottle(env, request) {
  const key = throttleKey(request);
  const raw = await storeGet(env, key);
  const now = Date.now();
  let n = 0;
  let at = 0;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      at = Number(parsed.at || 0);
      if (now - at < THROTTLE_WINDOW_S * 1e3) n = Number(parsed.n || 0);
    } catch {
      n = 0;
    }
  }
  return {
    blocked: n >= THROTTLE_MAX,
    attempts: n,
    limit: THROTTLE_MAX,
    window_s: THROTTLE_WINDOW_S,
    // زمانِ واقعی بازشدن: پنجرهٔ ۱۵دقیقه‌ای از آخرین تلاشِ ناموفق
    retry_after_s: at ? Math.max(1, THROTTLE_WINDOW_S - Math.floor((now - at) / 1e3)) : THROTTLE_WINDOW_S
  };
}
__name(loginThrottle, "loginThrottle");
async function noteFailedLogin(env, request) {
  const key = throttleKey(request);
  const now = Date.now();
  const prev = await storeGet(env, key);
  let n = 1;
  let at = now;
  try {
    const parsed = JSON.parse(prev || "{}");
    if (now - Number(parsed.at || 0) < THROTTLE_WINDOW_S * 1e3) {
      n = Number(parsed.n || 0) + 1;
      at = Number(parsed.at || 0) || now;
    }
  } catch {
  }
  const payload = JSON.stringify({ n, at });
  if (env?.PANEL_KV?.put) {
    try {
      await env.PANEL_KV.put(key, payload, { expirationTtl: THROTTLE_WINDOW_S });
      return { attempts: n, limit: THROTTLE_MAX, window_s: THROTTLE_WINDOW_S, retry_after_s: remaining(at, now) };
    } catch {
    }
  }
  await setMeta(env, key.replace(":", "_"), payload, now);
  return { attempts: n, limit: THROTTLE_MAX, window_s: THROTTLE_WINDOW_S, retry_after_s: remaining(at, now) };
}
__name(noteFailedLogin, "noteFailedLogin");
function remaining(at, now) {
  return Math.max(1, THROTTLE_WINDOW_S - Math.floor((now - at) / 1e3));
}
__name(remaining, "remaining");
async function clearFailedLogins(env, request) {
  await storeDelete(env, throttleKey(request));
}
__name(clearFailedLogins, "clearFailedLogins");

// src/preflight.js
var HOUR_MS = 36e5;
var STALL_HOURS = 24;
var CRON_STALE_MIN = 20;
var OK = "ok";
var WARN = "warn";
var FAIL = "fail";
function mk(id, title, status, detail = "", fix = "") {
  return { id, title, status, detail: String(detail ?? "").slice(0, 300), fix };
}
__name(mk, "mk");
function fa(v) {
  return String(v).replace(/[0-9]/g, (d) => String.fromCharCode(1776 + Number(d)));
}
__name(fa, "fa");
function ageText(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "\u2014";
  const m = Math.floor(ms / 6e4);
  if (m < 1) return "\u0647\u0645\u06CC\u0646 \u062D\u0627\u0644\u0627";
  if (m < 60) return `${fa(m)} \u062F\u0642\u06CC\u0642\u0647 \u067E\u06CC\u0634`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${fa(h)} \u0633\u0627\u0639\u062A \u0648 ${fa(m % 60)} \u062F\u0642\u06CC\u0642\u0647 \u067E\u06CC\u0634`;
  return `${fa(Math.floor(h / 24))} \u0631\u0648\u0632 \u067E\u06CC\u0634`;
}
__name(ageText, "ageText");
async function preflight(env, { now = Date.now() } = {}) {
  const checks = [];
  checks.push(env?.DB?.prepare ? mk("binding.d1", "\u0628\u0627\u06CC\u0646\u062F D1", OK, "env.DB \u0645\u062A\u0635\u0644 \u0627\u0633\u062A") : mk("binding.d1", "\u0628\u0627\u06CC\u0646\u062F D1", FAIL, "env.DB \u062A\u0639\u0631\u06CC\u0641 \u0646\u0634\u062F\u0647", "\u0628\u062E\u0634 [[d1_databases]] \u062F\u0631 wrangler.toml"));
  checks.push(env?.ASSETS?.fetch ? mk("binding.assets", "\u067E\u0646\u0644 \u0627\u06CC\u0633\u062A\u0627 (assets)", OK, "env.ASSETS \u0645\u062A\u0635\u0644 \u0627\u0633\u062A \u2192 \u067E\u0646\u0644 \u0633\u0631\u0648 \u0645\u06CC\u200C\u0634\u0648\u062F") : mk(
    "binding.assets",
    "\u067E\u0646\u0644 \u0627\u06CC\u0633\u062A\u0627 (assets)",
    FAIL,
    "env.ASSETS \u0646\u06CC\u0633\u062A \u2192 \xAB/\xBB \u067E\u0634\u062A\u0650 \u0642\u0641\u0644 \u0645\u06CC\u200C\u0645\u0627\u0646\u062F \u0648 \u067E\u0646\u0644 \u0633\u0631\u0648 \u0646\u0645\u06CC\u200C\u0634\u0648\u062F",
    '\u062F\u0631 wrangler.toml \u062F\u0627\u062E\u0644 [assets] \u0628\u0646\u0648\u06CC\u0633\u06CC\u062F: binding = "ASSETS" \u0633\u067E\u0633 wrangler deploy'
  ));
  checks.push(env?.PANEL_KV ? mk("binding.kv", "Workers KV", OK, "PANEL_KV \u0645\u062A\u0635\u0644 \u0627\u0633\u062A (\u0631\u0645\u0632 \u067E\u0646\u0644 \u0627\u06CC\u0646\u062C\u0627 \u0645\u06CC\u200C\u0646\u0634\u06CC\u0646\u062F)") : mk(
    "binding.kv",
    "Workers KV",
    WARN,
    "PANEL_KV \u0646\u06CC\u0633\u062A \u2192 \u0631\u0645\u0632 \u067E\u0646\u0644 \u062F\u0631 \u062C\u062F\u0648\u0644 meta \u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 \u0645\u06CC\u200C\u0646\u0634\u06CC\u0646\u062F",
    "\u0628\u0631\u0627\u06CC KV: [[kv_namespaces]] \u062F\u0631 wrangler.toml \u0648 \u06CC\u06A9 redeploy"
  ));
  const probe = `preflight:${now}`;
  try {
    await setMeta(env, probe, "probe", now);
    const back = await getMeta(env, probe);
    await env.DB.prepare("DELETE FROM meta WHERE key = ?1").bind(probe).run();
    checks.push(back === "probe" ? mk("d1.write", "\u062E\u0648\u0627\u0646\u062F\u0646/\u0646\u0648\u0634\u062A\u0646 D1", OK, "\u06CC\u06A9 \u0631\u062F\u06CC\u0641 \u0646\u0648\u0634\u062A\u0647\u060C \u062E\u0648\u0627\u0646\u062F\u0647 \u0648 \u067E\u0627\u06A9 \u0634\u062F") : mk(
      "d1.write",
      "\u062E\u0648\u0627\u0646\u062F\u0646/\u0646\u0648\u0634\u062A\u0646 D1",
      FAIL,
      `\u0646\u0648\u0634\u062A\u0645 \u0648\u0644\u06CC \u062E\u0648\u0627\u0646\u062F\u0647 \u0646\u0634\u062F (\u0628\u0631\u06AF\u0634\u062A: ${String(back).slice(0, 40)})`,
      "schema \u0631\u0648\u06CC remote \u0627\u0639\u0645\u0627\u0644 \u0646\u0634\u062F\u0647\u061F npx wrangler d1 execute qscanner_rag --remote --file=./schema.sql"
    ));
  } catch (err) {
    checks.push(mk(
      "d1.write",
      "\u062E\u0648\u0627\u0646\u062F\u0646/\u0646\u0648\u0634\u062A\u0646 D1",
      FAIL,
      String(err?.message || err).slice(0, 160),
      "\u06CC\u0627 schema \u0627\u0639\u0645\u0627\u0644 \u0646\u0634\u062F\u0647 \u06CC\u0627 binding \u062F\u06CC\u062A\u0627\u0628\u06CC\u0633 \u0628\u0647 \u0627\u06CC\u0646 Worker \u0646\u0631\u0633\u06CC\u062F\u0647"
    ));
  }
  if (env?.PANEL_KV) {
    try {
      await env.PANEL_KV.put(probe, "probe");
      const v = await env.PANEL_KV.get(probe);
      await env.PANEL_KV.delete(probe);
      checks.push(v === "probe" ? mk("kv.write", "\u062E\u0648\u0627\u0646\u062F\u0646/\u0646\u0648\u0634\u062A\u0646 KV", OK, "put/get/delete \u0633\u0627\u0644\u0645") : mk("kv.write", "\u062E\u0648\u0627\u0646\u062F\u0646/\u0646\u0648\u0634\u062A\u0646 KV", FAIL, "\u0646\u0648\u0634\u062A \u0648\u0644\u06CC \u062E\u0648\u0627\u0646\u062F\u0647 \u0646\u0634\u062F"));
    } catch (err) {
      checks.push(mk(
        "kv.write",
        "\u062E\u0648\u0627\u0646\u062F\u0646/\u0646\u0648\u0634\u062A\u0646 KV",
        FAIL,
        String(err?.message || err).slice(0, 160),
        "\u0622\u06CC\u0627 id \u0646\u0650\u06CC\u0645\u0633\u067E\u06CC\u0633 \u062F\u0631 \u0647\u0645\u06CC\u0646 \u0627\u06A9\u0627\u0646\u062A \u06A9\u0644\u0627\u062F\u0641\u0644\u0631 \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F\u061F"
      ));
    }
  }
  for (const [name, label] of [["EXPORT_TOKEN", "\u062A\u0648\u06A9\u0646 export"], ["ADMIN_TOKEN", "\u062A\u0648\u06A9\u0646 admin"]]) {
    checks.push(env?.[name] ? mk(`token.${name}`, label, OK, "\u0633\u062A \u0634\u062F\u0647 \u2192 \u0646\u0648\u0634\u062A\u0646\u200C\u0647\u0627 \u0627\u062D\u0631\u0627\u0632 \u0647\u0648\u06CC\u062A \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0646\u062F") : mk(`token.${name}`, label, WARN, "\u0633\u062A \u0646\u0634\u062F\u0647 \u2192 \u0627\u06CC\u0646 \u0645\u0633\u06CC\u0631\u0647\u0627 \u0628\u0627\u0632\u0646\u062F", `npx wrangler secret put ${name}`));
  }
  try {
    const gate = await gateStatus(env);
    checks.push(gate.enabled ? mk("panel.gate", "\u0631\u0645\u0632 \u0648\u0631\u0648\u062F \u067E\u0646\u0644", OK, `\u0631\u0648\u0634\u0646 (\u0630\u062E\u06CC\u0631\u0647: ${gate.where}) \u2014 \u0641\u0642\u0637 \u0635\u0641\u062D\u0647\u0654 \u067E\u0646\u0644\u061B API\u200C\u0647\u0627 \u0628\u0627 \u062A\u0648\u06A9\u0646 \u06A9\u0627\u0631 \u0645\u06CC\u200C\u06A9\u0646\u0646\u062F`) : mk(
      "panel.gate",
      "\u0631\u0645\u0632 \u0648\u0631\u0648\u062F \u067E\u0646\u0644",
      WARN,
      "\u062E\u0627\u0645\u0648\u0634 \u2192 \u0647\u0631\u06A9\u0633 \u0622\u062F\u0631\u0633 \u0631\u0627 \u062F\u0627\u0634\u062A\u0647 \u0628\u0627\u0634\u062F \u067E\u0646\u0644 \u0631\u0627 \u0645\u06CC\u200C\u0628\u06CC\u0646\u062F",
      'POST /api/access \u0628\u0627 \u0628\u062F\u0646\u0647\u0654 {"password": "..."} \u0648 \u062A\u0648\u06A9\u0646 admin'
    ));
  } catch (err) {
    checks.push(mk("panel.gate", "\u0631\u0645\u0632 \u0648\u0631\u0648\u062F \u067E\u0646\u0644", FAIL, String(err?.message || err).slice(0, 140)));
  }
  let state2 = {};
  try {
    state2 = await getState(env) || {};
    const last = Number(state2.last_tick_at || 0);
    if (!last) {
      checks.push(mk(
        "cron.alive",
        "\u062A\u06CC\u06A9\u0650 \u06A9\u0631\u0648\u0646",
        WARN,
        "\u0647\u0646\u0648\u0632 \u062A\u06CC\u06A9\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 (\u062F\u06CC\u067E\u0644\u0648\u06CC \u062A\u0627\u0632\u0647\u061F)",
        '\u0628\u0631\u0627\u06CC \u06CC\u06A9 \u062A\u06CC\u06A9 \u062F\u0633\u062A\u06CC: POST /api/scan/trigger {"force":true}'
      ));
    } else if (now - last > CRON_STALE_MIN * 6e4) {
      checks.push(mk(
        "cron.alive",
        "\u062A\u06CC\u06A9\u0650 \u06A9\u0631\u0648\u0646",
        FAIL,
        `\u0622\u062E\u0631\u06CC\u0646 \u062A\u06CC\u06A9 ${ageText(now - last)} \u2014 \u06A9\u0631\u0648\u0646 \u0628\u0627\u06CC\u062F \u0647\u0631 \u06F5 \u062F\u0642\u06CC\u0642\u0647 \u0628\u0632\u0646\u062F`,
        'Cloudflare \u2192 Workers \u2192 qscanner-rag \u2192 Settings \u2192 Triggers (Cron)\u060C \u0633\u067E\u0633 wrangler deploy \u2022 \u0628\u0631\u0627\u06CC \u06CC\u06A9 \u062A\u06CC\u06A9\u0650 \u062F\u0633\u062A\u06CC \u0647\u0645\u06CC\u0646 \u062D\u0627\u0644\u0627: POST /api/scan/trigger {"force":true}'
      ));
    } else {
      checks.push(mk(
        "cron.alive",
        "\u062A\u06CC\u06A9\u0650 \u06A9\u0631\u0648\u0646",
        OK,
        `\u0622\u062E\u0631\u06CC\u0646 \u062A\u06CC\u06A9 ${ageText(now - last)} \u2022 \u0641\u0627\u0632 ${state2.phase || "\u2014"} \u2022 ${state2.last_tick_summary || ""}`
      ));
    }
    if (state2.last_error) {
      checks.push(mk("cron.last_error", "\u0622\u062E\u0631\u06CC\u0646 \u062E\u0637\u0627\u06CC \u062A\u06CC\u06A9", WARN, String(state2.last_error).slice(0, 200)));
    }
  } catch (err) {
    checks.push(mk("cron.alive", "\u062A\u06CC\u06A9\u0650 \u06A9\u0631\u0648\u0646", FAIL, String(err?.message || err).slice(0, 140)));
  }
  try {
    const usage = await getUsage(env, { now });
    const guards = usage?.guards || evaluateGuards(usage || {}, env);
    checks.push(guards.blocked ? mk("guards", "\u0646\u06AF\u0647\u0628\u0627\u0646 \u0633\u0642\u0641\u200C\u0647\u0627", FAIL, guards.reason || "\u0645\u062A\u0648\u0642\u0641\u200C\u0634\u062F\u0647", "\u0627\u0648\u0644 \u0622\u067E\u0644\u0648\u062F/\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC\u060C \u0628\u0639\u062F \u062E\u0648\u062F\u0634 \u0627\u062F\u0627\u0645\u0647 \u0645\u06CC\u200C\u062F\u0647\u062F") : guards.overall === "warning" ? mk("guards", "\u0646\u06AF\u0647\u0628\u0627\u0646 \u0633\u0642\u0641\u200C\u0647\u0627", WARN, guards.reason || "\u0646\u0632\u062F\u06CC\u06A9 \u0633\u0642\u0641") : mk("guards", "\u0646\u06AF\u0647\u0628\u0627\u0646 \u0633\u0642\u0641\u200C\u0647\u0627", OK, `${guards.reason || "ok"} \u2022 D1 ${usage?.d1_mb ?? "?"}MB`));
  } catch (err) {
    checks.push(mk("guards", "\u0646\u06AF\u0647\u0628\u0627\u0646 \u0633\u0642\u0641\u200C\u0647\u0627", WARN, String(err?.message || err).slice(0, 140)));
  }
  try {
    const stats = Object.values(await getEngineStats(env) || {});
    const ready = stats.filter((e) => e?.status === "ready").length;
    const cooldown = stats.filter((e) => e?.status === "cooldown").length;
    const blocked = stats.filter((e) => e?.status === "blocked").length;
    checks.push(!stats.length ? mk("engines", "\u0645\u0648\u062A\u0648\u0631\u0647\u0627\u06CC \u062C\u0633\u062A\u200C\u0648\u062C\u0648", WARN, "\u0647\u0646\u0648\u0632 \u0622\u0645\u0627\u0631\u06CC \u0646\u06CC\u0633\u062A (\u062A\u06CC\u06A9\u0650 \u06A9\u0634\u0641 \u0646\u0632\u062F\u0647\u061F)") : ready === 0 ? mk(
      "engines",
      "\u0645\u0648\u062A\u0648\u0631\u0647\u0627\u06CC \u062C\u0633\u062A\u200C\u0648\u062C\u0648",
      FAIL,
      `\u0647\u06CC\u0686 \u0645\u0648\u062A\u0648\u0631 \u0622\u0645\u0627\u062F\u0647\u200C\u0627\u06CC \u0646\u06CC\u0633\u062A (\u0628\u0644\u0627\u06A9 ${blocked} \u2022 \u06A9\u0648\u0644\u200C\u062F\u0627\u0648\u0646 ${cooldown} \u2022 \u0627\u0632 ${stats.length})`,
      "\u0686\u0646\u062F \u062F\u0648\u0631 \u0635\u0628\u0631 \u06A9\u0646\u06CC\u062F\u061B /api/engines/probe \u0631\u0627 \u0628\u0632\u0646\u06CC\u062F"
    ) : mk("engines", "\u0645\u0648\u062A\u0648\u0631\u0647\u0627\u06CC \u062C\u0633\u062A\u200C\u0648\u062C\u0648", OK, `\u0622\u0645\u0627\u062F\u0647 ${ready} \u2022 \u06A9\u0648\u0644\u200C\u062F\u0627\u0648\u0646 ${cooldown} \u2022 \u0628\u0644\u0627\u06A9 ${blocked} (\u0627\u0632 ${stats.length})`));
  } catch (err) {
    checks.push(mk("engines", "\u0645\u0648\u062A\u0648\u0631\u0647\u0627\u06CC \u062C\u0633\u062A\u200C\u0648\u062C\u0648", WARN, String(err?.message || err).slice(0, 140)));
  }
  try {
    const [cfg, due] = await Promise.all([getConfig(env), dueUpload(env, { now })]);
    checks.push(mk(
      "cadence",
      "\u0631\u06CC\u062A\u0645 \u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC",
      OK,
      `upload_hours=${cfg?.upload_hours ?? "\u2014"} \u2022 ${due?.reason || ""} \u2022 \u0622\u0645\u0627\u062F\u0647: ${due?.ready ?? 0} \u0633\u0646\u062F`
    ));
  } catch (err) {
    checks.push(mk("cadence", "\u0631\u06CC\u062A\u0645 \u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC", FAIL, String(err?.message || err).slice(0, 140)));
  }
  let open = null;
  let stalled = false;
  try {
    const [batches, counters] = await Promise.all([listBatches(env, { limit: 8 }), loadCounters(env)]);
    open = (batches || []).find((b) => b.status === "open") || null;
    const lastDone = (batches || []).find((b) => b.status === "acked" || b.status === "uploaded") || null;
    const lastFailed = (batches || []).find((b) => b.status === "failed") || null;
    if (open) {
      const age = now - Number(open.packed_at || open.created_at || now);
      stalled = age > STALL_HOURS * HOUR_MS;
      checks.push(stalled ? mk(
        "upload.loop",
        "\u062D\u0644\u0642\u0647\u0654 \u0622\u067E\u0644\u0648\u062F (Actions)",
        FAIL,
        `\u0628\u0633\u062A\u0647\u0654 #${open.id} \u0627\u0632 ${ageText(age)} \u0628\u0627\u0632 \u0645\u0627\u0646\u062F\u0647 (${open.docs_rows || 0} \u0633\u0646\u062F / ${open.chunks_rows || 0} \u0686\u0627\u0646\u06A9) \u2014 \u0622\u067E\u0644\u0648\u062F\u0631 \u0633\u0631\u0627\u063A\u0634 \u0646\u06CC\u0627\u0645\u062F\u0647`,
        `gh workflow run hf-upload.yml -f mode=one -f batch=${open.id} \u2022 \u06CC\u0627 \u0628\u0631\u06AF\u0631\u062F\u0627\u0646\u062F\u0646 \u0628\u0647 \u0635\u0641: POST /api/export/fail {"batch_id":${open.id}}`
      ) : mk(
        "upload.loop",
        "\u062D\u0644\u0642\u0647\u0654 \u0622\u067E\u0644\u0648\u062F (Actions)",
        OK,
        `\u0628\u0633\u062A\u0647\u0654 #${open.id} \u0628\u0627\u0632 \u0627\u0633\u062A (${ageText(age)} \u2022 ${open.docs_rows || 0} \u0633\u0646\u062F / ${open.chunks_rows || 0} \u0686\u0627\u0646\u06A9) \u2014 \u062F\u0631 \u0627\u062C\u0631\u0627\u06CC \u0628\u0639\u062F\u06CC\u0650 Actions (\u2264\u06F1\u06F0 \u062F\u0642\u06CC\u0642\u0647) \u0645\u06CC\u200C\u0631\u0648\u062F`
      ));
    } else if (lastDone) {
      const age = now - Number(lastDone.acked_at || lastDone.uploaded_at || lastDone.packed_at || lastDone.created_at || now);
      checks.push(mk(
        "upload.loop",
        "\u062D\u0644\u0642\u0647\u0654 \u0622\u067E\u0644\u0648\u062F (Actions)",
        OK,
        `\u0622\u062E\u0631\u06CC\u0646 \u0628\u0633\u062A\u0647 (#${lastDone.id}) \u062F\u0631 ${ageText(age)} \u062A\u0623\u06CC\u06CC\u062F \u0648 payload\u0634 \u067E\u0627\u06A9 \u0634\u062F \u2022 \u062A\u0627\u06A9\u0646\u0648\u0646 ${counters?.records_uploaded || 0} \u0631\u06A9\u0648\u0631\u062F / ${counters?.uploads_bytes || 0} \u0628\u0627\u06CC\u062A`
      ));
    } else {
      checks.push(mk(
        "upload.loop",
        "\u062D\u0644\u0642\u0647\u0654 \u0622\u067E\u0644\u0648\u062F (Actions)",
        WARN,
        "\u0647\u0646\u0648\u0632 \u0647\u06CC\u0686 \u0628\u0633\u062A\u0647\u200C\u0627\u06CC \u062A\u0623\u06CC\u06CC\u062F \u0646\u0634\u062F\u0647 \u2014 \u0627\u06AF\u0631 \u062A\u0627\u0632\u0647 \u0633\u0627\u062E\u062A\u0647\u200C\u0627\u06CC\u062F \u0637\u0628\u06CC\u0639\u06CC \u0627\u0633\u062A (\u0627\u0648\u0644\u06CC\u0646 \u0628\u0633\u062A\u0647 \u062F\u0631 \u0631\u06CC\u062A\u0645 \u0628\u0639\u062F\u06CC \u0645\u06CC\u200C\u0631\u0648\u062F)"
      ));
    }
    if (lastFailed) {
      const fAt = Number(lastFailed.packed_at || lastFailed.created_at || 0);
      const dAt = lastDone ? Number(lastDone.acked_at || lastDone.uploaded_at || lastDone.packed_at || lastDone.created_at || 0) : 0;
      const recovered = fAt > 0 && dAt > fAt;
      const age = now - (fAt || now);
      checks.push(mk(
        "upload.last_failure",
        "\u0622\u062E\u0631\u06CC\u0646 \u0628\u0633\u062A\u0647\u0654 \u0646\u0627\u0645\u0648\u0641\u0642",
        recovered ? OK : WARN,
        `#${lastFailed.id} \u2022 ${ageText(age)} \u2022 ${String(lastFailed.note || "\u0628\u06CC\u200C\u06CC\u0627\u062F\u062F\u0627\u0634\u062A").slice(0, 120)}` + (recovered ? ` \u2014 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0634\u062F: \u0628\u0633\u062A\u0647\u0654 #${lastDone.id} \u067E\u0633 \u0627\u0632 \u0622\u0646 \u062A\u0623\u06CC\u06CC\u062F \u0648 \u067E\u0627\u06A9 \u0634\u062F` : " \u2014 \u0631\u062F\u06CC\u0641\u200C\u0647\u0627\u06CC\u0634 \u0628\u0647 \u0635\u0641 \u0628\u0631\u06AF\u0634\u062A\u0647 \u0648 \u0647\u0646\u0648\u0632 \u0628\u0633\u062A\u0647\u0654 \u0645\u0648\u0641\u0642\u06CC \u067E\u0633 \u0627\u0632 \u0622\u0646 \u0646\u0631\u0641\u062A\u0647")
      ));
    }
  } catch (err) {
    checks.push(mk("upload.loop", "\u062D\u0644\u0642\u0647\u0654 \u0622\u067E\u0644\u0648\u062F (Actions)", FAIL, String(err?.message || err).slice(0, 140)));
  }
  try {
    const q = await env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM search_tasks WHERE status='pending') tasks,
              (SELECT COUNT(*) FROM sources WHERE state='new') awaiting,
              (SELECT COUNT(*) FROM docs WHERE status='raw') raw_docs,
              (SELECT COUNT(*) FROM docs WHERE status='ready' AND batch_id=0) ready_docs,
              (SELECT COUNT(*) FROM chunks c WHERE NOT EXISTS (SELECT 1 FROM docs d WHERE d.id=c.doc_id)) orphans`
    ).first();
    const orphans = Number(q?.orphans || 0);
    checks.push(mk(
      "queue",
      "\u0635\u0641\u200C\u0647\u0627",
      orphans ? WARN : OK,
      `\u067E\u0631\u0633\u0634 \u062F\u0631 \u0635\u0641 ${q?.tasks ?? 0} \u2022 \u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0623\u06CC\u06CC\u062F ${q?.awaiting ?? 0} \u2022 \u062E\u0627\u0645 ${q?.raw_docs ?? 0} \u2022 \u0622\u0645\u0627\u062F\u0647\u0654 \u0627\u0631\u0633\u0627\u0644 ${q?.ready_docs ?? 0}` + (orphans ? ` \u2022 ${orphans} \u0686\u0627\u0646\u06A9 \u0628\u06CC\u200C\u0633\u0646\u062F` : ""),
      orphans ? "\u0645\u0639\u0645\u0648\u0644\u0627\u064B \u062E\u0648\u062F\u0634 \u062F\u0631\u0633\u062A \u0645\u06CC\u200C\u0634\u0648\u062F\u061B \u0627\u06AF\u0631 \u0645\u0627\u0646\u062F: POST /api/export/fail \u0628\u0631\u0627\u06CC \u0628\u0633\u062A\u0647\u0654 \u0645\u0631\u0628\u0648\u0637\u0647" : ""
    ));
  } catch (err) {
    checks.push(mk("queue", "\u0635\u0641\u200C\u0647\u0627", WARN, String(err?.message || err).slice(0, 140)));
  }
  const fails = checks.filter((c) => c.status === FAIL);
  const warns = checks.filter((c) => c.status === WARN);
  const fixes = [...fails, ...warns].map((c) => c.fix).filter(Boolean);
  const next = Number(state2?.next_upload_at || 0);
  return {
    ok: fails.length === 0,
    verdict: fails.length ? "fail" : warns.length ? "warn" : "ok",
    at: now,
    needs_you: fixes.length === 0 ? "\u0647\u06CC\u0686. \u06A9\u0631\u0648\u0646 \u0645\u06CC\u200C\u06A9\u0627\u0648\u062F\u060C \u0628\u0633\u062A\u0647 \u0645\u06CC\u200C\u0686\u06CC\u0646\u062F \u0648 Actions \u0645\u06CC\u200C\u0641\u0631\u0633\u062A\u062F." : "",
    auto_next: stalled ? `\u0647\u0645\u06CC\u0646 \u062D\u0627\u0644\u0627: \u0628\u0633\u062A\u0647\u0654 #${open?.id} \u0628\u0627\u0632 \u0627\u0633\u062A\u061B \u0627\u062C\u0631\u0627\u06CC \u0628\u0639\u062F\u06CC\u0650 Actions (\u06A9\u0631\u0648\u0646\u0650 \u0647\u0631 \u06F1\u06F0 \u062F\u0642\u06CC\u0642\u0647) \u0628\u0627\u06CC\u062F \u0628\u0631\u0628\u062F\u0634 \u2014 \u0627\u06AF\u0631 \u0646\u0634\u062F fix\u0650 \u0628\u0627\u0644\u0627 \u0631\u0627 \u0628\u0628\u06CC\u0646` : next > now ? `\u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0628\u0639\u062F\u06CC \u2248 ${Math.round((next - now) / 6e4)} \u062F\u0642\u06CC\u0642\u0647 \u062F\u06CC\u06AF\u0631\u061B \u0633\u067E\u0633 Actions \u062D\u062F\u0627\u06A9\u062B\u0631 \u06F1\u06F0 \u062F\u0642\u06CC\u0642\u0647 \u0628\u0639\u062F` : "\u0647\u0645\u06CC\u0646 \u062D\u0627\u0644\u0627: \u062F\u0631 \u062A\u06CC\u06A9 \u0628\u0639\u062F\u06CC\u0650 \u06A9\u0631\u0648\u0646 (\u2264\u06F5 \u062F\u0642\u06CC\u0642\u0647) \u0628\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0648 \u0633\u067E\u0633 \u0622\u067E\u0644\u0648\u062F \u0645\u06CC\u200C\u0634\u0648\u062F",
    open_batch: open ? { id: open.id, records: open.records || 0, age_ms: now - Number(open.packed_at || open.created_at || now) } : null,
    fixes,
    counts: { total: checks.length, ok: checks.length - fails.length - warns.length, warn: warns.length, fail: fails.length },
    checks
  };
}
__name(preflight, "preflight");

// src/api.js
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Scanner-Token, Authorization"
};
function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS, ...extra }
  });
}
__name(json, "json");
function ndjson(text) {
  return new Response(text, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", ...CORS }
  });
}
__name(ndjson, "ndjson");
async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
__name(readBody, "readBody");
function authorized(request, env, secretName = "ADMIN_TOKEN") {
  const expected = env?.[secretName];
  if (!expected) return true;
  const given = request.headers.get("x-scanner-token") || request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || new URL(request.url).searchParams.get("token") || "";
  return given === expected;
}
__name(authorized, "authorized");
function safeLimit(raw, def, max = 500) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.round(n)) : def;
}
__name(safeLimit, "safeLimit");
async function handleApi(request, env, ctx) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method;
  const now = Date.now();
  if (path === "/api/health" && method === "GET") {
    return json({ ok: true, mode: "scan\u2192clean\u2192rag\u2192hf", version: "3.0.0", schema: SCHEMA_VERSION });
  }
  if (path === "/api/status" && method === "GET") {
    const [cfg, state2, usage, counters, targets, engines, queue] = await Promise.all([
      getConfig(env),
      getState(env),
      getUsage(env, { now }),
      loadCounters(env),
      listTargets(env),
      getEngineStats(env),
      loadQueueCounts(env, now)
    ]);
    const due = await dueUpload(env, { now });
    const guards = usage.guards || evaluateGuards(usage, env);
    return json({
      ok: true,
      now,
      schema: SCHEMA_VERSION,
      config: cfg,
      state: state2,
      counters,
      queue,
      targets: targets.map((t) => ({ ...t, enabled: Boolean(t.enabled) })),
      engines: Object.values(engines).map((e) => ({
        ...e,
        cooldown_remaining_sec: e.cooldown_until > now ? Math.ceil((e.cooldown_until - now) / 1e3) : 0
      })),
      usage,
      guards,
      upload: due,
      cadence: await uploadCadence(env),
      categories: CATEGORIES.map((c) => ({ key: c, label: CATEGORY_LABELS[c] }))
    });
  }
  if (path === "/api/sources" && method === "GET") {
    const part = url.searchParams.get("part");
    const target = (url.searchParams.get("target") || "").trim().slice(0, 40);
    const wantState = url.searchParams.get("state") || "ok";
    const stateFilter = ["new", "ok", "rejected", "unreachable"].includes(wantState) ? wantState : null;
    const limit = safeLimit(url.searchParams.get("limit"), 1e3, 1500);
    const where = stateFilter ? ["state = ?1"] : ["1=1"];
    const binds = stateFilter ? [stateFilter] : [];
    if (["0", "1", "2"].includes(part)) {
      binds.push(Number(part));
      where.push(`part = ?${binds.length}`);
    }
    if (target) {
      binds.push(target);
      where.push(`instr(matched_target, ?${binds.length}) > 0`);
    }
    const st = await getState(env);
    const rows = (await env.DB.prepare(
      `SELECT key, url, kind, part, readable, host, handle, name, title, site_name, city,
                  has_table, matched_target, origin, discovered_from, provider, note, state,
                  docs_total, docs_ready, harvest_tries, harvest_failures, last_harvest_at, next_harvest_at, harvest_interval_ms,
                  verified_at
           FROM sources WHERE ${where.join(" AND ")}
           ORDER BY part ASC, verified_at DESC LIMIT ?${binds.length + 1}`
    ).bind(...binds, limit).all()).results || [];
    const sources = rows.map((r) => ({
      key: r.key,
      url: r.url,
      kind: r.kind,
      part: Number(r.part),
      readable: Boolean(r.readable),
      host: r.host || "",
      handle: r.handle || "",
      name: r.name || r.site_name || r.title || r.host || r.handle || "",
      title: r.title || "",
      city: r.city || "\u0646\u0627\u0645\u0634\u062E\u0635",
      has_table: Boolean(r.has_table),
      targets: String(r.matched_target || "").split(",").filter(Boolean),
      origin: r.origin || "",
      discovered_from: r.discovered_from || "",
      provider: r.provider || "",
      note: r.note || "",
      state: r.state || "",
      docs_ready: Number(r.docs_ready || 0),
      harvest_tries: Number(r.harvest_tries || 0),
      harvest_failures: Number(r.harvest_failures || 0),
      next_harvest_at: Number(r.next_harvest_at || 0) || null,
      harvest_interval_ms: Number(r.harvest_interval_ms || 0) || null,
      docs_total: Number(r.docs_total || 0),
      last_harvest: r.last_harvest_at ? new Date(Number(r.last_harvest_at)).toISOString() : null,
      verified_at: r.verified_at ? new Date(Number(r.verified_at)).toISOString() : null
    }));
    return json({
      format: "qscanner-sources-v1",
      schema: SCHEMA_VERSION,
      generated_at: new Date(now).toISOString(),
      epoch: st.epoch ?? 1,
      counts: {
        total: sources.length,
        readable: sources.filter((s) => s.readable).length,
        sites: sources.filter((s) => s.part === 0).length,
        social: sources.filter((s) => s.part === 1).length,
        domestic: sources.filter((s) => s.part === 2).length
      },
      sources
    });
  }
  if (path === "/api/scan/trigger" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const onlyPhase = TICK_PHASES.includes(body.phase) ? body.phase : null;
    const tick = await runTick(env, { now, forceTrigger: body.force !== false, onlyPhase });
    return json({ ok: true, tick });
  }
  if (path === "/api/cycle/start" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const started = await startCycle(env, { now, force: true });
    return json({ ok: true, ...started });
  }
  if (path === "/api/config" && method === "GET") return json({ ok: true, config: await getConfig(env) });
  if (path === "/api/config" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const config = await setConfig(env, body, now);
    return json({ ok: true, config, state: await getState(env) });
  }
  if (path === "/api/login" && method === "POST") {
    const body = await readBody(request);
    const gate = await gateStatus(env);
    if (!gate.enabled) return json({ ok: false, error: "\u0642\u0641\u0644\u0650 \u067E\u0646\u0644 \u062E\u0627\u0645\u0648\u0634 \u0627\u0633\u062A\u061B \u0686\u06CC\u0632\u06CC \u0628\u0631\u0627\u06CC \u0648\u0631\u0648\u062F \u0646\u06CC\u0633\u062A" }, 400);
    const th = await loginThrottle(env, request);
    if (th.blocked) {
      return json(
        { ok: false, blocked: true, error: "\u0686\u0646\u062F \u0628\u0627\u0631 \u0627\u0634\u062A\u0628\u0627\u0647 \u0632\u062F\u06CC\u062F\u061B \u06A9\u0645\u06CC \u0635\u0628\u0631 \u06A9\u0646\u06CC\u062F", attempts: th.attempts, limit: th.limit, retry_after_s: th.retry_after_s },
        429,
        { "retry-after": String(th.retry_after_s) }
      );
    }
    let record = null;
    try {
      record = await getPasswordRecord(env);
    } catch (err) {
      return json({ ok: false, error: `\u062E\u0648\u0627\u0646\u062F\u0646\u0650 \u0631\u06A9\u0648\u0631\u062F\u0650 \u0631\u0645\u0632 \u0646\u0627\u0645\u0648\u0641\u0642: ${String(err?.message || err)}` }, 500);
    }
    if (!record) {
      return json(
        { ok: false, error: "\u0631\u06A9\u0648\u0631\u062F\u0650 \u0631\u0645\u0632 \u0647\u0646\u0648\u0632 \u0627\u0632 \u0627\u06CC\u0646 \u0645\u0646\u0637\u0642\u0647 \u062F\u06CC\u062F\u0647 \u0646\u0634\u062F\u061B \u0686\u0646\u062F \u062B\u0627\u0646\u06CC\u0647 \u062F\u06CC\u06AF\u0631 \u062F\u0648\u0628\u0627\u0631\u0647 \u0627\u0645\u062A\u062D\u0627\u0646 \u06A9\u0646\u06CC\u062F", retry_after_s: 10 },
        409,
        { "retry-after": "10" }
      );
    }
    let good = false;
    try {
      good = await verifyPasswordRecord(record, String(body.password ?? ""));
    } catch (err) {
      console.error("[qs-login] KDF error:", err?.message || err);
      return json({ ok: false, error: `\u0631\u0645\u0632\u06AF\u0634\u0627\u06CC\u06CC \u0645\u0645\u06A9\u0646 \u0646\u0634\u062F (${String(err?.message || err).slice(0, 120)})` }, 500);
    }
    if (!good) {
      const n = await noteFailedLogin(env, request);
      return json(
        {
          ok: false,
          error: "\u0631\u0645\u0632 \u062F\u0631\u0633\u062A \u0646\u06CC\u0633\u062A",
          attempts: n.attempts,
          attempts_left: Math.max(0, n.limit - n.attempts),
          retry_after_s: n.retry_after_s
        },
        401,
        { "retry-after": String(n.retry_after_s) }
      );
    }
    await clearFailedLogins(env, request);
    const token = await issueSession(env);
    return json({ ok: true, session_days: SESSION_DAYS }, 200, { "set-cookie": sessionCookie(token) });
  }
  if (path === "/api/logout" && method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": clearCookie() });
  }
  if (path === "/api/access" && method === "GET") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 admin \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const gate = await gateStatus(env);
    const record = await getPasswordRecord(env);
    return json({
      ok: true,
      ...gate,
      record: recordHint(record),
      session_days: SESSION_DAYS,
      cookie: COOKIE,
      note: "\u0642\u0641\u0644 \u0641\u0642\u0637 \u0648\u0631\u0648\u062F\u0650 \u067E\u0646\u0644 \u0627\u0633\u062A\u061B /api/* \u0645\u062B\u0644 \u0642\u0628\u0644 \u0628\u0627 \u062A\u0648\u06A9\u0646 \u06A9\u0627\u0631 \u0645\u06CC\u200C\u06A9\u0646\u062F"
    });
  }
  if (path === "/api/access" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 admin \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const pw = String(body.password ?? "");
    if (!pw) return json({ ok: false, error: "password \u0644\u0627\u0632\u0645 \u0627\u0633\u062A (\u06CC\u0627 DELETE \u0628\u0631\u0627\u06CC \u062E\u0627\u0645\u0648\u0634\u200C\u06A9\u0631\u062F\u0646)" }, 400);
    try {
      const res = await setPanelPassword(env, pw, now);
      return json({ ok: true, ...res, note: "\u0641\u0642\u0637 \u062E\u0631\u0648\u062C\u06CC PBKDF2 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\u061B \u062E\u0648\u062F\u0650 \u0631\u0645\u0632 \u0647\u06CC\u0686\u200C\u062C\u0627 \u0646\u0648\u0634\u062A\u0647 \u0646\u0645\u06CC\u200C\u0634\u0648\u062F" });
    } catch (err) {
      return json({ ok: false, error: String(err?.message || err) }, 400);
    }
  }
  if (path === "/api/access" && method === "DELETE") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 admin \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    return json({ ok: true, ...await clearPanelPassword(env) });
  }
  if ((path === "/api/export/preflight" || path === "/api/preflight") && method === "GET") {
    const byToken = exportAuthorized(request, env);
    const bySession = await isAuthorizedRequest(request, env).catch(() => false);
    if (!byToken && !bySession) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u06CC\u0627 \u0646\u0634\u0633\u062A\u0650 \u067E\u0646\u0644 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    return json(await preflight(env, { now }));
  }
  if (path === "/api/targets" && method === "GET") {
    const rows = await listTargets(env);
    return json({ ok: true, targets: rows, defaults: DEFAULT_TARGETS.map((t) => normalizeTarget(t)) });
  }
  if (path === "/api/targets" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const t = normalizeTarget(body);
    if (!t.key || !t.keywords.length && !t.synonyms.length) {
      return json({ ok: false, error: "\u06A9\u0644\u06CC\u062F \u0648 \u062F\u0633\u062A\u200C\u06A9\u0645 \u06CC\u06A9 \u06A9\u0644\u06CC\u062F\u0648\u0627\u0698\u0647 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 400);
    }
    await upsertTarget(env, { ...t, created_at: now, updated_at: now }, now);
    if (body.start_cycle !== false) await startCycle(env, { now, force: false }).catch(() => {
    });
    return json({ ok: true, target: t }, 201);
  }
  if (path === "/api/targets" && method === "DELETE") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const key = (url.searchParams.get("key") || "").trim().slice(0, 40);
    if (!key) return json({ ok: false, error: "\u067E\u0627\u0631\u0627\u0645\u062A\u0631 key \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 400);
    await env.DB.prepare("DELETE FROM targets WHERE key = ?1").bind(key).run();
    await env.DB.prepare(`DELETE FROM search_tasks WHERE target_key = ?1 AND status = 'pending'`).bind(key).run();
    return json({ ok: true, removed: key });
  }
  if (path === "/api/targets/seed" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const res = await ensureSeedTargets(env, { now, force: Boolean(body.force), seedTargets, normalizeTarget });
    return json({ ok: true, ...res });
  }
  if (path === "/api/docs" && method === "GET") {
    const status = ["raw", "ready", "duplicate", "rejected"].includes(url.searchParams.get("status") || "") ? url.searchParams.get("status") : null;
    const limit = safeLimit(url.searchParams.get("limit"), 40, 200);
    const where = status ? "status = ?1" : "1=1";
    const rows = (await env.DB.prepare(
      `SELECT id, doc_key, source_key, url, host, target, category, subcategory, title, lang,
                  text_len, quality, status, reject_reason, published_hint, chunk_count, fetched_at, batch_id,
                  raw_len, content_hash, sig
           FROM docs WHERE ${status ? where : "1=1"} ORDER BY id DESC LIMIT ?${status ? 2 : 1}`
    ).bind(...status ? [status, limit] : [limit]).all()).results || [];
    return json({ ok: true, docs: rows.map((r) => ({ ...r, fetched_at: r.fetched_at ? new Date(Number(r.fetched_at)).toISOString() : null })) });
  }
  if (path === "/api/labels" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const docId = Number(body.doc_id);
    if (!Number.isInteger(docId) || docId <= 0) return json({ ok: false, error: "doc_id \u0646\u0627\u0645\u0639\u062A\u0628\u0631" }, 400);
    const category = CATEGORIES.includes(body.category) ? body.category : "other";
    const verdict = ["keep", "drop"].includes(body.verdict) ? body.verdict : "keep";
    const prev = await env.DB.prepare(`SELECT target, category, subcategory, verdict, answer, note, reviewer FROM labels WHERE doc_id = ?1`).bind(docId).first() || {};
    const keepOr = /* @__PURE__ */ __name((incoming, previous, max) => (incoming == null || String(incoming) === "" ? String(previous ?? "") : String(incoming)).slice(0, max), "keepOr");
    await env.DB.prepare(
      `INSERT INTO labels (doc_id, target, category, subcategory, verdict, answer, note, reviewer, updated_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)
       ON CONFLICT(doc_id) DO UPDATE SET target = excluded.target, category = excluded.category,
         subcategory = excluded.subcategory, verdict = excluded.verdict, answer = excluded.answer,
         note = excluded.note, reviewer = excluded.reviewer, updated_at = excluded.updated_at`
    ).bind(
      docId,
      keepOr(body.target, prev.target, 40),
      category,
      keepOr(body.subcategory, prev.subcategory, 30),
      verdict,
      keepOr(body.answer, prev.answer, 4e3),
      keepOr(body.note, prev.note, 300),
      keepOr(body.reviewer, prev.reviewer, 40) || "owner",
      now
    ).run();
    let queued = false;
    if (verdict === "keep" && body.restore !== false) {
      const row = await env.DB.prepare(`SELECT id, batch_id, status FROM docs WHERE id = ?1`).bind(docId).first();
      const lock = Number(row?.batch_id || 0);
      let inOpenBatch = false;
      if (lock > 0) {
        const b = await env.DB.prepare(`SELECT status FROM export_batches WHERE id = ?1`).bind(lock).first();
        inOpenBatch = String(b?.status || "") === "open";
      }
      await env.DB.prepare(
        inOpenBatch ? `UPDATE docs SET status = 'ready', reject_reason = '' WHERE id = ?1` : `UPDATE docs SET status = 'ready', reject_reason = '', batch_id = 0 WHERE id = ?1`
      ).bind(docId).run();
      if (!inOpenBatch) {
        queued = true;
        if (String(row?.status || "") !== "ready") await bumpMany(env, { docs_ready: 1 }, now).catch(() => {
        });
      }
    }
    return json({ ok: true, doc_id: docId, category, verdict, queued_for_export: queued });
  }
  if (path === "/api/export/status" && method === "GET") {
    return json({
      ok: true,
      schema: SCHEMA_VERSION,
      layers: EXPORT_LAYERS,
      cadence: await uploadCadence(env),
      due: await dueUpload(env, { now }),
      batches: await listBatches(env, { limit: 10 }),
      counters: await loadCounters(env)
    });
  }
  if (path === "/api/export/pack" && method === "POST") {
    if (!exportAuthorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 export \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const packed = await packBatch(env, { now, maxRows: safeLimit((await readBody(request)).max_rows, 500, 2e3) });
    return json({ ok: true, ...packed });
  }
  if (path === "/api/export/payload" && method === "GET") {
    if (!exportAuthorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 export \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const batchId = Number(url.searchParams.get("batch") || 0);
    if (!batchId) return json({ ok: false, error: "\u067E\u0627\u0631\u0627\u0645\u062A\u0631 batch \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 400);
    const res = await batchPayload(env, batchId, {
      offset: Number(url.searchParams.get("offset") || 0),
      limit: safeLimit(url.searchParams.get("limit"), 300, 1e3),
      includeTrain: url.searchParams.get("train") !== "0",
      now
    });
    if (res.error) return json({ ok: false, error: res.error }, res.status || 404);
    const body = [...res.lines.map((l) => JSON.stringify(l)), JSON.stringify(res.manifest)].join("\n") + "\n";
    return ndjson(body);
  }
  if (path === "/api/export/uploaded" && method === "POST") {
    if (!exportAuthorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 export \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const res = await markUploaded(env, Number(body.batch_id) || 0, {
      records: Number(body.records) || 0,
      bytes: Number(body.bytes) || 0,
      sha256: String(body.sha256 || "").slice(0, 80),
      note: String(body.note || "").slice(0, 200),
      now
    });
    return json(res);
  }
  if (path === "/api/export/ack" && method === "POST") {
    if (!exportAuthorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 export \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const res = await ackBatch(env, Number(body.batch_id) || 0, { now, purge: body.purge !== false });
    const usage = await refreshUsage(env, { now, force: true }).catch(() => null);
    return json({ ...res, counters: await loadCounters(env), usage: usage ? { d1_mb: usage.d1_mb, pending_docs: usage.pending_docs } : null });
  }
  if (path === "/api/export/fail" && method === "POST") {
    if (!exportAuthorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 export \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    return json(await failBatch(env, Number(body.batch_id) || 0, { note: String(body.note || "\u0622\u067E\u0644\u0648\u062F \u0646\u0627\u0645\u0648\u0641\u0642").slice(0, 200), now }));
  }
  if (path === "/api/usage" && method === "GET") return json({ ok: true, usage: await getUsage(env, { now }) });
  if (path === "/api/usage/refresh" && method === "POST") {
    const usage = await refreshUsage(env, { now, force: true });
    return json({ ok: true, usage, guards: usage.guards });
  }
  if (path === "/api/engines/probe" && method === "GET") {
    const res = await probeEngines(env, {
      now,
      query: (url.searchParams.get("query") || "\u0642\u06CC\u0645\u062A \u0645\u06CC\u0644\u06AF\u0631\u062F \u0627\u0645\u0631\u0648\u0632").slice(0, 80),
      only: (url.searchParams.get("only") || "").slice(0, 200) || null
    });
    return json({ ok: true, ...res });
  }
  if (path === "/api/sources/purge" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    const res = await purgeSources(env, { mode: body.mode === "all" ? "all" : "older", months: body.months, now });
    return json(res);
  }
  if (path === "/api/counters/reset" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    if (body.confirm !== "RESET") return json({ ok: false, error: '\u0628\u0631\u0627\u06CC \u067E\u0627\u06A9\u200C\u06A9\u0631\u062F\u0646 \u0634\u0645\u0627\u0631\u0646\u062F\u0647\u200C\u0647\u0627 confirm="RESET" \u0628\u0641\u0631\u0633\u062A\u06CC\u062F' }, 400);
    await resetCounters(env, now);
    return json({ ok: true, counters: await loadCounters(env) });
  }
  if (path === "/api/reset" && method === "POST") {
    if (!authorized(request, env)) return json({ ok: false, error: "\u062A\u0648\u06A9\u0646 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A" }, 401);
    const body = await readBody(request);
    if (body.confirm !== "NUKE") return json({ ok: false, error: '\u0628\u0631\u0627\u06CC \u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 confirm="NUKE" \u0644\u0627\u0632\u0645 \u0627\u0633\u062A' }, 400);
    const cur = await getState(env);
    const epoch = (cur.epoch || 1) + 1;
    await env.DB.batch([
      env.DB.prepare("DELETE FROM chunks"),
      env.DB.prepare("DELETE FROM docs"),
      env.DB.prepare("DELETE FROM labels"),
      env.DB.prepare("DELETE FROM export_batches"),
      env.DB.prepare("DELETE FROM search_tasks"),
      env.DB.prepare(body.keep_sources ? "DELETE FROM sources WHERE state != 'ok'" : "DELETE FROM sources"),
      ...body.keep_counters ? [] : [env.DB.prepare("DELETE FROM counters")]
    ]);
    const cfg = await getConfig(env);
    await env.DB.prepare(`INSERT INTO meta (key, value, updated_at) VALUES ('scanner_state', ?1, ?2)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).bind(
      JSON.stringify({
        ...defaultStateFor(now, cfg.refresh_hours),
        epoch,
        last_tick_summary: "\u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647 \u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0634\u062F (\u0634\u0645\u0627\u0631\u0646\u062F\u0647\u200C\u0647\u0627 " + (body.keep_counters ? "\u062D\u0641\u0638" : "\u067E\u0627\u06A9") + ")"
      }),
      now
    ).run();
    return json({ ok: true, epoch, sources_kept: Boolean(body.keep_sources), counters_kept: Boolean(body.keep_counters) });
  }
  if (path === "/api/tail" && method === "GET") {
    const rows = (await env.DB.prepare(
      `SELECT id, doc_key, status, category, quality, text_len, reject_reason, fetched_at
           FROM docs ORDER BY id DESC LIMIT 40`
    ).all()).results || [];
    return json({ ok: true, docs: rows });
  }
  return json({ ok: false, error: "Not Found" }, 404);
}
__name(handleApi, "handleApi");
function exportAuthorized(request, env) {
  if (!env?.EXPORT_TOKEN && !env?.ADMIN_TOKEN) return true;
  return authorized(request, env, "EXPORT_TOKEN") || authorized(request, env, "ADMIN_TOKEN");
}
__name(exportAuthorized, "exportAuthorized");
async function loadQueueCounts(env, now) {
  const [pendingTasks, newSources, dueHarvest, rawDocs, readyDocs, readyChunks, openBatch] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS c FROM search_tasks WHERE status = 'pending'`).first(),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM sources WHERE state = 'new'`).first(),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM sources WHERE state = 'ok' AND readable = 1 AND next_harvest_at <= ?1`).bind(now).first(),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM docs WHERE status = 'raw'`).first(),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM docs WHERE status = 'ready' AND batch_id = 0`).first(),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM chunks WHERE batch_id = 0`).first(),
    env.DB.prepare(`SELECT id, records, bytes FROM export_batches WHERE status IN ('open','uploaded') ORDER BY id DESC LIMIT 1`).first()
  ]);
  return {
    pending_tasks: Number(pendingTasks?.c || 0),
    sources_awaiting_verify: Number(newSources?.c || 0),
    sources_due_harvest: Number(dueHarvest?.c || 0),
    docs_raw: Number(rawDocs?.c || 0),
    docs_ready_unexported: Number(readyDocs?.c || 0),
    chunks_ready_unexported: Number(readyChunks?.c || 0),
    open_batch: openBatch || null
  };
}
__name(loadQueueCounts, "loadQueueCounts");
function defaultStateFor(now, hours) {
  return {
    round: 0,
    cycle_id: 0,
    active: false,
    phase: "idle",
    last_cycle_started_at: 0,
    last_cycle_finished_at: 0,
    next_scan_at: now + (hours || 24) * 36e5,
    next_upload_at: 0,
    // ببین src/finder.js — صفر یعنی «بلافاصله آمادهٔ اولین بسته»
    last_upload_at: 0,
    last_tick_at: now,
    last_tick_summary: "\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0634\u062F",
    searches_total: 0,
    pages_verified_total: 0,
    cycle_searches: 0,
    cycle_verifications: 0,
    engine_cursor: 0,
    directory_cursor: 0,
    epoch: 1,
    last_error: ""
  };
}
__name(defaultStateFor, "defaultStateFor");

// src/index.js
init_db();
init_targets();
var PANEL_PATHS = /* @__PURE__ */ new Set(["/", "/index.html", "/panel", "/panel/"]);
var LOGIN_PAGE = `<!doctype html>
<html lang="fa" dir="rtl" data-view="login"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>\u0648\u0631\u0648\u062F \u2014 \u067E\u0646\u0644 QScanner RAG</title>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d1117;color:#e6edf3;
 font:15px/1.9 system-ui,-apple-system,"Segoe UI",Vazirmatn,Tahoma,sans-serif}
.card{width:min(92vw,380px);background:#161b22;border:1px solid #30363d;border-radius:14px;padding:22px}
h1{font-size:17px;margin:0 0 4px}
p{margin:0 0 16px;color:#8b949e;font-size:12.5px}
label{display:block;font-size:12.5px;color:#8b949e;margin-bottom:6px}
input{width:100%;padding:11px 12px;border-radius:9px;border:1px solid #30363d;background:#0d1117;
 color:#e6edf3;font:inherit}
input:focus{outline:2px solid #388bfd;border-color:#388bfd}
button{width:100%;margin-top:12px;padding:11px;border-radius:9px;border:0;background:#238636;color:#fff;
 font:inherit;font-weight:600;cursor:pointer}
button:disabled{opacity:.6;cursor:wait}
.err{color:#f85149;font-size:12.5px;margin-top:10px;min-height:18px}
.hint{margin-top:14px;font-size:11.5px;color:#6e7681;line-height:1.7}
</style></head>
<body><form class="card" id="login-form" autocomplete="on">
 <h1>\u067E\u0646\u0644 QScanner RAG</h1>
 <p>\u062F\u0627\u062F\u0647\u200C\u0647\u0627 \u0648 API\u200C\u0647\u0627 \u0628\u0627\u0632 \u0645\u06CC\u200C\u0645\u0627\u0646\u0646\u062F\u061B \u0627\u06CC\u0646 \u0641\u0631\u0645 \u0641\u0642\u0637 \u062C\u0644\u0648\u06CC \u062F\u06CC\u062F\u0646\u0650 \u067E\u0646\u0644 \u0631\u0627 \u0645\u06CC\u200C\u06AF\u06CC\u0631\u062F.</p>
 <label for="p">\u0631\u0645\u0632 \u0648\u0631\u0648\u062F</label>
 <input id="p" name="password" type="password" autofocus autocomplete="current-password">
 <button id="go" type="submit">\u0648\u0631\u0648\u062F</button>
 <div class="err" id="err" data-role="error"></div>
 <div class="hint">\u0646\u0634\u0633\u062A \u062A\u0627 \u06F3\u06F0 \u0631\u0648\u0632 \u0631\u0648\u06CC \u0647\u0645\u06CC\u0646 \u0645\u0631\u0648\u0631\u06AF\u0631 \u0645\u06CC\u200C\u0645\u0627\u0646\u062F. \u0627\u06AF\u0631 \u0631\u0645\u0632 \u0631\u0627 \u06AF\u0645 \u06A9\u0631\u062F\u06CC\u062F\u060C \u0628\u0627
 \u062A\u0648\u06A9\u0646 admin \u0642\u0627\u0628\u0644 \u0639\u0648\u0636\u200C\u06A9\u0631\u062F\u0646 \u0627\u0633\u062A: <code>POST /api/access</code></div>
</form>
<script>
const f=document.getElementById('login-form'),b=document.getElementById('go'),e=document.getElementById('err');
f.onsubmit=async(ev)=>{ev.preventDefault();b.disabled=true;e.textContent='';
 try{
  const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify({password:document.getElementById('p').value})});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.ok){location.reload();return;}
  e.textContent=d.error||('\u0648\u0631\u0648\u062F \u0631\u062F \u0634\u062F ('+r.status+')');
  if(d.retry_after_s) e.textContent+=' \u2014 '+Math.ceil(d.retry_after_s/60)+' \u062F\u0642\u06CC\u0642\u0647 \u0635\u0628\u0631';
 }catch(err){e.textContent='\u062E\u0637\u0627\u06CC \u0634\u0628\u06A9\u0647: '+err.message}
 b.disabled=false;};
<\/script></body></html>`;
function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" }
  });
}
__name(html, "html");
var index_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env, ctx);
    }
    if (!globalThis.__seeded) {
      globalThis.__seeded = true;
      ctx.waitUntil(ensureSeedTargets(env, { now: Date.now(), seedTargets, normalizeTarget }).catch(() => {
      }));
    }
    let gate = { enabled: false };
    try {
      gate = await gateStatus(env);
    } catch {
      gate = { enabled: false };
    }
    if (gate.enabled && PANEL_PATHS.has(url.pathname.replace(/\/+$/, "") || "/")) {
      let ok = false;
      try {
        ok = await isAuthorizedRequest(request, env);
      } catch {
        ok = false;
      }
      if (!ok) {
        return html(LOGIN_PAGE, 200);
      }
      if (url.searchParams.get("logout") === "1") {
        return new Response(null, { status: 302, headers: { location: "/", "set-cookie": clearCookie() } });
      }
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("QScanner-RAG worker online", { status: 200 });
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      runTick(env, {
        now: Date.now(),
        forceTrigger: false,
        cron: event?.cron
      }).catch(async (err) => {
        console.error("tick error:", err?.message || err);
        try {
          const { getState: getState2, setState: setState2 } = await Promise.resolve().then(() => (init_finder(), finder_exports));
          const st = await getState2(env);
          st.last_error = String(err?.message || err).slice(0, 200);
          st.last_tick_at = Date.now();
          await setState2(env, st, Date.now());
        } catch {
        }
      })
    );
  }
};
export {
  index_default as default
};
//# sourceMappingURL=index.js.map
