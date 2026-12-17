export const metadata = { title: 'Política de privacidad · Entrepreguntas' };

export default function Privacidad() {
  return (
    <div className="publica">
      <div className="logo">entrepreguntas<span>.</span></div>
      <div className="card">
        <h1>Política de privacidad</h1>
        <p className="sub">Agenda de Entrepreguntas LLC · Última actualización: diciembre de 2026</p>

        <h3 style={{ marginTop: 20 }}>Qué datos guardamos</h3>
        <p>Cuando agendás una reunión guardamos tu nombre, tu email, tu WhatsApp, tu usuario de Instagram, tu zona horaria,
          el horario elegido y las respuestas del formulario.</p>

        <h3>Para qué los usamos</h3>
        <p>Solo para organizar y preparar la reunión: crear el evento en el calendario de la persona del equipo que te atiende,
          enviarte la invitación con el link de Google Meet y contactarte para confirmarla.</p>

        <h3>Google Calendar</h3>
        <p>La agenda se conecta a los calendarios de Google del equipo de Entrepreguntas para ver qué horarios están ocupados
          y crear los eventos de las reuniones. No accedemos a los calendarios de las personas que agendan.
          El uso de la información recibida de las APIs de Google cumple con la Política de datos de usuario de los servicios de API de Google,
          incluidos los requisitos de uso limitado.</p>

        <h3>Diagnóstico y plan personalizado</h3>
        <p>Si completás el diagnóstico, guardamos tus respuestas, tu nombre, tu email, tu WhatsApp y tu usuario de Instagram
          para armarte el plan, mandártelo por mail y contactarte. Para redactar el plan, tus respuestas se procesan con la API de Claude (Anthropic).</p>

        <h3>Con quién los compartimos</h3>
        <p>No vendemos ni compartimos tus datos con terceros. Se guardan en los servicios que usamos para que la agenda funcione
          (Google, Vercel, Supabase, Resend y Anthropic).</p>

        <h3>Tus derechos</h3>
        <p>Podés pedirnos ver, corregir o borrar tus datos escribiéndonos por Instagram a @entrepreguntas_.</p>
      </div>
    </div>
  );
}
