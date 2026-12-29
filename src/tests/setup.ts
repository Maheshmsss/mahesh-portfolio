import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";

afterEach(async () => {
  if (typeof window !== "undefined") {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

if (typeof window !== "undefined") {
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: (query: string) => {
        const listeners = new Set<(event: MediaQueryListEvent) => void>();
        const mql = {
          matches: false,
          media: query,
          onchange: null,
          addEventListener: (
            _type: string,
            listener: (event: MediaQueryListEvent) => void,
          ) => {
            listeners.add(listener);
          },
          removeEventListener: (
            _type: string,
            listener: (event: MediaQueryListEvent) => void,
          ) => {
            listeners.delete(listener);
          },
          addListener: (listener: (event: MediaQueryListEvent) => void) => {
            listeners.add(listener);
          },
          removeListener: (listener: (event: MediaQueryListEvent) => void) => {
            listeners.delete(listener);
          },
          dispatchEvent: (event: Event) => {
            for (const listener of listeners) {
              listener(event as MediaQueryListEvent);
            }
            return true;
          },
        };
        return mql as unknown as MediaQueryList;
      },
    });
  }

  if (!("ResizeObserver" in window)) {
    class ResizeObserverStub {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    Object.defineProperty(window, "ResizeObserver", {
      writable: true,
      configurable: true,
      value: ResizeObserverStub,
    });
    Object.defineProperty(globalThis, "ResizeObserver", {
      writable: true,
      configurable: true,
      value: ResizeObserverStub,
    });
  }

  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }

  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = (callback: FrameRequestCallback) =>
      window.setTimeout(() => callback(performance.now()), 0);
    window.cancelAnimationFrame = (handle: number) =>
      window.clearTimeout(handle);
  }
}
