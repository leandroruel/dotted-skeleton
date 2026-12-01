import type { AnimationStatus } from "../shared/types.js";
import type {
  BlueprintOptions,
  ResolvedBlueprintOptions,
} from "../shared/defaults.js";
import { geometrySignature, resolveOptions } from "../shared/defaults.js";
import { analyzeRoot } from "../core/analyzer/analyze-root.js";
import { generateBlueprint } from "../core/generator/generate-blueprint.js";
import type { BlueprintRenderable } from "../core/ir/primitives.js";
import { createBlueprintDocument } from "../core/ir/normalize-blueprint.js";

export type BlueprintControllerState = {
  renderable: BlueprintRenderable | null;
  status: AnimationStatus;
};

export type BlueprintControllerConfig = {
  options?: BlueprintOptions | ResolvedBlueprintOptions;
  loading: boolean;
  observeMutations?: boolean;
  onError?: (error: Error) => void;
};

export type BlueprintControllerCallbacks = {
  onState: (state: BlueprintControllerState) => void;
};

function isResolvedOptions(
  options: BlueprintOptions | ResolvedBlueprintOptions,
): options is ResolvedBlueprintOptions {
  return (
    typeof (options as ResolvedBlueprintOptions).animation === "object" &&
    typeof (options as ResolvedBlueprintOptions).dotSpacing === "number"
  );
}

function toError(value: unknown): Error {
  if (value instanceof Error) return value;
  return new Error(String(value));
}

function ignoredNode(node: Node | null): boolean {
  if (!node) return false;
  const element =
    node instanceof Element
      ? node
      : node.parentElement instanceof Element
        ? node.parentElement
        : null;
  return element ? element.closest('[data-blueprint="ignore"]') !== null : false;
}

function relevantMutation(mutation: MutationRecord): boolean {
  if (ignoredNode(mutation.target)) return false;
  if (mutation.type === "childList") {
    const nodes = [...mutation.addedNodes, ...mutation.removedNodes];
    if (nodes.length === 0) return false;
    // Only mutations of ignored nodes (the overlay/status region) are noise.
    if (nodes.every(ignoredNode)) return false;
  }
  return true;
}

/**
 * Framework-agnostic lifecycle controller.
 *
 * It owns measurement, observers, scheduling and cleanup. React only supplies a
 * root element and receives immutable state updates, which keeps the hook small
 * and makes the controller testable in isolation.
 */
export class BlueprintController {
  private readonly callbacks: BlueprintControllerCallbacks;
  private root: HTMLElement | null = null;
  private options: ResolvedBlueprintOptions = resolveOptions();
  private loading = false;
  private observeMutations = true;
  private onError?: (error: Error) => void;
  private renderable: BlueprintRenderable | null = null;
  private status: AnimationStatus = "idle";
  private analyzedRoot: HTMLElement | null = null;
  private analyzedSignature = "";
  private lastWidth = -1;
  private lastHeight = -1;
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private rafId: number | null = null;
  private fontsHook: Promise<unknown> | null = null;

  constructor(callbacks: BlueprintControllerCallbacks) {
    this.callbacks = callbacks;
  }

  connect(root: HTMLElement | null): void {
    if (this.root === root) return;

    this.stopObservers();
    this.root = root;
    if (root && this.loading) {
      this.startObservers();
      this.analyzeNow();
    }
  }

  configure(config: BlueprintControllerConfig): void {
    const nextOptions = isResolvedOptions(config.options ?? {})
      ? (config.options as ResolvedBlueprintOptions)
      : resolveOptions(config.options);
    const optionsChanged =
      this.analyzedSignature === "" ||
      geometrySignature(nextOptions) !== this.analyzedSignature;
    const becameLoading = config.loading && !this.loading;

    this.options = nextOptions;
    this.loading = config.loading;
    this.observeMutations = config.observeMutations ?? true;
    this.onError = config.onError;

    if (!this.loading) {
      this.stopObservers();
      this.cancelScheduled();
      return;
    }

    this.startObservers();

    if (
      becameLoading ||
      optionsChanged ||
      this.renderable === null ||
      this.analyzedRoot !== this.root
    ) {
      // The first measurement runs synchronously inside the layout effect so the
      // overlay exists before the browser paints the hidden content.
      this.analyzeNow();
    }
  }

  replay(): void {
    if (!this.loading) return;
    this.analyzeNow();
  }

  dispose(): void {
    // Safe in React Strict Mode: disposal releases every resource but leaves
    // the controller reusable by the next mount pass.
    this.stopObservers();
    this.cancelScheduled();
    this.loading = false;
    this.root = null;
    this.renderable = null;
    this.analyzedRoot = null;
    this.analyzedSignature = "";
    this.lastWidth = -1;
    this.lastHeight = -1;
  }

  getState(): BlueprintControllerState {
    return { renderable: this.renderable, status: this.status };
  }

  private setStatus(status: AnimationStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.callbacks.onState({ renderable: this.renderable, status });
  }

  private publish(): void {
    this.callbacks.onState({
      renderable: this.renderable,
      status: this.status,
    });
  }

  private startObservers(): void {
    const root = this.root;
    if (!root || typeof window === "undefined") return;

    if (!this.resizeObserver && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const width = entry.contentRect.width;
        const height = entry.contentRect.height;
        if (
          Math.abs(width - this.lastWidth) < 0.5 &&
          Math.abs(height - this.lastHeight) < 0.5
        ) {
          return;
        }
        this.schedule();
      });
    }
    this.resizeObserver?.observe(root);

    if (this.observeMutations) {
      if (!this.mutationObserver && typeof MutationObserver !== "undefined") {
        this.mutationObserver = new MutationObserver((mutations) => {
          if (!this.loading) return;
          if (mutations.some(relevantMutation)) this.schedule();
        });
      }
      this.mutationObserver?.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: false,
      });
    } else if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
  }

  private stopObservers(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.mutationObserver?.disconnect();
    this.mutationObserver = null;
  }

  private cancelScheduled(): void {
    if (this.rafId === null) return;
    if (typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
  }

  private schedule(): void {
    if (!this.loading || !this.root) return;
    if (this.rafId !== null) return;
    if (typeof requestAnimationFrame !== "function") {
      this.analyzeNow();
      return;
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.analyzeNow();
    });
  }

  private analyzeNow(): void {
    if (!this.loading) return;
    const root = this.root;
    if (!root) return;

    this.cancelScheduled();
    this.setStatus("measuring");

    try {
      const rect = root.getBoundingClientRect();
      const signature = geometrySignature(this.options);

      if (rect.width <= 0 || rect.height <= 0) {
        this.renderable = null;
        this.analyzedRoot = root;
        this.analyzedSignature = signature;
        this.lastWidth = rect.width;
        this.lastHeight = rect.height;
        this.setStatus("complete");
        this.publish();
        return;
      }

      this.setStatus("building");
      const snapshot = analyzeRoot(root, { ignoreVisibilityHidden: true });
      const document = createBlueprintDocument(snapshot);
      this.renderable = generateBlueprint(document, this.options);

      this.analyzedRoot = root;
      this.analyzedSignature = signature;
      this.lastWidth = rect.width;
      this.lastHeight = rect.height;
      this.status = "complete";
      this.publish();
      this.watchFonts();
    } catch (error) {
      const normalized = toError(error);
      this.setStatus("idle");
      this.onError?.(normalized);
    }
  }

  private watchFonts(): void {
    if (typeof document === "undefined") return;
    const fonts = document.fonts;
    if (!fonts || fonts.status !== "loading") return;
    if (this.fontsHook === fonts.ready) return;

    const ready = fonts.ready;
    this.fontsHook = ready;
    void ready
      .then(() => {
        if (this.fontsHook !== ready) return;
        this.fontsHook = null;
        if (this.loading && this.root) this.schedule();
      })
      .catch(() => {
        this.fontsHook = null;
      });
  }
}
