export type ProjectAccent = "amber" | "mint";

export type ProjectStatus =
  | "Flagship project"
  | "AI for Sustainability prototype"
  | "Controlled local pilot"
  | "Local analytics tool";

export interface ProjectArchitectureStage {
  id: string;
  label: string;
  title: string;
  detail: string;
  tech: string[];
}

export interface ProjectFeature {
  title: string;
  detail: string;
}

export interface ProjectDecision {
  title: string;
  detail: string;
}

export interface ProjectTesting {
  summary: string;
  evidence: string[];
  note: string;
}

export interface ProjectTechGroup {
  group: string;
  items: string[];
}

export interface Project {
  slug: string;
  index: string;
  name: string;
  shortName: string;
  tagline: string;
  status: ProjectStatus;
  statusNote: string;
  flagship: boolean;
  accent: ProjectAccent;
  repoUrl: string;
  repoName: string;
  repoCommit: string;
  repoUpdated: string;
  repoVerifiedAt: string;
  summary: string;
  overview: string[];
  problem: {
    statement: string;
    points: string[];
  };
  architectureSummary: string;
  architecture: ProjectArchitectureStage[];
  cardFlow: string[];
  features: ProjectFeature[];
  technologies: ProjectTechGroup[];
  decisions: ProjectDecision[];
  testing: ProjectTesting;
  limitations: string[];
  keywords: string[];
  resumeHighlights: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  level: "Postgraduate" | "Undergraduate";
  note: string;
}

export interface Skill {
  name: string;
  evidence: string;
}

export interface SkillGroup {
  id: string;
  index: string;
  title: string;
  summary: string;
  skills: Skill[];
}

export interface GitHubRepoSnapshot {
  name: string;
  htmlUrl: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  updatedAt: string;
  archived: boolean;
  isFeatured: boolean;
}

export interface GitHubEventSummary {
  id: string;
  repoName: string;
  summary: string;
  createdAt: string;
}
