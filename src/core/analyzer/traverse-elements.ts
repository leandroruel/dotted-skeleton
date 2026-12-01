import { readComputedStyle } from "./read-computed-style.js";
import type {
  AnalyzedStyle,
  AnalyzeOptions,
  TraversedElement,
} from "./types.js";

const SHOW_ELEMENT = 1;
const FILTER_ACCEPT = 1;
const FILTER_REJECT = 2;

const SKIP_TAGS = new Set([
  "script",
  "style",
  "template",
  "noscript",
  "head",
  "meta",
  "link",
  "title",
  "base",
  "option",
  "optgroup",
  "source",
  "track",
]);

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const DEFAULT_MAX_DEPTH = 64;

function elementDepth(element: Element, root: Element): number {
  let depth = 0;
  let current: Element | null = element;
  while (current && current !== root) {
    depth += 1;
    if (depth > 1000) break;
    current = current.parentElement;
  }
  return depth;
}

function isInsideSvg(element: Element): boolean {
  const closest = element.closest("svg");
  return closest !== null && closest !== element;
}

function matchesIgnoredSelector(element: Element, selectors: readonly string[]): boolean {
  for (const selector of selectors) {
    try {
      if (element.matches(selector)) return true;
    } catch {
      // Invalid selectors are ignored; the Analyzer must never fail because of
      // a consumer-provided CSS selector.
    }
  }
  return false;
}

export type TraversalResult = {
  entries: TraversedElement[];
  getStyle: (element: Element) => AnalyzedStyle;
};

/**
 * Walks the real DOM using `TreeWalker` and public APIs only.
 *
 * Hidden subtrees (`display:none`, `opacity:0`, annotation `ignore`) are
 * rejected entirely. `visibility:hidden` is not a reason to reject a subtree
 * because descendants are allowed to override it in CSS.
 */
export function traverseElements(
  root: Element,
  options: AnalyzeOptions = {},
): TraversalResult {
  const document = root.ownerDocument;
  const maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH;
  const ignoreSelectors = options.ignoreSelectors ?? [];
  const entries: TraversedElement[] = [];
  const styleCache = new WeakMap<Element, AnalyzedStyle>();

  const getStyle = (element: Element): AnalyzedStyle => {
    const cached = styleCache.get(element);
    if (cached) return cached;
    const style = readComputedStyle(element);
    styleCache.set(element, style);
    return style;
  };

  const shouldReject = (element: Element): boolean => {
    if (element === root) return false;
    if (element.namespaceURI === SVG_NAMESPACE && isInsideSvg(element)) return true;
    if (element.closest("svg") !== null && isInsideSvg(element)) return true;
    if (SKIP_TAGS.has(element.tagName.toLowerCase())) return true;
    if (element.getAttribute("data-blueprint")?.trim().toLowerCase() === "ignore") return true;
    if (matchesIgnoredSelector(element, ignoreSelectors)) return true;
    if (elementDepth(element, root) > maxDepth) return true;

    const style = getStyle(element);
    if (style.display === "none") return true;
    if (style.opacity <= 0) return true;
    return false;
  };

  const walker = document.createTreeWalker(root, SHOW_ELEMENT, {
    acceptNode: (node: Node) => {
      if (!(node instanceof Element)) return FILTER_REJECT;
      return shouldReject(node) ? FILTER_REJECT : FILTER_ACCEPT;
    },
  });

  // `TreeWalker.nextNode()` does not visit the root itself, so it is added
  // explicitly. The root is always the first node and gets id `n0`.
  entries.push({ element: root, depth: 0, style: getStyle(root) });

  let current = walker.nextNode();
  while (current) {
    if (current instanceof Element) {
      entries.push({
        element: current,
        depth: elementDepth(current, root),
        style: getStyle(current),
      });
    }
    current = walker.nextNode();
  }

  return { entries, getStyle };
}
