import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleAlert,
  Info,
  ListChecks,
  ShieldCheck,
} from "lucide-react";
import {
  getNextProject,
  getProjectBySlug,
  profile,
  projects,
} from "@/content";
import { GithubIcon } from "@/components/icons/github-icon";
import { ArchitectureBlueprint } from "@/components/projects/architecture-blueprint";
import { InlineCodeText } from "@/components/ui/inline-code-text";
import { pageMetadata } from "@/lib/metadata";
import { absoluteUrl } from "@/lib/site-url";
import { cn, formatDate } from "@/lib/utils";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };

  return pageMetadata({
    title: project.name,
    description: project.summary,
    path: `/projects/${project.slug}`,
    keywords: [...project.keywords],
  });
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const nextProject = getNextProject(project.slug);
  const pageUrl = absoluteUrl(`/projects/${project.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        "@id": `${pageUrl}#software`,
        name: project.name,
        description: project.summary,
        url: pageUrl,
        codeRepository: project.repoUrl,
        author: {
          "@type": "Person",
          name: profile.name,
          url: absoluteUrl("/"),
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Projects",
            item: absoluteUrl("/projects"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.name,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <article className="case-study" aria-labelledby="case-title">
      <header className="case-hero">
        <div className="case-hero-glow" aria-hidden="true" />
        <div className="container-wide">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/projects">Projects</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{project.shortName}</span>
          </nav>

          <div className="case-hero-grid">
            <div className="case-hero-copy">
              <div className="case-badges">
                <span
                  className={cn(
                    "status-badge",
                    `status-badge--${project.accent}`,
                  )}
                >
                  <span className="status-badge-dot" aria-hidden="true" />
                  {project.status}
                </span>
                {project.flagship && (
                  <span className="flagship-inline">
                    <ShieldCheck size={13} aria-hidden="true" />
                    Flagship
                  </span>
                )}
                <span className="case-index">P.{project.index}</span>
              </div>

              <h1 id="case-title" className="case-title">
                {project.name}
              </h1>
              <p className="case-tagline">{project.tagline}</p>

              <div className="case-hero-actions">
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  <GithubIcon size={16} />
                  View repository
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <Link href="/#contact" className="btn btn-secondary">
                  Discuss this work
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <aside className="case-glance" aria-label="Project at a glance">
              <p className="case-glance-title">
                <span className="status-dot" aria-hidden="true" />
                At a glance
              </p>
              <dl>
                <div>
                  <dt>Status</dt>
                  <dd>{project.status}</dd>
                </div>
                <div>
                  <dt>Verified scope</dt>
                  <dd>{project.statusNote}</dd>
                </div>
                <div>
                  <dt>Repository</dt>
                  <dd>
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {project.repoName}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </dd>
                </div>
                {/* Direct children of the <dl> so the description list stays
                    valid (wrapper elements may only sit directly inside <dl>). */}
                <div className="case-glance-pair">
                  <dt>Reviewed commit</dt>
                  <dd>
                    <code className="inline-code">{project.repoCommit}</code>
                  </dd>
                </div>
                <div className="case-glance-pair">
                  <dt>Repo updated</dt>
                  <dd>{formatDate(project.repoUpdated)}</dd>
                </div>
                <div>
                  <dt>Claims reviewed</dt>
                  <dd>{formatDate(project.repoVerifiedAt)}</dd>
                </div>
              </dl>
            </aside>
          </div>
        </div>
      </header>

      <div className="container-wide case-body">
        <section className="case-section" aria-labelledby="case-overview">
          <div className="case-section-label">
            <span className="case-section-num">01</span>
            <h2 id="case-overview">Overview</h2>
          </div>
          <div className="case-overview-grid">
            <div className="case-prose">
              {project.overview.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            <aside className="case-problem">
              <p className="mono-tag">THE PROBLEM</p>
              <p className="case-problem-statement">{project.problem.statement}</p>
              <ul>
                {project.problem.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </aside>
          </div>
        </section>

        <section className="case-section" aria-labelledby="case-architecture">
          <div className="case-section-label">
            <span className="case-section-num">02</span>
            <h2 id="case-architecture">Architecture blueprint</h2>
          </div>
          <p className="case-lead">{project.architectureSummary}</p>
          <ArchitectureBlueprint
            stages={project.architecture}
            flow={project.cardFlow}
          />
        </section>

        <section className="case-section" aria-labelledby="case-features">
          <div className="case-section-label">
            <span className="case-section-num">03</span>
            <h2 id="case-features">What it does</h2>
          </div>
          <div className="case-features-grid">
            {project.features.map((feature, index) => (
              <article key={feature.title} className="case-feature">
                <span className="case-feature-num">
                  F.{String(index + 1).padStart(2, "0")}
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="case-section" aria-labelledby="case-decisions">
          <div className="case-section-label">
            <span className="case-section-num">04</span>
            <h2 id="case-decisions">Engineering decisions</h2>
          </div>
          <div className="case-two-col">
            <ol className="case-decisions">
              {project.decisions.map((decision, index) => (
                <li key={decision.title}>
                  <span className="case-decision-num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{decision.title}</h3>
                    <p>{decision.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            <aside className="tech-stack-card" aria-label="Technology stack">
              <p className="mono-tag">STACK</p>
              <h3>Built with</h3>
              {project.technologies.map((group) => (
                <div key={group.group} className="tech-stack-group">
                  <p>{group.group}</p>
                  <div className="tag-row">
                    {group.items.map((item) => (
                      <span key={item} className="tag">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              <div className="tech-stack-keywords">
                <p className="mono-tag">FOCUS AREAS</p>
                <div className="tag-row">
                  {project.keywords.map((keyword) => (
                    <span key={keyword} className="tag tag--accent">
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section className="case-section" aria-labelledby="case-testing">
          <div className="case-section-label">
            <span className="case-section-num">05</span>
            <h2 id="case-testing">Testing &amp; evidence</h2>
          </div>
          <div className="testing-panel">
            <div className="testing-head">
              <span className="testing-icon" aria-hidden="true">
                <ListChecks size={20} />
              </span>
              <div>
                <p className="mono-tag">RECORDED IN THE REPOSITORY</p>
                <h3>{project.testing.summary}</h3>
              </div>
            </div>
            <ul className="testing-list">
              {project.testing.evidence.map((item) => (
                <li key={item}>
                  <Check size={15} aria-hidden="true" />
                  <span>
                    <InlineCodeText text={item} />
                  </span>
                </li>
              ))}
            </ul>
            <div className="testing-note">
              <Info size={16} aria-hidden="true" />
              <p>{project.testing.note}</p>
            </div>
          </div>
        </section>

        <section className="case-section" aria-labelledby="case-limitations">
          <div className="case-section-label">
            <span className="case-section-num">06</span>
            <h2 id="case-limitations">Limitations &amp; scope</h2>
          </div>
          <div className="limitations-panel">
            <div className="limitations-head">
              <CircleAlert size={20} aria-hidden="true" />
              <p>What this project does not claim</p>
            </div>
            <ul>
              {project.limitations.map((limitation) => (
                <li key={limitation}>{limitation}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <footer className="case-next">
        <div className="container-wide">
          <div className="case-next-row">
            <Link href="/projects" className="text-link">
              <ArrowLeft size={15} aria-hidden="true" />
              All projects
            </Link>
            <Link
              href={`/projects/${nextProject.slug}`}
              className="case-next-card"
            >
              <span>
                <small>Next case study · P.{nextProject.index}</small>
                <strong>{nextProject.name}</strong>
              </span>
              <ArrowRight size={22} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </footer>
      </article>
    </>
  );
}
