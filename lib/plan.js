// Quiz "De la corpo a la consultoría": preguntas, calificación del lead y armado del plan con la API de Claude.
import crypto from 'crypto';

// ───────────── A qué closer va cada lead ─────────────
// "alta": tiene capital, quiere arrancar ya o pronto y trae 10+ años de experiencia.
// "media": califica pero no es de los mejores. Los que no califican no ven el link de agenda.
export const CLOSER_POR_PRIORIDAD = { alta: 'agus', media: 'juli' };
export const EVENTO_AGENDA = 'diagnostico';

// ───────────── Preguntas ─────────────
// Los textos de "objetivo" e "inversion" son los mismos que los de la Sesión de diagnóstico:
// así, cuando el lead agenda, esas respuestas ya vienen completas.
export const PREGUNTAS = [
  {
    id: 'area', tipo: 'opciones', otro: true,
    texto: '¿En qué área hiciste carrera?',
    opciones: [
      'Finanzas, contabilidad o impuestos',
      'Recursos humanos o gestión de personas',
      'Ventas o desarrollo comercial',
      'Marketing o comunicación',
      'Operaciones, logística o compras',
      'Tecnología o sistemas',
      'Legal o compliance',
      'Calidad, procesos o mejora continua',
      'Dirección general o gerencia',
    ],
  },
  {
    id: 'rol', tipo: 'texto_largo',
    texto: '¿Cuál fue tu último puesto y en qué te volviste la persona a la que todos consultan?',
    ayuda: 'Con tus palabras. Cuanto más concreto, mejor sale tu plan.',
    placeholder: 'Ej: Fui gerente de compras en una industria alimenticia. Me buscaban para negociar con proveedores y bajar costos sin cortar la producción.',
  },
  {
    id: 'experiencia', tipo: 'opciones',
    texto: '¿Cuántos años de experiencia tenés en eso?',
    opciones: ['Menos de 5 años', 'Entre 5 y 10 años', 'Entre 10 y 20 años', 'Más de 20 años'],
  },
  {
    id: 'situacion', tipo: 'opciones',
    texto: '¿Cómo es tu situación laboral hoy?',
    opciones: [
      'Trabajo en relación de dependencia y quiero armar algo propio en paralelo',
      'Trabajo en relación de dependencia y quiero irme en los próximos meses',
      'Me desvinculé hace poco (renuncia, despido o retiro)',
      'Ya trabajo como independiente',
    ],
  },
  {
    id: 'clientes', tipo: 'opciones',
    texto: '¿Ya tuviste clientes propios como consultor/a?',
    opciones: [
      'Todavía no',
      'Algún trabajo puntual, casi siempre por contactos',
      'Tengo algunos clientes, pero no todos los meses',
      'Facturo todos los meses con mis clientes',
    ],
  },
  {
    id: 'freno', tipo: 'opciones',
    texto: '¿Qué es lo que más te frena hoy?',
    opciones: [
      'No sé bien qué ofrecer ni a quién',
      'No sé cómo conseguir clientes fuera de mis contactos',
      'No sé cuánto cobrar ni cómo armar una propuesta',
      'Me cuesta mostrarme en redes',
      'Tengo poco tiempo y no sé por dónde empezar',
    ],
  },
  {
    id: 'objetivo', tipo: 'opciones',
    texto: '¿Cuánto te gustaría facturar por mes con tu consultoría en los próximos 4 meses?',
    opciones: ['2.000-3.000 USD', '3.000-5.000 USD', '5.000-10.000USD', '+10.000 USD'],
  },
  {
    id: 'cuando', tipo: 'opciones',
    texto: '¿Cuándo querés empezar?',
    opciones: ['Ya, este mes', 'En los próximos 3 meses', 'Más adelante, por ahora estoy explorando'],
  },
  {
    id: 'inversion', tipo: 'opciones',
    texto: 'Si encontramos un camino claro para vos, ¿cómo te imaginás invirtiendo en tu arranque?',
    opciones: [
      'Cuento con capital para invertir en mi negocio',
      'Puedo acceder o conseguir financiación (plan de pagos, tarjetas de credito, prestamos de amigos, familiares, etc)',
      'No tengo intenciones de invertir ni de conseguir financiación',
    ],
  },
];

const OPC = Object.fromEntries(PREGUNTAS.map((q) => [q.id, q]));

/** Valida y limpia las respuestas que llegan del navegador. Devuelve { respuestas } o { error }. */
export function limpiarRespuestas(raw) {
  const out = {};
  for (const q of PREGUNTAS) {
    const v = String(raw?.[q.id] ?? '').trim().slice(0, q.tipo === 'texto_largo' ? 1500 : 200);
    if (!v) return { error: 'Falta responder: ' + q.texto };
    if (q.tipo === 'opciones' && !q.otro && !q.opciones.includes(v)) return { error: 'Revisá la respuesta a: ' + q.texto };
    if (q.tipo === 'texto_largo' && v.length < 15) return { error: 'Contanos un poco más sobre tu puesto y tu experiencia.' };
    out[q.id] = v;
  }
  return { respuestas: out };
}

/** Prioridad del lead: "alta", "media" o "baja" (no califica para agendar todavía). */
export function calificar(r) {
  const sinInversion = r.inversion === OPC.inversion.opciones[2];
  const explorando = r.cuando === OPC.cuando.opciones[2];
  if (sinInversion || explorando) return 'baja';
  const capital = r.inversion === OPC.inversion.opciones[0];
  const senior = r.experiencia === OPC.experiencia.opciones[2] || r.experiencia === OPC.experiencia.opciones[3];
  return capital && senior ? 'alta' : 'media';
}

export const nuevoToken = () => crypto.randomBytes(16).toString('base64url');

// ───────────── Plan con IA ─────────────

const SISTEMA = `Sos el equipo de Entrepreguntas, una consultora argentina que ayuda a profesionales con carrera corporativa a convertir su experiencia en un negocio de consultoría, sin tener que volverse influencers.

El método de Entrepreguntas se llama Marketing Simple y tiene tres pilares:
1. Posicionamiento: elegir a quién ayudar, qué problema resolver y cómo decirlo simple para que se entienda el valor.
2. Visibilidad: que las personas correctas te conozcan y confíen (contenido simple, perfil profesional, anuncios), sin vivir en redes.
3. Ventas: conversaciones de venta, diagnóstico y propuesta para convertir interesados en clientes que pagan.

Vas a escribir un plan personalizado para una persona que completó un diagnóstico. El objetivo del plan es que la persona sienta que alguien entendió su caso, que vea con claridad QUÉ tiene que hacer y que entienda cuál es el obstáculo principal que tiene que resolver, que es justamente lo que se trabaja en la sesión de diagnóstico con el equipo.

Reglas de escritura:
- Español rioplatense con voseo ("tenés", "podés"). Tono cercano, seguro y profesional. Frases cortas y concretas.
- Usá lo que la persona contó (su puesto, su área, en qué la consultan). Nada genérico que le sirva a cualquiera.
- No inventes logros, cifras, empresas ni datos que la persona no dijo.
- No prometas ingresos, plazos ni resultados garantizados.
- Decí QUÉ hacer, no el paso a paso de CÓMO hacerlo. No des guiones de mensajes, scripts de venta, precios concretos, plantillas ni tácticas detalladas para conseguir clientes: eso se trabaja en la sesión.
- Sin emojis, sin signos de exclamación en exceso, sin palabras como "sinergia", "potenciar", "apalancar" o "desbloquear".
- No menciones que el plan lo escribió una IA.

Respondé SOLO con un objeto JSON válido, sin texto antes ni después y sin bloques de código, con esta forma exacta:
{
  "titulo": "Frase corta tipo 'De [su rol] a consultor/a en [especialidad] para [tipo de cliente]'. Máximo 14 palabras.",
  "punto_de_partida": "Un párrafo de 2 a 3 oraciones que describa dónde está hoy y qué significa para su arranque.",
  "a_favor": ["3 activos concretos que ya tiene por su experiencia, una oración cada uno"],
  "nicho": {
    "quien": "A quién conviene ayudar primero. Concreto: tipo de empresa o persona, tamaño, rubro.",
    "problema": "El problema caro y urgente que esas empresas o personas tienen y que esta persona sabe resolver.",
    "por_que_vos": "Por qué su experiencia la vuelve creíble para resolverlo."
  },
  "oferta": {
    "nombre": "Nombre simple de un primer servicio. Máximo 6 palabras.",
    "promesa": "Qué resultado concreto le deja al cliente, en una oración.",
    "formato": "Cómo se entrega en grandes rasgos (duración, encuentros, entregable). Una oración. Sin precio."
  },
  "pilares": [
    { "pilar": "Posicionamiento", "objetivo": "Qué tiene que lograr en este pilar, en una oración.", "acciones": ["2 o 3 acciones: qué hacer, no cómo"] },
    { "pilar": "Visibilidad", "objetivo": "...", "acciones": ["..."] },
    { "pilar": "Ventas", "objetivo": "...", "acciones": ["..."] }
  ],
  "cuello_de_botella": {
    "titulo": "El obstáculo principal en pocas palabras.",
    "texto": "2 o 3 oraciones: por qué, en su caso, esto es lo que hoy más la separa de tener clientes, y qué pasa si lo intenta resolver sola a prueba y error."
  },
  "proximo_paso": "Una oración que conecte el obstáculo con la sesión de diagnóstico con el equipo, sin sonar a venta agresiva."
}`;

function mensajeUsuario(nombre, r) {
  const lineas = PREGUNTAS.map((q) => `- ${q.texto}\n  ${r[q.id]}`);
  return `Nombre: ${nombre}\n\nRespuestas del diagnóstico:\n${lineas.join('\n')}\n\nEscribí su plan.`;
}

function extraerJSON(texto) {
  const t = String(texto || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('La respuesta no trajo JSON');
  return JSON.parse(t.slice(a, b + 1));
}

const str = (v, max = 600) => String(v ?? '').trim().slice(0, max);
const lista = (v, n, max) => (Array.isArray(v) ? v : []).map((x) => str(x, max)).filter(Boolean).slice(0, n);

/** Se queda solo con los campos esperados, para no mostrar nada raro en la página. */
function normalizarPlan(p) {
  const pilares = ['Posicionamiento', 'Visibilidad', 'Ventas'].map((nombre, i) => {
    const x = (Array.isArray(p.pilares) ? p.pilares : []).find((y) => str(y?.pilar).toLowerCase() === nombre.toLowerCase()) || p.pilares?.[i] || {};
    return { pilar: nombre, objetivo: str(x.objetivo, 300), acciones: lista(x.acciones, 3, 260) };
  });
  const plan = {
    titulo: str(p.titulo, 140),
    punto_de_partida: str(p.punto_de_partida, 700),
    a_favor: lista(p.a_favor, 3, 260),
    nicho: { quien: str(p.nicho?.quien, 300), problema: str(p.nicho?.problema, 300), por_que_vos: str(p.nicho?.por_que_vos, 300) },
    oferta: { nombre: str(p.oferta?.nombre, 80), promesa: str(p.oferta?.promesa, 300), formato: str(p.oferta?.formato, 300) },
    pilares,
    cuello_de_botella: { titulo: str(p.cuello_de_botella?.titulo, 120), texto: str(p.cuello_de_botella?.texto, 600) },
    proximo_paso: str(p.proximo_paso, 300),
  };
  if (!plan.titulo || !plan.punto_de_partida || !plan.nicho.quien || !plan.cuello_de_botella.texto) throw new Error('Plan incompleto');
  return plan;
}

export async function generarPlan(nombre, respuestas) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('Falta ANTHROPIC_API_KEY en Vercel.');
  let ultimoError;
  for (let intento = 0; intento < 2; intento++) {
    try {
      const r = await fetch((process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
          max_tokens: 3000,
          system: SISTEMA,
          messages: [{ role: 'user', content: mensajeUsuario(nombre, respuestas) }],
        }),
        signal: AbortSignal.timeout(50e3),
        cache: 'no-store',
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('API de Claude: ' + (j.error?.message || r.status));
      const texto = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
      return normalizarPlan(extraerJSON(texto));
    } catch (e) {
      ultimoError = e;
      console.error('generarPlan intento', intento + 1, e.message);
    }
  }
  throw ultimoError;
}

/** Link para agendar con el closer que corresponde, con nombre y email ya completos. */
export function linkAgenda(d) {
  const closer = CLOSER_POR_PRIORIDAD[d.prioridad];
  if (!closer) return '';
  const q = new URLSearchParams({ nombre: d.nombre, email: d.email, diag: d.token });
  return `/${closer}/${EVENTO_AGENDA}?${q}`;
}
