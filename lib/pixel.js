/** Dispara un evento del píxel si está cargado. */
export function evento(nombre, custom = false) {
  try { if (typeof window !== 'undefined' && window.fbq) window.fbq(custom ? 'trackCustom' : 'track', nombre); } catch {}
}
