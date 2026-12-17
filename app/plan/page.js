import Quiz from '@/components/Quiz';
import Pixel from '@/components/Pixel';
import { PREGUNTAS } from '@/lib/plan';

export const metadata = {
  title: 'De la corpo a la consultoría · Tu plan personalizado · Entrepreguntas',
  description: 'Respondé 9 preguntas y recibí un plan personalizado para convertir tu experiencia corporativa en un negocio de consultoría.',
  openGraph: {
    title: '¿Tu experiencia corporativa ya puede ser un negocio de consultoría?',
    description: 'Diagnóstico gratuito de 3 minutos con un plan hecho para vos.',
  },
};

export default function PlanPage() {
  return (
    <>
      <Pixel />
      <Quiz preguntas={PREGUNTAS} />
    </>
  );
}
