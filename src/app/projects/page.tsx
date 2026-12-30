import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { projects } from "@/content";
import { GithubIcon } from "@/components/icons/github-icon";
import { ProjectCard } from "@/components/projects/project-card";
import { pageMetadata } from "@/lib/metadata";
import { absoluteUrl } from "@/lib/site-url";

export const metadata: Metadata = pageMetadata({
  title: "Projects",
  description:
    "Four public AI engineering projects by Mahesh Chandra Nayak: a flagship support resolution agent, an accessibility gap auditor, a controlled evidence-intelligence pilot, and an automated EDA workspace.",
  path: "/projects",
});

export default function ProjectsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Projects by Mahesh Chandra Nayak",
    url: absoluteUrl("/projects"),
    mainEntity: projects.map((project) => ({
      "@type": "SoftwareSourceCode",
      name: project.name,
      description: project.summary,
      codeRepository: project.repoUrl,
      url: absoluteUrl(`/projects/${project.slug}`),
      programmingLanguage: "Python",
    })),
  };

  return (
    <div className="listing-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <header className="listing-hero">
        <div className="listing-glow" aria-hidden="true" />
        <div className="container-wide">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Projects</span>
          </nav>
          <p className="eyebrow">
            <span className="eyebrow-index">INDEX</span>
            <span className="eyebrow-separator" aria-hidden="true">
              /
            </span>
            Project library
          </p>
          <h1 className="listing-title">
            Four systems.
            <br />
            <span className="text-amber">Four different kinds of proof.</span>
          </h1>
          <p className="listing-lead">
            A flagship built for durable, evidence-gated support work; a
            prototype that keeps AI assistive; a controlled pilot with explicit
            production blockers; and a local analytics tool with a grounded
            analyst. Each case study separates what was verified from what is
            still out of scope.
          </p>
          <div className="listing-meta">
            <span>{projects.length} public repositories reviewed</span>
            <span aria-hidden="true">·</span>
            <span>Flagship: Customer Support Resolution Agent</span>
            <span aria-hidden="true">·</span>
            <a href="https://github.com/Maheshmsss" target="_blank" rel="noopener noreferrer">
              <GithubIcon size={14} />
              github.com/Maheshmsss
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <section className="section listing-section" aria-labelledby="all-projects-heading">
        <div className="container-wide">
          {/* Keeps the outline sequential: h1 -> h2 -> card h3. */}
          <h2 id="all-projects-heading" className="sr-only">
            All projects
          </h2>
          <div className="projects-grid projects-grid--index">
            {projects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
          <div className="listing-back">
            <Link href="/" className="text-link">
              <ArrowLeft size={15} aria-hidden="true" />
              Back to the portfolio
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
