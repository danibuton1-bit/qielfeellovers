import importedSite from "./imported-site.json";

type Page = { src: string; title: string };
const pages: Record<string, Page> = importedSite.pages;
const media: Record<string, string> = importedSite.media;

export function resolveImportedPath(path: string) {
  const normalized = path.replace(/^\/+|\/+$/g, "");
  return { page: pages[normalized], media: media[normalized] };
}