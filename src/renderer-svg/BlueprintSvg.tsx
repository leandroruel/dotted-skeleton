import type { CSSProperties } from "react";
import type { PrimitiveAnimation } from "../core/animation/create-timeline.js";
import type {
  BlueprintPrimitive,
  BlueprintRenderable,
} from "../core/ir/primitives.js";
import type { ResolvedBlueprintOptions } from "../shared/defaults.js";
import { Primitive, type PaintTokens } from "./Primitive.js";

export type BlueprintSvgProps = {
  renderable: BlueprintRenderable;
  options: ResolvedBlueprintOptions;
  /** Stable prefix for SVG ids. The React adapter passes `useId()`. */
  idPrefix?: string;
  animate?: boolean;
  animationByPrimitive?: ReadonlyMap<string, PrimitiveAnimation>;
  className?: string;
  style?: CSSProperties;
};

type Layer = "background" | "outline" | "structure" | "content";

const LAYER_CLASS: Record<Layer, string> = {
  background: "blueprint-skeleton__background-grid",
  outline: "blueprint-skeleton__outlines",
  structure: "blueprint-skeleton__structure",
  content: "blueprint-skeleton__content",
};

const LAYER_ORDER: readonly Layer[] = ["background", "outline", "structure", "content"];

function layerOf(primitive: BlueprintPrimitive): Layer {
  if (primitive.type === "dot-region" && primitive.role === "background") {
    return "background";
  }
  return primitive.phase;
}

/**
 * Pure SVG renderer.
 *
 * It receives only plain geometry, never touches the DOM and never measures.
 * Ids are derived from the caller-provided prefix so several skeletons can
 * coexist on the same page without clip-path collisions.
 */
export function BlueprintSvg({
  renderable,
  options,
  idPrefix = "bp",
  animate = false,
  animationByPrimitive,
  className,
  style,
}: BlueprintSvgProps) {
  const { width, height, primitives } = renderable;

  if (width <= 0 || height <= 0) return null;

  const paint: PaintTokens = {
    color: options.color,
    mutedColor: options.mutedColor,
    accentColor: options.accentColor,
  };

  const layers: Record<Layer, BlueprintPrimitive[]> = {
    background: [],
    outline: [],
    structure: [],
    content: [],
  };

  for (const primitive of primitives) {
    layers[layerOf(primitive)].push(primitive);
  }

  const clippedRegions = primitives.filter(
    (primitive) => primitive.type === "dot-region" && primitive.clipPath,
  );

  return (
    <svg
      className={["blueprint-skeleton__svg", className].filter(Boolean).join(" ")}
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      style={{
        display: "block",
        pointerEvents: "none",
        opacity: options.opacity,
        ...style,
      }}
    >
      {clippedRegions.length > 0 ? (
        <defs>
          {clippedRegions.map((region) =>
            region.type === "dot-region" && region.clipPath ? (
              <clipPath
                key={region.id}
                id={`${idPrefix}-clip-${region.id}`}
                clipPathUnits="userSpaceOnUse"
              >
                <path d={region.clipPath} />
              </clipPath>
            ) : null,
          )}
        </defs>
      ) : null}

      {LAYER_ORDER.map((layer) => {
        const items = layers[layer];
        if (items.length === 0) return null;
        return (
          <g key={layer} className={LAYER_CLASS[layer]} data-layer={layer}>
            {items.map((primitive) => {
              const clipId =
                primitive.type === "dot-region" && primitive.clipPath
                  ? `${idPrefix}-clip-${primitive.id}`
                  : undefined;
              return (
                <Primitive
                  key={primitive.id}
                  primitive={primitive}
                  paint={paint}
                  clipId={clipId}
                  animate={animate}
                  animation={animationByPrimitive?.get(primitive.id)}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
