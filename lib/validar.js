import { zonaValida } from './tz';

const RESERVADOS = new Set(['admin', 'login', 'api', '_next', 'favicon.ico', 'gracias', 'privacidad']);
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const TIPOS = new Set(['opciones', 'desplegable', 'texto', 'texto_largo', 'telefono']);

export function slugify(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

function texto(v, max = 500) { return String(v ?? '').trim().slice(0, max); }
function entero(v, min, max, def) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
}

export function validarCloser(b) {
  const nombre = texto(b.nombre, 80);
  const slug = slugify(b.slug || b.nombre);
  const email = texto(b.email, 200).toLowerCase();
  const zona = texto(b.zona, 60) || 'America/Argentina/Buenos_Aires';
  if (!nombre) throw new Error('Falta el nombre.');
  if (!slug) throw new Error('Falta el link.');
  if (RESERVADOS.has(slug)) throw new Error('Ese link está reservado, elegí otro.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('El mail del calendario no es válido.');
  if (!zonaValida(zona)) throw new Error('Zona horaria inválida.');

  const horario = {};
  for (let d = 1; d <= 7; d++) {
    const tramos = (b.horario?.[d] || b.horario?.[String(d)] || [])
      .filter((t) => Array.isArray(t) && HORA.test(t[0]) && HORA.test(t[1]));
    for (const [a, z] of tramos) if (a >= z) throw new Error('Hay un horario que termina antes de empezar.');
    const orden = tramos.map(([a, z]) => [a, z]).sort((x, y) => x[0].localeCompare(y[0]));
    for (let i = 1; i < orden.length; i++) {
      if (orden[i][0] < orden[i - 1][1]) throw new Error('Hay dos horarios que se superponen el ' + DIAS[d - 1] + '.');
    }
    if (orden.length) horario[d] = orden;
  }
  return {
    nombre, slug, email, zona, horario, activo: b.activo !== false,
    dias_adelante: entero(b.dias_adelante, 1, 60, 4),
    max_por_dia: entero(b.max_por_dia, 0, 50, 3),
    anticipacion_horas: entero(b.anticipacion_horas, 0, 720, 18),
  };
}

export function validarEvento(b) {
  const nombre = texto(b.nombre, 120);
  const slug = slugify(b.slug || b.nombre);
  if (!nombre) throw new Error('Falta el nombre del evento.');
  if (!slug) throw new Error('Falta el link del evento.');

  const ids = new Set();
  const preguntas = (Array.isArray(b.preguntas) ? b.preguntas : []).map((q, i) => {
    const t = texto(q.texto, 1500);
    if (!t) throw new Error(`La pregunta ${i + 1} está vacía.`);
    const tipo = TIPOS.has(q.tipo) ? q.tipo : 'texto';
    let id = slugify(q.id) || 'p' + (i + 1);
    while (ids.has(id)) id += '-' + (i + 1);
    ids.add(id);
    const out = { id, texto: t, tipo, requerida: q.requerida !== false };
    if (tipo === 'opciones' || tipo === 'desplegable') {
      out.opciones = (q.opciones || []).map((o) => texto(o, 300)).filter(Boolean);
      if (!out.opciones.length) throw new Error(`La pregunta ${i + 1} no tiene opciones.`);
      if (tipo === 'opciones') out.otro = !!q.otro;
    }
    return out;
  });

  return {
    nombre, slug,
    duracion: entero(b.duracion, 5, 480, 45),
    intervalo: entero(b.intervalo, 5, 240, 30),
    margen: entero(b.margen, 0, 240, 0),
    anticipacion_horas: entero(b.anticipacion_horas, 0, 720, 3),
    dias_adelante: entero(b.dias_adelante, 1, 90, 4),
    max_por_dia: entero(b.max_por_dia, 0, 50, 0),
    titulo: texto(b.titulo, 200) || '{evento} — {lead} y {closer}',
    descripcion: texto(b.descripcion, 3000),
    preguntas,
    activo: b.activo !== false,
  };
}
