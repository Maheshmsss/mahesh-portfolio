import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  GitCommitHorizontal,
  RefreshCw,
} from "lucide-react";
import {
  flagshipProject,
  otherProjects,
  projects,
} from "@/content";
import { GithubIcon } from "@/components/icons/github-icon";
import { FlagshipVisual } from "@/components/projects/flagship-visual";
import { ProjectCard } from "@/components/projects/project-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { formatDate } from "@/lib/utils";

export function Projects() {
  const flagship = flagshipProject;

  return (
    <section
      id="projects"
      className="section section--tint"
      aria-labelledby="projects-heading"
    >
      <div className="container-wide">
        <SectionHeading
          index="02"
          label="Selected work"
          title={
            <span id="projects-heading">
              Four systems.
              <br />
              Every claim traceable.
            </span>
          }
          description={
            <div className="section-heading-actions">
              <p>
                Each project below is public, documented, and honest about its
                scope — from a locally verified flagship to a controlled pilot.
                Descriptions are drawn from the repositories, not from a pitch
                deck.
              </p>
              <Link href="/projects" className="text-link">
                Compare all projects
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          }
        />

        <article className="flagship-card" aria-labelledby="flagship-title">
          <div className="flagship-visual-wrap">
            <FlagshipVisual />
          </div>

          <div className="flagship-content">
            <div className="flagship-meta-row">
              <span className="flagship-label">
                <span className="flagship-label-pulse" aria-hidden="true" />
                Flagship project · P.{flagship.index}
              </span>
              <span className="flagship-scope">
                <Check size={13} aria-hidden="true" />
                Locally verified
              </span>
            </div>

            <h3 id="flagship-title" className="flagship-title">
              <Link href={`/projects/${flagship.slug}`}>{flagship.name}</Link>
            </h3>
            <p className="flagship-tagline">{flagship.tagline}</p>

            <div className="flagship-facts">
              {flagship.features.slice(0, 3).map((feature) => (
                <div key={feature.title} className="flagship-fact">
                  <Check size={15} aria-hidden="true" />
                  <div>
                    <strong>{feature.title}</strong>
                    <p>{feature.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="tag-row flagship-tags" aria-label="Core technologies">
              {[
                "LangGraph",
                "MCP",
                "Hybrid RAG",
                "FastAPI",
                "SQL Server",
                "Human-in-the-loop",
              ].map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>

            <div className="flagship-footer">
              <div className="flagship-actions">
                <Link
                  href={`/projects/${flagship.slug}`}
                  className="btn btn-primary"
                >
                  Read the case study
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a
                  href={flagship.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <GithubIcon size={15} />
                  View repository
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
              <p className="flagship-repo-meta">
                <GitCommitHorizontal size={14} aria-hidden="true" />
                commit {flagship.repoCommit}
                <span aria-hidden="true">·</span>
                <RefreshCw size={13} aria-hidden="true" />
                updated {formatDate(flagship.repoUpdated)}
              </p>
            </div>
          </div>
        </article>

        <div className="projects-grid">
          {otherProjects.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>

        <p className="projects-footnote">
          <span className="mono-tag">VERIFICATION NOTE</span>
          Project claims were reviewed against the public repositories on{" "}
          {formatDate(projects[0].repoVerifiedAt)}. Repository test counts are
          quoted from committed reports and were not re-run to build this site.
          None of these projects claims a hosted production deployment.
        </p>
      </div>
    </section>
  );
}
