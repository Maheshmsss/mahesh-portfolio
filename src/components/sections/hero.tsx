import Link from "next/link";
import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import { profile } from "@/content";
import { AssistantTrigger } from "@/components/assistant/assistant-provider";
import { WorkflowVisual } from "@/components/sections/workflow-visual";

export function Hero() {
  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="hero-glow" aria-hidden="true" />
      <div className="container-wide hero-grid">
        <div className="hero-copy">
          <p className="hero-status animate-rise">
            <span className="status-dot" aria-hidden="true" />
            {profile.availability}
          </p>

          <p className="eyebrow hero-eyebrow animate-rise animate-rise--1">
            {profile.role} / Forward Deployed Engineer
          </p>

          <h1 id="hero-title" className="hero-title animate-rise animate-rise--2">
            I build AI systems that{" "}
            <span className="hero-highlight">
              show their work.
              <svg
                className="hero-signal-line"
                viewBox="0 0 420 18"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M3 12 H120 L134 5 L150 15 L166 7 L180 12 H262 L274 4 L288 15 L300 9 L312 12 H417"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </h1>

          <p className="hero-lead animate-rise animate-rise--3">
            I&apos;m Mahesh, an entry-level AI engineer in Hyderabad. I build
            grounded RAG pipelines, scoped AI agents, and the backends that keep
            their answers honest — then document what works and what doesn&apos;t.
          </p>

          <div className="hero-actions animate-rise animate-rise--4">
            <Link href="/#projects" className="btn btn-primary btn-lg">
              Explore the work
              <ArrowDown size={17} aria-hidden="true" />
            </Link>
            <AssistantTrigger className="btn btn-secondary btn-lg">
              <span className="hero-ask-dot" aria-hidden="true" />
              Ask about Mahesh&apos;s work
              <ArrowUpRight size={16} aria-hidden="true" />
            </AssistantTrigger>
          </div>

          <dl className="hero-facts animate-rise animate-rise--5">
            <div>
              <dt>Based in</dt>
              <dd>
                <MapPin size={14} aria-hidden="true" />
                {profile.location.city}, India
              </dd>
            </div>
            <div>
              <dt>Education</dt>
              <dd>MCA · Fakir Mohan University</dd>
            </div>
            <div>
              <dt>Target roles</dt>
              <dd>AI Engineer · AI Forward Deployed Engineer</dd>
            </div>
          </dl>
        </div>

        <div className="hero-visual animate-rise animate-rise--3">
          <WorkflowVisual />
        </div>
      </div>

      <div className="container-wide hero-ticker animate-rise animate-rise--6">
        <div className="hero-ticker-item">
          <span className="ticker-label">Flagship</span>
          <span className="ticker-value">Customer Support Resolution Agent</span>
        </div>
        <div className="hero-ticker-item">
          <span className="ticker-label">Core stack</span>
          <span className="ticker-value">LangGraph · MCP · Hybrid RAG · FastAPI</span>
        </div>
        <div className="hero-ticker-item">
          <span className="ticker-label">Operating rule</span>
          <span className="ticker-value">Evidence or abstention — never a guess</span>
        </div>
      </div>
    </section>
  );
}
