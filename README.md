# Mahesh Chandra Nayak — Portfolio

Source for Mahesh Chandra Nayak's personal portfolio: a dark-by-default,
content-first site built around the **Calibrated Signal** design system, four
honest AI-engineering case studies, and two server-guarded interactive features —
a streaming **AI portfolio assistant** and a **contact form**.

> **Status:** complete and verified locally against a production build. It has
> **not** been pushed to GitHub or deployed to Vercel yet, and no live URL is
> claimed anywhere in the repository. See [Publishing & deployment](#publishing--deployment).

---

## What is in the site

| Area | What it does |
| --- | --- |
| **Hero & workflow** | Headline, availability, primary calls to action, and an animated, labelled trace: `question → retrieval → evidence → reasoning → verified answer`. The animation stops on the completed state when the visitor prefers reduced motion. |
| **Flagship-first projects** | Four project cards plus a static case-study page per project, with architecture, decisions, testing recorded in the repository, limitations, repository metadata, and a next-project link. The Customer Support Resolution Agent is the flagship; ProofChain AI is presented as a **controlled local pilot** with explicit production blockers. |
| **Content as data** | Every public claim lives in typed modules under `src/content/`. The page sections, resume, assistant instructions, sitemap, JSON-LD, and assistant follow-up suggestions all read from that single source. |
| **About, skills, education** | Categorized skills (AI Engineering, Backend, AI Evaluation, Infrastructure) with evidence pointers and **no percentages or progress bars**; education entries only. |
| **GitHub section** | Server-side GitHub API integration (profile, repositories, public events) cached for 6 hours with a per-request/all-request failure path that falls back to a dated snapshot. The UI labels live data and snapshot data differently. |
| **Resume** | A real `/resume` page with a Print / Save as PDF button — not a fake PDF file. |
| **AI portfolio assistant** | "Ask about Mahesh's work" launcher opens "Mahesh AI Portfolio Assistant": streamed answers from Groq (through its OpenAI-compatible API) over a server-owned, verified-data-only system prompt, suggested follow-ups, stop, retry, copy, clear, prompt-injection refusal, rate and size limits, mobile full-screen, keyboard accessible. The panel bundle (AI SDK, Markdown renderer) loads only on first open. |
| **Contact form** | Accessible validated form with honest loading/success/error states, anti-spam timing token, honeypot, layered rate limiting, and Resend delivery. When email is not configured it says so instead of pretending to send. |
| **Discovery & legal** | Per-page metadata, canonical URLs, Open Graph and Twitter cards (generated images), JSON-LD (`Person`, `WebSite`, `SoftwareSourceCode`, `BreadcrumbList`), `sitemap.xml`, `robots.txt`, `/privacy` policy, branded 404. |
| **Theme & motion** | Dark graphite default, warm off-white ink, amber signal accent, mint for verified/evidence states; persistent light theme; reduced-motion support; no flash of the wrong theme. |

## Tech stack

Versions are pinned in `package.json`.

| Layer | Choice |
| --- | --- |
| Framework | Next.js `16.5.3` (App Router) with React / React DOM `19.3.1` |
| Language | TypeScript `6.0.3` (strict) |
| Styling | Tailwind CSS `4.3.5` plus hand-authored design tokens and component styles in `src/app/globals.css` |
| Motion | Motion `15.0.3` (with a hydration-safe reduced-motion hook) |
| Icons | `lucide-react` `1.96.0` |
| AI | Vercel AI SDK `7.1.22` (`streamText`, UI message streams) with `@ai-sdk/openai` `4.0.145` and `@ai-sdk/react` `4.0.218`, calling Groq's OpenAI-compatible API (default model `openai/gpt-oss-120b`) |
| Assistant rendering | `react-markdown` `10.1.0` + `remark-gfm` `4.0.1` (no raw HTML) |
| Validation | Zod `4.6.7` (strict schemas for chat and contact payloads) |
| Email | Resend `6.51.2` |
| Rate limiting | Upstash Redis `1.41.1` + `@upstash/ratelimit` `2.2.4`, with a per-process in-memory fallback |
| Tests | Vitest `5.1.2`, Testing Library, `jsdom`, Playwright `1.66.1`, `@axe-core/playwright` `4.14.1` |
| Linting | ESLint `9.39.5` with `eslint-config-next` `16.5.3` |

## Routes

| Route | Rendering | Purpose |
| --- | --- | --- |
| `/` | ISR (`revalidate = 21600`) | Portfolio: hero, workflow, projects, about, skills, GitHub, education, contact |
| `/projects` | Static | Project library |
| `/projects/[slug]` | SSG, four slugs, others 404 | Case studies with JSON-LD |
| `/resume` | Static | Printable resume |
| `/privacy` | Static | Privacy policy |
| `/api/chat` | Dynamic, Node runtime | Streaming assistant (`POST`; `GET` → 405) |
| `/api/contact` | Dynamic, Node runtime | Contact submission (`POST`; `GET` → 405) |
| `/api/contact/token` | Dynamic, Node runtime | Issues the HMAC-signed timing token (`GET`) |
| `/robots.txt`, `/sitemap.xml` | Generated | Crawler and sitemap metadata |
| `/opengraph-image`, `/twitter-image` | Generated images | Social cards |

## Architecture at a glance

```
Browser
  ├─ Pages & sections (Server Components) ── read ──▶ src/content/*  (single source of claims)
  │     └─ small Client Components: header, theme, workflow visual, contact form, assistant
  │
  ├─ POST /api/chat ──▶ origin → rate limit → 32 KB body → strict Zod → latest-is-user
  │                      → injection screen (canned refusal, no model call)
  │                      → missing OPENAI_API_KEY? 503 chat_not_configured
  │                      → streamText via Groq's OpenAI-compatible API
  │                        (server-owned prompt, temp 0.2, 700 output tokens)
  │
  ├─ GET  /api/contact/token ──▶ HMAC-signed { timestamp, nonce } (2.5 s – 2 h validity)
  │
  └─ POST /api/contact ──▶ origin → rate limit → 12 KB body → strict Zod
                           → honeypot silent success → timing token → missing email config? 503
                           → Resend (HTML-escaped email, reply-to set)

Server-only helpers
  ├─ src/lib/api/http.ts        origin check, JSON body limits, uniform error shape
  ├─ src/lib/api/rate-limit.ts  chat 20 / 10 min, contact 3 / 10 min; hashed IP keys
  ├─ src/lib/github.ts          GitHub REST with 6 h revalidate + dated fallback snapshot
  ├─ src/lib/site-url.ts        canonical origin resolution
  ├─ src/lib/env.ts             server-only env access; Groq endpoint and model defaults
  └─ src/instrumentation.ts     treats a blank OPENAI_BASE_URL like an unset one
```

Full request flows, design decisions, and the testing strategy are in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Directory structure

```
.
├─ .github/workflows/ci.yml        # lint, typecheck, unit/API tests, build, Playwright E2E
├─ docs/
│  ├─ ARCHITECTURE.md              # rendering, assistant, contact, security, testing
│  └─ DEPLOYMENT.md                # GitHub publishing, Vercel, providers, verification
├─ e2e/                            # 5 Playwright specs (browser, API guards, axe)
├─ src/
│  ├─ app/                         # App Router pages, API routes, metadata, sitemap, robots
│  ├─ components/
│  │  ├─ assistant/                # provider, panel, safe markdown renderer
│  │  ├─ layout/                   # header (scroll-spy, mobile nav), footer
│  │  ├─ projects/                 # cards, flagship visual, architecture blueprint
│  │  ├─ resume/                   # print button
│  │  ├─ sections/                 # hero, about, projects, skills, github, education, contact, workflow
│  │  ├─ theme/                    # theme provider and toggle
│  │  └─ ui/                       # section heading, inline code text
│  ├─ content/                     # typed content: profile, projects, skills, site, GitHub snapshot, education
│  ├─ hooks/                       # hydration-safe reduced-motion hook
│  ├─ lib/
│  │  ├─ api/                      # http guards, rate limiting
│  │  ├─ assistant/                # prompt, injection screen, follow-ups, errors, request normalization
│  │  ├─ security/                 # contact form timing token
│  │  ├─ validation/               # Zod schemas and limits
│  │  ├─ contact.ts                # Resend email construction and sending
│  │  ├─ env.ts                    # server-only env access
│  │  ├─ github.ts                 # GitHub integration + fallback
│  │  ├─ metadata.ts               # per-page canonical, Open Graph, and Twitter metadata
│  │  └─ site-url.ts               # canonical URL resolution
│  ├─ tests/                       # Vitest unit, component, and API-route tests
│  ├─ instrumentation.ts           # startup normalization for blank OPENAI_BASE_URL
│  └─ app/globals.css              # Calibrated Signal tokens and styles
├─ .env.example                    # placeholders only
├─ next.config.ts                  # security headers, no framework banner
├─ playwright.config.ts
├─ vitest.config.mts
└─ package.json
```

## Getting started

Requirements: **Node.js ≥ 22.12** and npm. (Built and verified locally on Windows
with Node `v26.5.0` and npm `11.17.0`.)

```bash
npm install
cp .env.example .env.local     # PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. No credentials are needed to browse the site:

- The **assistant** shows an honest "not connected to an AI provider yet" message
  (`503 chat_not_configured`) until `OPENAI_API_KEY` holds a Groq API key.
- The **contact form** validates and issues tokens, then reports that email
  delivery is not configured (`503 email_not_configured`) until the Resend
  values are set.
- In local development (not production) the contact form works without
  `CONTACT_FORM_SECRET` by using a fixed development-only secret.

### Environment variables

Only `NEXT_PUBLIC_SITE_URL` reaches the browser. Every other value is read on
the server through `src/lib/env.ts` and must never be exposed with a
`NEXT_PUBLIC_` prefix.

The assistant uses **Groq's OpenAI-compatible API** through `@ai-sdk/openai`. The
variable names stay `OPENAI_*` to match the adapter, but they hold Groq values:
`OPENAI_API_KEY` must be a Groq API key, `OPENAI_BASE_URL` points at
`https://api.groq.com/openai/v1`, and `OPENAI_MODEL` selects a Groq model. The
default model, `openai/gpt-oss-120b`, was verified as a current Groq production
model against Groq's supported-models and deprecation pages on 30 Dec 2026;
`openai/gpt-oss-20b` is the lower-cost, faster alternative. Avoid deprecated
Groq model IDs such as `llama-3.1-8b-instant` and `llama-3.3-70b-versatile`,
which Groq lists as deprecated for free and developer tiers.

| Variable | Needed for | Behavior when absent |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, sitemap, robots, OG, JSON-LD | Falls back to `VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`, then `http://localhost:3000`. Set it explicitly once the production domain is known. |
| `OPENAI_API_KEY` | Live assistant answers through Groq (a Groq API key, created at <https://console.groq.com/keys>) | `/api/chat` returns `503 chat_not_configured`; the UI explains and offers Retry. |
| `OPENAI_MODEL` | Groq model ID | Defaults to `openai/gpt-oss-120b`. GPT-OSS models get `reasoning_effort: "low"` to keep reasoning short; other model IDs are sent without that option. |
| `OPENAI_BASE_URL` | OpenAI-compatible provider endpoint | Defaults to `https://api.groq.com/openai/v1`. A blank value is normalized away at server start (`src/instrumentation.ts`) and the Groq default is used; a non-empty malformed value fails loudly. |
| `GITHUB_TOKEN` | Higher GitHub API rate limit for the GitHub section | Public unauthenticated requests; on failure the dated snapshot is shown. No token is required for the site to work. |
| `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL` | Contact form delivery | All three are required together; otherwise `503 email_not_configured`. |
| `CONTACT_FORM_SECRET` | Signs the contact form timing token | **Required in production** (≥ 16 characters). Missing/short in production makes the token endpoint return `503 contact_not_configured`. Non-production uses a fixed dev-only secret. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared sliding-window rate limiting | Both absent → per-process in-memory limiter (best effort; not shared across serverless instances or multiple processes). Configured but unreachable → requests fail closed with `503 rate_limit_unavailable`. |

## Scripts

| Command | What it runs |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | `eslint . --max-warnings=0` |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm test` | Vitest (unit, component, API-route tests) |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Production build, then Playwright E2E |
| `npm run test:e2e:ui` | Playwright UI mode (expects a build to exist) |
| `npm run check` | Lint → typecheck → Vitest → production build |

Playwright starts the production server on `127.0.0.1:3100` (override with
`PLAYWRIGHT_PORT`), forces optional provider credentials empty, and runs against
the Chromium project. Install the browser once with
`npx playwright install chromium`.

## Testing and verification

**What is covered**

- **Vitest — 18 files, 172 tests:** chat and contact API routes (mocked
  providers), a real AI SDK adapter chat test against a stubbed Groq streaming
  response (Groq URL, bearer key, `max_completion_tokens`, low reasoning effort,
  and reasoning text kept out of the UI stream), AI provider environment
  configuration (Groq base URL and model defaults and overrides, missing or
  blank `OPENAI_API_KEY`, blank `OPENAI_BASE_URL` startup normalization),
  request guards (origin, content type, size limits, role-specific chat schema),
  chat transport normalization, rate-limit buckets and fail-closed behavior,
  timing-token signing/expiry, injection screening, prompt grounding, follow-up
  selection, GitHub integration and fallback, content invariants (no published
  phone/CGPA, configured public contact links, ProofChain pilot framing, no
  percentage skill bars), header navigation and mobile menu, theme
  provider/toggle, assistant panel, contact form (including focus movement on
  errors), workflow visual, reduced-motion hook, and the HTTP helpers.
- **Playwright — 5 specs, 40 tests:**
  - `home.spec.ts` — sections, animated workflow and reduced-motion end state,
    scroll-spy navigation, resume button, theme persistence and no-flash,
    skip link, no horizontal overflow at five widths, mobile menu, and footer
    links staying clickable above the floating assistant launcher.
  - `pages.spec.ts` — project library, four honest case studies, ProofChain
    pilot framing, 404 slugs, printable resume, privacy policy, branded 404,
    page-specific canonical/Open Graph/Twitter metadata, JSON-LD,
    `robots.txt`, `sitemap.xml`, favicon, security headers.
  - `assistant.spec.ts` — open/focus/Escape/focus-restore, header and backdrop
    close, deterministic injection refusal with copy/follow-ups/clear, honest
    `503 chat_not_configured` plus retry, mobile full-screen, and API guards
    (origin, payload, oversize, content type, method, 20-message rate limit).
  - `contact.spec.ts` — browser validation with zero requests, instant-submit
    rejection then honest `503 email_not_configured`, honeypot silent success
    and reset, and API guards (origin, content type, size, malformed JSON,
    schema, tampered token, rate limit, method).
  - `accessibility.spec.ts` — axe scans (WCAG 2.0/2.1/2.2 A + AA and best
    practices) across seven page templates in dark and light themes, with the
    assistant dialog open and composer filled, and the mobile menu closed/open
    in both themes. Scans run with reduced motion so entrance fades (opacity)
    do not distort contrast measurements; ordinary motion is covered separately
    in `home.spec.ts`.
- **CI:** `.github/workflows/ci.yml` runs lint, typecheck, Vitest, a production
  build, and Playwright on Node 22 for pushes and pull requests to `main`.

**Live provider verification:** the Groq assistant path was exercised manually
on 30 Dec 2026 against live Groq from local `.env.local` (outside the automated
suite): `/api/chat` and the browser panel streamed single- and multi-turn
answers (HTTP 200), Stop, Copy, Clear, follow-ups, close/reopen persistence and
focus restore worked, Retry recovered after a simulated failure, unverified
personal data and off-topic questions were refused, an injection attempt
returned the canned refusal without a model call, the 21st request in 10
minutes returned `429` with `Retry-After`, and an invalid key produced the
friendly streamed error without leaking the key or stack. The GitHub section
loaded live public data. Live **Resend, Upstash, and authenticated GitHub calls
were not exercised** because no credentials were configured. The automated
Vitest, Playwright, and CI runs force provider credentials blank so those paths
stay deterministic. Use the post-deployment checklist in
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) to verify every live service after
configuring credentials.

**Last local verification** (Windows, Node `v26.5.0`, against the production
build):

| Check | Result |
| --- | --- |
| `npm run lint` | 0 errors, 0 warnings |
| `npm run typecheck` | passed |
| `npm test` | 18 files passed, 172 tests passed |
| `npm run build` | production build succeeded, all routes generated |
| `npx playwright test` | 40 passed (Chromium) |

Lighthouse on the production build (home page, `CONTACT_FORM_SECRET` set so the
contact token request succeeds): mobile **99 performance / 100 accessibility /
100 best-practices / 100 SEO** (FCP and LCP ≈ 0.9 s, TBT 140 ms, CLS 0, total
weight ≈ 394 KiB); desktop **100 / 100 / 100 / 100** (FCP and LCP ≈ 0.3 s,
TBT 0 ms, CLS 0). Without `CONTACT_FORM_SECRET` the expected token `503` adds a
console entry and lowers best-practices to 96. The assistant panel chunk loads
only on first open (one extra chunk, ≈0.4 s in local checks).

## Security summary

- **Secrets stay server-side**; `.env*` files are gitignored and `.env.example`
  contains placeholders only.
- **Both write endpoints** validate `Origin` (production rejects missing or
  foreign origins), apply a rate limit before reading the body, enforce a hard
  JSON byte limit, and parse with strict Zod schemas. Chat accepts only plain
  text `user`/`assistant` messages — never client-supplied system, tool, or file
  messages.
- **Assistant safety:** server-owned instructions built from verified content;
  deterministic injection screening across all user turns with a canned
  refusal streamed without calling the model; low temperature and capped output;
  Markdown rendered without raw HTML; provider errors are mapped to a friendly
  message.
- **Contact anti-spam:** signed timing token (too fast / tampered / expired
  rejected), off-screen honeypot that silently accepts bots, strict schema, and
  HTML-escaped email content.
- **Rate limiting fails closed** if Upstash is configured but unreachable.
- **Security headers** (`next.config.ts`): `nosniff`, `X-Frame-Options: DENY`,
  referrer policy, permissions policy, HSTS, and a scoped CSP
  (`base-uri`, `form-action`, `frame-ancestors 'none'`, `object-src 'none'`);
  `X-Powered-By` is disabled. See [Known limitations](#known-limitations) for
  the CSP trade-off.

## Content and editorial rules

- **Do not invent claims.** Experience, certifications, achievements, metrics,
  clients, deployment URLs, live demos, and user numbers are not published
  unless verified in the content modules and the linked repositories.
- **Contact details live in one config.** `profile.publicEmail`,
  `profile.linkedinUrl`, and `profile.githubUrl` in `src/content/profile.ts`
  feed the contact section, footer, person structured data, and assistant
  context. Update only that module when a contact detail changes. No phone
  number or CGPA is published.
- **Project status is explicit.** Customer Support Resolution Agent is the
  flagship verified locally (not a hosted production deployment, and production
  refund execution is intentionally not implemented). ProofChain AI is a
  controlled local pilot with documented blockers. Samanta AI is an AI for
  Sustainability prototype; SmartEDA is a local analytics tool.
- **Test counts quoted on project pages are recorded in those repositories**,
  not re-run by this portfolio. This repository's own test results are the ones
  in the table above.
- Content lives in `src/content/projects.ts`, `profile.ts`, `skills.ts`,
  `site.ts`, and `github-fallback.ts`. Update those and run `npm run check`
  plus `npm run test:e2e`.

## Publishing and deployment

Step-by-step instructions, environment setup, and a post-deployment
verification checklist are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
Short version:

1. Create the public GitHub repository `Maheshsss/mahesh-portfolio`, push this
   repository's `main` branch, and confirm the **CI** workflow passes.
2. Import the repository on Vercel, add the server-side environment variables
   for Production (and Preview if wanted), and deploy.
3. Set `NEXT_PUBLIC_SITE_URL` to the final canonical URL and redeploy.
4. Walk the verification checklist (assistant answer, injection refusal,
   contact email, rate limits, headers, sitemap/canonical URLs, GitHub section).

Neither pushing nor deploying has been performed yet, and no paid services have
been configured.

## Known limitations

- **No live deployment** exists yet; `NEXT_PUBLIC_SITE_URL` is blank in
  `.env.example`. The repository uses `https://your-project.vercel.app` only as
  a placeholder comment.
- **Live provider paths outside Groq are unverified.** The Groq assistant was
  verified manually against the live API locally on 30 Dec 2026, but automated
  tests and CI still run with credentials blank. Resend, Upstash, and
  authenticated GitHub calls have not been exercised against live services in
  this environment.
- **In-memory rate limiting is per process.** Without Upstash, limits do not
  coordinate across serverless instances; configure Upstash Redis in
  production.
- **CSP is scoped, not nonce-based.** Next.js's inline hydration bootstrap
  prevents a strict `script-src` without middleware/nonces; the current policy
  covers `base-uri`, `form-action`, `frame-ancestors`, and `object-src`.
- **Injection screening is a pre-filter, not a guarantee.** The regex rules in
  `src/lib/assistant/safety.ts` catch common attempts; the server-owned
  instructions remain the primary control, and a model could still be
  manipulated in novel ways. Rate limits and output caps reduce abuse.
- **GitHub data can be stale.** The section refreshes at most every 6 hours and
  falls back to a snapshot captured 29 Dec 2026 when the API is unavailable or
  rate-limited.
- **Resume is an HTML page**, printed or saved as PDF by the visitor; there is
  no pre-generated PDF binary.
- **Contact details are configured in `src/content/profile.ts`** and shared by
  the contact section, footer, person structured data, and assistant context.

## Ownership

Personal portfolio of Mahesh Chandra Nayak. Content and design are specific to
him; no license is granted for reusing the personal content.
