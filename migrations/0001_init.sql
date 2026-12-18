-- Comptes Moto GPX : identifiant = email, preuve = passkey (Face ID, Touch ID, Windows Hello, Android)
CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, created INTEGER NOT NULL);
CREATE TABLE creds (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, pubkey TEXT NOT NULL, counter INTEGER NOT NULL DEFAULT 0, transports TEXT, device TEXT, created INTEGER NOT NULL, used INTEGER);
CREATE INDEX creds_user ON creds(user_id);
CREATE TABLE challenges (id TEXT PRIMARY KEY, challenge TEXT NOT NULL, kind TEXT NOT NULL, user_id TEXT, email TEXT, expires INTEGER NOT NULL);
CREATE TABLE sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE links (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE fails (ip TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX fails_ip ON fails(ip, ts);
CREATE TABLE items (user_id TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (user_id, kind, key));
