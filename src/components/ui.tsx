import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

// Reglas del sistema de diseño:
// - Todo botón con texto lleva tamaño explícito (text-xs/text-sm).
// - Botón principal ajustado y centrado: w-fit mx-auto.
// - Nada de flex-1 en botones con texto; w-full solo para CTAs deliberados.

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  full?: boolean;
}

const VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-amber-500 text-slate-950 hover:bg-amber-400',
  secondary: 'bg-indigo-600 text-white hover:bg-indigo-500',
  ghost: 'bg-transparent text-slate-300 hover:text-white hover:bg-white/5 border border-white/10',
  danger: 'bg-rose-600 text-white hover:bg-rose-500',
};

export function Button({ variant = 'primary', full = false, className = '', ...props }: ButtonProps) {
  const width = full ? 'w-full' : 'w-fit';
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${width} ${VARIANTS[variant]} ${className}`}
    >
      {props.children}
    </button>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function Field({ label, hint, className = '', ...props }: FieldProps) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-400">{label}</span>
      <input
        {...props}
        className={`mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500/60 focus:outline-none ${className}`}
      />
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-white/10 bg-slate-900/60 p-5 ${className}`}>
      {children}
    </div>
  );
}

export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'warning' | 'info' }) {
  const tones = {
    error: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
    warning: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
    info: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200',
  };
  return <div className={`rounded-lg border px-4 py-3 text-xs ${tones[tone]}`}>{children}</div>;
}
