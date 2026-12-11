import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { resolveImportedPath } from "../lib/imported-site";

export const Route = createFileRoute("/$")({
  beforeLoad: ({ params }) => {
    const target = resolveImportedPath(params._splat ?? "");
    if (target.media) throw redirect({ href: target.media });
    if (!target.page) throw notFound();
  },
  head: ({ params }) => {
    const title = "Qielfeel lovers · Demo template";
    return { meta: [
      { title },
      { name: "description", content: "Buka pesan untuk orang tersayang bersama Qielfeel lovers." },
      { property: "og:title", content: title },
      { property: "og:description", content: "Buka pesan untuk orang tersayang bersama Qielfeel lovers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ] };
  },
  component: ImportedPage,
});

function ImportedPage() {
  const { _splat } = Route.useParams();
  const page = resolveImportedPath(_splat ?? "").page;
  if (!page) return null;
  return <div className="q-demo-page"><div className="q-demo-bar"><Link to="/">← Kembali ke katalog</Link><span>Qielfeel lovers · Demo</span></div><iframe className="imported-page" src={page.src} title="Demo template Qielfeel lovers" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" allow="autoplay; fullscreen" /></div>;
}