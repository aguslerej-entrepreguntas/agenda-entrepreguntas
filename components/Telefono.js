'use client';
import { useEffect, useState } from 'react';

// [código ISO, nombre, prefijo]
export const PAISES = [
  ['AR', 'Argentina', '54'], ['UY', 'Uruguay', '598'], ['CL', 'Chile', '56'], ['PY', 'Paraguay', '595'],
  ['BO', 'Bolivia', '591'], ['PE', 'Perú', '51'], ['EC', 'Ecuador', '593'], ['CO', 'Colombia', '57'],
  ['VE', 'Venezuela', '58'], ['MX', 'México', '52'], ['BR', 'Brasil', '55'], ['CR', 'Costa Rica', '506'],
  ['PA', 'Panamá', '507'], ['GT', 'Guatemala', '502'], ['SV', 'El Salvador', '503'], ['HN', 'Honduras', '504'],
  ['NI', 'Nicaragua', '505'], ['DO', 'República Dominicana', '1'], ['PR', 'Puerto Rico', '1'], ['CU', 'Cuba', '53'],
  ['ES', 'España', '34'], ['US', 'Estados Unidos', '1'], ['CA', 'Canadá', '1'], ['IT', 'Italia', '39'],
  ['FR', 'Francia', '33'], ['DE', 'Alemania', '49'], ['GB', 'Reino Unido', '44'], ['PT', 'Portugal', '351'],
  ['NL', 'Países Bajos', '31'], ['CH', 'Suiza', '41'], ['IE', 'Irlanda', '353'], ['AU', 'Australia', '61'],
  ['NZ', 'Nueva Zelanda', '64'], ['IL', 'Israel', '972'], ['AE', 'Emiratos Árabes', '971'],
];

// Zona horaria → país, para elegir el país por defecto.
const ZONAS = {
  'America/Argentina': 'AR', 'America/Buenos_Aires': 'AR', 'America/Cordoba': 'AR', 'America/Mendoza': 'AR',
  'America/Montevideo': 'UY', 'America/Santiago': 'CL', 'America/Punta_Arenas': 'CL', 'America/Asuncion': 'PY',
  'America/La_Paz': 'BO', 'America/Lima': 'PE', 'America/Guayaquil': 'EC', 'America/Bogota': 'CO',
  'America/Caracas': 'VE', 'America/Mexico_City': 'MX', 'America/Monterrey': 'MX', 'America/Cancun': 'MX',
  'America/Merida': 'MX', 'America/Tijuana': 'MX', 'America/Chihuahua': 'MX', 'America/Hermosillo': 'MX',
  'America/Mazatlan': 'MX', 'America/Sao_Paulo': 'BR', 'America/Fortaleza': 'BR', 'America/Recife': 'BR',
  'America/Bahia': 'BR', 'America/Manaus': 'BR', 'America/Costa_Rica': 'CR', 'America/Panama': 'PA',
  'America/Guatemala': 'GT', 'America/El_Salvador': 'SV', 'America/Tegucigalpa': 'HN', 'America/Managua': 'NI',
  'America/Santo_Domingo': 'DO', 'America/Puerto_Rico': 'PR', 'America/Havana': 'CU', 'Europe/Madrid': 'ES',
  'Atlantic/Canary': 'ES', 'Europe/Rome': 'IT', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/London': 'GB',
  'Europe/Lisbon': 'PT', 'Europe/Amsterdam': 'NL', 'Europe/Zurich': 'CH', 'Europe/Dublin': 'IE',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU', 'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU', 'Pacific/Auckland': 'NZ', 'Asia/Jerusalem': 'IL', 'Asia/Dubai': 'AE',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Montreal': 'CA',
};

function paisDeZona(zona) {
  if (!zona) return 'AR';
  if (ZONAS[zona]) return ZONAS[zona];
  if (zona.startsWith('America/Argentina')) return 'AR';
  if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Indiana|Kentucky|Boise)/.test(zona) || zona.startsWith('Pacific/Honolulu')) return 'US';
  return 'AR';
}

const bandera = (iso) => iso.replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));

/** Arma el número completo, con el 9 de WhatsApp para celulares de Argentina. */
export function numeroCompleto(iso, numero) {
  if (iso === 'OTRO') {
    const d = numero.replace(/[^\d]/g, '');
    return d ? '+' + d : '';
  }
  const pais = PAISES.find((p) => p[0] === iso);
  let d = numero.replace(/\D/g, '');
  if (!pais || !d) return '';
  if (d.startsWith(pais[2]) && d.length > 10) d = d.slice(pais[2].length); // pegaron el número con el código de país
  d = d.replace(/^0+/, '');
  if (iso === 'AR' && !d.startsWith('9')) d = '9' + d;
  return '+' + pais[2] + ' ' + d;
}

const AYUDA = {
  AR: 'Código de área sin 0 y sin 15. Ej: 11 2345 6789',
  MX: 'Ej: 55 1234 5678',
  ES: 'Ej: 612 34 56 78',
  US: 'Ej: 305 123 4567',
};

export default function Telefono({ id, zona, onChange }) {
  const [iso, setIso] = useState('AR');
  const [numero, setNumero] = useState('');
  const [tocado, setTocado] = useState(false);

  useEffect(() => { if (!tocado) setIso(paisDeZona(zona)); }, [zona, tocado]);
  useEffect(() => { onChange(numeroCompleto(iso, numero)); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso, numero]);

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <select aria-label="País" style={{ flex: '1 1 170px', width: 'auto' }} value={iso} onChange={(e) => { setIso(e.target.value); setTocado(true); }}>
          {PAISES.map(([c, n, p]) => <option key={c} value={c}>{bandera(c)} {n} +{p}</option>)}
          <option value="OTRO">🌐 Otro país</option>
        </select>
        <input id={id} type="tel" inputMode="tel" style={{ flex: '2 1 200px', width: 'auto' }} autoComplete="tel-national"
          placeholder={iso === 'OTRO' ? '+código de país y número' : 'Número'}
          value={numero} onChange={(e) => setNumero(e.target.value)} />
      </div>
      <div className="muted" style={{ marginTop: 6 }}>
        {iso === 'OTRO' ? 'Escribilo con el código de país adelante. Ej: +44 7700 900123' : (AYUDA[iso] || 'Sin el código de país, que ya está elegido.')}
      </div>
    </div>
  );
}
