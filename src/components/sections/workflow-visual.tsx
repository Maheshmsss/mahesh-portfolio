"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BadgeCheck,
  BrainCircuit,
  Check,
  FileCheck2,
  HelpCircle,
  Search,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

interface WorkflowStep {
  id: string;
  label: string;
  caption: string;
  console: string;
  meta: string;
  Icon: LucideIcon;
}

const STEPS: WorkflowStep[] = [
  {
    id: "question",
    label: "Question",
    caption: "A real request enters the system.",
    console: "Customer asks: “What does the return policy say?”",
    meta: "intent received",
    Icon: HelpCircle,
  },
  {
    id: "retrieval",
    label: "Retrieval",
    caption: "Scoped tools fetch candidates, not guesses.",
    console: "Dense + BM25 candidates fetched from the active policy index.",
    meta: "hybrid search",
    Icon: Search,
  },
  {
    id: "evidence",
    label: "Evidence",
    caption: "Only exact, verifiable quotes qualify.",
    console: "Chunks are checked against retrieved text before they can be cited.",
    meta: "exact-quote check",
    Icon: FileCheck2,
  },
  {
    id: "reasoning",
    label: "Reasoning",
    caption: "A specialist returns schema-validated decisions.",
    console: "Structured specialist output — deterministic rules stay in code.",
    meta: "scoped specialist",
    Icon: BrainCircuit,
  },
  {
    id: "verified-answer",
    label: "Verified answer",
    caption: "Cited response — or an honest abstention.",
    console: "Answer returns with its citation. Missing evidence → safe abstention.",
    meta: "trace complete",
    Icon: BadgeCheck,
  },
];

const STEP_INTERVAL_MS = 1900;

export function WorkflowVisual() {
  const reduceMotion = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  // With reduced motion the diagram shows the completed final step and never
  // cycles; otherwise the interval below advances the trace.
  const activeIndex = reduceMotion ? STEPS.length - 1 : step % STEPS.length;

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setStep((value) => (value + 1) % STEPS.length);
    }, STEP_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const activeStep = STEPS[activeIndex];

  return (
    <div className="workflow-shell">
      <div className="workflow-topbar">
        <div className="workflow-window" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="workflow-topbar-title">SIGNAL_TRACE / 001</span>
        <span className="workflow-topbar-status">
          <span className="status-dot" aria-hidden="true" />
          Evidence-gated
        </span>
      </div>

      <div className="workflow-body">
        <div className="workflow-heading">
          <p className="workflow-kicker">How the work gets done</p>
          <h2 className="workflow-title">Grounded by design</h2>
        </div>

        <ol
          className="workflow-steps"
          aria-label="Workflow: question, retrieval, evidence, reasoning, verified answer"
        >
          {STEPS.map((step, index) => {
            const isActive = index === activeIndex;
            const isComplete = index < activeIndex;
            return (
              <li
                key={step.id}
                className={cn(
                  "workflow-step",
                  isActive && "is-active",
                  isComplete && "is-complete",
                )}
                aria-current={isActive ? "step" : undefined}
              >
                <span className="workflow-step-rail" aria-hidden="true">
                  <span className="workflow-step-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className="workflow-step-icon" aria-hidden="true">
                  <step.Icon size={17} strokeWidth={1.8} />
                </span>
                <span className="workflow-step-copy">
                  <span className="workflow-step-label">{step.label}</span>
                  <span className="workflow-step-caption">{step.caption}</span>
                </span>
                <span className="workflow-step-check" aria-hidden="true">
                  {isComplete ? (
                    <Check size={14} strokeWidth={2.4} />
                  ) : isActive ? (
                    <span className="workflow-step-pulse" />
                  ) : null}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="workflow-console" aria-live="off">
          <div className="workflow-console-head">
            <span>
              <span className="console-prompt" aria-hidden="true">
                &gt;
              </span>{" "}
              {activeStep.label.toLowerCase()}
            </span>
            <span className="workflow-console-meta">{activeStep.meta}</span>
          </div>
          <div className="workflow-console-output">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={activeStep.id}
                initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
              >
                {activeStep.console}
              </motion.p>
            </AnimatePresence>
          </div>
          <div className="workflow-progress" aria-hidden="true">
            {STEPS.map((step, index) => (
              <span
                key={step.id}
                className={cn(
                  "workflow-progress-segment",
                  index <= activeIndex && "is-filled",
                  index === activeIndex && "is-current",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="workflow-footer">
        <span className="workflow-footer-flow">
          question <i aria-hidden="true">→</i> retrieval <i aria-hidden="true">→</i>{" "}
          evidence <i aria-hidden="true">→</i> reasoning <i aria-hidden="true">→</i>{" "}
          verified answer
        </span>
        <span className="workflow-footer-note">
          <ShieldCheck size={14} aria-hidden="true" />
          No evidence, no answer.
        </span>
      </div>
    </div>
  );
}
