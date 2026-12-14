import { BOOK_AFFILIATE_URL } from '../lib/api';

interface AffiliateBlockProps {
  compact?: boolean;
}

export function AffiliateBlock({ compact = false }: AffiliateBlockProps) {
  return (
    <div className="rounded-2xl border border-amber-300 bg-gradient-to-b from-amber-100 to-amber-50 p-6 text-center shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">
        Profundiza en el Dominio de tu Destino
      </h3>
      {!compact ? (
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600">
          Este sistema proviene del libro «El Dominio del Destino con los Ciclos de la Vida» de
          H. Spencer Lewis. Adquiere la obra original y domina cada ciclo de tu vida.
        </p>
      ) : null}
      <a
        href={BOOK_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="mx-auto mt-4 flex w-fit items-center justify-center rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:bg-amber-600"
      >
        Adquirir el Libro Original
      </a>
      <p className="mt-3 text-xs text-slate-400">Enlace de afiliado · Buscalibre</p>
    </div>
  );
}
