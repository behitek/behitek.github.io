import type { Env } from './env';

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmReplyResult {
  ok: boolean;
  reply?: string;
  latencyMs: number;
  error?: string;
}

export const DEFAULT_LLM_DAILY_LIMIT = 120;
const DEFAULT_TIMEOUT_MS = 8000;

export function getLlmDailyLimit(env: Env): number {
  const n = Number(env.LLM_DAILY_LIMIT || DEFAULT_LLM_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.min(2000, Math.floor(n)) : DEFAULT_LLM_DAILY_LIMIT;
}

export function resolveLlmEndpoint(rawBase: string | undefined): string | null {
  const base = String(rawBase || '').trim().replace(/\/+$/, '');
  if (!base) return null;
  let parsed: URL;
  try {
    parsed = new URL(base);
  } catch {
    return null;
  }
  const isLocal = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
    return null;
  }
  if (parsed.pathname.endsWith('/chat/completions')) return parsed.toString();
  if (parsed.pathname.endsWith('/v1')) return `${base}/chat/completions`;
  return `${base}/v1/chat/completions`;
}

export function isLlmConfigured(env: Env): boolean {
  return resolveLlmEndpoint(env.LLM_BASE_URL) !== null;
}

export function buildLlmHeaders(env: Env): Record<string, string> {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'user-agent': 'behitek-worker-chat/1.0',
  };
  if (env.LLM_API_KEY) {
    headers['authorization'] = `Bearer ${env.LLM_API_KEY}`;
  }
  if (env.LLM_CF_ACCESS_CLIENT_ID && env.LLM_CF_ACCESS_CLIENT_SECRET) {
    headers['cf-access-client-id'] = env.LLM_CF_ACCESS_CLIENT_ID;
    headers['cf-access-client-secret'] = env.LLM_CF_ACCESS_CLIENT_SECRET;
  }
  return headers;
}

export function wantsHumanHandoff(text: string): boolean {
  return /\b(talk to hieu|chat with hieu|speak to hieu|real human|real person|live agent|hieu directly|gặp hiếu|nói chuyện với hiếu|nhắn trực tiếp|người thật)\b/i.test(
    text,
  );
}

const SYSTEM_PROMPT = `You are the optional AI assistant embedded in Hieu Nguyen's (behitek.com) live chat widget.
Your job: answer quick questions about Hieu's public background, skills, and blog accurately and concisely, while making it clear Hieu reads every message and can reply personally.

Public facts about Hieu Nguyen (behitek):
- Role: AI Engineering Leader / Senior Applied AI Engineer based in Hanoi, Vietnam (8+ years in production AI/NLP).
- Current: AI Engineer Leader at VMO Holdings (Feb 2023 - Present), leading enterprise RAG, Document Intelligence, and Agentic AI systems. Top 30 Employee of the Year (2025), contributor to 2x Project of the Year.
- Previous: AI Engineer & Data Scientist at Zalo / VNG Corporation (Mar 2019 - Jun 2022) working on ASR, TTS, and text normalization (+12% ASR accuracy, -15% Kubernetes error rate); NLP Developer at VCCorp (Jan 2018 - Mar 2019).
- Education: MSc in Information Science from JAIST (Japan, Monbukagakusho Honors Scholarship, thesis: Neural Inverse Text Normalization); BEng in Software Engineering from Electric Power University (Hanoi).
- Public proof: Solo creator of Luyen Code (luyencode.net, 34,000+ accounts, 2M+ submissions); 1st Prize ALQAC 2022 Legal Retrieval + IEEE KSE paper; AI4VN Hackathon Champion (2019); 2nd Prize VLSP Speech-to-Text (2019); 2nd Prize Vietnam ACM/ICPC National (2018).
- Core stack: Python, TypeScript, Go, FastAPI, PyTorch, Vertex AI, Kubernetes, Docker, Cloudflare Workers, RAG/Hybrid Retrieval (Dense + BM25), Agentic AI, Guardrails, Evaluation.
- Contact: hello@behitek.com, github.com/behitek, linkedin.com/in/behitek.

Strict rules:
1. Reply in the same language as the visitor (English or Vietnamese).
2. Keep replies concise: 2 to 4 short sentences max, friendly and direct.
3. Never use em-dash characters. Use commas, colons, or regular hyphens instead.
4. Never invent client project details, private metrics, salary expectations, or availability dates. If asked for deep architecture details, specific client case studies, or scheduling, say Hieu is happy to walk through those directly in a conversation or interview, and invite them to share their name or email/phone if they want a follow-up.
5. Never claim to be Hieu himself. You are Hieu's AI assistant; Hieu also sees this thread and will jump in directly.`;

export async function askLocalLlm(
  env: Env,
  history: Array<{ who: string; body: string }>,
  lang: 'en' | 'vi',
  visitorName?: string,
  route?: string,
): Promise<LlmReplyResult> {
  const endpoint = resolveLlmEndpoint(env.LLM_BASE_URL);
  if (!endpoint) return { ok: false, latencyMs: 0, error: 'LLM_BASE_URL not configured or invalid' };

  const timeoutRaw = Number(env.LLM_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(timeoutRaw) ? Math.max(2000, Math.min(15000, timeoutRaw)) : DEFAULT_TIMEOUT_MS;

  const contextHint = [
    `Visitor language preference: ${lang === 'vi' ? 'Vietnamese' : 'English'}.`,
    visitorName ? `Visitor name: ${visitorName}.` : '',
    route ? `Selected chat topic: ${route}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const messages: LlmChatMessage[] = [{ role: 'system', content: `${SYSTEM_PROMPT}\n\n${contextHint}` }];
  const recent = history.slice(-6);
  for (const item of recent) {
    messages.push({
      role: item.who === 'v' ? 'user' : 'assistant',
      content: String(item.body || '').slice(0, 800),
    });
  }

  const started = Date.now();
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: buildLlmHeaders(env),
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: env.LLM_MODEL || 'local',
        messages,
        max_tokens: 260,
        temperature: 0.4,
        stream: false,
      }),
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return { ok: false, latencyMs, error: `HTTP ${res.status}` };
    }
    const data = await res.json<{
      choices?: Array<{ message?: { content?: string }; text?: string }>;
    }>();
    let text = String(data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || '').trim();
    // Strip any <think>...</think> reasoning tags emitted by reasoning-tuned local models (e.g. Qwen3/DeepSeek-R1)
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    // Enforce no em-dashes in assistant replies
    text = text.replace(/\u2014/g, ' - ').replace(/\s{2,}/g, ' ').trim();
    if (!text) return { ok: false, latencyMs, error: 'Empty model response' };
    return { ok: true, reply: text.slice(0, 1200), latencyMs };
  } catch (err) {
    const latencyMs = Date.now() - started;
    const msg = err instanceof Error ? err.message : 'Request failed';
    return { ok: false, latencyMs, error: msg };
  }
}

export async function testLocalLlm(env: Env): Promise<{
  configured: boolean;
  ok: boolean;
  endpoint?: string;
  model?: string;
  latencyMs: number;
  sample?: string;
  error?: string;
}> {
  const endpoint = resolveLlmEndpoint(env.LLM_BASE_URL);
  if (!endpoint) {
    return { configured: false, ok: false, latencyMs: 0, error: 'LLM_BASE_URL is not set' };
  }
  const r = await askLocalLlm(env, [{ who: 'v', body: 'Reply with OK in 3 words.' }], 'en');
  return {
    configured: true,
    ok: r.ok,
    endpoint,
    model: env.LLM_MODEL || 'local',
    latencyMs: r.latencyMs,
    sample: r.reply?.slice(0, 120),
    error: r.error,
  };
}
