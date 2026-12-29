import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronRight } from "lucide-react";
import type { Project } from "@/content/types";
import { GithubIcon } from "@/components/icons/github-icon";
import { cn } from "@/lib/utils";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article
      className={cn(
        "project-card",
        `project-card--${project.accent}`,
        project.flagship && "project-card--flagship",
      )}
    >
      <div className="project-card-glow" aria-hidden="true" />
      <header className="project-card-top">
        <span className="project-card-index">P.{project.index}</span>
        <span className={cn("status-badge", `status-badge--${project.accent}`)}>
          <span className="status-badge-dot" aria-hidden="true" />
          {project.status}
        </span>
      </header>

      <div className="project-card-body">
        <h3 className="project-card-title">
          <Link href={`/projects/${project.slug}`}>{project.name}</Link>
        </h3>
        <p className="project-card-tagline">{project.tagline}</p>

        <ol className="card-flow" aria-label={`${project.name} workflow`}>
          {project.cardFlow.map((step, index) => (
            <li key={step}>
              <span>{step}</span>
              {index < project.cardFlow.length - 1 && (
                <ChevronRight size={12} aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>

        <ul className="project-card-points">
          {project.features.slice(0, 2).map((feature) => (
            <li key={feature.title}>
              <Check size={14} aria-hidden="true" />
              <span>{feature.title}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="project-card-meta">
        <div className="tag-row" aria-label="Technologies">
          {project.keywords.slice(0, 5).map((keyword) => (
            <span key={keyword} className="tag">
              {keyword}
            </span>
          ))}
        </div>
        <div className="project-card-footer">
          <Link
            href={`/projects/${project.slug}`}
            className="project-card-link"
            aria-label={`Read the ${project.name} case study`}
          >
            Case study
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="project-card-repo"
            aria-label={`${project.name} on GitHub (opens in a new tab)`}
          >
            <GithubIcon size={14} />
            GitHub
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
