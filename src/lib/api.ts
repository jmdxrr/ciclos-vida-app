import type {
  AdminReport,
  AdminSimulation,
  AdminStats,
  AdminUser,
  Report,
  ReportSummary,
  Simulation,
  SimulationSummary,
  User,
} from '../types';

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
  createSimulation(body: {
    sim_day: number | string;
    sim_month: number | string;
    people: Array<{ name?: string; birth_day: number | string; birth_month: number | string }>;
  }) {
    return request<{ simulation: Simulation }>('/api/simulations', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getSimulation(id: string) {
    return request<{ simulation: Simulation }>(`/api/simulations/${id}`);
  },
  mySimulations() {
    return request<{ simulations: SimulationSummary[] }>('/api/me/simulations');
  },
  deleteSimulation(id: string) {
    return request<{ ok: boolean }>(`/api/me/simulations/${id}`, { method: 'DELETE' });
  },
  acceptDisclaimer() {
    return request<{ ok: boolean }>('/api/auth/disclaimer', { method: 'POST' });
  },
  changePassword(body: { current_password: string; new_password: string }) {
    return request<{ ok: boolean }>('/api/auth/password', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  deleteAccount() {
    return request<{ ok: boolean }>('/api/auth/account', { method: 'DELETE' });
  },
  async exportMarkdown() {
    const response = await fetch('/api/me/export.md', { credentials: 'same-origin' });
    if (!response.ok) {
      throw new ApiError('No se pudo exportar tus datos.', response.status);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mis-datos-ciclos.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
  adminStats() {
    return request<{ stats: AdminStats }>('/api/admin/stats');
  },
  adminUsers() {
    return request<{ users: AdminUser[] }>('/api/admin/users');
  },
  adminReports() {
    return request<{ reports: AdminReport[] }>('/api/admin/reports');
  },
  adminSimulations() {
    return request<{ simulations: AdminSimulation[] }>('/api/admin/simulations');
  },
  adminDeleteUser(id: string) {
    return request<{ ok: boolean }>(`/api/admin/users/${id}`, { method: 'DELETE' });
  },
  adminDeleteReport(id: string) {
    return request<{ ok: boolean }>(`/api/admin/reports/${id}`, { method: 'DELETE' });
  },
  adminDeleteSimulation(id: string) {
    return request<{ ok: boolean }>(`/api/admin/simulations/${id}`, { method: 'DELETE' });
  },
};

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
