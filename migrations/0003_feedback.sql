-- Page d'échanges des bêta-testeurs : idées, erreurs, améliorations, remarques, avec commentaires (inscrits seulement)
CREATE TABLE posts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, nick TEXT NOT NULL, cat TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX posts_upd ON posts(updated);
CREATE TABLE comments (id TEXT PRIMARY KEY, post_id TEXT NOT NULL, user_id TEXT NOT NULL, nick TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX comments_post ON comments(post_id, created);
