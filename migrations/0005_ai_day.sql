-- Plafond global de l'assistant : neurons Workers AI estimés par jour (UTC), tous comptes confondus
CREATE TABLE IF NOT EXISTS ai_day (day TEXT PRIMARY KEY, neurons REAL NOT NULL DEFAULT 0, calls INTEGER NOT NULL DEFAULT 0);
