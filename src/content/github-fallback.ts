import type { GitHubRepoSnapshot } from "./types";

/**
 * Snapshot captured from the public GitHub REST API on 2026-12-29.
 * Used only when the live API is unavailable or rate-limited, so the GitHub
 * section degrades gracefully instead of rendering an empty state.
 */
export const GITHUB_FALLBACK_CAPTURED_AT = "2026-12-29";

export const githubFallbackRepos: GitHubRepoSnapshot[] = [
  {
    name: "customer-support-resolution-agent",
    htmlUrl:
      "https://github.com/Maheshmsss/customer-support-resolution-agent",
    description:
      "AI-powered customer support resolution using LangGraph, RAG, MCP and Groq",
    language: "Python",
    stars: 0,
    forks: 0,
    updatedAt: "2026-12-25T19:20:24Z",
    archived: false,
    isFeatured: true,
  },
  {
    name: "proofchain-ai",
    htmlUrl: "https://github.com/Maheshmsss/proofchain-ai",
    description: null,
    language: "Python",
    stars: 0,
    forks: 0,
    updatedAt: "2026-12-15T19:42:37Z",
    archived: false,
    isFeatured: true,
  },
  {
    name: "SmartEDA",
    htmlUrl: "https://github.com/Maheshmsss/SmartEDA",
    description: null,
    language: "Python",
    stars: 0,
    forks: 0,
    updatedAt: "2026-12-14T11:11:00Z",
    archived: false,
    isFeatured: true,
  },
  {
    name: "rag-cicd-demo",
    htmlUrl: "https://github.com/Maheshmsss/rag-cicd-demo",
    description: null,
    language: "Python",
    stars: 0,
    forks: 0,
    updatedAt: "2026-12-08T13:58:01Z",
    archived: false,
    isFeatured: false,
  },
  {
    name: "california_house_pred",
    htmlUrl: "https://github.com/Maheshmsss/california_house_pred",
    description: null,
    language: "CSS",
    stars: 0,
    forks: 0,
    updatedAt: "2026-10-09T05:51:15Z",
    archived: false,
    isFeatured: false,
  },
  {
    name: "samanta-ai",
    htmlUrl: "https://github.com/Maheshmsss/samanta-ai",
    description: null,
    language: "Python",
    stars: 0,
    forks: 0,
    updatedAt: "2026-09-19T04:04:03Z",
    archived: false,
    isFeatured: true,
  },
  {
    name: "Superstore-Sales-Analysis",
    htmlUrl: "https://github.com/Maheshmsss/Superstore-Sales-Analysis",
    description: "Retail Sales Analysis using Python, SQL Server and Power BI",
    language: "Jupyter Notebook",
    stars: 0,
    forks: 0,
    updatedAt: "2026-08-08T18:41:20Z",
    archived: false,
    isFeatured: false,
  },
  {
    name: "Maheshmsss",
    htmlUrl: "https://github.com/Maheshmsss/Maheshmsss",
    description: "Aspiring Data Analyst | Python | SQL | Power BI | Excel",
    language: null,
    stars: 0,
    forks: 0,
    updatedAt: "2026-08-03T08:13:50Z",
    archived: false,
    isFeatured: false,
  },
  {
    name: "HR-Employee-Attrition-Analysis",
    htmlUrl: "https://github.com/Maheshmsss/HR-Employee-Attrition-Analysis",
    description:
      "End-to-End HR Analytics Dashboard using Python, SQL, and Power BI",
    language: "Jupyter Notebook",
    stars: 0,
    forks: 0,
    updatedAt: "2026-07-21T19:40:54Z",
    archived: false,
    isFeatured: false,
  },
  {
    name: "CODSOFT",
    htmlUrl: "https://github.com/Maheshmsss/CODSOFT",
    description: "web development internship(Level1-Task 1,2,3)",
    language: "HTML",
    stars: 0,
    forks: 0,
    updatedAt: "2025-07-19T15:23:25Z",
    archived: false,
    isFeatured: false,
  },
];

export const githubFallbackProfile = {
  login: "Maheshmsss",
  htmlUrl: "https://github.com/Maheshmsss",
  bio: null as string | null,
  publicRepos: 10,
  followers: 0,
};
