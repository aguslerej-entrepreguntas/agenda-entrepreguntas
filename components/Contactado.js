'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Contactado({ id, marcado }) {
  const [cargando, setCargando] = useState(false);
  const router = useRouter();
  async function cambiar() {
    setCargando(true);
    await fetch('/api/admin/diagnosticos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, contactado: !marcado }),
    });
    router.refresh();
    setCargando(false);
  }
  return (
    <button className="btn chico claro" disabled={cargando} onClick={cambiar}>
      {marcado ? 'Desmarcar' : 'Marcar contactado'}
    </button>
  );
}
