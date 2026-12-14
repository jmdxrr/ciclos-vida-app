import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../auth';
import { Alert, Button, Card, Field } from '../components/ui';

export function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.login({ email, password });
      await refresh();
      navigate(searchParams.get('next') ?? '/mis-reportes');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <Card>
        <h1 className="text-lg font-bold text-slate-900">Iniciar sesión</h1>
        <p className="mt-1 text-xs text-slate-500">
          Accede para ver y gestionar los reportes que has calculado.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          <Field
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={submitting} className="mx-auto px-6">
            {submitting ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="text-amber-700 underline">
            Regístrate gratis
          </Link>
        </p>
      </Card>
    </div>
  );
}

export function Register() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (fullName.trim().length === 1) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setSubmitting(true);
    try {
      await api.register({ email, password, full_name: fullName.trim() || undefined });
      await refresh();
      navigate('/mis-reportes');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la cuenta.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <Card>
        <h1 className="text-lg font-bold text-slate-900">Crear cuenta</h1>
        <p className="mt-1 text-xs text-slate-500">
          Guarda todos tus reportes: tuyos, de familiares o amigos. Si ya calculaste ciclos sin
          cuenta, quedan vinculados automáticamente al registrarte.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          <Field
            label="Nombre (opcional)"
            maxLength={80}
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Field
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            label="Contraseña"
            type="password"
            autoComplete="new-password"
            hint="Mínimo 8 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={submitting} className="mx-auto px-6">
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-amber-700 underline">
            Inicia sesión
          </Link>
        </p>
      </Card>
    </div>
  );
}
