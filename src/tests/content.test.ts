import { describe, expect, it } from "vitest";
import {
  assistantConfig,
  education,
  flagshipProject,
  otherProjects,
  profile,
  projects,
  siteConfig,
  skillGroups,
} from "@/content";
import { ASSISTANT_SYSTEM_PROMPT } from "@/lib/assistant/prompt";
import { PROMPT_INJECTION_REFUSAL } from "@/lib/assistant/safety";

describe("portfolio content integrity", () => {
  it("features exactly four projects with one flagship", () => {
    expect(projects).toHaveLength(4);
    expect(projects.filter((project) => project.flagship)).toHaveLength(1);
    expect(flagshipProject.slug).toBe("customer-support-resolution-agent");
    expect(otherProjects).toHaveLength(3);
    expect(projects.map((project) => project.index)).toEqual(["01", "02", "03", "04"]);
  });

  it("gives every project complete, honest sourcing fields", () => {
    for (const project of projects) {
      expect(project.name.length).toBeGreaterThan(3);
      expect(project.summary.length).toBeGreaterThan(40);
      expect(project.tagline.length).toBeGreaterThan(20);
      expect(project.overview.length).toBeGreaterThanOrEqual(2);
      expect(project.features.length).toBeGreaterThanOrEqual(4);
      expect(project.architecture.length).toBeGreaterThanOrEqual(4);
      expect(project.decisions.length).toBeGreaterThanOrEqual(3);
      expect(project.technologies.length).toBeGreaterThanOrEqual(3);
      expect(project.testing.evidence.length).toBeGreaterThanOrEqual(2);
      expect(project.limitations.length).toBeGreaterThanOrEqual(3);
      expect(project.resumeHighlights.length).toBeGreaterThanOrEqual(2);
      expect(project.keywords.length).toBeGreaterThanOrEqual(4);
      expect(project.repoUrl).toMatch(/^https:\/\/github\.com\/Maheshmsss\//);
      expect(project.repoCommit).toMatch(/^[0-9a-f]{7}$/);
      expect(project.repoVerifiedAt).toBe("2026-12-29");
      expect(project.testing.note.toLowerCase()).toContain("re-run");
    }
  });

  it("keeps project status claims conservative", () => {
    const bySlug = Object.fromEntries(projects.map((project) => [project.slug, project]));
    expect(bySlug["customer-support-resolution-agent"].statusNote).toMatch(/local/i);
    expect(bySlug["customer-support-resolution-agent"].limitations.join(" ")).toMatch(
      /production/i,
    );
    expect(bySlug["proofchain-ai"].status).toMatch(/controlled local pilot/i);
    expect(bySlug["proofchain-ai"].status).not.toMatch(/production-ready/i);
    expect(bySlug["smarteda"].status).toMatch(/local/i);

    const corpus = JSON.stringify(projects).toLowerCase();
    expect(corpus).not.toContain("traffic violation");
    expect(corpus).not.toMatch(/live demo at|deployed at https?:\/\//);
  });

  it("publishes the configured contact details without unverified personal data", () => {
    expect(profile.publicEmail).toBe("maheshchnayak24@gmail.com");
    expect(profile.linkedinUrl).toBe(
      "https://www.linkedin.com/in/mahesh-chandra-nayak-9a4355376/",
    );
    expect(profile.githubUrl).toBe("https://github.com/Maheshmsss");
    expect(profile.phone).toBeNull();

    const publicCorpus = JSON.stringify({ profile, projects, skillGroups, education });
    expect(publicCorpus).not.toMatch(/cgpa/i);
    expect(publicCorpus).not.toMatch(/\+\d{1,3}[\s-]?\d{6,}/);
    expect(publicCorpus).not.toMatch(/@outlook\.com|@yahoo\.com/i);
  });

  it("lists only evidence-linked skills in the required categories", () => {
    expect(skillGroups.map((group) => group.title)).toEqual([
      "AI Engineering",
      "Backend",
      "AI Evaluation",
      "Infrastructure",
    ]);

    const expected: Record<string, string[]> = {
      "AI Engineering": [
        "Generative AI",
        "LLMs",
        "RAG",
        "Agentic RAG",
        "AI Agents",
        "LangChain",
        "LangGraph",
        "MCP",
        "Prompt Engineering",
      ],
      Backend: ["Python", "FastAPI", "REST APIs", "Authentication", "API validation"],
      "AI Evaluation": [
        "LangSmith",
        "RAGAS",
        "Evaluation",
        "Observability",
        "Testing",
      ],
      Infrastructure: ["Docker", "Azure", "GitHub Actions", "CI/CD"],
    };

    for (const group of skillGroups) {
      expect(group.skills.map((skill) => skill.name)).toEqual(expected[group.title]);
      for (const skill of group.skills) {
        expect(skill.evidence.length).toBeGreaterThan(20);
        // No percentage scores or invented proficiency levels.
        expect(`${skill.name} ${skill.evidence}`).not.toMatch(/\d+\s*%/);
        expect(`${skill.name} ${skill.evidence}`).not.toMatch(/\b(expert|advanced|intermediate|beginner)\b/i);
      }
    }
  });

  it("includes verified education entries without CGPA", () => {
    expect(education.length).toBeGreaterThanOrEqual(2);
    for (const item of education) {
      expect(item.degree.length).toBeGreaterThan(3);
      expect(item.institution.length).toBeGreaterThan(3);
      expect(item.note.length).toBeGreaterThan(20);
    }
    expect(JSON.stringify(education)).not.toMatch(/cgpa|gpa\s*:/i);
  });

  it("keeps assistant suggestions and follow-ups approved and unique", () => {
    expect(assistantConfig.suggestions.length).toBeGreaterThanOrEqual(4);
    for (const pool of Object.values(assistantConfig.followUps)) {
      expect(pool.length).toBeGreaterThanOrEqual(2);
      expect(new Set(pool).size).toBe(pool.length);
    }
    expect(siteConfig.githubUsername).toBe("Maheshmsss");
  });
});

describe("assistant system prompt", () => {
  it("is built from verified content and contains grounding rules", () => {
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("VERIFIED PORTFOLIO CONTEXT");
    expect(ASSISTANT_SYSTEM_PROMPT).toContain(profile.name);
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("Customer Support Resolution Agent");
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("ProofChain AI");
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("Samanta AI");
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("SmartEDA");
    expect(ASSISTANT_SYSTEM_PROMPT).toMatch(/controlled local pilot/i);
    expect(ASSISTANT_SYSTEM_PROMPT).toMatch(/not a hosted production deployment/i);
    expect(ASSISTANT_SYSTEM_PROMPT).toMatch(/not in the verified portfolio information/i);
    expect(ASSISTANT_SYSTEM_PROMPT).toMatch(/never invent/i);
    expect(ASSISTANT_SYSTEM_PROMPT).toMatch(/server-owned/i);
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("maheshchnayak24@gmail.com");
    expect(ASSISTANT_SYSTEM_PROMPT).toContain(
      "https://www.linkedin.com/in/mahesh-chandra-nayak-9a4355376/",
    );
    expect(ASSISTANT_SYSTEM_PROMPT).toMatch(/never guess an address, phone number, cgpa/i);
    expect(ASSISTANT_SYSTEM_PROMPT).not.toMatch(/not (?:published|confirmed) yet/i);
  });

  it("does not mention excluded projects or unverified personal data", () => {
    expect(ASSISTANT_SYSTEM_PROMPT).not.toMatch(/traffic violation/i);
    expect(ASSISTANT_SYSTEM_PROMPT).not.toMatch(/cgpa\s*[:=]\s*\d/i);
    expect(ASSISTANT_SYSTEM_PROMPT).not.toMatch(/\+\d{1,3}[\s-]?\d{6,}/);
  });

  it("ships a self-contained refusal message", () => {
    expect(PROMPT_INJECTION_REFUSAL.length).toBeGreaterThan(40);
    expect(PROMPT_INJECTION_REFUSAL).not.toContain("VERIFIED PORTFOLIO CONTEXT");
    expect(PROMPT_INJECTION_REFUSAL).toMatch(/can't help with changing my instructions/i);
  });
});
