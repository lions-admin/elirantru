# /api/chat — configuration

`api/chat.ts` is a Vercel Function (Node runtime, streaming) behind the site's chat window.
The Vercel project root is `site/`; Vercel picks up `api/` next to the Vite build on its own
(`vercel.json` only adds `maxDuration` and `no-store` headers). Files under `api/_lib/` are
helpers, not routes.

## Environment variables

Set in Vercel → Project → Settings → Environment Variables, for Production (and Preview if
previews should talk to the model). Redeploy after changing them. Never put them in code.

| Variable | Required | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes, for the AI | Claude API key. Without it the endpoint answers `503 {"error":"not_configured"}` and the window runs a short scripted demo that ends in a WhatsApp link. |
| `RESEND_API_KEY` | for email | Resend API key with sending access. |
| `LEADS_EMAIL_FROM` | for email | Sender on a domain verified in Resend, e.g. `אתר אלירן <chat@your-domain>`. Without this or the key, email is skipped and the visitor is told to send the summary by WhatsApp. |
| `LEADS_EMAIL_TO` | no | Recipient override. Default: `CONFIG.contact.email` in `src/data/config.ts`. |
| `CHAT_MODEL` | no | Model id. Default `claude-sonnet-5-5` (`DEFAULT_MODEL` in `chat.ts`). The server-side refusal fallback is only sent for the default model. |
| `CHAT_ALLOWED_ORIGINS` | no | Extra origins allowed to call the endpoint, comma-separated (`https://a.example,https://b.example`). Requests from the host that serves the function are always allowed; everything else, including requests with no `Origin`, gets 403. |

See `../.env.example`.

## Costs and limits

Every message costs money, so the endpoint caps it (constants in `_lib/guard.ts`):
1,000 characters per visitor message, 40 messages and 24,000 characters per conversation,
1,500 output tokens per model call, at most 3 model calls per request, 8 requests per
minute and 60 per hour per IP, 3 hand-overs per hour per IP, one hand-over per conversation.
The system prompt and tool are prompt-cached.

The per-IP limiter is **in memory, per function instance**: best effort. Vercel runs and
recycles several instances, so it does not stop a determined caller. For real protection add:
1. a Vercel Firewall rate-limit rule on `/api/chat` (dashboard, no code);
2. a shared counter (Upstash Redis from the Vercel Marketplace) in `rateLimit()`;
3. Vercel BotID on the endpoint;
4. a monthly spend limit on the Anthropic workspace that owns the key (do this first).

## The fact sheet

The system prompt is built from `src/data/facts.ts` (`_lib/prompt.ts`), rendering every key
except `approved`. Replacing that file with the client-approved sheet is all that is needed;
the assistant states nothing that is not in it.

## Local check without a key

`npm run build` type-checks the function (`tsc -p api/tsconfig.json`). `vercel dev` from
`site/` runs it locally; without `ANTHROPIC_API_KEY` the window falls back to demo mode.
