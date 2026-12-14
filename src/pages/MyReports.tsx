import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ReportSummary, SimulationSummary } from '../types';
import { api, ApiError, formatBirthDate, formatIsoDate } from '../lib/api';
import { Alert, Button, Card } from '../components/ui';

export function MyReports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [simulations, setSimulations] = useState<SimulationSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadReports = api
      .myReports()
      .then((data) => setReports(data.reports))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/login?next=/mis-reportes');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'No se pudieron cargar tus cálculos.');
        setReports([]);
      });
    const loadSimulations = api
      .mySimulations()
      .then((data) => setSimulations(data.simulations))
      .catch(() => setSimulations([]));
    void Promise.all([loadReports, loadSimulations]);
  }, [navigate]);

  async function handleDeleteReport(id: string) {
    if (!window.confirm('¿Eliminar este ciclo? Esta acción no se puede deshacer.')) return;
    try {
      await api.deleteReport(id);
      setReports((current) => current?.filter((report) => report.id !== id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el ciclo.');
    }
  }

  async function handleDeleteSimulation(id: string) {
    if (!window.confirm('¿Eliminar esta simulación? Esta acción no se puede deshacer.')) return;
    try {
      await api.deleteSimulation(id);
      setSimulations((current) => current?.filter((simulation) => simulation.id !== id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar la simulación.');
    }
  }

  const empty = reports !== null && simulations !== null && reports.length === 0 && simulations.length === 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-slate-900">Mis cálculos</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Ciclos anuales y simulaciones guardadas: tuyos, de familiares o amigos.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="ghost" onClick={() => navigate('/simulador')}>
            Nueva simulación
          </Button>
          <Button onClick={() => navigate('/')}>Calcular ciclo</Button>
        </div>
      </div>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      {reports === null || simulations === null ? (
        <p className="mt-8 text-center text-sm text-slate-500">Cargando…</p>
      ) : empty ? (
        <div className="mt-8 text-center">
          <p className="text-sm text-slate-600">
            Aún no tienes cálculos guardados. Empieza con tu{' '}
            <Link to="/" className="text-amber-700 underline">ciclo anual</Link> o con una{' '}
            <Link to="/simulador" className="text-amber-700 underline">simulación de fechas</Link>; si
            calculaste siendo anónimo, inicia sesión y queda todo vinculado automáticamente.
          </p>
        </div>
      ) : (
        <>
          {simulations.length > 0 ? (
            <section className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Simulaciones
              </h2>
              <div className="mt-2 grid grid-cols-1 gap-3">
                {simulations.map((simulation) => (
                  <Card key={simulation.id}>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {simulation.people_count}{' '}
                          {simulation.people_count === 1 ? 'persona' : 'personas'}
                          {simulation.people_names.length > 0 ? (
                            <span className="font-normal text-slate-500">
                              {' '}· {simulation.people_names.join(', ')}
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Fecha: {formatIsoDate(simulation.sim_date)} · Guardada el{' '}
                          {simulation.created_at.slice(0, 10)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button variant="ghost" onClick={() => navigate(`/simulacion/${simulation.id}`)}>
                          Abrir
                        </Button>
                        <Button variant="danger" onClick={() => handleDeleteSimulation(simulation.id)}>
                          Eliminar
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {reports.length > 0 ? (
            <section className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Ciclos anuales
              </h2>
              <div className="mt-2 grid grid-cols-1 gap-3">
                {reports.map((report) => (
                  <Card key={report.id}>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {report.subject_name ?? 'Sin nombre'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Cumpleaños: {formatBirthDate(report.birth_day, report.birth_month)} ·
                          Guardado el {report.created_at.slice(0, 10)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button variant="ghost" onClick={() => navigate(`/reporte/${report.id}`)}>
                          Abrir
                        </Button>
                        <Button variant="danger" onClick={() => handleDeleteReport(report.id)}>
                          Eliminar
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
