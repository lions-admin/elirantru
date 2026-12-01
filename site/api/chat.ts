/**
 * POST /api/chat — the site's AI contact channel (Vercel Function, Node runtime).
 *
 * Request:  { messages: [{ role: 'user' | 'assistant', content: string }...], submitted?: boolean }
 * Response: 200 application/x-ndjson, one JSON event per line:
 *             { t: 'text', d: string }          streamed assistant text
 *             { t: 'inquiry', ... }             the hand-over card (see _lib/inquiry.ts)
 *             { t: 'error', code: string }      the stream failed after it started
 *             { t: 'done' }                     end of the turn
 *           or a JSON error before streaming: { error: 'not_configured' | 'forbidden' | 'rate_limited' | ... }
 *
 * Secrets come only from the environment (see site/.env.example and api/README.md).
 */
import Anthropic from '@anthropic-ai/sdk';
import { LIMITS, clientIp, inquiryAllowed, originAllowed, parseChatRequest, rateLimit, recordInquiry } from './_lib/guard.js';
import { SUBMIT_INQUIRY_TOOL, handleInquiry, type MailEnv } from './_lib/inquiry.js';
import { buildSystemPrompt, dateBlock, todayInIsrael } from './_lib/prompt.js';

/** The model. Override with the CHAT_MODEL environment variable. */
export const DEFAULT_MODEL = 'claude-sonnet-5-5';

export interface Env extends MailEnv {
  ANTHROPIC_API_KEY?: string;
  CHAT_MODEL?: string;
  CHAT_ALLOWED_ORIGINS?: string;
}

type StreamParams = Anthropic.Beta.Messages.MessageCreateParamsNonStreaming;
/** The slice of the SDK this handler uses; tests inject a fake with the same shape. */
export interface StreamingClient {
  beta: {
    messages: {
      stream(
        params: StreamParams,
        options?: { signal?: AbortSignal },
      ): AsyncIterable<Anthropic.Beta.Messages.BetaRawMessageStreamEvent> & {
        finalMessage(): Promise<Anthropic.Beta.Messages.BetaMessage>;
      };
    };
  };
}

export interface Deps {
  env: Env;
  /** Defaults to the official SDK client built from env.ANTHROPIC_API_KEY. */
  client?: StreamingClient;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

const SYSTEM_PROMPT = buildSystemPrompt();

const json = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

const REFUSAL_TEXT = 'בזה אני לא יכול לעזור כאן. אם תרצו לתכנן ערב עם אלירן, אני כאן.';
const TRUNCATED_TEXT = 'נקטעתי באמצע. אפשר לכתוב שוב, או לפנות לאלירן ישירות בוואטסאפ.';

export function createHandler(deps: Deps) {
  const { env } = deps;
  let client = deps.client;

  return async function handle(req: Request): Promise<Response> {
    if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' }, { Allow: 'POST' });
    if (!originAllowed(req, env.CHAT_ALLOWED_ORIGINS)) return json(403, { error: 'forbidden' });
    if (!(req.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) {
      return json(415, { error: 'unsupported_media_type' });
    }
    if (!env.ANTHROPIC_API_KEY && !deps.client) return json(503, { error: 'not_configured' });

    const ip = clientIp(req);
    const rl = rateLimit(ip);
    if (!rl.ok) return json(429, { error: 'rate_limited', retryAfter: rl.retryAfter }, { 'Retry-After': String(rl.retryAfter) });

    const declared = Number(req.headers.get('content-length') || 0);
    if (declared > LIMITS.bodyBytes) return json(413, { error: 'too_large' });
    const raw = await req.text();
    const parsed = parseChatRequest(raw);
    if (!parsed.ok) return json(parsed.error === 'too_large' ? 413 : 400, { error: parsed.error });

    client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 });
    const api = client;
    const model = env.CHAT_MODEL || DEFAULT_MODEL;
    const today = todayInIsrael(deps.now?.() ?? new Date());
    const { messages: transcript, submitted } = parsed.value;

    const encoder = new TextEncoder();
    const abort = new AbortController();
    req.signal?.addEventListener('abort', () => abort.abort());

    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        let open = true;
        const send = (e: Record<string, unknown>) => {
          if (!open) return;
          try {
            controller.enqueue(encoder.encode(JSON.stringify(e) + '\n'));
          } catch {
            open = false;
          }
        };

        const messages: Anthropic.Beta.Messages.BetaMessageParam[] = transcript.map((m) => ({ role: m.role, content: m.content }));
        let handedOver = submitted;
        let jsonRetries = 0;

        try {
          for (let call = 0; call < LIMITS.modelCalls; call++) {
            const params: StreamParams = {
              model,
              max_tokens: LIMITS.maxTokens,
              thinking: { type: 'adaptive' },
              output_config: { effort: 'low' },
              // Breakpoint on the stable block caches tools + system prompt; the date block follows it.
              system: [
                { type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } },
                { type: 'text', text: dateBlock(today) },
              ],
              tools: [SUBMIT_INQUIRY_TOOL],
              tool_choice: { type: 'auto', disable_parallel_tool_use: true },
              messages,
              // Refusal fallback (server-side) for the default model only; other models may not accept "default".
              ...(model === DEFAULT_MODEL ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
            };

            let streamedText = false;
            let message: Anthropic.Beta.Messages.BetaMessage;
            try {
              const stream = api.beta.messages.stream(params, { signal: abort.signal });
              for await (const ev of stream) {
                if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta' && ev.delta.text) {
                  streamedText = true;
                  send({ t: 'text', d: ev.delta.text });
                }
              }
              message = await stream.finalMessage();
            } catch (err) {
              // Unparseable tool input (eager input streaming) or a dropped connection: re-issue once,
              // but only if nothing reached the visitor yet. API errors go to the outer handler.
              if (err instanceof Anthropic.APIError || abort.signal.aborted || streamedText || jsonRetries++ >= 1) throw err;
              call--;
              continue;
            }

            if (message.stop_reason === 'refusal') {
              send({ t: 'text', d: (streamedText ? '\n\n' : '') + REFUSAL_TEXT });
              break;
            }
            const toolUses = message.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === 'tool_use');
            if (message.stop_reason === 'max_tokens') {
              send({ t: 'text', d: (streamedText ? '\n\n' : '') + TRUNCATED_TEXT });
              break;
            }
            if (message.stop_reason !== 'tool_use' || toolUses.length === 0) break;

            // Append-only: the assistant turn goes back unchanged (thinking blocks included).
            messages.push({ role: 'assistant', content: message.content });
            const results: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = [];
            for (const tu of toolUses) {
              if (tu.name !== SUBMIT_INQUIRY_TOOL.name) {
                results.push({ type: 'tool_result', tool_use_id: tu.id, is_error: true, content: `Unknown tool. The only tool is ${SUBMIT_INQUIRY_TOOL.name}.` });
                continue;
              }
              const outcome = await handleInquiry(tu.input, {
                env,
                today,
                alreadySubmitted: handedOver || !inquiryAllowed(ip),
                fetchImpl: deps.fetchImpl,
              });
              if (outcome.event) {
                handedOver = true;
                recordInquiry(ip);
                send(outcome.event as unknown as Record<string, unknown>);
              }
              results.push({ type: 'tool_result', tool_use_id: tu.id, is_error: outcome.isError, content: outcome.toolResult });
            }
            messages.push({ role: 'user', content: results });
          }
          send({ t: 'done' });
        } catch (err) {
          if (!abort.signal.aborted) {
            const status = err instanceof Anthropic.APIError ? err.status : undefined;
            console.error('[chat] model call failed', status ?? (err instanceof Error ? err.name : 'unknown'));
            send({ t: 'error', code: status === 429 || status === 529 ? 'busy' : 'upstream' });
          }
        } finally {
          open = false;
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }
      },
      cancel() {
        abort.abort();
      },
    });

    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no',
      },
    });
  };
}

let handler: ((req: Request) => Promise<Response>) | null = null;
const getHandler = () => (handler ??= createHandler({ env: process.env as Env }));

export function POST(req: Request) {
  return getHandler()(req);
}

export function GET(req: Request) {
  return getHandler()(req);
}
