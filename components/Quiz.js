'use client';
import { useEffect, useRef, useState } from 'react';
import Telefono from './Telefono';
import { evento } from '@/lib/pixel';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const telefonoValido = (v) => { const d = v.replace(/\D/g, ''); return v.startsWith('+') && d.length >= 8 && d.length <= 15; };

export default function Quiz({ preguntas }) {
  // paso 0 = portada, 1..n = preguntas, n+1 = datos de contacto
  const [paso, setPaso] = useState(0);
  const [resp, setResp] = useState({});
  const [otro, setOtro] = useState({});
  const [datos, setDatos] = useState({ nombre: '', email: '', whatsapp: '', instagram: '', web: '' });
  const [zona, setZona] = useState('America/Argentina/Buenos_Aires');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const avance = useRef(null);
  const n = preguntas.length;

  useEffect(() => {
    try { setZona(Intl.DateTimeFormat().resolvedOptions().timeZone || zona); } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { window.scrollTo(0, 0); setError(''); }, [paso]);
  useEffect(() => () => clearTimeout(avance.current), []);

  const q = paso >= 1 && paso <= n ? preguntas[paso - 1] : null;
  const valor = (p) => (resp[p.id] === '__otro' ? (otro[p.id] || '').trim() : String(resp[p.id] || '').trim());

  function elegir(op) {
    setResp((r) => ({ ...r, [q.id]: op }));
    if (op === '__otro') return;
    clearTimeout(avance.current);
    avance.current = setTimeout(() => setPaso((p) => p + 1), 260);
  }

  function seguir() {
    if (!valor(q)) return setError(q.tipo === 'texto_largo' ? 'Contanos un poco sobre tu experiencia.' : 'Elegí una opción.');
    if (q.tipo === 'texto_largo' && valor(q).length < 15) return setError('Contanos un poco más: cuanto más concreto, mejor sale tu plan.');
    setPaso(paso + 1);
  }

  async function enviar(e) {
    e.preventDefault();
    setError('');
    if (!datos.nombre.trim()) return setError('Completá tu nombre.');
    if (!EMAIL.test(datos.email.trim())) return setError('Revisá tu email.');
    if (!telefonoValido(datos.whatsapp)) return setError('Revisá tu número de WhatsApp.');
    if (datos.instagram.trim().replace('@', '').length < 2) return setError('Completá tu usuario de Instagram.');

    const respuestas = Object.fromEntries(preguntas.map((p) => [p.id, valor(p)]));
    const sp = new URLSearchParams(window.location.search);
    const origen = ['utm_source', 'utm_campaign', 'utm_content'].map((k) => sp.get(k)).filter(Boolean).join(' / ');

    setEnviando(true);
    try {
      const r = await fetch('/api/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...datos, respuestas, origen }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      evento('Lead');
      window.location.assign('/plan/' + j.token);
      return;
    } catch (err) {
      setError(err.message || 'No pudimos enviar tus respuestas. Probá de nuevo.');
    }
    setEnviando(false);
  }

  if (paso === 0) {
    return (
      <div className="qz">
        <div className="qz-hero">
          <div className="logo">entrepreguntas<span>.</span></div>
          <p className="qz-kicker">Diagnóstico gratuito · 3 minutos</p>
          <h1>¿Tu experiencia corporativa ya puede ser un negocio de consultoría?</h1>
          <p className="qz-bajada">Respondé {n} preguntas y recibí un plan hecho para vos: a quién ayudar, qué ofrecer y qué hacer en tus primeros 90 días.</p>
          <button className="btn naranja qz-cta" onClick={() => setPaso(1)}>Empezar mi diagnóstico</button>
          <p className="qz-nota">Lo ves en pantalla apenas terminás y te llega por mail.</p>
        </div>
        <div className="qz-incluye">
          <div><b>01</b><h3>Tu nicho</h3><p>A quién conviene ayudar primero con lo que ya sabés hacer.</p></div>
          <div><b>02</b><h3>Tu primer servicio</h3><p>Qué ofrecer, qué resultado deja y cómo se entrega.</p></div>
          <div><b>03</b><h3>Tus primeros 90 días</h3><p>Las acciones de posicionamiento, visibilidad y ventas para arrancar.</p></div>
        </div>
        <p className="g-firma">Tu experiencia ya vale. Falta que se note afuera.</p>
      </div>
    );
  }

  const progreso = Math.round(((paso - 1) / (n + 1)) * 100);

  return (
    <div className="qz">
      <div className="qz-barra">
        <button className="link qz-atras" onClick={() => setPaso(paso - 1)} aria-label="Volver">← Atrás</button>
        <div className="qz-progreso"><div style={{ width: progreso + '%' }} /></div>
        <span className="muted">{Math.min(paso, n)}/{n}</span>
      </div>

      {q && (
        <div className="qz-paso" key={q.id}>
          <h2 className="qz-preg">{q.texto}</h2>
          {q.ayuda && <p className="sub">{q.ayuda}</p>}

          {q.tipo === 'opciones' && (
            <div className="qz-opciones">
              {[...q.opciones, ...(q.otro ? ['__otro'] : [])].map((op) => (
                <button type="button" key={op} className={'qz-op' + (resp[q.id] === op ? ' sel' : '')} onClick={() => elegir(op)}>
                  {op === '__otro' ? 'Otra' : op}
                </button>
              ))}
              {resp[q.id] === '__otro' && (
                <>
                  <input type="text" autoFocus placeholder="¿Cuál?" value={otro[q.id] || ''}
                    onChange={(e) => setOtro((o) => ({ ...o, [q.id]: e.target.value }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') seguir(); }} />
                  <button className="btn grande" onClick={seguir}>Continuar</button>
                </>
              )}
            </div>
          )}

          {q.tipo === 'texto_largo' && (
            <>
              <textarea autoFocus rows={5} placeholder={q.placeholder} value={resp[q.id] || ''}
                onChange={(e) => setResp((r) => ({ ...r, [q.id]: e.target.value }))} />
              <button className="btn grande" onClick={seguir}>Continuar</button>
            </>
          )}
          {error && <div className="error">{error}</div>}
        </div>
      )}

      {paso === n + 1 && (
        <form className="qz-paso" onSubmit={enviar} noValidate>
          <h2 className="qz-preg">Último paso: ¿a dónde te mandamos tu plan?</h2>
          <p className="sub">Lo ves en pantalla apenas termines y te queda guardado en tu mail.</p>
          <label className="q" htmlFor="d-nombre">Nombre y apellido</label>
          <input id="d-nombre" type="text" autoComplete="name" value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} />
          <label className="q" htmlFor="d-email">Email</label>
          <input id="d-email" type="email" autoComplete="email" value={datos.email} onChange={(e) => setDatos({ ...datos, email: e.target.value })} />
          <label className="q" htmlFor="d-wa">WhatsApp</label>
          <Telefono id="d-wa" zona={zona} onChange={(v) => setDatos((d) => ({ ...d, whatsapp: v }))} />
          <label className="q" htmlFor="d-ig">Usuario de Instagram</label>
          <input id="d-ig" type="text" autoCapitalize="none" placeholder="@tuusuario" value={datos.instagram} onChange={(e) => setDatos({ ...datos, instagram: e.target.value })} />
          <input type="text" name="web" tabIndex={-1} autoComplete="off" className="oculto" value={datos.web} onChange={(e) => setDatos({ ...datos, web: e.target.value })} />
          {error && <div className="error">{error}</div>}
          <button className="btn naranja grande" disabled={enviando}>{enviando ? 'Enviando…' : 'Ver mi plan'}</button>
          <p className="muted" style={{ marginTop: 12, textAlign: 'center' }}>Usamos tus datos solo para mandarte el plan y contactarte. <a href="/privacidad">Privacidad</a></p>
        </form>
      )}
    </div>
  );
}
