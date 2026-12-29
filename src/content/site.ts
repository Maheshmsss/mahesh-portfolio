export const siteConfig = {
  name: "Mahesh Chandra Nayak",
  title: "Mahesh Chandra Nayak — AI Engineer | RAG, Agents & Backend Systems",
  shortTitle: "Mahesh Chandra Nayak — AI Engineer",
  description:
    "Portfolio of Mahesh Chandra Nayak, an entry-level AI engineer in Hyderabad building grounded RAG systems, AI agents, MCP tools, and production-oriented backends.",
  keywords: [
    "Mahesh Chandra Nayak",
    "AI Engineer",
    "AI Forward Deployed Engineer",
    "Generative AI",
    "RAG",
    "AI Agents",
    "LangGraph",
    "MCP",
    "FastAPI",
    "Hyderabad",
  ],
  githubUsername: "Maheshmsss",
  repo: "Maheshmsss/mahesh-portfolio",
  twitterHandle: null as string | null,
  locale: "en_IN",
} as const;

export const navItems = [
  { label: "Home", href: "/#top", sectionId: "top" },
  { label: "Projects", href: "/#projects", sectionId: "projects" },
  { label: "About", href: "/#about", sectionId: "about" },
  { label: "Skills", href: "/#skills", sectionId: "skills" },
  { label: "GitHub", href: "/#github", sectionId: "github" },
  { label: "Contact", href: "/#contact", sectionId: "contact" },
] as const;

export const assistantConfig = {
  name: "Mahesh AI Portfolio Assistant",
  launcherText: "Ask about Mahesh's work",
  description: "Answers from verified portfolio data only.",
  intro:
    "Hi, I'm Mahesh's AI portfolio assistant. Ask me about his projects, architecture decisions, skills, or the roles he is targeting. I answer only from verified portfolio information.",
  suggestions: [
    "What projects demonstrate your RAG experience?",
    "Explain the Customer Support Resolution Agent architecture.",
    "How have you used LangGraph and MCP?",
    "What makes your projects production-oriented?",
    "Which AI engineering roles are you targeting?",
    "How can I contact Mahesh?",
  ],
  followUps: {
    rag: [
      "How does the citation check work?",
      "What are the limitations of the RAG work?",
    ],
    architecture: [
      "How are MCP tools secured?",
      "What happens when policy evidence is missing?",
    ],
    agents: [
      "What does the deterministic router do?",
      "How is ProofChain different from the support agent?",
    ],
    production: [
      "What isn't production-ready yet?",
      "What tests are documented in the repositories?",
    ],
    roles: [
      "Which project best shows Forward Deployed Engineer skills?",
      "What are Mahesh's strongest technical areas?",
    ],
    contact: [
      "Where can I review the code?",
      "Which project is the flagship?",
    ],
    general: [
      "Which project is the flagship?",
      "What are the verified project limitations?",
      "How can I contact Mahesh?",
    ],
  },
} as const;

export type FollowUpCategory = keyof typeof assistantConfig.followUps;
