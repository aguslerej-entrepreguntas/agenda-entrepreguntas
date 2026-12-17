'use client';
import { useEffect, useRef, useState } from 'react';
import { evento } from '@/lib/pixel';

const MENSAJES = [
  'Leyendo tu experiencia…',
  'Buscando a quién podés ayudar primero…',
  'Armando tu primer servicio…',
  'Ordenando tus primeros 90 días…',
  'Detectando tu principal obstáculo…',
  'Últimos retoques…',
];

const primerNombre = (n) => String(n || '').trim().split(/\s+/)[0] || '';

export default function PlanResultado({ token, nombre, planInicial, agendaInicial }) {
  const [plan, setPlan] = useState(planInicial);
  const [agenda, setAgenda] = useState(agendaInicial);
  const [error, setError] = useState('');
  const [msj, setMsj] = useState(0);
  const timer = useRef(null);

  async function pedir() {
    setError('');
    try {
      const r = await fetch('/api/plan/' + token, { method: 'POST' });
      const j = await r.json();
      if (j.plan) { setPlan(j.plan); setAgenda(j.agenda || ''); return; }
      if (j.pendiente) { timer.current = setTimeout(pedir, 3000); return; }
      throw new Error(j.error);
    } catch (e) {
      setError(e.message || 'Tuvimos un problema armando tu plan.');
    }
  }

  useEffect(() => {
    if (!plan) pedir();
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (plan || error) return;
    const t = setInterval(() => setMsj((m) => Math.min(m + 1, MENSAJES.length - 1)), 4500);
    return () => clearInterval(t);
  }, [plan, error]);

  if (!plan) {
    return (
      <div className="qz">
        <div className="logo">entrepreguntas<span>.</span></div>
        <div className="pl-cargando">
          {error ? (
            <>
              <h2>{error}</h2>
              <p className="sub">Tus respuestas quedaron guardadas. Probá de nuevo y, si sigue sin salir, te lo mandamos por mail.</p>
              <button className="btn grande" onClick={() => { setMsj(0); pedir(); }}>Intentar de nuevo</button>
            </>
          ) : (
            <>
              <div className="pl-spinner" aria-hidden="true" />
              <h2>{primerNombre(nombre)}, estamos armando tu plan</h2>
              <p className="sub" aria-live="polite">{MENSAJES[msj]}</p>
              <p className="muted" style={{ marginTop: 18 }}>Tarda menos de un minuto. No cierres esta página.</p>
            </>
          )}
        </div>
      </div>
    );
  }

  const clickAgenda = () => evento('ClickAgenda', true);

  return (
    <div className="pl">
      <header className="pl-hero">
        <div className="logo">entrepreguntas<span>.</span></div>
        <p className="pl-kicker">Plan personalizado de {primerNombre(nombre)}</p>
        <h1>{plan.titulo}</h1>
        <p className="pl-intro">{plan.punto_de_partida}</p>
      </header>

      <main className="pl-cuerpo">
        {plan.a_favor.length > 0 && (
          <section className="pl-sec">
            <h2>Lo que ya tenés a favor</h2>
            <div className="pl-favor">
              {plan.a_favor.map((x, i) => <div key={i}><span>✓</span><p>{x}</p></div>)}
            </div>
          </section>
        )}

        <section className="pl-sec">
          <h2>A quién ayudar primero</h2>
          <div className="pl-card pl-nicho">
            <p className="pl-grande">{plan.nicho.quien}</p>
            <div className="pl-dos">
              <div><span className="pl-etq">Su problema</span><p>{plan.nicho.problema}</p></div>
              <div><span className="pl-etq">Por qué vos</span><p>{plan.nicho.por_que_vos}</p></div>
            </div>
          </div>
        </section>

        <section className="pl-sec">
          <h2>Tu primer servicio</h2>
          <div className="pl-card pl-oferta">
            <p className="pl-nombre-oferta">{plan.oferta.nombre}</p>
            <p>{plan.oferta.promesa}</p>
            <p className="muted" style={{ fontSize: 14, marginTop: 10 }}>{plan.oferta.formato}</p>
          </div>
        </section>

        <section className="pl-sec">
          <h2>Tus primeros 90 días</h2>
          <p className="sub">Los tres pilares del método Marketing Simple, aplicados a tu caso.</p>
          <div className="pl-pilares">
            {plan.pilares.map((p, i) => (
              <div className="pl-card pl-pilar" key={p.pilar}>
                <span className="pl-num">0{i + 1}</span>
                <h3>{p.pilar}</h3>
                <p className="pl-obj">{p.objetivo}</p>
                <ul>{p.acciones.map((a, j) => <li key={j}>{a}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="pl-sec">
          <div className="pl-obstaculo">
            <span className="pl-etq">Tu principal obstáculo hoy</span>
            <h2>{plan.cuello_de_botella.titulo}</h2>
            <p>{plan.cuello_de_botella.texto}</p>
          </div>
        </section>

        {agenda ? (
          <section className="pl-sec pl-final" id="agendar">
            <h2>Revisemos tu plan juntos</h2>
            <p>{plan.proximo_paso}</p>
            <p className="sub" style={{ marginTop: 8 }}>Es una sesión de diagnóstico por Google Meet, sin costo. Elegís el horario que te quede mejor.</p>
            <a className="btn naranja grande" href={agenda} onClick={clickAgenda}>Agendar mi sesión de diagnóstico</a>
          </section>
        ) : (
          <section className="pl-sec pl-final">
            <h2>Guardá este plan</h2>
            <p>Te lo mandamos por mail para que lo tengas a mano. Mientras tanto, en Instagram compartimos todas las semanas cómo otros profesionales pasaron de la corpo a la consultoría.</p>
            <a className="btn claro grande" href="https://www.instagram.com/entrepreguntas_/" target="_blank" rel="noreferrer">Seguir a @entrepreguntas_</a>
          </section>
        )}

        <p className="g-firma">Tu experiencia ya vale. Falta que se note afuera.</p>
      </main>

      {agenda && (
        <div className="pl-pegajoso">
          <a className="btn naranja" href={agenda} onClick={clickAgenda}>Agendar mi sesión de diagnóstico</a>
        </div>
      )}
    </div>
  );
}
