import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

type Listener = (event: MediaQueryListEvent) => void;

function installMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<Listener>();
  const media = {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: (_type: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_type: string, listener: Listener) =>
      listeners.delete(listener),
    addListener: (listener: Listener) => listeners.add(listener),
    removeListener: (listener: Listener) => listeners.delete(listener),
    dispatchEvent: () => true,
  };
  const matchMedia = vi.fn((_query: string) => media as unknown as MediaQueryList);
  vi.stubGlobal("matchMedia", matchMedia);

  return {
    matchMedia,
    emit(next: boolean) {
      matches = next;
      act(() => {
        for (const listener of [...listeners]) {
          listener({ matches: next } as MediaQueryListEvent);
        }
      });
    },
    listenerCount: () => listeners.size,
  };
}

describe("usePrefersReducedMotion", () => {
  it("renders false first so hydration matches the server, then reflects the media query", () => {
    const environment = installMatchMedia(true);
    const seen: boolean[] = [];

    const { result } = renderHook(() => {
      const value = usePrefersReducedMotion();
      seen.push(value);
      return value;
    });

    // First render is identical on server and client; only the post-mount
    // render (inside useEffect) switches to the real preference.
    expect(seen[0]).toBe(false);
    expect(seen[seen.length - 1]).toBe(true);
    expect(result.current).toBe(true);
    expect(environment.matchMedia).toHaveBeenCalledWith(
      "(prefers-reduced-motion: reduce)",
    );
    expect(environment.listenerCount()).toBe(1);
  });

  it("stays false when reduced motion is not requested", () => {
    const environment = installMatchMedia(false);
    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(false);
    expect(environment.listenerCount()).toBe(1);
  });

  it("follows operating-system changes and unsubscribes on unmount", () => {
    const environment = installMatchMedia(false);
    const { result, unmount } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(false);
    environment.emit(true);
    expect(result.current).toBe(true);
    environment.emit(false);
    expect(result.current).toBe(false);

    unmount();
    expect(environment.listenerCount()).toBe(0);
  });
});
