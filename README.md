# AAICL

ایجنت هوش مصنوعی رایگان روی Cloudflare Workers — فقط وقتی سوال میاد اجرا می‌شه.

## چی داخل این ریپو هست

| مسیر | توضیح |
|---|---|
| [`flash-agent/`](./flash-agent/) | کد کامل Worker: چت + RAG + جستجوی وب + ترجمه + Function Calling |
| [`docs/cloudflare-flash-agent-guide.md`](./docs/cloudflare-flash-agent-guide.md) | راهنمای کامل مرحله‌به‌مرحله (فارسی) |

## معماری

```
اپ / کاربر
   │
   ▼
Cloudflare Worker (رایگان — ۱۰۰K درخواست/روز)
   │
   ├──► Workers AI: @cf/zai-org/glm-4.7-flash   ← مغز ایجنت + ترجمه
   ├──► Workers AI: @cf/moondream/moondream3.1-9B-A2B ← تحلیل تصویر فقط در پنل تست
   ├──► Workers AI: @cf/black-forest-labs/flux-1-schnell ← ساخت تصویر فقط در پنل تست
   ├──► Workers AI: @cf/baai/bge-m3             ← embedding چندزبانه (فارسی)
   ├──► Vectorize                                ← دیتابیس وکتوری RAG
   ├──► لایه ۱: EdgeSearch (جستجوی رایگان خودی)
   └──► لایه ۲: Tavily (پشتیبان — ۱۰۰۰ کردیت رایگان/ماه)
```

## امکانات

- **چت با Function Calling** — مدل خودش تصمیم می‌گیره کدوم ابزار رو صدا بزنه (حداکثر ۵ دور)
- **RAG** — سند بده، ازش بپرس؛ جواب از خود سند استخراج می‌شه
- **تحلیل تصویر در پنل تست** — پرسش همراه تصویر با مدل Moondream 3.1؛ فقط در رابط `/panel`
- **ساخت تصویر در پنل تست** — تبدیل توضیح متنی به تصویر با FLUX.1 Schnell؛ پیش‌نمایش و دانلود از رابط `/panel`
- **جستجوی وب** — اطلاعات به‌روز با Tavily
- **ترجمه** — به ۱۰۰+ زبان با خط بومی
- **کاملاً scale-to-zero** — بدون ترافیک = بدون هزینه

## 🖥 پنل تست وب

**https://flash-agent.alisport1384.workers.dev/panel**

پنل فارسی‌زبان با ۷ تب: چت، ساخت تصویر، اسناد، ترجمه، جستجوی وکتوری، API و وضعیت اتصال. چت سه حالت پاسخ دارد: نرمال، بررسی ادعا و مطیع. در تب چت می‌توان JPG، PNG یا WebP تا ۳ MiB را همراه پرسش برای تحلیل به Moondream 3.1 فرستاد (و در صورت درخواست ساخت/طراحی تصویر بر اساس عکس، ابتدا توصیف تصویر با Moondream گرفته شده و سپس تصویر جدید با FLUX.1 Schnell ساخته و در چت نمایش داده می‌شود). تب ساخت تصویر نیز با FLUX.1 Schnell از پرامپت تصویر می‌سازد و امکان پیش‌نمایش و دانلود می‌دهد. تب «API» آدرس endpoint، کلید(های) API و نمونه `curl` آماده برای همه امکانات را با دکمه کپی نشان می‌دهد. پنل بدون وابستگی خارجی، مستقیم روی Worker سرو می‌شود.

## استقرار سریع

```bash
cd flash-agent
npm install

# متغیرهای محیطی (توکن Cloudflare)
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...

# ایندکس RAG (فقط یک بار)
npx wrangler vectorize create flash-docs --dimensions=1024 --metric=cosine

# کلید جستجو
npx wrangler secret put TAVILY_API_KEY

# رمز پنل و کلید API (مقدارها را در repository ثبت نکنید)
npx wrangler secret put PANEL_PASSWORD
npx wrangler secret put APP_API_KEY

# دیپلوی
npx wrangler deploy

# تست‌های امنیتی (قبل از دیپلوی)
npm run test:security
```

## اندپوینت‌ها

| متد | مسیر | بدنه | توضیح |
|---|---|---|---|
| POST | `/chat` | `{"message": "..."}` | چت با ایجنت (RAG + جستجو + ترجمه) |
| POST | `API_PATH` | `{"message": "..."}` | چت از مسیر طولانی (در `src/config.ts`)؛ نیازمند کلید API |
| POST | `/analyze-image` | `{"question": "...", "image": "data:image/png;base64,..."}` | تحلیل تصویر (Moondream 3.1) و در صورت درخواست طراحی، ساخت تصویر جدید از روی توصیف عکس (FLUX.1 Schnell)؛ JPG/PNG/WebP، حداکثر ۳ MiB |
| POST | `/generate-image` | `{"prompt": "..."}` | ساخت تصویر برای پنل تست با FLUX.1 Schnell؛ پرامپت تا ۲٬۰۴۸ نویسه |
| POST | `/transcribe` | `FormData (audio)` | تبدیل گفتار فارسی به متن با `@cf/openai/whisper-large-v3-turbo`؛ حداکثر ۱۲ MiB |
| POST | `/ingest` | `{"text": "...", "source": "..."}` | ذخیره سند در RAG |
| POST | `/translate` | `{"text": "...", "target_lang": "fa"}` | ترجمه مستقیم |
| POST | `/debug-rag` | `{"query": "..."}` | تست جستجوی وکتوری بدون ایجنت |
| POST | `/debug-search` | `{"query": "..."}` | تست جستجوی دو لایه‌ای (EdgeSearch → Tavily) |
| POST | `/debug-code` | `{"code": "..."}` | تست محاسبه‌گر ریاضی |
| POST | `/debug-exec` | `{"language": "python", "code": "..."}` | تست اجرای برنامه در sandbox |
| GET | `/connection-status` | — | وضعیت اتصال سرویس‌ها |
| GET | `/panel` | — | پنل تست وب (نیازمند ورود با `PANEL_PASSWORD`) |

**احراز هویت اندپوینت‌ها:** هر درخواست به اندپوینت‌های عملیاتی بالا می‌تواند به‌جای نشست پنل، با هدر `X-API-Key: <کلید>` یا `Authorization: Bearer <کلید>` و یکی از secret های `APP_API_KEY` / `APP_API_KEY_PRIMARY` / `APP_API_KEY_SECONDARY` ارسال شود. `FMODEL_API_KEY` یک secret جدا برای کلاینت Fmodel است و کلیدهای قبلی را جایگزین نمی‌کند. جزئیات کامل در [راهنما — بخش امنیت پنل و دسترسی API](./docs/cloudflare-flash-agent-guide.md).

## سهمیه رایگان

- **Workers:** ۱۰۰,۰۰۰ درخواست در روز
- **Workers AI:** ۱۰,۰۰۰ Neuron در روز (~۶۰۰ چت ساده یا ~۱۵۰ چت پیچیده با RAG)
- **Vectorize:** ۵M وکتور ذخیره + ۳۰M جستجو در ماه
- **Tavily:** ۱,۰۰۰ جستجو در ماه

---

راهنمای کامل: [docs/cloudflare-flash-agent-guide.md](./docs/cloudflare-flash-agent-guide.md)
