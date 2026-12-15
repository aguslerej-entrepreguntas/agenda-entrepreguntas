import { passwordCorrecta, iniciarSesion } from '@/lib/auth';

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!passwordCorrecta(password)) return Response.json({ error: 'Contraseña incorrecta' }, { status: 401 });
  await iniciarSesion();
  return Response.json({ ok: true });
}
