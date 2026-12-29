"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Sparkles } from "lucide-react";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { cn } from "@/lib/utils";

interface AssistantContextValue {
  isOpen: boolean;
  openAssistant: () => void;
  closeAssistant: () => void;
  /**
   * The control that opened the assistant, captured at click time. The launcher
   * hides itself while the panel is open, so its focus is gone by the time the
   * panel mounts; remembering the trigger here lets the panel restore focus.
   */
  triggerRef: RefObject<HTMLElement | null>;
}

const AssistantContext = createContext<AssistantContextValue | null>(null);

export function useAssistant(): AssistantContextValue {
  const context = useContext(AssistantContext);
  if (!context) {
    throw new Error("useAssistant must be used within an AssistantProvider");
  }
  return context;
}

function AssistantLauncher() {
  const { isOpen, openAssistant } = useAssistant();

  return (
    <button
      type="button"
      className={cn("assistant-launcher", isOpen && "is-hidden")}
      onClick={openAssistant}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls="assistant-panel"
      tabIndex={isOpen ? -1 : undefined}
    >
      <span className="assistant-launcher-icon" aria-hidden="true">
        <Sparkles size={16} strokeWidth={2} />
      </span>
      <span className="assistant-launcher-text">Ask about Mahesh&apos;s work</span>
      <span className="assistant-launcher-signal" aria-hidden="true" />
    </button>
  );
}

export function AssistantTrigger({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const { openAssistant } = useAssistant();

  return (
    <button
      type="button"
      className={cn(className)}
      onClick={openAssistant}
      aria-haspopup="dialog"
      aria-controls="assistant-panel"
    >
      {children ?? (
        <>
          <Sparkles size={17} aria-hidden="true" />
          Ask about Mahesh&apos;s work
        </>
      )}
    </button>
  );
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const openAssistant = useCallback(() => {
    const active = document.activeElement;
    triggerRef.current = active instanceof HTMLElement ? active : null;
    setIsOpen(true);
  }, []);
  const closeAssistant = useCallback(() => setIsOpen(false), []);

  const value = useMemo(
    () => ({ isOpen, openAssistant, closeAssistant, triggerRef }),
    [isOpen, openAssistant, closeAssistant],
  );

  return (
    <AssistantContext.Provider value={value}>
      {children}
      <AssistantLauncher />
      <AssistantPanel />
    </AssistantContext.Provider>
  );
}
