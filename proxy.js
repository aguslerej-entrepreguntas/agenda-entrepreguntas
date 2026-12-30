import { NextResponse } from 'next/server';

// La API vieja (sin /agenda) sigue respondiendo igual, sin redirección:
// la usan el cron de Supabase (/api/recordatorios) y la conexión con Google.
export function proxy(req) {
  const url = req.nextUrl.clone();
  if (url.basePath === '' && url.pathname.startsWith('/api/')) {
    return NextResponse.rewrite(new URL('/agenda' + url.pathname + url.search, req.url));
  }
  // entrepreguntas.com/masterclass muestra public/masterclass.html
  if (url.basePath === '' && url.pathname === '/masterclass') {
    return NextResponse.rewrite(new URL('/agenda/masterclass.html' + url.search, req.url));
  }
  return NextResponse.next();
}
