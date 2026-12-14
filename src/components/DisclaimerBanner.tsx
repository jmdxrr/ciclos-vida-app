// Disclaimer post-registro: banner no bloqueante. Se acepta DESPUÉS;
// jamás impide usar la app (no es un modal que atrape).

import { useAuth } from '../auth';
import { api, ApiError } from '../lib/api';
import { Alert } from './ui';

export function DisclaimerBanner() {
  const { user, refresh } = useAuth();
  if (!user || user.disclaimer_accepted_at) return null;

  async function handleAccept() {
    try {
      await api.acceptDisclaimer();
      await refresh();
    } catch (err) {
      if (err instanceof ApiError) console.error(err.message);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4">
      <Alert tone="info">
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1">
            Al usar Ciclos de la Vida entiendes que es una herramienta de autoconocimiento basada
            en el sistema de ciclos de H. Spencer Lewis: no sustituye asesoría médica, legal ni
            financiera, y las decisiones sigues tomándolas tú.
          </p>
          <button
            type="button"
            onClick={() => void handleAccept()}
            className="flex h-8 w-fit shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            Entendido
          </button>
        </div>
      </Alert>
    </div>
  );
}
