// پنل تست — HTML ساده بدون وابستگی خارجی
// داخل Worker سرو می‌شه: GET /panel
// امکانات: چت با تاریخچه، کپی/ویرایش/بازارسال پیام، سه حالت (نرمال/مخالف/مطیع),
//          ذخیره سند RAG، ترجمه، تست جستجوی وکتوری، تحلیل و ساخت تصویر
import { PANEL_CLIENT_SCRIPT } from "./security";

export const PANEL_HTML = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>پنل تست ایجنت Flash</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: Tahoma, "Segoe UI", Arial, sans-serif;
    background: linear-gradient(160deg, #0f172a 0%, #1e293b 100%);
    color: #e2e8f0; min-height: 100vh; padding: 16px;
  }
  .wrap { max-width: 860px; margin: 0 auto; }
  header { text-align: center; padding: 18px 0 8px; }
  header h1 { font-size: 22px; color: #f8fafc; }
  header p { font-size: 13px; color: #94a3b8; margin-top: 6px; }
  .badge-live {
    display: inline-block; background: #059669; color: #fff; font-size: 11px;
    padding: 2px 10px; border-radius: 999px; margin-right: 6px; vertical-align: middle;
  }
  nav {
    display: flex; gap: 6px; margin: 20px 0 14px; padding: 6px; flex-wrap: nowrap;
    justify-content: flex-start; overflow-x: auto; scrollbar-width: thin;
    border: 1px solid rgba(148,163,184,.14); border-radius: 15px;
    background: rgba(15,23,42,.78); box-shadow: 0 10px 30px rgba(2,6,23,.22);
    scroll-snap-type: x proximity;
  }
  nav button {
    flex: 0 0 auto; white-space: nowrap; background: transparent; color: #94a3b8;
    border: 1px solid transparent; padding: 10px 16px; border-radius: 10px; cursor: pointer;
    font-size: 13px; font-family: inherit; transition: background .18s, color .18s, border-color .18s, transform .18s;
    scroll-snap-align: center;
  }
  nav button:hover { background: rgba(51,65,85,.68); color: #e2e8f0; }
  nav button:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
  nav button.active { background: linear-gradient(135deg,#f97316,#ea580c); border-color: rgba(253,186,116,.55); color: #fff; font-weight: 700; box-shadow: 0 5px 16px rgba(249,115,22,.24); }
  .card {
    background: linear-gradient(145deg,rgba(30,41,59,.98),rgba(15,23,42,.96));
    border: 1px solid rgba(148,163,184,.16); border-radius: 16px;
    padding: 20px; display: none; box-shadow: 0 18px 44px rgba(2,6,23,.2);
    animation: panel-in .18s ease-out;
  }
  .card.active { display: block; }
  [hidden] { display: none !important; }
  @keyframes panel-in { from { opacity: .65; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
  label { display: block; font-size: 13px; color: #94a3b8; margin: 10px 0 5px; }
  textarea, input, select {
    width: 100%; background: #0f172a; color: #e2e8f0; border: 1px solid #475569;
    border-radius: 10px; padding: 10px 12px; font-size: 14px; font-family: inherit; resize: vertical;
  }
  textarea:focus, input:focus, select:focus { outline: none; border-color: #f97316; }
  .btn {
    background: #f97316; color: #fff; border: none; padding: 11px 22px;
    border-radius: 10px; cursor: pointer; font-size: 14px; font-family: inherit;
    margin-top: 12px; font-weight: bold; transition: background .15s;
  }
  .btn:hover { background: #ea580c; }
  .btn:disabled { background: #64748b; cursor: wait; }
  .btn.alt { background: #0ea5e9; } .btn.alt:hover { background: #0284c7; }
  .result {
    background: #0f172a; border: 1px dashed #475569; border-radius: 10px;
    padding: 14px; margin-top: 14px; font-size: 14px; line-height: 1.9;
    white-space: pre-wrap; word-break: break-word; min-height: 50px;
  }
  .hint { font-size: 12px; color: #64748b; margin-top: 8px; }
  /* ---- چت ---- */
  #msgs { display: flex; flex-direction: column; gap: 14px; min-height: 200px; max-height: 460px; overflow-y: auto; padding: 4px; }
  .msg-wrap { display: flex; flex-direction: column; max-width: 84%; }
  .msg-wrap.user { align-self: flex-start; align-items: flex-start; }
  .msg-wrap.bot { align-self: flex-end; align-items: flex-end; }
  .msg {
    padding: 11px 15px; border-radius: 14px; font-size: 14px; line-height: 1.9;
    white-space: pre-wrap; word-break: break-word; max-width: 100%;
  }
  .user .msg { background: #f97316; color: #fff; border-bottom-right-radius: 4px; }
  .bot .msg { background: #334155; color: #e2e8f0; border-bottom-left-radius: 4px; }
  .tools { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
  .tool-pill { background: #0ea5e9; color: #fff; font-size: 11px; padding: 2px 9px; border-radius: 999px; }
  .mode-badge { display: inline-block; background: #dc2626; color: #fff; font-size: 10px; padding: 1px 8px; border-radius: 999px; margin-bottom: 5px; }
  .mode-badge.obedient { background: #7c3aed; }
  .think {
    background: #0f172a; border: 1px solid #334155; border-radius: 10px;
    padding: 6px 12px; margin-bottom: 6px; font-size: 12px; color: #94a3b8; max-width: 100%;
  }
  .think summary { cursor: pointer; color: #7dd3fc; user-select: none; }
  .think[open] summary { margin-bottom: 6px; }
  .think-body { white-space: pre-wrap; word-break: break-word; line-height: 1.8; max-height: 240px; overflow-y: auto; }
  .actions { display: flex; gap: 4px; opacity: 0; transition: opacity .15s; margin-top: 3px; }
  .msg-wrap:hover .actions { opacity: 1; }
  .actbtn {
    background: none; border: none; color: #94a3b8; font-size: 11px; cursor: pointer;
    font-family: inherit; padding: 2px 8px; border-radius: 6px;
  }
  .actbtn:hover { background: #334155; color: #e2e8f0; }
  .chatrow { display: flex; gap: 8px; margin-top: 14px; }
  .chatrow input { flex: 1; }
  .chatrow button { margin-top: 0; }
  .chatrow .image-attach-btn { margin-top: 0; white-space: nowrap; }
  .voice-controls { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:10px; padding:10px; border:1px solid #334155; border-radius:10px; background:#0f172a; }
  .voice-controls select { width:auto; min-width:180px; flex:1; }
  .voice-controls button { margin:0; }
  .voice-controls label { display:flex; align-items:center; gap:6px; margin:0; color:#cbd5e1; }
  .voice-controls input[type=checkbox] { width:auto; }
  #voice-status { flex-basis:100%; color:#94a3b8; font-size:11px; }
  .image-input { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  .image-input:focus + .chatrow { outline: 2px solid #7dd3fc; }
  .image-preview { display: flex; align-items: center; gap: 10px; margin-top: 12px; padding: 9px; background: #0f172a; border: 1px solid #475569; border-radius: 10px; }
  .image-preview[hidden] { display: none !important; }
  .image-preview img { width: 58px; height: 58px; object-fit: cover; border-radius: 7px; background: #1e293b; }
  .image-preview-info { flex: 1; min-width: 0; }
  .image-preview-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #e2e8f0; font-size: 12px; }
  .image-marker { color: #7dd3fc; font-size: 11px; margin-bottom: 4px; }
  .mode-badge.image-analysis { background: #0f766e; }
  .image-gen-result { margin-top: 14px; }
  .image-gen-result[hidden] { display: none !important; }
  .image-gen-preview { display: block; max-width: 100%; max-height: 640px; margin: 0 auto; object-fit: contain; border-radius: 12px; background: #0f172a; }
  .image-gen-download { display: inline-block; text-decoration: none; }
  .image-gen-download[hidden] { display: none !important; }
  @media (max-width: 560px) {
    .chatrow { flex-wrap: wrap; }
    .chatrow input { flex-basis: 100%; }
    .chatrow button { flex: 1; }
    .image-preview { align-items: flex-start; flex-wrap: wrap; }
  }
  .chathdr { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 12px; color: #94a3b8; flex-wrap: wrap; }
  .colab-controls { display: flex; align-items: center; flex-wrap: wrap; padding: 10px; margin: 8px 0 12px; border: 1px solid #334155; border-radius: 11px; background: #0f172a; }
  .colab-storage-note { flex: 1 1 100%; color: #cbd5e1; font-size: 11px; line-height: 1.8; }
  .colab-storage-note.error { color: #f87171; }
  .colab-link-card { display: flex; flex-direction: column; gap: 5px; margin-top: 9px; padding: 11px 13px; border: 1px solid #0f766e; border-radius: 11px; background: rgba(15,118,110,.13); max-width: 100%; }
  .colab-link-title { color: #f0fdfa; font-size: 13px; font-weight: bold; overflow-wrap: anywhere; }
  .colab-open-link, .colab-download-link { color: #7dd3fc; font-size: 12px; text-decoration: none; width: fit-content; }
  .colab-open-link:hover, .colab-download-link:hover { text-decoration: underline; }
  .colab-link-meta { color: #94a3b8; font-size: 10px; line-height: 1.7; }
  .modes { display: flex; gap: 6px; }
  .mode-btn {
    background: #334155; color: #cbd5e1; border: 1px solid #475569; font-size: 12px;
    padding: 5px 14px; border-radius: 999px; cursor: pointer; font-family: inherit; transition: all .15s;
  }
  .mode-btn.active.normal { background: #0ea5e9; border-color: #0ea5e9; color: #fff; font-weight: bold; }
  .mode-btn.active.skeptic { background: #dc2626; border-color: #dc2626; color: #fff; font-weight: bold; }
  .mode-btn.active.obedient { background: #7c3aed; border-color: #7c3aed; color: #fff; font-weight: bold; }
  .linkbtn { background: none; border: none; color: #f87171; cursor: pointer; font-size: 12px; font-family: inherit; }
  .linkbtn:hover { text-decoration: underline; }
  .edit-bar {
    display: none; align-items: center; justify-content: space-between; gap: 8px;
    background: #0f172a; border: 1px dashed #f97316; border-radius: 10px;
    padding: 7px 12px; margin-top: 10px; font-size: 12px; color: #fdba74;
  }
  .empty { text-align: center; color: #64748b; font-size: 13px; padding: 30px 0; }
  .hit { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 10px 12px; margin-top: 8px; font-size: 13px; }
  .hit b { color: #38bdf8; }
  .score { color: #f97316; font-size: 12px; }
  .conn-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
  .conn-toolbar h2 { font-size: 18px; color: #f8fafc; }
  .conn-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-top: 14px; }
  .conn-card { background: #0f172a; border: 1px solid #334155; border-radius: 12px; padding: 13px; min-height: 112px; }
  .conn-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .conn-name { font-size: 14px; font-weight: bold; color: #e2e8f0; }
  .conn-status { display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; padding: 3px 9px; font-size: 11px; white-space: nowrap; }
  .conn-status::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  .conn-status.connected { color: #4ade80; background: rgba(34,197,94,.12); }
  .conn-status.not_configured, .conn-status.invalid { color: #f87171; background: rgba(239,68,68,.12); }
  .conn-status.rate_limited, .conn-status.unavailable { color: #fbbf24; background: rgba(234,179,8,.12); }
  .conn-message { color: #94a3b8; font-size: 12px; line-height: 1.8; margin-top: 9px; }
  .err { color: #f87171; }
  .ok { color: #4ade80; }
  footer { text-align: center; font-size: 11px; color: #475569; margin-top: 20px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1><span class="badge-live">LIVE</span> پنل تست ایجنت Flash</h1>
    <p>ایجنت فارسی · پاسخ‌گویی، دانش، ترجمه، اجرای کد و تصویر</p>
  </header>

  <nav role="tablist" aria-label="بخش‌های پنل" aria-orientation="horizontal">
    <button id="tab-btn-chat" class="active" role="tab" aria-selected="true" aria-controls="tab-chat" tabindex="0" data-tab="chat">💬 چت</button>
    <button id="tab-btn-image-gen" role="tab" aria-selected="false" aria-controls="tab-image-gen" tabindex="-1" data-tab="image-gen">🎨 ساخت تصویر</button>
    <button id="tab-btn-docs" role="tab" aria-selected="false" aria-controls="tab-docs" tabindex="-1" data-tab="docs">📚 اسناد</button>
    <button id="tab-btn-translate" role="tab" aria-selected="false" aria-controls="tab-translate" tabindex="-1" data-tab="translate">🌐 ترجمه</button>
    <button id="tab-btn-rag" role="tab" aria-selected="false" aria-controls="tab-rag" tabindex="-1" data-tab="rag">🔍 جستجوی وکتوری</button>
    <button id="tab-btn-api" role="tab" aria-selected="false" aria-controls="tab-api" tabindex="-1" data-tab="api">🔑 API</button>
    <button id="tab-btn-status" role="tab" aria-selected="false" aria-controls="tab-status" tabindex="-1" data-tab="status">🔌 وضعیت اتصال</button>
  </nav>

  <!-- چت -->
  <section class="card active" id="tab-chat" role="tabpanel" aria-labelledby="tab-btn-chat" tabindex="0">
    <div class="chathdr">
      <div class="modes">
        <button class="mode-btn normal active" id="mode-normal" onclick="setMode('normal')">نرمال</button>
        <button class="mode-btn skeptic" id="mode-skeptic" onclick="setMode('skeptic')">🔍 مخالف</button>
        <button class="mode-btn obedient" id="mode-obedient" onclick="setMode('obedient')">🤝 مطیع</button>
      </div>
      <span id="hist-info">تاریخچه: جدید</span>
      <button class="linkbtn" onclick="clearHistory()">🗑 پاک کردن تاریخچه</button>
    </div>
    <div class="colab-controls" aria-label="روش ساخت و ذخیرهٔ notebook در Colab">
      <span class="colab-storage-note" id="colab-storage-status" role="status" aria-live="polite"></span>
    </div>
    <div id="msgs"><div class="empty">سوالی بپرسید تا ایجنت اجرا بشه...</div></div>
    <div class="edit-bar" id="edit-bar">
      <span>✏️ در حال ویرایش یک پیام هستی — متن رو تغییر بده و «ارسال» بزن (پیام‌های بعدی حذف می‌شن)</span>
      <button class="linkbtn" onclick="cancelEdit()">انصراف</button>
    </div>
    <input id="image-file" class="image-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="انتخاب تصویر برای تحلیل">
    <div class="chatrow">
      <input id="chat-in" type="text" placeholder="متن یا پرسش دربارهٔ تصویر..." onkeydown="if(event.key==='Enter')sendChat()">
      <button class="btn alt image-attach-btn" id="attach-image-btn" type="button" onclick="chooseImage()">📷 تصویر</button>
      <button class="btn" id="chat-btn" onclick="sendChat()">ارسال</button>
    </div>
    <div class="voice-controls" aria-label="گفتگوی صوتی">
      <button class="btn alt" id="voice-record-btn" type="button" onclick="toggleVoiceRecording()">🎙 صحبت کن</button>
      <label><input id="voice-auto-speak" type="checkbox"> پاسخ را با صدا بخوان</label>
      <select id="voice-choice" aria-label="انتخاب صدای خروجی"><option>در حال بارگذاری صداها...</option></select>
      <button class="actbtn" type="button" onclick="testSelectedVoice()">آزمایش صدا</button>
      <div id="voice-status" role="status" aria-live="polite"></div>
    </div>
    <div class="image-preview" id="image-preview" hidden>
      <img id="image-preview-img" alt="پیش‌نمایش تصویر انتخاب‌شده">
      <div class="image-preview-info">
        <div class="image-marker">تصویر برای تحلیل</div>
        <div class="image-preview-name" id="image-preview-name"></div>
      </div>
      <button class="actbtn" id="remove-image-btn" type="button" onclick="removeSelectedImage()">حذف تصویر</button>
    </div>
    <div class="hint" id="image-status" role="status" aria-live="polite"></div>
  </section>

  <!-- ساخت تصویر -->
  <section class="card" id="tab-image-gen" role="tabpanel" aria-labelledby="tab-btn-image-gen" tabindex="0" hidden>
    <label for="image-gen-prompt">توصیف تصویری که می‌خواهید ساخته شود</label>
    <textarea id="image-gen-prompt" rows="5" maxlength="2048" placeholder="مثلاً: A cozy cabin beside a lake at sunset, cinematic lighting"></textarea>
    <div class="hint">حداکثر ۲٬۰۴۸ نویسه. تصویر خروجی فقط در همین صفحه نمایش داده می‌شود؛ برای نگهداری آن را دانلود کنید.</div>
    <button class="btn alt" id="image-gen-btn" type="button" onclick="generateImage()">🎨 ساخت تصویر</button>
    <div id="image-gen-status" class="result" role="status" aria-live="polite">پرامپت را وارد کنید.</div>
    <div id="image-gen-result" class="image-gen-result" hidden>
      <img id="image-gen-preview" class="image-gen-preview" alt="تصویر ساخته‌شده با هوش مصنوعی">
      <a id="image-gen-download" class="btn alt image-gen-download" href="" download="aaicl-generated.jpg" hidden>⬇ دانلود تصویر</a>
    </div>
  </section>

  <!-- اسناد -->
  <section class="card" id="tab-docs" role="tabpanel" aria-labelledby="tab-btn-docs" tabindex="0" hidden>
    <label>متن سند (قوانین، محصولات، دانشنامه...)</label>
    <textarea id="doc-text" rows="7" placeholder="متن سند رو اینجا بذار..."></textarea>
    <label>نام منبع (برای ردیابی)</label>
    <input id="doc-src" type="text" placeholder="مثلاً: rules یا products">
    <button class="btn" id="doc-btn" onclick="ingestDoc()">ذخیره در دانش (RAG)</button>
    <div class="result" id="doc-out">هنوز سندی ذخیره نشده.</div>
    <div class="hint">متن به تکه‌های کوچک split می‌شه، embed می‌شه و در Vectorize ذخیره می‌شه. چند سند پشت‌سرهم هم می‌تونی اضافه کنی.</div>
  </section>

  <!-- ترجمه -->
  <section class="card" id="tab-translate" role="tabpanel" aria-labelledby="tab-btn-translate" tabindex="0" hidden>
    <label>متن مبدأ</label>
    <textarea id="tr-in" rows="4" placeholder="متن برای ترجمه..."></textarea>
    <label>زبان مقصد</label>
    <select id="tr-lang">
      <option value="fa">فارسی (fa)</option>
      <option value="en">انگلیسی (en)</option>
      <option value="ar">عربی (ar)</option>
      <option value="tr">ترکی (tr)</option>
      <option value="fr">فرانسوی (fr)</option>
      <option value="de">آلمانی (de)</option>
      <option value="ru">روسی (ru)</option>
      <option value="es">اسپانیایی (es)</option>
    </select>
    <button class="btn alt" id="tr-btn" onclick="doTranslate()">ترجمه کن</button>
    <div class="result" id="tr-out">نتیجه ترجمه اینجا نمایش داده می‌شه.</div>
    <div class="hint">ترجمه با همون مدل Flash انجام می‌شه — با خط بومی زبان مقصد.</div>
  </section>

  <!-- تست RAG -->
  <section class="card" id="tab-rag" role="tabpanel" aria-labelledby="tab-btn-rag" tabindex="0" hidden>
    <label>عبارت جستجو (بدون ایجنت — مستقیم Vectorize)</label>
    <input id="rag-in" type="text" placeholder="مثلاً: شماره پشتیبانی چنده؟">
    <button class="btn" id="rag-btn" onclick="debugRag()">جستجو</button>
    <div class="result" id="rag-out">نتایج با امتیاز شباهت اینجا نمایش داده می‌شه.</div>
    <div class="hint">امتیاز بالای ۰.۳۵ یعنی مرتبط. این تست مستقیم به مدل embedding وصله.</div>
  </section>

  <!-- دریافت API -->
  <section class="card" id="tab-api" role="tabpanel" aria-labelledby="tab-btn-api" tabindex="0" hidden>
    <label>آدرس endpoint چت (مسیر بلند)</label>
    <input id="api-url" type="text" readonly onclick="this.select()">
    <label>کلید(های) API — با هر کدام از این‌ها به تمام امکانات همین سرویس دسترسی دارید</label>
    <div id="api-keys"></div>
    <div class="hint">در هر درخواست یکی از هدرهای <b>X-API-Key: ‹کلید›</b> یا <b>Authorization: Bearer ‹کلید›</b> را بفرستید. رمز پنل فقط برای ورود به همین پنل است و کلید API برای اپ و کلاینت‌های خارجی.</div>
    <label>مثال استفاده از هر امکان</label>
    <div id="api-examples"><div class="empty">در حال بارگذاری...</div></div>
  </section>

  <!-- وضعیت اتصال، فقط خواندنی و بدون ورودی توکن -->
  <section class="card" id="tab-status" role="tabpanel" aria-labelledby="tab-btn-status" tabindex="0" hidden>
    <div class="conn-toolbar">
      <div>
        <h2>وضعیت اتصال سرویس‌ها</h2>
        <div class="hint">فقط اتصال بررسی می‌شود؛ هیچ توکنی نمایش داده یا تغییر داده نمی‌شود.</div>
      </div>
      <button class="btn" id="conn-check-btn" onclick="checkConnections()">بررسی وضعیت</button>
    </div>
    <div class="hint" id="conn-updated">هنوز بررسی نشده.</div>
    <div class="conn-grid" id="conn-list"><div class="empty">برای دیدن وضعیت، دکمه «بررسی وضعیت» را بزنید.</div></div>
    <div class="hint">اعتبار GitHub API بررسی می‌شود، اما اجرای Workflow آزمایشی انجام نمی‌شود. بررسی Tavily از API وضعیت استفاده می‌کند و کردیت جستجو مصرف نمی‌کند. بررسی مدل‌ها یک فراخوانی کوچک انجام می‌دهد.</div>
  </section>

  <footer>AlexSport · نسخه آزمایشی ایجنت</footer>
</div>

<script>
var BASE = "";
var COLAB_PUBLIC_READY = __COLAB_PUBLIC_READY_JSON__;
var API_INFO = __API_INFO_JSON__;

function $(id) { return document.getElementById(id); }

// ---------- انتخاب و پیش‌نمایش تصویر (فقط در حافظهٔ همین صفحه) ----------
var IMAGE_HELP = "JPG، PNG یا WebP تا ۳ MiB؛ برای تحلیل، پرسش خود را هم بنویسید.";
var IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
var MAX_IMAGE_BYTES = 3 * 1024 * 1024;
var selectedImage = null;
var imageReadToken = 0;

function setImageStatus(text, isError) {
  var status = $("image-status");
  status.textContent = text;
  status.classList.toggle("err", Boolean(isError));
}

function chooseImage() {
  if ($("chat-btn").disabled) return;
  $("image-file").click();
}

function showSelectedImage(file, dataUrl) {
  selectedImage = { dataUrl: dataUrl, type: file.type, name: file.name, size: file.size };
  $("image-preview-img").src = dataUrl;
  $("image-preview-name").textContent = file.name;
  $("image-preview").hidden = false;
  setImageStatus("تصویر انتخاب شد؛ پرسش خود را بنویسید و ارسال کنید.", false);
}

function removeSelectedImage() {
  imageReadToken++;
  selectedImage = null;
  $("image-file").value = "";
  $("image-preview-img").removeAttribute("src");
  $("image-preview-name").textContent = "";
  $("image-preview").hidden = true;
  setImageStatus(IMAGE_HELP, false);
}

$("image-file").addEventListener("change", function () {
  var input = $("image-file");
  var file = input.files && input.files[0];
  input.value = "";
  if (!file) return;

  var token = ++imageReadToken;
  if (IMAGE_TYPES.indexOf(file.type) < 0) {
    setImageStatus("فقط فایل JPG، PNG یا WebP پشتیبانی می‌شود.", true);
    return;
  }
  if (!file.size) {
    setImageStatus("فایل تصویر خالی است.", true);
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    setImageStatus("اندازهٔ تصویر باید حداکثر ۳ MiB باشد.", true);
    return;
  }

  var reader = new FileReader();
  reader.onerror = function () {
    if (token === imageReadToken) setImageStatus("خواندن فایل تصویر ناموفق بود.", true);
  };
  reader.onload = function () {
    if (token !== imageReadToken) return;
    var dataUrl = typeof reader.result === "string" ? reader.result : "";
    if (!dataUrl.startsWith("data:" + file.type + ";base64,")) {
      setImageStatus("تبدیل تصویر به قالب قابل ارسال ناموفق بود.", true);
      return;
    }
    showSelectedImage(file, dataUrl);
  };
  reader.readAsDataURL(file);
});

// تب‌ها: جابه‌جایی با کلیدهای جهت‌دار مطابق الگوی ARIA
document.querySelectorAll('[role="tablist"] [role="tab"]').forEach(function (b) {
  function activateTab() {
    document.querySelectorAll('[role="tablist"] [role="tab"]').forEach(function (x) {
      var selected = x === b;
      x.classList.toggle("active", selected);
      x.setAttribute("aria-selected", selected ? "true" : "false");
      x.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll('[role="tabpanel"]').forEach(function (panel) {
      var selected = panel.id === b.getAttribute("aria-controls");
      panel.classList.toggle("active", selected);
      panel.hidden = !selected;
    });
    if (b.dataset.tab === "status") checkConnections();
  }
  b.addEventListener("click", activateTab);
  b.addEventListener("keydown", function (event) {
    var tabs = Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]'));
    var index = tabs.indexOf(b), next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[next].focus();
    tabs[next].click();
  });
});

function esc(s) {
  var d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function loading(btn, on, txt) {
  btn.disabled = on;
  if (on) { btn.dataset.old = btn.textContent; btn.textContent = txt || "لطفاً صبر کنید..."; }
  else { btn.textContent = btn.dataset.old || btn.textContent; }
}

async function post(path, body, btn, busyTxt, extraHeaders) {
  loading(btn, true, busyTxt);
  try {
    var headers = Object.assign({ "Content-Type": "application/json" }, extraHeaders || {});
    var r = await fetch(BASE + path, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(body)
    });
    var j = await r.json();
    if (!r.ok) throw new Error(j.error || ("خطای " + r.status));
    return j;
  } finally {
    loading(btn, false);
  }
}

function updateColabStorageStatus() {
  var status = $("colab-storage-status");
  if (!status) return;
  status.classList.remove("error");
  var obedientMode = typeof mode !== "undefined" && mode === "obedient";
  if (!obedientMode) {
    status.textContent = "ساخت notebook در Colab فقط در حالت «مطیع» در دسترس است.";
    return;
  }
  if (!COLAB_PUBLIC_READY) {
    status.textContent = "لینک موقت Colab فعال نیست؛ در Worker باید KV با binding به نام COLAB_STORE تنظیم شود.";
    status.classList.add("error");
    return;
  }
  status.textContent = "روش فعلی: لینک عمومی موقت تا ۲۴ ساعت؛ هرکس URL را داشته باشد می‌تواند notebook را ببیند. برای نگه‌داشتن نسخهٔ شخصی، notebook را در Colab باز کنید و از File → Copy to Drive (یا Save a copy in Drive) استفاده کنید. این کپی در Drive شما می‌ماند و به انقضای لینک موقت وابسته نیست؛ حساب شما در Colab ذخیره‌اش می‌کند و Worker به Drive وصل نمی‌شود. هیچ سلولی خودکار اجرا نمی‌شود.";
}

// ---------- ساخت تصویر ----------
var generatedImageUrl = null;

function clearGeneratedImage() {
  if (generatedImageUrl) URL.revokeObjectURL(generatedImageUrl);
  generatedImageUrl = null;
  $("image-gen-preview").removeAttribute("src");
  $("image-gen-download").removeAttribute("href");
  $("image-gen-download").hidden = true;
  $("image-gen-result").hidden = true;
}

async function generateImage() {
  var prompt = $("image-gen-prompt").value.trim();
  var status = $("image-gen-status");
  status.classList.remove("err");
  if (!prompt) {
    status.textContent = "توصیف تصویر خالی است.";
    status.classList.add("err");
    $("image-gen-prompt").focus();
    return;
  }
  if (prompt.length > 2048) {
    status.textContent = "توصیف تصویر حداکثر ۲٬۰۴۸ نویسه باشد.";
    status.classList.add("err");
    return;
  }

  clearGeneratedImage();
  status.textContent = "در حال ساخت تصویر...";
  try {
    var j = await post("/generate-image", { prompt: prompt }, $("image-gen-btn"), "در حال ساخت...");
    var imageData = typeof j.image === "string" ? j.image : "";
    var match = new RegExp("^data:image/jpeg;base64,([A-Za-z0-9+/]+={0,2})$").exec(imageData);
    if (!match) throw new Error("پاسخ تصویر در قالب معتبر نبود.");

    var binary = atob(match[1]);
    if (!binary.length) throw new Error("تصویر خروجی خالی است.");
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    var blob = new Blob([bytes], { type: "image/jpeg" });
    generatedImageUrl = URL.createObjectURL(blob);
    $("image-gen-preview").src = generatedImageUrl;
    $("image-gen-download").href = generatedImageUrl;
    $("image-gen-download").hidden = false;
    $("image-gen-result").hidden = false;
    status.textContent = "تصویر آماده است؛ برای ذخیره روی «دانلود تصویر» بزنید.";
  } catch (e) {
    clearGeneratedImage();
    status.textContent = "❌ " + String(e.message || e);
    status.classList.add("err");
  }
}

// ---------- سه حالت پاسخ ----------
var mode = "normal";
try {
  var savedMode = localStorage.getItem("flash_mode");
  mode = ["normal", "skeptic", "obedient"].indexOf(savedMode) >= 0 ? savedMode : "normal";
} catch (e) {}

function setMode(m) {
  mode = ["normal", "skeptic", "obedient"].indexOf(m) >= 0 ? m : "normal";
  try { localStorage.setItem("flash_mode", mode); } catch (e) {}
  $("mode-normal").classList.toggle("active", mode === "normal");
  $("mode-skeptic").classList.toggle("active", mode === "skeptic");
  $("mode-obedient").classList.toggle("active", mode === "obedient");
  updateColabStorageStatus();
}

// ---------- تاریخچه مکالمه (ذخیره در مرورگر) ----------
// NOTE: اسم متغیر history نیست چون با window.history مرورگر تداخل می‌کنه!
var chatLog = [];
try {
  var parsedLog = JSON.parse(localStorage.getItem("flash_history") || "[]");
  chatLog = Array.isArray(parsedLog) ? parsedLog : [];
} catch (e) { chatLog = []; }

function saveHistory() {
  try {
    var persisted = chatLog.slice(-40).map(function (entry) {
      if (!entry || typeof entry !== "object") return entry;
      var copy = {};
      Object.keys(entry).forEach(function (key) {
        if (key !== "generatedImage" && key !== "imageData" && key !== "imageType" && key !== "imageName" && key !== "imageSize") copy[key] = entry[key];
      });
      return copy;
    });
    localStorage.setItem("flash_history", JSON.stringify(persisted));
  } catch (e) {}
  updateHistInfo();
}
function updateHistInfo() {
  var el = $("hist-info");
  if (el) el.textContent = chatLog.length ? ("تاریخچه: " + chatLog.length + " پیام") : "تاریخچه: جدید";
}
function clearHistory() {
  chatLog = [];
  editIndex = null;
  $("edit-bar").style.display = "none";
  try { localStorage.removeItem("flash_history"); } catch (e) {}
  renderMsgs();
}

// ---------- رندر پیام‌ها ----------
function renderMsgs() {
  var box = $("msgs");
  box.innerHTML = "";
  if (!chatLog.length) {
    box.innerHTML = '<div class="empty">سوالی بپرسید تا ایجنت اجرا بشه...</div>';
    updateHistInfo();
    return;
  }
  chatLog.forEach(function (m, i) {
    if (m && (m.role === "user" || m.role === "assistant") && m.content) {
      appendEntry(m, i);
    }
  });
  box.scrollTop = box.scrollHeight;
  updateHistInfo();
}

function appendEntry(m, i) {
  var box = $("msgs");
  var empty = box.querySelector(".empty");
  if (empty) empty.remove();

  var wrap = document.createElement("div");
  wrap.className = "msg-wrap " + (m.role === "user" ? "user" : "bot");

  if (m.role === "assistant" && m.imageAnalysis) {
    var imageBadge = document.createElement("span");
    imageBadge.className = "mode-badge image-analysis";
    imageBadge.textContent = "🖼 تحلیل تصویر";
    wrap.appendChild(imageBadge);
  }

  if (m.role === "user" && m.hasImage) {
    var imageLabel = document.createElement("div");
    imageLabel.className = "image-marker";
    imageLabel.textContent = "📷 تصویر پیوست‌شده";
    wrap.appendChild(imageLabel);
  }

  if (m.role === "assistant" && (m.mode === "skeptic" || m.mode === "obedient")) {
    var mb = document.createElement("span");
    mb.className = "mode-badge " + m.mode;
    mb.textContent = m.mode === "skeptic" ? "🔍 بررسی ادعا" : "🤝 مطیع";
    wrap.appendChild(mb);
  }

  // بخش تفکر مدل (جمع‌شونده)
  if (m.role === "assistant" && m.thinking) {
    var det = document.createElement("details");
    det.className = "think";
    var sum = document.createElement("summary");
    sum.textContent = "💭 تفکر مدل";
    var tbody = document.createElement("div");
    tbody.className = "think-body";
    tbody.textContent = String(m.thinking);
    det.appendChild(sum);
    det.appendChild(tbody);
    wrap.appendChild(det);
  }

  var bubble = document.createElement("div");
  bubble.className = "msg";
  bubble.textContent = String(m.content);

  if (m.role === "assistant" && m.tools && m.tools.length) {
    var tw = document.createElement("div");
    tw.className = "tools";
    m.tools.forEach(function (t) {
      var p = document.createElement("span");
      p.className = "tool-pill";
      p.textContent = "🔧 " + t;
      tw.appendChild(p);
    });
    bubble.appendChild(tw);
  }
  wrap.appendChild(bubble);

  if (m.role === "assistant" && typeof m.generatedImage === "string" && /^data:image[/]jpeg;base64,/.test(m.generatedImage)) {
    var generatedImg = document.createElement("img");
    generatedImg.src = m.generatedImage;
    generatedImg.alt = "تصویر تولیدشده بر اساس درخواست";
    generatedImg.style.cssText = "display:block;max-width:min(100%,520px);max-height:520px;border-radius:12px;margin-top:10px";
    wrap.appendChild(generatedImg);
    var download = document.createElement("a");
    download.href = m.generatedImage;
    download.download = "generated-image.jpg";
    download.className = "actbtn";
    download.textContent = "دانلود تصویر";
    wrap.appendChild(download);
  }

  if (m.role === "assistant" && Array.isArray(m.notebooks)) {
    m.notebooks.forEach(function (notebook) {
      if (!notebook || typeof notebook !== "object") return;
      var openUrl = "";
      try {
        var parsedUrl = new URL(String(notebook.openUrl || ""));
        if (parsedUrl.protocol === "https:" && parsedUrl.hostname.toLowerCase() === "colab.research.google.com") openUrl = parsedUrl.href;
      } catch (e) {}
      if (!openUrl) return;

      var card = document.createElement("div");
      card.className = "colab-link-card";
      var title = document.createElement("div");
      title.className = "colab-link-title";
      title.textContent = "📓 " + String(notebook.title || "Colab notebook").slice(0, 100);
      card.appendChild(title);

      var link = document.createElement("a");
      link.className = "colab-open-link";
      link.href = openUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "بازکردن notebook در Google Colab ↗";
      card.appendChild(link);

      if (notebook.storage === "public" && notebook.fileUrl) {
        try {
          var rawUrl = new URL(String(notebook.fileUrl), location.href);
          if (rawUrl.origin === location.origin && rawUrl.pathname.indexOf("/colab-public/") === 0) {
            var downloadLink = document.createElement("a");
            downloadLink.className = "colab-download-link";
            downloadLink.href = rawUrl.href;
            downloadLink.download = "colab-notebook.ipynb";
            downloadLink.textContent = "دانلود فایل .ipynb";
            card.appendChild(downloadLink);
          }
        } catch (e) {}
      }

      var meta = document.createElement("div");
      meta.className = "colab-link-meta";
      var expiryText = "لینک عمومی موقت؛ هرکس URL را دارد می‌تواند کد را ببیند.";
      if (notebook.expiresAt) {
        var expiryDate = new Date(notebook.expiresAt);
        if (!isNaN(expiryDate.getTime())) expiryText += " انقضا: " + expiryDate.toLocaleString();
      }
      meta.textContent = expiryText;
      card.appendChild(meta);
      wrap.appendChild(card);
    });
  }

  // دکمه‌های اکشن
  var acts = document.createElement("div");
  acts.className = "actions";

  var cBtn = document.createElement("button");
  cBtn.className = "actbtn";
  cBtn.textContent = "کپی";
  cBtn.onclick = function () { copyText(String(m.content), cBtn); };
  acts.appendChild(cBtn);

  if (m.role === "user") {
    var eBtn = document.createElement("button");
    eBtn.className = "actbtn";
    eBtn.textContent = "✏️ ویرایش";
    eBtn.onclick = function () { editMsg(i); };
    acts.appendChild(eBtn);
  } else {
    var rBtn = document.createElement("button");
    rBtn.className = "actbtn";
    rBtn.textContent = "↻ بازارسال";
    rBtn.onclick = function () { regenMsg(i); };
    acts.appendChild(rBtn);
  }
  wrap.appendChild(acts);

  box.appendChild(wrap);
  box.scrollTop = box.scrollHeight;
  return wrap;
}

function copyText(text, btn) {
  function done() {
    if (btn) {
      var old = btn.textContent;
      btn.textContent = "✓";
      setTimeout(function () { btn.textContent = old; }, 1200);
    }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
  } else { fallbackCopy(text); done(); }
}
function fallbackCopy(text) {
  var ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (e) {}
  document.body.removeChild(ta);
}

// ---------- ویرایش پیام کاربر ----------
var editIndex = null;

function editMsg(i) {
  if (!chatLog[i] || chatLog[i].role !== "user") return;
  editIndex = i;
  $("chat-in").value = String(chatLog[i].content);
  $("edit-bar").style.display = "flex";
  if (chatLog[i].hasImage) {
    if (chatLog[i].imageData && chatLog[i].imageType) {
      showSelectedImage({
        name: chatLog[i].imageName || "image",
        type: chatLog[i].imageType,
        size: chatLog[i].imageSize || 0
      }, chatLog[i].imageData);
    } else {
      removeSelectedImage();
      setImageStatus("تصویر پیام قبلی در مرورگر ذخیره نشده؛ برای ارسال دوباره، آن را مجدداً انتخاب کنید.", true);
    }
  } else if (selectedImage) {
    removeSelectedImage();
  }
  $("chat-in").focus();
}
function cancelEdit() {
  editIndex = null;
  $("chat-in").value = "";
  $("edit-bar").style.display = "none";
}

// ---------- بازارسال (تولید دوباره جواب) ----------
async function regenMsg(i) {
  if ($("chat-btn").disabled) return;
  var lastUser = i - 1;
  while (lastUser >= 0 && chatLog[lastUser].role !== "user") lastUser--;
  if (lastUser < 0) return;
  var entry = chatLog[lastUser];
  var q = String(entry.content);
  var attachment = null;
  if (entry.hasImage) {
    if (entry.imageData && entry.imageType) {
      attachment = {
        dataUrl: entry.imageData,
        type: entry.imageType,
        name: entry.imageName || "image",
        size: entry.imageSize || 0
      };
    } else if (selectedImage) {
      attachment = selectedImage;
    } else {
      $("chat-in").value = q;
      setImageStatus("برای بازارسال این پیام، تصویر را دوباره انتخاب کنید.", true);
      $("image-file").click();
      return;
    }
  }
  chatLog = chatLog.slice(0, lastUser);
  renderMsgs();
  var sent = await sendText(q, attachment);
  if (sent && attachment && selectedImage === attachment) removeSelectedImage();
}

// ---------- گفتگوی صوتی نوبتی: Nova-3 فارسی برای ورودی، صدای نصب‌شدهٔ دستگاه برای خروجی ----------
var voiceRecorder = null;
var voiceStream = null;
var voiceChunks = [];
var voiceBusy = false;
var speechVoices = [];
var voicePrefKey = "aaicl_voice_choice";

function refreshVoiceChoices() {
  if (!window.speechSynthesis) { $("voice-choice").innerHTML = '<option value="">در این مرورگر پشتیبانی نمی‌شود</option>'; return; }
  speechVoices = window.speechSynthesis.getVoices() || [];
  var select = $("voice-choice");
  var previous = "";
  try { previous = localStorage.getItem(voicePrefKey) || ""; } catch (e) {}
  select.innerHTML = "";
  if (!speechVoices.length) { select.innerHTML = '<option value="">صدای نصب‌شده پیدا نشد</option>'; return; }
  speechVoices.forEach(function (voice, index) {
    var option = document.createElement("option");
    option.value = String(index);
    option.textContent = voice.name + " — " + voice.lang + (voice.default ? " (پیش‌فرض)" : "");
    select.appendChild(option);
  });
  var match = speechVoices.findIndex(function (voice) { return voice.name + "|" + voice.lang === previous; });
  if (match < 0) match = speechVoices.findIndex(function (voice) { return /^fa([_-]|$)/i.test(voice.lang); });
  if (match < 0) match = speechVoices.findIndex(function (voice) { return voice.default; });
  select.value = String(Math.max(0, match));
  select.onchange = function () {
    var voice = speechVoices[Number(select.value)];
    try { if (voice) localStorage.setItem(voicePrefKey, voice.name + "|" + voice.lang); } catch (e) {}
  };
  var hasFa = speechVoices.some(function (voice) { return /^fa([_-]|$)/i.test(voice.lang); });
  $("voice-status").textContent = hasFa
    ? "صدای فارسی پیدا شد. صدای خروجی از voice انتخابی مرورگر/سیستم استفاده می‌کند."
    : "صدای فارسی روی این دستگاه پیدا نشد؛ برای خروجی فارسی یک voice فارسی از تنظیمات سیستم نصب کنید. میکروفون از Whisper چندزبانه استفاده می‌کند.";
}
if (window.speechSynthesis) {
  refreshVoiceChoices();
  window.speechSynthesis.onvoiceschanged = refreshVoiceChoices;
}

function speakReply(text) {
  if (!$("voice-auto-speak").checked || !window.speechSynthesis || !text) return;
  window.speechSynthesis.cancel();
  var utterance = new SpeechSynthesisUtterance(String(text).slice(0, 5000));
  var selected = speechVoices[Number($("voice-choice").value)];
  utterance.lang = selected ? selected.lang : "fa-IR";
  if (selected) utterance.voice = selected;
  window.speechSynthesis.speak(utterance);
}

function testSelectedVoice() {
  if (!window.speechSynthesis) { $("voice-status").textContent = "مرورگر این قابلیت را ندارد."; return; }
  window.speechSynthesis.cancel();
  var utterance = new SpeechSynthesisUtterance("سلام، صدای انتخاب‌شده برای پاسخ‌های دستیار همین است.");
  var selected = speechVoices[Number($("voice-choice").value)];
  utterance.lang = selected ? selected.lang : "fa-IR";
  if (selected) utterance.voice = selected;
  window.speechSynthesis.speak(utterance);
}

async function toggleVoiceRecording() {
  if (voiceBusy) return;
  var button = $("voice-record-btn");
  if (voiceRecorder && voiceRecorder.state === "recording") {
    button.textContent = "در حال آماده‌سازی...";
    button.disabled = true;
    voiceRecorder.stop();
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    $("voice-status").textContent = "ضبط صدا در این مرورگر پشتیبانی نمی‌شود؛ از HTTPS و مرورگر به‌روز استفاده کنید."; return;
  }
  try {
    voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    voiceChunks = [];
    var options = {};
    if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) options.mimeType = "audio/webm;codecs=opus";
    voiceRecorder = new MediaRecorder(voiceStream, options);
    voiceRecorder.ondataavailable = function (event) { if (event.data && event.data.size) voiceChunks.push(event.data); };
    voiceRecorder.onerror = function () { stopVoiceTracks(); voiceBusy = false; button.disabled = false; button.textContent = "🎙 صحبت کن"; $("voice-status").textContent = "ضبط صدا خطا داد."; };
    voiceRecorder.onstop = function () {
      var blob = new Blob(voiceChunks, { type: voiceRecorder.mimeType || "audio/webm" });
      stopVoiceTracks();
      transcribeVoice(blob);
    };
    voiceRecorder.start();
    button.textContent = "⏹ پایان صحبت";
    $("voice-status").textContent = "گوش می‌دهم… پس از پایان، روی دکمه بزنید تا گفتار به متن تبدیل و برای پاسخ ارسال شود.";
  } catch (error) {
    stopVoiceTracks();
    $("voice-status").textContent = "دسترسی به میکروفون داده نشد یا خطا رخ داد.";
  }
}

function stopVoiceTracks() {
  if (voiceStream) voiceStream.getTracks().forEach(function (track) { track.stop(); });
  voiceStream = null;
}

async function transcribeVoice(blob) {
  var button = $("voice-record-btn");
  voiceBusy = true;
  button.disabled = true;
  button.textContent = "در حال تبدیل گفتار…";
  try {
    if (!blob || !blob.size) throw new Error("صدایی ضبط نشد.");
    if (blob.size > 12 * 1024 * 1024) throw new Error("فایل از سقف ۱۲ MiB بیشتر شد.");
    var form = new FormData();
    form.append("audio", blob, "voice.webm");
    var response = await fetch("/transcribe", { method: "POST", body: form });
    var data = await response.json();
    if (!response.ok) throw new Error(data.error || ("خطای " + response.status));
    $("chat-in").value = data.transcript || "";
    if (!$("chat-in").value.trim()) throw new Error("گفتاری تشخیص داده نشد.");
    $("voice-status").textContent = "متوجه شدم: «" + $("chat-in").value + "» — در حال پاسخ…";
    await sendChat();
  } catch (error) {
    $("voice-status").textContent = "❌ " + String(error.message || error);
  } finally {
    voiceBusy = false;
    button.disabled = false;
    button.textContent = "🎙 صحبت کن";
  }
}

// ---------- ارسال پیام ----------
async function sendChat() {
  var input = $("chat-in");
  var text = input.value.trim();
  var attachment = selectedImage;
  if (!text) {
    if (attachment) setImageStatus("برای تحلیل تصویر، پرسش خود را هم وارد کنید.", true);
    return;
  }
  if (editIndex !== null) {
    chatLog = chatLog.slice(0, editIndex);
    editIndex = null;
    $("edit-bar").style.display = "none";
    input.value = "";
  }
  var sent = await sendText(text, attachment);
  if (sent && attachment && selectedImage === attachment) removeSelectedImage();
}

async function sendText(text, imageAttachment) {
  var btn = $("chat-btn");
  var input = $("chat-in");
  var hasImage = Boolean(imageAttachment && imageAttachment.dataUrl);
  btn.disabled = true;
  $("attach-image-btn").disabled = true;
  $("remove-image-btn").disabled = true;

  var userEntry = { role: "user", content: text };
  if (hasImage) {
    userEntry.hasImage = true;
    userEntry.imageData = imageAttachment.dataUrl;
    userEntry.imageType = imageAttachment.type;
    userEntry.imageName = imageAttachment.name;
    userEntry.imageSize = imageAttachment.size;
  }
  chatLog.push(userEntry);
  renderMsgs();

  // پیام موقت در حال فکر کردن
  var pendingWrap = appendEntry({ role: "assistant", content: hasImage ? "در حال تحلیل تصویر..." : "در حال فکر کردن..." }, -1);
  var pendingBubble = pendingWrap.querySelector(".msg");

  try {
    var hist = hasImage ? [] : chatLog.slice(0, chatLog.length - 1).slice(-16)
      .filter(function (entry) {
        return entry && (entry.role === "user" || entry.role === "assistant") && typeof entry.content === "string";
      })
      .map(function (entry) {
        return {
          role: entry.role,
          content: entry.role === "user" && entry.hasImage
            ? "پرسش قبلی دربارهٔ تصویر پیوست‌شده: " + entry.content
            : entry.content
        };
      });
    var j = hasImage
      ? await post("/analyze-image", { question: text, image: imageAttachment.dataUrl }, btn, "تحلیل تصویر...")
      : await post("/chat", { message: text, history: hist, mode: mode }, btn, "ارسال...");
    var answer = j.answer || "(جواب خالی)";
    if (hasImage) {
      delete userEntry.imageData;
      delete userEntry.imageType;
      delete userEntry.imageName;
      delete userEntry.imageSize;
    }
    var assistantEntry = { role: "assistant", content: answer };
    if (typeof j.image === "string") assistantEntry.generatedImage = j.image;
    if (hasImage) {
      assistantEntry.imageAnalysis = true;
      if (Array.isArray(j.tools)) assistantEntry.tools = j.tools;
    } else {
      assistantEntry.tools = j.tools || [];
      assistantEntry.mode = j.mode || mode;
      assistantEntry.thinking = j.thinking || "";
      assistantEntry.notebooks = Array.isArray(j.notebooks) ? j.notebooks : [];
    }
    chatLog.push(assistantEntry);
    saveHistory();
    renderMsgs();
    if (!hasImage) speakReply(answer);
    return true;
  } catch (e) {
    pendingBubble.textContent = "❌ " + e.message;
    pendingBubble.classList.add("err");
    var acts = pendingWrap.querySelector(".actions");
    if (acts) acts.remove();
    return false;
  } finally {
    btn.disabled = false;
    $("attach-image-btn").disabled = false;
    $("remove-image-btn").disabled = false;
    input.focus();
  }
}

// ---------- اسناد ----------
async function ingestDoc() {
  var text = $("doc-text").value.trim();
  var src = $("doc-src").value.trim() || "doc";
  if (!text) { $("doc-out").textContent = "متن سند خالیه!"; return; }
  var out = $("doc-out");
  out.textContent = "در حال پردازش...";
  try {
    var j = await post("/ingest", { text: text, source: src }, $("doc-btn"), "ذخیره...");
    out.innerHTML = '<span class="ok">✅ ' + j.inserted + ' تکه ذخیره شد (منبع: ' + esc(src) + ')</span>';
    $("doc-text").value = "";
  } catch (e) {
    out.innerHTML = '<span class="err">❌ ' + esc(e.message) + '</span>';
  }
}

// ---------- ترجمه ----------
async function doTranslate() {
  var text = $("tr-in").value.trim();
  var lang = $("tr-lang").value;
  if (!text) { $("tr-out").textContent = "متن خالیه!"; return; }
  var out = $("tr-out");
  out.textContent = "در حال ترجمه...";
  try {
    var j = await post("/translate", { text: text, target_lang: lang }, $("tr-btn"), "ترجمه...");
    out.textContent = j.translation || "(نتیجه خالی)";
  } catch (e) {
    out.innerHTML = '<span class="err">❌ ' + esc(e.message) + '</span>';
  }
}

// ---------- تست RAG ----------
async function debugRag() {
  var q = $("rag-in").value.trim();
  if (!q) { $("rag-out").textContent = "عبارت جستجو خالیه!"; return; }
  var out = $("rag-out");
  out.textContent = "در حال جستجو...";
  try {
    var j = await post("/debug-rag", { query: q }, $("rag-btn"), "جستجو...");
    if (!j.hits || !j.hits.length) {
      out.innerHTML = '<span class="err">نتیجه‌ای پیدا نشد. (ایندکس خالیه یا امتیاز زیر ۰.۳۵)</span>';
      return;
    }
    var html = "";
    j.hits.forEach(function (h) {
      html += '<div class="hit"><span class="score">امتیاز: ' + h.score.toFixed(3) + '</span> · <b>' + esc(h.source) + '</b><br>' + esc(h.text) + '</div>';
    });
    out.innerHTML = html;
  } catch (e) {
    out.innerHTML = '<span class="err">❌ ' + esc(e.message) + '</span>';
  }
}

// ---------- وضعیت اتصال سرویس‌ها ----------
function renderConnectionStatus(payload) {
  var names = {
    worker: "Cloudflare Worker",
    ai_chat: "مدل چت (Workers AI)",
    ai_embedding: "مدل embedding برای RAG",
    vectorize: "Vectorize",
    edgesearch: "EdgeSearch · جستجوی اصلی",
    tavily: "Tavily · جستجوی پشتیبان",
    github: "GitHub Actions · اجرای برنامه"
  };
  var labels = {
    connected: "متصل",
    not_configured: "تنظیم نشده",
    invalid: "نامعتبر",
    rate_limited: "محدودیت موقت",
    unavailable: "در دسترس نیست"
  };
  var list = $("conn-list");
  list.textContent = "";
  var checks = Array.isArray(payload.checks) ? payload.checks : [];
  checks.forEach(function (item) {
    var card = document.createElement("div");
    card.className = "conn-card";

    var head = document.createElement("div");
    head.className = "conn-head";
    var name = document.createElement("div");
    name.className = "conn-name";
    name.textContent = names[item.id] || String(item.id || "سرویس");

    var state = Object.prototype.hasOwnProperty.call(labels, item.status) ? item.status : "unavailable";
    var badge = document.createElement("span");
    badge.className = "conn-status " + state;
    badge.textContent = labels[state];
    head.appendChild(name);
    head.appendChild(badge);

    var message = document.createElement("div");
    message.className = "conn-message";
    message.textContent = String(item.message || "");
    card.appendChild(head);
    card.appendChild(message);
    list.appendChild(card);
  });
  if (!checks.length) {
    list.innerHTML = '<div class="empty">وضعیت سرویس‌ها دریافت نشد.</div>';
  }

  var checkedAt = new Date(payload.checkedAt);
  $("conn-updated").textContent = isNaN(checkedAt.getTime())
    ? "زمان بررسی ثبت نشد."
    : "آخرین بررسی: " + checkedAt.toLocaleString("fa-IR");
}

async function checkConnections() {
  var btn = $("conn-check-btn");
  if (btn.disabled) return;
  var oldText = btn.textContent;
  btn.disabled = true;
  btn.textContent = "در حال بررسی...";
  $("conn-updated").textContent = "در حال پرس‌وجو از سرویس‌ها...";
  $("conn-list").innerHTML = '<div class="empty">در حال بررسی اتصال‌ها...</div>';
  try {
    var r = await fetch(BASE + "/connection-status", { method: "GET", cache: "no-store" });
    var j = await r.json();
    if (!r.ok) throw new Error("خطای " + r.status);
    renderConnectionStatus(j);
  } catch (e) {
    $("conn-list").innerHTML = '<div class="result err">❌ بررسی وضعیت ناموفق بود: ' + esc(e.message || e) + '</div>';
    $("conn-updated").textContent = "بررسی کامل نشد.";
  } finally {
    btn.disabled = false;
    btn.textContent = oldText;
  }
}

// ---------- بخش دریافت API ----------
function renderApiInfo() {
  var urlInput = document.getElementById("api-url");
  var keyBox = document.getElementById("api-keys");
  var list = document.getElementById("api-examples");
  if (!urlInput || !keyBox || !list) return;
  var info = typeof API_INFO !== "undefined" && API_INFO ? API_INFO : null;
  var keys = info && info.keys ? info.keys : [];
  if (!info || keys.length === 0) {
    urlInput.value = "کلید API روی این سرویس تنظیم نشده است.";
    keyBox.innerHTML = '<div class="result err">هیچ secret از خانواده APP_API_KEY روی این سرویس ست نشده است.</div>';
    list.innerHTML = "";
    return;
  }
  var origin = info.origin || location.origin;
  urlInput.value = origin + info.path;
  var keyHtml = "";
  keys.forEach(function (k, i) {
    keyHtml += '<label style="margin-top:4px">' + esc(k.label) + '</label>' +
      '<input id="api-key-' + i + '" type="text" readonly onclick="this.select()">' +
      '<button class="actbtn" style="opacity:1;margin-bottom:6px" onclick="copyText(this.previousElementSibling.value, this)">کپی ' + esc(k.label) + '</button>';
  });
  keyBox.innerHTML = keyHtml;
  keys.forEach(function (k, i) {
    var el = document.getElementById("api-key-" + i);
    if (el) el.value = k.value;
  });
  var mainKey = keys[0].value;
  var examples = [
    ["چت — endpoint اصلی (مسیر بلند)", "POST", info.path, '{"message":"سلام"}'],
    ["چت — مسیر کوتاه", "POST", "/chat", '{"message":"سلام","mode":"normal"}'],
    ["ترجمه", "POST", "/translate", '{"text":"hello","target_lang":"fa"}'],
    ["ذخیره سند در RAG", "POST", "/ingest", '{"text":"متن سند...","source":"doc"}'],
    ["جستجوی وکتوری", "POST", "/debug-rag", '{"query":"..."}'],
    ["جستجوی وب دو لایه‌ای", "POST", "/debug-search", '{"query":"..."}'],
    ["محاسبه ریاضی", "POST", "/debug-code", '{"code":"2+2"}'],
    ["اجرای برنامه کامل (sandbox)", "POST", "/debug-exec", '{"language":"python","code":"print(1)"}'],
    ["ساخت تصویر", "POST", "/generate-image", '{"prompt":"..."}'],
    ["تحلیل تصویر", "POST", "/analyze-image", '{"question":"چیست؟","image":"data:image/png;base64,..."}'],
    ["وضعیت اتصال سرویس‌ها", "GET", "/connection-status", null]
  ];
  var html = "";
  examples.forEach(function (ex) {
    var method = ex[1];
    var target = origin + ex[2];
    var cmd = "curl -X " + method + " '" + target + "' -H 'X-API-Key: " + mainKey + "'";
    if (method === "POST") {
      cmd += " -H 'Content-Type: application/json'" + (ex[3] ? " -d '" + ex[3] + "'" : "");
    }
    html += '<div class="hit"><b>' + esc(ex[0]) + '</b>' +
      '<div class="result" style="margin-top:6px">' + esc(cmd) + '</div>' +
      '<button class="actbtn" style="opacity:1;margin-top:4px" onclick="copyText(this.previousElementSibling.textContent, this)">کپی</button></div>';
  });
  list.innerHTML = html;
}

// راه‌اندازی اولیه
setMode(mode);
renderMsgs();
renderApiInfo();
</script>
<script>window.__AAICL_PANEL_SESSION__ = __PANEL_SESSION_JSON__;</script>
<script>${PANEL_CLIENT_SCRIPT}</script>
</body>
</html>`;
