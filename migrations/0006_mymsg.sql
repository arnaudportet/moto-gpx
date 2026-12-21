-- Copie personnelle des messages de chaque bêta-testeur (posts et commentaires), gardée même si le message est supprimé de la page
CREATE TABLE IF NOT EXISTS mymsg (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, post_id TEXT, cat TEXT, title TEXT, body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS mymsg_user ON mymsg(user_id, created);
INSERT OR IGNORE INTO mymsg (id, user_id, kind, post_id, cat, title, body, created) SELECT 'p' || id, user_id, 'post', id, cat, title, body, created FROM posts;
INSERT OR IGNORE INTO mymsg (id, user_id, kind, post_id, cat, title, body, created) SELECT 'c' || c.id, c.user_id, 'comment', c.post_id, p.cat, p.title, c.body, c.created FROM comments c LEFT JOIN posts p ON p.id = c.post_id;
