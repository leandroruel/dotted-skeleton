import type { CSSProperties } from "react";
import type { PrimitiveAnimation } from "../core/animation/create-timeline.js";
import type {
  BlueprintPrimitive,
  DotRole,
  DotRegionPrimitive,
} from "../core/ir/primitives.js";

export type PaintTokens = {
  color: string;
  mutedColor: string;
  accentColor: string;
};

export function paintForRole(
  role: DotRole | "outline" | "text",
  paint: PaintTokens,
): { color: string; opacity: number } {
  switch (role) {
    case "anchor":
      return { color: paint.accentColor, opacity: 1 };
    case "grid":
      return { color: paint.mutedColor, opacity: 0.5 };
    case "background":
      return { color: paint.mutedColor, opacity: 0.28 };
    case "detail":
      return { color: paint.color, opacity: 0.62 };
    case "text":
      return { color: paint.color, opacity: 0.92 };
    case "outline":
    default:
      return { color: paint.color, opacity: 1 };
  }
}

export function animationStyle(
  item: PrimitiveAnimation | undefined,
): CSSProperties | undefined {
  if (!item) return undefined;
  return {
    animationDelay: `${item.startMs}ms`,
    animationDuration: `${item.durationMs}ms`,
  };
}

export type PrimitiveProps = {
  primitive: BlueprintPrimitive;
  paint: PaintTokens;
  clipId?: string;
  animate: boolean;
  animation?: PrimitiveAnimation;
};

function regionClipId(prefix: string, primitive: DotRegionPrimitive): string {
  return `${prefix}-clip-${primitive.id}`;
}

export function Primitive({
  primitive,
  paint,
  clipId,
  animate,
  animation,
}: PrimitiveProps) {
  const style = animate ? animationStyle(animation) : undefined;

  switch (primitive.type) {
    case "dot": {
      const role = paintForRole(primitive.role, paint);
      return (
        <circle
          className={`bp-dot bp-dot--${primitive.role}${animate ? " bp-anim-dot" : ""}`}
          cx={primitive.x}
          cy={primitive.y}
          r={primitive.radius}
          fill={role.color}
          fillOpacity={role.opacity}
          style={style}
        />
      );
    }
    case "dotted-path": {
      const role = paintForRole("outline", paint);
      return (
        <path
          className={`bp-path${animate ? " bp-anim-fade" : ""}`}
          d={primitive.path}
          fill="none"
          stroke={role.color}
          strokeOpacity={role.opacity}
          strokeWidth={primitive.radius * 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`0 ${primitive.spacing}`}
          style={style}
        />
      );
    }
    case "dotted-line": {
      const role = paintForRole("text", paint);
      return (
        <path
          className={`bp-line${animate ? " bp-anim-fade" : ""}`}
          d={`M${primitive.x},${primitive.y} H${primitive.x + primitive.width}`}
          fill="none"
          stroke={role.color}
          strokeOpacity={role.opacity}
          strokeWidth={primitive.radius * 2}
          strokeLinecap="round"
          strokeDasharray={`0 ${primitive.spacing}`}
          style={style}
        />
      );
    }
    case "dot-region": {
      const role = paintForRole(primitive.role, paint);
      const clip = clipId ?? undefined;
      return (
        <g
          className={`bp-region bp-region--${primitive.role}${animate ? " bp-anim-fade" : ""}`}
          style={style}
          clipPath={clip ? `url(#${clip})` : undefined}
        >
          {primitive.dots.map((dot, index) => (
            <circle
              key={index}
              className="bp-dot bp-dot--grid"
              cx={dot.x}
              cy={dot.y}
              r={primitive.radius}
              fill={role.color}
              fillOpacity={role.opacity}
            />
          ))}
        </g>
      );
    }
    case "shape-outline": {
      const role = paintForRole("outline", paint);
      return (
        <path
          className={`bp-shape${animate ? " bp-anim-fade" : ""}`}
          d={primitive.path}
          fill="none"
          stroke={role.color}
          strokeOpacity={role.opacity}
          strokeWidth={primitive.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={style}
        />
      );
    }
    default: {
      const exhaustive: never = primitive;
      void exhaustive;
      return null;
    }
  }
}

export function regionClipIdFor(prefix: string, primitive: DotRegionPrimitive): string {
  return regionClipId(prefix, primitive);
}
