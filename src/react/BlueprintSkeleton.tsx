import {
  createElement,
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import type { BlueprintOptions } from "../shared/defaults.js";
import { useBlueprint } from "./use-blueprint.js";

export type BlueprintSkeletonProps = {
  loading: boolean;
  children?: ReactNode;
  options?: BlueprintOptions;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  loadingLabel?: string;
  observeMutations?: boolean;
  onError?: (error: Error) => void;
};

const STATUS_STYLE: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

const HOST_BASE_STYLE: CSSProperties = {
  position: "relative",
  minWidth: 0,
};

const CONTENT_BASE_STYLE: CSSProperties = {
  // The content layer generates no box, so the measured host geometry matches
  // the consumer's layout. `visibility` is inherited by its descendants.
  display: "contents",
};

/**
 * Renders `children` continuously and overlays a dotted blueprint while
 * `loading` is true. The real component is never unmounted, so its state,
 * effects, focus and layout survive the loading cycle.
 */
export function BlueprintSkeleton({
  loading,
  children,
  options,
  as,
  className,
  style,
  loadingLabel = "Loading content",
  observeMutations = true,
  onError,
}: BlueprintSkeletonProps) {
  const { ref, overlay, status } = useBlueprint<HTMLElement>({
    loading,
    ...(options ? { options } : {}),
    observeMutations,
    ...(onError ? { onError } : {}),
  });

  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    if (loading) {
      node.setAttribute("inert", "");
    } else {
      node.removeAttribute("inert");
    }
  }, [loading]);

  const content = (
    <div
      ref={contentRef}
      className="blueprint-skeleton__content"
      data-blueprint-content=""
      aria-hidden={loading || undefined}
      style={{
        ...CONTENT_BASE_STYLE,
        ...(loading ? { visibility: "hidden" as const } : {}),
      }}
    >
      {children}
    </div>
  );

  const statusRegion = loading ? (
    <span
      className="blueprint-skeleton__status"
      data-blueprint="ignore"
      role="status"
      aria-live="polite"
      style={STATUS_STYLE}
    >
      {loadingLabel}
    </span>
  ) : null;

  const hostClassName = [
    "blueprint-skeleton",
    loading ? "blueprint-skeleton--loading" : "blueprint-skeleton--ready",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const hostProps = {
    ref,
    className: hostClassName,
    style: { ...HOST_BASE_STYLE, ...style },
    "data-blueprint-host": "",
    "data-blueprint-status": status,
    "aria-busy": loading || undefined,
  };

  return createElement(as ?? "div", hostProps, content, overlay, statusRegion);
}
