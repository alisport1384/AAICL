import { API_PATH } from "./config";

const SESSION_COOKIE = "aaicl_panel_session";
const SESSION_HEADER = "X-Panel-Session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const encoder = new TextEncoder();

export interface SecurityEnv {
  PANEL_PASSWORD?: string;
  APP_API_KEY?: string;
  APP_API_KEY_PRIMARY?: string;
  APP_API_KEY_SECONDARY?: string;
  FMODEL_API_KEY?: string;
}

function base64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function safeEqual(actual: string, expected: string): boolean {
  if (!actual || !expected || actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < actual.length; index += 1) {
    difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

async function signature(password: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return base64Url(signed);
}

async function createToken(password: string, nowSeconds: number): Promise<string> {
  const expires = nowSeconds + SESSION_TTL_SECONDS;
  const value = `panel-v1:${expires}`;
  return `${expires}.${await signature(password, value)}`;
}

async function validToken(token: string, password: string, nowSeconds: number): Promise<boolean> {
  const match = /^(\d+)\.([A-Za-z0-9_-]+)$/.exec(token);
  if (!match) return false;
  const expires = Number(match[1]);
  if (!Number.isSafeInteger(expires) || expires <= nowSeconds) return false;
  const expected = await signature(password, `panel-v1:${expires}`);
  return safeEqual(match[2], expected);
}

function cookieToken(request: Request): string | null {
  const cookies = request.headers.get("Cookie") || "";
  for (const part of cookies.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== SESSION_COOKIE) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return part.slice(separator + 1).trim();
    }
  }
  return null;
}

export async function panelSessionFromRequest(
  request: Request,
  env: SecurityEnv,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<string | null> {
  const password = env.PANEL_PASSWORD;
  if (!password) return null;
  const candidates = [request.headers.get(SESSION_HEADER), cookieToken(request)];
  for (const candidate of candidates) {
    if (candidate && await validToken(candidate, password, nowSeconds)) return candidate;
  }
  return null;
}

export async function createPanelSession(password: string): Promise<string> {
  if (!password) throw new Error("Panel password is not configured.");
  return createToken(password, Math.floor(Date.now() / 1000));
}

export function panelSessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function clearedPanelSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function validPanelPassword(actual: string, expected: string): boolean {
  return safeEqual(actual, expected);
}

export function apiKeyForPath(path: string, env: SecurityEnv): string | null {
  if (path === API_PATH) return env.APP_API_KEY || null;
  return null;
}

export function hasApiKey(request: Request, env: SecurityEnv): boolean {
  const candidates = [env.APP_API_KEY, env.APP_API_KEY_PRIMARY, env.APP_API_KEY_SECONDARY, env.FMODEL_API_KEY].filter(
    (value): value is string => Boolean(value),
  );
  if (candidates.length === 0) return false;
  const authorization = request.headers.get("Authorization") || "";
  const bearer = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const supplied = request.headers.get("X-API-Key") || bearer;
  return candidates.some((expected) => safeEqual(supplied, expected));
}

export function hasValidApiKey(request: Request, path: string, env: SecurityEnv): boolean {
  if (path !== API_PATH) return false;
  return hasApiKey(request, env);
}

export function isPanelApiCall(request: Request): boolean {
  return request.headers.get("X-Panel-Request") === "1";
}

export function securityError(
  message: string,
  status = 401,
  headers: Record<string, string> = {},
): Response {
  return Response.json(
    { error: message },
    { status, headers: { ...headers, "Cache-Control": "no-store" } },
  );
}

export const PANEL_LOGIN_HTML = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ورود به پنل</title>
<style>
body{font-family:Tahoma,Arial,sans-serif;background:#0f172a;color:#e2e8f0;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px;box-sizing:border-box}
main{width:min(420px,100%);background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px;box-sizing:border-box}
h1{font-size:22px;margin:0 0 8px} p{color:#94a3b8;line-height:1.8} input{width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:16px} button{width:100%;margin-top:12px;padding:12px;border:0;border-radius:9px;background:#f97316;color:white;font-size:16px;cursor:pointer} #error{color:#f87171;min-height:24px;margin-top:12px}
</style>
</head>
<body><main><h1>ورود به پنل</h1><p>برای ورود، رمز را وارد کنید. نام مدل نمایش داده نمی‌شود.</p><form id="login"><input id="password" type="password" autocomplete="current-password" required placeholder="رمز"><button type="submit">ورود</button></form><div id="error" role="alert"></div></main>
<script>
var form=document.getElementById('login');var error=document.getElementById('error');
form.addEventListener('submit',async function(event){event.preventDefault();error.textContent='';var button=form.querySelector('button');button.disabled=true;try{var response=await fetch('/panel/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:document.getElementById('password').value})});var data=await response.json();if(!response.ok)throw new Error(data.error||'ورود ناموفق بود');sessionStorage.setItem('aaicl_panel_session',data.session);location.href='/panel';}catch(e){error.textContent=e.message||'ورود ناموفق بود';}finally{button.disabled=false;}});
</script></body></html>`;

// The panel uses a session header, not the password, for subsequent requests.
// The signed session is accepted by the authenticated panel deployment.
export const PANEL_CLIENT_SCRIPT = `
(function () {
  var key = 'aaicl_panel_session';
  var session = window.__AAICL_PANEL_SESSION__ || sessionStorage.getItem(key) || '';
  if (session) sessionStorage.setItem(key, session);
  var originalFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    init = init || {};
    var headers = new Headers(init.headers || {});
    if (session && !headers.has('X-Panel-Session')) headers.set('X-Panel-Session', session);
    if (!headers.has('X-Panel-Request')) headers.set('X-Panel-Request', '1');
    return originalFetch(input, Object.assign({}, init, { headers: headers, credentials: 'include' }));
  };
  // Each panel stays on its own origin and uses its authenticated session.
})();
`;
