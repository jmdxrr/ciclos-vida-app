import { BOOK_AFFILIATE_URL } from '../lib/api';

interface AffiliateBlockProps {
  compact?: boolean;
}

export function AffiliateBlock({ compact = false }: AffiliateBlockProps) {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 to-transparent p-6 text-center">
      <h3 className="text-sm font-semibold text-white">
        Profundiza en el Dominio de tu Destino
      </h3>
      {!compact ? (
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-300">
          Este sistema proviene del libro «El Dominio del Destino con los Ciclos de la Vida» de
          H. Spencer Lewis. Adquiere la obra original y domina cada ciclo de tu vida.
        </p>
      ) : null}
      <a
        href={BOOK_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="mx-auto mt-4 inline-flex w-fit items-center justify-center rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
      >
        Adquirir el Libro Original
      </a>
      <p className="mt-3 text-xs text-slate-500">Enlace de afiliado · Buscalibre</p>
    </div>
  );
}
