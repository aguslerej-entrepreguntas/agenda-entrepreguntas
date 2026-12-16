'use client';
import { useEffect, useState } from 'react';

// Mismos videos que la página de éxito anterior (pre-asesoria.subscribepage.io).
const VIDEO_CONFIRMACION = 'o41utp9hJPU';
const HISTORIAS = [
  ['Gigi', 'Consultoría para profesionales', 'Q9PaSgisrjk'],
  ['Nico', 'Coach para profesionales', 'pi97RDH9oE4'],
  ['Sele', 'Asesora de finanzas', 'dpTQfpTr6u4'],
  ['Aure', 'Consultoría pymes', 'cPSOpuhRweI'],
  ['Ale', 'Consultor de ventas', 'sUkQO0ykzzM'],
  ['Santi', 'Terapeuta', 'x9ROMVD4emE'],
  ['Juli', 'Coach fitness', 'vPA1o8DvL4U'],
  ['Emi', 'Mentora de emprendedores', 'V8cVXHxLyQM'],
  ['Juanjo', 'Coach marca personal', 'YXe7Cy0jHGA'],
  ['Jenny', 'Terapeuta holística', 'QWkOKmqSnYo'],
  ['Ale', 'Coach de ventas', 'Npg2lZ5-scA'],
  ['Joaco', 'De ingeniero a coach', 'jFva4ivjyjI'],
  ['Georgi', 'De la corpo a consultora de marca', 'KAQeLZj8OQo'],
];

const embed = (id, auto) => `https://www.youtube-nocookie.com/embed/${id}?rel=0${auto ? '&autoplay=1' : ''}`;

/** Muestra la miniatura y carga el video recién al tocarla, para que la página abra rápido. */
function Video({ id, titulo }) {
  const [activo, setActivo] = useState(false);
  return (
    <div className="video">
      {activo ? (
        <iframe src={embed(id, true)} title={titulo} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setActivo(true)} aria-label={'Ver video: ' + titulo}>
          <img src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="play">▶</span>
        </button>
      )}
    </div>
  );
}

export default function Gracias({ closer, evento, inicio }) {
  const [cuando, setCuando] = useState('');

  useEffect(() => {
    if (!inicio) return;
    try {
      const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const f = (o) => new Intl.DateTimeFormat('es', { timeZone: zona, ...o }).format(new Date(inicio));
      const dia = f({ weekday: 'long', day: 'numeric', month: 'long' });
      setCuando(dia.charAt(0).toUpperCase() + dia.slice(1) + ', ' + f({ hour: '2-digit', minute: '2-digit', hour12: false }) + ' h');
    } catch {}
  }, [inicio]);

  return (
    <div className="gracias">
      <header className="g-hero">
        <div className="logo">entrepreguntas<span>.</span></div>
        <div className="g-check">✓</div>
        <h1>Tu sesión ya fue agendada.</h1>
        {cuando && (
          <p className="g-cuando">
            {evento ? evento + ' · ' : ''}{cuando}{closer ? ' · con ' + closer : ''}
          </p>
        )}
      </header>

      <section className="g-bloque">
        <h2>Seguí estos pasos para confirmar tu sesión</h2>
        <p className="sub">Mirá este video antes de la llamada. Te mandamos la confirmación y el link de Google Meet por mail.</p>
        <div className="video grande">
          <iframe src={embed(VIDEO_CONFIRMACION)} title="Video de confirmación" allow="encrypted-media; picture-in-picture" allowFullScreen />
        </div>
      </section>

      <section className="g-bloque">
        <h2>Algunas historias que inspiran</h2>
        <div className="g-historias">
          {HISTORIAS.map(([nombre, rubro, id], i) => (
            <div key={i}>
              <Video id={id} titulo={nombre + ': ' + rubro} />
              <p className="g-nombre"><b>{nombre}</b> · {rubro}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="g-firma">Tu experiencia ya vale. Falta que se note afuera.</p>
    </div>
  );
}
