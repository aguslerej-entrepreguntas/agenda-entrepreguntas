'use client';
import { useEffect, useMemo, useState } from 'react';
import Telefono from './Telefono';
import { BASE } from '@/lib/base';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const telefonoValido = (v) => { const d = v.replace(/\D/g, ''); return v.startsWith('+') && d.length >= 8 && d.length <= 15; };

export default function Reserva({ closer, evento, prefill, dias }) {
  const [zona, setZona] = useState('America/Argentina/Buenos_Aires');
  const [slots, setSlots] = useState(null);
  const [errSlots, setErrSlots] = useState('');
  const [diaSel, setDiaSel] = useState(null);
  const [elegido, setElegido] = useState(null);
  const [paso, setPaso] = useState(1);
  const [nombre, setNombre] = useState(prefill.nombre || '');
  const [email, setEmail] = useState(prefill.email || '');
  const [resp, setResp] = useState(prefill.respuestas || {});
  const yaRespondidas = useMemo(() => new Set(Object.keys(prefill.respuestas || {})), [prefill.respuestas]);
  const [otros, setOtros] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    try { setZona(Intl.DateTimeFormat().resolvedOptions().timeZone || zona); } catch {}
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fmt = (ms, o) => new Intl.DateTimeFormat('es', { timeZone: zona, ...o }).format(new Date(ms));
  const claveDia = (ms) => fmt(ms, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const hora = (ms) => fmt(ms, { hour: '2-digit', minute: '2-digit', hour12: false });
  const fechaLarga = (ms) => {
    const s = fmt(ms, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + hora(ms) + ' h';
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  async function cargar() {
    setSlots(null); setErrSlots(''); setDiaSel(null);
    try {
      const r = await fetch(`${BASE}/api/slots?closer=${encodeURIComponent(closer.slug)}&evento=${encodeURIComponent(evento.slug)}${dias ? '&dias=' + encodeURIComponent(dias) : ''}`, { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setSlots(j.slots);
    } catch (e) {
      setSlots([]); setErrSlots(e.message || 'No pudimos cargar los horarios.');
    }
  }

  const porDia = useMemo(() => {
    const m = new Map();
    (slots || []).forEach((s) => { const k = claveDia(s); if (!m.has(k)) m.set(k, []); m.get(k).push(s); });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots, zona]);

  const diaActivo = diaSel && porDia.has(diaSel) ? diaSel : porDia.keys().next().value;

  function elegir(s) { setElegido(s); setPaso(2); setError(''); window.scrollTo(0, 0); }

  function valor(q) {
    const v = resp[q.id] || '';
    return v === '__otro' ? (otros[q.id] || '').trim() : String(v).trim();
  }

  async function enviar(e) {
    e.preventDefault();
    setError('');
    if (!nombre.trim()) return setError('Completá tu nombre.');
    if (!EMAIL.test(email.trim())) return setError('Revisá tu email.');
    const respuestas = {};
    for (const q of evento.preguntas) {
      respuestas[q.id] = valor(q);
      if (q.requerida && !respuestas[q.id]) return setError('Falta responder: ' + q.texto.split('\n').pop());
      if (q.tipo === 'telefono' && respuestas[q.id] && !telefonoValido(respuestas[q.id])) {
        return setError('Revisá el número de ' + q.texto.split('\n').pop() + '.');
      }
    }
    setEnviando(true);
    try {
      const r = await fetch(BASE + '/api/reservar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ closer: closer.slug, evento: evento.slug, nombre, email, inicio: elegido, zona, respuestas, dias, diag: prefill.diag || '' }),
      });
      const j = await r.json();
      if (r.status === 409) { setPaso(1); cargar(); setErrSlots(j.error); setEnviando(false); return; }
      if (!r.ok) throw new Error(j.error);
      // Página de éxito, con el día y el closer arriba.
      const q = new URLSearchParams({ closer: closer.nombre, evento: evento.nombre, inicio: String(elegido) });
      window.location.assign(BASE + '/gracias?' + q);
      return; // el botón queda en "Agendando…" hasta que abre la página de éxito
    } catch (err) {
      setError(err.message || 'No pudimos agendar la reunión.');
    }
    setEnviando(false);
  }

  return (
    <div className="publica">
      <div className="logo">entrepreguntas<span>.</span></div>

      <div className="card">
        <h1>{evento.nombre}</h1>
        {evento.descripcion && <p className="sub" style={{ whiteSpace: 'pre-line' }}>{evento.descripcion}</p>}
        <div className="meta"><span>Con {closer.nombre}</span><span>{evento.duracion} min</span><span>Google Meet</span></div>
      </div>

      {paso === 1 && (
        <div className="card">
          <h2>Elegí día y horario</h2>
          {slots === null && <p className="sub">Buscando horarios disponibles…</p>}
          {slots && slots.length === 0 && !errSlots && <p className="sub">No hay horarios disponibles en los próximos días.</p>}
          {errSlots && <div className="error">{errSlots}</div>}
          {slots && slots.length > 0 && (
            <>
              <div className="dias">
                {[...porDia.entries()].map(([k, lista]) => (
                  <button type="button" key={k} className={'dia' + (k === diaActivo ? ' sel' : '')} onClick={() => setDiaSel(k)}>
                    <small>{fmt(lista[0], { weekday: 'short' })}</small>
                    <b>{fmt(lista[0], { day: 'numeric' })}</b>
                    <small>{fmt(lista[0], { month: 'short' })}</small>
                  </button>
                ))}
              </div>
              <div className="horas">
                {(porDia.get(diaActivo) || []).map((s) => (
                  <button type="button" key={s} className="hora" onClick={() => elegir(s)}>{hora(s)}</button>
                ))}
              </div>
              <p className="muted" style={{ marginTop: 14 }}>Horarios en tu zona horaria ({zona.replace(/_/g, ' ')}).</p>
            </>
          )}
        </div>
      )}

      {paso === 2 && (
        <form className="card" onSubmit={enviar} noValidate>
          <div className="elegido">
            <span>{fechaLarga(elegido)}</span>
            <button type="button" className="link" onClick={() => setPaso(1)}>Cambiar</button>
          </div>

          <label className="q" htmlFor="f-nombre">Nombre <span className="req">*</span></label>
          <input id="f-nombre" type="text" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <label className="q" htmlFor="f-email">Email <span className="req">*</span></label>
          <input id="f-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />

          {evento.preguntas.filter((q) => !yaRespondidas.has(q.id)).map((q) => (
            <Pregunta key={q.id} q={q} zona={zona}
              valor={resp[q.id] || ''} setValor={(v) => setResp((r) => ({ ...r, [q.id]: v }))}
              otro={otros[q.id] || ''} setOtro={(v) => setOtros((o) => ({ ...o, [q.id]: v }))} />
          ))}

          {error && <div className="error">{error}</div>}
          <button className="btn naranja grande" disabled={enviando}>{enviando ? 'Agendando…' : 'Confirmar reunión'}</button>
        </form>
      )}

      {paso === 3 && (
        <div className="card listo">
          <div className="check">✓</div>
          <h1>¡Listo, quedó agendada!</h1>
          <p className="sub">{fechaLarga(elegido)} con {closer.nombre}.</p>
          <p className="sub" style={{ marginTop: 10 }}>Te mandamos la confirmación y la invitación de Google Calendar a {email.trim()}, con el link de Google Meet. También te vamos a recordar la reunión el día antes y 1 hora antes.</p>
        </div>
      )}
    </div>
  );
}

function Pregunta({ q, zona, valor, setValor, otro, setOtro }) {
  const id = 'q-' + q.id;
  return (
    <div>
      <label className="q" htmlFor={id}>{q.texto} {q.requerida && <span className="req">*</span>}</label>
      {q.tipo === 'opciones' && (
        <>
          {[...q.opciones, ...(q.otro ? ['__otro'] : [])].map((op, i) => (
            <label className="opc" key={op}>
              <input type="radio" id={i === 0 ? id : undefined} name={id} value={op} checked={valor === op} onChange={() => setValor(op)} />
              <span>{op === '__otro' ? 'Otro' : op}</span>
            </label>
          ))}
          {valor === '__otro' && <input type="text" placeholder="Contanos" value={otro} onChange={(e) => setOtro(e.target.value)} />}
        </>
      )}
      {q.tipo === 'desplegable' && (
        <select id={id} value={valor} onChange={(e) => setValor(e.target.value)}>
          <option value="">Elegí una opción</option>
          {q.opciones.map((op) => <option key={op} value={op}>{op}</option>)}
        </select>
      )}
      {q.tipo === 'texto_largo' && <textarea id={id} value={valor} onChange={(e) => setValor(e.target.value)} />}
      {q.tipo === 'texto' && <input id={id} type="text" value={valor} onChange={(e) => setValor(e.target.value)} />}
      {q.tipo === 'telefono' && <Telefono id={id} zona={zona} onChange={setValor} />}
    </div>
  );
}
