'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BASE } from '@/lib/base';

const ITEMS = [
  ['/admin/equipo', 'Equipo'],
  ['/admin/eventos', 'Eventos'],
  ['/admin/reservas', 'Reservas'],
  ['/admin/diagnosticos', 'Diagnósticos'],
  ['/admin/google', 'Google'],
];

export default function Nav() {
  const path = usePathname();
  async function salir() {
    await fetch(BASE + '/api/logout', { method: 'POST' });
    window.location.href = BASE + '/login';
  }
  return (
    <>
      <div className="top">
        <Link href="/admin" className="logo">entrepreguntas<span>.</span> <span style={{ color: 'var(--gris)', fontWeight: 600 }}>agenda</span></Link>
        <button className="link" onClick={salir}>Salir</button>
      </div>
      <nav className="nav">
        {ITEMS.map(([href, label]) => (
          <Link key={href} href={href} className={path.startsWith(href) ? 'activo' : ''}>{label}</Link>
        ))}
      </nav>
    </>
  );
}
