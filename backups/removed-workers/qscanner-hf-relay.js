// qscanner-hf-relay (service-worker format)
// Keeps the HF upload fully autonomous by driving it from Cloudflare's reliable
// cron (the GitHub *scheduled* trigger is currently inert and can only be
// re-enabled from the GitHub UI). This worker checks the main Worker's `due`
// status and dispatches the (already-working) GitHub Actions hf-upload workflow.
// Data still lands on Hugging Face — no manual step required.
// MY_GH_PAT is provided as a Worker var (global).

addEventListener('scheduled', (event) => {
  event.waitUntil(relay());
});

addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.pathname === '/run') {
    event.respondWith(handleRun());
  } else {
    event.respondWith(new Response('qscanner-hf-relay alive', { status: 200 }));
  }
});

async function handleRun() {
  const r = await relay();
  return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
}

async function relay() {
  try {
    const st = await fetch('https://qscanner-rag.alisport1384.workers.dev/api/export/status', { cf: { cacheTtl: 0 } }).then((r) => r.json());
    const due = !!(st && st.due && st.due.due);
    if (!due) return { ok: true, dispatched: false, due: st && st.due };
    const res = await fetch('https://api.github.com/repos/alisport1384/qscanner-rag/actions/workflows/hf-upload.yml/dispatches', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + MY_GH_PAT,
        'Content-Type': 'application/json',
        Accept: 'application/vnd.github+json',
      },
      body: JSON.stringify({ ref: 'main', inputs: { mode: 'auto' } }),
    });
    return { ok: true, dispatched: true, status: res.status };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
