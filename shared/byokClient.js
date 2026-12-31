/**
 * Optional tab-scoped OpenAI-compatible BYOK client (Mozilla Otari / OpenRouter / Gemini).
 * API keys live strictly in browser memory / sessionStorage and never reach peer origins.
 */

export const BYOK_PROVIDERS = Object.freeze({
  otari: Object.freeze({ label: "Mozilla Otari", baseUrl: "https://api.otari.ai/api/v1", defaultModel: "alibaba/qwen3.8-flash" }),
  openrouter: Object.freeze({ label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", defaultModel: "google/gemma-3-27b-it:free" }),
  gemini: Object.freeze({ label: "Gemini (OpenAI-compat)", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", defaultModel: "gemini-2.5-flash-lite" }),
});

const STORAGE_KEY = "threadmesh_byok_session_v1";
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const DEFAULT_TIMEOUT_MS = 15000;

function assertSafeEndpoint(rawUrl) {
  const parsed = new URL(rawUrl);
  const isLoopback = parsed.protocol === "http:" && LOOPBACK_HOSTS.has(parsed.hostname);
  if (parsed.protocol !== "https:" && !isLoopback) {
    throw new TypeError("BYOK base URL must use HTTPS (or localhost loopback).");
  }
  if (parsed.username || parsed.password) {
    throw new TypeError("BYOK base URL must not contain embedded credentials.");
  }
  return parsed.href.replace(/\/+$/, "");
}

function normalizeConfig(raw) {
  const provider = raw && Object.hasOwn(BYOK_PROVIDERS, raw.provider) ? raw.provider : "otari";
  const preset = BYOK_PROVIDERS[provider];
  return {
    provider,
    baseUrl: assertSafeEndpoint(raw?.baseUrl || preset.baseUrl),
    model: String(raw?.model || preset.defaultModel).trim(),
    apiKey: String(raw?.apiKey || "").trim(),
  };
}

export function loadSessionByok() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.apiKey !== "string" || !parsed.apiKey.trim()) return null;
    return normalizeConfig(parsed);
  } catch {
    return null;
  }
}

export function saveSessionByok(cfg) {
  if (!cfg || typeof cfg.apiKey !== "string" || !cfg.apiKey.trim()) {
    clearSessionByok();
    return null;
  }
  const clean = normalizeConfig(cfg);
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Keep active key in-memory if sessionStorage quota/policy blocks persistence.
  }
  return clean;
}

export function clearSessionByok() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage unavailability in restricted contexts.
  }
}

/** Send a concise chat-completion request with redirect blocking and timeout guard. */
export async function callByokCompletion({ config, systemPrompt, userPrompt, signal }) {
  if (!config || typeof config.apiKey !== "string" || !config.apiKey.trim()) {
    throw new TypeError("BYOK config with non-empty apiKey is required.");
  }
  const endpoint = `${assertSafeEndpoint(config.baseUrl)}/chat/completions`;
  const resp = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    signal: signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      max_tokens: 320,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!resp.ok) throw new Error(`BYOK provider returned HTTP ${resp.status}.`);
  const data = await resp.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("BYOK provider returned an empty completion.");
  }
  return content.trim();
}
