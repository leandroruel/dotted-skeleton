import type { DotPrimitive } from "../core/ir/primitives.js";
import { paintForRole, type PaintTokens } from "./Primitive.js";

export type DotLayerProps = {
  dots: readonly DotPrimitive[];
  paint: PaintTokens;
  className?: string;
};

/**
 * Lightweight layer for standalone dot lists. The main renderer maps dots
 * inline to avoid one React component per circle; this component is useful for
 * tests and custom composition.
 */
export function DotLayer({ dots, paint, className }: DotLayerProps) {
  return (
    <g className={className}>
      {dots.map((dot) => {
        const role = paintForRole(dot.role, paint);
        return (
          <circle
            key={dot.id}
            className={`bp-dot bp-dot--${dot.role}`}
            cx={dot.x}
            cy={dot.y}
            r={dot.radius}
            fill={role.color}
            fillOpacity={role.opacity}
          />
        );
      })}
    </g>
  );
}
