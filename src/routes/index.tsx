import { getHomeAnimation } from '../lib/ai-studio.functions';
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ArrowDown, ArrowRight, BookOpen, Check, ChevronRight, Eye, Heart, Menu, Music2, Search, Sparkles, X } from "lucide-react";
import logo from "../assets/qielfeel/qielfeel-official-logo.jpg.asset.json";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { publicCatalogExtras } from "../lib/admin.functions";
import { thumbUrl } from "../lib/catalog-client";
import { openChat } from "../lib/chat-bus";
import { filterTemplates, templates, categories } from "../lib/template-catalog";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ q: z.string().optional(), category: z.string().optional(), voucher: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Qielfeel lovers · Sedikit rasa, sejuta cerita" },
    { name: "description", content: "Temukan template pesan cinta, rindu, dan ulang tahun. Pilih kejutan kecil untuk orang tersayang bersama Qielfeel lovers." },
    { property: "og:title", content: "Qielfeel lovers" },
    { property: "og:description", content: "Sedikit rasa, sejuta cerita. Jelajahi template pesan untuk orang tersayang." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const { q = "", category = "Semua" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const { voucher } = Route.useSearch();
  useEffect(() => { if (voucher && /^[A-Z0-9-]{3,30}$/i.test(voucher)) openChat({ tab: "ai", premium: true, voucher: voucher.toUpperCase() }); }, [voucher]);
  const shown = filterTemplates(q, category);
  const extras = useQuery({ queryKey: ["catalog-extras"], queryFn: useServerFn(publicCatalogExtras) });
  const animation = useQuery({queryKey:["home-animation"],queryFn:useServerFn(getHomeAnimation),staleTime:30000});
  const premium = new Set(extras.data?.premiumIds ?? []);
  const custom = (extras.data?.templates ?? []).filter(t => (category === "Semua" || t.category === category) && t.title.toLowerCase().includes(q.toLowerCase()));
  return <div className="q-site" data-theme={animation.data?.theme ?? "royale"} data-home-animation={animation.data?.enabled ? animation.data.style : "none"}>
    <header className="q-header">
      <Link to="/" className="q-brand" aria-label="Qielfeel lovers, beranda">
        <img src={logo.url} width={48} height={48} alt="Logo hati kristal Qielfeel lovers" fetchPriority="high" />
        <span>Qielfeel<span className="q-brand-sub">LOVERS</span></span>
      </Link>
      <nav className="q-desktop-nav" aria-label="Navigasi utama"><a href="#template" className="q-nav-active">Template</a><button onClick={() => setHelp(true)}>Cara menggunakan</button><Link to="/riwayat">📁 Hasil Saya</Link><span className="q-nav-note"><Heart size={14} /> Dibuat untuk yang tersayang</span></nav>
      <button className="q-menu" aria-label="Buka menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Menu size={22} /></button>
      {menu && <nav className="q-mobile-nav" aria-label="Menu ponsel"><a href="#template" onClick={() => setMenu(false)}>Pilih template</a><Link to="/riwayat">📁 Hasil Kustomisasi Saya</Link><button onClick={() => { setHelp(true); setMenu(false); }}>Cara menggunakan</button></nav>}
    </header>
    <main className="q-main">
      <section className="q-welcome"><div className="q-floating-hearts" aria-hidden="true"><span>♥</span><span>♥</span><span>♥</span><span>♥</span><span>♥</span></div>
        <div className="q-welcome-copy"><span className="q-eyebrow"><span /> RUANG KECIL UNTUK RASA YANG BESAR</span><h1>Selamat datang di<br /><span className="q-animated-title">Qielfeel lovers.</span><img className="q-runner" src={logo.url} alt="" width={64} height={64} aria-hidden="true" /> <Heart className="q-heading-heart" size={32} /></h1><p>Bangun, senyum, lalu kirimkan sedikit rasa sayangmu hari ini.<br className="q-desktop-break" /> Karena hal sederhana bisa jadi kenangan paling berharga.</p><a href="#template" className="q-primary">Temukan template favoritmu <ArrowDown size={17} /></a><div className="q-welcome-foot"><span><Check size={14} /> Tanpa perlu menulis kode</span><span><Music2 size={14} /> Animasi & musik</span></div></div>
        <div className="q-welcome-art" aria-hidden="true"><span className="q-art-star q-star-one">✧</span><span className="q-art-star q-star-two">✦</span><div className="q-logo-orbit"><img src={logo.url} alt="" width={240} height={240} /></div><span className="q-art-label"><Heart size={13} /> sedikit rasa, sejuta cerita</span></div>
      </section>
      <section id="template" className="q-catalog">
        <div className="q-section-heading"><div><span className="q-eyebrow">PILIH. BUKA. BUAT DIA TERSENYUM.</span><h2>Temukan <span>template-mu</span> <Sparkles size={25} /></h2><p>Pilih cara paling manis untuk mengungkapkan perasaanmu.</p></div><span className="q-total">{templates.length} pilihan cerita <Heart size={14} /></span></div>
        <div className="q-quick-actions"><button onClick={() => setHelp(true)}><BookOpen size={17} /> Cara menggunakan <ChevronRight size={14} /></button><span><Music2 size={17} /> Musik bawaan di setiap demo</span><Link to="/riwayat" className="q-demo">📁 Lihat Hasil Kustomisasi Saya</Link></div>
        <div className="q-toolbar"><div className="q-categories" aria-label="Kategori template">{categories.map(c => <button key={c} aria-pressed={category === c} className={category === c ? "q-category-active" : ""} onClick={() => navigate({ search: prev => ({ ...prev, category: c === "Semua" ? undefined : c }) })}>{c === "Semua" && <Heart size={14} />}{c}</button>)}</div><label className="q-search"><Search size={18} /><input aria-label="Cari template" placeholder="Cari cerita untuknya…" value={q} onChange={e => navigate({ search: prev => ({ ...prev, q: e.target.value || undefined }) })} /></label></div>
        <div className="q-results" aria-live="polite">Menampilkan {shown.length} template <span>Temukan yang paling mewakili rasamu</span></div>
        {custom.length > 0 && <div className="q-grid" style={{ marginBottom: 24 }}>{custom.map(t => <article key={t.slug} className="q-template" aria-label={t.title}><div className="q-card-top"><span className="q-number">Baru</span><span className="q-free">{t.premium ? "💎 Premium" : "Free"}</span><span className="q-card-category">{t.category}</span></div><div className="q-card-body"><div className="q-thumbnail">{t.thumbnail ? <img src={thumbUrl(t.slug, t.thumbnail)} alt="" width={100} height={126} loading="lazy" /> : <Heart size={34} />}<span><Heart size={10} /> for you</span></div><div className="q-card-copy"><h3>{t.title}</h3><p>Template baru dari Qielfeel lovers.</p><div className="q-card-actions"><a className="q-demo" href={`/api/public/f/templates/${t.slug}/`} target="_blank" rel="noreferrer"><Eye size={16} /> Demo</a><Link className="q-create" to="/buat/$templateSlug" params={{ templateSlug: `admin-${t.slug}` }} aria-label={`Buat ${t.title}`}><Sparkles size={16} /> {t.premium ? "💎 Buat" : "Buat"}</Link></div></div></div></article>)}</div>}
        <div className="q-grid">{shown.map(item => <article key={item.id} className="q-template" aria-label={item.title}><div className="q-card-top"><span className="q-number">#{templates.indexOf(item) + 1}</span><span className={item.available ? "q-free" : "q-unavailable"}>{!item.available ? "Belum tersedia" : premium.has(item.id) ? "💎 Premium" : "Free"}</span><span className="q-card-category">{item.category}</span></div><div className="q-card-body"><div className="q-thumbnail"><img src={item.image} alt="" width={100} height={126} loading="lazy" /><span><Heart size={10} /> for you</span></div><div className="q-card-copy"><h3>{item.title}</h3><p>{item.description}</p><div className="q-card-actions">{item.available ? <Link to="/$" params={{ _splat: item.path.replace(/^\//, "") }} className="q-demo" aria-label={`Demo ${item.title}`}><Eye size={16} /> Demo</Link> : <button className="q-demo" disabled><Eye size={16} /> Demo</button>}{item.available ? <Link className="q-create" to="/buat/$templateSlug" params={{ templateSlug: item.id }} aria-label={`Buat ${item.title}`}><Sparkles size={16} /> {premium.has(item.id) ? "💎 Buat" : "Buat"}</Link> : <button className="q-create" disabled><Sparkles size={16} /> Buat</button>}</div></div></div>{!item.available && <p className="q-missing">Repo hanya berisi pengalihan; isi template tidak disertakan.</p>}</article>)}</div>
        {shown.length === 0 && <div className="q-empty"><Search size={28} /><h3>Belum menemukan cerita itu.</h3><p>Coba kata lain atau lihat semua template.</p><button onClick={() => navigate({ search: {} })}>Lihat semua template <ArrowRight size={16} /></button></div>}
      </section>
      <section className="q-bottom-note"><Heart size={21} /><p>Tak perlu kata yang sempurna.<br /><strong>Cukup yang datang dari hati.</strong></p><Sparkles size={21} /></section>
    </main>
    <footer className="q-footer"><span>Qielfeel lovers <Heart size={12} /></span><p>Tempat sederhana untuk rasa yang istimewa.</p><a href="#template">Kembali ke template ↑</a></footer>
    {help && <div className="q-modal-backdrop" onClick={() => setHelp(false)}><section className="q-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={e => e.stopPropagation()}><button className="q-modal-close" aria-label="Tutup bantuan" autoFocus onClick={() => setHelp(false)}><X size={22} /></button><span className="q-eyebrow">SEDIKIT PANDUAN UNTUKMU</span><h2 id="help-title">Mulai dari sebuah cerita.</h2><ol><li>Pilih template yang sesuai dengan perasaanmu.</li><li>Tekan <strong>Demo</strong> untuk membuka pesan aslinya.</li><li>Sentuh hati atau amplop di dalam demo untuk memulai animasi dan musik.</li></ol><p>Tekan <strong>Buat</strong> untuk mengganti nama dan pesan, memilih foto serta musik, lalu membagikan tautan. Balasan website dapat dibaca di <strong>Hasil Kustomisasi Saya</strong>. Template 💎 Premium bisa dicoba Demo-nya; untuk membuat, buka chat AI di pojok kanan bawah.</p><button className="q-primary" onClick={() => setHelp(false)}>Mengerti <Heart size={16} /></button></section></div>}
  </div>;
}