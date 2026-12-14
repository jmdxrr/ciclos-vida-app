import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Simulation, SimulationPerson } from '../types';
import { api, ApiError, formatBirthDate, formatIsoDate } from '../lib/api';
import { PLANET_COLORS, PlanetLegend } from '../components/planets';
import { Alert, Button, Card } from '../components/ui';

function PersonResult({
  person,
  index,
  onOpenCycle,
}: {
  person: SimulationPerson;
  index: number;
  onOpenCycle: (person: SimulationPerson) => void;
}) {
  const current = person.current_period;
  const displayName = person.name ?? `Persona ${index + 1}`;
  return (
    <Card className="flex flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 truncate text-sm font-semibold text-slate-900">{displayName}</h3>
        <span className="shrink-0 text-xs text-slate-500">
          Cumpleaños: {formatBirthDate(person.birth_day, person.birth_month)}
        </span>
      </div>
      {current ? (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${PLANET_COLORS[current.number - 1]}`}
            >
              {current.planet_symbol} Período {current.number} · {current.planet}
            </span>
            {current.is_transition_day ? (
              <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                Día de transición
              </span>
            ) : null}
          </div>
          <p className="mt-2.5 text-xs font-medium text-slate-600">
            {formatIsoDate(current.start_date)} → {formatIsoDate(current.end_date)}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-amber-500"
                style={{ width: `${Math.min(100, ((current.days_elapsed ?? 0) / current.days) * 100)}%` }}
              />
            </div>
            <span className="shrink-0 text-xs font-semibold text-slate-700">
              día {current.days_elapsed}/{current.days}
            </span>
          </div>
          <h4 className="mt-3 text-xs font-semibold text-slate-900">{current.content.title}</h4>
          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-700">
            {current.content.summary}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
            <div className="min-w-0">
              <h5 className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Lo mejor para este día
              </h5>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {current.content.favorableFor[0]}
              </p>
            </div>
            <div className="min-w-0">
              <h5 className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                Precaución
              </h5>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {current.content.avoidOrCaution[0]}
              </p>
            </div>
          </div>
          {current.is_transition_day ? (
            <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
              La fecha simulada cae en un día de transición: conviene evitar decisiones críticas
              (firmas, compras mayores, lanzamientos).
            </p>
          ) : null}
          <Button variant="ghost" className="mt-4 self-start text-xs" onClick={() => onOpenCycle(person)}>
            Ver su ciclo completo
          </Button>
        </>
      ) : (
        <p className="mt-3 text-xs text-slate-500">
          Sin período activo para la fecha simulada.
        </p>
      )}
    </Card>
  );
}

export function SimulationResult() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .getSimulation(id)
      .then((data) => setSimulation(data.simulation))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'No se pudo cargar la simulación.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function openCycle(person: SimulationPerson, index: number) {
    const key = person.name ?? `persona-${index}`;
    setOpening(key);
    try {
      const { report } = await api.calculate({
        birth_day: person.birth_day,
        birth_month: person.birth_month,
        subject_name: person.name ?? undefined,
      });
      navigate(`/reporte/${report.id}`);
    } catch {
      setOpening(null);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-sm text-slate-500">Cargando la simulación…</p>
      </div>
    );
  }
  if (error || !simulation) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Alert>{error ?? 'Simulación no encontrada.'}</Alert>
        <div className="mt-4 flex justify-center">
          <Button onClick={() => navigate('/simulador')}>Nueva simulación</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <header className="text-center">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Simulación del {formatIsoDate(simulation.sim_date)}
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Así estará el ciclo anual de cada persona el día{' '}
          <strong className="font-semibold text-slate-800">
            {formatIsoDate(simulation.sim_date)}
          </strong>
          . Compara períodos, y recuerda: en los días de transición conviene postergar decisiones
          críticas.
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {simulation.people.map((person, index) => (
          <PersonResult
            key={`${person.name ?? 'persona'}-${index}`}
            person={person}
            index={index}
            onOpenCycle={(p) => void openCycle(p, index)}
          />
        ))}
      </div>

      <PlanetLegend />

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => navigate('/simulador')}>Nueva simulación</Button>
        <Link to="/mis-reportes" className="text-xs text-slate-500 underline hover:text-slate-700">
          Ver mis cálculos guardados
        </Link>
      </div>
      {opening ? (
        <p className="mt-3 text-center text-xs text-slate-400">Abriendo el ciclo de {opening}…</p>
      ) : null}
    </div>
  );
}
