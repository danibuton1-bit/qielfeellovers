import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import logo from '../../assets/qielfeel/qielfeel-official-logo.jpg.asset.json';
export function MessageShell({ children }: { children: ReactNode }) { return <div className="q-site"><header className="q-header"><Link to="/" className="q-brand"><img src={logo.url} alt="Qielfeel lovers" width={48} height={48} fetchPriority="high" /><span>Qielfeel<span className="q-brand-sub">LOVERS</span></span></Link><Link to="/riwayat" className="q-history-link">📁 Hasil Saya</Link></header><main className="q-message-main">{children}</main></div>; }
export function MessageError() { return <MessageShell><h1>Halaman belum dapat dimuat</h1><p>Periksa koneksi lalu muat ulang halaman.</p><Link to="/">Kembali ke katalog</Link></MessageShell>; }
export function MessageNotFound() { return <MessageShell><h1>Pesan atau template tidak ditemukan</h1><Link to="/">Pilih template lainnya</Link></MessageShell>; }
