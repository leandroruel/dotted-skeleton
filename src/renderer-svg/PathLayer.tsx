import type {
  DottedLinePrimitive,
  DottedPathPrimitive,
} from "../core/ir/primitives.js";
import { paintForRole, type PaintTokens } from "./Primitive.js";

export type PathLayerProps = {
  paths: readonly (DottedPathPrimitive | DottedLinePrimitive)[];
  paint: PaintTokens;
  className?: string;
};

export function PathLayer({ paths, paint, className }: PathLayerProps) {
  const role = paintForRole("outline", paint);
  return (
    <g className={className}>
      {paths.map((path) => (
        <path
          key={path.id}
          className={`bp-path bp-path--${path.type}`}
          d={
            path.type === "dotted-path"
              ? path.path
              : `M${path.x},${path.y} H${path.x + path.width}`
          }
          fill="none"
          stroke={role.color}
          strokeOpacity={role.opacity}
          strokeWidth={path.radius * 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`0 ${path.spacing}`}
        />
      ))}
    </g>
  );
}
