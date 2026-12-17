import { estadoConexion } from '@/lib/google';
import { BASE } from '@/lib/base';

export default async function GooglePage({ searchParams }) {
  const sp = await searchParams;
  const g = await estadoConexion();
  return (
    <div className="card">
      <h2>Conexión con Google Calendar</h2>
      {sp.ok && <p className="okmsg">Listo, quedó conectada la cuenta {sp.ok}.</p>}
      {sp.error && <p className="error">{sp.error}</p>}
      {g.conectado ? (
        <p>Conectada con <b>{g.email}</b>. Desde esta cuenta se leen los calendarios de los closers y se crean los eventos.</p>
      ) : (
        <p>Todavía no está conectada. Conectá la cuenta de Google donde ves los calendarios de los closers.</p>
      )}
      <a className={'btn' + (g.conectado ? ' claro' : '')} href={BASE + '/api/google/connect'}>{g.conectado ? 'Volver a conectar' : 'Conectar con Google'}</a>
      <p className="muted" style={{ marginTop: 16 }}>
        Google va a mostrar el aviso &quot;Google no verificó esta app&quot;. Tocá <b>Configuración avanzada</b> → <b>Ir a …</b> y aceptá los permisos.
        Es tu propia app.
      </p>
    </div>
  );
}
