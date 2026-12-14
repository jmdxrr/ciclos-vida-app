import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdminReport, AdminSimulation, AdminStats, AdminUser } from '../types';
import { api, ApiError, formatBirthDate, formatIsoDate } from '../lib/api';
import { useAuth } from '../auth';
import { Alert, Button, Card } from '../components/ui';

function Stat({ label, value }: { label: string; value: number | null }) {
  return (
    <Card className="text-center">
      <p className="text-xl font-bold text-slate-900">{value ?? '…'}</p>
      <p className="mt-0.5 text-xs text-slate-500">{label}</p>
    </Card>
  );
}

export function Admin() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [reports, setReports] = useState<AdminReport[] | null>(null);
  const [simulations, setSimulations] = useState<AdminSimulation[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    Promise.all([api.adminStats(), api.adminUsers(), api.adminReports(), api.adminSimulations()])
      .then(([statsData, usersData, reportsData, simulationsData]) => {
        setStats(statsData.stats);
        setUsers(usersData.users);
        setReports(reportsData.reports);
        setSimulations(simulationsData.simulations);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 403) {
          navigate('/');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'No se pudo cargar el panel.');
      });
  }, [user, loading, navigate]);

  async function handleDeleteUser(id: string, email: string) {
    if (!window.confirm(`¿Eliminar la cuenta de ${email}? Sus cálculos públicos se conservan.`)) return;
    try {
      await api.adminDeleteUser(id);
      setUsers((current) => current?.filter((entry) => entry.id !== id) ?? null);
      setStats((current) => (current ? { ...current, users: current.users - 1 } : current));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el usuario.');
    }
  }

  async function handleDeleteReport(id: string) {
    if (!window.confirm('¿Eliminar este reporte de forma permanente?')) return;
    try {
      await api.adminDeleteReport(id);
      setReports((current) => current?.filter((report) => report.id !== id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el reporte.');
    }
  }

  async function handleDeleteSimulation(id: string) {
    if (!window.confirm('¿Eliminar esta simulación de forma permanente?')) return;
    try {
      await api.adminDeleteSimulation(id);
      setSimulations((current) => current?.filter((simulation) => simulation.id !== id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar la simulación.');
    }
  }

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-sm text-slate-500">Cargando…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <header className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-slate-900">Panel de administración</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Diagnóstico y gestión — visible solo para administradores.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
          {user.email}
        </span>
      </header>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="usuarios" value={stats?.users ?? null} />
        <Stat label="ciclos anuales" value={stats?.reports ?? null} />
        <Stat label="simulaciones" value={stats?.simulations ?? null} />
        <Stat label="sesiones activas" value={stats?.sessions ?? null} />
      </div>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Usuarios
        </h2>
        <div className="mt-2 grid grid-cols-1 gap-3">
          {(users ?? []).map((entry) => (
            <Card key={entry.id}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {entry.email}
                    {entry.role === 'admin' ? (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                        admin
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {entry.reports} ciclos · {entry.simulations} simulaciones · registrado el{' '}
                    {entry.created_at.slice(0, 10)}
                    {entry.disclaimer_accepted_at
                      ? ` · disclaimer aceptado`
                      : ' · disclaimer pendiente'}
                  </p>
                </div>
                {entry.id === user.id ? (
                  <span className="shrink-0 text-xs text-slate-400">(tu cuenta)</span>
                ) : (
                  <Button variant="danger" onClick={() => void handleDeleteUser(entry.id, entry.email)}>
                    Eliminar cuenta
                  </Button>
                )}
              </div>
            </Card>
          ))}
          {users !== null && users.length === 0 ? (
            <p className="text-xs text-slate-500">Sin usuarios.</p>
          ) : null}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Ciclos anuales (últimos 100)
        </h2>
        <div className="mt-2 grid grid-cols-1 gap-2">
          {(reports ?? []).map((report) => (
            <div
              key={report.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {report.subject_name ?? 'Sin nombre'} — cumpleaños{' '}
                  {formatBirthDate(report.birth_day, report.birth_month)}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {report.user_email ?? 'anónimo'} · {formatIsoDate(report.created_at)}
                </p>
              </div>
              <a
                href={`/reporte/${report.id}`}
                className="shrink-0 text-xs text-indigo-600 underline hover:text-indigo-700"
              >
                Ver
              </a>
              <Button variant="danger" onClick={() => void handleDeleteReport(report.id)}>
                Eliminar
              </Button>
            </div>
          ))}
          {reports !== null && reports.length === 0 ? (
            <p className="text-xs text-slate-500">Sin reportes.</p>
          ) : null}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Simulaciones (últimas 100)
        </h2>
        <div className="mt-2 grid grid-cols-1 gap-2">
          {(simulations ?? []).map((simulation) => (
            <div
              key={simulation.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {simulation.people_count}{' '}
                  {simulation.people_count === 1 ? 'persona' : 'personas'}
                  {simulation.people_names.length > 0
                    ? ` · ${simulation.people_names.join(', ')}`
                    : ''}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {simulation.user_email ?? 'anónimo'} · fecha {formatIsoDate(simulation.sim_date)}
                </p>
              </div>
              <a
                href={`/simulacion/${simulation.id}`}
                className="shrink-0 text-xs text-indigo-600 underline hover:text-indigo-700"
              >
                Ver
              </a>
              <Button variant="danger" onClick={() => void handleDeleteSimulation(simulation.id)}>
                Eliminar
              </Button>
            </div>
          ))}
          {simulations !== null && simulations.length === 0 ? (
            <p className="text-xs text-slate-500">Sin simulaciones.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
