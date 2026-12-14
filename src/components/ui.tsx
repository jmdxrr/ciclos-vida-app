import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

// Reglas del sistema de diseño (blindadas por tests/style-rules.test.js):
// - Todo botón con texto lleva tamaño explícito (text-xs/text-sm).
// - Botón base: flex + w-fit (los elementos a nivel inline no se centran con margin auto).
// - Nada de flex-1 en botones con texto; w-full solo para CTAs deliberados.

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  full?: boolean;
}

const VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-amber-500 text-slate-900 hover:bg-amber-600 shadow-sm',
  secondary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
  ghost: 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300 shadow-sm',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
};

export function Button({ variant = 'primary', full = false, className = '', ...props }: ButtonProps) {
  const width = full ? 'w-full' : 'w-fit';
  return (
    <button
      {...props}
      className={`flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${width} ${VARIANTS[variant]} ${className}`}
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
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <input
        {...props}
        className={`mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/40 ${className}`}
      />
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'warning' | 'info' }) {
  const tones = {
    error: 'border-rose-200 bg-rose-50 text-rose-700',
    warning: 'border-amber-200 bg-amber-100 text-amber-800',
    info: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  };
  return <div className={`rounded-lg border px-4 py-3 text-xs ${tones[tone]}`}>{children}</div>;
}
