import { ChevronRight } from "lucide-react";
import type { ProjectArchitectureStage } from "@/content/types";

export function ArchitectureBlueprint({
  stages,
  flow,
}: {
  stages: ProjectArchitectureStage[];
  flow: string[];
}) {
  return (
    <div className="blueprint-wrap">
      <ol className="blueprint-flow" aria-label="Project flow at a glance">
        {flow.map((step, index) => (
          <li key={step}>
            <span>{step}</span>
            {index < flow.length - 1 && (
              <ChevronRight size={13} aria-hidden="true" />
            )}
          </li>
        ))}
      </ol>

      <ol className="blueprint" aria-label="Architecture stages">
        {stages.map((stage, index) => (
          <li key={stage.id} className="blueprint-stage">
            <div className="blueprint-rail" aria-hidden="true">
              <span className="blueprint-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              {index < stages.length - 1 && <span className="blueprint-line" />}
            </div>
            <div className="blueprint-card">
              <div className="blueprint-card-top">
                <span className="blueprint-label">{stage.label}</span>
                <div className="blueprint-tech">
                  {stage.tech.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
              <h3>{stage.title}</h3>
              <p>{stage.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
