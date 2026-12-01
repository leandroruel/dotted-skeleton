import type { CornerRadii, Geometry } from "../../shared/types.js";
import type { BlueprintAnnotation, TextLine } from "../analyzer/types.js";

export type BlueprintKind =
  | "container"
  | "text"
  | "image"
  | "button"
  | "input"
  | "avatar"
  | "generic";

export type BlueprintStyle = {
  borderTopWidth: number;
  borderRightWidth: number;
  borderBottomWidth: number;
  borderLeftWidth: number;
  borderWidth: number;
  borderStyle: string;
  borderColor?: string;
  hasBorder: boolean;
  hasBackground: boolean;
  backgroundColor?: string;
  borderRadius: CornerRadii;
  fontSize?: number;
  fontWeight?: string;
  lineHeight?: number;
  interactive: boolean;
};

export type BlueprintNodeMetadata = {
  depth: number;
  order: number;
  interactive?: boolean;
  isRoot?: boolean;
};

export type BlueprintNode = {
  id: string;
  sourceId?: string;
  kind: BlueprintKind;
  annotation?: BlueprintAnnotation;
  geometry: Geometry;
  children?: BlueprintNode[];
  textLines?: TextLine[];
  style: BlueprintStyle;
  metadata: BlueprintNodeMetadata;
};
