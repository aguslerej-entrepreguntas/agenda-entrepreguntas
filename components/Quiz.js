'use client';
import { useEffect, useRef, useState } from 'react';
import Telefono from './Telefono';
import { evento } from '@/lib/pixel';
import { BASE } from '@/lib/base';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const telefonoValido = (v) => { const d = v.replace(/\D/g, ''); return v.startsWith('+') && d.length >= 8 && d.length <= 15; };
const OTRO = '__otro';

export default function Quiz({ preguntas }) {
  // paso 0 = portada, 1..n = preguntas, n+1 = datos de contacto
  const [paso, setPaso] = useState(0);
  const [resp, setResp] = useState({});   // opciones/texto/numero: string · multi: array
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

  /** Valor final de una pregunta, como lo espera el servidor. */
  function valor(p) {
    const v = resp[p.id];
    if (p.tipo === 'multi') {
      const lista = (v || []).filter((x) => x !== OTRO);
      if ((v || []).includes(OTRO) && (otro[p.id] || '').trim()) lista.push(otro[p.id].trim());
      return lista;
    }
    if (p.tipo === 'rubros') return (v || []).filter((f) => (f?.rubro || '').trim()).map((f) => ({ rubro: f.rubro.trim(), anios: String(f.anios ?? '').trim() }));
    return String(v ?? '').trim();
  }

  function setRubro(i, campo, val) {
    setError('');
    setResp((r) => {
      const filas = [...(r[q.id] || [])];
      filas[i] = { ...(filas[i] || {}), [campo]: val };
      return { ...r, [q.id]: filas };
    });
  }

  function elegir(op) {
    setResp((r) => ({ ...r, [q.id]: op }));
    clearTimeout(avance.current);
    avance.current = setTimeout(() => setPaso((p) => p + 1), 260);
  }

  function alternar(op) {
    setError('');
    setResp((r) => {
      const actual = r[q.id] || [];
      return { ...r, [q.id]: actual.includes(op) ? actual.filter((x) => x !== op) : [...actual, op] };
    });
  }

  function seguir() {
    const v = valor(q);
    if (q.tipo === 'multi') {
      if ((resp[q.id] || []).includes(OTRO) && !(otro[q.id] || '').trim()) return setError('Contanos cuál es la otra.');
      if (!v.length) return setError('Elegí al menos una opción.');
    } else if (q.tipo === 'rubros') {
      const filas = resp[q.id] || [];
      if (!v.length) return setError('Contanos al menos un rubro donde trabajaste.');
      const sinAnios = filas.some((f) => (f?.rubro || '').trim() && (String(f.anios ?? '').trim() === '' || !(Number(f.anios) >= 0) || Number(f.anios) > 60));
      if (sinAnios) return setError('Poné los años en cada rubro que escribiste.');
      if (filas.some((f) => !(f?.rubro || '').trim() && String(f?.anios ?? '').trim() !== '')) return setError('Te faltó escribir el rubro en una de las filas.');
    } else if (q.tipo === 'numero') {
      const num = Number(v.replace(',', '.'));
      if (v === '' || !Number.isFinite(num) || num < q.min || num > q.max) return setError('Poné un número de ' + q.unidad + '.');
    } else {
      if (!v) return setError('Completá tu respuesta para seguir.');
      if (q.tipo === 'texto_largo' && v.length < 15) return setError('Contanos un poco más: cuanto más concreto, mejor sale tu plan.');
    }
    setPaso(paso + 1);
  }

  const alEnter = (e) => { if (e.key === 'Enter') { e.preventDefault(); seguir(); } };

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
      const r = await fetch(BASE + '/api/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...datos, respuestas, origen }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      evento('Lead');
      window.location.assign(BASE + '/plan/' + j.token);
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
          <p className="qz-kicker">Diagnóstico gratuito · 4 minutos</p>
          <h1>¿Tu experiencia corporativa ya puede ser un negocio de consultoría?</h1>
          <p className="qz-bajada">Respondé {n} preguntas y recibí tu propuesta armada: a quién venderle, qué prometerle, con qué método y cuánto cobrar.</p>
          <button className="btn naranja qz-cta" onClick={() => setPaso(1)}>Empezar mi diagnóstico</button>
          <p className="qz-nota">Lo ves en pantalla apenas terminás y te llega por mail.</p>
        </div>
        <div className="qz-incluye">
          <div><b>01</b><h3>Tu nicho</h3><p>A quién venderle primero, según los rubros donde trabajaste.</p></div>
          <div><b>02</b><h3>Tu método</h3><p>La promesa y los 3 pilares de tu servicio, con un primer resultado rápido.</p></div>
          <div><b>03</b><h3>Tu precio</h3><p>Cuánto cobrar, por cuánto tiempo y cuántos clientes necesitás para tu objetivo.</p></div>
        </div>
        <p className="g-firma">Tu experiencia ya vale. Falta que se note afuera.</p>
      </div>
    );
  }

  const progreso = Math.round(((paso - 1) / (n + 1)) * 100);
  const sel = q?.tipo === 'multi' ? (resp[q.id] || []) : [];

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
              {q.opciones.map((op) => (
                <button type="button" key={op} className={'qz-op' + (resp[q.id] === op ? ' sel' : '')} onClick={() => elegir(op)}>{op}</button>
              ))}
            </div>
          )}

          {q.tipo === 'multi' && (
            <>
              <div className="qz-opciones">
                {[...q.opciones, ...(q.otro ? [OTRO] : [])].map((op) => (
                  <button type="button" key={op} aria-pressed={sel.includes(op)} className={'qz-op qz-multi' + (sel.includes(op) ? ' sel' : '')} onClick={() => alternar(op)}>
                    <span className="qz-check" aria-hidden="true">{sel.includes(op) ? '✓' : ''}</span>
                    {op === OTRO ? 'Otra' : op}
                  </button>
                ))}
                {sel.includes(OTRO) && (
                  <input type="text" autoFocus placeholder="¿Cuál?" value={otro[q.id] || ''}
                    onChange={(e) => setOtro((o) => ({ ...o, [q.id]: e.target.value }))} onKeyDown={alEnter} />
                )}
              </div>
              <button className="btn grande" onClick={seguir}>Continuar{sel.length ? ` (${sel.length})` : ''}</button>
            </>
          )}

          {q.tipo === 'numero' && (
            <>
              <div className="qz-numero">
                <input type="number" inputMode="numeric" autoFocus min={q.min} max={q.max} placeholder="0"
                  value={resp[q.id] ?? ''} onChange={(e) => setResp((r) => ({ ...r, [q.id]: e.target.value }))} onKeyDown={alEnter} />
                <span>{q.unidad}</span>
              </div>
              <button className="btn grande" onClick={seguir}>Continuar</button>
            </>
          )}

          {q.tipo === 'rubros' && (
            <>
              <div className="qz-rubros">
                <div className="qz-rubros-cab"><span>Rubro</span><span>Años</span></div>
                {Array.from({ length: q.filas }, (_, i) => {
                  const f = (resp[q.id] || [])[i] || {};
                  return (
                    <div className="qz-rubros-fila" key={i}>
                      <input type="text" autoFocus={i === 0} aria-label={'Rubro ' + (i + 1)} placeholder={q.placeholder?.[i]}
                        value={f.rubro || ''} onChange={(e) => setRubro(i, 'rubro', e.target.value)} onKeyDown={alEnter} />
                      <input type="number" inputMode="numeric" min={0} max={60} aria-label={'Años en el rubro ' + (i + 1)} placeholder="0"
                        value={f.anios ?? ''} onChange={(e) => setRubro(i, 'anios', e.target.value)} onKeyDown={alEnter} />
                    </div>
                  );
                })}
              </div>
              <button className="btn grande" onClick={seguir}>Continuar</button>
            </>
          )}

          {q.tipo === 'texto' && (
            <>
              <input type="text" className="qz-texto" autoFocus placeholder={q.placeholder} value={resp[q.id] || ''}
                onChange={(e) => setResp((r) => ({ ...r, [q.id]: e.target.value }))} onKeyDown={alEnter} />
              <button className="btn grande" onClick={seguir}>Continuar</button>
            </>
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
          <p className="muted" style={{ marginTop: 12, textAlign: 'center' }}>Usamos tus datos solo para mandarte el plan y contactarte. <a href={BASE + '/privacidad'}>Privacidad</a></p>
        </form>
      )}
    </div>
  );
}
