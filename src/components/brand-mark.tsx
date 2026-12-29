import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  size?: number;
  title?: string;
}

/**
 * Calibrated Signal mark: a compact waveform that turns into a verified dot.
 * Used in the header, footer and assistant so the identity stays consistent.
 */
export function BrandMark({ className, size = 36, title }: BrandMarkProps) {
  return (
    <span
      className={cn("brand-mark", className)}
      style={{ width: size, height: size }}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <svg viewBox="0 0 32 32" fill="none" focusable="false">
        <path
          d="M3.5 17h5.2l2.6-7.4 4.1 14.2 3.2-10.3 2 3.5h5.3"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27.6" cy="17" r="2.3" fill="currentColor" />
      </svg>
    </span>
  );
}
