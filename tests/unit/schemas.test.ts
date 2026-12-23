import { describe, expect, it } from "vitest";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { transformChannelName } from "@/schemas/channel";
import { createMessageSchema, EMPTY_RICH_TEXT } from "@/schemas/message";

describe("createMessageSchema", () => {
  const isValid = (message: object) => createMessageSchema.safeParse({ channelId: "1", ...message }).success;
  const withText = (text: string) => ({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  });

  it("needs text or an image", () => {
    expect(isValid({ content: withText("Hi") })).toBe(true);
    expect(isValid({ content: EMPTY_RICH_TEXT, attachmentId: "1" })).toBe(true);
    expect(isValid({ content: EMPTY_RICH_TEXT })).toBe(false);
    expect(isValid({ content: withText(" \n ") })).toBe(false);
  });

  it("limits the length", () => {
    expect(isValid({ content: withText("a".repeat(50_000)) })).toBe(false);
  });
});

it("turns channel names into slugs", () => {
  expect(transformChannelName("  Product  Launch!! 2026 -")).toBe("product-launch-2026");
});

it("only redirects within the app", () => {
  expect(getSafeRedirect("/workspace/1?tab=2")).toBe("/workspace/1?tab=2");

  for (const target of ["//evil.test", "/\\evil.test", "https://evil.test", "javascript:alert(1)"]) {
    expect(getSafeRedirect(target)).not.toContain("evil");
    expect(getSafeRedirect(target)).toMatch(/^\/(?!\/)/);
  }
});
