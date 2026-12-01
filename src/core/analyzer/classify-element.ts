import type { BlueprintAnnotation, BlueprintNodeKind } from "./types.js";

const ANNOTATIONS = new Set<BlueprintAnnotation>([
  "ignore",
  "container",
  "text",
  "image",
  "button",
  "input",
  "avatar",
  "generic",
]);

const IMAGE_TAGS = new Set(["img", "picture", "video", "canvas", "object", "embed", "svg", "iframe"]);
const CONTROL_TAGS = new Set(["button", "input", "textarea", "select"]);
const TEXT_TAGS = new Set([
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "span",
  "a",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "small",
  "label",
  "li",
  "dt",
  "dd",
  "blockquote",
  "figcaption",
  "summary",
  "time",
  "code",
  "pre",
  "kbd",
  "samp",
  "mark",
  "cite",
  "q",
  "legend",
]);
const CONTAINER_TAGS = new Set([
  "div",
  "article",
  "section",
  "main",
  "header",
  "footer",
  "nav",
  "aside",
  "form",
  "fieldset",
  "ul",
  "ol",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "td",
  "th",
  "figure",
  "details",
  "dialog",
  "menu",
  "picture",
]);

const BUTTON_ROLES = new Set(["button", "menuitem", "tab", "switch"]);
const INPUT_ROLES = new Set(["textbox", "searchbox", "combobox", "spinbutton", "slider"]);
const TEXT_ROLES = new Set(["heading", "paragraph", "link", "listitem", "term", "definition"]);

export type ClassificationSignals = {
  tagName: string;
  role?: string | null;
  annotation?: string | null;
  inputType?: string | null;
  hasText?: boolean;
  hasElementChildren?: boolean;
};

export type Classification = {
  kind: BlueprintNodeKind;
  annotation?: BlueprintAnnotation;
  ignored: boolean;
};

export function parseAnnotation(value: string | null | undefined): BlueprintAnnotation | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  return ANNOTATIONS.has(normalized as BlueprintAnnotation)
    ? (normalized as BlueprintAnnotation)
    : undefined;
}

/**
 * Deterministic, conservative classifier.
 *
 * Precedence follows the plan: ignore annotation > forced annotation > native
 * semantics > visual heuristics > fallback.
 */
export function classifyElementSignals(signals: ClassificationSignals): Classification {
  const tag = signals.tagName.toLowerCase();
  const annotation = parseAnnotation(signals.annotation);

  if (annotation === "ignore") {
    return { kind: "generic", annotation, ignored: true };
  }

  if (tag === "input" && signals.inputType === "hidden") {
    return { kind: "input", ignored: true };
  }

  if (annotation) {
    return { kind: annotation, annotation, ignored: false };
  }

  const role = signals.role?.toLowerCase();

  if (role && BUTTON_ROLES.has(role)) {
    return { kind: "button", ignored: false };
  }
  if (role && INPUT_ROLES.has(role)) {
    return { kind: "input", ignored: false };
  }
  if (role && TEXT_ROLES.has(role)) {
    return { kind: "text", ignored: false };
  }
  if (role === "img") {
    return { kind: "image", ignored: false };
  }

  if (IMAGE_TAGS.has(tag)) {
    return { kind: "image", ignored: false };
  }
  if (CONTROL_TAGS.has(tag)) {
    return { kind: tag === "button" ? "button" : "input", ignored: false };
  }
  if (TEXT_TAGS.has(tag)) {
    return { kind: "text", ignored: false };
  }
  if (CONTAINER_TAGS.has(tag)) {
    return { kind: "container", ignored: false };
  }

  if (signals.hasText) {
    return { kind: "text", ignored: false };
  }
  if (signals.hasElementChildren) {
    return { kind: "container", ignored: false };
  }
  return { kind: "generic", ignored: false };
}
