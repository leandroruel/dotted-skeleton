import { describe, expect, it } from "vitest";
import {
  classifyElementSignals,
  parseAnnotation,
} from "../../src/core/analyzer/classify-element.js";

describe("element classification", () => {
  it("parses known annotations only", () => {
    expect(parseAnnotation(" Image ")).toBe("image");
    expect(parseAnnotation("IMAGE")).toBe("image");
    expect(parseAnnotation("unknown")).toBeUndefined();
    expect(parseAnnotation(null)).toBeUndefined();
  });

  it("ignore always wins", () => {
    expect(
      classifyElementSignals({ tagName: "button", annotation: "ignore" }),
    ).toEqual({ kind: "generic", annotation: "ignore", ignored: true });
  });

  it("forced annotations win over native semantics", () => {
    expect(classifyElementSignals({ tagName: "button", annotation: "avatar" }).kind).toBe(
      "avatar",
    );
  });

  it("uses native semantics", () => {
    expect(classifyElementSignals({ tagName: "img" }).kind).toBe("image");
    expect(classifyElementSignals({ tagName: "button" }).kind).toBe("button");
    expect(classifyElementSignals({ tagName: "textarea" }).kind).toBe("input");
    expect(classifyElementSignals({ tagName: "h2" }).kind).toBe("text");
    expect(classifyElementSignals({ tagName: "article" }).kind).toBe("container");
  });

  it("uses conservative fallbacks", () => {
    expect(
      classifyElementSignals({ tagName: "custom-x", hasText: true }).kind,
    ).toBe("text");
    expect(
      classifyElementSignals({ tagName: "custom-x", hasElementChildren: true }).kind,
    ).toBe("container");
    expect(classifyElementSignals({ tagName: "custom-x" }).kind).toBe("generic");
  });

  it("ignores hidden inputs", () => {
    expect(
      classifyElementSignals({ tagName: "input", inputType: "hidden" }),
    ).toEqual({ kind: "input", ignored: true });
  });

  it("maps ARIA roles when the tag is generic", () => {
    expect(classifyElementSignals({ tagName: "div", role: "button" }).kind).toBe("button");
    expect(classifyElementSignals({ tagName: "div", role: "img" }).kind).toBe("image");
    expect(classifyElementSignals({ tagName: "div", role: "heading" }).kind).toBe("text");
    expect(classifyElementSignals({ tagName: "div", role: "combobox" }).kind).toBe(
      "input",
    );
  });
});
