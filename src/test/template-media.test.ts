import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { templates } from "../lib/template-catalog";

function pointers(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? pointers(path) : path.endsWith(".asset.json") ? [path] : [];
  });
}

describe("restored template media", () => {
  it("keeps every original media pointer owned by this project", () => {
    const files = pointers("src/assets/feeldream");
    expect(files).toHaveLength(523);
    for (const file of files) {
      expect(JSON.parse(readFileSync(file, "utf8")).project_id).toBe("07881217-d863-4119-91c0-63951950e6f2");
    }
  });
  it("resolves template media references to actual imported assets", () => {
    const urls = new Set(pointers("src/assets").map(file => JSON.parse(readFileSync(file, "utf8")).url));
    for (const template of templates) {
      const source = readFileSync(`public${template.path}`, "utf8");
      for (const url of source.match(/\/__l5e\/assets-v1\/[^\s"'<>\)]+/g) ?? []) {
        expect(urls.has(url), `${template.id}: ${url}`).toBe(true);
      }
    }
  });
  it("does not load a second template runtime before inline initialization", () => {
    for (const path of ["public/buatsayangku/play/index.html", "public/punyasesuatu/play.html"]) {
      expect(readFileSync(path, "utf8")).not.toContain('<script src="/punyasesuatu/production/script.js">');
    }
  });
});
