/** @type {import('next').NextConfig} */
const BASE = '/agenda';
// Dirección interna de la landing en MailerLite. La gente ve entrepreguntas.com/masterclass.
const LANDING_MASTERCLASS = 'https://masterclass-entrepreguntas.subscribepage.io';

const nextConfig = {
  basePath: BASE,
  env: { NEXT_PUBLIC_BASE_PATH: BASE },
  async redirects() {
    return [
      // entrepreguntas.com → entrepreguntas.com/agenda
      { source: '/', destination: BASE, basePath: false, permanent: false },
      // Links viejos (…vercel.app/leandro/llamada) → /agenda/leandro/llamada
      { source: '/:path((?!agenda(?:/|$)|masterclass(?:/|$)|api/|_next/).*)', destination: BASE + '/:path', basePath: false, permanent: false },
    ];
  },
  async rewrites() {
    return [
      // entrepreguntas.com/masterclass muestra la landing sin cambiar la dirección
      { source: '/masterclass', destination: LANDING_MASTERCLASS + '/', basePath: false },
    ];
  },
};
export default nextConfig;
