export {
  circlePath,
  cornerAnchorPoints,
  ellipsePath,
  roundedRectPath,
  roundedRectPerimeter,
} from "../../shared/geometry.js";

export const PRIORITY = {
  rootOutline: 0,
  anchors: 0.5,
  outline: 1,
  text: 2,
  region: 3,
  background: 4,
} as const;
