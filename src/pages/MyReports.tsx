import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ReportSummary } from '../types';
import { api, ApiError, formatBirthDate } from '../lib/api';
import { Alert, Button, Card } from '../components/ui';

export function MyReports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .myReports()
      .then((data) => setReports(data.reports))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/login?next=/mis-reportes');
          return;
        }
        setError(err instanceof ApiError ? err.message : 'No se pudieron cargar tus reportes.');
        setReports([]);
      });
  }, [navigate]);

  async function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este reporte? Esta acción no se puede deshacer.')) return;
    try {
      await api.deleteReport(id);
      setReports((current) => current?.filter((report) => report.id !== id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el reporte.');
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-slate-900">Mis reportes</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Ciclos guardados: tuyos, de familiares o amigos.
          </p>
        </div>
        <div className="shrink-0">
          <Button onClick={() => navigate('/')}>Calcular otro ciclo</Button>
        </div>
      </div>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      {reports === null ? (
        <p className="mt-8 text-center text-sm text-slate-500">Cargando…</p>
      ) : reports.length === 0 ? (
        <div className="mt-8 text-center">
          <p className="text-sm text-slate-600">
            Aún no tienes reportes guardados. Calcula tu primer ciclo desde la{' '}
            <Link to="/" className="text-amber-700 underline">calculadora</Link>; si calculaste siendo
            anónimo, inicia sesión y quedan vinculados automáticamente.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3">
          {reports.map((report) => (
            <Card key={report.id}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {report.subject_name ?? 'Sin nombre'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Cumpleaños: {formatBirthDate(report.birth_day, report.birth_month)} · Guardado el{' '}
                    {report.created_at.slice(0, 10)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button variant="ghost" onClick={() => navigate(`/reporte/${report.id}`)}>
                    Abrir
                  </Button>
                  <Button variant="danger" onClick={() => handleDelete(report.id)}>
                    Eliminar
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
