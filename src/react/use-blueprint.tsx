import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefCallback,
} from "react";
import { createTimeline } from "../core/animation/create-timeline.js";
import type { AnimationStatus } from "../shared/types.js";
import type { BlueprintOptions } from "../shared/defaults.js";
import { animationSignature, resolveOptions } from "../shared/defaults.js";
import { BlueprintSvg } from "../renderer-svg/BlueprintSvg.js";
import {
  BlueprintController,
  type BlueprintControllerState,
} from "./controller.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion.js";

export type UseBlueprintOptions = {
  loading: boolean;
  options?: BlueprintOptions;
  observeMutations?: boolean;
  onError?: (error: Error) => void;
};

export type UseBlueprintResult<T extends HTMLElement = HTMLElement> = {
  ref: RefCallback<T>;
  overlay: ReactNode;
  status: AnimationStatus;
};

function sanitizePrefix(value: string): string {
  const sanitized = value.replace(/[^a-zA-Z0-9_-]/g, "");
  return `bp-${sanitized || "root"}`;
}

/**
 * Advanced integration for existing roots. The consumer is responsible for
 * making the root a positioning context (`position: relative`) and for hiding
 * its own content while `loading` is true.
 */
export function useBlueprint<T extends HTMLElement = HTMLElement>({
  loading,
  options,
  observeMutations = true,
  onError,
}: UseBlueprintOptions): UseBlueprintResult<T> {
  const resolved = useMemo(() => resolveOptions(options), [options]);
  const [state, setState] = useState<BlueprintControllerState>({
    renderable: null,
    status: "idle",
  });
  const [revealing, setRevealing] = useState(false);
  const previousLoading = useRef(loading);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const controllerRef = useRef<BlueprintController | null>(null);
  if (controllerRef.current === null) {
    controllerRef.current = new BlueprintController({ onState: setState });
  }
  const controller = controllerRef.current;

  const ref = useCallback<RefCallback<T>>(
    (node) => {
      controller.connect(node);
    },
    [controller],
  );

  useIsomorphicLayoutEffect(() => {
    controller.configure({
      options: resolved,
      loading,
      observeMutations,
      ...(onError ? { onError } : {}),
    });
  }, [controller, resolved, loading, observeMutations, onError]);

  useEffect(
    () => () => {
      // Safe in Strict Mode: the controller can be connected again by the next
      // effect pass because disposal only releases resources.
      controller.dispose();
    },
    [controller],
  );

  const reveal = resolved.animation.reveal;
  useEffect(() => {
    const wasLoading = previousLoading.current;
    previousLoading.current = loading;

    if (revealTimer.current !== null) {
      clearTimeout(revealTimer.current);
      revealTimer.current = null;
    }

    if (loading) {
      setRevealing(false);
      return;
    }

    if (wasLoading && reveal.enabled && reveal.durationMs > 0) {
      setRevealing(true);
      revealTimer.current = setTimeout(() => {
        revealTimer.current = null;
        setRevealing(false);
      }, reveal.durationMs);
    }
  }, [loading, reveal.enabled, reveal.durationMs]);

  useEffect(
    () => () => {
      if (revealTimer.current !== null) {
        clearTimeout(revealTimer.current);
        revealTimer.current = null;
      }
    },
    [],
  );

  const reactId = useId();
  const idPrefix = useMemo(() => sanitizePrefix(reactId), [reactId]);

  const animate =
    loading && resolved.animation.enabled && !reducedMotion && state.renderable !== null;

  const animationByPrimitive = useMemo(() => {
    if (!state.renderable || !animate) return undefined;
    const timeline = createTimeline(state.renderable.primitives, {
      enabled: true,
      durationMs: resolved.animation.durationMs,
      sequence: resolved.animation.sequence,
      staggerMs: resolved.animation.staggerMs,
      phaseDelayMs: resolved.animation.phaseDelayMs,
      seed: resolved.animation.seed,
      width: state.renderable.width,
      height: state.renderable.height,
    });
    return new Map(timeline.items.map((item) => [item.primitiveId, item]));
    // `animationSignature` keeps the memo stable when only colours change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.renderable, animate, animationSignature(resolved)]);

  const overlayVisible = loading || revealing;
  const overlay =
    overlayVisible && state.renderable ? (
      <div
        className="blueprint-skeleton__overlay"
        data-blueprint="ignore"
        data-reveal={revealing ? reveal.mode : undefined}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: "var(--bp-z-index, 1)",
          pointerEvents: "none",
          ...(revealing
            ? {
                opacity: 0,
                transition: `opacity ${reveal.durationMs}ms ease-out`,
              }
            : {}),
        }}
      >
        <BlueprintSvg
          renderable={state.renderable}
          options={resolved}
          idPrefix={idPrefix}
          animate={animate}
          {...(animationByPrimitive ? { animationByPrimitive } : {})}
        />
      </div>
    ) : null;

  return {
    ref,
    overlay,
    status: revealing ? "revealing" : state.status,
  };
}
