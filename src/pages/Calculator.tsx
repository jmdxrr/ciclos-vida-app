import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { Alert, Button, Card, Field } from '../components/ui';
import { DateSelect } from '../components/DateSelect';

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
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <section className="text-center">
        <h1 className="mx-auto max-w-2xl text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
          Calcula los 7 Períodos de tu Ciclo Anual de la Vida
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
          Tu año personal va de cumpleaños a cumpleaños y se divide en 7 períodos de 52 días
          gobernados por los 7 planetas clásicos. Descubre en cuál estás hoy, qué favorece cada
          etapa y qué precauciones tomar para atraer dinero, prosperidad y éxito.
        </p>
      </section>

      <Card className="mx-auto mt-8 max-w-md">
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
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Field
                label="Nombre (opcional)"
                placeholder="Nombre"
                maxLength={80}
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
              />
            </div>
            <DateSelect
              day={birthDay}
              month={birthMonth}
              onDayChange={setBirthDay}
              onMonthChange={setBirthMonth}
            />
          </div>
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={submitting} className="mx-auto px-6">
            {submitting ? 'Calculando…' : 'Calcular mi Ciclo Anual'}
          </Button>
          <p className="text-center text-xs text-slate-400">
            No guardamos tu año de nacimiento: el cálculo solo usa día y mes.
          </p>
        </form>
      </Card>

      {/* Contenido educativo SEO */}
      <section className="mx-auto mt-14 max-w-3xl space-y-10 text-sm leading-relaxed text-slate-700 sm:mt-16">
        <article>
          <h2 className="text-lg font-semibold text-slate-900">
            Cómo funcionan los ciclos de 52 días de tu vida
          </h2>
          <p className="mt-3">
            A diferencia del año calendario, tu ciclo anual comienza el día de tu cumpleaños y
            termina la víspera del siguiente. Ese período de 365 días se divide en{' '}
            <strong className="text-slate-900">7 períodos de 52 días</strong>, cada uno gobernado por un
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
          <h2 className="text-lg font-semibold text-slate-900">Los días de transición</h2>
          <p className="mt-3">
            Al inicio y al final de cada período existen dos días de transición en los que
            subsisten influencias del período adyacente. En esas fechas conviene evitar decisiones
            críticas: firmas, compras mayores y lanzamientos. Tu reporte marca automáticamente
            esos días para que los tengas presentes.
          </p>
        </article>
        <article>
          <h2 className="text-lg font-semibold text-slate-900">Más sobre los ciclos</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <a href="/ciclos-dinero-prosperidad-abundancia" className="text-amber-700 underline hover:text-amber-800">
                Ciclos del dinero, la prosperidad y la abundancia
              </a>
            </li>
            <li>
              <a href="/control-vida-exito-ciclos" className="text-amber-700 underline hover:text-amber-800">
                Toma el control de tu vida y tu éxito con los ciclos
              </a>
            </li>
            <li>
              <a href="/periodos-ciclo-anual" className="text-amber-700 underline hover:text-amber-800">
                Los 7 períodos del ciclo anual: significado completo
              </a>
            </li>
          </ul>
        </article>
      </section>

    </div>
  );
}
