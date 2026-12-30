import type { EducationItem } from "./types";

/**
 * Public identity and contact details.
 *
 * Contact links are configured once here and consumed by the contact section,
 * footer, structured data, and assistant context. Update only this module when
 * an address or profile URL changes.
 */
export const profile = {
  name: "Mahesh Chandra Nayak",
  shortName: "Mahesh",
  initials: "MN",
  role: "Entry-Level AI Engineer",
  targetRoles: ["AI Engineer", "AI Forward Deployed Engineer"],
  careerStage: "Fresher / entry-level",
  headline: "I build AI systems that show their work.",
  description:
    "Building intelligent applications with Generative AI, LLMs, RAG, AI Agents, and modern backend engineering.",
  location: {
    city: "Hyderabad",
    region: "Telangana",
    country: "India",
    display: "Hyderabad, Telangana, India",
  },
  availability: "Open to entry-level AI engineering roles",
  githubUrl: "https://github.com/Maheshmsss",
  githubHandle: "Maheshmsss",
  /** Public LinkedIn profile URL; set to null to hide every LinkedIn link. */
  linkedinUrl:
    "https://www.linkedin.com/in/mahesh-chandra-nayak-9a4355376/" as string | null,
  /** Public email address; set to null to hide every email link. */
  publicEmail: "maheshchnayak24@gmail.com" as string | null,
  /** Never publish a personal phone number without explicit approval. */
  phone: null,
  summary:
    "Entry-level AI engineer with an MCA background (Fakir Mohan University, 2024–2026) and project work in Generative AI, RAG, agentic workflows, and backend engineering. Builds systems where model output is constrained by retrieval, deterministic guardrails, evaluation, and human review.",
  about: [
    "I am building my career as an AI engineer from Hyderabad, with a focus on Generative AI, AI application engineering, and the backend systems that make model output dependable. My MCA at Fakir Mohan University (2024–2026) follows a BSc in Botany from Utkal University (2020–2023).",
    "Across four featured public repositories, I have practiced the full path from a model call to a working system: retrieval that grounds answers, agents that route work to scoped tools, deterministic checks around money and scoring, and evaluation that states what was actually tested. I am looking for an entry-level AI Engineer or AI Forward Deployed Engineer role where I can keep building production-oriented AI systems and learn from experienced engineers.",
  ],
  focusAreas: [
    {
      title: "Generative AI",
      detail:
        "Structured LLM outputs for analysis, summarization, extraction, and support decisions.",
    },
    {
      title: "AI application engineering",
      detail:
        "End-to-end products that connect interfaces, APIs, data stores, and model providers.",
    },
    {
      title: "Retrieval-Augmented Generation",
      detail:
        "Hybrid retrieval, citation verification, and abstractions that refuse to answer without evidence.",
    },
    {
      title: "Agentic workflows",
      detail:
        "Specialist routing, durable graph execution, and MCP tools with scoped authorization.",
    },
    {
      title: "Backend API development",
      detail:
        "FastAPI services with validation, ownership checks, idempotency, and audit trails.",
    },
    {
      title: "Production-oriented AI systems",
      detail:
        "Guardrails, evaluation, observability, containerized local stacks, and honest limitations.",
    },
  ],
  principles: [
    {
      title: "Ground the model",
      detail:
        "Answers should trace back to retrieved evidence or computed facts, not model memory.",
    },
    {
      title: "Keep critical logic deterministic",
      detail:
        "Scoring, refund math, routing, and approvals stay in code or with a human, not in a prompt.",
    },
    {
      title: "State the limits",
      detail:
        "If evidence is missing or a capability is unverified, the system should abstain or say so.",
    },
  ],
} as const;

/** Human-readable LinkedIn path derived from the single configured URL. */
export const linkedinDisplay = profile.linkedinUrl
  ? profile.linkedinUrl
      .replace(/^https?:\/\/(?:www\.)?/i, "")
      .replace(/\/+$/, "")
  : null;

export const education: EducationItem[] = [
  {
    id: "mca",
    degree: "Master of Computer Applications (MCA)",
    institution: "Fakir Mohan University",
    period: "2024 – 2026",
    level: "Postgraduate",
    note: "Computer applications and software systems.",
  },
  {
    id: "bsc",
    degree: "Bachelor of Science (BSc) in Botany",
    institution: "Utkal University",
    period: "2020 – 2023",
    level: "Undergraduate",
    note: "Undergraduate science foundation.",
  },
];
