import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { Alert, Button, Card } from '../components/ui';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const MAX_PEOPLE = 10;

const SELECT_CLASSES =
  'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/40';

interface PersonDraft {
  key: number;
  name: string;
  birthDay: string;
  birthMonth: string;
}

let personCounter = 0;

function newPerson(): PersonDraft {
  personCounter += 1;
  return { key: personCounter, name: '', birthDay: '', birthMonth: '' };
}

export function Simulator() {
  const navigate = useNavigate();
  const [simDay, setSimDay] = useState('');
  const [simMonth, setSimMonth] = useState('');
  const [people, setPeople] = useState<PersonDraft[]>([newPerson(), newPerson()]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updatePerson(key: number, patch: Partial<PersonDraft>) {
    setPeople((current) =>
      current.map((person) => (person.key === key ? { ...person, ...patch } : person)),
    );
  }

  function removePerson(key: number) {
    setPeople((current) => (current.length > 1 ? current.filter((person) => person.key !== key) : current));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!simDay || !simMonth) {
      setError('Ingresa la fecha de simulación (día y mes).');
      return;
    }
    const invalid = people.find((person) => !person.birthDay || !person.birthMonth);
    if (invalid) {
      setError('Completa el día y mes de nacimiento de todas las personas.');
      return;
    }
    setSubmitting(true);
    try {
      const { simulation } = await api.createSimulation({
        sim_day: Number(simDay),
        sim_month: Number(simMonth),
        people: people.map((person) => ({
          name: person.name.trim() || undefined,
          birth_day: Number(person.birthDay),
          birth_month: Number(person.birthMonth),
        })),
      });
      navigate(`/simulacion/${simulation.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la simulación. Inténtalo de nuevo.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <header>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Simulador de fechas</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          ¿En qué período de su ciclo anual estará cada persona en una fecha determinada? Elige la
          fecha y añade de 1 a 10 personas para comparar sus períodos ese día, con su guía de
          favorable y precauciones.
        </p>
      </header>

      <Card className="mt-6">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Fecha de simulación
            </h2>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Día</span>
                <select value={simDay} onChange={(e) => setSimDay(e.target.value)} className={`mt-1 ${SELECT_CLASSES}`}>
                  <option value="">Día</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">Mes</span>
                <select value={simMonth} onChange={(e) => setSimMonth(e.target.value)} className={`mt-1 ${SELECT_CLASSES}`}>
                  <option value="">Mes</option>
                  {MONTHS.map((month, index) => (
                    <option key={month} value={index + 1}>{month}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Se simula la próxima ocurrencia de esa fecha (si ya pasó este año, el año siguiente).
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Personas ({people.length}/{MAX_PEOPLE})
            </h2>
            <div className="mt-2 space-y-2.5">
              {people.map((person, index) => (
                <div
                  key={person.key}
                  className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[1.4fr_0.7fr_1fr_auto] sm:items-end"
                >
                  <label className="block min-w-0">
                    <span className="text-xs font-medium text-slate-600">
                      Nombre {index + 1} <span className="text-slate-400">(opcional)</span>
                    </span>
                    <input
                      value={person.name}
                      maxLength={80}
                      placeholder={`Persona ${index + 1}`}
                      onChange={(e) => updatePerson(person.key, { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/40"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="text-xs font-medium text-slate-600">Día nac.</span>
                    <select
                      value={person.birthDay}
                      onChange={(e) => updatePerson(person.key, { birthDay: e.target.value })}
                      className={`mt-1 ${SELECT_CLASSES}`}
                    >
                      <option value="">Día</option>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block min-w-0">
                    <span className="text-xs font-medium text-slate-600">Mes nac.</span>
                    <select
                      value={person.birthMonth}
                      onChange={(e) => updatePerson(person.key, { birthMonth: e.target.value })}
                      className={`mt-1 ${SELECT_CLASSES}`}
                    >
                      <option value="">Mes</option>
                      {MONTHS.map((month, monthIndex) => (
                        <option key={month} value={monthIndex + 1}>{month}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => removePerson(person.key)}
                    disabled={people.length <= 1}
                    aria-label={`Quitar persona ${index + 1}`}
                    className="mx-auto flex h-9 w-9 shrink-0 items-center justify-center self-end rounded-lg border border-slate-300 bg-white text-slate-500 shadow-sm transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            {people.length < MAX_PEOPLE ? (
              <Button type="button" variant="ghost" className="mt-3" onClick={() => setPeople((current) => [...current, newPerson()])}>
                + Añadir persona
              </Button>
            ) : null}
          </div>

          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={submitting} className="mx-auto px-6">
            {submitting ? 'Simulando…' : 'Simular períodos'}
          </Button>
          <p className="text-center text-xs text-slate-400">
            Cada simulación queda guardada: la encuentras en{' '}
            <Link to="/mis-reportes" className="underline hover:text-slate-600">mis cálculos</Link>.
          </p>
        </form>
      </Card>
    </div>
  );
}
