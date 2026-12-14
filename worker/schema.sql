-- Esquema D1: Ciclos de la Vida (ciclos.rosales.top)
-- Aplicar con: npx wrangler d1 execute ciclos-vida-db --file schema.sql --remote

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, -- UUID v4
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')), -- rol normal NUNCA admin; superadmin solo por INSERT manual
    disclaimer_accepted_at DATETIME NULL, -- el disclaimer se acepta DESPUÉS de registrarse, nunca bloquea
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, -- UUID v4
    user_id TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS annual_cycle_reports (
    id TEXT PRIMARY KEY, -- UUID v4
    user_id TEXT NULL, -- NULL si es cálculo anónimo
    anonymous_session_id TEXT NOT NULL, -- Cookie UUID persistente del navegador
    subject_name TEXT, -- Nombre opcional ingresado por el usuario
    birth_day INTEGER NOT NULL CHECK(birth_day BETWEEN 1 AND 31),
    birth_month INTEGER NOT NULL CHECK(birth_month BETWEEN 1 AND 12),
    cycle_start_date TEXT NOT NULL, -- YYYY-MM-DD
    cycle_end_date TEXT NOT NULL,   -- YYYY-MM-DD
    periods_json TEXT NOT NULL,     -- Array JSON con los 7 períodos (número, inicio, fin, días)
    client_ip_hash TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Simulaciones multi-persona (1 a 10) en una fecha determinada.
CREATE TABLE IF NOT EXISTS cycle_simulations (
    id TEXT PRIMARY KEY, -- UUID v4
    user_id TEXT NULL, -- NULL si es cálculo anónimo
    anonymous_session_id TEXT NOT NULL,
    sim_date TEXT NOT NULL, -- YYYY-MM-DD resuelta (próxima ocurrencia del día/mes)
    people_json TEXT NOT NULL, -- [{ name?, birth_day, birth_month }]
    client_ip_hash TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Rate limiting de login/registro: 5 fallos por IP y hora.
CREATE TABLE IF NOT EXISTS auth_attempts (
    ip_hash TEXT NOT NULL,
    action TEXT NOT NULL, -- 'login' | 'register'
    ok INTEGER NOT NULL,  -- 1 éxito, 0 fallo
    created_at DATETIME NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_user_id ON annual_cycle_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_anon_id ON annual_cycle_reports(anonymous_session_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON annual_cycle_reports(created_at);
CREATE INDEX IF NOT EXISTS idx_simulations_user_id ON cycle_simulations(user_id);
CREATE INDEX IF NOT EXISTS idx_simulations_anon_id ON cycle_simulations(anonymous_session_id);
CREATE INDEX IF NOT EXISTS idx_simulations_created_at ON cycle_simulations(created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_ip ON auth_attempts(ip_hash, action, created_at);
