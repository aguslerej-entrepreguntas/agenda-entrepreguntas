'use client';
import { useState } from 'react';

const TIPOS = [
  ['opciones', 'Opciones (una sola)'],
  ['desplegable', 'Desplegable'],
  ['texto', 'Texto corto'],
  ['texto_largo', 'Texto largo'],
  ['telefono', 'Teléfono'],
];
const NUEVO = {
  nombre: '', slug: '', duracion: 45, intervalo: 30, margen: 0, anticipacion_horas: 3, dias_adelante: 4, max_por_dia: 0,
  titulo: '{evento} — {lead} y {closer}', descripcion: '', preguntas: [], activo: true,
};

export default function Eventos({ inicial }) {
  const [eventos, setEventos] = useState(inicial);
  const [editando, setEditando] = useState(null);

  function guardado(e, esNuevo) {
    setEventos((l) => (esNuevo ? [...l, e] : l.map((x) => (x.id === e.id ? e : x))));
    setEditando(null);
  }

  return (
    <>
      <div className="entre" style={{ marginTop: 20 }}>
        <h2 style={{ margin: 0 }}>Tipos de evento</h2>
        {editando !== 'nuevo' && <button className="btn" onClick={() => setEditando('nuevo')}>+ Nuevo evento</button>}
      </div>
      <p className="muted">Cada closer activo tiene un link para cada evento activo (los ves en Equipo).</p>

      {editando === 'nuevo' && <EditorEvento evento={NUEVO} onCancel={() => setEditando(null)} onSaved={(e) => guardado(e, true)} />}

      {eventos.map((e) =>
        editando === e.id ? (
          <EditorEvento key={e.id} evento={e} onCancel={() => setEditando(null)} onSaved={(x) => guardado(x, false)}
            onDeleted={() => { setEventos((l) => l.filter((x) => x.id !== e.id)); setEditando(null); }} />
        ) : (
          <div className="card" key={e.id}>
            <div className="entre">
              <div className="fila">
                <h3 style={{ margin: 0 }}>{e.nombre}</h3>
                {!e.activo && <span className="pill gris">Pausado</span>}
              </div>
              <button className="btn claro chico" onClick={() => setEditando(e.id)}>Editar</button>
            </div>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              /{e.slug} · {e.duracion} min · {e.preguntas.length} preguntas · hasta {e.dias_adelante} días adelante · {e.max_por_dia ? `máx. ${e.max_por_dia} por día por closer` : 'sin límite por día'}
            </p>
          </div>
        )
      )}
    </>
  );
}

function EditorEvento({ evento, onCancel, onSaved, onDeleted }) {
  const [e, setE] = useState(() => JSON.parse(JSON.stringify(evento)));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const esNuevo = !evento.id;
  const set = (k, v) => setE((x) => ({ ...x, [k]: v }));
  const setQ = (i, cambios) => setE((x) => ({ ...x, preguntas: x.preguntas.map((q, j) => (j === i ? { ...q, ...cambios } : q)) }));
  const mover = (i, d) => setE((x) => {
    const p = [...x.preguntas]; const j = i + d;
    if (j < 0 || j >= p.length) return x;
    [p[i], p[j]] = [p[j], p[i]];
    return { ...x, preguntas: p };
  });

  async function guardar() {
    setGuardando(true); setError('');
    const r = await fetch(esNuevo ? '/api/admin/eventos' : `/api/admin/eventos/${e.id}`, {
      method: esNuevo ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(e),
    });
    const j = await r.json();
    setGuardando(false);
    if (!r.ok) return setError(j.error);
    onSaved(j);
  }

  async function eliminar() {
    if (!window.confirm(`¿Eliminar el evento "${e.nombre}"? Sus links dejan de funcionar.`)) return;
    await fetch(`/api/admin/eventos/${e.id}`, { method: 'DELETE' });
    onDeleted();
  }

  const num = (k, label, ayuda) => (
    <div>
      <label className="campo">{label}</label>
      <input type="number" value={e[k]} onChange={(x) => set(k, x.target.value)} />
      {ayuda && <div className="muted" style={{ marginTop: 4 }}>{ayuda}</div>}
    </div>
  );

  return (
    <div className="card" style={{ borderColor: 'var(--azul)' }}>
      <h3>{esNuevo ? 'Nuevo evento' : `Editar "${evento.nombre}"`}</h3>
      <div className="grid2">
        <div>
          <label className="campo">Nombre (lo ve el lead)</label>
          <input type="text" value={e.nombre} onChange={(x) => set('nombre', x.target.value)} placeholder="Sesión de diagnóstico" />
        </div>
        <div>
          <label className="campo">Link</label>
          <input type="text" value={e.slug} onChange={(x) => set('slug', x.target.value)} placeholder="diagnostico" />
        </div>
      </div>
      <div className="grid3">
        {num('duracion', 'Duración (min)')}
        {num('intervalo', 'Turnos cada (min)', 'Ej: 30 → 9:00, 9:30, 10:00…')}
        {num('margen', 'Margen entre reuniones (min)')}
        {num('anticipacion_horas', 'Anticipación mínima (horas)')}
        {num('dias_adelante', 'Días hacia adelante (máximo)', 'Ej: 4 → se puede agendar desde hoy hasta dentro de 4 días')}
        {num('max_por_dia', 'Máximo de reuniones por día', 'Por closer, de este evento. 0 = sin límite')}
      </div>
      <label className="campo">Título del evento en el calendario</label>
      <input type="text" value={e.titulo} onChange={(x) => set('titulo', x.target.value)} />
      <div className="muted" style={{ marginTop: 4 }}>Podés usar {'{evento}'}, {'{lead}'} y {'{closer}'}.</div>
      <label className="campo">Descripción (la ve el lead y queda en el evento)</label>
      <textarea value={e.descripcion} onChange={(x) => set('descripcion', x.target.value)} />

      <div className="entre" style={{ marginTop: 22 }}>
        <h3 style={{ margin: 0 }}>Preguntas</h3>
        <span className="muted">Nombre y email se piden siempre.</span>
      </div>
      {e.preguntas.map((q, i) => (
        <div className="pregunta" key={i}>
          <div className="entre">
            <b>Pregunta {i + 1}</b>
            <div className="fila">
              <button type="button" className="btn claro chico" onClick={() => mover(i, -1)} disabled={i === 0}>↑</button>
              <button type="button" className="btn claro chico" onClick={() => mover(i, 1)} disabled={i === e.preguntas.length - 1}>↓</button>
              <button type="button" className="btn peligro chico" onClick={() => setE((x) => ({ ...x, preguntas: x.preguntas.filter((_, j) => j !== i) }))}>Borrar</button>
            </div>
          </div>
          <textarea style={{ marginTop: 8, minHeight: 80 }} value={q.texto} onChange={(x) => setQ(i, { texto: x.target.value })} placeholder="Escribí la pregunta" />
          <div className="fila" style={{ marginTop: 8 }}>
            <select style={{ width: 'auto' }} value={q.tipo} onChange={(x) => setQ(i, { tipo: x.target.value, opciones: q.opciones || [''] })}>
              {TIPOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
            <label className="fila"><input type="checkbox" checked={q.requerida !== false} onChange={(x) => setQ(i, { requerida: x.target.checked })} /> Obligatoria</label>
            {q.tipo === 'opciones' && (
              <label className="fila"><input type="checkbox" checked={!!q.otro} onChange={(x) => setQ(i, { otro: x.target.checked })} /> Opción &quot;Otro&quot;</label>
            )}
          </div>
          {(q.tipo === 'opciones' || q.tipo === 'desplegable') && (
            <div style={{ marginTop: 6 }}>
              {(q.opciones || []).map((op, k) => (
                <div className="opcion" key={k}>
                  <input type="text" value={op} placeholder={`Opción ${k + 1}`}
                    onChange={(x) => setQ(i, { opciones: q.opciones.map((o, m) => (m === k ? x.target.value : o)) })} />
                  <button type="button" className="link" onClick={() => setQ(i, { opciones: q.opciones.filter((_, m) => m !== k) })}>Quitar</button>
                </div>
              ))}
              <button type="button" className="link" style={{ marginTop: 6 }} onClick={() => setQ(i, { opciones: [...(q.opciones || []), ''] })}>+ Agregar opción</button>
            </div>
          )}
        </div>
      ))}
      <button type="button" className="btn claro" style={{ marginTop: 10 }}
        onClick={() => setE((x) => ({ ...x, preguntas: [...x.preguntas, { id: '', texto: '', tipo: 'texto', requerida: true }] }))}>
        + Agregar pregunta
      </button>

      <label className="fila" style={{ marginTop: 18 }}>
        <input type="checkbox" checked={e.activo} onChange={(x) => set('activo', x.target.checked)} /> Activo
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
