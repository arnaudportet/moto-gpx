-- Parcours partagés par lien : lecture seule pour tous, créés par les inscrits
CREATE TABLE shares (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL, gpx TEXT, mime TEXT, fname TEXT, created INTEGER NOT NULL, views INTEGER NOT NULL DEFAULT 0);
CREATE INDEX shares_user ON shares(user_id);
