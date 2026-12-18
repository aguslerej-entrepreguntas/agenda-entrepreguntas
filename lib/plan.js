// Quiz "De la corpo a la consultoría": preguntas, calificación del lead y armado del plan con la API de Claude.
// El plan sigue el mismo criterio con el que armamos la propuesta de valor en los onboardings
// (skill propuesta-de-valor-cliente): grupo concreto, problema que cuesta plata, promesa, 3 pilares, entregables y precio.
import crypto from 'crypto';
import { BASE } from './base';

// ───────────── A qué closer va cada lead ─────────────
// "alta": tiene capital, 10+ años de experiencia y quiere arrancar este mes.
// "media": califica pero no es de los mejores. "baja": no invierte o está lejos de arrancar.
// Todos ven el llamado a agendar; el orden es el de los mejores leads: Agus, Juli, Joaco.
export const CLOSER_POR_PRIORIDAD = { alta: 'agus', media: 'juli', baja: 'joaco' };
export const EVENTO_AGENDA = 'diagnostico';

// ───────────── Preguntas ─────────────
// tipos: opciones (una), multi (varias), numero, texto (corto), texto_largo, rubros (rubro + años, hasta 3 filas).
// Los textos de "objetivo" e "inversion" son los mismos que los de la Sesión de diagnóstico:
// así, cuando el lead agenda, esas respuestas ya vienen completas.
export const PREGUNTAS = [
  {
    id: 'area', tipo: 'multi', otro: true,
    texto: '¿En qué áreas hiciste carrera?',
    ayuda: 'Podés elegir más de una.',
    opciones: [
      'Finanzas, contabilidad o impuestos',
      'Recursos humanos o gestión de personas',
      'Ventas o desarrollo comercial',
      'Marketing o comunicación',
      'Operaciones, logística o compras',
      'Producción o ingeniería',
      'Tecnología, sistemas o datos',
      'Legal o compliance',
      'Calidad, procesos o mejora continua',
      'Dirección general o gerencia',
    ],
  },
  {
    id: 'puesto', tipo: 'texto',
    texto: '¿Cuál fue tu último puesto y en qué tipo de empresa?',
    placeholder: 'Ej: Gerente de compras en una industria alimenticia de 300 empleados',
  },
  {
    id: 'anios', tipo: 'numero', min: 0, max: 60, unidad: 'años',
    texto: '¿Cuántos años de experiencia tenés en eso?',
  },
  {
    id: 'rubros', tipo: 'rubros', filas: 3,
    texto: '¿En qué rubros trabajaste de verdad?',
    ayuda: 'Hasta 3, empezando por el que más conocés del día a día. Con los años en cada uno.',
    placeholder: ['Ej: Industria alimenticia', 'Ej: Distribuidoras mayoristas', 'Ej: Retail'],
  },
  {
    id: 'resolviste', tipo: 'texto_largo',
    texto: 'Contanos un problema concreto que resolviste en una empresa y qué resultado logró.',
    ayuda: 'Con números si los tenés: plata ahorrada, tiempo, ventas, rotación, lo que sea. Es lo que más precisión le da a tu plan.',
    placeholder: 'Ej: Renegocié con los 10 proveedores principales y bajamos 12% el costo de insumos en un año, sin cortar la producción.',
  },
  {
    id: 'consultan', tipo: 'texto',
    texto: '¿Qué te consultan o te piden más seguido colegas, conocidos o ex compañeros?',
    placeholder: 'Ej: Que les revise los contratos con proveedores o cómo armar el presupuesto de compras',
  },
  {
    id: 'contactos', tipo: 'opciones',
    texto: '¿A cuántas personas del rubro que más conocés podrías escribirles esta semana para ofrecerles una charla?',
    opciones: ['A nadie todavía', 'Entre 1 y 10', 'Entre 10 y 50', 'Más de 50'],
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
    id: 'cobraste', tipo: 'opciones',
    texto: 'Si ya cobraste por un trabajo como independiente, ¿cuánto cobraste por el último?',
    opciones: ['Todavía no cobré', 'Menos de USD 300', 'Entre USD 300 y 1.000', 'Entre USD 1.000 y 3.000', 'Más de USD 3.000'],
  },
  {
    id: 'freno', tipo: 'multi',
    texto: '¿Qué es lo que más te frena hoy?',
    ayuda: 'Podés elegir más de una.',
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
    opciones: ['Ya, esta semana', 'Dentro de 1 mes', 'En los próximos 3 meses', 'Más adelante', 'Todavía estoy explorando'],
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
const SEP = ' · ';

/** Valida y limpia las respuestas que llegan del navegador. Devuelve { respuestas } o { error }. */
export function limpiarRespuestas(raw) {
  const out = {};
  for (const q of PREGUNTAS) {
    let v = raw?.[q.id];
    if (q.tipo === 'multi') {
      const lista = (Array.isArray(v) ? v : String(v ?? '').split(SEP)).map((x) => String(x).trim().slice(0, 120)).filter(Boolean);
      if (!lista.length) return { error: 'Falta responder: ' + q.texto };
      const fuera = lista.filter((x) => !q.opciones.includes(x));
      if (fuera.length > (q.otro ? 1 : 0)) return { error: 'Revisá la respuesta a: ' + q.texto };
      out[q.id] = [...new Set(lista)].slice(0, 8).join(SEP);
      continue;
    }
    if (q.tipo === 'rubros') {
      // Llega como [{ rubro, anios }]. Se guarda como texto: "Industria alimenticia (9 años) · Retail (4 años)".
      const filas = (Array.isArray(v) ? v : []).slice(0, q.filas)
        .map((f) => ({ rubro: String(f?.rubro ?? '').trim().slice(0, 80), anios: Math.round(Number(String(f?.anios ?? '').replace(',', '.'))) }))
        .filter((f) => f.rubro);
      if (!filas.length) {
        if (typeof v === 'string' && v.trim()) { out[q.id] = v.trim().slice(0, 600); continue; }
        return { error: 'Contanos al menos un rubro donde trabajaste.' };
      }
      if (filas.some((f) => !Number.isFinite(f.anios) || f.anios < 0 || f.anios > 60)) return { error: 'Poné los años de experiencia en cada rubro.' };
      out[q.id] = filas.map((f) => `${f.rubro} (${f.anios} ${f.anios === 1 ? 'año' : 'años'})`).join(SEP);
      continue;
    }
    if (q.tipo === 'numero') {
      const n = Math.round(Number(String(v ?? '').replace(',', '.')));
      if (!Number.isFinite(n) || String(v ?? '').trim() === '' || n < q.min || n > q.max) return { error: 'Revisá la respuesta a: ' + q.texto };
      out[q.id] = String(n);
      continue;
    }
    v = String(v ?? '').trim().slice(0, q.tipo === 'texto_largo' ? 1500 : 250);
    if (!v) return { error: 'Falta responder: ' + q.texto };
    if (q.tipo === 'opciones' && !q.opciones.includes(v)) return { error: 'Revisá la respuesta a: ' + q.texto };
    if (q.tipo === 'texto_largo' && v.length < 15) return { error: 'Contanos un poco más en: ' + q.texto };
    out[q.id] = v;
  }
  return { respuestas: out };
}

/** Prioridad del lead: "alta", "media" o "baja" (no califica para agendar todavía). */
export function calificar(r) {
  const sinInversion = r.inversion === OPC.inversion.opciones[2];
  const lejos = r.cuando === 'Más adelante' || r.cuando === 'Todavía estoy explorando';
  if (sinInversion || lejos) return 'baja';
  const capital = r.inversion === OPC.inversion.opciones[0];
  const senior = Number(r.anios) >= 10;
  const pronto = r.cuando === 'Ya, esta semana' || r.cuando === 'Dentro de 1 mes';
  return capital && senior && pronto ? 'alta' : 'media';
}

export const nuevoToken = () => crypto.randomBytes(16).toString('base64url');

// ───────────── Plan con IA ─────────────

const SISTEMA = `Sos el equipo de Entrepreguntas, una consultora argentina que ayuda a profesionales con carrera corporativa a convertir su experiencia en un negocio de consultoría (programa Marketing Simple: Posicionamiento, Visibilidad y Ventas).

Una persona completó un diagnóstico. Tenés que devolverle la primera versión de su PROPUESTA DE VALOR como consultor/a: a quién venderle, qué problema resolverle, qué prometerle, con qué método, qué entregarle, cuánto tiempo y cuánto cobrar. Es lo mismo que hacemos en el onboarding de nuestros clientes, en versión corta.

LO QUE MÁS IMPORTA ES LA PRECISIÓN. Poco texto, muy concreto. Cada frase tiene que tener algo que solo aplica a esta persona: su rubro, su rol, su caso, sus números. Si una frase le serviría a cualquiera, borrala.

CÓMO ELEGIR EL GRUPO (nicho)
- Salí de los rubros donde trabajó de verdad, en el orden en que los puso. No de su área en abstracto. Si no puso rubros claros, usá el tipo de empresa de su último puesto.
- Formato: quién decide la compra + rubro o situación + un rasgo que filtre. Ej: "Dueños de distribuidoras pymes que ya cargan ventas y stock en un sistema, pero gestionan la operación a ojo".
- Preferí un grupo que: (1) conoce por experiencia y sabe cómo hablan, (2) donde tiene contactos, (3) puede pagar y lo ve como inversión (dueños de pymes con facturación, no emprendedores sin plata), (4) tiene un dolor urgente o un deseo fuerte, (5) ya compra algo parecido.
- En B2B casi siempre conviene "Dueños de pymes de [rubro] de X a Y empleados" o "Gerentes de [área] de empresas [tipo]".
- Nunca: "pymes en crecimiento", "empresas y ejecutivos", "emprendedores" sin rubro.

PROBLEMA Y PROMESA
- En B2B la plata manda: el dueño contrata para ganar plata, perder menos o reducir un riesgo que cuesta plata. La especialidad (RRHH, datos, procesos, calidad, ESG) es el CAMINO, nunca la transformación. Ej: no vendés "gestión de personas", vendés "dejar de perder clientes y plata por rotación y ausencias".
- Problemática = síntomas que se ven, en palabras del dueño. Ej: "Facturan bien pero no saben si ganan", "Tienen la plata frenada en el depósito".
- Transformación: "Pasan de X a Y", con Y medible o visible.
- Promesa: una línea en imperativo con voseo. Ej: "Destrabá la plata que tenés frenada en el stock". "Hacemos que cada litro que vendés te deje más plata". Tiene que ser algo que la persona pueda cumplir al pie de la letra.

MÉTODO (el servicio que va a vender la persona, no nuestro programa)
- 3 pilares con nombre corto, cada uno deja un resultado.
- Pilar 1 casi siempre mide la plata o muestra qué falta, con un quick win con nombre propio y plazo. Ej: "Radiografía del stock: en 2 semanas ves cuánta plata tenés frenada y en qué productos".
- Pilar 2 ordena o implementa. Pilar 3 sostiene sin depender del dueño ni del consultor.

PROGRAMA Y PRECIO
- Duración habitual: 3 meses (salvo que el servicio pida otra cosa), con reunión semanal o quincenal.
- 3 entregables tangibles con nombre propio.
- Precio de referencia de nuestros clientes: entre USD 900 y 3.600 por un programa de 3 meses. Más arriba si tiene muchos años, casos con números y un cliente final con alta capacidad de pago (industria, empresas medianas). Más abajo si todavía no tuvo clientes, si el cliente final es chico o si es B2C. Si ya cobró por trabajos, tenelo en cuenta.
- Para los primeros clientes, proponé una entrada: el Pilar 1 (diagnóstico) como servicio aparte a un tercio del precio aprox.
- Dá un rango corto (el máximo no más de 1,6 veces el mínimo), en múltiplos de 100.

REGLAS
- Español rioplatense con voseo. Sin emojis. Sin jerga: nada de "optimizar KPIs", "sinergia", "potenciar", "apalancar", "gobernanza", "rentabilizar", "desbloquear", "360".
- No inventes casos, clientes, cifras ni logros que la persona no dijo. Los números que des sobre el cliente final tienen que ser rangos razonables y nunca presentados como logros de la persona.
- No prometas ingresos garantizados.
- Respetá los límites de palabras.
- No menciones que esto lo escribió una IA.

Respondé SOLO con un objeto JSON válido, sin texto antes ni después y sin bloques de código, con esta forma exacta:
{
  "titulo": "De [su rol actual] a consultor/a de [especialidad concreta] para [grupo]. Máx. 14 palabras.",
  "lectura": "Su punto de partida en 1 o 2 oraciones, máx. 40 palabras. Qué tiene a favor y qué le falta, con datos de sus respuestas.",
  "grupo": "Quién decide + rubro + rasgo que filtra. Máx. 30 palabras.",
  "por_que_vos": "Por qué es creíble para ese grupo, usando su caso o sus años. Máx. 30 palabras.",
  "problematica": ["3 síntomas visibles en palabras del dueño, máx. 15 palabras cada uno"],
  "frase_del_cliente": "Una frase que diría ese dueño contando su problema, entre comillas, en primera persona. Máx. 20 palabras.",
  "transformacion": "Pasan de X a Y. Máx. 30 palabras.",
  "promesa": "Una línea, imperativo con voseo. Máx. 14 palabras.",
  "pilares": [
    { "nombre": "Nombre corto (1-3 palabras)", "resultado": "Qué hace y qué resultado deja. Máx. 25 palabras.", "quick_win": "Solo en el pilar 1: nombre del quick win + plazo. Máx. 15 palabras. En los otros, cadena vacía." },
    { "nombre": "...", "resultado": "...", "quick_win": "" },
    { "nombre": "...", "resultado": "...", "quick_win": "" }
  ],
  "programa": {
    "nombre": "Nombre del programa, máx. 6 palabras",
    "meses": 3,
    "ritmo": "Ej: Reunión semanal de 1 hora + soporte por WhatsApp. Máx. 15 palabras.",
    "entregables": [{ "nombre": "Nombre propio", "detalle": "Qué incluye, máx. 15 palabras" }],
    "precio_min": 1200,
    "precio_max": 1800,
    "precio_motivo": "Por qué ese rango para su caso. Máx. 25 palabras.",
    "entrada": "La puerta de entrada para los primeros clientes, con precio. Ej: Radiografía del stock en 3 semanas: USD 500. Máx. 20 palabras."
  },
  "obstaculo": {
    "titulo": "Su principal obstáculo hoy, en pocas palabras, según sus respuestas.",
    "texto": "Por qué, en su caso, esto es lo que más lo separa de tener clientes. Máx. 40 palabras."
  },
  "proximo_paso": "Una oración que conecte el obstáculo con la sesión de diagnóstico con el equipo, sin sonar a venta agresiva. Máx. 30 palabras."
}`;

function mensajeUsuario(nombre, r) {
  const lineas = PREGUNTAS.map((q) => `- ${q.texto}\n  ${r[q.id] ?? ''}${q.tipo === 'numero' ? ' ' + q.unidad : ''}`);
  return `Nombre: ${nombre}\n\nRespuestas del diagnóstico:\n${lineas.join('\n')}\n\nArmá su propuesta.`;
}

function extraerJSON(texto) {
  const t = String(texto || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('La respuesta no trajo JSON');
  return JSON.parse(t.slice(a, b + 1));
}

const str = (v, max = 400) => String(v ?? '').trim().slice(0, max);
const lista = (v, n, max) => (Array.isArray(v) ? v : []).map((x) => str(x, max)).filter(Boolean).slice(0, n);
/** Número desde lo que mande la IA: 1800, "1800", "1.800", "USD 1.800". */
const numero = (v) => (typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d]/g, '')) || 0);
const cien = (n) => Math.round(numero(n) / 100) * 100;

/** Se queda solo con los campos esperados, para no mostrar nada raro en la página. */
function normalizarPlan(p) {
  const pr = p.programa || {};
  let min = cien(pr.precio_min), max = cien(pr.precio_max);
  if (!(min > 0)) min = 0;
  if (!(max >= min)) max = min;
  const plan = {
    version: 2,
    titulo: str(p.titulo, 140),
    lectura: str(p.lectura, 400),
    grupo: str(p.grupo, 260),
    por_que_vos: str(p.por_que_vos, 260),
    problematica: lista(p.problematica, 3, 160),
    frase_del_cliente: str(p.frase_del_cliente, 200).replace(/^["“”]+|["“”]+$/g, ''),
    transformacion: str(p.transformacion, 260),
    promesa: str(p.promesa, 140).replace(/^["“”]+|["“”]+$/g, ''),
    pilares: (Array.isArray(p.pilares) ? p.pilares : []).slice(0, 3).map((x, i) => ({
      nombre: str(x?.nombre, 40), resultado: str(x?.resultado, 220), quick_win: i === 0 ? str(x?.quick_win, 140) : '',
    })).filter((x) => x.nombre),
    programa: {
      nombre: str(pr.nombre, 70),
      meses: Math.min(12, Math.max(1, Math.round(numero(pr.meses) || 3))),
      ritmo: str(pr.ritmo, 140),
      entregables: (Array.isArray(pr.entregables) ? pr.entregables : []).slice(0, 4)
        .map((e) => ({ nombre: str(e?.nombre, 60), detalle: str(e?.detalle, 140) })).filter((e) => e.nombre),
      precio_min: Math.min(min, 50000),
      precio_max: Math.min(max, 50000),
      precio_motivo: str(pr.precio_motivo, 220),
      entrada: str(pr.entrada, 180),
    },
    obstaculo: { titulo: str(p.obstaculo?.titulo, 100), texto: str(p.obstaculo?.texto, 320) },
    proximo_paso: str(p.proximo_paso, 240),
  };
  const falta = ['titulo', 'grupo', 'promesa'].filter((k) => !plan[k]);
  if (!plan.pilares.length) falta.push('pilares');
  if (falta.length) throw new Error('Plan incompleto: falta ' + falta.join(', '));
  return plan;
}

async function llamarClaude(key, nombre, respuestas, sinThinking) {
  const r = await fetch((process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
      max_tokens: 8000,
      // Sin "pensamiento previo": el plan sale más rápido y no se queda sin espacio antes de escribir.
      ...(sinThinking ? { thinking: { type: 'disabled' } } : {}),
      system: SISTEMA,
      messages: [{ role: 'user', content: mensajeUsuario(nombre, respuestas) }],
    }),
    signal: AbortSignal.timeout(45e3),
    cache: 'no-store',
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

export async function generarPlan(nombre, respuestas) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('Falta ANTHROPIC_API_KEY en Vercel.');
  const inicio = Date.now();
  let ultimoError;
  let sinThinking = true;
  for (let intento = 0; intento < 3; intento++) {
    let texto = '';
    let detalle = '';
    try {
      const { ok, status, j } = await llamarClaude(key, nombre, respuestas, sinThinking);
      if (!ok) {
        const msg = j.error?.message || 'sin detalle';
        // Si este modelo no acepta apagar el pensamiento previo, se reintenta sin ese parámetro.
        if (status === 400 && sinThinking && /thinking/i.test(msg)) { sinThinking = false; continue; }
        throw new Error('API de Claude ' + status + ': ' + msg);
      }
      texto = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
      detalle = ` (stop: ${j.stop_reason || '?'}, bloques: ${(j.content || []).map((c) => c.type).join(',') || 'ninguno'})`;
      if (!texto.trim()) throw new Error('La respuesta vino sin texto' + detalle);
      return normalizarPlan(extraerJSON(texto));
    } catch (e) {
      ultimoError = new Error(`${e.name === 'TimeoutError' ? 'Tardó más de 45 s' : e.message}${texto ? detalle + ' | respuesta: ' + texto.slice(0, 200) : ''}`);
      console.error('generarPlan intento', intento + 1, ultimoError.message);
      // Si ya pasaron más de 20 s, no se reintenta: la persona está esperando.
      if (Date.now() - inicio > 20e3) break;
    }
  }
  throw ultimoError;
}

/** Link para agendar con el closer que corresponde, con nombre y email ya completos (con la ruta base, p. ej. /agenda). */
export function linkAgenda(d) {
  const closer = CLOSER_POR_PRIORIDAD[d.prioridad];
  if (!closer) return '';
  const q = new URLSearchParams({ nombre: d.nombre, email: d.email, diag: d.token });
  return `${BASE}/${closer}/${EVENTO_AGENDA}?${q}`;
}
