import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const motionFlags = vi.hoisted(() => ({ reduceMotion: false }));

vi.mock("@/hooks/use-prefers-reduced-motion", () => ({
  usePrefersReducedMotion: () => motionFlags.reduceMotion,
}));

import { WorkflowVisual } from "@/components/sections/workflow-visual";

const STEP_LABELS = [
  "Question",
  "Retrieval",
  "Evidence",
  "Reasoning",
  "Verified answer",
] as const;

function activeStepLabel(): string {
  const active = document.querySelector('[aria-current="step"]');
  expect(active).not.toBeNull();
  return active!.querySelector(".workflow-step-label")!.textContent ?? "";
}

describe("WorkflowVisual", () => {
  beforeEach(() => {
    motionFlags.reduceMotion = false;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the five grounded workflow steps in order", () => {
    render(<WorkflowVisual />);

    const list = screen.getByRole("list", {
      name: "Workflow: question, retrieval, evidence, reasoning, verified answer",
    });
    const labels = Array.from(list.querySelectorAll(".workflow-step-label")).map(
      (element) => element.textContent,
    );
    expect(labels).toEqual([...STEP_LABELS]);
    expect(list.querySelectorAll("li")).toHaveLength(5);
    expect(activeStepLabel()).toBe("Question");
    expect(
      screen.getByText(
        "Customer asks: “What does the return policy say?”",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("No evidence, no answer.")).toBeInTheDocument();
    const flow = document.querySelector(".workflow-footer-flow");
    expect(flow?.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "question → retrieval → evidence → reasoning → verified answer",
    );
  });

  it("advances through the workflow on a timer and wraps around", () => {
    render(<WorkflowVisual />);

    act(() => {
      vi.advanceTimersByTime(1900);
    });
    expect(activeStepLabel()).toBe("Retrieval");
    const list = screen.getByRole("list");
    const steps = Array.from(list.querySelectorAll("li"));
    expect(steps[0]).toHaveClass("is-complete");
    expect(steps[1]).toHaveClass("is-active");
    expect(steps[2]).not.toHaveClass("is-active");
    // The console header updates immediately; its output line animates in.
    const consoleHead = () => document.querySelector(".workflow-console-head")?.textContent ?? "";
    expect(consoleHead()).toContain("retrieval");
    expect(consoleHead()).toContain("hybrid search");

    for (const expected of ["Evidence", "Reasoning", "Verified answer"]) {
      act(() => {
        vi.advanceTimersByTime(1900);
      });
      expect(activeStepLabel()).toBe(expected);
    }
    expect(consoleHead()).toContain("verified answer");
    expect(consoleHead()).toContain("trace complete");

    act(() => {
      vi.advanceTimersByTime(1900);
    });
    expect(activeStepLabel()).toBe("Question");
    expect(consoleHead()).toContain("intent received");
  });

  it("shows the completed final step and does not animate with reduced motion", () => {
    motionFlags.reduceMotion = true;
    render(<WorkflowVisual />);

    expect(activeStepLabel()).toBe("Verified answer");
    const steps = Array.from(document.querySelectorAll(".workflow-step"));
    expect(steps.slice(0, 4).every((step) => step.classList.contains("is-complete"))).toBe(true);
    expect(steps[4]).toHaveClass("is-active");

    act(() => {
      vi.advanceTimersByTime(1900 * 3);
    });
    expect(activeStepLabel()).toBe("Verified answer");
  });
});
