import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth';
import { DisclaimerBanner } from './DisclaimerBanner';

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
      <circle cx="16" cy="16" r="6" fill="#f59e0b" />
      <g stroke="#6366f1" strokeWidth="1.6" fill="none">
        <circle cx="16" cy="16" r="10.5" strokeDasharray="3.34 7" />
        <circle cx="16" cy="16" r="14" strokeDasharray="5 6.5" opacity="0.5" />
      </g>
    </svg>
  );
}

function HeaderAuthButtons() {
  const { user, loading, signOut } = useAuth();
  if (loading) return null;
  if (user) {
    return (
      <div className="flex shrink-0 items-center gap-2">
        <Link to="/mis-reportes" className="text-xs text-slate-600 hover:text-slate-900">
          Mis reportes
        </Link>
        {user.role === 'admin' ? (
          <Link to="/admin" className="text-xs font-semibold text-amber-700 hover:text-amber-800">
            Admin
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => void signOut()}
          className="text-xs text-slate-400 underline hover:text-slate-600"
        >
          Salir
        </button>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Link to="/login" className="text-xs text-slate-600 hover:text-slate-900">
        Ingresar
      </Link>
      <Link
        to="/registro"
        className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm hover:bg-amber-600"
      >
        Crear cuenta
      </Link>
    </div>
  );
}

function FooterAdminLink() {
  const { user, loading } = useAuth();
  if (loading || (user && user.role !== 'admin')) return null;
  // Botoncito mínimo de acceso admin: admins entran al panel; visitantes van al login.
  if (user) {
    return (
      <Link to="/admin" className="text-xs text-slate-400 underline hover:text-slate-600">
        admin
      </Link>
    );
  }
  return (
    <Link to="/login?next=/admin" className="text-xs text-slate-400 underline hover:text-slate-600">
      admin
    </Link>
  );
}

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <Logo />
            <span className="truncate text-sm font-semibold text-slate-900">Ciclos de la Vida</span>
          </Link>
          <nav className="ml-auto flex flex-wrap items-center gap-3">
            <Link to="/" className="shrink-0 text-xs text-slate-600 hover:text-slate-900">
              Calculadora
            </Link>
            <Link to="/simulador" className="shrink-0 text-xs text-slate-600 hover:text-slate-900">
              Simulador
            </Link>
            <a href="/blog" className="shrink-0 text-xs text-slate-600 hover:text-slate-900">
              Blog
            </a>
            <a href="/periodos-ciclo-anual" className="shrink-0 text-xs text-slate-600 hover:text-slate-900">
              Los 7 Períodos
            </a>
            <HeaderAuthButtons />
          </nav>
        </div>
      </header>
      <DisclaimerBanner />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white/60 py-6">
        <p className="mx-auto max-w-6xl px-4 text-center text-xs text-slate-500">
          Ciclos de la Vida · Basado en la obra «El Dominio del Destino con los Ciclos de la Vida»
          de H. Spencer Lewis · <FooterAdminLink />
        </p>
        <a
          href="https://knowty.online"
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto mt-3 flex w-fit flex-col items-center gap-1 text-slate-600 hover:text-slate-900"
          aria-label="KNOWTY"
        >
          <img src="/knowty-icon.png" alt="KNOWTY" className="h-8 w-8" />
          <span className="text-[10px] font-bold tracking-[0.25em]">KNOWTY</span>
        </a>
      </footer>
    </div>
  );
}
