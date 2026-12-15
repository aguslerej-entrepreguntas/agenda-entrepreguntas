import { partes, aUtc } from './tz';

const hm = (s) => s.split(':').map(Number);

/**
 * Horarios libres (ms UTC) de un closer para un evento.
 * ocupado: [{ ini, fin }] en ms.
 */
export function generarSlots({ closer, evento, ocupado, ahora = Date.now() }) {
  const zona = closer.zona || 'America/Argentina/Buenos_Aires';
  const horario = closer.horario || {};
  const dur = evento.duracion * 60e3;
  const paso = Math.max(5, evento.intervalo) * 60e3;
  const margen = (evento.margen || 0) * 60e3;
  const desde = ahora + (evento.anticipacion_horas || 0) * 3600e3;
  const hoy = partes(ahora, zona);
  const slots = [];

  for (let i = 0; i <= evento.dias_adelante; i++) {
    const dia = partes(aUtc(hoy.y, hoy.m, hoy.d + i, 12, 0, zona), zona);
    for (const [a, b] of horario[dia.dow] || horario[String(dia.dow)] || []) {
      const [h1, m1] = hm(a), [h2, m2] = hm(b);
      const tIni = aUtc(dia.y, dia.m, dia.d, h1, m1, zona);
      const tFin = aUtc(dia.y, dia.m, dia.d, h2, m2, zona);
      for (let s = tIni; s + dur <= tFin; s += paso) {
        if (s < desde) continue;
        const choca = ocupado.some((o) => s < o.fin + margen && s + dur > o.ini - margen);
        if (!choca) slots.push(s);
      }
    }
  }
  return slots;
}

export function rangoBusqueda(evento, ahora = Date.now()) {
  return { desde: ahora, hasta: ahora + (evento.dias_adelante + 2) * 86400e3 };
}
