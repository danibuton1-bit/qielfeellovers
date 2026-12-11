import { describe, expect, it } from "vitest";
import { filterTemplates, templates } from "../lib/template-catalog";
import { readFileSync } from "node:fs";

describe("Qielfeel template catalog", () => {
  it("keeps every romantic template family without duplicate play pages", () => {
    expect(templates).toHaveLength(32);
    expect(new Set(templates.map(t => t.id)).size).toBe(32);
  });
  it("searches template titles regardless of letter case", () => {
    expect(filterTemplates(" HAI, BUAT KAMU ", "Semua").map(t => t.id)).toEqual(["haibuatkamu"]);
  });
  it("filters birthday templates", () => {
    expect(filterTemplates("", "Ulang Tahun").map(t => t.id)).toEqual(["hbd"]);
  });
  it("never labels redirect-only templates usable", () => {
    expect(templates.filter(t => !t.available).map(t => t.id)).toEqual(["apapuntetap", "ayokita", "ikanhiu"]);
  });
  it("opens the actual local play page when the original index was a redirect", () => {
    expect(templates.find(t => t.id === "buatsayangku")?.path).toBe("/buatsayangku/play/index.html");
  });
  it("removes external owner dashboard redirects from imported message sources", () => {
    for (const t of templates) {
      const source = readFileSync(`public${t.path}`, "utf8");
      expect(source).not.toMatch(/location\.(?:replace|href)\(["']https?:\/\/[^"']*(?:feeldream|htmlku)/i);
      expect(source).not.toMatch(/http-equiv=["']refresh["']/i);
    }
  });
});
