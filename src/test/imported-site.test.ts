import { describe, expect, it } from "vitest";
import { resolveImportedPath } from "../lib/imported-site";
import thousandAudio from "../assets/feeldream/audio/thousand.mp3.asset.json";

describe("Imported source paths", () => {
  it("preserves directory URLs with a trailing slash", () => {
    expect(resolveImportedPath("haibuatkamu/").page?.src).toBe("/haibuatkamu/index.html");
  });
  it("preserves nested page URLs", () => {
    expect(resolveImportedPath("haikamu/play/").page?.src).toBe("/haikamu/play/index.html");
  });
  it("resolves original media paths to the CDN", () => {
    expect(resolveImportedPath("audio/thousand.mp3").media).toBe(thousandAudio.url);
  });
  it("does not substitute an unrelated page for a missing source path", () => {
    expect(resolveImportedPath("not-a-source-page")).toEqual({ page: undefined, media: undefined });
  });
});