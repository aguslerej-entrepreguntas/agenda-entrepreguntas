'use client';
import { useEffect, useRef, useState } from 'react';
import { evento } from '@/lib/pixel';
import { BASE } from '@/lib/base';

const MENSAJES = [
  'Leyendo tu experiencia…',
  'Eligiendo a quién conviene venderle primero…',
  'Armando tu promesa y tu método…',
  'Calculando cuánto cobrar…',
  'Detectando tu principal obstáculo…',
  'Últimos retoques…',
];

const primerNombre = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const usd = (n) => 'USD ' + Number(n || 0).toLocaleString('es-AR');

/** Cuántos clientes activos necesita para el objetivo (se calcula acá para no depender de la IA). */
function clientes(plan, objetivo) {
  const meta = Number(String(objetivo || '').replace(/\./g, '').match(/\d+/)?.[0]);
  const pr = plan?.programa;
  if (!meta || !pr?.precio_min || !pr?.meses) return null;
  return { meta, desde: Math.ceil(meta / (pr.precio_max / pr.meses)), hasta: Math.ceil(meta / (pr.precio_min / pr.meses)) };
}

export default function PlanResultado({ token, nombre, objetivo, planInicial, agendaInicial }) {
  const [plan, setPlan] = useState(planInicial);
  const [agenda, setAgenda] = useState(agendaInicial);
  const [error, setError] = useState('');
  const [msj, setMsj] = useState(0);
  const timer = useRef(null);

  async function pedir() {
    setError('');
    try {
      const r = await fetch(BASE + '/api/plan/' + token, { method: 'POST' });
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
  const pr = plan.programa || {};
  const cuenta = clientes(plan, objetivo);

  return (
    <div className="pl">
      <header className="pl-hero">
        <div className="logo">entrepreguntas<span>.</span></div>
        <p className="pl-kicker">Plan personalizado de {primerNombre(nombre)}</p>
        <h1>{plan.titulo}</h1>
        <p className="pl-intro">{plan.lectura}</p>
      </header>

      <main className="pl-cuerpo">
        <section className="pl-sec">
          <h2><span className="pl-paso">1</span>A quién venderle</h2>
          <div className="pl-card">
            <p className="pl-grande">{plan.grupo}</p>
            <div className="pl-dos">
              <div>
                <span className="pl-etq">Lo que les pasa</span>
                <ul className="pl-lista">{(plan.problematica || []).map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
              <div>
                <span className="pl-etq">Por qué vos</span>
                <p>{plan.por_que_vos}</p>
                {plan.frase_del_cliente && <blockquote className="pl-cita">“{plan.frase_del_cliente}”</blockquote>}
              </div>
            </div>
          </div>
        </section>

        <section className="pl-sec">
          <h2><span className="pl-paso">2</span>Tu propuesta</h2>
          <div className="pl-card pl-oferta">
            <span className="pl-etq">Promesa</span>
            <p className="pl-promesa">{plan.promesa}</p>
            <p>{plan.transformacion}</p>
          </div>
        </section>

        <section className="pl-sec">
          <h2><span className="pl-paso">3</span>Tu método</h2>
          <div className="pl-pilares">
            {(plan.pilares || []).map((p, i) => (
              <div className="pl-card pl-pilar" key={i}>
                <span className="pl-num">Pilar {i + 1}</span>
                <h3>{p.nombre}</h3>
                <p className="pl-res">{p.resultado}</p>
                {p.quick_win && <p className="pl-quick"><b>Primer resultado:</b> {p.quick_win}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="pl-sec">
          <h2><span className="pl-paso">4</span>Tu programa y tu precio</h2>
          <div className="pl-programa">
            <div className="pl-card">
              <span className="pl-etq">Programa</span>
              <p className="pl-nombre-oferta">{pr.nombre}</p>
              <p className="pl-dato"><b>{pr.meses} {pr.meses === 1 ? 'mes' : 'meses'}</b> · {pr.ritmo}</p>
              <span className="pl-etq" style={{ display: 'block', marginTop: 16 }}>Entregables</span>
              <ul className="pl-entregables">
                {(pr.entregables || []).map((e, i) => <li key={i}><b>{e.nombre}:</b> {e.detalle}</li>)}
              </ul>
            </div>
            <div className="pl-card pl-precio">
              <span className="pl-etq">Precio sugerido</span>
              <p className="pl-monto">{pr.precio_max > pr.precio_min ? `${usd(pr.precio_min)} – ${Number(pr.precio_max).toLocaleString('es-AR')}` : usd(pr.precio_min)}</p>
              <p className="muted" style={{ marginTop: -4 }}>por cliente, por los {pr.meses} meses</p>
              <p style={{ marginTop: 12 }}>{pr.precio_motivo}</p>
              {pr.entrada && <p className="pl-entrada"><b>Para tus primeros clientes:</b> {pr.entrada}</p>}
              {cuenta && (
                <p className="pl-cuenta">Para facturar <b>{usd(cuenta.meta)} por mes</b> necesitás {cuenta.desde === cuenta.hasta ? <b>unos {cuenta.desde} clientes</b> : <b>entre {cuenta.desde} y {cuenta.hasta} clientes</b>} activos a la vez.</p>
              )}
            </div>
          </div>
        </section>

        {plan.obstaculo && (
          <section className="pl-sec">
            <div className="pl-obstaculo">
              <span className="pl-etq">Tu principal obstáculo hoy</span>
              <h2>{plan.obstaculo.titulo}</h2>
              <p>{plan.obstaculo.texto}</p>
            </div>
          </section>
        )}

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

        <p className="pl-aviso">Es una primera versión armada con tus respuestas. Los números son una referencia para arrancar, no una promesa de resultados.</p>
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
