import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { Alert, Button, Card, Field } from '../components/ui';
import { AffiliateBlock } from '../components/AffiliateBlock';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function Calculator() {
  const navigate = useNavigate();
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!birthDay || !birthMonth) {
      setError('Ingresa tu día y mes de nacimiento.');
      return;
    }
    setSubmitting(true);
    try {
      const { report } = await api.calculate({
        birth_day: Number(birthDay),
        birth_month: Number(birthMonth),
        subject_name: subjectName.trim() || undefined,
      });
      navigate(`/reporte/${report.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo calcular el ciclo. Inténtalo de nuevo.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <section className="text-center">
        <h1 className="mx-auto max-w-2xl text-2xl font-bold leading-tight text-white sm:text-3xl">
          Calcula los 7 Períodos de tu Ciclo Anual de la Vida
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
          Tu año personal va de cumpleaños a cumpleaños y se divide en 7 períodos de 52 días
          gobernados por los 7 planetas clásicos. Descubre en cuál estás hoy, qué favorece cada
          etapa y qué precauciones tomar para atraer dinero, prosperidad y éxito.
        </p>
      </section>

      <Card className="mx-auto mt-8 max-w-xl">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Honeypot: invisible para humanos, los bots lo llenan */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          <Field
            label="Nombre (opcional)"
            placeholder="Tu nombre o el de la persona"
            maxLength={80}
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-400">Día de nacimiento</span>
              <select
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-amber-500/60 focus:outline-none"
              >
                <option value="">Día</option>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-400">Mes de nacimiento</span>
              <select
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-amber-500/60 focus:outline-none"
              >
                <option value="">Mes</option>
                {MONTHS.map((month, index) => (
                  <option key={month} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" full disabled={submitting} className="mx-auto">
            {submitting ? 'Calculando…' : 'Calcular mi Ciclo Anual'}
          </Button>
          <p className="text-center text-xs text-slate-500">
            No guardamos tu año de nacimiento: el cálculo solo usa día y mes.
          </p>
        </form>
      </Card>

      {/* Contenido educativo SEO */}
      <section className="mx-auto mt-16 max-w-3xl space-y-10 text-sm leading-relaxed text-slate-300">
        <article>
          <h2 className="text-lg font-semibold text-white">
            Cómo funcionan los ciclos de 52 días de tu vida
          </h2>
          <p className="mt-3">
            A diferencia del año calendario, tu ciclo anual comienza el día de tu cumpleaños y
            termina la víspera del siguiente. Ese período de 365 días se divide en{' '}
            <strong className="text-white">7 períodos de 52 días</strong>, cada uno gobernado por un
            planeta clásico: Sol (domingo), Luna (lunes), Marte (martes), Mercurio (miércoles),
            Júpiter (jueves), Venus (viernes) y Saturno (sábado).
          </p>
          <p className="mt-3">
            En cada período, ciertas condiciones son favorables o desfavorables para el dinero, los
            negocios, la salud y las relaciones. Saber en cuál estás te permite programar
            inversiones, cierres, viajes y decisiones importantes en los momentos de mayor
            prosperidad, y tomar precaución en las etapas de cierre y transición.
          </p>
        </article>
        <article>
          <h2 className="text-lg font-semibold text-white">Los días de transición</h2>
          <p className="mt-3">
            Al inicio y al final de cada período existen dos días de transición en los que
            subsisten influencias del período adyacente. En esas fechas conviene evitar decisiones
            críticas: firmas, compras mayores y lanzamientos. Tu reporte marca automáticamente
            esos días para que los tengas presentes.
          </p>
        </article>
        <article>
          <h2 className="text-lg font-semibold text-white">Más sobre los ciclos</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <a href="/ciclos-dinero-prosperidad-abundancia" className="text-amber-300 underline hover:text-amber-200">
                Ciclos del dinero, la prosperidad y la abundancia
              </a>
            </li>
            <li>
              <a href="/control-vida-exito-ciclos" className="text-amber-300 underline hover:text-amber-200">
                Toma el control de tu vida y tu éxito con los ciclos
              </a>
            </li>
            <li>
              <a href="/periodos-ciclo-anual" className="text-amber-300 underline hover:text-amber-200">
                Los 7 períodos del ciclo anual: significado completo
              </a>
            </li>
          </ul>
        </article>
      </section>

      <div className="mx-auto mt-12 max-w-3xl">
        <AffiliateBlock />
      </div>
    </div>
  );
}
