// Manejo de zonas horarias sin librerías.

const cache = {};
function formatter(zona) {
  if (!cache[zona]) {
    cache[zona] = new Intl.DateTimeFormat('en-US', {
      timeZone: zona, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
    });
  }
  return cache[zona];
}

const DOW = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Partes de fecha/hora local de un instante (ms) en una zona. */
export function partes(t, zona) {
  const p = {};
  for (const x of formatter(zona).formatToParts(new Date(t))) p[x.type] = x.value;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second, dow: DOW[p.weekday] };
}

/** Diferencia (ms) entre la hora local de la zona y UTC en ese instante. */
export function offset(t, zona) {
  const p = partes(t, zona);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(t / 1000) * 1000;
}

/** Fecha y hora local de una zona → instante UTC (ms). */
export function aUtc(y, m, d, h, mi, zona) {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const o1 = offset(guess, zona);
  const t = guess - o1;
  const o2 = offset(t, zona);
  return o1 === o2 ? t : guess - o2;
}

export function zonaValida(z) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch { return false; }
}
