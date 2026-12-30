# Architecture

This document describes how the portfolio is put together: rendering, the
content pipeline, the design system, the two interactive API surfaces, and the
testing strategy. For setup and deployment see the [README](../README.md) and
[DEPLOYMENT.md](DEPLOYMENT.md).

## 1. Rendering model

The site uses the Next.js App Router with React Server Components by default.
Client Components are limited to the pieces that need browser state: the header
(scroll-spy, mobile menu), theme controls, the workflow visual, the contact
form, and the assistant.

| Route | Module | Mode |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | ISR, `revalidate = 21600` (6 h). Reads GitHub data on the server and passes it to the GitHub section. |
| `/projects` | `src/app/projects/page.tsx` | Static. |
| `/projects/[slug]` | `src/app/projects/[slug]/page.tsx` | SSG via `generateStaticParams`; `dynamicParams = false` so unknown slugs (including excluded projects) return 404. |
| `/resume` | `src/app/resume/page.tsx` | Static printable resume. |
| `/privacy` | `src/app/privacy/page.tsx` | Static. |
| `not-found` | `src/app/not-found.tsx` | Branded 404. |
| `/api/chat` | `src/app/api/chat/route.ts` | Dynamic, Node runtime, `maxDuration = 60`. |
| `/api/contact` | `src/app/api/contact/route.ts` | Dynamic, Node runtime. |
| `/api/contact/token` | `src/app/api/contact/token/route.ts` | Dynamic, Node runtime. |
| `/robots.txt`, `/sitemap.xml` | `src/app/robots.ts`, `sitemap.ts` | Generated from `getSiteUrl()` and the project list. |
| `/opengraph-image`, `/twitter-image` | `src/app/opengraph-image.tsx`, `twitter-image.tsx` | Generated with `next/og`. |
| `/icon.svg` | `src/app/icon.svg` | Favicon. |

`RootLayout` (`src/app/layout.tsx`) loads three fonts through `next/font/google`
(Space Grotesk, Manrope, JetBrains Mono) as CSS variables, sets site-wide
metadata, renders a skip link, and wraps pages in `ThemeProvider` and
`AssistantProvider` around the header, `<main id="main-content">`, and footer.

## 2. Content pipeline

`src/content/` is the only place public claims are written:

| File | Exports |
| --- | --- |
| `site.ts` | `siteConfig` (title, description, keywords, GitHub username, target repo), `navItems`, `assistantConfig` (name, intro, suggestions, categorized follow-ups). |
| `profile.ts` | Identity, target roles, availability, location, central contact links (`githubUrl`, `linkedinUrl`, `publicEmail`), `linkedinDisplay`, `phone: null`, summary, about paragraphs, focus areas, principles, education. |
| `projects.ts` | Four `Project` records: status, summary, architecture, features, technologies, decisions, testing evidence recorded in the source repository, limitations, keywords, repository URL, reviewed commit, review dates. Helpers `getProjectBySlug`, `getNextProject`. |
| `skills.ts` | Four `SkillGroup` records whose skills each carry an evidence pointer. No numeric proficiency. |
| `github-fallback.ts` | Dated snapshot (captured `2026-12-29`) of the GitHub profile and public repositories, used only when the GitHub API is unavailable. |
| `types.ts` | Shared TypeScript types. |
| `index.ts` | Barrel re-exports. |

Read once, used everywhere:

- **Pages and sections** render these records directly.
- **Assistant instructions** (`src/lib/assistant/prompt.ts`) are generated from
  `profile`, `projects`, `skillGroups`, `education`, and `siteConfig`. The
  prompt includes the status of every project, recorded tests, limitations, and
  contact policy, so answers stay aligned with what a visitor can read.
- **Resume** (`src/app/resume/page.tsx`) renders from the same modules.
- **Sitemap, JSON-LD, metadata, and follow-up suggestions** read the same data.

`src/tests/content.test.ts` guards editorial invariants: public contact links
come from the central config, no phone number or CGPA is present, ProofChain is
framed as a controlled local pilot, and skills have no percentage scores.

## 3. Design system — "Calibrated Signal"

- **Tokens** live in `src/app/globals.css` (`:root` for dark, `[data-theme="light"]`
  for light). Dark is the default: graphite background `#090b0d`, warm ink
  `#f3eee4`, amber signal `#f5b45c`, mint for verified/evidence states
  `#7ce2c2`. The light palette uses a warm off-white background and dark amber
  and mint tones adjusted for AA contrast on tinted surfaces.
- **Typography:** Space Grotesk (display), Manrope (body), JetBrains Mono
  (labels, indices, technical metadata).
- **Visual language:** subtle grid backgrounds, numbered section eyebrows,
  monospace metadata lines, hairline borders, a waveform brand mark, and an
  architecture blueprint style for project diagrams.
- **Theme persistence:** an inline script in `RootLayout` reads
  `localStorage["mn-theme"]` before paint and sets `data-theme` and
  `color-scheme`, preventing a flash. `ThemeProvider`
  (`src/components/theme/theme-provider.tsx`) exposes `theme`, `setTheme`, and
  `toggleTheme` via `useSyncExternalStore`, mirrors changes across tabs, and
  syncs `dataset.theme` on the document element.
- **Reduced motion:** CSS `@media (prefers-reduced-motion: reduce)` disables
  animations and transitions, and `usePrefersReducedMotion`
  (`src/hooks/use-prefers-reduced-motion.ts`) exposes the preference to React.
  It deliberately starts as `false` and reads `matchMedia` after mount. Motion's
  own `useReducedMotion` reads the media query during the first client render;
  for a visitor with reduced motion enabled that produced a hydration mismatch
  and re-rendered the tree, resetting the stored light theme. The custom hook
  keeps hydration stable while still switching the workflow visual, header
  motion, and assistant panel to their reduced-motion variants after mount.
- **Workflow visual:** `src/components/sections/workflow-visual.tsx` steps
  through `Question → Retrieval → Evidence → Reasoning → Verified answer`
  (five labelled steps, `aria-current="step"` on the active one). With reduced
  motion it renders the final completed state without cycling.

## 4. AI portfolio assistant

### Client

- `AssistantProvider` (`src/components/assistant/assistant-provider.tsx`) owns
  the open state. `openAssistant` records the element that had focus in a
  `triggerRef` at click time, because the floating launcher hides itself while
  the panel is open. On close, the panel restores focus to that element or, if
  it is gone, to the launcher.
- `AssistantPanel` is loaded with `React.lazy` + `Suspense` the first time a
  visitor opens the assistant, then kept mounted so closing preserves the
  conversation. This keeps the AI SDK, Markdown renderer, Zod, and panel code
  out of the initial page bundle. It uses `useChat` from
  `@ai-sdk/react` with a `DefaultChatTransport` whose
  `prepareSendMessagesRequest` passes messages through
  `toChatRequestMessages` (`src/lib/assistant/transport.ts`). That helper strips
  non-text protocol parts such as `step-start` before posting only
  `{ messages }` to `/api/chat`, so follow-up turns satisfy the server's strict
  schema. The panel:
  - renders a modal dialog (`role="dialog"`, `aria-modal`, labelled by its
    title), traps Tab focus, closes on Escape, the header button, or the
    backdrop, locks body scroll, and moves focus to the composer on open;
  - shows the intro and suggested questions when empty, streamed Markdown
    answers (via `AssistantMarkdown`) while chatting, a stop button while
    streaming, a retry button after an error, per-message copy, a clear
    conversation button, and follow-up suggestions chosen from the last answer;
  - maps error codes to honest messages (`src/lib/assistant/client-errors.ts`):
    `chat_not_configured` explains that the server has no `OPENAI_API_KEY`
    (which holds the Groq API key), rate limits explain when to retry, and
    other failures offer Retry;
  - becomes a full-screen panel at `max-width: 640px`.
- `AssistantMarkdown` renders with `react-markdown` + `remark-gfm` and custom
  element renderers. Raw HTML is not rendered (react-markdown escapes it), and
  links open safely in a new tab.

### Server — `POST /api/chat`

`src/app/api/chat/route.ts`, in order:

1. **Origin check** (`isAllowedOrigin`). Foreign origins are rejected with `403
   origin_not_allowed`. In production a missing `Origin` header is also rejected;
   outside production a missing origin is tolerated for curl and tests.
2. **Rate limit** — bucket `chat`: 20 requests per 10 minutes keyed by a SHA-256
   hash of the client IP. Over limit → `429 rate_limited`; Upstash configured but
   unreachable → `503 rate_limit_unavailable` (fail closed). `X-RateLimit-*` and
   `Retry-After` headers are attached.
3. **Body read** — requires `application/json`, enforces a 32 KB hard limit
   (`413 payload_too_large`), and requires valid JSON (`400 invalid_json`).
4. **Strict schema** (`chatRequestSchema`, `src/lib/validation/chat.ts`):
   - `messages` is a non-empty array of at most 24 items; `.strict()` rejects
     unknown top-level keys.
   - Each message has an `id` (1–80 chars), a `role` of only `"user"` or
     `"assistant"`, and 1–6 text parts (`type: "text"`, optional `state`).
     Visitor text is capped at 1500 characters per part; assistant history is
     capped separately at 6000 characters because a streamed answer can exceed
     the visitor limit before the 9000-character context window trims it.
     System messages, tool calls, files, and other roles cannot pass the
     schema, so clients cannot inject server instructions.
   - The latest message must be from the user (`400 invalid_request`).
5. **Injection screen** (`screenPromptInjection`) runs over **every**
   user-authored turn joined together, so an injection cannot be hidden in
   earlier history. Rules cover instruction overrides, prompt extraction,
   jailbreak modes, role overrides, secret/environment exfiltration, delimiter
   spoofing, and encoded-instruction requests. A match returns a canned refusal
   streamed in the UI-message protocol (`start`, `text-start`, `text-delta`,
   `text-end`, `finish`) **without calling the model provider**. The screen is
   a high-confidence pre-filter, not a complete boundary; the server-owned
   instructions are the primary control.
6. **Context window** — `selectRecentMessages` keeps at most 12 recent messages
   and 9,000 characters, starting on a user turn and always keeping the latest
   user message.
7. **Provider configuration** — `getOpenAISettings()` (`src/lib/env.ts`) needs
   `OPENAI_API_KEY`, which holds a Groq API key; otherwise `503
   chat_not_configured`. `OPENAI_BASE_URL` defaults to Groq's
   OpenAI-compatible endpoint `https://api.groq.com/openai/v1`, and
   `OPENAI_MODEL` defaults to `openai/gpt-oss-120b`, a Groq production model
   verified against Groq's documentation on 30 Dec 2026 (`openai/gpt-oss-20b`
   is the lower-cost alternative).
8. **Streaming** — `createOpenAI({ apiKey, baseURL })` is built per request and
   `streamText` calls `openai.chat(model)` through Groq's OpenAI-compatible
   Chat Completions API with the server-built instructions, converted
   messages, `temperature: 0.2`, and the request abort signal.
   `providerOptions.openai.maxCompletionTokens: 700` sends Groq's recommended
   `max_completion_tokens` parameter (not the deprecated `max_tokens`). For the
   GPT-OSS model family, `providerOptions.openai.reasoningEffort` is set to
   `"low"` so reasoning tokens and latency stay small for short portfolio
   answers; other model IDs are sent without that option because Groq rejects
   unsupported reasoning efforts. `toUIMessageStream` maps
   provider errors to a friendly message and `createUIMessageStreamResponse`
   returns `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
   The route exports `maxDuration = 60` so long comparison answers have room to
   finish instead of being cut off under serverless limits.

`GET /api/chat` returns `405` with `Allow: POST`.

### Startup normalization — `src/instrumentation.ts`

`@ai-sdk/openai` evaluates its default `createOpenAI()` at module scope and
throws `AI_InvalidArgumentError` when `OPENAI_BASE_URL` exists but is an empty
string — a common state when a placeholder `.env` file leaves optional keys
blank. That would turn every `/api/chat` request (even the `405` for `GET`)
into a 500. `register()` runs once on server start (Node.js runtime only) and
deletes `OPENAI_BASE_URL` when it is blank, so blank behaves like unset and
`getOpenAISettings()` falls back to Groq's OpenAI-compatible endpoint.
Non-empty values are left alone so a malformed URL fails visibly instead of
silently falling back to the default endpoint. The Playwright config keeps
`OPENAI_BASE_URL: ""` to cover this, and `src/tests/env.test.ts` unit-tests the
normalization directly.

## 5. Contact form

### Client

`src/components/sections/contact-form.tsx`:

- Fields: name, email, optional company/role, message, plus a visually
  off-screen honeypot field (`#contact-website`, `tabIndex={-1}`,
  `aria-hidden="true"`). The honeypot wrapper is positioned off-canvas rather
  than `display: none` so bots still see it while it stays out of the tab order
  and the accessibility tree.
- Validates with the shared Zod schema before any network request, shows
  per-field messages wired with `aria-invalid` and `aria-describedby`, and
  keeps errors cleared as the visitor edits the relevant field.
- Fetches `/api/contact/token` when the form mounts, and again after a
  completed submission or when the server rejects the token as expired or
  invalid. If no token could be obtained (for example the endpoint returned
  `503 contact_not_configured`), submitting shows an honest "form session
  couldn't be prepared" error instead of sending a request doomed to fail.
- Submits JSON to `/api/contact`, disables the button while sending, shows
  success and failure messages in a live region, and on success swaps in a
  confirmation panel with focus moved to it. "Send another" resets the form and
  requests a fresh token.

### Server — token endpoint and `POST /api/contact`

- `GET /api/contact/token` returns `{ ok, token, maxAgeMs }` where the token is
  `base64url(JSON.stringify({ t, n })).HMAC-SHA256(payload, CONTACT_FORM_SECRET)`
  (`src/lib/security/form-token.ts`). `t` is the issue time, `n` a random UUID.
  If no usable secret exists (production without a ≥ 16-character
  `CONTACT_FORM_SECRET`), it returns `503 contact_not_configured`.
- `POST /api/contact` runs, in order:
  1. **Origin check** → `403 origin_not_allowed`.
  2. **Rate limit** — bucket `contact`: 3 requests per 10 minutes → `429
     rate_limited`, or `503 rate_limit_unavailable` on Upstash failure.
  3. **Body read** — JSON only, 12 KB hard limit → `413`, malformed → `400`.
  4. **Strict schema** (`contactRequestSchema`): name 2–80, email valid and
     ≤ 254 (lowercased), company ≤ 100 (optional), message 20–3000, honeypot
     `website` ≤ 200 (default `""`), `formToken` 10–2000. Unknown keys are
     rejected. Failure → `422 validation_error` with per-field messages.
  5. **Honeypot** — if `website` is non-empty, return `200 { ok: true }`
     without sending email, so bots cannot tell they were filtered.
  6. **Timing token** — signature checked with a constant-time comparison;
     age must be between **2.5 seconds and 2 hours**. Too fast → `400
     form_too_fast`; expired → `400 form_expired`; bad signature/shape → `400
     invalid_form_token`.
  7. **Email configuration** — `getResendSettings()` requires
     `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, and `CONTACT_TO_EMAIL`; otherwise
     `503 email_not_configured`.
  8. **Delivery** — `sendContactEmail` (`src/lib/contact.ts`) builds a plain-text
     and an HTML email (all dynamic values HTML-escaped, subject stripped to one
     line) with `replyTo` set to the visitor's email, and sends via Resend.
     Provider failures return `502 email_send_failed` without leaking details.

`GET /api/contact` returns `405` with `Allow: POST`.

## 6. Shared request guards

`src/lib/api/http.ts`

- `isAllowedOrigin(request)` compares the `Origin` header with the request's own
  origin, the configured `NEXT_PUBLIC_SITE_URL`, and `x-forwarded-proto` +
  `x-forwarded-host`/`host`. In production a request with no `Origin` is
  rejected.
- `readJsonBody(request, maxBytes)` enforces content type, declared length, and
  the actual UTF-8 byte length before `JSON.parse`.
- `jsonResponse` / `jsonError` produce a uniform `{ ok, error, code, fields? }`
  shape with `Cache-Control: no-store`.

`src/lib/api/rate-limit.ts`

- Sliding-window buckets: `chat` 20 / 10 min, `contact` 3 / 10 min.
- Identifiers are client IPs (first `x-forwarded-for` entry, else `x-real-ip`,
  validated, else `"unknown"`) hashed with SHA-256 before use, so raw IPs are
  not stored in Redis keys.
- Upstash Redis is used whenever both REST values are configured; otherwise a
  process-local map of timestamps handles the limits (fine for local work and a
  single long-lived process, not shared across serverless instances).
- Upstash errors **fail closed**: the request receives `503
  rate_limit_unavailable` rather than bypassing the limiter.
- State is stored on `globalThis` so hot reloads and route bundles share it.

## 7. GitHub integration

`src/lib/github.ts` fetches `/users/:username`, `/users/:username/repos`, and
`/users/:username/events/public` in parallel with `next: { revalidate: 21600 }`
and a 6-second timeout each. Optional `GITHUB_TOKEN` adds a bearer token.

- If repositories load, the section shows live data (profile and events may
  degrade individually). Forks are excluded; up to 30 repositories sorted by
  last push; up to 4 public events are summarized.
- If the repositories call fails, returns nothing, or times out, the section
  falls back to the dated snapshot from `src/content/github-fallback.ts` and
  labels it as a snapshot captured on that date.
- The homepage's `revalidate = 21600` matches the fetch cache window.

## 8. SEO, metadata, and structured data

- `getSiteUrl()` (`src/lib/site-url.ts`) resolves `NEXT_PUBLIC_SITE_URL` →
  `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL` → `http://localhost:3000`.
- Metadata is defined in `src/app/layout.tsx` (title template, canonical,
  Open Graph, Twitter card, robots, keywords). Subpages build their metadata
  with `pageMetadata()` (`src/lib/metadata.ts`), which sets the canonical URL
  plus matching Open Graph/Twitter title, description, URL, and the shared
  generated images. Next.js replaces nested metadata objects instead of
  deep-merging them, so without this helper subpages would inherit the home
  title, description, and URL.
- The home page emits JSON-LD for `Person` and `WebSite`; each project page
  emits `SoftwareSourceCode` and `BreadcrumbList`.
- `sitemap.ts` lists the home page, project library, four case studies, resume,
  and privacy policy. `robots.ts` allows everything except `/api/` and points
  to the sitemap.

## 9. Security headers

`next.config.ts` applies these to every response: `X-Content-Type-Options:
nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
strict-origin-when-cross-origin`, a restrictive `Permissions-Policy`, HSTS, and
`Content-Security-Policy: base-uri 'self'; form-action 'self'; frame-ancestors
'none'; object-src 'none'`. `X-Powered-By` is disabled. The CSP intentionally
omits `script-src`/`style-src` because Next.js's inline hydration bootstrap
would require a nonce-based policy with middleware; that is a documented
trade-off rather than an oversight.

## 10. Testing strategy

- **Vitest** (`vitest.config.mts`, `jsdom`, `src/tests/setup.ts`): unit tests
  for pure logic, component tests with Testing Library, and API-route tests
  that call the exported `POST`/`GET` handlers with `Request` objects.
  `src/tests/api-chat.test.ts` mocks `ai` and `@ai-sdk/openai` to assert the
  route's provider arguments, while `src/tests/chat-provider.test.ts` runs the
  real AI SDK `streamText` + `@ai-sdk/openai` adapter against a stubbed Groq
  streaming response (mocked `fetch`) to verify the Groq URL, bearer key,
  `max_completion_tokens`, `reasoning_effort`, streamed text, and that
  reasoning tokens are not exposed. Other API-route tests mock `resend` and
  `fetch`. Environment variables are stubbed per test (`vi.stubEnv`), and the
  in-memory rate limiter and cached limiters are reset between tests. Provider
  configuration is covered directly in `src/tests/env.test.ts` (Groq
  endpoint/model defaults, overrides, missing key, blank `OPENAI_BASE_URL`
  normalization) and through `/api/chat`, including the `503
  chat_not_configured` path when `OPENAI_API_KEY` is absent.
- **Playwright** (`playwright.config.ts`, `e2e/`): runs against `next start`
  (the production build), not the dev server. The web server is started with
  all provider credentials blank, so unconfigured behavior is deterministic.
  Browser tests use `reducedMotion: "reduce"` for the axe scans to avoid
  opacity-fade interference, and API guard tests set `Origin` explicitly
  (production rejects missing origins) and use distinct `x-forwarded-for`
  addresses so rate-limit buckets do not bleed across tests. `home.spec.ts`
  separately verifies the animated workflow under normal motion. The E2E
  suite also checks page-specific Open Graph/Twitter metadata on subpages and
  that the floating launcher does not cover footer links at full scroll.
- **CI** (`.github/workflows/ci.yml`): Node 22, `npm ci`, lint, typecheck,
  Vitest, Chromium install, production build, Playwright, and artifact upload
  of the HTML report and failure traces.

## 11. Known trade-offs

- In-memory rate limiting is per process; Upstash is required for consistent
  limits across serverless instances.
- The CSP is scoped but not nonce-based (see above).
- Regex injection screening catches common patterns; the server-owned prompt and
  output limits are the main controls. The assistant is a portfolio Q&A guide,
  not a hardened general-purpose chatbot.
- The assistant's live Groq call path is not exercised by automated tests; the
  suite mocks the AI SDK and asserts the Groq base URL, default model, request
  options, and unconfigured behavior. It was verified manually against live
  Groq locally on 30 Dec 2026 (streaming, multi-turn, stop/retry, refusals,
  rate limit, invalid-key error); CI remains credential-free.
- The GitHub section depends on a third-party API and displays a dated snapshot
  whenever it is unavailable.
