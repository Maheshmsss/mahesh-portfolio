import type { SkillGroup } from "./types";

/**
 * Skills are evidence-linked, never percentage-scored. Every item maps to work
 * that can be inspected in the four featured public repositories.
 */
export const skillGroups: SkillGroup[] = [
  {
    id: "ai-engineering",
    index: "01",
    title: "AI Engineering",
    summary:
      "Grounded LLM applications, retrieval pipelines, and agentic workflows with explicit guardrails.",
    skills: [
      {
        name: "Generative AI",
        evidence:
          "Applied across four projects: support automation, document accessibility auditing, evidence intelligence, and analytics assistance.",
      },
      {
        name: "LLMs",
        evidence:
          "Groq strict JSON-schema specialists in CSA and ProofChain; OpenAI-compatible providers in Samanta AI and SmartEDA.",
      },
      {
        name: "RAG",
        evidence:
          "Hybrid dense + BM25 retrieval with RRF in CSA; tenant-isolated evidence RAG in ProofChain; guideline lookup in Samanta AI.",
      },
      {
        name: "Agentic RAG",
        evidence:
          "CSA's deterministic router decides when the policy RAG specialist runs, keeping retrieval scoped to policy intents.",
      },
      {
        name: "AI Agents",
        evidence:
          "Order and Policy specialists in CSA with durable LangGraph workflows and ownership-scoped MCP tools.",
      },
      {
        name: "LangChain",
        evidence:
          "LangChain Core StructuredTool bridge for MCP tools inside ProofChain's LangGraph MCP client.",
      },
      {
        name: "LangGraph",
        evidence:
          "Stateful specialist graphs with fenced checkpoints in CSA; MCP client resilience in ProofChain.",
      },
      {
        name: "MCP",
        evidence:
          "Orders and Tickets MCP servers with EdDSA auth and lease fencing in CSA; authenticated FastMCP tools in ProofChain.",
      },
      {
        name: "Prompt Engineering",
        evidence:
          "Server-owned instructions, strict JSON-schema outputs, untrusted-context boundaries, and prompt-injection handling.",
      },
    ],
  },
  {
    id: "backend",
    index: "02",
    title: "Backend",
    summary:
      "APIs designed around validation, identity, ownership, idempotency, and clear failure modes.",
    skills: [
      {
        name: "Python",
        evidence:
          "Primary backend language in all four projects: FastAPI services, workflow workers, RAG pipelines, and the SmartEDA engine.",
      },
      {
        name: "FastAPI",
        evidence:
          "APIs with dependency injection and strict schemas in CSA, Samanta AI, and ProofChain AI.",
      },
      {
        name: "REST APIs",
        evidence:
          "Versioned routes, cursor pagination, idempotency keys, ownership-scoped reads, and Cache-Control: no-store on sensitive responses.",
      },
      {
        name: "Authentication",
        evidence:
          "Argon2id passwords, opaque sessions and CSRF in CSA; HS256 JWT, Redis revocation, refresh rotation, and RBAC in ProofChain.",
      },
      {
        name: "API validation",
        evidence:
          "Pydantic request/response models across the Python projects and Zod schemas on every API route in this portfolio.",
      },
    ],
  },
  {
    id: "ai-evaluation",
    index: "03",
    title: "AI Evaluation",
    summary:
      "Measuring groundedness and reliability without presenting unverified metrics as results.",
    skills: [
      {
        name: "LangSmith",
        evidence:
          "Redaction-aware tracing configuration adapter in ProofChain; optional LangSmith settings in CSA.",
      },
      {
        name: "RAGAS",
        evidence:
          "Ragas-compatible dataset and groundedness adapters with offline deterministic metrics in CSA; RAG evaluator in ProofChain.",
      },
      {
        name: "Evaluation",
        evidence:
          "Small synthetic evaluation sets for extraction, OCR, RAG, and anomalies, with stored admin-only evaluation runs in ProofChain.",
      },
      {
        name: "Observability",
        evidence:
          "Audit events, sanitized logs, processing-run records, and persisted evaluation reports across CSA and ProofChain.",
      },
      {
        name: "Testing",
        evidence:
          "pytest suites and Node tests in the project repositories; Vitest, Testing Library, and Playwright for this portfolio.",
      },
    ],
  },
  {
    id: "infrastructure",
    index: "04",
    title: "Infrastructure",
    summary:
      "Local reproducibility and automation, using deployment tooling only where project files support it.",
    skills: [
      {
        name: "Docker",
        evidence:
          "CSA's local Compose stack (SQL Server, API, worker, MCP servers, refund worker, Nginx); container files in Samanta AI and ProofChain.",
      },
      {
        name: "Azure",
        evidence:
          "Azure Static Web Apps GitHub Actions workflow in Samanta AI. No live Azure deployment URL is confirmed.",
      },
      {
        name: "GitHub Actions",
        evidence:
          "CSA CI workflow for static checks and offline tests; Python CI pipeline in rag-cicd-demo; workflow in Samanta AI.",
      },
      {
        name: "CI/CD",
        evidence:
          "rag-cicd-demo runs pytest on push and pull requests; larger projects include CI definitions and staging Compose configuration.",
      },
    ],
  },
];
