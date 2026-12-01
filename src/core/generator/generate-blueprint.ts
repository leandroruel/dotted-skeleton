import type { ResolvedBlueprintOptions } from "../../shared/defaults.js";
import { stableId } from "../../shared/ids.js";
import type { BlueprintDocument } from "../ir/blueprint-document.js";
import { flattenBlueprintNodes } from "../ir/blueprint-document.js";
import type {
  BlueprintPrimitive,
  BlueprintRenderable,
  DotPrimitive,
  DotRegionPrimitive,
  DottedLinePrimitive,
  DottedPathPrimitive,
  ShapeOutlinePrimitive,
} from "../ir/primitives.js";
import {
  canAddPrimitive,
  createBudget,
  dropCandidate,
  fitDashSpacing,
  fitRegionSpacing,
  markSimplified,
  remainingDots,
} from "./budget.js";
import type { PrimitiveDraft, RegionDraft } from "./drafts.js";
import { estimateDotGrid, generateDotGrid } from "./dot-grid.js";
import { createContainerDrafts, createOutlineDrafts } from "./generate-container.js";
import {
  createControlOutlineDrafts,
  createControlRegionDrafts,
} from "./generate-control.js";
import {
  createImageOutlineDrafts,
  createImageRegionDrafts,
} from "./generate-image.js";
import { createTextDrafts } from "./generate-text.js";
import { PRIORITY } from "./path-utils.js";

type Candidate = {
  draft: PrimitiveDraft;
  key: string;
  order: number;
  seq: number;
};

type UnorderedPrimitive =
  | Omit<DotPrimitive, "id" | "order">
  | Omit<DottedPathPrimitive, "id" | "order">
  | Omit<DottedLinePrimitive, "id" | "order">
  | Omit<DotRegionPrimitive, "id" | "order">
  | Omit<ShapeOutlinePrimitive, "id" | "order">;

function collectCandidates(
  document: BlueprintDocument,
  options: ResolvedBlueprintOptions,
): Candidate[] {
  const nodes = flattenBlueprintNodes(document.nodes);
  const candidates: Candidate[] = [];
  let seq = 0;

  const add = (drafts: PrimitiveDraft[], key: string, order: number): void => {
    for (const draft of drafts) {
      candidates.push({ draft, key, order, seq });
      seq += 1;
    }
  };

  for (const node of nodes) {
    const key = node.sourceId ?? node.id;
    const isRoot = node.metadata.isRoot === true;

    if (node.kind === "container") {
      add(createContainerDrafts(node, isRoot, options), key, node.metadata.order);
    } else if (node.kind === "image" || node.kind === "avatar") {
      add(createImageOutlineDrafts(node, options), key, node.metadata.order);
      add(createImageRegionDrafts(node, options), key, node.metadata.order);
    } else if (node.kind === "button" || node.kind === "input") {
      add(createControlOutlineDrafts(node, options), key, node.metadata.order);
      add(createControlRegionDrafts(node, options), key, node.metadata.order);
    } else if (node.kind === "generic") {
      if (node.annotation === "generic" || node.style.hasBorder || node.style.hasBackground) {
        add(createOutlineDrafts(node, options, false), key, node.metadata.order);
      }
    }

    add(createTextDrafts(node, options), key, node.metadata.order);
  }

  if (options.backgroundGrid) {
    const background: RegionDraft = {
      type: "dot-region",
      inset: 0,
      spacing: options.dotSpacing * 1.25,
      radius: options.dotRadius * 0.55,
      role: "background",
      phase: "structure",
      priority: PRIORITY.background,
      bounds: {
        x: 0,
        y: 0,
        width: document.width,
        height: document.height,
      },
      align: "root",
    };
    candidates.push({ draft: background, key: "background", order: -1, seq });
    seq += 1;
  }

  candidates.sort(
    (a, b) =>
      a.draft.priority - b.draft.priority || a.order - b.order || a.seq - b.seq,
  );
  return candidates;
}

/**
 * Converts the Blueprint IR into ordered, budgeted primitives. The function is
 * pure and independent from React, DOM and SVG.
 */
export function generateBlueprint(
  document: BlueprintDocument,
  options: ResolvedBlueprintOptions,
): BlueprintRenderable {
  const candidates = collectCandidates(document, options);
  const budget = createBudget(options.maxDots, options.maxPrimitives);
  const primitives: BlueprintPrimitive[] = [];

  const commit = (
    primitive: UnorderedPrimitive,
    dots: number,
    key: string,
  ): void => {
    budget.primitivesUsed += 1;
    budget.dotsUsed += dots;
    primitives.push({
      ...primitive,
      id: stableId(key, primitive.type, primitives.length),
      order: primitives.length,
    } as BlueprintPrimitive);
  };

  for (const candidate of candidates) {
    if (!canAddPrimitive(budget)) {
      dropCandidate(budget);
      continue;
    }

    const draft = candidate.draft;
    const remaining = remainingDots(budget);

    switch (draft.type) {
      case "dot": {
        if (remaining < 1) {
          dropCandidate(budget);
          continue;
        }
        commit(
          {
            type: "dot",
            phase: draft.phase,
            bounds: draft.bounds,
            x: draft.x,
            y: draft.y,
            radius: draft.radius,
            role: draft.role,
          },
          1,
          candidate.key,
        );
        break;
      }
      case "dotted-path": {
        const fit = fitDashSpacing(draft.length, draft.spacing, remaining);
        if (!fit) {
          dropCandidate(budget);
          continue;
        }
        if (fit.simplified) markSimplified(budget);
        commit(
          {
            type: "dotted-path",
            phase: draft.phase,
            bounds: draft.bounds,
            path: draft.path,
            spacing: fit.spacing,
            radius: draft.radius,
            length: draft.length,
          },
          fit.dashes,
          candidate.key,
        );
        break;
      }
      case "dotted-line": {
        const fit = fitDashSpacing(draft.length, draft.spacing, remaining);
        if (!fit) {
          dropCandidate(budget);
          continue;
        }
        if (fit.simplified) markSimplified(budget);
        commit(
          {
            type: "dotted-line",
            phase: draft.phase,
            bounds: draft.bounds,
            x: draft.x,
            y: draft.y,
            width: draft.width,
            spacing: fit.spacing,
            radius: draft.radius,
            length: draft.length,
          },
          fit.dashes,
          candidate.key,
        );
        break;
      }
      case "dot-region": {
        const estimate = estimateDotGrid(draft.bounds, {
          spacing: draft.spacing,
          radius: draft.radius,
          inset: draft.inset,
          align: draft.align,
        });
        if (estimate <= 0) continue;
        const fit = fitRegionSpacing(estimate, draft.spacing, remaining);
        if (!fit) {
          dropCandidate(budget);
          continue;
        }
        if (fit.simplified) markSimplified(budget);
        const dots = generateDotGrid(draft.bounds, {
          spacing: fit.spacing,
          radius: draft.radius,
          inset: draft.inset,
          align: draft.align,
          maxDots: remaining,
        });
        if (dots.length === 0) {
          dropCandidate(budget);
          continue;
        }
        commit(
          {
            type: "dot-region",
            phase: draft.phase,
            bounds: draft.bounds,
            dots,
            ...(draft.clipPath ? { clipPath: draft.clipPath } : {}),
            spacing: fit.spacing,
            radius: draft.radius,
            role: draft.role,
          },
          dots.length,
          candidate.key,
        );
        break;
      }
      case "shape-outline": {
        commit(
          {
            type: "shape-outline",
            phase: draft.phase,
            bounds: draft.bounds,
            path: draft.path,
            strokeWidth: draft.strokeWidth,
          },
          0,
          candidate.key,
        );
        break;
      }
      default: {
        const exhaustive: never = draft;
        void exhaustive;
      }
    }
  }

  return {
    width: document.width,
    height: document.height,
    primitives,
    stats: {
      dots: budget.dotsUsed,
      primitives: primitives.length,
      simplified: budget.simplified,
      droppedPrimitives: budget.dropped,
    },
  };
}
