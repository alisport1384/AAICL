export const PUBLIC_NOTEBOOK_TTL_SECONDS = 24 * 60 * 60;
const MAX_NOTEBOOK_CELLS = 60;
const MAX_CELL_CHARS = 12_000;
const MAX_NOTEBOOK_CHARS = 60_000;

export type ColabStorageMode = "public" | "drive";

export interface ColabNotebookLink {
  title: string;
  storage: ColabStorageMode;
  openUrl: string;
  fileUrl?: string;
  expiresAt?: string;
}

export interface ColabEnv {
  COLAB_STORE?: KVNamespace;
  GOOGLE_OAUTH_CLIENT_ID?: string;
}

interface NotebookCellInput {
  cell_type: "markdown" | "code";
  source: string;
}

interface NotebookDocument {
  cells: Array<Record<string, unknown>>;
  metadata: Record<string, unknown>;
  nbformat: 4;
  nbformat_minor: 5;
}

function normalizeTitle(value: unknown): string {
  const title = String(value ?? "").replace(/[\r\n\u0000-\u001f]/g, " ").trim();
  return title.slice(0, 100) || "Colab notebook";
}

function notebookSourceLines(source: string): string[] {
  const lines = source.split("\n");
  return lines.map((line, index) => index < lines.length - 1 ? `${line}\n` : line);
}

function containsLikelySecret(source: string): boolean {
  const patterns = [
    /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/,
    /\bsk-[A-Za-z0-9_-]{24,}\b/,
    /\bhf_[A-Za-z0-9]{20,}\b/,
    /\bAIza[0-9A-Za-z_-]{30,}\b/,
    /\bya29\.[A-Za-z0-9._-]{24,}\b/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /-----BEGIN (?:RSA|EC|OPENSSH) PRIVATE KEY-----/,
  ];
  return patterns.some((pattern) => pattern.test(source));
}

export function buildNotebookDocument(input: unknown): {
  ok: true;
  title: string;
  document: NotebookDocument;
  json: string;
} | {
  ok: false;
  error: string;
} {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Notebook tool input must be an object." };
  }

  const raw = input as Record<string, unknown>;
  const title = normalizeTitle(raw.title);
  if (!Array.isArray(raw.cells) || raw.cells.length < 1 || raw.cells.length > MAX_NOTEBOOK_CELLS) {
    return { ok: false, error: `Notebook must contain 1 to ${MAX_NOTEBOOK_CELLS} cells.` };
  }

  let totalChars = 0;
  let hasCode = false;
  const cells: Array<Record<string, unknown>> = [];
  for (const [index, item] of raw.cells.entries()) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, error: `Notebook cell ${index + 1} is invalid.` };
    }
    const cell = item as Record<string, unknown>;
    if (cell.cell_type !== "markdown" && cell.cell_type !== "code") {
      return { ok: false, error: `Notebook cell ${index + 1} must be markdown or code.` };
    }
    if (typeof cell.source !== "string") {
      return { ok: false, error: `Notebook cell ${index + 1} has no text source.` };
    }
    const source = cell.source;
    if (source.length > MAX_CELL_CHARS) {
      return { ok: false, error: `Notebook cell ${index + 1} exceeds ${MAX_CELL_CHARS} characters.` };
    }
    if (containsLikelySecret(source)) {
      return { ok: false, error: "Notebook appears to contain a credential. Remove it and use Colab Secrets or getpass instead." };
    }
    totalChars += source.length;
    if (totalChars > MAX_NOTEBOOK_CHARS) {
      return { ok: false, error: `Notebook exceeds ${MAX_NOTEBOOK_CHARS} characters.` };
    }

    const cellId = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
    if (cell.cell_type === "code") {
      hasCode = true;
      cells.push({
        cell_type: "code",
        execution_count: null,
        id: cellId,
        metadata: {},
        outputs: [],
        source: notebookSourceLines(source),
      });
    } else {
      cells.push({
        cell_type: "markdown",
        id: cellId,
        metadata: {},
        source: notebookSourceLines(source),
      });
    }
  }

  if (!hasCode) {
    return { ok: false, error: "Notebook needs at least one code cell." };
  }

  const document: NotebookDocument = {
    cells,
    metadata: {
      colab: { name: `${title}.ipynb`, provenance: [] },
      kernelspec: { display_name: "Python 3", language: "python", name: "python3" },
      language_info: { name: "python" },
    },
    nbformat: 4,
    nbformat_minor: 5,
  };
  const json = JSON.stringify(document);
  if (json.length > MAX_NOTEBOOK_CHARS + 20_000) {
    return { ok: false, error: "Serialized notebook exceeds the safe size limit." };
  }
  return { ok: true, title, document, json };
}

function randomPublicId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function makeColabOpenUrl(fileUrl: string): string {
  const url = new URL("https://colab.research.google.com/");
  url.searchParams.set("url", fileUrl);
  return url.toString();
}

function safeDriveFilename(title: string): string {
  const safe = title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  return `${(safe || "Colab notebook").slice(0, 90)}.ipynb`;
}

async function uploadNotebookToDrive(
  title: string,
  notebookJson: string,
  accessToken: string
): Promise<{ ok: true; link: ColabNotebookLink } | { ok: false; error: string }> {
  const boundary = `aaicl_colab_${crypto.randomUUID().replace(/-/g, "")}`;
  const metadata = {
    name: safeDriveFilename(title),
    mimeType: "application/vnd.google.colaboratory",
  };
  const body = [
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}`,
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${notebookJson}`,
    `--${boundary}--`,
    "",
  ].join("\r\n");

  let response: Response;
  try {
    response = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": `multipart/related; boundary=${boundary}`,
        },
        body,
        signal: AbortSignal.timeout(20_000),
      }
    );
  } catch {
    return { ok: false, error: "Could not reach Google Drive. No notebook was uploaded." };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: response.status === 401 || response.status === 403
        ? "Google did not accept the Drive permission. Reconnect the Google account and grant access to files created by this app."
        : `Google Drive upload failed (HTTP ${response.status}). No link was created.`,
    };
  }

  const data = await response.json().catch(() => null) as { id?: unknown } | null;
  const fileId = typeof data?.id === "string" ? data.id : "";
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(fileId)) {
    return { ok: false, error: "Google Drive returned an invalid file ID." };
  }

  return {
    ok: true,
    link: {
      title,
      storage: "drive",
      openUrl: `https://colab.research.google.com/drive/${encodeURIComponent(fileId)}`,
    },
  };
}

export async function createColabNotebook(
  env: ColabEnv,
  input: unknown,
  storage: ColabStorageMode,
  origin: string,
  driveAccessToken?: string
): Promise<{ ok: true; notebook: ColabNotebookLink } | { ok: false; error: string }> {
  const built = buildNotebookDocument(input);
  if (!built.ok) return built;

  if (storage === "drive") {
    if (!env.GOOGLE_OAUTH_CLIENT_ID?.trim()) {
      return { ok: false, error: "Google OAuth is not configured for this panel yet." };
    }
    const token = String(driveAccessToken ?? "").trim();
    if (!/^[A-Za-z0-9._~+/=-]{20,10000}$/.test(token)) {
      return { ok: false, error: "Connect Google Drive in the panel before creating a private notebook." };
    }
    const uploaded = await uploadNotebookToDrive(built.title, built.json, token);
    if (!uploaded.ok) return uploaded;
    return { ok: true, notebook: uploaded.link };
  }

  if (!env.COLAB_STORE) {
    return { ok: false, error: "Temporary notebook storage is not configured (missing COLAB_STORE KV binding)." };
  }

  const id = randomPublicId();
  try {
    await env.COLAB_STORE.put(`public:${id}`, built.json, {
      expirationTtl: PUBLIC_NOTEBOOK_TTL_SECONDS,
      metadata: { title: built.title },
    });
  } catch {
    return { ok: false, error: "Temporary notebook storage failed. No public link was created." };
  }

  const fileUrl = `${origin.replace(/\/$/, "")}/colab-public/${id}.ipynb`;
  return {
    ok: true,
    notebook: {
      title: built.title,
      storage: "public",
      fileUrl,
      openUrl: makeColabOpenUrl(fileUrl),
      expiresAt: new Date(Date.now() + PUBLIC_NOTEBOOK_TTL_SECONDS * 1000).toISOString(),
    },
  };
}

export async function readPublicColabNotebook(env: ColabEnv, id: string): Promise<string | null> {
  if (!/^[a-f0-9]{48}$/.test(id) || !env.COLAB_STORE) return null;
  try {
    return await env.COLAB_STORE.get(`public:${id}`);
  } catch {
    return null;
  }
}

export function isPublicColabPath(pathname: string): { id: string } | null {
  const match = /^\/colab-public\/([a-f0-9]{48})\.ipynb$/.exec(pathname);
  return match ? { id: match[1] } : null;
}
