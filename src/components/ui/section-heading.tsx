import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  index: string;
  label: string;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
}

export function SectionHeading({
  index,
  label,
  title,
  description,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("section-heading", className)}>
      <div className="section-heading-copy">
        <p className="eyebrow">
          <span className="eyebrow-index">{index}</span>
          <span className="eyebrow-separator" aria-hidden="true">
            /
          </span>
          {label}
        </p>
        <h2 className="section-title">{title}</h2>
      </div>
      {description && <div className="section-heading-aside">{description}</div>}
    </div>
  );
}
