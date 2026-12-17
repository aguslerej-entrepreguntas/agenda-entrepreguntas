import { sql } from '@/lib/db';
import Contactado from '@/components/Contactado';
import { BASE } from '@/lib/base';

const fmt = (d) => new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
}).format(new Date(d));

const PRIORIDAD = { alta: ['Alta', 'verde'], media: ['Media', ''], baja: ['No califica', 'gris'] };
const primerNombre = (n) => String(n || '').trim().split(/\s+/)[0] || '';

/** Primer mensaje sugerido para el setter, armado con lo que contó el lead y su plan. */
function mensaje(d) {
  const obst = d.plan?.obstaculo?.titulo || d.plan?.cuello_de_botella?.titulo;
  return `Hola ${primerNombre(d.nombre)}! Soy del equipo de Entrepreguntas, vi el diagnóstico que completaste.`
    + (obst ? ` Me quedé pensando en lo que salió como tu principal obstáculo: ${obst.charAt(0).toLowerCase() + obst.slice(1).replace(/\.$/, '')}.` : '')
    + ' ¿Pudiste leer el plan? ¿Qué te pareció?';
}

export default async function DiagnosticosPage({ searchParams }) {
  const sp = await searchParams;
  const filtro = ['pendientes', 'agendaron', 'todos'].includes(sp.ver) ? sp.ver : 'pendientes';

  let filas = [];
  let falta = false;
  try {
    filas = filtro === 'pendientes'
      ? await sql`select * from agenda_diagnosticos where agendo is null and contactado is null order by creado desc limit 300`
      : filtro === 'agendaron'
        ? await sql`select * from agenda_diagnosticos where agendo is not null order by creado desc limit 300`
        : await sql`select * from agenda_diagnosticos order by creado desc limit 300`;
  } catch (e) {
    if (e.code === '42P01') falta = true; else throw e;
  }

  const base = (process.env.APP_URL || '').replace(/\/$/, '') + BASE;

  return (
    <div className="card">
      <div className="entre">
        <h2 style={{ margin: 0 }}>Diagnósticos del quiz</h2>
        <div className="fila" style={{ gap: 6 }}>
          {[['pendientes', 'Para contactar'], ['agendaron', 'Agendaron'], ['todos', 'Todos']].map(([k, l]) => (
            <a key={k} className={'pill ' + (filtro === k ? '' : 'gris')} href={BASE + '/admin/diagnosticos?ver=' + k} style={{ textDecoration: 'none' }}>{l}</a>
          ))}
        </div>
      </div>
      <p className="muted">
        Personas que completaron el quiz en <a href={base + '/plan'} target="_blank">{(base || '') + '/plan'}</a>.
        En <b>Para contactar</b> quedan los que todavía no agendaron ni fueron contactados: escribiles por Instagram con el mensaje sugerido y marcalos como contactados.
      </p>

      {falta ? (
        <p className="error">Falta crear la tabla: corré <code>db/migracion-diagnosticos.sql</code> en Supabase.</p>
      ) : filas.length === 0 ? (
        <p className="sub" style={{ marginTop: 16 }}>No hay diagnósticos en esta lista.</p>
      ) : (
        <div className="scroll-x">
          <table className="tabla" style={{ marginTop: 10 }}>
            <thead><tr><th>Cuándo</th><th>Lead</th><th>Perfil</th><th>Prioridad</th><th>Estado</th><th>Mensaje sugerido</th></tr></thead>
            <tbody>
              {filas.map((d) => {
                const r = d.respuestas || {};
                const ig = (d.instagram || '').replace(/^@/, '');
                const wa = (d.whatsapp || '').replace(/\D/g, '');
                const [pTxt, pCol] = PRIORIDAD[d.prioridad] || PRIORIDAD.baja;
                return (
                  <tr key={d.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmt(d.creado)}{d.origen && <div className="muted">{d.origen}</div>}</td>
                    <td>
                      <b>{d.nombre}</b>
                      <div className="muted">{d.email}</div>
                      <div className="fila" style={{ gap: 8, marginTop: 4 }}>
                        {ig && <a href={'https://instagram.com/' + ig} target="_blank" rel="noreferrer">@{ig}</a>}
                        {wa && <a href={'https://wa.me/' + wa} target="_blank" rel="noreferrer">WhatsApp</a>}
                        {d.plan && <a href={BASE + '/plan/' + d.token} target="_blank">Ver plan</a>}
                      </div>
                    </td>
                    <td style={{ minWidth: 220 }}>
                      <div>{r.puesto || r.area}</div>
                      <div className="muted">{r.anios ? r.anios + ' años' : r.experiencia} · {r.clientes} · contactos: {r.contactos || '—'}</div>
                      {d.plan?.grupo && <div className="muted" style={{ marginTop: 4 }}><b>Nicho:</b> {d.plan.grupo}</div>}
                      {d.plan?.programa?.precio_min > 0 && <div className="muted"><b>Precio:</b> USD {d.plan.programa.precio_min}–{d.plan.programa.precio_max}</div>}
                      <details>
                        <summary className="muted" style={{ cursor: 'pointer' }}>Respuestas</summary>
                        {Object.entries(r).map(([k, v]) => <div key={k} style={{ marginTop: 6 }}><span className="muted">{k}:</span> {v}</div>)}
                      </details>
                    </td>
                    <td><span className={'pill ' + pCol}>{pTxt}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {d.agendo ? <span className="pill verde">Agendó</span>
                        : d.contactado ? <span className="pill">Contactado</span>
                          : <span className="pill gris">Sin agendar</span>}
                      {!d.plan && <div className="muted" style={{ marginTop: 4, whiteSpace: 'normal', maxWidth: 220 }}>{d.error ? 'Error en el plan: ' + d.error.slice(0, 200) : 'Plan pendiente'}</div>}
                      {!d.agendo && <div style={{ marginTop: 6 }}><Contactado id={d.id} marcado={!!d.contactado} /></div>}
                    </td>
                    <td style={{ minWidth: 260, fontSize: 13 }}>{mensaje(d)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
