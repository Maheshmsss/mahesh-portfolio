import Link from "next/link";
import { ArrowUpRight, FileText, Mail } from "lucide-react";
import { navItems, profile } from "@/content";
import { BrandMark } from "@/components/brand-mark";
import { GithubIcon } from "@/components/icons/github-icon";
import { LinkedinIcon } from "@/components/icons/linkedin-icon";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container-wide footer-grid">
        <div className="footer-brand">
          <Link href="/" className="brand">
            <BrandMark size={38} />
            <span className="brand-copy">
              <span className="brand-name">{profile.name}</span>
              <span className="brand-role">AI Engineer · Hyderabad</span>
            </span>
            <span className="sr-only">— home</span>
          </Link>
          <p>
            Grounded RAG systems, scoped AI agents, and backends that say what
            they can and cannot do.
          </p>
          <span className="status-pill">
            <span className="status-dot" aria-hidden="true" />
            {profile.availability}
          </span>
        </div>

        <nav className="footer-column" aria-label="Footer navigation">
          <h2>Navigate</h2>
          <ul>
            {navItems.map((item) => (
              <li key={item.sectionId}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
            <li>
              <Link href="/projects">All projects</Link>
            </li>
          </ul>
        </nav>

        <div className="footer-column">
          <h2>Review</h2>
          <ul>
            <li>
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
                <GithubIcon size={15} />
                GitHub · {profile.githubHandle}
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </li>
            <li>
              <Link href="/resume">
                <FileText size={15} aria-hidden="true" />
                Resume
              </Link>
            </li>
            <li>
              <Link href="/#contact">
                <Mail size={15} aria-hidden="true" />
                Contact form
              </Link>
            </li>
            {profile.publicEmail && (
              <li>
                <a href={`mailto:${profile.publicEmail}`}>
                  <Mail size={15} aria-hidden="true" />
                  {profile.publicEmail}
                </a>
              </li>
            )}
            {profile.linkedinUrl && (
              <li>
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <LinkedinIcon size={15} />
                  LinkedIn
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="container-wide footer-bottom">
        <p>
          © {year} {profile.name}. Built with evidence, not adjectives.
        </p>
        <div className="footer-bottom-links">
          <span className="footer-stack">Next.js · AI SDK · Tailwind CSS · Motion</span>
          <Link href="/privacy">Privacy policy</Link>
        </div>
      </div>
    </footer>
  );
}
