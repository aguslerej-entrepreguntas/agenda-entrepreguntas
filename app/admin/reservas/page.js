import { sql } from '@/lib/db';
import { BASE } from '@/lib/base';

const fmt = (d) => new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
}).format(new Date(d));

export default async function ReservasPage({ searchParams }) {
  const sp = await searchParams;
  const verPasadas = sp.ver === 'pasadas';
  const filas = verPasadas
    ? await sql`select * from agenda_reservas where inicio < now() order by inicio desc limit 200`
    : await sql`select * from agenda_reservas where inicio >= now() - interval '2 hours' order by inicio asc limit 200`;

  return (
    <div className="card">
      <div className="entre">
        <h2 style={{ margin: 0 }}>{verPasadas ? 'Reservas pasadas' : 'Próximas reservas'}</h2>
        <a href={BASE + (verPasadas ? '/admin/reservas' : '/admin/reservas?ver=pasadas')}>{verPasadas ? 'Ver próximas' : 'Ver pasadas'}</a>
      </div>
      <p className="muted">Horarios en hora de Argentina. Solo aparecen las reservas hechas desde esta agenda. En verde, los mails que ya le llegaron al lead.</p>
      {filas.length === 0 ? <p className="sub" style={{ marginTop: 16 }}>Todavía no hay reservas.</p> : (
        <div className="scroll-x">
          <table className="tabla" style={{ marginTop: 10 }}>
            <thead><tr><th>Cuándo</th><th>Closer</th><th>Lead</th><th>Evento</th><th>Mails</th><th>Respuestas</th></tr></thead>
            <tbody>
              {filas.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmt(r.inicio)}</td>
                  <td>{r.closer_nombre}</td>
                  <td>{r.lead_nombre}<div className="muted">{r.lead_email}</div></td>
                  <td>{r.evento_nombre}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {r.cancelada ? <span className="pill rojo">Cancelada</span> : (
                      <div className="fila" style={{ gap: 4, flexWrap: 'wrap' }}>
                        <span className={'pill ' + (r.mail_confirmacion ? 'verde' : 'gris')}>Confirm.</span>
                        <span className={'pill ' + (r.mail_24h ? 'verde' : 'gris')}>24 h</span>
                        <span className={'pill ' + (r.mail_1h ? 'verde' : 'gris')}>1 h</span>
                      </div>
                    )}
                  </td>
                  <td>
                    <details>
                      <summary className="muted" style={{ cursor: 'pointer' }}>Ver</summary>
                      {(r.respuestas || []).map((x) => (
                        <div key={x.id} style={{ marginTop: 8 }}>
                          <div className="muted" style={{ whiteSpace: 'pre-line' }}>{x.pregunta.split('\n').pop()}</div>
                          <div>{x.respuesta || '—'}</div>
                        </div>
                      ))}
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
