import './plan-v2.css';
import Quiz from '@/components/Quiz';
import Pixel from '@/components/Pixel';
import { PREGUNTAS } from '@/lib/plan';

export const metadata = {
  title: 'De la corpo a la consultoría · Tu plan personalizado · Entrepreguntas',
  description: 'Respondé unas preguntas y recibí tu propuesta de consultoría: a quién venderle, qué método usar y cuánto cobrar.',
  openGraph: {
    title: '¿Tu experiencia corporativa ya puede ser un negocio de consultoría?',
    description: 'Diagnóstico gratuito de 4 minutos con un plan hecho para vos.',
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
