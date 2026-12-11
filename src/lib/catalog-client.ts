import { queryOptions } from '@tanstack/react-query';
import { publicCatalogExtras } from './admin.functions';
import { myAccount } from './premium.functions';
import { templates } from './template-catalog';
export const catalogExtrasQuery = () => queryOptions({ queryKey: ['catalog-extras'], queryFn: () => publicCatalogExtras(), staleTime: 30_000 });
export const accountQuery = () => queryOptions({ queryKey: ['account'], queryFn: () => myAccount(), staleTime: 30_000 });
export type Extras = Awaited<ReturnType<typeof publicCatalogExtras>>;
export const adminTemplatePath = (slug: string) => `/api/public/f/templates/${slug}/`;
export function thumbUrl(slug: string, thumb: string) { return !thumb ? '' : /^https?:\/\//.test(thumb) ? thumb : adminTemplatePath(slug) + thumb.replace(/^\.?\//, ''); }
// One shape for built-in and admin-uploaded templates; admin ids are "admin-<slug>".
export function resolveTemplate(id: string, extras: Extras | undefined) {
 if (id.startsWith('admin-')) {
  const t = extras?.templates.find(x => x.slug === id.slice(6)); if (!t) return null;
  return { id, title: t.title, path: adminTemplatePath(t.slug), base: adminTemplatePath(t.slug), image: thumbUrl(t.slug, t.thumbnail), premium: t.premium };
 }
 const t = templates.find(x => x.id === id && x.available); if (!t) return null;
 return { id, title: t.title, path: t.path, base: '/', image: t.image, premium: (extras?.premiumIds ?? []).includes(id) };
}
