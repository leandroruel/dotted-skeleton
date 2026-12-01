import { useEffect, useRef, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function readPreference(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
  } catch {
    return false;
  }
}

/**
 * Reads `prefers-reduced-motion` on the client. The server and the first client
 * render always return `false` so hydration markup stays identical; the real
 * preference is applied from an effect.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    setReduced(readPreference());

    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return () => {
        mounted.current = false;
      };
    }

    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const listener = (event: MediaQueryListEvent): void => {
      if (mounted.current) setReduced(event.matches);
    };

    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", listener);
      return () => {
        mounted.current = false;
        query.removeEventListener("change", listener);
      };
    }

    // Safari < 14 fallback.
    const legacy = query as MediaQueryList & {
      addListener?: (callback: (event: MediaQueryListEvent) => void) => void;
      removeListener?: (callback: (event: MediaQueryListEvent) => void) => void;
    };
    legacy.addListener?.(listener);
    return () => {
      mounted.current = false;
      legacy.removeListener?.(listener);
    };
  }, []);

  return reduced;
}
