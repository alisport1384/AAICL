# راهنمای کامل: ایجنت رایگان روی Cloudflare با GLM-4.7-Flash

> **مدل:** `@cf/zai-org/glm-4.7-flash` — سریع، چندزبانه، Function Calling، Reasoning، کانتکست ۱۳۱,۰۷۲ توکن
> **embedding:** `@cf/baai/bge-m3` — چندزبانه (فارسی/انگلیسی/عربی...)، ۱۰۲۴ بُعد
> **تاریخ آخرین به‌روزرسانی:** ۱۸ دسامبر ۲۰۲۶

---

## ✅ وضعیت استقرار (نسخه فعلی)

| آیتم | وضعیت |
|---|---|
| Worker | ✅ `https://flash-agent.alisport1384.workers.dev` |
| پنل تست وب | ✅ `https://flash-agent.alisport1384.workers.dev/panel` |
| وضعیت اتصال سرویس‌ها | ✅ فقط‌خواندنی؛ تب وضعیت در پنل + `GET /connection-status` |
| ایندکس Vectorize (`flash-docs`) | ✅ ۱۰۲۴ بُعد، cosine |
| چت + حافظه مکالمه | ✅ تاریخچه در مرورگر + ارسال به سرور |
| تحلیل تصویر در پنل تست | ✅ Workers AI Moondream 3.1؛ JPG/PNG/WebP تا ۳ MiB |
| ساخت تصویر در پنل تست | ✅ Workers AI FLUX.1 Schnell؛ پیش‌نمایش و دانلود |
| دو سطح برخورد (نرمال / مخالف) | ✅ با toggle در پنل |
| اکشن‌های پیام (کپی/ویرایش/بازارسال) | ✅ hover روی هر پیام |
| نمایش تفکر مدل (reasoning) | ✅ بخش جمع‌شونده 💭 |
| جستجوی دو لایه‌ای (EdgeSearch → Tavily) | ✅ |
| ابزار محاسبه `run_code` | ✅ محاسبه‌گر عبارات امن (بدون eval) |
| اجرای برنامه کامل `run_program` | ✅ sandbox رایگان GitHub Actions |
| ترجمه با خط بومی | ✅ |
| کد + مستند در گیتهابت | ✅ github.com/alisport1384/AAICL |
| تب «دریافت API» در پنل | ✅ نمایش endpoint و کلیدها + نمونه curl برای همه امکانات |

---

## فهرست

1. [معماری کلی](#1-معماری-کلی)
2. [پیش‌نیازها و استقرار](#2-پیش‌نیازها-و-استقرار)
3. [اندپوینت‌ها](#3-اندپوینتها)
4. [پنل تست وب](#4-پنل-تست-وب)
5. [دو سطح برخورد](#5-دو-سطح-برخورد)
6. [سیستم ابزارها](#6-سیستم-ابزارها)
7. [جستجوی دو لایه‌ای](#7-جستجوی-دو-لایهای)
8. [سهمیه رایگان و هزینه](#8-سهمیه-رایگان-و-هزینه)
9. [محدودیت‌های مهم Cloudflare](#9-محدودیتهای-مهم-cloudflare)
10. [رفع اشکال](#10-رفع-اشکال)
11. [امنیت پنل و دسترسی API](#11-امنیت-پنل-و-دسترسی-api)
12. [منابع](#12-منابع)

---

## ۱. معماری کلی

```
کاربر / اپ
   │
   ▼
Cloudflare Worker (رایگان — ۱۰۰K درخواست/روز)
   │
   ├──► Workers AI: @cf/zai-org/glm-4.7-flash   ← مغز ایجنت + ترجمه + تفکر
   ├──► Workers AI: @cf/moondream/moondream3.1-9B-A2B ← تحلیل تصویر فقط در پنل تست
   ├──► Workers AI: @cf/black-forest-labs/flux-1-schnell ← ساخت تصویر فقط در پنل تست
   ├──► Workers AI: @cf/baai/bge-m3             ← embedding چندزبانه (۱۰۲۴ بُعد)
   ├──► Vectorize                                ← دیتابیس وکتوری RAG
   ├──► لایه ۱: EdgeSearch (جستجوی رایگان خودی)
   └──► لایه ۲: Tavily (پشتیبان — ۱۰۰۰ کردیت/ماه)
```

**چرخه ایجنت:** سوال کاربر → مدل با پرامپت سطح انتخابی (نرمال/مخالف) → تصمیم برای ابزار → حداکثر ۵ دور ابزار → جواب نهایی + لیست ابزارها + تفکر مدل.

---

## ۲. پیش‌نیازها و استقرار

```bash
cd flash-agent
npm install

export XDG_CONFIG_HOME=/home/user/.wrangler-config
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=480f337af2767befe84484307d4ff09c

# ایندکس RAG (فقط یک بار — ابعاد با مدل bge-m3)
npx wrangler vectorize create flash-docs --dimensions=1024 --metric=cosine

# کلید جستجوی پشتیبان
npx wrangler secret put TAVILY_API_KEY

# رمز پنل و کلید API؛ مقدارها را در repository ثبت نکنید
npx wrangler secret put PANEL_PASSWORD
npx wrangler secret put APP_API_KEY

# اختیاری — کلیدهای موازی برای چرخش (هر کدام به‌تنهایی معتبرند)
npx wrangler secret put APP_API_KEY_PRIMARY
npx wrangler secret put APP_API_KEY_SECONDARY

# دیپلوی
npx wrangler deploy
```

**تست‌ها (قبل از هر دیپلوی):** `npm run test:security` — اعتبارسنجی رمز و session، اعتبارسنجی کلید API روی مسیرهای مختلف، و پارس شدن تمام اسکریپت‌های درون‌خطی پنل (جلوگیری از از کار افتادن کل رابط با یک خطای سینتکس).

**نکته:** بعد از هر دیپلوی چند ثانیه طول می‌کشه نسخه جدید همه‌جا برسه — بلافاصله تست نکن.

---

## ۳. اندپوینت‌ها

| متد | مسیر | بدنه | توضیح |
|---|---|---|---|
| POST | `/chat` | `{message, history?, mode?}` | چت پنل احراز هویت‌شده — خروجی: `answer, tools, mode, thinking, codes` |
| POST | `API_PATH` | `{message, history?, mode?}` | چت از طریق endpoint طولانی؛ نیازمند `APP_API_KEY` |
| POST | `/analyze-image` | `{question, image}` | تحلیل تصویر فقط از مبدأ همان پنل؛ `image` یک data URI از JPG/PNG/WebP با سقف ۳ MiB است |
| POST | `/generate-image` | `{prompt}` | ساخت تصویر برای پنل تست با FLUX.1 Schnell؛ پرامپت تا ۲٬۰۴۸ نویسه |
| POST | `/ingest` | `{text, source}` | ذخیره سند در RAG |
| POST | `/translate` | `{text, target_lang}` | ترجمه مستقیم (بدون فیلتر زبانی) |
| GET | `/panel` | — | پنل تست وب؛ نیازمند session ورود |
| POST | `/panel/login` | `{password}` | ورود با رمز پنل و دریافت session امضاشده |
| GET | `/connection-status` | — | بررسی فقط‌خواندنی وضعیت Worker، AI، Vectorize، جستجو و GitHub |
| POST | `/debug-rag` | `{query}` | تست مستقیم جستجوی وکتوری با امتیاز |
| POST | `/debug-search` | `{query}` | تست جستجوی دو لایه‌ای (کدوم لایه جواب داد) |
| POST | `/debug-code` | `{code}` | تست مستقیم محاسبه‌گر ریاضی |
| POST | `/debug-exec` | `{language, code}` | تست مستقیم اجرای خارجی برنامه |

**احراز هویت:** اندپوینت‌های عملیاتی بالا (`/chat`، `/ingest`، `/translate`، `/analyze-image`، `/generate-image`، `/connection-status`، `/debug-*` و `API_PATH`) علاوه بر نشست پنل، با کلید API هم پذیرفته می‌شوند — هدر `X-API-Key: <کلید>` یا `Authorization: Bearer <کلید>` و هر کدام از secret های `APP_API_KEY`، `APP_API_KEY_PRIMARY`، `APP_API_KEY_SECONDARY` یا `FMODEL_API_KEY`. کلید `FMODEL_API_KEY` برای اپ Fmodel و جدا از کلیدهای قبلی است. بدون نشست یا کلید معتبر: `401`. صفحه `/panel` و ورود/خروج فقط با نشست پنل کار می‌کنند.

**نمونه `/chat` با تاریخچه:**
```bash
curl -X POST .../chat -H "Content-Type: application/json" -d '{
  "message": "پس اسمم چی بود؟",
  "history": [{"role":"user","content":"اسم من سارا است"},
               {"role":"assistant","content":"سلام سارا!"}],
  "mode": "normal"
}'
```

---

## ۴. پنل تست وب

**آدرس:** `https://flash-agent.alisport1384.workers.dev/panel`

برای مشاهدهٔ پنل، ابتدا با رمز ذخیره‌شده در `PANEL_PASSWORD` وارد شوید. session امضاشده برای درخواست‌های بعدی پنل استفاده می‌شود و رمز در HTML یا درخواست‌های بعدی نمایش داده نمی‌شود.

- **تب چت:** با تاریخچه ماندگار (localStorage)، toggle سطح برخورد، روی هر پیام ماوس ببر اکشن‌ها ظاهر می‌شه:
  - پیام کاربر: `کپی` + `✏️ ویرایش` (ویرایش = حذف اون پیام و بعدی‌ها + ارسال نسخه جدید)
  - پیام ایجنت: `کپی` + `↻ بازارسال` (تولید دوباره جواب)
  - جواب‌های ایجنت بخش **«💭 تفکر مدل»** جمع‌شونده دارن و پیام‌های سطح مخالف نشانگر قرمز **«🔍 بررسی ادعا»**
- **تحلیل تصویر در تب چت:** فایل JPG، PNG یا WebP حداکثر ۳ MiB را پیوست کنید، پرسش را بنویسید و ارسال بزنید؛ Worker تصویر را به مدل `@cf/moondream/moondream3.1-9B-A2B` در Workers AI می‌فرستد. برنامه تصویر را در Worker یا Vectorize ذخیره نمی‌کند؛ دادهٔ تصویر برای پیش‌نمایش و درخواست موقتاً در حافظهٔ صفحه می‌ماند، پس از پاسخ موفق از وضعیت چت حذف می‌شود و در `localStorage` نوشته نمی‌شود. تاریخچه فقط نشانگر پیوست را نگه می‌دارد؛ برای ویرایش یا بازارسال، تصویر را دوباره پیوست کنید.
- **ساخت تصویر:** در تب «ساخت تصویر» یک توصیف حداکثر ۲٬۰۴۸ نویسه‌ای وارد کنید؛ Worker از `@cf/black-forest-labs/flux-1-schnell` تصویر JPEG می‌گیرد و پیش‌نمایش/دانلود می‌دهد. خروجی فقط در حافظهٔ همان صفحه می‌ماند و در تاریخچه ذخیره نمی‌شود.
- **تب اسناد:** ذخیره سند در RAG
- **تب ترجمه:** با انتخاب زبان مقصد
- **تب تست RAG:** جستجوی مستقیم با نمایش امتیاز
- **تب دریافت API:** آدرس کامل endpoint چت (مسیر بلند)، کلید(های) API فعال (`APP_API_KEY` و در صورت تعریف `APP_API_KEY_PRIMARY` / `APP_API_KEY_SECONDARY`) و نمونه `curl` آماده برای هر امکان — چت (هر دو مسیر)، ترجمه، ذخیره سند، جستجوی وکتوری و وب، محاسبه، اجرای برنامه، ساخت و تحلیل تصویر، وضعیت اتصال — همراه دکمه کپی. کلیدها فقط برای کاربر واردشده نمایش داده می‌شوند و در هیچ پاسخ عمومی‌ای برنمی‌گردند.
- **تب وضعیت اتصال:** فقط وضعیت Worker، مدل‌های چت و embedding، Vectorize، EdgeSearch، Tavily و GitHub را نشان می‌دهد؛ هیچ توکنی نمایش داده یا تغییر داده نمی‌شود. بررسی‌ها سمت Worker تا ۶۰ ثانیه cache می‌شوند. اعتبار GitHub API بررسی می‌شود اما Workflow اجرا نمی‌شود؛ بررسی Tavily از `/usage` کردیت جستجو مصرف نمی‌کند (خود API بررسی Tavily محدودیت نرخ دارد). بررسی Workers AI شامل فراخوانی‌های بسیار کوچک برای مدل چت و embedding است.

---

## ۵. سه سطح پاسخ

| سطح | رفتار |
|---|---|
| **نرمال** | دستیار عادی — حافظه‌دار، ابزارمحور، پاسخ روان |
| **🔍 مخالف** | منتقد سخت‌گیر: ادعاها را با شواهد بررسی می‌کند و نتیجه را روان توضیح می‌دهد |
| **🤝 مطیع** | دستور روشن را دقیق اجرا می‌کند؛ محدودیت ابزار و مجوز را رعایت می‌کند و موفقیت را حدس نمی‌زند |

- سطح با دکمه toggle انتخاب و در مرورگر ذخیره می‌شود و با هر درخواست `mode` به سرور می‌رود.
- سرور بر اساس `mode` یکی از سه پرامپت سیستم (`SYSTEM_NORMAL`، `SYSTEM_SKEPTIC` یا `SYSTEM_OBEDIENT`) را می‌فرستد.
- حالت مخالف ادعاها را با ابزارها بررسی می‌کند؛ حالت مطیع دستور روشن را بدون گسترش دامنه اجرا می‌کند و برای اقدام نیازمند تأیید، پیش از اجرا تأیید می‌گیرد.

---

## ۶. سیستم ابزارها

مدل می‌تونه تا ۵ دور ابزار صدا بزنه:

| ابزار | کار |
|---|---|
| `rag_search` | جستجو در اسناد ذخیره‌شده (Vectorize + bge-m3) |
| `web_search` | جستجوی وب دو لایه‌ای (EdgeSearch سپس Tavily) |
| `translate` | ترجمه با همون مدل |
| `run_code` | محاسبه عبارت ریاضی تک‌خطی |
| `run_program` | اجرای برنامه کامل (حلقه/تابع/کلاس) در sandbox خارجی |

### run_code — چرا محاسبه‌گر اختصاصی؟

Cloudflare در زمان درخواست `eval` و `new Function` رو **کاملاً مسدود** می‌کنه (فلگ `allow_eval_during_startup` فقط برای لود اولیه ایزوله هست). پس به‌جای eval، یک **parser بازگشتی-نزولی** نوشته شده:

- **پشتیبانی:** اعداد (لاتین/فارسی/عربی + جداکننده هزارگان)، `+ - * / % ** ^`، پرانتز، توابع `round, floor, ceil, abs, sqrt, pow, min, max, log, log10, exp, trunc, sign`، متدهای `toFixed, toPrecision`
- **بدون:** متغیر، حلقه، دسترسی فایل/اینترنت (امنیت ذاتی — فقط ریاضیات)
- خروجی عدد خام (بدون فرمت هزارگان) تا مدل عیناً کپی کنه

**قانون طلایی پرامپت:** اعداد از متن کاربر کپی بشه، فرمول مطابق دقیق سوال (جمع کل ≠ خود درصد)، جواب عیناً از خروجی کد بیاد، واحد «میلیون/هزار» اول به واحد پایه تبدیل بشه.

### run_program — اجرای برنامه کامل در sandbox گیت‌هاب

Cloudflare نمی‌تونه `eval` کنه و CPU رایگان ۱۰ms هست؛ پس برنامه‌های کامل (حلقه، تابع، کلاس، الگوریتم) در **GitHub Actions** روی ریپوی عمومی AAICL اجرا می‌شن:

1. Worker با `repository_dispatch` (event: `exec-code`) کد رو به ریپو می‌فرسته.
2. فایل `.github/workflows/exec-code.yml` کد رو با `timeout 25s` اجرا می‌کنه (پایتون/نود/بش).
3. نتیجه (stdout/stderr/exit_code) روی شاخه `exec-results` به‌صورت `results/<uuid>.json` کامیت می‌شه (با `GITHUB_TOKEN` خود ریپو — کد مدل هیچ secret نمی‌بینه).
4. Worker همون‌جا با backoff poll می‌کنه (حداکثر ۱۱۰ ثانیه) و نتیجه رو به مدل برمی‌گردونه.

| پارامتر | مقدار |
|---|---|
| زبان‌ها | python، javascript، bash |
| سقف کد | ۱۵۰۰۰ کاراکتر |
| سقف اجرای هر برنامه | ۲۵ ثانیه |
| سقف انتظار Worker | ۱۱۰ ثانیه (backoff از ۳ ثانیه تا ۸ ثانیه) |
| هزینه | رایگان (ریپوی عمومی — سقف ۶ ساعت هر job) |
| سکرت | `wrangler secret put GH_TOKEN` (توکن با scope repo + workflow) |

**محدودیت کلون/ویرایش ریپو:** Runner می‌تواند با `git` یک ریپوی **عمومی** را کلون و داخل همان job ویرایش کند؛ کلون عمومی AAICL با موفقیت آزمایش شده. اما job موقتی است و با پایان اجرا فایل‌ها پاک می‌شوند؛ workflow فعلی فقط stdout/stderr/exit_code را برمی‌گرداند و patch یا فایل‌های ویرایش‌شده را نگه نمی‌دارد. اجرای کد به توکن GitHub دسترسی ندارد، پس کلون خصوصی و push تغییرات در این طراحی فعال نیستند.

**قانون پرامپت:** `run_program` فقط **یک بار** در هر سوال فراخوانی بشه (تکرار ممنوع — سقف زمانی داره)؛ `run_code` برای محاسبات تک‌خطی سریع باقی می‌مونه. تست: `POST /debug-exec {language, code}`.

### جمع‌آوری تفکر (reasoning)

مدل در هر مرحله فیلد `reasoning` داره؛ در `thinkParts` جمع و به‌عنوان `thinking` (سقف ۴۰۰۰ کاراکتر) برمی‌گرده. اگه جواب خالی برگردونه (بودجه توکن تمام شده)، **یک بار با ۹۰۰۰ توکن تلاش مجدد** می‌شه.

### فیلتر زبانی

جواب‌های چت از `stripCJK` عبور می‌کنن (حذف کاراکترهای چینی/ژاپنی/کره‌ای) — ترجمه مستثناست.

---

## ۷. جستجوی دو لایه‌ای

```
web_search
   ├─ لایه ۱: EdgeSearch  GET {EDGE_URL}/api/v1/search?q=...
   │     تایم‌اوت ۸ ثانیه · رایگان · ۶ نتیجه · پوشش عالی فارسی
   │     │ خالی یا خطا
   ├─ لایه ۲: Tavily  POST api.tavily.com/search
   │     تایم‌اوت ۱۲ ثانیه · advanced + include_answer · ۲ کردیت
   ▼
خروجی: {source: edgesearch|tavily|none, answer?, results:[{title,url,content}]}
```

پرامپت: سوالات مرکب (مثلاً «هم به کیلو هم به شاخه») باید تکه‌تکه و با عبارت مستقل جستجو بشن؛ بدون تلاش جستجو حق «اطلاعات ندارم» نیست.

---

## ۸. سهمیه رایگان و هزینه

| سرویس | سقف رایگان |
|---|---|
| Workers | ۱۰۰,۰۰۰ درخواست در روز |
| Workers AI | ۱۰,۰۰۰ Neuron در روز (ریست ۰۰:۰۰ UTC) |
| Vectorize | ۳۰M queried + ۵M stored dimension در ماه |
| Tavily | ۱,۰۰۰ کردیت در ماه (فقط لایه ۲) |
| EdgeSearch | نامحدود (خودی) |

**قیمت‌ها (Neuron برای هر M توکن):**
- glm-4.7-flash: ورودی ۵,۵۰۰ · خروجی ۳۶,۴۰۰
- bge-m3: ورودی ۱,۰۷۵

چون reasoning هم توکن خروجی حساب می‌شه، هر چت پیچیده ۳۰–۶۰ Neuron می‌سوزونه → تقریباً **۲۰۰–۴۰۰ چت در روز** با پلن رایگان.

---

## ۹. محدودیت‌های مهم Cloudflare

- **eval/new Function در زمان درخواست ممنوع** — راه‌حل: محاسبه‌گر اختصاصی برای ریاضی + `run_program` برای اجرای برنامه کامل در GitHub Actions
- **مدل‌های حذف‌شده:** `@cf/meta/llama-3.2-1b-instruct` و ... از ۲۰ نوامبر ۲۰۲۶ خطای 410 می‌دن — فقط مدل‌های فعلی کاتالوگ
- **بدون آپلود GGUF/مدل دلخواه** — فقط کاتالوگ + LoRA (بتا)
- **CPU رایگان:** ۱۰ms برای هر درخواست — حلقه‌های سنگین داخل Worker ممنوع (با `run_program` به sandbox خارجی می‌رن)
- **۵۰ subrequest** برای هر درخواست (EdgeSearch + Tavily + ... حساب می‌شن)
- بعد از دیپلوی **انتشار چند ثانیه‌ای** داره

---

## ۱۰. رفع اشکال

| مشکل | علت و راه‌حل |
|---|---|
| `(جواب خالی)` | reasoning بودجه توکن رو خورده — کد خودش با ۹۰۰۰ توکن retry می‌کنه؛ اگه بازم خالی اومد `max_tokens` رو بیشتر کن |
| خطای `Code generation ... disallowed` | کد قدیمی با eval روی پلن قدیمی — باید نسخه فعلی (محاسبه‌گر parser) دیپلوی بشه |
| عدد غلط در جواب | معمولاً مدل بدون `run_code` ذهنی حساب کرده — `codes` در خروجی `/chat` رو چک کن |
| متن چینی در جواب | `stripCJK` باید حذفش کنه؛ اگه موند پرامپت رو چک کن |
| RAG بی‌ربط | مدل embedding سند و سوال یکی نیست — هر دو باید `bge-m3` باشن؛ با `/debug-rag` امتیاز ببین (>۰.۳۵ خوبه) |
| جستجو جواب نمیده | `/debug-search` ببین لایه ۱ خالیه یا نه؛ کلید Tavily ست شده؟ |
| Neuron تموم شده | تا نیمه‌شب UTC صبر کن یا Workers Paid ($5) بگیر |
| `mkdir ENOTDIR` در wrangler | فایل `~/.config` جای پوشه هست → `XDG_CONFIG_HOME=/home/user/.wrangler-config` |

---

## ۱۱. امنیت پنل و دسترسی API

- secret `PANEL_PASSWORD` برای ورود به پنل استفاده می‌شود. `/panel` و عملیات مربوط به پنل بدون session امضاشده پاسخ `401` می‌دهند.
- `/chat` مسیر پنل است و با نشست پنل یا کلید API پذیرفته می‌شود؛ کلاینت‌های API می‌توانند از همان `/chat` یا `API_PATH` (تعریف‌شده در `src/config.ts`) استفاده کنند.
- `API_PATH` یک endpoint طولانی برای چت است. کلید API با هدر `Authorization: Bearer <کلید>` یا `X-API-Key: <کلید>` ارسال می‌شود و روی **تمام اندپوینت‌های عملیاتی** معتبر است: `/chat`، `/ingest`، `/translate`، `/analyze-image`، `/generate-image`، `/connection-status`، `/debug-rag`، `/debug-search`، `/debug-code`، `/debug-exec` و `API_PATH`.
- کلیدهای عمومی API `APP_API_KEY`، `APP_API_KEY_PRIMARY` و `APP_API_KEY_SECONDARY` جداگانه پشتیبانی می‌شوند. `FMODEL_API_KEY` کلید مستقل کلاینت Fmodel است و عمداً در پنل نمایش داده نمی‌شود. تب «دریافت API» فقط کلیدهای عمومی قبلی را نشان می‌دهد.
- `/analyze-image` و `/generate-image` برای مرورگر به هدر `Origin` همان مبدأ محدودند؛ درخواستی که کلید API معتبر دارد از این محدودیت مستثنی است (کلاینت خارجی نیازی به `Origin` ندارد).
- بدون نشست یا کلید معتبر، پاسخ `401` است. مقادیر `PANEL_PASSWORD` و کلیدهای API در code، مستندات و repository ثبت نمی‌شوند و فقط به‌صورت secret نگهداری می‌شوند.
- توکن حساب Cloudflare هرگز در کلاینت یا repository قرار نمی‌گیرد.
- **تست‌ها:** `npm run test:security` — شامل اعتبارسنجی رمز و session، اعتبارسنجی کلید API (مسیر کوتاه/بلند، Bearer و X-API-Key، کلیدهای موازی) و پارس شدن تمام اسکریپت‌های درون‌خطی پنل.
- مقدار `LLM_MODEL` در `src/index.ts` تنظیم مدل چت است؛ برای تغییر مدل، همین constant به‌روز می‌شود و نام مدل در پنل نمایش داده نمی‌شود.

---

## ۱۲. منابع

- مدل GLM-4.7-Flash: https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/
- مدل Moondream 3.1 برای تحلیل تصویر: https://developers.cloudflare.com/ai/models/@cf/moondream/moondream3.1-9B-A2B/
- مدل FLUX.1 Schnell برای ساخت تصویر: https://developers.cloudflare.com/ai/models/@cf/black-forest-labs/flux-1-schnell/
- قیمت Workers AI: https://developers.cloudflare.com/workers-ai/platform/pricing/
- bge-m3: https://developers.cloudflare.com/workers-ai/models/bge-m3/
- Vectorize: https://developers.cloudflare.com/vectorize/platform/pricing/
- محدودیت‌ها: https://developers.cloudflare.com/workers/platform/limits/
- Function Calling: https://developers.cloudflare.com/workers-ai/function-calling/
- مسدود بودن eval: https://developers.cloudflare.com/workers/runtime-apis/javascript/limits/

---

*بر اساس داکیومنت رسمی Cloudflare، دسامبر ۲۰۲۶. ریپو: github.com/alisport1384/AAICL*
