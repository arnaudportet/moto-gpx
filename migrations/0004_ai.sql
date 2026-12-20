-- Assistant IA (LLM open source sur Workers AI) : compteur de questions par jour et conversations enregistrées avec l'accord du testeur
CREATE TABLE ai_use (user_id TEXT NOT NULL, day TEXT NOT NULL, questions INTEGER NOT NULL DEFAULT 0, calls INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day));
CREATE TABLE ai_conv (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, model TEXT NOT NULL, messages TEXT NOT NULL, calls INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL DEFAULT 0, rating INTEGER, note TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX ai_conv_upd ON ai_conv(updated);
