/** @type {import('next').NextConfig} */
const BASE = '/agenda';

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
};
export default nextConfig;
