import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Report } from '../types';
import { api, ApiError, formatBirthDate, formatIsoDate } from '../lib/api';
import { downloadReportPdf } from '../lib/pdf';
import { AffiliateBlock } from '../components/AffiliateBlock';
import { PeriodCard } from '../components/PeriodCard';
import { Alert, Button, Card } from '../components/ui';

function DownloadPdfButton({ report }: { report: Report }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        setBusy(true);
        try {
          await downloadReportPdf(report);
        } finally {
          setBusy(false);
        }
      }}
      disabled={busy}
      className="mx-auto"
    >
      {busy ? 'Generando PDF…' : 'Descargar Reporte en PDF'}
    </Button>
  );
}

export function Report() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api
      .getReport(id)
      .then((data) => setReport(data.report))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'No se pudo cargar el reporte.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-sm text-slate-400">Cargando tu ciclo anual…</p>
      </div>
    );
  }
  if (error || !report) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Alert>{error ?? 'Reporte no encontrado.'}</Alert>
        <div className="mt-4">
          <Button onClick={() => window.location.assign('/')} className="mx-auto">
            Volver a la calculadora
          </Button>
        </div>
      </div>
    );
  }

  const current = report.current_period;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      {/* Encabezado del reporte */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-white sm:text-2xl">
            {report.subject_name ? `Ciclo Anual de ${report.subject_name}` : 'Mi Ciclo Anual de la Vida'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Cumpleaños: {formatBirthDate(report.birth_day, report.birth_month)} · Ciclo del{' '}
            {formatIsoDate(report.cycle_start_date)} al {formatIsoDate(report.cycle_end_date)}
          </p>
        </div>
        <div className="shrink-0">
          <DownloadPdfButton report={report} />
        </div>
      </div>

      {/* Período actual destacado */}
      {current ? (
        <div className="mt-6">
          <Card className="border-amber-500/50 bg-gradient-to-b from-amber-500/10 to-slate-900/60 ring-1 ring-amber-500/40">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 truncate text-sm font-semibold text-white">
                Período actual: {current.number} · {current.planet_symbol} {current.planet} ({current.weekday})
              </h2>
              {current.is_transition_day ? (
                <span className="shrink-0 rounded-full border border-amber-500/40 px-2.5 py-0.5 text-xs text-amber-200">
                  Día de transición
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Del {formatIsoDate(current.start_date)} al {formatIsoDate(current.end_date)} ({current.days} días)
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-950/50 p-3 text-center">
                <p className="text-lg font-bold text-white">{current.days_elapsed}</p>
                <p className="text-xs text-slate-400">días transcurridos</p>
              </div>
              <div className="rounded-xl bg-slate-950/50 p-3 text-center">
                <p className="text-lg font-bold text-white">{current.days_remaining}</p>
                <p className="text-xs text-slate-400">días restantes</p>
              </div>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-500"
                style={{
                  width: `${Math.min(100, ((current.days_elapsed ?? 0) / current.days) * 100)}%`,
                }}
              />
            </div>
            {current.is_transition_day ? (
              <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
                Estás en un día de transición: evita decisiones críticas (firmas, compras mayores,
                lanzamientos), pues subsisten influencias del período adyacente.
              </p>
            ) : null}
            <p className="mt-4 text-xs leading-relaxed text-slate-300">{current.content.summary}</p>
          </Card>
        </div>
      ) : (
        <div className="mt-6">
          <Alert tone="info">
            Este reporte corresponde a un ciclo que ya terminó. Calcula tu ciclo actual desde la{' '}
            <Link to="/" className="underline">calculadora</Link>.
          </Alert>
        </div>
      )}

      {/* Los 7 períodos */}
      <h2 className="mt-10 text-base font-semibold text-white">Los 7 períodos de tu ciclo anual</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {report.periods.map((period) => (
          <PeriodCard key={period.number} period={period} />
        ))}
      </div>

      <div className="mt-10">
        <AffiliateBlock />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <DownloadPdfButton report={report} />
        <Link to="/" className="text-xs text-slate-400 underline hover:text-white">
          Calcular otro ciclo
        </Link>
      </div>
    </div>
  );
}
