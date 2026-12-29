import type { Project } from "./types";

const VERIFIED_AT = "2026-12-29";

/**
 * Project content is derived from each public repository's README, source tree
 * and committed reports. Repository commits and review date are recorded so the
 * claims on this site can be traced back to a point in time.
 *
 * None of the repository test suites are re-run by this portfolio. Testing
 * summaries below quote what the repositories themselves record.
 */
export const projects: Project[] = [
  {
    slug: "customer-support-resolution-agent",
    index: "01",
    name: "Customer Support Resolution Agent",
    shortName: "Support Resolution Agent",
    tagline:
      "A multi-specialist support agent with durable workflows, MCP tools, citation-verified policy RAG, and financially safe refund guardrails.",
    status: "Flagship project",
    statusNote:
      "Verified locally with Docker Compose in the repository; no public live demo is claimed.",
    flagship: true,
    accent: "amber",
    repoUrl:
      "https://github.com/Maheshmsss/customer-support-resolution-agent",
    repoName: "Maheshmsss/customer-support-resolution-agent",
    repoCommit: "dbee0e3",
    repoUpdated: "2026-12-26",
    repoVerifiedAt: VERIFIED_AT,
    summary:
      "Routes customer requests through specialist agents and MCP tools, answers policy questions only with exact-quote citations, and keeps refunds behind deterministic eligibility checks and human approval.",
    overview: [
      "Customer Support Resolution Agent is a full-stack, local-first support automation project. It combines a FastAPI backend, a durable LangGraph worker, two MCP servers, and a responsive static frontend for customers, support agents, supervisors, and admins.",
      "The system handles order and delivery questions, policy Q&A, support ticket workflows, and refund requests. Its defining characteristic is restraint: the LLM is used for structured specialist decisions, while routing, citation verification, refund math, and approvals stay deterministic or human-controlled.",
    ],
    problem: {
      statement:
        "Support automation has to act on real requests without inventing policy, miscalculating refunds, or exposing another customer's data.",
      points: [
        "Specialists need narrowly scoped tools, not one prompt with unrestricted access to every system.",
        "Policy answers must be traceable to exact text from the active policy version.",
        "Refund execution needs deterministic eligibility rules, human approval, and idempotent processing.",
      ],
    },
    architectureSummary:
      "A static role-based frontend calls an ownership-scoped FastAPI service. A lease-fenced worker runs LangGraph specialist graphs that reach business systems only through authenticated MCP tools. Policy answers pass through hybrid retrieval and exact-quote verification before they are returned.",
    architecture: [
      {
        id: "client",
        label: "Client",
        title: "Role-based static frontend",
        detail:
          "A responsive HTML/CSS/vanilla-JS SPA served by non-root Nginx with separate customer, support agent, supervisor, and admin screens.",
        tech: ["HTML", "CSS", "Vanilla JS", "Nginx"],
      },
      {
        id: "api",
        label: "API",
        title: "FastAPI trust boundary",
        detail:
          "Argon2id login, opaque sessions, CSRF, RBAC, ownership scoping, idempotency keys, strict schemas, and Cache-Control: no-store on sensitive responses.",
        tech: ["FastAPI", "SQLAlchemy", "Alembic", "SQL Server"],
      },
      {
        id: "workflow",
        label: "Workflow",
        title: "Durable LangGraph worker",
        detail:
          "A lease-fenced worker executes specialist graphs with SQL Server checkpoints, heartbeats, retries, stale-worker fencing, and one assistant message per run.",
        tech: ["LangGraph", "SQL Server checkpoints", "Worker leases"],
      },
      {
        id: "mcp",
        label: "MCP tools",
        title: "Orders and Tickets MCP servers",
        detail:
          "Two Streamable HTTP MCP servers use EdDSA service tokens with audience checks, key rotation, and fresh lease-bound tokens per tool call.",
        tech: ["MCP", "Streamable HTTP", "EdDSA"],
      },
      {
        id: "rag",
        label: "Policy RAG",
        title: "Hybrid retrieval with verified citations",
        detail:
          "WordPiece chunks (≤224 tokens), pinned MiniLM 384-d embeddings plus BM25, reciprocal rank fusion, and exact-quote verification against retrieved active chunks.",
        tech: ["sentence-transformers", "BM25", "RRF", "Citations"],
      },
      {
        id: "decisions",
        label: "Decisions",
        title: "Specialists with safe abstention",
        detail:
          "A deterministic router selects ORDER, POLICY, RESOLUTION, or CLARIFY. Policy and order specialists return strict JSON-schema decisions through Groq; missing, conflicting, or unverifiable evidence triggers abstention.",
        tech: ["Deterministic router", "Groq", "Structured output"],
      },
      {
        id: "refunds",
        label: "Refunds",
        title: "Human-approved money movement",
        detail:
          "Eligibility windows and integer-minor amount math run in code. A supervisor decision writes one durable outbox event, processed by a separate fenced worker against a local mock provider.",
        tech: ["Outbox", "Supervisor approval", "Mock provider"],
      },
      {
        id: "evaluation",
        label: "Evaluation",
        title: "Offline metrics and adapters",
        detail:
          "Deterministic RAG metrics plus Ragas/DeepEval dataset and groundedness adapters. No live judge run and no production payment provider are claimed.",
        tech: ["Ragas", "DeepEval", "pytest"],
      },
    ],
    cardFlow: ["Router", "MCP tools", "Hybrid RAG", "Verified answer"],
    features: [
      {
        title: "Deterministic specialist routing",
        detail:
          "ORDER, POLICY, RESOLUTION, and CLARIFY intents are routed in code. Refund, approval, and cancellation execution requests are refused without model or MCP calls.",
      },
      {
        title: "Ownership-scoped MCP tools",
        detail:
          "Orders and Tickets servers mint a fresh lease-bound EdDSA token per call and derive customer identity from the verified token subject, never from tool arguments.",
      },
      {
        title: "Citation-verified policy RAG",
        detail:
          "Dense and BM25 candidates are fused with RRF. Every policy answer needs at least one exact-quote citation, or the system returns a safe abstention.",
      },
      {
        title: "Financially safe refunds",
        detail:
          "Deterministic eligibility and amount calculation, item-quantity reservations, mandatory supervisor approval, idempotent outbox processing, and reconciliation.",
      },
      {
        title: "Durable workflow execution",
        detail:
          "Leases, heartbeats, stale-worker fencing, retry/backoff, and a production LangGraph SQL Server checkpoint saver support recovery across worker failures.",
      },
      {
        title: "Four-role product surface",
        detail:
          "Customer chat with citations, orders and delivery tracking, ticket workflows, refund requests, supervisor approvals, audit activity, and admin user management.",
      },
    ],
    technologies: [
      {
        group: "Backend",
        items: [
          "Python 3.12",
          "FastAPI",
          "SQLAlchemy",
          "Alembic",
          "Pydantic",
        ],
      },
      {
        group: "AI and retrieval",
        items: [
          "LangGraph",
          "Groq structured output",
          "MCP",
          "MiniLM embeddings",
          "BM25 + RRF",
          "Ragas / DeepEval adapters",
        ],
      },
      {
        group: "Data and infrastructure",
        items: [
          "Microsoft SQL Server",
          "Docker Compose",
          "Nginx",
          "GitHub Actions",
        ],
      },
      {
        group: "Frontend",
        items: ["Vanilla JavaScript", "HTML", "CSS"],
      },
    ],
    decisions: [
      {
        title: "Keep the model out of money movement",
        detail:
          "The LLM never calculates refund amounts, approves refunds, or calls a payment provider. Every refund starts PENDING_APPROVAL and only a supervisor or admin decision can approve or reject it.",
      },
      {
        title: "Use SQL Server as the single canonical store",
        detail:
          "Business data, checkpoints, leases, audit events, and the refund outbox stay in one transactional system. No Redis, Kubernetes, or external vector database is introduced.",
      },
      {
        title: "Verify citations instead of trusting them",
        detail:
          "Generated citations are matched against retrieved active chunks. Missing context, conflicting policy text, or an unverifiable quote takes the deterministic abstention path.",
      },
      {
        title: "Treat MCP callers as untrusted",
        detail:
          "Service tokens pin the algorithm, audience, key ID, and short TTL. Tool calls are fenced to an active workflow lease, and authorization cannot be influenced by ticket or policy text.",
      },
      {
        title: "Make degradation explicit",
        detail:
          "Ticket creation and refund request routing are deterministic and do not need an LLM. Production refund execution is disabled by default, and the repository labels the mock provider as local-only.",
      },
    ],
    testing: {
      summary:
        "The repository's final P0–P6 report records 282 passed and 1 skipped (the opt-in live Groq test) for the full Python suite.",
      evidence: [
        "docs/p6-report.md records `pytest -q` at 282 passed, 1 skipped, 1 warning in 399.57s.",
        "P6 verification also records 12 passed Python tests for P6, 9 passing Node frontend logic tests, plus Ruff and mypy checks.",
        "Coverage includes auth, CSRF/RBAC, tenant ownership, lease fencing, LangGraph workflows, MCP auth, hybrid RAG, citation verification, refund concurrency, and the Compose/frontend contract.",
      ],
      note:
        "Not re-run while building this portfolio. Integration tests require a local SQL Server and MCP listeners; P2/P3 automated model tests use fake decision models, while a live local Groq ORDER/POLICY run was separately recorded.",
    },
    limitations: [
      "The verified deployment is a local Docker Compose stack. No public live demo, Azure deployment, or Kubernetes setup is claimed.",
      "Production refund execution is disabled by default. Only the local mock provider is implemented and verified; a production payment provider is intentionally absent.",
      "Azure, Redis, external vector databases, and additional agents remain out of scope for this repository.",
      "Ragas/DeepEval helpers run deterministic offline metrics and adapters; live judge-model evaluation is not claimed.",
      "Automated specialist tests use fake decision models. Live Groq ORDER/POLICY execution was recorded separately in the local stack and should be re-verified with a fresh key.",
    ],
    keywords: [
      "LangGraph",
      "MCP",
      "RAG",
      "FastAPI",
      "SQL Server",
      "AI agents",
      "citation verification",
    ],
    resumeHighlights: [
      "Built a durable multi-specialist support agent with FastAPI, LangGraph, MCP, SQL Server, and a local Docker Compose stack.",
      "Implemented hybrid dense + BM25 policy RAG with exact-quote citation verification and deterministic safe abstention.",
      "Designed a financially safe refund workflow with deterministic math, supervisor approval, idempotency, and durable outbox processing.",
    ],
  },
  {
    slug: "samanta-ai",
    index: "02",
    name: "Samanta AI",
    shortName: "Samanta AI",
    tagline:
      "An inclusion and accessibility gap auditor that finds barriers in public-service documents, not in the people reading them.",
    status: "AI for Sustainability prototype",
    statusNote:
      "A 1M1B \"AI for Sustainability\" virtual internship final project prototype. No hosted demo is claimed.",
    flagship: false,
    accent: "mint",
    repoUrl: "https://github.com/Maheshmsss/samanta-ai",
    repoName: "Maheshmsss/samanta-ai",
    repoCommit: "c696e4a",
    repoUpdated: "2026-12-06",
    repoVerifiedAt: VERIFIED_AT,
    summary:
      "Audits scholarship, health, and admission notices across six barrier categories, produces an explainable 0–100 score, and suggests plain-language rewrites grounded in a local guideline base.",
    overview: [
      "Samanta AI analyzes a PDF or pasted text and identifies barriers in the document or service itself: complex language, unclear instructions, missing information, weak structure, and digital-access assumptions.",
      "It is built as a React + Vite frontend backed by FastAPI, with a deliberate split between deterministic checks, assistive AI findings, guideline retrieval, and a scoring engine that never lets the model set the final score.",
    ],
    problem: {
      statement:
        "Public and community service documents are often difficult to understand and act on, especially for people with lower literacy, regional-language preference, disabilities, or limited digital access.",
      points: [
        "A person can be eligible for a scholarship or service and still fail to complete it because the notice is unclear.",
        "Manual accessibility review of every public notice does not scale.",
        "AI suggestions are only useful if reviewers can see the evidence and trust the score.",
      ],
    },
    architectureSummary:
      "Documents move through PDF/text extraction, deterministic readability and structure checks, an optional LLM analysis layer with strict schema validation, guideline retrieval, deterministic scoring, and a persisted explainable report.",
    architecture: [
      {
        id: "input",
        label: "Input",
        title: "PDF upload or pasted text",
        detail:
          "A React + Vite + Tailwind frontend sends multipart input to FastAPI. The backend validates file type, size, and non-empty text before analysis.",
        tech: ["React", "Vite", "Tailwind CSS", "FastAPI"],
      },
      {
        id: "extract",
        label: "Extraction",
        title: "Text extraction and cleaning",
        detail:
          "PyMuPDF extracts PDF text; whitespace is normalized while headings, lists, contacts, and deadlines are preserved for structural checks.",
        tech: ["PyMuPDF", "Python"],
      },
      {
        id: "checks",
        label: "Checks",
        title: "Deterministic NLP and structure signals",
        detail:
          "Flesch reading ease, Flesch-Kincaid grade, sentence length, difficult-word ratio, headings, lists, contact info, deadlines, and online-only language.",
        tech: ["Pure Python", "Readability formulas"],
      },
      {
        id: "ai",
        label: "AI findings",
        title: "Mock demo or real LLM, strictly validated",
        detail:
          "The mock provider produces deterministic findings from NLP signals. Real LLM mode calls an OpenAI-compatible endpoint and validates strict JSON with Pydantic; failures fall back to the demo analysis.",
        tech: ["OpenAI-compatible API", "Pydantic", "Fallback"],
      },
      {
        id: "rag",
        label: "Guidance",
        title: "Local guideline retrieval",
        detail:
          "Barrier categories retrieve short guidance from a local JSON knowledge base of roughly 12 entries. The lookup is a swappable interface, not a vector database.",
        tech: ["Local JSON KB", "Category lookup"],
      },
      {
        id: "score",
        label: "Score & report",
        title: "Explainable score and report",
        detail:
          "A pure Python scorer deducts the worst severity per category, clamps to 0–100, persists results in SQLite, and renders a printable report with rewrite suggestions.",
        tech: ["Deterministic scoring", "SQLite", "SQLAlchemy"],
      },
    ],
    cardFlow: ["Extract", "Audit 6 categories", "Ground guidance", "Score & rewrite"],
    features: [
      {
        title: "Six-category barrier audit",
        detail:
          "Language accessibility, readability, instruction clarity, visual/document accessibility, digital accessibility, and information completeness.",
      },
      {
        title: "Explainable 0–100 score",
        detail:
          "Only the worst severity in each category is deducted. The final score is always computed by deterministic code, never generated by the LLM.",
      },
      {
        title: "Evidence-based findings",
        detail:
          "Every barrier carries a category, severity, description, quoted evidence, and recommendation so a reviewer can verify it quickly.",
      },
      {
        title: "Offline DEMO MODE and real AI mode",
        detail:
          "The app runs without an API key in mock mode. In real LLM mode, network errors, malformed JSON, or failed validation trigger a safe fallback.",
      },
      {
        title: "Plain-language rewrite suggestions",
        detail:
          "Simplification suggestions pair an original phrase with a clearer alternative, alongside a missing-information list.",
      },
      {
        title: "Reports and Responsible AI",
        detail:
          "A full report view supports printing or downloading, and an in-app Responsible AI page documents fairness, privacy, transparency, and limitations.",
      },
    ],
    technologies: [
      {
        group: "Backend",
        items: ["Python", "FastAPI", "Pydantic", "SQLAlchemy", "SQLite", "PyMuPDF"],
      },
      {
        group: "AI",
        items: [
          "OpenAI-compatible Chat Completions",
          "Deterministic mock provider",
          "Structured JSON output",
          "Local guideline retrieval",
        ],
      },
      {
        group: "Frontend",
        items: ["React", "Vite", "Tailwind CSS", "React Router"],
      },
      {
        group: "Testing and delivery",
        items: [
          "pytest",
          "Dockerfiles / Compose",
          "GitHub Actions",
          "Azure Static Web Apps workflow (unverified deployment)",
        ],
      },
    ],
    decisions: [
      {
        title: "Keep AI assistive, not authoritative",
        detail:
          "The LLM proposes barriers, missing information, and suggestions. Deterministic checks and a pure scoring function decide the score, so a hallucinated finding cannot silently control the result.",
      },
      {
        title: "Design for graceful degradation",
        detail:
          "DEMO MODE works without any API key. Real LLM mode validates a strict schema and transparently falls back to the deterministic analysis on network errors or invalid JSON.",
      },
      {
        title: "Make retrieval proportional to the problem",
        detail:
          "Twelve guideline entries do not need a vector database. Category-based lookup keeps the prototype explainable, while the retrieval function is isolated so it can be upgraded later.",
      },
      {
        title: "Treat uploads as untrusted input",
        detail:
          "File type and size are validated, filenames are sanitized, uploaded files are never executed, and privacy guidance tells users not to upload other people's personal data.",
      },
    ],
    testing: {
      summary:
        "The backend test suite contains 33 pytest tests, as listed in the repository README and test files.",
      evidence: [
        "Tests cover PDF extraction, readability and structure signals, deterministic scoring, Pydantic schema validation, AI fallback paths, and API error handling.",
        "API tests include empty input, too-short text, invalid file type, blank scanned PDFs, missing analysis IDs, and demo-mode analysis.",
        "The README records the tests running in mock/demo mode; no test count is claimed for live LLM calls.",
      ],
      note:
        "Not re-run while building this portfolio. Real LLM mode and Azure deployment were not live-verified here.",
    },
    limitations: [
      "Automated readability and structure checks are heuristics, not a guarantee of accessibility compliance.",
      "Flesch formulas were designed for English and may be less accurate for Indian English, code-mixed text, or regional-language documents.",
      "The prototype does not translate documents. Retrieval uses category-matched guideline lookup rather than embeddings or vector search.",
      "The tool does not replace accessibility experts, legal review, or testing with people with disabilities.",
      "No public hosted demo is claimed. The Azure Static Web Apps workflow in the repository is not proof of a verified deployment.",
    ],
    keywords: [
      "accessibility",
      "FastAPI",
      "React",
      "structured outputs",
      "RAG",
      "responsible AI",
    ],
    resumeHighlights: [
      "Built an accessibility gap auditor for public-service documents using FastAPI, React, PyMuPDF, and a deterministic scoring engine.",
      "Kept AI assistive: strict Pydantic-validated LLM output, automatic mock fallback, and category-grounded guideline recommendations.",
      "Covered the backend with 33 pytest tests spanning PDF extraction, readability checks, scoring, API validation, and fallback paths.",
    ],
  },
  {
    slug: "proofchain-ai",
    index: "03",
    name: "ProofChain AI",
    shortName: "ProofChain AI",
    tagline:
      "A multi-tenant evidence intelligence platform for payment recovery, reconciliation, and citation-backed RAG over financial documents.",
    status: "Controlled local pilot",
    statusNote:
      "The repository classifies it as conditionally ready for a controlled pilot with open P0 items before production. No production deployment is claimed.",
    flagship: false,
    accent: "mint",
    repoUrl: "https://github.com/Maheshmsss/proofchain-ai",
    repoName: "Maheshmsss/proofchain-ai",
    repoCommit: "61b9107",
    repoUpdated: "2026-12-15",
    repoVerifiedAt: VERIFIED_AT,
    summary:
      "Reconciles invoices, purchase orders, deliveries, and payments; extracts evidence from documents; and adds tenant-isolated RAG search, grounded summaries, anomaly detection, evaluation, and MCP tools.",
    overview: [
      "ProofChain AI is a FastAPI and SQL Server platform for evidence-backed payment recovery. It connects customers, purchase orders, invoices, deliveries, payments, and supporting documents so missing proof and inconsistencies can be investigated in one place.",
      "Its AI layer is deliberately review-first: structured extractions, relationship suggestions, summaries, and anomalies are stored as drafts and never overwrite core financial records. A controlled local pilot is the verified scope.",
    ],
    problem: {
      statement:
        "Payment recovery and reconciliation teams must connect financial records to supporting evidence across organizations while keeping tenant data isolated and AI output reviewable.",
      points: [
        "Proof is scattered across invoices, delivery challans, purchase orders, payments, and scanned documents.",
        "AI features are risky if retrieved context or tool calls can cross organization boundaries.",
        "Extraction, summaries, and anomaly findings need human confirmation before they affect records.",
      ],
    },
    architectureSummary:
      "A vanilla JS frontend calls a FastAPI backend with a multi-tenant security boundary. Core records live in SQL Server; documents are validated, extracted, and indexed per organization; AI outputs are stored as reviewable drafts.",
    architecture: [
      {
        id: "frontend",
        label: "Frontend",
        title: "Vanilla JS workspace",
        detail:
          "A static HTML/CSS/JS SPA with routes for core records, document processing, the evidence graph, and AI intelligence workflows.",
        tech: ["HTML", "CSS", "Vanilla JavaScript"],
      },
      {
        id: "security",
        label: "Security",
        title: "Multi-tenant identity and RBAC",
        detail:
          "Argon2id passwords, HS256 JWT access tokens, Redis-backed jti revocation, refresh-token rotation with HttpOnly cookies, RBAC roles, rate limits, and strict organization_id filtering.",
        tech: ["FastAPI", "JWT", "Redis", "Argon2id", "RBAC"],
      },
      {
        id: "core",
        label: "Core records",
        title: "Reconciliation on SQL Server",
        detail:
          "Customers, purchase orders, invoices, deliveries, payments, audit logs, missing-proof detection, delivery-challan reconciliation, and evidence graph services.",
        tech: ["SQLAlchemy", "SQL Server", "Audit logging"],
      },
      {
        id: "documents",
        label: "Documents",
        title: "Validated ingestion and extraction",
        detail:
          "PDF, image, DOCX, XLSX, CSV, and TXT uploads with extension, MIME, signature, decompression-bomb, and malware-hook checks; SHA-256 dedupe; page-preserving extraction with Tesseract OCR fallback.",
        tech: ["PyMuPDF", "Tesseract OCR", "openpyxl", "Pydantic"],
      },
      {
        id: "rag",
        label: "Evidence RAG",
        title: "Tenant-isolated search and summaries",
        detail:
          "Per-organization vector storage with sentence-transformers 384-d embeddings or a deterministic fallback, citations re-checked against authorized evidence, and prompt-injection boundaries around untrusted document text.",
        tech: ["sentence-transformers", "FAISS / NumPy", "Groq", "Citations"],
      },
      {
        id: "review",
        label: "Review",
        title: "Human-confirmed intelligence",
        detail:
          "Structured extraction, relationship suggestions, grounded summaries, and deterministic anomaly findings never auto-mutate core records; authorized users accept or reject them.",
        tech: ["Human-in-the-loop", "Rule engine", "Versioned summaries"],
      },
      {
        id: "evaluation",
        label: "Evaluation",
        title: "Admin-only AI evaluation",
        detail:
          "Stored evaluation runs with extraction, OCR, RAG, and anomaly metrics, plus Ragas/DeepEval/LangSmith adapters and a small synthetic baseline dataset.",
        tech: ["Ragas", "DeepEval", "LangSmith adapter"],
      },
      {
        id: "mcp",
        label: "MCP",
        title: "Authenticated tools and resources",
        detail:
          "A FastMCP server over streamable HTTP exposes database, document, RAG, graph, and AI tools with bearer auth, RBAC, revocation, tenant filtering, and audit middleware.",
        tech: ["FastMCP", "LangGraph MCP client", "JWT"],
      },
    ],
    cardFlow: ["Ingest evidence", "Isolate tenants", "Grounded RAG", "Review & reconcile"],
    features: [
      {
        title: "Organization-level isolation",
        detail:
          "Storage paths, ORM queries, vector indexes, citations, and MCP tools are all scoped to the caller's organization. Cross-tenant document and evidence access is rejected.",
      },
      {
        title: "Multi-format document pipeline",
        detail:
          "Eight document formats with security validation, SHA-256 deduplication, page-preserving extraction, OCR fallback, retry handling, and background processing.",
      },
      {
        title: "Human-in-the-loop AI outputs",
        detail:
          "Structured extractions, evidence relationship suggestions, summaries, and anomalies remain drafts until a user confirms them.",
      },
      {
        title: "Citation-backed evidence RAG",
        detail:
          "Answers are synthesized from retrieved organization evidence with verified citations. Untrusted text is sanitized and wrapped in explicit boundaries before prompting.",
      },
      {
        title: "Reconciliation and anomaly detection",
        detail:
          "Missing-proof detection, evidence consistency checks, an evidence graph, and deterministic anomaly rules across invoices, POs, payments, deliveries, and evidence.",
      },
      {
        title: "Evaluation and MCP",
        detail:
          "Admin-only evaluation runs with stored metrics, plus authenticated FastMCP tools/resources for records, documents, RAG, and AI findings.",
      },
    ],
    technologies: [
      {
        group: "Backend and data",
        items: ["Python", "FastAPI", "SQLAlchemy", "Pydantic", "SQL Server", "Redis"],
      },
      {
        group: "AI and retrieval",
        items: [
          "Groq",
          "sentence-transformers",
          "FAISS / NumPy vector store",
          "LangGraph MCP client",
          "FastMCP",
        ],
      },
      {
        group: "Evaluation",
        items: ["Ragas", "DeepEval", "LangSmith adapter", "pytest"],
      },
      {
        group: "Documents, frontend and delivery",
        items: [
          "PyMuPDF",
          "Tesseract OCR",
          "openpyxl / DOCX",
          "Vanilla JavaScript",
          "Docker Compose / Nginx",
        ],
      },
    ],
    decisions: [
      {
        title: "Treat AI output as a draft",
        detail:
          "AI never directly changes customers, purchase orders, invoices, payments, or deliveries. A human confirms extractions, relationships, summaries, and findings.",
      },
      {
        title: "Enforce tenancy at every layer",
        detail:
          "Organization identity comes from the authenticated token, not arguments. It is applied to relational queries, file paths, vector stores, citation re-checks, and MCP middleware.",
      },
      {
        title: "Fail closed in production mode",
        detail:
          "Production configuration rejects weak JWT secrets, wildcard CORS, missing Redis, disabled database encryption, untrusted certificates, disabled MCP auth, and the hash-fallback embedder.",
      },
      {
        title: "Degrade explicitly when optional dependencies are missing",
        detail:
          "A direct HTTPS Groq client, DOCX XML fallback, and deterministic 384-d embedding fallback keep local verification possible. The fallback is rejected in production rather than passed off as semantic search.",
      },
      {
        title: "Keep the evaluation baseline honest",
        detail:
          "The evaluation dataset is documented as a small synthetic baseline (4 extraction, 2 OCR, 3 RAG, 3 anomaly cases) that must be expanded before production sign-off.",
      },
    ],
    testing: {
      summary:
        "The committed backend test report (2026-12-12) records 50 passed and 0 skipped with a SQL Server test database.",
      evidence: [
        "BACKEND_TEST_REPORT.md lists 50 tests across 7 modules covering auth, RBAC, tenant isolation, SQL Server CRUD, Phase 5 AI flows, and MCP.",
        "PRE_DEPLOYMENT_MASTER_AUDIT.md records 50/50 backend tests and 44 security probes (41 pass, 1 real low/medium finding, 2 environment artefacts) at audit time.",
        "The reviewed tree has since grown to 11 test modules with 81 test functions; this portfolio does not assume a newer pass count for those additions.",
      ],
      note:
        "Not re-run while building this portfolio. Reports note that some Phase 5 tests use SQLite in-memory tables, OCR and Groq calls are mocked in end-to-end tests, and SQL Server execution of migration 002 required operator approval.",
    },
    limitations: [
      "Controlled local pilot only, not a production deployment. The pre-deployment audit lists open P0 blockers: production migrations, Redis, real embeddings, a dependency lock, and same-site sessions.",
      "When sentence-transformers is unavailable, embeddings fall back to deterministic 384-d feature hashing. Production mode rejects that fallback and returns 503 instead.",
      "Background extraction runs through in-process FastAPI BackgroundTasks; high-volume OCR would need an external worker queue with dead-letter handling.",
      "The evaluation set is a small synthetic baseline and must be expanded with domain-approved fixtures before sign-off.",
      "Frontend modules pass syntax checks and were exercised live, but the audit notes there is no automated headless-browser suite for every UI flow.",
    ],
    keywords: [
      "multi-tenant",
      "evidence RAG",
      "FastAPI",
      "MCP",
      "OCR",
      "reconciliation",
      "evaluation",
    ],
    resumeHighlights: [
      "Built a multi-tenant evidence-intelligence backend with FastAPI, SQL Server, Redis, RBAC, tenant isolation, and audit trails.",
      "Added document ingestion and OCR, citation-backed evidence RAG, human-reviewed extraction, anomaly detection, and an admin evaluation framework.",
      "Implemented authenticated MCP tools and a LangGraph MCP client with RBAC, revocation, and tenant filtering.",
    ],
  },
  {
    slug: "smarteda",
    index: "04",
    name: "SmartEDA",
    shortName: "SmartEDA",
    tagline:
      "A browser-based automated EDA workspace that profiles datasets, ranks what is worth investigating, and answers questions only from computed statistics.",
    status: "Local analytics tool",
    statusNote:
      "A self-contained Streamlit application verified on bundled sample datasets. No hosted demo is claimed.",
    flagship: false,
    accent: "amber",
    repoUrl: "https://github.com/Maheshmsss/SmartEDA",
    repoName: "Maheshmsss/SmartEDA",
    repoCommit: "ddd7f30",
    repoUpdated: "2026-12-14",
    repoVerifiedAt: VERIFIED_AT,
    summary:
      "Profiles CSV and Excel files, scores quality, ranks useful relationships, checks statistical assumptions, and writes plain-English insights, with an AI analyst grounded in already-computed analysis.",
    overview: [
      "SmartEDA is a Streamlit application for automated exploratory data analysis. A user uploads a CSV or Excel file, or opens a bundled sample dataset, and receives a quality score, ranked relationships, assumption-checked statistical tests, charts, plain-English insights, and exportable reports.",
      "The architecture keeps the analysis engine completely outside Streamlit. Pure functions return dataclasses, which makes the pipeline testable with pandas and lets the AI assistant consume computed results instead of raw data.",
    ],
    problem: {
      statement:
        "Exploratory data analysis is repetitive, and an LLM asked about a dataset it has not actually computed will confidently invent numbers.",
      points: [
        "A 30-column dataset has 435 possible column pairs; exhaustive analysis is noisy and slow.",
        "Automated decisions about types, target columns, and statistical tests are hard to trust without stated reasons.",
        "An AI analyst is only useful if every number it cites was calculated by the analysis engine first.",
      ],
    },
    architectureSummary:
      "Streamlit handles presentation only. A pure-Python engine loads, types, profiles, ranks, tests, and summarizes the dataset; Plotly renders figures; and the AI analyst receives only a compact context built from computed analysis results.",
    architecture: [
      {
        id: "ui",
        label: "Presentation",
        title: "Streamlit views",
        detail:
          "Views handle widgets, navigation, session state, lazy tab computation, and semantic-type overrides while keeping analysis out of the UI layer.",
        tech: ["Streamlit", "Python"],
      },
      {
        id: "engine",
        label: "Engine",
        title: "Pure analysis modules",
        detail:
          "Loader, type detector, profiler, quality, recommendations, univariate, bivariate, multivariate, statistics, and insights return dataclasses and never import Streamlit.",
        tech: ["pandas", "NumPy", "SciPy", "scikit-learn"],
      },
      {
        id: "ranking",
        label: "Ranking",
        title: "Relationships worth a look",
        detail:
          "Candidate pairs are scored by type (Pearson/Spearman, eta²/epsilon², Cramér's V, trend strength), normalized within buckets, boosted for the detected target, and only top pairs reach bivariate analysis.",
        tech: ["Effect sizes", "Target detection"],
      },
      {
        id: "viz",
        label: "Visualization",
        title: "Plotly figures and statistical tests",
        detail:
          "Charts are built as (DataFrame, config) -> Plotly Figure. Statistical tests check assumptions and automatically fall back to non-parametric alternatives.",
        tech: ["Plotly", "Assumption checks"],
      },
      {
        id: "ai",
        label: "AI analyst",
        title: "Grounded in computed analysis only",
        detail:
          "A compact AnalysisContext reads real session results (quality, profiles, relationships, insights, tests, filters) and never sends the raw DataFrame. Providers are instructed to say SmartEDA hasn't calculated that instead of inventing a number.",
        tech: ["OpenAI / Anthropic providers", "AnalysisContext"],
      },
      {
        id: "report",
        label: "Exports",
        title: "Reports generated on demand",
        detail:
          "HTML report, ZIP bundle, and CSV/JSON exports are produced only when requested, keeping interactive use responsive.",
        tech: ["HTML", "ZIP", "CSV / JSON"],
      },
    ],
    cardFlow: ["Profile", "Rank relationships", "Check assumptions", "Grounded AI analyst"],
    features: [
      {
        title: "Automated profiling and quality scoring",
        detail:
          "Missing-value map, outliers, duplicates, semantic type detection with confidence and reasoning, and manual overrides treated as ground truth.",
      },
      {
        title: "Ranked relationships, not exhaustive pairs",
        detail:
          "SmartEDA scores candidate pairs, normalizes within relationship buckets, boosts pairs involving the detected target, and analyzes only the most promising ones.",
      },
      {
        title: "Assumption-checked statistics",
        detail:
          "Recommended tests carry their assumptions and automatically fall back to non-parametric alternatives when needed.",
      },
      {
        title: "Deduplicated, source-attributed insights",
        detail:
          "Insights are generated only from values that were actually computed, ranked, deduplicated, and labeled with their source.",
      },
      {
        title: "Grounded AI Data Analyst",
        detail:
          "A chat view answers questions from SmartEDA's computed analysis context. Without an API key the page reports 'not configured' and the rest of the app keeps working.",
      },
      {
        title: "Reports and sample data",
        detail:
          "HTML report, ZIP bundle, CSV/JSON exports, plus bundled loan and retail datasets with realistic missingness, duplicates, outliers, and planted relationships.",
      },
    ],
    technologies: [
      {
        group: "Data and statistics",
        items: ["Python", "pandas", "NumPy", "SciPy", "scikit-learn"],
      },
      {
        group: "Interface and charts",
        items: ["Streamlit", "Plotly"],
      },
      {
        group: "AI",
        items: [
          "OpenAI provider",
          "Anthropic provider",
          "Computed AnalysisContext",
          "Dataset-fingerprint isolation",
        ],
      },
      {
        group: "Quality",
        items: ["pytest", "ruff", "HTML / ZIP / CSV / JSON exports"],
      },
    ],
    decisions: [
      {
        title: "Separate the engine from the UI",
        detail:
          "Nothing under modules/, visualizations/, or utils/ imports Streamlit. The whole engine is testable with plain pandas, which is why 24 pipeline tests can run without a browser.",
      },
      {
        title: "Rank analysis instead of exhausting it",
        detail:
          "For a 30-column dataset, recommendation scoring reduces 435 candidate pairs to a ranked shortlist, saving time and keeping the user's attention on relationships that matter.",
      },
      {
        title: "Ground the assistant in computed facts",
        detail:
          "The AI context is built from existing analysis results and never includes the raw DataFrame. Chat history resets when the dataset, filters, or fingerprint changes so answers cannot leak across datasets.",
      },
      {
        title: "Never silently apply a decision",
        detail:
          "Detected types, the target column, quality penalties, and statistical fallbacks each state a reason in the interface. Expensive computations are cached and tabs compute lazily.",
      },
    ],
    testing: {
      summary:
        "The repository contains 27 pytest tests: 24 engine/pipeline tests and 3 Streamlit smoke tests.",
      evidence: [
        "Engine tests cover semantic types and overrides, loader validation, numeric statistics, quality scoring, target detection, relationship ranking, bivariate analysis, statistical fallbacks, insight dedupe/sourcing, and report exports.",
        "Smoke tests cover landing-page rendering before a dataset is loaded, report download generation, and rendering every dashboard view.",
        "The README documents `pytest` and `ruff check .` as the development checks.",
      ],
      note:
        "Not re-run while building this portfolio. AI provider calls were not live-verified here; the app reports 'not configured' without provider keys.",
    },
    limitations: [
      "SmartEDA is a local Streamlit application. It does not claim authentication, multi-user isolation, or a hosted public demo.",
      "The AI Data Analyst requires an OpenAI or Anthropic API key and clearly reports when no provider is configured.",
      "Recommendations and statistical fallbacks are heuristics meant to guide exploration; study design still needs human judgment.",
      "AI answers are limited to the compact computed AnalysisContext, so questions requiring statistics SmartEDA has not calculated are intentionally refused.",
    ],
    keywords: [
      "automated EDA",
      "Streamlit",
      "pandas",
      "grounded AI",
      "data quality",
      "statistics",
    ],
    resumeHighlights: [
      "Built a modular automated EDA application with Streamlit, pandas, Plotly, and a pure-Python analysis engine separate from the UI.",
      "Designed relationship ranking, semantic type detection with overrides, assumption-checked tests, and source-attributed insights.",
      "Added a grounded AI Data Analyst that answers only from computed analysis context and resets per dataset fingerprint.",
    ],
  },
];

export const flagshipProject = projects.find((project) => project.flagship)!;

export const otherProjects = projects.filter((project) => !project.flagship);

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export function getNextProject(slug: string): Project {
  const index = projects.findIndex((project) => project.slug === slug);
  return projects[(index + 1) % projects.length];
}
