import { GraduationCap } from "lucide-react";
import { education } from "@/content";

export function Education() {
  return (
    <section
      id="education"
      className="section section--compact section--tint"
      aria-labelledby="education-heading"
    >
      <div className="container-wide education-layout">
        <div className="education-intro">
          <p className="eyebrow">
            <span className="eyebrow-index">04</span>
            <span className="eyebrow-separator" aria-hidden="true">
              /
            </span>
            Education
          </p>
          <h2 id="education-heading" className="section-title">
            A science foundation,
            <br />
            <span className="text-amber">applied to software.</span>
          </h2>
          <p className="education-lead">
            I learn by shipping complete systems: structuring the backend,
            constraining the model, writing the tests, and recording what remains
            unproven.
          </p>
        </div>

        <ol className="education-list">
          {education.map((item) => (
            <li key={item.id} className="education-item">
              <div className="education-marker" aria-hidden="true">
                <GraduationCap size={18} strokeWidth={1.7} />
              </div>
              <div className="education-card">
                <div className="education-card-top">
                  <span className="education-period">{item.period}</span>
                  <span className="education-level">{item.level}</span>
                </div>
                <h3>{item.degree}</h3>
                <p className="education-institution">{item.institution}</p>
                <p className="education-note">{item.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
