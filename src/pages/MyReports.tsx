import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ReportSummary, SimulationSummary } from '../types';
import { api, ApiError, formatBirthDate, formatIsoDate } from '../lib/api';
import { useAuth } from '../auth';
import { Alert, Button, Card } from '../components/ui';

export function MyReports() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [simulations, setSimulations] = useState<SimulationSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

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

  async function handleExport() {
    setExporting(true);
    setNotice(null);
    try {
      await api.exportMarkdown();
      setNotice('Tus datos se descargaron como mis-datos-ciclos.md.');
    } catch {
      setError('No se pudo exportar tus datos. Inténtalo de nuevo.');
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteAccount() {
    const confirmation = window.prompt(
      'Baja de cuenta.\n\nSe eliminarán tu cuenta, tu correo y tu sesión. Tus ciclos y simulaciones calculados permanecen accesibles por sus enlaces, desasociados de tu correo.\n\nEscribe ELIMINAR para confirmar:',
    );
    if (confirmation !== 'ELIMINAR') return;
    setDeleting(true);
    try {
      await api.deleteAccount();
      await refresh();
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar la cuenta.');
      setDeleting(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent) {
    event.preventDefault();
    setNotice(null);
    if (newPassword.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    try {
      await api.changePassword({ current_password: currentPassword, new_password: newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Contraseña actualizada. Tus otras sesiones fueron cerradas.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar la contraseña.');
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
          <Button variant="ghost" onClick={() => void handleExport()} disabled={exporting}>
            {exporting ? 'Exportando…' : 'Descargar mis datos (.md)'}
          </Button>
          <Button onClick={() => navigate('/')}>Calcular ciclo</Button>
        </div>
      </div>

      {notice ? (
        <div className="mt-4">
          <Alert tone="info">{notice}</Alert>
        </div>
      ) : null}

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

      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Mi cuenta
        </h2>
        <form onSubmit={handleChangePassword} className="mt-3 space-y-3" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block min-w-0">
              <span className="text-xs font-medium text-slate-600">Contraseña actual</span>
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/40"
              />
            </label>
            <label className="block min-w-0">
              <span className="text-xs font-medium text-slate-600">
                Contraseña nueva <span className="text-slate-400">(mínimo 8)</span>
              </span>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/40"
              />
            </label>
          </div>
          <Button type="submit" variant="ghost" className="text-xs">
            Cambiar contraseña
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-slate-600">
            Puedes eliminar tu cuenta cuando quieras: se borran tu correo, tu sesión y tu
            asociación con los cálculos. Tus ciclos y simulaciones siguen accesibles por sus
            enlaces, sin datos personales.
          </p>
          <Button variant="danger" onClick={() => void handleDeleteAccount()} disabled={deleting}>
            {deleting ? 'Eliminando…' : 'Eliminar mi cuenta'}
          </Button>
        </div>
      </section>
    </div>
  );
}
