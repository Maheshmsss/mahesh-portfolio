import { Info } from "lucide-react";
import { skillGroups } from "@/content";
import { SectionHeading } from "@/components/ui/section-heading";

export function Skills() {
  return (
    <section id="skills" className="section section--line" aria-labelledby="skills-heading">
      <div className="container-wide skills-layout">
        <div className="skills-intro">
          <SectionHeading
            index="03"
            label="Skills"
            title={
              <span id="skills-heading">
                Evidence-linked.
                <br />
                <span className="text-amber">Never percentage-scored.</span>
              </span>
            }
          />
          <p className="skills-lead">
            A skill belongs here only when a public repository shows it in use.
            No progress bars, no invented proficiency levels — just the category,
            the tool, and where the evidence lives.
          </p>
          <div className="skills-note">
            <Info size={16} aria-hidden="true" />
            <p>
              Categories follow the work itself: AI engineering, backend
              fundamentals, AI evaluation, and infrastructure. Deployment tooling
              is listed only where project files support it.
            </p>
          </div>
        </div>

        <div className="skills-groups">
          {skillGroups.map((group) => (
            <article
              key={group.id}
              className="skill-group"
              aria-labelledby={`skill-group-${group.id}`}
            >
              <header className="skill-group-head">
                <span className="skill-group-index">S.{group.index}</span>
                <div>
                  <h3 id={`skill-group-${group.id}`}>{group.title}</h3>
                  <p>{group.summary}</p>
                </div>
              </header>
              <ul className="skill-list">
                {group.skills.map((skill) => (
                  <li key={skill.name} className="skill-item">
                    <div className="skill-name">
                      <span className="skill-node" aria-hidden="true" />
                      {skill.name}
                    </div>
                    <p className="skill-evidence">{skill.evidence}</p>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
