import type { BlueprintNode } from "./blueprint-node.js";

export type BlueprintDocument = {
  width: number;
  height: number;
  nodes: BlueprintNode[];
  version: 1;
};

/** Depth-first flattening preserving the document's visual order. */
export function flattenBlueprintNodes(nodes: readonly BlueprintNode[]): BlueprintNode[] {
  const result: BlueprintNode[] = [];
  const visit = (node: BlueprintNode): void => {
    result.push(node);
    for (const child of node.children ?? []) {
      visit(child);
    }
  };
  for (const node of nodes) {
    visit(node);
  }
  return result;
}
