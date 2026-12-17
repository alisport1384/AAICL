# راهنمای کامل: ایجنت رایگان روی Cloudflare با GLM-4.7-Flash

> **مدل اصلی:** `@cf/zai-org/glm-4.7-flash` — سریع، چندزبانه (۱۰۰+ زبان)، دارای Function Calling و Reasoning، کانتکست ۱۳۱,۰۷۲ توکن
> **مدل embedding:** `@cf/baai/bge-m3` — چندزبانه (فارسی/انگلیسی/عربی...)، ۱۰۲۴ بُعد
> **تاریخ مستند:** ۱۷ دسامبر ۲۰۲۶

---

## ✅ وضعیت استقرار (نسخه فعلی)

| آیتم | وضعیت |
|---|---|
| Worker | ✅ دیپلوی شده: `https://flash-agent.alisport1384.workers.dev` |
| ایندکس Vectorize (`flash-docs`) | ✅ ساخته شده — ۱۰۲۴ بُعد، cosine |
| چت + RAG | ✅ تست شده — جواب‌ها از سند ذخیره‌شده استخراج می‌شه |
| ترجمه | ✅ تست شده — فارسی، عربی، ترکی... با خط بومی |
| جستجوی وب | ⏳ منتظر کلید رایگان Tavily (مرحله ۳) |
| کد | `/home/user/flash-agent/` |

**تست موفق RAG:** سند «۷ روز مرجوعی + شماره ۰۲۱-۱۲۳۴۵۶۷۸» ذخیره شد، سوال «قوانین مرجوعی چیه؟» دقیقاً همین جزئیات رو برگرداند (امتیاز شباهت ۰.۵۵).

---

## فهرست

1. [معماری کلی](#1-معماری-کلی)
2. [پیش‌نیازها](#2-پیش-نیازها)
3. [مرحله ۱: پروژه Worker](#3-مرحله-۱-پروژه-worker)
4. [مرحله ۲: ایندکس Vectorize](#4-مرحله-۲-ایندکس-vectorize)
5. [مرحله ۳: کلید Tavily برای جستجو](#5-مرحله-۳-کلید-tavily-برای-جستجو)
6. [مرحله ۴: کد Worker (نسخه نهایی)](#6-مرحله-۴-کد-worker-نسخه-نهایی)
7. [مرحله ۵: دیپلوی و تست](#7-مرحله-۵-دیپلوی-و-تست)
8. [مرحله ۶: اتصال اپ تو](#8-مرحله-۶-اتصال-اپ-تو)
9. [سهمیه رایگان و محاسبه هزینه](#9-سهمیه-رایگان-و-محاسبه-هزینه)
10. [رفع اشکال](#10-رفع-اشکال)
11. [منابع](#11-منابع)

---

## ۱. معماری کلی

```
کاربر / اپ تو
      │
      ▼
Worker (Cloudflare) ── رایگان، ۱۰۰,۰۰۰ درخواست در روز
      │
      ├──► Workers AI: @cf/zai-org/glm-4.7-flash  (مغز ایجنت + ترجمه)
      ├──► Workers AI: @cf/baai/bge-m3            (embedding چندزبانه برای RAG)
      ├──► Vectorize: دیتابیس وکتوری برای RAG (رایگان)
      └──► Tavily API: جستجوی وب (۱,۰۰۰ کردیت رایگان در ماه)
```

**چرخه کار ایجنت:**
1. کاربر سوال می‌پرسه
2. مدل تصمیم می‌گیره: جواب مستقیم بدم؟ یا از RAG استفاده کنم؟ یا وب رو بگردم؟ یا ترجمه کنم؟
3. اگه ابزار خواست، Worker اون ابزار رو اجرا می‌کنه و نتیجه رو به مدل برمی‌گردونه
4. مدل جواب نهایی رو می‌سازه (حداکثر ۵ دور ابزار)

وقتی کسی سوال نمی‌پرسه، هیچی اجرا نمی‌شه و هزینه صفره.

---

## ۲. پیش‌نیازها

- ✅ اکانت Cloudflare (با توکن API — قبلاً ست شده)
- ✅ Node.js 20
- ⏳ کلید رایگان Tavily (فقط برای جستجوی وب)

---

## ۳. مرحله ۱: پروژه Worker

پروژه از قبل ساخته شده: `/home/user/flash-agent/`

**ساختار:**
```
flash-agent/
├── wrangler.jsonc    # تنظیمات: binding های AI و VECTORIZE
├── package.json
├── tsconfig.json
└── src/
    └── index.ts      # کد اصلی ایجنت
```

**`wrangler.jsonc`:**
```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "flash-agent",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-01",
  "ai": {
    "binding": "AI"
  },
  "vectorize": [
    {
      "binding": "VECTORIZE",
      "index_name": "flash-docs"
    }
  ]
}
```

**دستور دیپلوی (در پوشه پروژه):**
```bash
export XDG_CONFIG_HOME=/home/user/.wrangler-config
export CLOUDFLARE_API_TOKEN=$(cat /home/user/.cf_token)
export CLOUDFLARE_ACCOUNT_ID=480f337af2767befe84484307d4ff09c
npx wrangler deploy
```

---

## ۴. مرحله ۲: ایندکس Vectorize

ایندکس با مدل `bge-m3` ساخته شده (۱۰۲۴ بُعد، چندزبانه):

```bash
npx wrangler vectorize create flash-docs --dimensions=1024 --metric=cosine
```

> ⚠️ **قانون طلایی RAG:** مدل embedding سند و سوال باید یکی باشه و ابعاد ایندکس باید باهاش بخونه. تغییر بعد از ساخت ممکن نیست.
>
> 💡 **چرا bge-m3؟** مدل قبلی (`bge-base-en-v1.5`) فقط انگلیسی بود و برای متن فارسی امتیاز شباهت زیر آستانه می‌افتاد. `bge-m3` هم فارسی رو می‌فهمه هم ارزون‌تره (۱,۰۷۵ Neuron در برابر ۶,۰۵۸).

---

## ۵. مرحله ۳: کلید Tavily برای جستجو

جستجوی وب تنها بخشیه که هنوز فعال نیست. برای فعال‌شدنش:

۱. برو به `tavily.com` و ثبت‌نام کن (رایگان، بدون کارت)
۲. از داشبورد، `API Key` رو کپی کن (پلن رایگان: ۱,۰۰۰ کردیت در ماه، هر جستجوی `basic` یک کردیت)
۳. کلید رو بده تا با دستور زیر ست بشه:

```bash
export XDG_CONFIG_HOME=/home/user/.wrangler-config
export CLOUDFLARE_API_TOKEN=$(cat /home/user/.cf_token)
export CLOUDFLARE_ACCOUNT_ID=480f337af2767befe84484307d4ff09c
cd /home/user/flash-agent
npx wrangler secret put TAVILY_API_KEY
# سپس کلید رو پیست کن و Enter بزن
npx wrangler deploy
```

> کلید هرگز تو کد فرانت‌اند قرار نمی‌گیره؛ فقط تو Worker (Secret) ذخیره می‌شه.

---

## ۶. مرحله ۴: کد Worker (نسخه نهایی)

فایل `src/index.ts` — همین کد الان دیپلوی شده:

```typescript
// ============================================================
// ایجنت Flash روی Cloudflare
// چت + RAG + جستجوی وب + ترجمه + تولز
// ============================================================

export interface Env {
  AI: Ai;
  VECTORIZE: Vectorize;
  TAVILY_API_KEY: string;
}

const LLM_MODEL = "@cf/zai-org/glm-4.7-flash";
const EMBEDDING_MODEL = "@cf/baai/bge-m3"; // چندزبانه، ۱۰۲۴ بُعد

// ---------- ابزارهایی که مدل می‌تونه صدا بزنه ----------
const TOOLS = [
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

// ---------- اجرای ابزار جستجوی وب (Tavily) ----------
async function runWebSearch(env: Env, query: string) {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: env.TAVILY_API_KEY,
      query,
      max_results: 5,
      search_depth: "basic", // basic = ۱ کردیت
    }),
  });
  if (!res.ok) {
    return { error: `Tavily error: ${res.status}` };
  }
  const data = (await res.json()) as any;
  return (data.results ?? []).map((r: any) => ({
    title: r.title,
    url: r.url,
    content: r.content,
  }));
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

// ---------- لوپ اصلی ایجنت ----------
async function runAgent(env: Env, userMessage: string) {
  const messages: any[] = [
    {
      role: "system",
      content: `تو یک دستیار هوشمند فارسی هستی.
- اگه سوال درباره اسناد داخلی بود، از rag_search استفاده کن.
- اگه اطلاعات به‌روز لازم بود، از web_search استفاده کن.
- اگه کاربر خواست ترجمه کنه، از translate استفاده کن.
- همیشه به زبان کاربر جواب بده.`,
    },
    { role: "user", content: userMessage },
  ];

  // حداکثر ۵ دور ابزار تا از لوپ بی‌نهایت جلوگیری بشه
  for (let step = 0; step < 5; step++) {
    const res = (await env.AI.run(LLM_MODEL, {
      messages,
      tools: TOOLS,
      tool_choice: "auto",
      max_tokens: 1500,
    })) as any;

    const toolCalls =
      res?.tool_calls ?? res?.choices?.[0]?.message?.tool_calls ?? [];
    const message = res?.choices?.[0]?.message ?? res;

    // اگه مدل ابزار نخواست، جواب نهایی رو برگردون
    if (!toolCalls.length) {
      return message?.content ?? res?.response ?? "";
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
      const rawArgs = call.arguments ?? call.function?.arguments ?? {};
      const args = typeof rawArgs === "string" ? JSON.parse(rawArgs) : rawArgs;
      let result: any = "";

      try {
        if (name === "rag_search") {
          result = await runRagSearch(env, args.query);
        } else if (name === "web_search") {
          result = await runWebSearch(env, args.query);
        } else if (name === "translate") {
          result = await runTranslate(env, args.text, args.target_lang);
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

  return "به سقف مراحل رسیدم، لطفاً سوال رو ساده‌تر بپرس.";
}

// ---------- روت‌های Worker ----------
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    // --- ۱) اضافه کردن سند به RAG ---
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

    // --- ۲) چت با ایجنت ---
    if (url.pathname === "/chat" && request.method === "POST") {
      const body = (await request.json()) as any;
      const message = String(body.message ?? "");
      if (!message)
        return Response.json(
          { error: "message خالیه" },
          { status: 400, headers: cors }
        );

      const answer = await runAgent(env, message);
      return Response.json({ answer }, { headers: cors });
    }

    // --- debug: تست RAG بدون ایجنت ---
    if (url.pathname === "/debug-rag" && request.method === "POST") {
      const body = (await request.json()) as any;
      const hits = await runRagSearch(env, String(body.query ?? ""));
      return Response.json({ hits }, { headers: cors });
    }

    // --- ۳) ترجمه مستقیم (بدون ایجنت) ---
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
      { ok: true, endpoints: ["/ingest", "/chat", "/translate", "/debug-rag"] },
      { headers: cors }
    );
  },
} satisfies ExportedHandler<Env>;
```

---

## ۷. مرحله ۵: دیپلوی و تست

**دیپلوی:**
```bash
npx wrangler deploy
```

**تست‌های انجام‌شده (همه موفق):**

```bash
# ۱) ذخیره سند
curl -X POST https://flash-agent.alisport1384.workers.dev/ingest \
  -H "Content-Type: application/json" \
  -d '{"text":"قوانین مرجوعی: مشتری تا ۷ روز ...","source":"rules"}'

# ۲) چت RAG — جواب از سند استخراج شد ✅
curl -X POST https://flash-agent.alisport1384.workers.dev/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"قوانین مرجوعی چیه؟"}'

# ۳) ترجمه — «سلام، چطوری هستید؟» ✅
curl -X POST https://flash-agent.alisport1384.workers.dev/translate \
  -H "Content-Type: application/json" \
  -d '{"text":"Hello, how are you?","target_lang":"fa"}'

# ۴) تست مستقیم RAG (بدون ایجنت)
curl -X POST https://flash-agent.alisport1384.workers.dev/debug-rag \
  -H "Content-Type: application/json" \
  -d '{"query":"قوانین مرجوعی چیه؟"}'
```

> ⚠️ حتی در `wrangler dev` هم فراخوانی AI به سرور واقعی می‌ره و از سهمیه Neuron کم می‌کنه.

---

## ۸. مرحله ۶: اتصال اپ تو

اپ تو فقط به این آدرس درخواست می‌فرسته:

```javascript
const res = await fetch("https://flash-agent.alisport1384.workers.dev/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ message: "سوال کاربر" }),
});
const data = await res.json();
console.log(data.answer);
```

**نکته امنیتی:** CORS روی Worker بازه (`*`). برای استفاده عمومی، یه کلید ساده به‌عنوان هدر `X-API-Key` اضافه کن و توی کد Worker چکش کن تا دیگران نتونن سهمیه رو بسوزونن.

---

## ۹. سهمیه رایگان و محاسبه هزینه

### سقف‌های رایگان

| سرویس | سقف رایگان |
|---|---|
| Workers | ۱۰۰,۰۰۰ درخواست در روز |
| Workers AI | ۱۰,۰۰۰ Neuron در روز (ریست نیمه‌شب UTC) |
| Vectorize | ۳۰M queried dimension در ماه + ۵M stored dimension (~۴.۸M وکتور ۱۰۲۴بُعدی) |
| Tavily | ۱,۰۰۰ کردیت در ماه |

### قیمت مدل‌ها به Neuron

| مدل | ورودی (هر M توکن) | خروجی (هر M توکن) |
|---|---|---|
| glm-4.7-flash | ۵,۵۰۰ Neuron | ۳۶,۴۰۰ Neuron |
| bge-m3 (embedding) | ۱,۰۷۵ Neuron | — |

**مثال واقعی:** یه سوال ساده (۱,۰۰۰ توکن ورودی + ۳۰۰ توکن خروجی) ≈ ۱۶ Neuron → حدود **۶۰۰ سوال ساده در روز** رایگان.

سوال پیچیده با RAG + چند دور ابزار: انتظار **۱۵۰ تا ۲۵۰ سوال پیچیده در روز**. وقتی سهمیه تموم بشه، درخواست‌ها تا ریست (نیمه‌شب UTC) خطا می‌دن.

---

## ۱۰. رفع اشکال

| مشکل | علت و راه‌حل |
|---|---|
| خطای 410 Gone | مدل قدیمی صدا زده شده. فقط `@cf/zai-org/glm-4.7-flash`. |
| خطای Neuron تموم شده | سهمیه روزانه تموم شده. تا نیمه‌شب UTC صبر کن یا Paid بگیر. |
| RAG جواب بی‌ربط می‌ده | مدل embedding سند و سوال یکی نیست (الان هر دو `bge-m3`) یا ابعاد ایندکس با مدل نمی‌خونه. با `/debug-rag` امتیازها رو چک کن — بالای ۳۵ صدی خوبه. |
| جستجو کار نمی‌کنه | کلید Tavily با `wrangler secret put TAVILY_API_KEY` ست نشده یا بعد از ست کردن دوباره deploy نشده. |
| ترجمه خالی برمی‌گرده | `max_tokens` کمه و reasoning توکن‌ها رو می‌خوره (الان ۲۰۰۰ هست). |
| ترجمه لاتین برمی‌گرده | پرامپت سیستم باید «native script» رو بخواد (الان اضافه شده). |
| `mkdir ENOTDIR` در wrangler | فایل `~/.config` جای پوشه هست. با `XDG_CONFIG_HOME=/home/user/.wrangler-config` حل شده. |

---

## ۱۱. منابع

- مدل GLM-4.7-Flash: https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/
- قیمت Workers AI: https://developers.cloudflare.com/workers-ai/platform/pricing/
- مدل bge-m3: https://developers.cloudflare.com/workers-ai/models/bge-m3/
- قیمت Vectorize: https://developers.cloudflare.com/vectorize/platform/pricing/
- آموزش RAG: https://developers.cloudflare.com/vectorize/get-started/embeddings/
- محدودیت‌ها: https://developers.cloudflare.com/workers/platform/limits/
- Function Calling: https://developers.cloudflare.com/workers-ai/function-calling/

---

*بر اساس داکیومنت رسمی Cloudflare در دسامبر ۲۰۲۶. قیمت‌ها و سقف‌ها ممکنه تغییر کنن.*
