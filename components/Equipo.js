'use client';
import { useEffect, useState } from 'react';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const ZONAS = [
  ['America/Argentina/Buenos_Aires', 'Argentina'],
  ['America/Montevideo', 'Uruguay'],
  ['America/Santiago', 'Chile'],
  ['America/Asuncion', 'Paraguay'],
  ['America/Bogota', 'Colombia'],
  ['America/Lima', 'Perú'],
  ['America/Mexico_City', 'México (CDMX)'],
  ['Europe/Madrid', 'España'],
  ['America/New_York', 'EE.UU. (Este)'],
];
const NUEVO = {
  nombre: '', slug: '', email: '', zona: 'America/Argentina/Buenos_Aires', activo: true, dias_adelante: 4, max_por_dia: 3,
  horario: { 1: [['09:00', '18:00']], 2: [['09:00', '18:00']], 3: [['09:00', '18:00']], 4: [['09:00', '18:00']], 5: [['09:00', '18:00']] },
};

export default function Equipo({ inicial, eventos, google }) {
  const [closers, setClosers] = useState(inicial);
  const [editando, setEditando] = useState(null); // id | 'nuevo' | null
  const [origen, setOrigen] = useState('');
  useEffect(() => setOrigen(window.location.origin), []);

  const activos = eventos.filter((e) => e.activo);

  function guardado(c, esNuevo) {
    setClosers((l) => (esNuevo ? [...l, c] : l.map((x) => (x.id === c.id ? c : x))));
    setEditando(null);
  }

  return (
    <>
      {!google.conectado && (
        <div className="card" style={{ borderColor: 'var(--naranja)' }}>
          <b>Falta conectar Google.</b> Sin eso los links no muestran horarios. <a href="/admin/google">Conectar ahora</a>
        </div>
      )}

      <div className="entre" style={{ marginTop: 20 }}>
        <h2 style={{ margin: 0 }}>Equipo</h2>
        {editando !== 'nuevo' && <button className="btn" onClick={() => setEditando('nuevo')}>+ Agregar closer</button>}
      </div>

      {editando === 'nuevo' && (
        <EditorCloser closer={NUEVO} onCancel={() => setEditando(null)} onSaved={(c) => guardado(c, true)} />
      )}

      {closers.map((c) =>
        editando === c.id ? (
          <EditorCloser key={c.id} closer={c} onCancel={() => setEditando(null)} onSaved={(x) => guardado(x, false)}
            onDeleted={() => { setClosers((l) => l.filter((x) => x.id !== c.id)); setEditando(null); }} />
        ) : (
          <TarjetaCloser key={c.id} c={c} eventos={activos} origen={origen} conectado={google.conectado} onEdit={() => setEditando(c.id)} />
        )
      )}
    </>
  );
}

function resumenHorario(h) {
  const partes = [];
  for (let d = 1; d <= 7; d++) {
    const t = h?.[d] || h?.[String(d)];
    if (t?.length) partes.push(DIAS[d - 1].slice(0, 3) + ' ' + t.map(([a, b]) => `${a}–${b}`).join(', '));
  }
  return partes.length ? partes.join(' · ') : 'Sin horarios cargados';
}

function TarjetaCloser({ c, eventos, origen, conectado, onEdit }) {
  const [acceso, setAcceso] = useState(null);
  const [copiado, setCopiado] = useState('');
  const [masDias, setMasDias] = useState(7);

  async function probar() {
    setAcceso({ cargando: true });
    const r = await fetch(`/api/admin/closers/${c.id}/acceso`);
    const j = await r.json();
    setAcceso(r.ok ? { permiso: j.permiso } : { error: j.error });
  }
  useEffect(() => { if (conectado) probar(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  function copiar(url) {
    navigator.clipboard.writeText(url);
    setCopiado(url); setTimeout(() => setCopiado(''), 1500);
  }

  let pill = null;
  if (acceso?.cargando) pill = <span className="pill gris">Revisando calendario…</span>;
  else if (acceso?.error) pill = <span className="pill rojo">{acceso.error}</span>;
  else if (acceso?.permiso === 'owner' || acceso?.permiso === 'writer') pill = <span className="pill verde">Calendario OK</span>;
  else if (acceso?.permiso === 'reader' || acceso?.permiso === 'freeBusyReader')
    pill = <span className="pill rojo">Solo lectura: falta &quot;Hacer cambios en eventos&quot;</span>;
  else if (acceso?.permiso) pill = <span className="pill rojo">Sin acceso al calendario</span>;

  return (
    <div className="card">
      <div className="entre">
        <div className="fila">
          <h3 style={{ margin: 0 }}>{c.nombre}</h3>
          {!c.activo && <span className="pill gris">Pausado</span>}
          {pill}
        </div>
        <div className="fila">
          {conectado && <button className="btn claro chico" onClick={probar}>Revisar</button>}
          <button className="btn claro chico" onClick={onEdit}>Editar</button>
        </div>
      </div>
      <p className="muted" style={{ margin: '6px 0 0' }}>{c.email} · {resumenHorario(c.horario)}</p>
      <p className="muted" style={{ margin: '4px 0 0' }}>
        Agenda hasta <b>{c.dias_adelante ?? 4} días</b> adelante · {Number(c.max_por_dia ?? 3) ? <>máximo <b>{c.max_por_dia ?? 3} calls por día</b></> : 'sin máximo de calls por día'}
      </p>
      {(acceso?.permiso === 'reader' || acceso?.permiso === 'freeBusyReader' || acceso?.permiso === 'ninguno') && (
        <p className="muted" style={{ marginTop: 8 }}>
          Pedile a {c.nombre} que entre a Google Calendar → ⚙️ Configuración → su calendario → &quot;Compartir con personas específicas&quot; y te dé el permiso <b>Hacer cambios en eventos</b>.
        </p>
      )}
      {c.activo && eventos.map((e) => {
        const url = `${origen}/${c.slug}/${e.slug}`;
        return (
          <div key={e.id} style={{ marginTop: 10 }}>
            <div className="muted">{e.nombre}</div>
            <div className="copiar">
              <code>{url}</code>
              <button className="btn chico" onClick={() => copiar(url)}>{copiado === url ? 'Copiado' : 'Copiar'}</button>
              <a className="btn claro chico" href={url} target="_blank" rel="noreferrer">Abrir</a>
            </div>
            <div className="fila" style={{ gap: 6, marginTop: 6 }}>
              <span className="muted">Para un lead puntual, link con más días:</span>
              <input type="number" min="1" max="60" value={masDias} onChange={(x) => setMasDias(x.target.value)} style={{ width: 70, padding: '5px 8px' }} />
              <span className="muted">días</span>
              <button className="btn claro chico" onClick={() => copiar(`${url}?dias=${Number(masDias) || 7}`)}>
                {copiado === `${url}?dias=${Number(masDias) || 7}` ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EditorCloser({ closer, onCancel, onSaved, onDeleted }) {
  const [c, setC] = useState(() => JSON.parse(JSON.stringify(closer)));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const esNuevo = !closer.id;
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }));

  const tramos = (d) => c.horario?.[d] || c.horario?.[String(d)] || [];
  const setTramos = (d, t) => setC((x) => {
    const h = { ...x.horario }; delete h[String(d)];
    if (t.length) h[d] = t; else delete h[d];
    return { ...x, horario: h };
  });

  async function guardar() {
    setGuardando(true); setError('');
    const r = await fetch(esNuevo ? '/api/admin/closers' : `/api/admin/closers/${c.id}`, {
      method: esNuevo ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c),
    });
    const j = await r.json();
    setGuardando(false);
    if (!r.ok) return setError(j.error);
    onSaved(j);
  }

  async function eliminar() {
    if (!window.confirm(`¿Eliminar a ${c.nombre}? Su link deja de funcionar.`)) return;
    await fetch(`/api/admin/closers/${c.id}`, { method: 'DELETE' });
    onDeleted();
  }

  return (
    <div className="card" style={{ borderColor: 'var(--azul)' }}>
      <h3>{esNuevo ? 'Nuevo closer' : `Editar a ${closer.nombre}`}</h3>
      <div className="grid2">
        <div>
          <label className="campo">Nombre (lo ve el lead)</label>
          <input type="text" value={c.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Julieta" />
        </div>
        <div>
          <label className="campo">Link</label>
          <input type="text" value={c.slug} onChange={(e) => set('slug', e.target.value)} placeholder="juli" />
        </div>
        <div>
          <label className="campo">Mail de su Google Calendar</label>
          <input type="email" value={c.email} onChange={(e) => set('email', e.target.value)} placeholder="julieta@gmail.com" />
        </div>
        <div>
          <label className="campo">Zona horaria de su horario</label>
          <select value={c.zona} onChange={(e) => set('zona', e.target.value)}>
            {!ZONAS.some(([z]) => z === c.zona) && <option value={c.zona}>{c.zona}</option>}
            {ZONAS.map(([z, n]) => <option key={z} value={z}>{n}</option>)}
          </select>
        </div>
      </div>

      <label className="campo" style={{ marginTop: 20 }}>Disponibilidad semanal</label>
      <div>
        {DIAS.map((nombre, i) => {
          const d = i + 1; const t = tramos(d);
          return (
            <div className="dia-fila" key={d}>
              <label className="fila" style={{ fontWeight: 600 }}>
                <input type="checkbox" checked={t.length > 0} onChange={(e) => setTramos(d, e.target.checked ? [['09:00', '18:00']] : [])} />
                {nombre}
              </label>
              {t.length === 0 ? <span className="muted" style={{ paddingTop: 2 }}>No disponible</span> : (
                <div className="tramos">
                  {t.map(([a, b], j) => (
                    <div className="tramo" key={j}>
                      <input type="time" value={a} onChange={(e) => setTramos(d, t.map((x, k) => (k === j ? [e.target.value, x[1]] : x)))} />
                      <span>–</span>
                      <input type="time" value={b} onChange={(e) => setTramos(d, t.map((x, k) => (k === j ? [x[0], e.target.value] : x)))} />
                      <button type="button" className="link" onClick={() => setTramos(d, t.filter((_, k) => k !== j))}>Quitar</button>
                      {j === t.length - 1 && (
                        <button type="button" className="link" onClick={() => setTramos(d, [...t, ['15:00', '18:00']])}>+ tramo</button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="muted">Además, todo evento marcado como &quot;Ocupado&quot; en su Google Calendar bloquea ese horario.</p>

      <div className="grid2" style={{ marginTop: 6 }}>
        <div>
          <label className="campo">Se puede agendar hasta (días adelante)</label>
          <input type="number" min="1" max="60" value={c.dias_adelante ?? 4} onChange={(e) => set('dias_adelante', e.target.value)} />
          <div className="muted" style={{ marginTop: 4 }}>Ej: 4 → desde hoy hasta dentro de 4 días. Para un lead puntual podés copiar un link con más días desde la tarjeta.</div>
        </div>
        <div>
          <label className="campo">Máximo de calls por día</label>
          <input type="number" min="0" max="50" value={c.max_por_dia ?? 3} onChange={(e) => set('max_por_dia', e.target.value)} />
          <div className="muted" style={{ marginTop: 4 }}>Cuando llega a este número, ese día deja de aparecer en su link. 0 = sin máximo.</div>
        </div>
      </div>

      <label className="fila" style={{ marginTop: 14 }}>
        <input type="checkbox" checked={c.activo} onChange={(e) => set('activo', e.target.checked)} /> Activo (si lo destildás, su link deja de funcionar)
      </label>

      {error && <div className="error">{error}</div>}
      <div className="entre" style={{ marginTop: 18 }}>
        <div className="fila">
          <button className="btn" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          <button className="btn claro" onClick={onCancel}>Cancelar</button>
        </div>
        {!esNuevo && <button className="btn peligro" onClick={eliminar}>Eliminar</button>}
      </div>
    </div>
  );
}
