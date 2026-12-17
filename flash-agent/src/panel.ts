// پنل تست — HTML ساده بدون وابستگی خارجی
// داخل Worker سرو می‌شه: GET /panel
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
  nav { display: flex; gap: 8px; margin: 18px 0 14px; flex-wrap: wrap; justify-content: center; }
  nav button {
    background: #334155; color: #cbd5e1; border: 1px solid #475569;
    padding: 9px 18px; border-radius: 10px; cursor: pointer; font-size: 14px; font-family: inherit;
    transition: all .15s;
  }
  nav button:hover { background: #475569; }
  nav button.active { background: #f97316; border-color: #f97316; color: #fff; font-weight: bold; }
  .card {
    background: #1e293b; border: 1px solid #334155; border-radius: 14px;
    padding: 18px; display: none;
  }
  .card.active { display: block; }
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
  /* chat */
  #msgs { display: flex; flex-direction: column; gap: 12px; min-height: 200px; max-height: 420px; overflow-y: auto; padding: 4px; }
  .msg { max-width: 82%; padding: 11px 15px; border-radius: 14px; font-size: 14px; line-height: 1.9; white-space: pre-wrap; word-break: break-word; }
  .user { background: #f97316; color: #fff; align-self: flex-start; border-bottom-right-radius: 4px; }
  .bot { background: #334155; color: #e2e8f0; align-self: flex-end; border-bottom-left-radius: 4px; }
  .tools { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
  .tool-pill { background: #0ea5e9; color: #fff; font-size: 11px; padding: 2px 9px; border-radius: 999px; }
  .chatrow { display: flex; gap: 8px; margin-top: 14px; }
  .chatrow input { flex: 1; }
  .chatrow button { margin-top: 0; }
  .chathdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 12px; color: #94a3b8; }
  .linkbtn { background: none; border: none; color: #f87171; cursor: pointer; font-size: 12px; font-family: inherit; }
  .linkbtn:hover { text-decoration: underline; }
  .empty { text-align: center; color: #64748b; font-size: 13px; padding: 30px 0; }
  .hit { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 10px 12px; margin-top: 8px; font-size: 13px; }
  .hit b { color: #38bdf8; }
  .score { color: #f97316; font-size: 12px; }
  .err { color: #f87171; }
  .ok { color: #4ade80; }
  footer { text-align: center; font-size: 11px; color: #475569; margin-top: 20px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1><span class="badge-live">LIVE</span> پنل تست ایجنت Flash</h1>
    <p>GLM-4.7-Flash + RAG + جستجوی وب + ترجمه — روی Cloudflare Workers</p>
  </header>

  <nav>
    <button class="active" data-tab="chat">💬 چت</button>
    <button data-tab="docs">📚 اسناد (RAG)</button>
    <button data-tab="translate">🌐 ترجمه</button>
    <button data-tab="rag">🔍 تست جستجوی وکتوری</button>
  </nav>

  <!-- چت -->
  <section class="card active" id="tab-chat">
    <div class="chathdr">
      <span id="hist-info">تاریخچه: جدید</span>
      <button class="linkbtn" onclick="clearHistory()">🗑 پاک کردن تاریخچه</button>
    </div>
    <div id="msgs"><div class="empty">سوالی بپرسید تا ایجنت اجرا بشه...</div></div>
    <div class="chatrow">
      <input id="chat-in" type="text" placeholder="مثلاً: قوانین مرجوعی چیه؟" onkeydown="if(event.key==='Enter')sendChat()">
      <button class="btn" id="chat-btn" onclick="sendChat()">ارسال</button>
    </div>
    <div class="hint">تاریخچه مکالمه در مرورگر ذخیره می‌شه و بعد از باز کردن دوباره پنل هم باقی می‌مونه. ایجنت خودش تصمیم می‌گیره از RAG، جستجوی وب یا ترجمه استفاده کنه (حداکثر ۵ دور ابزار).</div>
  </section>

  <!-- اسناد -->
  <section class="card" id="tab-docs">
    <label>متن سند (قوانین، محصولات، دانشنامه...)</label>
    <textarea id="doc-text" rows="7" placeholder="متن سند رو اینجا بذار..."></textarea>
    <label>نام منبع (برای ردیابی)</label>
    <input id="doc-src" type="text" placeholder="مثلاً: rules یا products">
    <button class="btn" id="doc-btn" onclick="ingestDoc()">ذخیره در دانش (RAG)</button>
    <div class="result" id="doc-out">هنوز سندی ذخیره نشده.</div>
    <div class="hint">متن به تکه‌های کوچک split می‌شه، embed می‌شه و در Vectorize ذخیره می‌شه. چند سند پشت‌سرهم هم می‌تونی اضافه کنی.</div>
  </section>

  <!-- ترجمه -->
  <section class="card" id="tab-translate">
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
  <section class="card" id="tab-rag">
    <label>عبارت جستجو (بدون ایجنت — مستقیم Vectorize)</label>
    <input id="rag-in" type="text" placeholder="مثلاً: شماره پشتیبانی چنده؟">
    <button class="btn" id="rag-btn" onclick="debugRag()">جستجو</button>
    <div class="result" id="rag-out">نتایج با امتیاز شباهت اینجا نمایش داده می‌شه.</div>
    <div class="hint">امتیاز بالای ۰.۳۵ یعنی مرتبط. این تست مستقیم به مدل embedding وصله.</div>
  </section>

  <footer>flash-agent · Cloudflare Workers Free · 10,000 Neurons/day</footer>
</div>

<script>
var BASE = "";

function $(id) { return document.getElementById(id); }

// تب‌ها
document.querySelectorAll("nav button").forEach(function (b) {
  b.onclick = function () {
    document.querySelectorAll("nav button").forEach(function (x) { x.classList.remove("active"); });
    document.querySelectorAll(".card").forEach(function (x) { x.classList.remove("active"); });
    b.classList.add("active");
    $("tab-" + b.dataset.tab).classList.add("active");
  };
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

async function post(path, body, btn, busyTxt) {
  loading(btn, true, busyTxt);
  try {
    var r = await fetch(BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    var j = await r.json();
    if (!r.ok) throw new Error(j.error || ("خطای " + r.status));
    return j;
  } finally {
    loading(btn, false);
  }
}

// ---------- تاریخچه مکالمه (ذخیره در مرورگر) ----------
// NOTE: اسم متغیر history نیست چون با window.history مرورگر تداخل می‌کنه!
var chatLog = [];
try {
  var parsedLog = JSON.parse(localStorage.getItem("flash_history") || "[]");
  chatLog = Array.isArray(parsedLog) ? parsedLog : [];
} catch (e) { chatLog = []; }

function saveHistory() {
  try { localStorage.setItem("flash_history", JSON.stringify(chatLog.slice(-40))); } catch (e) {}
  updateHistInfo();
}
function updateHistInfo() {
  var el = $("hist-info");
  if (el) el.textContent = chatLog.length ? ("تاریخچه: " + chatLog.length + " پیام ذخیره شده") : "تاریخچه: جدید";
}
function clearHistory() {
  chatLog = [];
  try { localStorage.removeItem("flash_history"); } catch (e) {}
  $("msgs").innerHTML = '<div class="empty">سوالی بپرسید تا ایجنت اجرا بشه...</div>';
  updateHistInfo();
}
function loadHistory() {
  updateHistInfo();
  if (!chatLog.length) return;
  var box = $("msgs");
  box.innerHTML = "";
  chatLog.forEach(function (m) {
    if (m && (m.role === "user" || m.role === "assistant") && m.content) {
      addMsg(m.role === "user" ? "user" : "bot", String(m.content));
    }
  });
  box.scrollTop = box.scrollHeight;
}

// ---------- چت ----------
function addMsg(cls, text, tools) {
  var box = $("msgs");
  var empty = box.querySelector(".empty");
  if (empty) empty.remove();
  var m = document.createElement("div");
  m.className = "msg " + cls;
  m.textContent = text;
  if (tools && tools.length) {
    var tw = document.createElement("div");
    tw.className = "tools";
    tools.forEach(function (t) {
      var p = document.createElement("span");
      p.className = "tool-pill";
      p.textContent = "🔧 " + t;
      tw.appendChild(p);
    });
    m.appendChild(tw);
  }
  box.appendChild(m);
  box.scrollTop = box.scrollHeight;
  return m;
}

async function sendChat() {
  var input = $("chat-in");
  var text = input.value.trim();
  if (!text) return;
  input.value = "";
  addMsg("user", text);
  var pending = addMsg("bot", "در حال فکر کردن...");
  var btn = $("chat-btn");
  btn.disabled = true;
  try {
    var j = await post("/chat", { message: text, history: chatLog.slice(-16) }, btn, "ارسال...");
    var answer = j.answer || "(جواب خالی)";
    pending.textContent = answer;
    if (j.tools && j.tools.length) {
      var tw = document.createElement("div");
      tw.className = "tools";
      j.tools.forEach(function (t) {
        var p = document.createElement("span");
        p.className = "tool-pill";
        p.textContent = "🔧 " + t;
        tw.appendChild(p);
      });
      pending.appendChild(tw);
    }
    chatLog.push({ role: "user", content: text });
    chatLog.push({ role: "assistant", content: answer });
    saveHistory();
  } catch (e) {
    pending.textContent = "❌ " + e.message;
    pending.classList.add("err");
  } finally {
    btn.disabled = false;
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

// بارگذاری تاریخچه هنگام باز شدن پنل
loadHistory();
</script>
</body>
</html>`;
