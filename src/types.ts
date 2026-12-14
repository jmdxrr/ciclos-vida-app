export interface PeriodContent {
  periodNumber: number;
  title: string;
  subtitle: string;
  keywords: string[];
  summary: string;
  favorableFor: string[];
  avoidOrCaution: string[];
  healthGuidance: string;
  transitionNote: string;
}

export interface Period {
  number: number;
  planet: string;
  planet_symbol: string;
  start_date: string;
  end_date: string;
  days: number;
  is_current: boolean;
  is_transition_day: boolean;
  transition_dates: string[];
  days_elapsed: number | null;
  days_remaining: number | null;
  content: PeriodContent;
}

export interface Report {
  id: string;
  subject_name: string | null;
  birth_day: number;
  birth_month: number;
  cycle_start_date: string;
  cycle_end_date: string;
  created_at: string;
  generated_for_date: string;
  current_period: Period | null;
  periods: Period[];
}

export interface ReportSummary {
  id: string;
  subject_name: string | null;
  birth_day: number;
  birth_month: number;
  cycle_start_date: string;
  cycle_end_date: string;
  created_at: string;
}

export interface SimulationPerson {
  name: string | null;
  birth_day: number;
  birth_month: number;
  cycle: { start_date: string; end_date: string };
  current_period: Period | null;
  periods: Period[];
}

export interface Simulation {
  id: string;
  sim_date: string;
  created_at: string;
  generated_for_date: string;
  people: SimulationPerson[];
}

export interface SimulationSummary {
  id: string;
  sim_date: string;
  people_count: number;
  people_names: string[];
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  role: 'user' | 'admin';
  disclaimer_accepted_at: string | null;
}

export interface AdminStats {
  users: number;
  reports: number;
  simulations: number;
  sessions: number;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  role: 'user' | 'admin';
  disclaimer_accepted_at: string | null;
  created_at: string;
  reports: number;
  simulations: number;
}

export interface AdminReport {
  id: string;
  subject_name: string | null;
  birth_day: number;
  birth_month: number;
  cycle_start_date: string;
  cycle_end_date: string;
  created_at: string;
  user_email: string | null;
}

export interface AdminSimulation {
  id: string;
  sim_date: string;
  created_at: string;
  user_email: string | null;
  people_count: number;
  people_names: string[];
}
