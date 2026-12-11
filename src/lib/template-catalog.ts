import catalog from "./template-catalog.json";

export const templates = catalog;
export const categories = ["Semua", "Romantis", "Rindu", "Ulang Tahun"];

export function filterTemplates(query: string, category: string) {
  const search = query.trim().toLocaleLowerCase("id-ID");
  const selected = categories.includes(category) ? category : "Semua";
  return templates.filter(item =>
    (selected === "Semua" || item.category === selected) &&
    `${item.title} ${item.id} ${item.category}`.toLocaleLowerCase("id-ID").includes(search),
  );
}