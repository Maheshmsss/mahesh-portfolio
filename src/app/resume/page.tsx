import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, MapPin } from "lucide-react";
import { education, profile, projects, skillGroups } from "@/content";
import { GithubIcon } from "@/components/icons/github-icon";
import { PrintButton } from "@/components/resume/print-button";
import { pageMetadata } from "@/lib/metadata";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "Resume",
  description:
    "Printable resume of Mahesh Chandra Nayak — entry-level AI Engineer and AI Forward Deployed Engineer candidate in Hyderabad.",
  path: "/resume",
});

export default function ResumePage() {
  return (
    <div className="resume-page">
      <div className="container-wide resume-toolbar no-print">
        <Link href="/" className="text-link">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to portfolio
        </Link>
        <div className="resume-toolbar-actions">
          <span>Use Print → Save as PDF for a copy you can share.</span>
          <PrintButton />
        </div>
      </div>

      <article className="resume-paper" aria-labelledby="resume-title">
        <header className="resume-head">
          <div>
            <p className="resume-kicker">Resume · Verified public record</p>
            <h1 id="resume-title">{profile.name}</h1>
            <p className="resume-role">
              {profile.role} · AI Forward Deployed Engineer
            </p>
          </div>
          <div className="resume-contact">
            <span>
              <MapPin size={14} aria-hidden="true" />
              {profile.location.display}
            </span>
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GithubIcon size={14} />
              github.com/{profile.githubHandle}
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </div>
        </header>

        <p className="resume-summary">{profile.summary}</p>

        <section className="resume-section" aria-labelledby="resume-projects">
          <h2 id="resume-projects">Projects</h2>
          <div className="resume-projects">
            {projects.map((project) => (
              <article key={project.slug} className="resume-project">
                <div className="resume-project-head">
                  <h3>
                    {project.name}
                    <span className="resume-project-status">
                      {project.status}
                    </span>
                  </h3>
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {project.repoName}
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                </div>
                <ul>
                  {project.resumeHighlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
                <p className="resume-project-tech">
                  <strong>Stack:</strong>{" "}
                  {project.technologies
                    .flatMap((group) => group.items)
                    .join(" · ")}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div className="resume-two-col">
          <section className="resume-section" aria-labelledby="resume-skills">
            <h2 id="resume-skills">Skills</h2>
            <div className="resume-skill-groups">
              {skillGroups.map((group) => (
                <div key={group.id}>
                  <h3>{group.title}</h3>
                  <p>{group.skills.map((skill) => skill.name).join(" · ")}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="resume-section" aria-labelledby="resume-education">
            <h2 id="resume-education">Education</h2>
            <div className="resume-education-list">
              {education.map((item) => (
                <div key={item.id}>
                  <h3>{item.degree}</h3>
                  <p>
                    {item.institution} · {item.period}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="resume-foot">
          <p>
            <strong>Verification note:</strong> Project claims, test counts, and
            limitations were reviewed against public repositories on{" "}
            {formatDate(projects[0].repoVerifiedAt)} and are recorded in more
            detail in each case study. Repository test suites were not re-run to
            produce this resume. No employment history, certifications, or
            metrics are listed because none are part of the verified portfolio
            data.
          </p>
        </footer>
      </article>
    </div>
  );
}
