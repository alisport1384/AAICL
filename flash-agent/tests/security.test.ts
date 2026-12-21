import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PANEL_CLIENT_SCRIPT,
  PANEL_LOGIN_HTML,
  createPanelSession,
  hasApiKey,
  hasValidApiKey,
  panelSessionFromRequest,
  validPanelPassword,
} from "../src/security";
import { API_PATH } from "../src/config";
import { PANEL_HTML } from "../src/panel";

const env = {
  PANEL_PASSWORD: "test-panel-password",
  APP_API_KEY: "test-api-key",
};

test("the long API path requires its valid key", () => {
  const bearerRequest = new Request(`https://example.test${API_PATH}`, {
    method: "POST",
    headers: { Authorization: "Bearer test-api-key" },
  });
  const headerRequest = new Request(`https://example.test${API_PATH}`, {
    method: "POST",
    headers: { "X-API-Key": "test-api-key" },
  });
  assert.equal(hasValidApiKey(bearerRequest, API_PATH, env), true);
  assert.equal(hasValidApiKey(headerRequest, API_PATH, env), true);
  assert.equal(hasValidApiKey(new Request(`https://example.test${API_PATH}`), API_PATH, env), false);
  assert.equal(
    hasValidApiKey(
      new Request(`https://example.test${API_PATH}`, {
        headers: { Authorization: "Bearer wrong-key" },
      }),
      API_PATH,
      env,
    ),
    false,
  );
});

test("signed panel session works with header and cookie and rejects tampering", async () => {
  const token = await createPanelSession(env.PANEL_PASSWORD);
  const headerRequest = new Request("https://example.test/panel", {
    headers: { "X-Panel-Session": token },
  });
  assert.equal(await panelSessionFromRequest(headerRequest, env), token);
  const cookieRequest = new Request("https://example.test/panel", {
    headers: { Cookie: `aaicl_panel_session=${encodeURIComponent(token)}` },
  });
  assert.equal(await panelSessionFromRequest(cookieRequest, env), token);
  const tampered = new Request("https://example.test/panel", {
    headers: { "X-Panel-Session": `${token}x` },
  });
  assert.equal(await panelSessionFromRequest(tampered, env), null);
  assert.equal(validPanelPassword(env.PANEL_PASSWORD, env.PANEL_PASSWORD), true);
  assert.equal(validPanelPassword("wrong", env.PANEL_PASSWORD), false);
});

test("panel HTML contains no password or Cloudflare model identifier", () => {
  assert.equal(PANEL_LOGIN_HTML.includes(env.PANEL_PASSWORD), false);
  assert.equal(PANEL_CLIENT_SCRIPT.includes("@cf/"), false);
  assert.equal(PANEL_HTML.includes("@cf/"), false);
  assert.equal(PANEL_HTML.includes("__PANEL_SESSION_JSON__"), true);
  assert.equal(PANEL_HTML.includes("__API_INFO_JSON__"), true);
  assert.equal(PANEL_CLIENT_SCRIPT.includes("X-Panel-Session"), true);
});

test("every inline script embedded in PANEL_HTML parses", () => {
  const scripts = Array.from(PANEL_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g), (match) => match[1]);
  assert.ok(scripts.length >= 3, `expected at least 3 inline scripts, got ${scripts.length}`);
  for (const script of scripts) {
    new Function(script);
  }
});

test("API key authorizes every path while the long path stays key-only", () => {
  const keyRequest = new Request("https://example.test/translate", {
    method: "POST",
    headers: { "X-API-Key": "test-api-key" },
  });
  const bearerRequest = new Request("https://example.test/generate-image", {
    method: "POST",
    headers: { Authorization: "Bearer test-api-key" },
  });
  assert.equal(hasApiKey(keyRequest, env), true);
  assert.equal(hasApiKey(bearerRequest, env), true);
  assert.equal(hasApiKey(new Request("https://example.test/translate"), env), false);
  assert.equal(hasApiKey(keyRequest, { PANEL_PASSWORD: "x" }), false);
  assert.equal(hasValidApiKey(keyRequest, "/translate", env), false);
  assert.equal(hasValidApiKey(keyRequest, API_PATH, env), true);
  assert.equal(hasApiKey(keyRequest, { APP_API_KEY_PRIMARY: "test-api-key" }), true);
  assert.equal(hasApiKey(keyRequest, { FMODEL_API_KEY: "test-api-key" }), true);
  assert.equal(
    hasValidApiKey(keyRequest, API_PATH, { APP_API_KEY_SECONDARY: "test-api-key" }),
    true,
  );
  assert.equal(hasApiKey(keyRequest, {}), false);
});
