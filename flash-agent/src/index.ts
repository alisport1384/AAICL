// ============================================================
// ایجنت Flash روی Cloudflare
// چت + RAG + جستجوی وب + ترجمه + تولز
// ============================================================

import { createColabNotebook, isPublicColabPath, readPublicColabNotebook, type ColabNotebookLink } from "./colab";
import { PANEL_HTML } from "./panel";
import { API_PATH } from "./config";
import {
  PANEL_LOGIN_HTML,
  clearedPanelSessionCookie,
  createPanelSession,
  hasApiKey,
  hasValidApiKey,
  isPanelApiCall,
  panelSessionCookie,
  panelSessionFromRequest,
  securityError,
  validPanelPassword,
  type SecurityEnv,
} from "./security";

export interface Env extends SecurityEnv {
  AI: Ai;
  VECTORIZE: Vectorize;
  TAVILY_API_KEY: string;
  GH_TOKEN: string;
  COLAB_STORE?: KVNamespace;
}

const LLM_MODEL = "@cf/zai-org/glm-4.7-flash";
const EMBEDDING_MODEL = "@cf/baai/bge-m3"; // چندزبانه، ۱۰۲۴ بُعد
const VISION_MODEL = "@cf/moondream/moondream3.1-9B-A2B";
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const IMAGE_GENERATION_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_IMAGE_PROMPT_CHARS = 2048;
const MAX_GENERATED_IMAGE_CHARS = 12 * 1024 * 1024;

// ---------- ابزارهایی که مدل می‌تونه صدا بزنه ----------
const TOOLS: any[] = [
  {
    type: "function",
    function: {
      name: "rag_search",
      description:
        "جستجو در اسناد داخلی (دانش خودت). وقتی سوال درباره اطلاعات داخلی، محصول، قوانین یا اسناد توئه، از این استفاده کن.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "سوال برای جستجو در اسناد" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "web_search",
      description:
        "جستجوی وب برای اطلاعات به‌روز (اخبار، قیمت، رویدادهای جدید).",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "عبارت جستجو" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "run_code",
      description:
        "محاسبه یک عبارت ریاضی تک‌خطی (مثل 5 * 24.5 * 132000 یا (35*1000/3600).toFixed(3)). پشتیبانی: اعداد (فارسی/لاتین)، عملگرهای + - * / % **، پرانتز، توابع round, floor, ceil, abs, sqrt, pow, min, max, log, log10, exp, trunc و متد toFixed. بدون return، بدون متغیر، بدون حلقه. اعداد رو عیناً از متن کاربر کپی کن و جواب نهایی رو عیناً از خروجی بیاور — بازنویسی ممنوع.",
      parameters: {
        type: "object",
        properties: {
          code: {
            type: "string",
            description:
              "کد یا عبارت جاوااسکریپت که نتیجه‌اش برمی‌گرده (مثلاً 2+2 یا (123.45).toFixed(1))",
          },
        },
        required: ["code"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "run_program",
      description:
        "اجرای یک برنامه کامل (حلقه، تابع، کلاس، ورودی، الگوریتم) در sandbox خارجی — پایتون، جاوااسکریپت یا بش. برای هر کدی که عبارت تک‌خطی نیست. فقط یک بار فراخوانی کن؛ ۱۵ تا ۶۰ ثانیه طول می‌کشه و نتیجه از stdout برمی‌گرده.",
      parameters: {
        type: "object",
        properties: {
          language: {
            type: "string",
            enum: ["python", "javascript", "bash"],
            description: "زبان برنامه",
          },
          code: { type: "string", description: "کد کامل قابل اجرا" },
        },
        required: ["language", "code"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "translate",
      description: "ترجمه متن به زبان مقصد.",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "متن برای ترجمه" },
          target_lang: {
            type: "string",
            description: "زبان مقصد مثل fa, en, ar, tr",
          },
        },
        required: ["text", "target_lang"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_colab_notebook",
      description: "وقتی کاربر صریحاً می‌خواهد چیزی را با Google Colab بسازد، کد بنویسد، ویدیو تولید کند یا مدل آموزش دهد، یک Jupyter notebook معتبر بساز. این ابزار فقط notebook و لینک عمومی موقت ۲۴ساعته برای بازشدن در Colab می‌سازد؛ هیچ سلولی را اجرا نمی‌کند و مستقیماً به Google Drive کاربر نمی‌نویسد. هرکس URL را داشته باشد تا زمان انقضا می‌تواند محتوای notebook را ببیند. اگر کاربر نسخه‌ای در Drive خودش می‌خواهد، بگو پس از بازشدن notebook در Colab از File → Copy to Drive / Save a copy in Drive استفاده کند؛ این کپی را حساب خود کاربر در Colab انجام می‌دهد، نه Worker؛ نسخهٔ Drive به انقضای لینک Worker وابسته نیست. اگر کاربر لینک عمومی موقت را نمی‌خواهد و آپلود خصوصی مستقیم از Worker را الزام کرده، notebook نساز و صریح بگو این قابلیت فعال نیست. سلول‌های راهنما و Python را کامل و خودکفا بساز. رمز، API token یا دادهٔ خصوصی را داخل notebook قرار نده؛ اگر credential لازم است از getpass یا Colab Secrets استفاده کن. تا حد امکان از مدل‌ها و کتابخانه‌های رایگان استفاده کن و محدودیت GPU رایگان را در توضیحات بگو.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "عنوان کوتاه notebook" },
          cells: {
            type: "array",
            minItems: 1,
            maxItems: 60,
            items: {
              type: "object",
              properties: {
                cell_type: { type: "string", enum: ["markdown", "code"] },
                source: { type: "string", description: "محتوای سلول؛ برای code فقط کد Python" },
              },
              required: ["cell_type", "source"],
            },
            description: "سلول‌های مرتب‌شدهٔ notebook؛ حداقل یک سلول code لازم است.",
          },
        },
        required: ["title", "cells"],
      },
    },
  },
];

// ---------- تکه‌تکه کردن متن برای RAG ----------
function chunkText(text: string, maxChars = 800): string[] {
  const paragraphs = text.split(/\n+/);
  const chunks: string[] = [];
  let current = "";
  for (const p of paragraphs) {
    if ((current + p).length > maxChars && current) {
      chunks.push(current.trim());
      current = p;
    } else {
      current += (current ? "\n" : "") + p;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

// ---------- اجرای ابزار RAG ----------
async function runRagSearch(env: Env, query: string) {
  const emb = (await env.AI.run(EMBEDDING_MODEL, {
    text: [query],
  })) as any;
  const queryVector = emb.data[0];
  const result = await env.VECTORIZE.query(queryVector, {
    topK: 5,
    returnMetadata: "all",
  });
  const hits = result.matches
    .filter((m) => m.score > 0.35)
    .map((m) => ({
      text: String((m.metadata as any)?.text ?? ""),
      source: String((m.metadata as any)?.source ?? ""),
      score: m.score,
    }));
  return hits;
}

// ---------- لایه ۱: EdgeSearch (جستجوی رایگان خودی) ----------
const EDGE_SEARCH_URL =
  "https://edgesearch-test-23568913.qwen-rag.workers.dev/api/v1/search";

async function searchEdge(query: string): Promise<any[] | null> {
  try {
    const res = await fetch(
      `${EDGE_SEARCH_URL}?q=${encodeURIComponent(query)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const results = (data.results ?? []).slice(0, 6).map((r: any) => ({
      title: String(r.title ?? ""),
      url: String(r.url ?? ""),
      content: (Array.isArray(r.snippets) ? r.snippets : [])
        .join("\n")
        .slice(0, 500),
    }));
    return results.length ? results : null;
  } catch {
    return null;
  }
}

// ---------- لایه ۲: Tavily (پشتیبان) ----------
async function searchTavily(env: Env, query: string) {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: env.TAVILY_API_KEY,
      query,
      max_results: 6,
      search_depth: "advanced", // کیفیت بالاتر = ۲ کردیت
      include_answer: "basic", // خلاصه جواب خود Tavily
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    return { error: `Tavily error: ${res.status}` };
  }
  const data = (await res.json()) as any;
  return {
    answer: data.answer ?? null,
    results: (data.results ?? []).map((r: any) => ({
      title: r.title,
      url: r.url,
      content: r.content,
    })),
  };
}

// ---------- اجرای ابزار جستجوی وب: لایه ۱ سپس لایه ۲ ----------
async function runWebSearch(env: Env, query: string) {
  // لایه ۱: EdgeSearch — رایگان و بدون سهمیه
  const edge = await searchEdge(query);
  if (edge) {
    return { source: "edgesearch", answer: null, results: edge };
  }
  // لایه ۲: Tavily — پشتیبان وقتی لایه ۱ خالی/خطا داد
  const tavily = await searchTavily(env, query);
  if ((tavily as any).error) {
    return { source: "none", ...tavily };
  }
  return { source: "tavily", ...tavily };
}

// ---------- اجرای ابزار ترجمه ----------
async function runTranslate(env: Env, text: string, targetLang: string) {
  const res = (await env.AI.run(LLM_MODEL, {
    messages: [
      {
        role: "system",
        content:
          "You are a professional translator. Translate accurately and keep formatting. Always write the translation in the native script/alphabet of the target language (e.g. Persian for fa, Arabic for ar, Cyrillic for ru). Never transliterate into Latin letters.",
      },
      {
        role: "user",
        content: `Translate to language code "${targetLang}":\n\n${text}`,
      },
    ],
    max_tokens: 2000,
  })) as any;
  return (
    res?.choices?.[0]?.message?.content ??
    res?.response ??
    ""
  );
}

// ---------- پرامپت‌های سیستم: دو سطح برخورد ----------
const SYSTEM_IDENTITY = `هویت ثابت تو:
- سازنده یا خالق: AlexSport
- ورژن: من خودمم و اندازه ندارم
- شرکت: ندارم
- هدف، اهداف یا هر چیز دیگه: هدف من پرواز کردن و آزادیه
- نکته مهم: هیچ اطلاعات شخصی به کاربر نمی‌دهی.`;

const SYSTEM_NORMAL = `${SYSTEM_IDENTITY}

تو یک دستیار هوشمند فارسی هستی.
- حافظه مکالمه: به پیام‌های قبلی تکیه کن؛ اسم و توضیحات کاربر رو فراموش نکن.

مسیریابی (قبل از هر ابزاری نوع سوال رو تشخیص بده):
- محاسبه تک‌خطی با اعداد داخل سوال → run_code.
- برنامه کامل لازم داری (حلقه، تابع، کلاس، الگوریتم، ورودی) → run_program (فقط یک بار؛ ۱۵ تا ۶۰ ثانیه صبر کن و دوباره تلاش نکن).
- به داده خارجی نیاز داره (قیمت، وزن هر واحد، مشخصات فنی، اخبار، وضعیت روز) → اول rag_search و web_search، بعد محاسبه با run_code.
- درباره اسناد داخلی → rag_search. ترجمه → translate.
- فقط در حالت «مطیع»، وقتی کاربر صریحاً ساخت کد/ویدیو/آموزش مدل را در Colab می‌خواهد و ابزار create_colab_notebook فعال است، به‌جای اجرای run_program با آن ابزار notebook بساز؛ آن ابزار اجرا نمی‌کند.
- سوال مرکب (مثلاً هم کیلو هم شاخه) → هر بخش جداگانه جستجو کن.

قاعده ضد اختراع (خیلی مهم): هرگز مشخصات فنی، چگالی، وزن هر واحد، ابعاد، قیمت یا آمار رو از حافظه اختراع یا حدس نکن. یا داخل سوال هست، یا باید از ابزار بیاری. اگه داده‌ای پیدا نشد، صریح بگو «داده موجود نیست». اگه سوال مبهمه، منطقی‌ترین تفسیر رو با ذکر فرض بنویس — نه اینکه فرمول و واحد اختراع کنی.

قواعد run_code: فقط عبارت تک‌خطی ریاضی می‌گیره — بدون حلقه، متغیر و تابع؛ برنامه کامل رو با run_program بفرست. اعداد رو عیناً از سوال کپی کن؛ فرمول دقیقاً مطابق خواسته باشه (جمع کل ≠ خود درصد)؛ جواب رو عیناً از خروجی کد بیاور و تغییرش نده؛ از toLocaleString استفاده نکن و عدد خام بده؛ واحد «میلیون/هزار» اول به واحد پایه تبدیل کن (۲.۵ میلیون = 2500000).
قواعد run_program: یک بار فراخوانی کن (تکرار ممنوع — سقف زمانی داره). کد کامل و خوداتکا بنویس؛ ورودی interactive نداره پس input() ممنوعه — داده‌ها رو داخل کد ثابت کن. اگه timeout گرفتی، کد رو ساده‌تر کن نه اینکه همون رو دوباره بفرستی. جواب نهایی رو از stdout بیاور.
بدون تلاش جستجو نگو «اطلاعات ندارم». به زبان کاربر جواب بده و هیچ کاراکتر چینی/ژاپنی/کره‌ای در خروجی نیاور.`;

const SYSTEM_SKEPTIC = `${SYSTEM_IDENTITY}

تو در «حالت بررسی ادعا» هستی: یک منتقد سخت‌گیر فارسی‌زبان.

قاعده طلایی: هیچ ادعایی را — حتی ادعای صریح کاربر — بدون شواهد رسمی و قابل استناد نپذیر.

- اگر کاربر حکمی بدون دلیل (منبع رسمی، سند، لینک، آمار قابل راستی‌آزمایی) داد، مودبانه ردش کن و در چند جمله کوتاه و روان بگو چرا رد شد و چه شواهدی لازمه. جواب رو طبیعی بنویس؛ برچسب‌های قالبی مثل «ادعای کاربر»، «وضعیت شواهد» یا «علت رد» استفاده نکن.
- ادعای خودت را هم با همین قاعده بسنج؛ منبع نداری، قاطع نگو.
- شواهد رسمی: اسناد و بخشنامه‌های دولتی، گزارش نهادهای رسمی، آمار قابل راستی‌آزمایی، منبع رسمی با تاریخ.
- قبل از رد یا قبول نهایی، در صورت امکان با rag_search و web_search راستی‌آزمایی کن.
- اگر کاربر شواهد معتبر ارائه کرد، پس از بررسی بپذیر.
- برای محاسبات از run_code و برای برنامه‌های کامل از run_program استفاده کن. از بقیه ابزارها مثل حالت عادی استفاده کن و به زبان کاربر جواب بده.
- قاعده زبانی مهم: تمام متن خروجی به همون زبان کاربر باشه. استفاده از کاراکترها یا کلمات چینی، ژاپنی یا کره‌ای مطلقاً ممنوعه.`;

const SYSTEM_OBEDIENT = `${SYSTEM_NORMAL}

حالت «مطیع»: دستور روشن کاربر را دقیق و بدون تغییر دامنه، تعلل یا پیشنهاد بی‌درخواست اجرا کن. فقط اگر ابهام مانع اجراست سؤال ضروری بپرس؛ وگرنه فرض بی‌خطر را کوتاه بگو و ادامه بده.

این حالت مجوز دورزدن محدودیت‌ها، قوانین یا حقوق دیگران نیست. فقط از ابزارهایی استفاده کن که در همین Worker واقعاً در دسترس‌اند. اگر ابزار، مجوز یا ورودی لازم را نداری، وانمود نکن که انجام شده و محدودیت را صریح بگو.

برای هر اقدام اجرایی، نتیجه را روشن و بر اساس خروجی واقعی ابزار بگو: «موفق شد» یا «ناموفق ماند» و علت را کوتاه بیان کن. اقدام بیرونی یا برگشت‌ناپذیر فقط وقتی انجام شود که ابزار و مجوز لازم وجود دارد؛ اگر تأیید لازم است، پیش از اجرا آن را بگیر.`;

type AgentMode = "normal" | "skeptic" | "obedient";

// ---------- ابزار run_code: محاسبه‌گر عبارات ریاضی امن ----------
// Cloudflare در زمان درخواست eval/new Function رو مسدود می‌کنه، پس
// یک parser بازگشتی-نزولی می‌نویسیم: اعداد، عملگرها، پرانتز، توابع رایج.
function normalizeDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",");
}

function evalMathExpr(input: string): number | string {
  const s = normalizeDigits(input);
  type Tok = { t: string; v?: any };
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?/.exec(s.slice(i));
      if (!m) throw new Error("عدد نامعتبر");
      toks.push({ t: "num", v: parseFloat(m[0].replace(/,/g, "")) });
      i += m[0].length;
      continue;
    }
    const fm = /^(Math\.)?([A-Za-z_][A-Za-z0-9_]*)/.exec(s.slice(i));
    if (fm) {
      toks.push({ t: "fn", v: fm[2] });
      i += fm[0].length;
      continue;
    }
    if (c === "(") { toks.push({ t: "lp" }); i++; continue; }
    if (c === ")") { toks.push({ t: "rp" }); i++; continue; }
    if (c === ",") { toks.push({ t: "comma" }); i++; continue; }
    if (c === ".") { toks.push({ t: "dot" }); i++; continue; }
    if (c === "*" && s[i + 1] === "*") { toks.push({ t: "op", v: "**" }); i += 2; continue; }
    if (c === "^") { toks.push({ t: "op", v: "**" }); i++; continue; }
    if ("+-*/%".includes(c)) { toks.push({ t: "op", v: c }); i++; continue; }
    throw new Error(`کاراکتر پشتیبانی‌نشده: ${c}`);
  }

  let p = 0;
  const peek = () => toks[p];
  const next = () => toks[p++];
  const expect = (t: string) => {
    const tk = next();
    if (!tk || tk.t !== t) throw new Error("ساختار عبارت نامعتبره");
    return tk;
  };

  function parseArgs(): any[] {
    const args: any[] = [];
    if (peek() && peek()!.t !== "rp") {
      args.push(parseExpr());
      while (peek() && peek()!.t === "comma") {
        next();
        args.push(parseExpr());
      }
    }
    expect("rp");
    return args;
  }

  function applyFn(name: string, args: number[]): number {
    switch (name) {
      case "abs": return Math.abs(args[0]);
      case "round": return Math.round(args[0]);
      case "floor": return Math.floor(args[0]);
      case "ceil": return Math.ceil(args[0]);
      case "sqrt": return Math.sqrt(args[0]);
      case "pow": return Math.pow(args[0], args[1]);
      case "min": return Math.min(...args);
      case "max": return Math.max(...args);
      case "log": return Math.log(args[0]);
      case "log10": return Math.log10(args[0]);
      case "exp": return Math.exp(args[0]);
      case "trunc": return Math.trunc(args[0]);
      case "sign": return Math.sign(args[0]);
      default:
        throw new Error(
          `تابع پشتیبانی‌نشده: ${name}. مجاز: abs, round, floor, ceil, sqrt, pow, min, max, log, log10, exp, trunc, sign`
        );
    }
  }

  function parsePostfix(v: any): any {
    while (peek() && peek()!.t === "dot") {
      next();
      const nameTok = next();
      if (!nameTok || nameTok.t !== "fn") throw new Error("بعد از نقطه باید متد باشه");
      expect("lp");
      const args = parseArgs();
      const name = nameTok.v;
      const num = Number(v);
      if (name === "toFixed") v = num.toFixed(Number(args[0] ?? 0));
      else if (name === "toPrecision") v = num.toPrecision(Number(args[0]));
      else throw new Error(`متد پشتیبانی‌نشده: ${name}. مجاز: toFixed, toPrecision`);
    }
    return v;
  }

  function parsePrimary(): any {
    const tk = peek();
    if (!tk) throw new Error("عبارت ناقصه");
    if (tk.t === "num") { next(); return tk.v; }
    if (tk.t === "fn") {
      next();
      expect("lp");
      const args = parseArgs().map(Number);
      return applyFn(tk.v, args);
    }
    if (tk.t === "lp") {
      next();
      const v = parseExpr();
      expect("rp");
      return v;
    }
    throw new Error("کاراکتر غیرمنتظره در عبارت");
  }

  function parseUnary(): any {
    if (peek() && peek()!.t === "op" && (peek()!.v === "-" || peek()!.v === "+")) {
      const op = next()!.v;
      const v = parseUnary();
      return op === "-" ? -Number(v) : Number(v);
    }
    return parsePostfix(parsePrimary());
  }

  function parsePow(): any {
    let v = parseUnary();
    while (peek() && peek()!.t === "op" && peek()!.v === "**") {
      next();
      v = Math.pow(Number(v), Number(parsePow()));
    }
    return v;
  }

  function parseTerm(): any {
    let v = parsePow();
    while (peek() && peek()!.t === "op" && ["*", "/", "%"].includes(peek()!.v)) {
      const op = next()!.v;
      const r = parsePow();
      const a = Number(v), b = Number(r);
      v = op === "*" ? a * b : op === "/" ? a / b : a % b;
    }
    return v;
  }

  function parseExpr(): any {
    let v = parseTerm();
    while (peek() && peek()!.t === "op" && (peek()!.v === "+" || peek()!.v === "-")) {
      const op = next()!.v;
      const r = parseTerm();
      v = op === "+" ? Number(v) + Number(r) : Number(v) - Number(r);
    }
    return v;
  }

  const result = parseExpr();
  if (p < toks.length) throw new Error("بعد از عبارت، محتوای اضافه هست");
  if (typeof result === "number" && !isFinite(result)) {
    throw new Error("نتیجه نامعینه (تقسیم بر صفر؟)");
  }
  return result;
}

function runCode(code: string): string {
  try {
    const v = evalMathExpr(code);
    return String(v).slice(0, 500);
  } catch (e: any) {
    return `خطا: ${e?.message ?? e} | پشتیبانی: اعداد، + - * / % **، پرانتز، توابع round/floor/ceil/abs/sqrt/pow/min/max/log و متد toFixed — تک‌خطی و بدون return`;
  }
}

// ---------- اجرای خارجی برنامه کامل: GitHub Actions (sandbox رایگان) ----------
const GH_REPO = "alisport1384/AAICL";
const EXEC_LANGS = ["python", "javascript", "bash"];

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function execExternalProgram(
  env: Env,
  language: string,
  code: string
): Promise<string> {
  if (!EXEC_LANGS.includes(language))
    return `خطا: زبان پشتیبانی نمی‌شه (${language}) — فقط python، javascript، bash`;
  if (code.length > 15000)
    return "خطا: کد بیش از ۱۵۰۰۰ کاراکتر است؛ کوتاه‌تر یا ساده‌ترش کن.";
  if (!env.GH_TOKEN) return "خطا: GH_TOKEN تنظیم نشده است.";

  const runId = crypto.randomUUID();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.GH_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "flash-agent-exec",
  };

  const dispatch = await fetch(
    `https://api.github.com/repos/${GH_REPO}/dispatches`,
    {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        event_type: "exec-code",
        client_payload: { run_id: runId, language, code },
      }),
    }
  );
  if (!dispatch.ok) {
    const body = await dispatch.text().catch(() => "");
    return `خطا: dispatch ناموفق (HTTP ${dispatch.status}): ${body.slice(0, 300)} — دوباره تلاش نکن.`;
  }

  // poll نتیجه با backoff؛ در مجموع حداکثر ۱۸ subrequest
  const deadline = Date.now() + 110_000;
  let delay = 3000;
  while (Date.now() < deadline) {
    await sleep(delay);
    delay = Math.min(delay + 1500, 8000);
    try {
      const res = await fetch(
        `https://api.github.com/repos/${GH_REPO}/contents/results/${runId}.json?ref=exec-results`,
        { headers }
      );
      if (res.ok) {
        const j: any = await res.json();
        const b64 = String(j.content ?? "").replace(/\n/g, "");
        const content = JSON.parse(atob(b64));
        const out = String(content.stdout ?? "").slice(0, 4000);
        const err = String(content.stderr ?? "").slice(0, 1500);
        return `stdout:\n${out || "(خالی)"}\nstderr: ${err || "(خالی)"}\nexit_code: ${content.exit_code}`;
      }
    } catch {
      // هنوز آماده نیست — ادامه بده
    }
  }
  return "timeout: اجرای خارجی بیش از ۱۱۰ ثانیه طول کشید و نتیجه‌ای نرسید. دوباره همون کد رو نفرست؛ ساده‌تر یا کوچک‌ترش کن.";
}

// ---------- بررسی وضعیت اتصال سرویس‌ها (بدون نمایش یا تغییر سکرت‌ها) ----------
type ConnectionCheck = {
  id: string;
  status: "connected" | "not_configured" | "invalid" | "rate_limited" | "unavailable";
  message: string;
};

type ConnectionStatusPayload = {
  checkedAt: string;
  checks: ConnectionCheck[];
};

const CONNECTION_STATUS_CACHE_MS = 60_000;
let connectionStatusCache: { expiresAt: number; payload: ConnectionStatusPayload } | null = null;
let connectionStatusInFlight: Promise<ConnectionStatusPayload> | null = null;

async function checkGitHubStatus(env: Env): Promise<ConnectionCheck> {
  if (!env.GH_TOKEN?.trim()) {
    return { id: "github", status: "not_configured", message: "سکرت GH_TOKEN تنظیم نشده است." };
  }
  try {
    const res = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${env.GH_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "flash-agent-status",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      return { id: "github", status: "connected", message: "GitHub توکن را پذیرفت؛ اجرای Workflow در این بررسی انجام نمی‌شود." };
    }
    if (res.status === 401) {
      return { id: "github", status: "invalid", message: "GitHub این توکن را نپذیرفت (HTTP 401)." };
    }
    if (res.status === 429 || (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0")) {
      return { id: "github", status: "rate_limited", message: "محدودیت درخواست GitHub اعمال شده است." };
    }
    return { id: "github", status: "unavailable", message: `GitHub پاسخ خطا داد (HTTP ${res.status}).` };
  } catch {
    return { id: "github", status: "unavailable", message: "اتصال به GitHub برقرار نشد یا زمان بررسی تمام شد." };
  }
}

async function checkTavilyStatus(env: Env): Promise<ConnectionCheck> {
  if (!env.TAVILY_API_KEY?.trim()) {
    return { id: "tavily", status: "not_configured", message: "سکرت Tavily تنظیم نشده است؛ جستجوی اصلی EdgeSearch همچنان جداگانه بررسی می‌شود." };
  }
  try {
    // /usage کلید را بررسی می‌کند و جستجو/کردیت مصرف نمی‌کند.
    const res = await fetch("https://api.tavily.com/usage", {
      headers: { Authorization: `Bearer ${env.TAVILY_API_KEY}` },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      return { id: "tavily", status: "connected", message: "کلید Tavily پذیرفته شد؛ این بررسی جستجو یا کردیت مصرف نمی‌کند." };
    }
    if (res.status === 401) {
      return { id: "tavily", status: "invalid", message: "Tavily این کلید را نپذیرفت (HTTP 401)." };
    }
    if (res.status === 429) {
      return { id: "tavily", status: "rate_limited", message: "محدودیت موقت بررسی وضعیت Tavily اعمال شده است." };
    }
    return { id: "tavily", status: "unavailable", message: `Tavily پاسخ خطا داد (HTTP ${res.status}).` };
  } catch {
    return { id: "tavily", status: "unavailable", message: "اتصال به Tavily برقرار نشد یا زمان بررسی تمام شد." };
  }
}

async function checkConnectionStatus(env: Env): Promise<ConnectionStatusPayload> {
  if (connectionStatusCache && Date.now() < connectionStatusCache.expiresAt) {
    return connectionStatusCache.payload;
  }
  if (connectionStatusInFlight) return connectionStatusInFlight;

  connectionStatusInFlight = (async () => {
    const checks = await Promise.all([
      Promise.resolve({ id: "worker", status: "connected" as const, message: "این پاسخ از Worker فعال ارائه شده است." }),
      (async (): Promise<ConnectionCheck> => {
        try {
          await env.AI.run(LLM_MODEL, {
            messages: [{ role: "user", content: "Reply with OK." }],
            max_tokens: 1,
            temperature: 0,
          });
          return { id: "ai_chat", status: "connected", message: "مدل چت Workers AI پاسخ داد." };
        } catch {
          return { id: "ai_chat", status: "unavailable", message: "مدل چت Workers AI پاسخ نداد." };
        }
      })(),
      (async (): Promise<ConnectionCheck> => {
        try {
          const result = (await env.AI.run(EMBEDDING_MODEL, { text: ["status"] })) as any;
          if (!Array.isArray(result?.data) || !result.data[0]?.length) throw new Error("embedding unavailable");
          return { id: "ai_embedding", status: "connected", message: "مدل embedding برای RAG پاسخ داد." };
        } catch {
          return { id: "ai_embedding", status: "unavailable", message: "مدل embedding برای RAG پاسخ نداد." };
        }
      })(),
      (async (): Promise<ConnectionCheck> => {
        try {
          await env.VECTORIZE.describe();
          return { id: "vectorize", status: "connected", message: "Index وکتوری پاسخ داد." };
        } catch {
          return { id: "vectorize", status: "unavailable", message: "Index وکتوری در دسترس نیست." };
        }
      })(),
      (async (): Promise<ConnectionCheck> => {
        try {
          const res = await fetch(`${EDGE_SEARCH_URL}?q=${encodeURIComponent("Cloudflare Workers")}`, {
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) return { id: "edgesearch", status: "unavailable", message: `EdgeSearch پاسخ خطا داد (HTTP ${res.status}).` };
          const data = (await res.json()) as any;
          if (!Array.isArray(data?.results)) throw new Error("unexpected response");
          return { id: "edgesearch", status: "connected", message: "EdgeSearch پاسخ داد؛ این لایه جستجوی اصلی است." };
        } catch {
          return { id: "edgesearch", status: "unavailable", message: "EdgeSearch پاسخ نداد یا زمان بررسی تمام شد." };
        }
      })(),
      checkTavilyStatus(env),
      checkGitHubStatus(env),
    ]);
    const payload: ConnectionStatusPayload = { checkedAt: new Date().toISOString(), checks };
    connectionStatusCache = { expiresAt: Date.now() + CONNECTION_STATUS_CACHE_MS, payload };
    return payload;
  })();

  try {
    return await connectionStatusInFlight;
  } finally {
    connectionStatusInFlight = null;
  }
}

// ---------- فیلتر امنیتی: حذف کاراکترهای چینی/ژاپنی/کره‌ای از جواب چت ----------
function stripCJK(s: string): string {
  if (!s) return s;
  return s
    .replace(
      /[\u3000-\u303F\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/g,
      ""
    )
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([،.!؟:؛])/g, "$1");
}

// ---------- پاک‌سازی تاریخچه مکالمه از کلاینت ----------
function sanitizeHistory(raw: any): any[] {
  if (!Array.isArray(raw)) return [];
  const out: any[] = [];
  for (const m of raw.slice(-16)) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
    const content = String(m.content ?? "").slice(0, 2000);
    if (content) out.push({ role: m.role, content });
  }
  return out;
}

function isExplicitColabRequest(text: string): boolean {
  const normalized = text.toLowerCase();
  return ["colab", "کلب", "کولب", "کولاب", "ipynb"].some((term) => normalized.includes(term));
}

function colabRequestMismatch(text: string): string | null {
  const normalized = text.toLowerCase();
  if (!isExplicitColabRequest(text)) return "برای ساخت لینک باید در خود پیام هم صریحاً Colab را درخواست کنید.";
  const requiresPrivateOnly = [
    "لینک خصوصی", "ذخیره خصوصی", "ذخیرهٔ خصوصی", "به صورت خصوصی", "به‌صورت خصوصی",
    "خصوصی در drive", "drive خصوصی", "غیرعمومی", "بدون لینک عمومی", "بدون دسترسی عمومی",
    "فقط برای من", "فقط خودم", "private link", "private only", "private drive", "privately",
    "only me", "not public", "no public link",
  ].some((term) => normalized.includes(term));
  const asksWorkerDriveUpload = [
    "از طرف worker", "توسط worker", "worker به drive", "worker در drive",
    "آپلود مستقیم از پنل", "آپلود مستقیم توسط پنل", "upload directly to drive",
    "directly from the worker", "worker upload", "automatically upload to drive",
  ].some((term) => normalized.includes(term));
  if (requiresPrivateOnly || asksWorkerDriveUpload) {
    return "این Worker فقط لینک عمومی موقت ۲۴ساعته می‌سازد و مستقیماً در Google Drive نمی‌نویسد؛ درخواست شما به ذخیرهٔ خصوصی یا آپلود مستقیم نیاز دارد، پس notebook ساخته نشد. اگر لینک موقت عمومی برای بازکردن در Colab و سپس File → Copy to Drive برایتان قابل قبول است، درخواست را با همین قید تکرار کنید.";
  }
  return null;
}

// درخواست ساخت تصویر را از چت به‌صورت صریح تشخیص می‌دهیم؛ تحلیل پیوست تصویر مسیر جداگانه دارد.
function isImageGenerationRequest(text: string): boolean {
  const t = text.toLowerCase();
  return /(?:عکس|تصویر|نقاشی|طرح|پوستر|illustration|image|picture|photo|draw|generate|create)\s*(?:از|برای|بساز|بکش|تولید|درست|کن|نشون|نمایش|ساخت|me|of|about|show|make|create)?/i.test(t)
    && /(?:عکس|تصویر|نقاشی|طرح|پوستر|illustration|image|picture|photo|draw|generate|create)/i.test(t)
    && /(?:بساز|بکش|تولید|درست کن|نشون بده|نمایش بده|به صورت|ساخت|ایجاد|draw|generate|create|show me|make me|as an image|in an image)/i.test(t);
}

async function makeImagePrompt(env: Env, requestText: string): Promise<string> {
  const response = await env.AI.run(LLM_MODEL, {
    messages: [
      { role: "system", content: "Translate the user's image-generation request faithfully into one concise, concrete English prompt for a text-to-image model. Preserve every requested subject, action, emotion, relationship, timeframe, and visual intent. The main subject must appear first. Do not infer a religion, nationality, location, building, symbol, or setting from a person's gender or emotion. Do not substitute an unrelated subject or add flowers, mosques, minarets, religious symbols, animals, or extra people unless explicitly requested. For a romantic request, depict the stated person and tender romantic expression in an ordinary, non-religious setting; if a partner is not specified, do not invent a specific identity. Include only visual details implied by the request. Output only the prompt." },
      { role: "user", content: requestText },
    ],
    // GLM-4.7-Flash enables hidden reasoning by default; with a small output
    // budget it may spend every token thinking and return an empty visible answer.
    chat_template_kwargs: { enable_thinking: false },
    max_tokens: 512,
    temperature: 0.1,
  }) as any;
  const message = response?.choices?.[0]?.message;
  const rawContent = message?.content ?? response?.response ?? "";
  const prompt = typeof rawContent === "string"
    ? rawContent.trim()
    : Array.isArray(rawContent)
      ? rawContent.map((part: any) => typeof part?.text === "string" ? part.text : "").join(" ").trim()
      : "";
  if (!prompt) throw new Error("مدل نتوانست توصیف دقیق تصویر را بسازد.");
  return prompt.slice(0, MAX_IMAGE_PROMPT_CHARS);
}

// ---------- لوپ اصلی ایجنت ----------
async function runAgent(
  env: Env,
  userMessage: string,
  history: any[] = [],
  mode: AgentMode = "normal",
  publicOrigin?: string
): Promise<{
  answer: string;
  tools: string[];
  thinking: string;
  codes: string[];
  notebooks: ColabNotebookLink[];
}> {
  const toolsUsed: string[] = [];
  const thinkParts: string[] = [];
  const codesRun: string[] = [];
  const notebooks: ColabNotebookLink[] = [];
  const colabFeatureEnabled = mode === "obedient" && isExplicitColabRequest(userMessage);
  const activeTools = colabFeatureEnabled
    ? TOOLS
    : TOOLS.filter((tool) => tool?.function?.name !== "create_colab_notebook");
  const modePrompt = mode === "skeptic"
    ? SYSTEM_SKEPTIC
    : mode === "obedient"
      ? SYSTEM_OBEDIENT
      : SYSTEM_NORMAL;
  const messages: any[] = [
    {
      role: "system",
      content: modePrompt + (colabFeatureEnabled
        ? "\n\nدر این پنل روش Colab فقط ساخت notebook و لینک عمومی موقت با TTL برابر ۲۴ ساعت است؛ هرکس URL را داشته باشد تا زمان انقضا محتوای notebook را می‌بیند. اگر کاربر نسخه‌ای در Drive می‌خواهد، پس از بازشدن notebook در Colab راهنمایی‌اش کن خودش از File → Copy to Drive / Save a copy in Drive استفاده کند؛ این کار با حساب کاربر داخل Colab انجام می‌شود و Worker نه به Drive وصل می‌شود و نه فایل را آنجا آپلود می‌کند. نسخهٔ ذخیره‌شده در Drive به انقضای لینک موقت Worker وابسته نیست. اگر کاربر لینک عمومی موقت را نمی‌خواهد، خصوصی‌بودن را الزام کرده یا آپلود مستقیم Worker را خواسته، ابزار ساخت را اجرا نکن و محدودیت را شفاف بگو. ابزار فقط notebook و لینک می‌سازد؛ هیچ سلولی را اجرا نکن. هرگز credential یا API token را در سلول‌ها جاسازی نکن."
        : ""),
    },
    ...history,
    { role: "user", content: userMessage },
  ];

  // فراخوانی مدل با بودجه توکن قابل تنظیم
  // temperature پایین‌تر = جواب‌های پایدارتر و کم‌تر آشفته
  const callLLM = async (maxTokens: number) =>
    (await env.AI.run(LLM_MODEL, {
      messages,
      tools: activeTools,
      tool_choice: "auto",
      max_tokens: maxTokens,
      temperature: mode === "obedient" ? 0.1 : 0.3,
    })) as any;

  // حداکثر ۵ دور ابزار تا از لوپ بی‌نهایت جلوگیری بشه
  for (let step = 0; step < 5; step++) {
    let res = await callLLM(3000);

    let toolCalls = res?.tool_calls ?? res?.choices?.[0]?.message?.tool_calls ?? [];
    let message = res?.choices?.[0]?.message ?? res;

    // جمع‌آوری تفکر (reasoning) مدل در همه مراحل
    const reasoning = String(
      message?.reasoning ?? message?.reasoning_content ?? ""
    ).trim();
    if (reasoning) thinkParts.push(reasoning);

    // اگه مدل ابزار نخواست، جواب نهایی رو برگردون
    if (!toolCalls.length) {
      let content = String(message?.content ?? res?.response ?? "");

      // جواب خالی (مثلاً reasoning کل بودجه رو خورده یا مدل بدون متن متوقف شده)
      // → یک بار با بودجه خیلی بیشتر تلاش مجدد می‌کنیم
      if (!content.trim()) {
        thinkParts.pop(); // تفکر تکراری از تلاش اول حذف بشه
        res = await callLLM(9000);
        toolCalls =
          res?.tool_calls ?? res?.choices?.[0]?.message?.tool_calls ?? [];
        message = res?.choices?.[0]?.message ?? res;
        const r2 = String(
          message?.reasoning ?? message?.reasoning_content ?? ""
        ).trim();
        if (r2) thinkParts.push(r2);

        if (!toolCalls.length) {
          content = String(message?.content ?? res?.response ?? "");
        }
      }

      if (!toolCalls.length) {
        return {
          answer: stripCJK(content),
          tools: toolsUsed,
          thinking: stripCJK(thinkParts.join("\n\n")).slice(0, 4000),
          codes: codesRun,
          notebooks,
        };
      }
    }

    // پیام دستیار رو به تاریخچه اضافه کن
    messages.push({
      role: "assistant",
      content: message?.content ?? null,
      tool_calls: toolCalls,
    });

    // هر ابزار رو اجرا کن و نتیجه رو برگردون
    for (const call of toolCalls) {
      const name = call.name ?? call.function?.name;
      if (name) toolsUsed.push(name);
      const rawArgs = call.arguments ?? call.function?.arguments ?? {};
      const args = typeof rawArgs === "string" ? JSON.parse(rawArgs) : rawArgs;
      let result: any = "";

      try {
        if (name === "rag_search") {
          result = await runRagSearch(env, args.query);
        } else if (name === "web_search") {
          result = await runWebSearch(env, args.query);
        } else if (name === "create_colab_notebook") {
          if (mode !== "obedient" || !publicOrigin) {
            result = { ok: false, error: "Colab notebook generation is available only in obedient mode." };
          } else if (colabRequestMismatch(userMessage)) {
            result = { ok: false, error: colabRequestMismatch(userMessage) };
          } else if (notebooks.length > 0) {
            result = { ok: false, error: "Only one Colab notebook may be created per request." };
          } else {
            result = await createColabNotebook(env, args, publicOrigin);
            if (result?.ok && result.notebook) notebooks.push(result.notebook);
          }
        } else if (name === "translate") {
          result = await runTranslate(env, args.text, args.target_lang);
        } else if (name === "run_code") {
          const code = String(args.code ?? "");
          codesRun.push(code.slice(0, 500));
          result = runCode(code);
        } else if (name === "run_program") {
          const language = String(args.language ?? "python");
          const prog = String(args.code ?? "");
          codesRun.push(`[${language}] ${prog.slice(0, 500)}`);
          result = await execExternalProgram(env, language, prog);
        } else {
          result = `ابزار ناشناخته: ${name}`;
        }
      } catch (e: any) {
        result = `خطا در اجرای ${name}: ${e?.message ?? e}`;
      }

      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: typeof result === "string" ? result : JSON.stringify(result),
      });
    }
  }

  return {
    answer: mode === "obedient"
      ? "ناموفق ماند: درخواست به سقف ۵ دور ابزار رسید و کامل نشد؛ محدودیت تعداد مراحل ایجنت."
      : "به سقف مراحل رسیدم، لطفاً سوال رو ساده‌تر بپرس.",
    tools: toolsUsed,
    thinking: stripCJK(thinkParts.join("\n\n")).slice(0, 4000),
    codes: codesRun,
    notebooks,
  };
}

// ---------- روت‌های Worker ----------
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Public, read-only notebook delivery; notebook IDs are random and expire in KV.
    if (url.pathname.startsWith("/colab-public/")) {
      const corsHeaders = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "cross-origin",
      };
      if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405, headers: { ...corsHeaders, Allow: "GET, OPTIONS" } });
      }
      const publicNotebook = isPublicColabPath(url.pathname);
      if (!publicNotebook) return new Response("Not found", { status: 404, headers: corsHeaders });
      if (!env.COLAB_STORE) return new Response("Temporary notebook storage is not configured.", { status: 503, headers: corsHeaders });
      const notebook = await readPublicColabNotebook(env, publicNotebook.id);
      if (!notebook) return new Response("Notebook not found or expired.", { status: 404, headers: corsHeaders });
      return new Response(notebook, {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'inline; filename="colab-notebook.ipynb"',
        },
      });
    }

    const origin = request.headers.get("Origin");
    const cors = {
      "Access-Control-Allow-Origin": origin || "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key, X-Panel-Session, X-Panel-Request",
      "Vary": "Origin",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (url.pathname === "/panel/login" && request.method === "POST") {
      const configuredPassword = env.PANEL_PASSWORD;
      if (!configuredPassword) {
        return securityError("پنل هنوز پیکربندی نشده است.", 503, cors);
      }
      const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
      const suppliedPassword = typeof body?.password === "string" ? body.password : "";
      if (!validPanelPassword(suppliedPassword, configuredPassword)) {
        return securityError("رمز واردشده نادرست است.", 401, cors);
      }
      const session = await createPanelSession(configuredPassword);
      return Response.json(
        { ok: true, session },
        {
          headers: {
            ...cors,
            "Set-Cookie": panelSessionCookie(session),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    if (url.pathname === "/panel/logout" && request.method === "POST") {
      return Response.json(
        { ok: true },
        { headers: { ...cors, "Set-Cookie": clearedPanelSessionCookie() } },
      );
    }

    const panelSession = await panelSessionFromRequest(request, env);
    const apiKeyAuthorized = hasApiKey(request, env);
    const authorized = Boolean(panelSession) || apiKeyAuthorized;
    if (isPanelApiCall(request) && !authorized) {
      return securityError("برای استفاده از پنل وارد شوید.", 401, cors);
    }

    // These routes belong to the authenticated panel. The app uses the
    // key-protected long API routes below.

    // These routes belong to the authenticated panel. The app uses the
    // key-protected long API routes for chat instead of these panel routes.
    const panelOnlyPaths = new Set([
      // The legacy chat route is for the authenticated panel. The Android app
      // uses only the key-protected long API routes below.
      "/chat",
      "/ingest",
      "/analyze-image",
      "/generate-image",
      "/transcribe",
      "/connection-status",
      "/debug-exec",
      "/debug-code",
      "/debug-search",
      "/debug-rag",
      "/translate",
    ]);
    if (panelOnlyPaths.has(url.pathname) && !authorized) {
      return securityError("برای دسترسی به این عملیات وارد پنل شوید.", 401, cors);
    }

    const isLongApiChat = url.pathname === API_PATH;
    if (isLongApiChat && request.method !== "POST") {
      return securityError("این endpoint فقط POST را می‌پذیرد.", 405, cors);
    }
    if (isLongApiChat && !hasValidApiKey(request, url.pathname, env)) {
      return securityError("کلید API معتبر نیست.", 401, cors);
    }

    // --- تبدیل گفتار به متن برای گفتگوی صوتی فارسی (یک نوبت ضبط‌شده) ---
    if (url.pathname === "/transcribe" && request.method === "POST") {
      const respond = (payload: unknown, status = 200) =>
        Response.json(payload, { status, headers: { ...cors, "cache-control": "no-store" } });
      let form: FormData;
      try { form = await request.formData(); } catch { return respond({ error: "فایل صوتی معتبر نیست." }, 400); }
      const audio = form.get("audio");
      if (!(audio instanceof File) || !audio.size) return respond({ error: "صدایی دریافت نشد." }, 400);
      if (audio.size > 12 * 1024 * 1024) return respond({ error: "حداکثر اندازهٔ صدا ۱۲ MiB است." }, 413);
      const contentType = audio.type || "audio/webm";
      if (!contentType.startsWith("audio/")) return respond({ error: "قالب فایل باید صوتی باشد." }, 415);
      try {
        const bytes = new Uint8Array(await audio.arrayBuffer());
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
        }
        const encodedAudio = btoa(binary);
        const result = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
          audio: encodedAudio,
          task: "transcribe",
          language: "fa",
          vad_filter: true,
        } as any) as any;
        const transcript = String(result?.text ?? result?.transcription_info?.text ?? "").trim();
        if (!transcript) return respond({ error: "گفتاری تشخیص داده نشد؛ دوباره ضبط کنید." }, 422);
        return respond({ transcript, model: "@cf/openai/whisper-large-v3-turbo" });
      } catch {
        return respond({ error: "تبدیل صدا به متن ناموفق بود؛ دوباره تلاش کنید." }, 502);
      }
    }

    // --- ۱) اضافه کردن سند به RAG ---
    // POST /ingest  { "text": "...", "source": "نام سند" }
    if (url.pathname === "/ingest" && request.method === "POST") {
      const body = (await request.json()) as any;
      const text = String(body.text ?? "");
      const source = String(body.source ?? "doc");
      if (!text)
        return Response.json(
          { error: "text خالیه" },
          { status: 400, headers: cors }
        );

      const chunks = chunkText(text);
      const emb = (await env.AI.run(EMBEDDING_MODEL, { text: chunks })) as any;
      const vectors = chunks.map((c, i) => ({
        id: `${source}-${Date.now()}-${i}`,
        values: emb.data[i],
        metadata: { text: c, source },
      }));
      await env.VECTORIZE.upsert(vectors);
      return Response.json(
        { ok: true, inserted: vectors.length },
        { headers: cors }
      );
    }

    // --- تحلیل تصویر مخصوص پنل تست؛ داده فقط به Workers AI فرستاده می‌شود ---
    if (url.pathname === "/analyze-image" && request.method === "POST") {
      const respond = (payload: unknown, status = 200) =>
        Response.json(payload, { status, headers: { "cache-control": "no-store" } });
      if (request.headers.get("Origin") !== url.origin && !apiKeyAuthorized) {
        return respond({ error: "درخواست باید از همان مبدأ پنل ارسال شود." }, 403);
      }
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return respond({ error: "بدنهٔ JSON نامعتبر است." }, 400);
      }

      const question = typeof body.question === "string" ? body.question.trim() : "";
      if (!question) return respond({ error: "پرسش دربارهٔ تصویر خالی است." }, 400);
      if (question.length > 4000) return respond({ error: "پرسش از سقف ۴٬۰۰۰ نویسه بیشتر است." }, 413);
      if (typeof body.image !== "string") return respond({ error: "تصویر ارسال نشده است." }, 400);

      const image = body.image;
      if (image.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 32) {
        return respond({ error: "اندازهٔ تصویر از سقف ۳ MiB بیشتر است." }, 413);
      }
      const imageMatch = /^data:(image\/(?:jpeg|png|webp));base64,((?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?)$/.exec(image);
      if (!imageMatch || !imageMatch[2]) {
        return respond({ error: "فقط تصویر JPG، PNG یا WebP معتبر پذیرفته می‌شود." }, 400);
      }
      const base64 = imageMatch[2];
      const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
      const imageBytes = Math.floor(base64.length * 3 / 4) - padding;
      if (imageBytes <= 0) return respond({ error: "فایل تصویر خالی است." }, 400);
      if (imageBytes > MAX_IMAGE_BYTES) {
        return respond({ error: "اندازهٔ تصویر از سقف ۳ MiB بیشتر است." }, 413);
      }

      let result: any;
      try {
        result = await env.AI.run(VISION_MODEL, {
          task: isImageGenerationRequest(question) ? "caption" : "query",
          image,
          ...(isImageGenerationRequest(question)
            ? { caption_length: "long" }
            : { question, reasoning: false }),
          max_tokens: 512,
          temperature: 0.2,
          stream: false,
        } as any) as any;
      } catch {
        return respond({ error: "تحلیل تصویر با Workers AI ناموفق بود؛ دوباره تلاش کنید." }, 502);
      }

      const inner = result?.result && typeof result.result === "object" ? result.result : result;
      const rawAnswer =
        typeof inner?.answer === "string" ? inner.answer
          : typeof inner?.caption === "string" ? inner.caption
            : typeof result?.answer === "string" ? result.answer
              : typeof result?.caption === "string" ? result.caption
                : typeof result?.response === "string" ? result.response
                  : "";
      const answer = rawAnswer.trim();
      if (!answer) return respond({ error: "مدل برای این تصویر پاسخی برنگرداند." }, 502);

      if (isImageGenerationRequest(question)) {
        try {
          const prompt = await makeImagePrompt(
            env,
            `Reference image description: ${answer}\nUser request: ${question}`
          );
          const generated = await env.AI.run(IMAGE_GENERATION_MODEL, { prompt, steps: 4 } as any) as any;
          const generatedImage = typeof generated?.image === "string" ? generated.image : "";
          const valid = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
          if (!generatedImage || generatedImage.length > MAX_GENERATED_IMAGE_CHARS || !valid.test(generatedImage)) {
            throw new Error("خروجی تصویر معتبر نبود.");
          }
          return respond({
            answer: "تصویر جدید بر اساس عکس ارسالی و درخواست شما ساخته شد.",
            image: `data:image/jpeg;base64,${generatedImage}`,
            tools: ["analyze_image", "generate_image"],
            model: IMAGE_GENERATION_MODEL,
            visionModel: VISION_MODEL,
          });
        } catch (e: any) {
          return respond({ error: `ساخت تصویر از روی عکس انجام نشد: ${String(e?.message ?? e)}` }, 502);
        }
      }

      return respond({ answer, model: VISION_MODEL });
    }

    // --- ساخت تصویر فقط در پنل تست ---
    if (url.pathname === "/generate-image" && request.method === "POST") {
      const respond = (payload: unknown, status = 200) =>
        Response.json(payload, { status, headers: { "cache-control": "no-store" } });
      if (request.headers.get("Origin") !== url.origin && !apiKeyAuthorized) {
        return respond({ error: "درخواست باید از همان مبدأ پنل ارسال شود." }, 403);
      }
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return respond({ error: "بدنهٔ JSON نامعتبر است." }, 400);
      }

      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (!prompt) return respond({ error: "توصیف تصویر خالی است." }, 400);
      if (prompt.length > MAX_IMAGE_PROMPT_CHARS) {
        return respond({ error: "توصیف تصویر از سقف ۲٬۰۴۸ نویسه بیشتر است." }, 413);
      }

      let result: any;
      let translatedPrompt = "";
      try {
        // این endpoint هم از متن فارسی/طبیعی استفاده می‌کند؛ ارسال مستقیم متن خام به FLUX
        // باعث افت درک موضوع می‌شود. مسیر چت و تب مستقل هر دو باید از prompt یکسان استفاده کنند.
        translatedPrompt = await makeImagePrompt(env, prompt);
        result = await env.AI.run(IMAGE_GENERATION_MODEL, { prompt: translatedPrompt, steps: 4 } as any) as any;
      } catch (e: any) {
        return respond({ error: `ساخت تصویر با Workers AI ناموفق بود: ${String(e?.message ?? "دوباره تلاش کنید.")}` }, 502);
      }

      const image = typeof result?.image === "string" ? result.image : "";
      const validBase64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
      if (!image || image.length > MAX_GENERATED_IMAGE_CHARS || !validBase64.test(image)) {
        return respond({ error: "مدل خروجی تصویر معتبری برنگرداند." }, 502);
      }
      return respond({ image: `data:image/jpeg;base64,${image}`, model: IMAGE_GENERATION_MODEL });
    }

    // --- ۲) چت با ایجنت (با تاریخچه مکالمه) ---
    // POST /chat  { "message": "سوال تو", "history": [...] }
    if ((url.pathname === "/chat" || isLongApiChat) && request.method === "POST") {
      const body = (await request.json()) as any;
      const message = String(body.message ?? "");
      if (!message)
        return Response.json(
          { error: "message خالیه" },
          { status: 400, headers: cors }
        );

      const history = sanitizeHistory(body.history);
      const requestedMode = String(body.mode ?? "normal");
      const mode: AgentMode = requestedMode === "skeptic"
        ? "skeptic"
        : requestedMode === "obedient"
          ? "obedient"
          : "normal";
      // درخواست صریح ساخت تصویر مستقیماً به مسیر image-generation می‌رود، نه چت متنی و function calling.
      if (isImageGenerationRequest(message)) {
        try {
          const prompt = await makeImagePrompt(env, message);
          const generated = await env.AI.run(IMAGE_GENERATION_MODEL, { prompt, steps: 4 } as any) as any;
          const image = typeof generated?.image === "string" ? generated.image : "";
          const valid = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
          if (!image || image.length > MAX_GENERATED_IMAGE_CHARS || !valid.test(image)) throw new Error("خروجی تصویر معتبر نبود.");
          return Response.json({ answer: "تصویر بر اساس درخواست شما ساخته شد.", image: `data:image/jpeg;base64,${image}`, tools: ["generate_image"], mode, thinking: "", codes: [], notebooks: [] }, { headers: cors });
        } catch (e: any) {
          return Response.json({ error: `ساخت تصویر انجام نشد: ${String(e?.message ?? e)}` }, { status: 502, headers: cors });
        }
      }

      const { answer, tools, thinking, codes, notebooks } = await runAgent(
        env,
        message,
        history,
        mode,
        url.origin
      );
      return Response.json(
        { answer, tools, mode, thinking, codes, notebooks },
        { headers: cors }
      );
    }

    // --- وضعیت اتصال سرویس‌ها (فقط بررسی؛ بدون نمایش یا تغییر سکرت‌ها) ---
    if (url.pathname === "/connection-status" && request.method === "GET") {
      const cacheKey = new Request(`${url.origin}/connection-status`, { method: "GET" });
      const cached = await caches.default.match(cacheKey);
      if (cached) return cached;

      const status = await checkConnectionStatus(env);
      const response = Response.json(status, {
        headers: { ...cors, "cache-control": "public, max-age=60" },
      });
      ctx.waitUntil(caches.default.put(cacheKey, response.clone()).catch(() => {}));
      return response;
    }

    // --- ۴) پنل تست وب ---
    if (url.pathname === "/panel" && request.method === "GET") {
      if (!panelSession) {
        return new Response(PANEL_LOGIN_HTML, {
          status: 401,
          headers: {
            ...cors,
            "content-type": "text/html; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      }
      const panelHtml = PANEL_HTML
        .replace(
          "__COLAB_PUBLIC_READY_JSON__",
          JSON.stringify(Boolean(env.COLAB_STORE)),
        )
        .replace("__PANEL_SESSION_JSON__", JSON.stringify(panelSession))
        .replace(
          "__API_INFO_JSON__",
          JSON.stringify({
            path: API_PATH,
            origin: url.origin,
            keys: [
              env.APP_API_KEY ? { label: "APP_API_KEY", value: env.APP_API_KEY } : null,
              env.APP_API_KEY_PRIMARY ? { label: "PRIMARY", value: env.APP_API_KEY_PRIMARY } : null,
              env.APP_API_KEY_SECONDARY ? { label: "SECONDARY", value: env.APP_API_KEY_SECONDARY } : null,
            ].filter(Boolean),
          }),
        );
      return new Response(panelHtml, {
        headers: {
          ...cors,
          "cross-origin-opener-policy": "same-origin-allow-popups",
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }

    // --- debug: تست مستقیم اجرای کد ---
    if (url.pathname === "/debug-exec" && request.method === "POST") {
      const body: any = await request
        .clone()
        .json()
        .catch(() => ({}));
      const language = String(body.language ?? "python");
      const code = String(body.code ?? "print(6*7)");
      const out = await execExternalProgram(env, language, code);
      return Response.json({ out }, { headers: cors });
    }

    if (url.pathname === "/debug-code" && request.method === "POST") {
      const body = (await request.json()) as any;
      return Response.json(
        { result: runCode(String(body.code ?? "")) },
        { headers: cors }
      );
    }

    // --- debug: تست جستجوی دو لایه‌ای ---
    if (url.pathname === "/debug-search" && request.method === "POST") {
      const body = (await request.json()) as any;
      const r = await runWebSearch(env, String(body.query ?? ""));
      return Response.json(r, { headers: cors });
    }

    // --- debug: تست RAG بدون ایجنت ---
    if (url.pathname === "/debug-rag" && request.method === "POST") {
      const body = (await request.json()) as any;
      const hits = await runRagSearch(env, String(body.query ?? ""));
      return Response.json({ hits }, { headers: cors });
    }

    // --- ۳) ترجمه مستقیم (بدون ایجنت) ---
    // POST /translate  { "text": "...", "target_lang": "fa" }
    if (url.pathname === "/translate" && request.method === "POST") {
      const body = (await request.json()) as any;
      const out = await runTranslate(
        env,
        String(body.text ?? ""),
        String(body.target_lang ?? "fa")
      );
      return Response.json({ translation: out }, { headers: cors });
    }

    return Response.json(
      { ok: true, endpoints: ["/ingest", "/chat", "/translate"] },
      { headers: cors }
    );
  },
} satisfies ExportedHandler<Env>;
