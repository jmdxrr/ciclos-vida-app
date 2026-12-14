import type { Report, ReportSummary, User } from '../types';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : 'Error inesperado. Inténtalo de nuevo.',
      response.status,
    );
  }
  return data as T;
}

export const api = {
  calculate(body: { birth_day: number | string; birth_month: number | string; subject_name?: string }) {
    return request<{ report: Report }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getReport(id: string) {
    return request<{ report: Report }>(`/api/reports/${id}`);
  },
  me() {
    return request<{ user: User }>('/api/auth/me');
  },
  login(body: { email: string; password: string }) {
    return request<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  register(body: { email: string; password: string; full_name?: string }) {
    return request<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },
  myReports() {
    return request<{ user: User; reports: ReportSummary[] }>('/api/me/reports');
  },
  deleteReport(id: string) {
    return request<{ ok: boolean }>(`/api/me/reports/${id}`, { method: 'DELETE' });
  },
};

export const BOOK_AFFILIATE_URL =
  'https://www.buscalibre.com.co/libro-el-dominio-del-destino-con-los-ciclos-de-la-vida/9788476270950/p/3008827?afiliado=5e80abc308849daa8b29';

const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function formatBirthDate(day: number, month: number): string {
  return `${day} de ${MONTH_NAMES[month - 1]}`;
}

export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} de ${MONTH_NAMES[month - 1]} de ${year}`;
}

export function formatIsoDateShort(iso: string): string {
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTH_NAMES[month - 1].slice(0, 3)}`;
}
