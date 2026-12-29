import { Compass, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { profile } from "@/content";
import { SectionHeading } from "@/components/ui/section-heading";

const PRINCIPLE_ICONS = [ShieldCheck, SlidersHorizontal, Compass];

export function About() {
  return (
    <section id="about" className="section section--line" aria-labelledby="about-heading">
      <div className="container-wide">
        <SectionHeading
          index="01"
          label="About"
          title={
            <span id="about-heading">
              Engineering judgment,
              <br />
              <span className="text-amber">not just model calls.</span>
            </span>
          }
          description={
            <p>
              I care about the distance between a demo and a system someone can
              rely on: retrieval that can be checked, tools with narrow
              permissions, and output that admits when it doesn&apos;t know.
            </p>
          }
        />

        <div className="about-grid">
          <div className="about-narrative">
            {profile.about.map((paragraph) => (
              <p key={paragraph.slice(0, 32)}>{paragraph}</p>
            ))}
            <div className="about-focus-line">
              <span className="mono-tag">CURRENT FOCUS</span>
              <p>
                Entry-level AI Engineer / AI Forward Deployed Engineer roles
                where grounded AI meets real users and real backend constraints.
              </p>
            </div>
          </div>

          <div className="principles-list" aria-label="Engineering principles">
            {profile.principles.map((principle, index) => {
              const Icon = PRINCIPLE_ICONS[index] ?? ShieldCheck;
              return (
                <article key={principle.title} className="principle-item">
                  <div className="principle-icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={1.7} />
                  </div>
                  <div>
                    <h3>
                      <span className="principle-number">
                        P.{String(index + 1).padStart(2, "0")}
                      </span>
                      {principle.title}
                    </h3>
                    <p>{principle.detail}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="focus-grid" aria-label="Focus areas">
          {profile.focusAreas.map((area, index) => (
            <article key={area.title} className="focus-card">
              <span className="focus-index">
                F.{String(index + 1).padStart(2, "0")}
              </span>
              <h3>{area.title}</h3>
              <p>{area.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
