'use client';
import { useState } from 'react';
import { BASE } from '@/lib/base';

export default function Login() {
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setCargando(true); setError('');
    const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pass }) });
    if (r.ok) window.location.href = BASE + '/admin';
    else { setError('Contraseña incorrecta.'); setCargando(false); }
  }

  return (
    <div className="publica" style={{ maxWidth: 420 }}>
      <div className="logo">entrepreguntas<span>.</span></div>
      <form className="card" onSubmit={entrar}>
        <h1>Agenda</h1>
        <p className="sub">Panel del equipo</p>
        <label className="campo" htmlFor="pass">Contraseña</label>
        <input id="pass" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
        {error && <div className="error">{error}</div>}
        <button className="btn grande" disabled={cargando}>{cargando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}
