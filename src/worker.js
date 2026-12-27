// Bikap GPX : Worker Cloudflare servi sur portet.me/ap_bikegpx
// - sert l'app (index.html) avec ses propres en-têtes de sécurité
// - API de comptes : email comme identifiant, passkey comme preuve (aucun email envoyé, aucun mot de passe)
// - garde les adresses favorites et les parcours de chaque compte dans D1
import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse,
} from '@simplewebauthn/server';

const DAY = 86400000;
const SESSION_DAYS = 90;
const COOKIE = 'bgx';
const MAX_ITEM = 1_800_000; // D1 : 2 Mo par valeur au plus

// ---------- petits outils
const now = () => Date.now();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const rand = n => b64u(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const normEmail = e => String(e || '').trim().toLowerCase();
const validEmail = e => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

class Http extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
});

// En-têtes de l'app : la carte (OpenFreeMap, relief Terrain Tiles, OpenTopoMap, satellite EOX, Top Plus), le calcul (Valhalla) et la recherche (Photon, Nominatim) sont autorisés, rien d'autre.
const APP_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-cache',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(self), publickey-credentials-get=(self), publickey-credentials-create=(self)',
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://unpkg.com https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline' https://unpkg.com",
    "img-src 'self' data: blob: https://tiles.openfreemap.org https://*.tile.opentopomap.org https://tiles.maps.eox.at https://sgx.geodatenzentrum.de",
    "connect-src 'self' https://tiles.openfreemap.org https://s3.amazonaws.com/elevation-tiles-prod/ https://*.tile.opentopomap.org https://tiles.maps.eox.at https://sgx.geodatenzentrum.de https://valhalla1.openstreetmap.de https://photon.komoot.io https://api.open-meteo.com https://nominatim.openstreetmap.org https://overpass-api.de https://overpass.private.coffee https://overpass.kumi.systems https://cdn.jsdelivr.net",
    "worker-src blob:", "child-src blob:", "font-src 'self' data:",
    "base-uri 'self'", "form-action 'none'", "frame-ancestors 'self'",
  ].join('; '),
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const base = env.BASE || '/ap_bikegpx';
    let path = url.pathname;
    if (!path.startsWith(base)) return new Response('Not found', { status: 404 });
    path = path.slice(base.length);
    if (path === '') return Response.redirect(url.origin + base + '/' + url.search, 301);
    if (path.startsWith('/api/')) {
      try { return await api(req, env, path.slice(5), url); }
      catch (e) {
        if (e instanceof Http) return json({ error: e.message }, e.status);
        console.error(e);
        return json({ error: 'Erreur du serveur' }, 500);
      }
    }
    if (path === '/' || path === '/index.html') {
      const r = await env.ASSETS.fetch(new Request(url.origin + '/index.html', req));
      return new Response(r.body, { status: r.status, headers: APP_HEADERS });
    }
    // pages annexes (guide, échanges) : servies comme pages HTML, avec ou sans « .html » dans l'adresse
    const page = path.match(/^\/([\w-]+)(\.html)?$/);
    if (page) {
      const r = await env.ASSETS.fetch(new Request(url.origin + '/' + page[1] + '.html', req));
      if (r.ok) return new Response(r.body, { status: 200, headers: { ...APP_HEADERS, 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'self'" } });
    }
    return env.ASSETS.fetch(new Request(url.origin + path, req));
  },
};

// ---------- modèles open source autorisés (Workers AI)
const AI_MODELS = { 'mistral-small-3.1': '@cf/mistralai/mistral-small-3.1-24b-instruct', 'gemma-4-26b': '@cf/google/gemma-4-26b-a4b-it', 'deepseek-v4.1-flash': '@cf/deepseek-ai/deepseek-v4.1-flash-1214' };
const AI_DEFAULT = 'deepseek-v4.1-flash';
// neurons par million de jetons [lus, écrits] (grille Workers AI, déc. 2026) : sert au plafond global du jour
const AI_RATE = { 'mistral-small-3.1': [31876, 50488], 'gemma-4-26b': [9091, 27273], 'deepseek-v4.1-flash': [27273, 109091] };

// ---------- API
async function api(req, env, route, url) {
  const db = env.DB, method = req.method;
  if (method !== 'GET') {
    // protection simple contre les requêtes venues d'un autre site
    const o = req.headers.get('origin');
    if (o && o !== url.origin) throw new Http(403, 'Origine refusée');
  }
  const body = method === 'POST' || method === 'PUT' ? await req.json().catch(() => ({})) : {};
  const rp = { rpID: env.RP_ID || url.hostname, origin: env.ORIGIN || url.origin };
  const user = await sessionUser(req, db);
  const need = () => { if (!user) throw new Http(401, 'Connexion nécessaire'); return user; };

  // ---------- échanges des bêta-testeurs (inscrits seulement) ; le gestionnaire est désigné par le secret ADMIN_EMAILS
  const isAdmin = u => !!u && String(env.ADMIN_EMAILS || '').split(',').map(normEmail).filter(Boolean).includes(u.email);
  const txt = (x, max) => { const t = String(x ?? '').trim(); if (!t) throw new Http(400, 'Texte manquant'); return t.slice(0, max); };
  // copie personnelle de tous mes messages (posts et commentaires), à relire ou télécharger
  if (route === 'my/messages' && method === 'GET') {
    const u = need();
    const r = await db.prepare('SELECT m.kind, m.post_id, m.cat, m.title, m.body, m.created, p.status FROM mymsg m LEFT JOIN posts p ON p.id = m.post_id WHERE m.user_id=? ORDER BY m.created DESC LIMIT 1000').bind(u.id).all();
    return json({ messages: r.results });
  }
  const fm = route.match(/^posts(?:\/([A-Za-z0-9_-]{8,24}))?(\/comments)?$/);
  if (fm) {
    const u = need(), id = fm[1];
    if (!id && method === 'GET') {
      const r = await db.prepare('SELECT p.id, p.nick, p.cat, p.title, p.body, p.status, p.created, p.updated, p.user_id=? AS mine, (SELECT COUNT(*) FROM comments c WHERE c.post_id=p.id) AS n FROM posts p ORDER BY p.updated DESC LIMIT 500').bind(u.id).all();
      return json({ posts: r.results, admin: isAdmin(u) });
    }
    if (!id && method === 'POST') {
      if (!['idea', 'bug', 'improve', 'note'].includes(body.cat)) throw new Http(400, 'Catégorie inconnue');
      const n = await db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id=? AND created>?').bind(u.id, now() - DAY).first();
      if (n && n.n >= 30) throw new Http(429, 'Trop de messages aujourd\'hui');
      const pid = rand(9), t = now();
      const ti = txt(body.title, 140), bo = txt(body.body, 5000);
      await db.batch([
        db.prepare('INSERT INTO posts (id, user_id, nick, cat, title, body, created, updated) VALUES (?,?,?,?,?,?,?,?)').bind(pid, u.id, txt(body.nick, 40), body.cat, ti, bo, t, t),
        db.prepare('INSERT INTO mymsg (id, user_id, kind, post_id, cat, title, body, created) VALUES (?,?,?,?,?,?,?,?)').bind('p' + pid, u.id, 'post', pid, body.cat, ti, bo, t),
      ]);
      return json({ id: pid });
    }
    const p = id && await db.prepare('SELECT * FROM posts WHERE id=?').bind(id).first();
    if (!p) throw new Http(404, 'Message introuvable');
    if (fm[2] && method === 'POST') {
      const t = now(), cid = rand(9), cb = txt(body.body, 3000);
      await db.batch([
        db.prepare('INSERT INTO comments (id, post_id, user_id, nick, body, created) VALUES (?,?,?,?,?,?)').bind(cid, id, u.id, txt(body.nick, 40), cb, t),
        db.prepare('INSERT INTO mymsg (id, user_id, kind, post_id, cat, title, body, created) VALUES (?,?,?,?,?,?,?,?)').bind('c' + cid, u.id, 'comment', id, p.cat, p.title, cb, t),
        db.prepare('UPDATE posts SET updated=? WHERE id=?').bind(t, id),
      ]);
      return json({ ok: true });
    }
    if (method === 'GET') {
      const c = await db.prepare('SELECT id, nick, body, created, user_id=? AS mine FROM comments WHERE post_id=? ORDER BY created').bind(u.id, id).all();
      return json({ post: { id: p.id, nick: p.nick, cat: p.cat, title: p.title, body: p.body, status: p.status, created: p.created, mine: p.user_id === u.id }, comments: c.results, admin: isAdmin(u) });
    }
    if (method === 'PUT') {
      if (!isAdmin(u)) throw new Http(403, 'Réservé au gestionnaire');
      if (!['new', 'planned', 'done', 'declined'].includes(body.status)) throw new Http(400, 'Statut inconnu');
      await db.prepare('UPDATE posts SET status=?, updated=? WHERE id=?').bind(body.status, now(), id).run();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      if (!isAdmin(u) && p.user_id !== u.id) throw new Http(403, 'Réservé à l\'auteur ou au gestionnaire');
      await db.batch([db.prepare('DELETE FROM comments WHERE post_id=?').bind(id), db.prepare('DELETE FROM posts WHERE id=?').bind(id)]);
      return json({ ok: true });
    }
  }
  const cm = route.match(/^comments\/([A-Za-z0-9_-]{8,24})$/);
  if (cm && method === 'DELETE') {
    const u = need(), c = await db.prepare('SELECT user_id FROM comments WHERE id=?').bind(cm[1]).first();
    if (!c) throw new Http(404, 'Commentaire introuvable');
    if (!isAdmin(u) && c.user_id !== u.id) throw new Http(403, 'Réservé à l\'auteur ou au gestionnaire');
    await db.prepare('DELETE FROM comments WHERE id=?').bind(cm[1]).run();
    return json({ ok: true });
  }

  // ---------- assistant IA : un LLM open source sur Workers AI, appelé par le Worker (aucune clé côté motard)
  // La boucle d'outils tourne dans le navigateur ; chaque appel au modèle passe ici (quota, modèle, journal avec accord).
  if (route === 'ai' && method === 'POST') {
    const u = need(), admin = isAdmin(u);
    if (!env.AI) throw new Http(503, 'Assistant non disponible');
    if (!admin && env.AI_OPEN !== '1') throw new Http(403, 'Assistant bientôt ouvert aux bêta-testeurs');
    const msgs = Array.isArray(body.messages) ? body.messages : null;
    if (!msgs || !msgs.length || msgs.length > 120) throw new Http(400, 'Messages invalides');
    const size = JSON.stringify(msgs).length;
    if (size > 400000) throw new Http(413, 'Conversation trop longue : commencez-en une nouvelle');
    const model = admin && AI_MODELS[body.model] ? body.model : (AI_MODELS[env.AI_MODEL] ? env.AI_MODEL : AI_DEFAULT);
    const day = new Date().toISOString().slice(0, 10), last = msgs[msgs.length - 1];
    const isQuestion = body.newq === true || (body.newq === undefined && last && last.role === 'user');
    const use = await db.prepare('SELECT questions, calls FROM ai_use WHERE user_id=? AND day=?').bind(u.id, day).first() || { questions: 0, calls: 0 };
    const lim = Number(env.AI_DAILY || 10);
    if (isQuestion && !admin && use.questions >= lim) throw new Http(429, `Limite de ${lim} demandes par jour atteinte : à demain !`);
    if (!admin && use.calls >= lim * 25) throw new Http(429, 'Limite du jour atteinte : à demain !');
    // le banc d'essai du gestionnaire a son propre plafond : il ne prive jamais les testeurs de l'assistant
    const bench = admin && body.bench === true, dayKey = bench ? 'bench-' + day : day;
    const cap = Number(bench ? env.AI_BENCH_CAP || 100000 : env.AI_CAP || 50000);
    const tot = await db.prepare('SELECT neurons FROM ai_day WHERE day=?').bind(dayKey).first();
    if (tot && tot.neurons >= cap) throw new Http(429, bench ? 'Limite du jour du banc d\'essai atteinte : reprenez demain.' : 'L\'assistant a atteint sa limite du jour pour tout le site : réessayez demain.');
    const t0 = Date.now();
    let out;
    try {
      const inp = { messages: msgs, tools: Array.isArray(body.tools) ? body.tools : undefined, max_completion_tokens: Math.min(16000, Math.max(200, +body.max_tokens || 16000)), temperature: 0.3 };
      if (body.effort === 'low' && model.startsWith('deepseek')) inp.reasoning_effort = 'low';
      // format JSON imposé quand le client le demande ; si le modèle ne le gère pas, on réessaie sans
      if (body.response_format && typeof body.response_format === 'object') {
        try { out = await env.AI.run(AI_MODELS[model], { ...inp, response_format: body.response_format }); }
        catch (e) { if (/4006|daily free allocation|neurons/i.test(String(e && e.message || e))) throw e; out = await env.AI.run(AI_MODELS[model], inp); }
      } else {
        try { out = await env.AI.run(AI_MODELS[model], inp); }
        catch (e) {
          // certains modèles refusent qu'on leur renvoie leur raisonnement : on réessaie sans
          if (!msgs.some(m => m && m.reasoning_content) || /4006|daily free allocation|neurons/i.test(String(e && e.message || e))) throw e;
          out = await env.AI.run(AI_MODELS[model], { ...inp, messages: msgs.map(({ reasoning_content, ...m }) => m) });
        }
      }
    } catch (e) {
      const m = String(e && e.message || e);
      console.error('ai', model, m);
      // le gestionnaire voit le message exact de Cloudflare pour diagnostiquer
      const det = admin ? ` [Cloudflare (${model}) : ${m.slice(0, 400)}]` : '';
      if (/4006|daily free allocation|neurons/i.test(m)) throw new Http(429, 'Quota gratuit du jour épuisé pour l\'assistant : réessayez demain.' + det);
      throw new Http(502, 'Le modèle n\'a pas répondu : réessayez.' + det);
    }
    const ms = Date.now() - t0;
    await db.prepare('INSERT INTO ai_use (user_id, day, questions, calls) VALUES (?,?,?,1) ON CONFLICT(user_id, day) DO UPDATE SET questions=questions+?, calls=calls+1').bind(u.id, day, isQuestion ? 1 : 0, isQuestion ? 1 : 0).run();
    // plafond global : on additionne les neurons estimés à partir des jetons consommés
    const us = out && out.usage || {}, rt = AI_RATE[model] || [32000, 210000];
    const pin = +us.prompt_tokens || JSON.stringify(msgs).length / 4, pout = +us.completion_tokens || 1000;
    const nrn = (pin * rt[0] + pout * rt[1]) / 1e6;
    await db.prepare('INSERT INTO ai_day (day, neurons, calls) VALUES (?,?,1) ON CONFLICT(day) DO UPDATE SET neurons=neurons+excluded.neurons, calls=calls+1').bind(dayKey, nrn).run();
    const msg = out && out.choices && out.choices[0] && out.choices[0].message || (out && out.response != null ? { role: 'assistant', content: String(out.response), tool_calls: out.tool_calls } : null);
    if (!msg) throw new Http(502, 'Réponse du modèle illisible');
    const finish = out.choices && out.choices[0] && out.choices[0].finish_reason || null;
    // journal : seulement si le testeur a donné son accord
    const conv = /^[A-Za-z0-9_-]{8,40}$/.test(body.conv || '') ? body.conv : null;
    if (conv && body.consent === true) {
      const all = JSON.stringify(msgs.concat([{ role: 'assistant', content: msg.content ?? null, tool_calls: msg.tool_calls }])).slice(0, 900000), now = Date.now();
      await db.prepare('INSERT INTO ai_conv (id, user_id, model, messages, calls, ms, created, updated) VALUES (?,?,?,?,1,?,?,?) ON CONFLICT(id) DO UPDATE SET messages=excluded.messages, calls=calls+1, ms=ms+excluded.ms, updated=excluded.updated WHERE user_id=excluded.user_id').bind(conv, u.id, model, all, ms, now, now).run();
    }
    return json({ message: { role: 'assistant', content: msg.content ?? '', tool_calls: msg.tool_calls || undefined, reasoning_content: msg.reasoning_content || undefined }, finish, model, ms, neurons: admin ? Math.round(nrn) : undefined, usage: out.usage || null, left: admin ? null : Math.max(0, lim - use.questions - (isQuestion ? 1 : 0)) });
  }
  if (route === 'ai/rate' && method === 'POST') {
    const u = need(), conv = String(body.conv || '');
    const r = body.rating === 1 ? 1 : body.rating === -1 ? -1 : null;
    await db.prepare('UPDATE ai_conv SET rating=?, note=? WHERE id=? AND user_id=?').bind(r, body.note ? String(body.note).slice(0, 1000) : null, conv, u.id).run();
    return json({ ok: true });
  }
  // gestionnaire : relire les conversations et les notes pour améliorer l'assistant
  if (route === 'ai/log' && method === 'GET') {
    const u = need();
    if (!isAdmin(u)) throw new Http(403, 'Réservé au gestionnaire');
    const id = url.searchParams.get('id');
    if (id) return json({ conv: await db.prepare('SELECT * FROM ai_conv WHERE id=?').bind(id).first() });
    const r = await db.prepare('SELECT id, model, calls, ms, rating, note, created, updated, substr(messages, 1, 600) AS head FROM ai_conv ORDER BY updated DESC LIMIT 200').all();
    return json({ convs: r.results });
  }

  // gestionnaire : statistiques de la bêta (comptes, visites, IA, échanges, partages)
  if (route === 'admin/stats' && method === 'GET') {
    const u = need();
    if (!isAdmin(u)) throw new Http(403, 'Réservé au gestionnaire');
    const day = ms => new Date(ms).toISOString().slice(0, 10), since = now() - 14 * 864e5;
    const [users, ai, rates, posts, comments, shares, items, newU] = await Promise.all([
      db.prepare(`SELECT u.email, u.created, u.seen, MAX(c.used) AS login, COUNT(c.id) AS devices,
        (SELECT COUNT(*) FROM items i WHERE i.user_id=u.id AND i.kind='route') AS routes,
        (SELECT COALESCE(SUM(questions),0) FROM ai_use a WHERE a.user_id=u.id) AS ai
        FROM users u LEFT JOIN creds c ON c.user_id=u.id GROUP BY u.id ORDER BY COALESCE(u.seen, MAX(c.used), u.created) DESC`).all(),
      db.prepare('SELECT day, SUM(questions) AS q, COUNT(*) AS users FROM ai_use WHERE day>=? GROUP BY day ORDER BY day DESC').bind(day(since)).all(),
      db.prepare('SELECT SUM(rating=1) AS up, SUM(rating=-1) AS down, COUNT(*) AS convs FROM ai_conv').first(),
      db.prepare('SELECT COUNT(*) AS n FROM posts').first(),
      db.prepare('SELECT COUNT(*) AS n FROM comments').first(),
      db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(views),0) AS views FROM shares').first(),
      db.prepare("SELECT COUNT(*) AS n FROM items WHERE kind='route'").first(),
      db.prepare('SELECT created FROM users WHERE created>=?').bind(since).all()
    ]);
    const byDay = {};
    newU.results.forEach(r => { const d = day(r.created); byDay[d] = (byDay[d] || 0) + 1; });
    return json({ users: users.results, ai: ai.results, newUsers: byDay, rates, posts: posts.n, comments: comments.n, shares, routes: items.n });
  }

  // ---------- parcours partagés : /api/share/<id> (données) et /api/share/<id>/gpx (fichier), lisibles sans compte
  const sm = route.match(/^share\/([A-Za-z0-9_-]{8,24})(\/gpx)?$/);
  if (sm) {
    const id = sm[1];
    if (method === 'GET') {
      const r = await db.prepare('SELECT name, data, gpx, mime, fname, created FROM shares WHERE id=?').bind(id).first();
      if (!r) throw new Http(404, 'Lien de partage introuvable');
      if (sm[2]) {
        if (!r.gpx) throw new Http(404, 'Fichier absent');
        const fn = String(r.fname || 'parcours.gpx').replace(/[^\w.-]+/g, '_');
        return new Response(r.gpx, { headers: { 'content-type': (r.mime || 'application/gpx+xml') + '; charset=utf-8', 'content-disposition': `attachment; filename="${fn}"`, 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' } });
      }
      await db.prepare('UPDATE shares SET views=views+1 WHERE id=?').bind(id).run();
      return json({ id, name: r.name, created: r.created, route: JSON.parse(r.data), file: !!r.gpx });
    }
    if (method === 'DELETE' && !sm[2]) {
      const u = need();
      await db.prepare('DELETE FROM shares WHERE id=? AND user_id=?').bind(id, u.id).run();
      return json({ ok: true });
    }
  }

  switch (`${method} ${route}`) {
    case 'GET me': {
      if (!user) return json({ user: null });
      if (!user.seen || now() - user.seen > 600000) await db.prepare('UPDATE users SET seen=? WHERE id=?').bind(now(), user.id).run();
      const devs = await db.prepare('SELECT device, created, used FROM creds WHERE user_id=? ORDER BY created').bind(user.id).all();
      return json({ user: { email: user.email, devices: devs.results, admin: String(env.ADMIN_EMAILS || '').split(',').map(normEmail).includes(user.email), ai: !!env.AI && (env.AI_OPEN === '1' || String(env.ADMIN_EMAILS || '').split(',').map(normEmail).includes(user.email)), aiModels: Object.keys(AI_MODELS).sort((a, b) => (b === env.AI_MODEL) - (a === env.AI_MODEL)) } });
    }

    // création de compte : email nouveau, puis passkey
    case 'POST register/options': {
      const email = normEmail(body.email);
      if (!validEmail(email)) throw new Http(400, 'Adresse email invalide');
      if (await db.prepare('SELECT 1 FROM users WHERE email=?').bind(email).first())
        throw new Http(409, 'Un compte existe déjà pour cet email : utilisez « Me connecter ».');
      const uid = rand(16);
      return regOptions(db, rp, { id: uid, email }, [], 'register');
    }
    case 'POST register/verify': {
      const ch = await takeChallenge(db, body.cid, 'register');
      const cred = await verifyReg(rp, ch, body.response);
      // si deux créations arrivent en même temps pour le même email, la seconde échoue sur la contrainte UNIQUE
      await db.batch([
        db.prepare('INSERT INTO users (id, email, created) VALUES (?,?,?)').bind(ch.user_id, ch.email, now()),
        insertCred(db, ch.user_id, cred, body.device),
      ]).catch(() => { throw new Http(409, 'Un compte existe déjà pour cet email.'); });
      return newSession(db, ch.user_id, { email: ch.email });
    }

    // connexion : la passkey de l'appareil suffit (l'email aide seulement à la retrouver)
    case 'POST login/options': {
      const email = normEmail(body.email);
      let allow = [];
      if (email) {
        const u = await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
        if (u) allow = (await db.prepare('SELECT id, transports FROM creds WHERE user_id=?').bind(u.id).all()).results
          .map(c => ({ id: c.id, transports: c.transports ? JSON.parse(c.transports) : undefined }));
      }
      const opts = await generateAuthenticationOptions({ rpID: rp.rpID, allowCredentials: allow, userVerification: 'preferred' });
      const cid = await saveChallenge(db, opts.challenge, 'login', null, null);
      return json({ cid, options: opts });
    }
    case 'POST login/verify': {
      await throttle(db, req);
      const ch = await takeChallenge(db, body.cid, 'login');
      const credId = body.response && body.response.id;
      const c = credId && await db.prepare('SELECT * FROM creds WHERE id=?').bind(credId).first();
      if (!c) { await fail(db, req); throw new Http(401, 'Passkey inconnue : créez un compte ou ajoutez cet appareil avec un code.'); }
      let v;
      try {
        v = await verifyAuthenticationResponse({
          response: body.response, expectedChallenge: ch.challenge, expectedOrigin: rp.origin, expectedRPID: rp.rpID,
          credential: { id: c.id, publicKey: unb64u(c.pubkey), counter: c.counter, transports: c.transports ? JSON.parse(c.transports) : undefined },
        });
      } catch (e) { await fail(db, req); throw new Http(401, 'Passkey refusée'); }
      if (!v.verified) { await fail(db, req); throw new Http(401, 'Passkey refusée'); }
      await db.prepare('UPDATE creds SET counter=?, used=? WHERE id=?').bind(v.authenticationInfo.newCounter, now(), c.id).run();
      const u = await db.prepare('SELECT email FROM users WHERE id=?').bind(c.user_id).first();
      return newSession(db, c.user_id, { email: u.email });
    }

    // ajout d'un appareil : code à 6 chiffres affiché sur un appareil connecté, valable 5 minutes
    case 'POST link/create': {
      const u = need();
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
      await db.prepare('DELETE FROM links WHERE user_id=? OR expires<?').bind(u.id, now()).run();
      await db.prepare('INSERT INTO links (hash, user_id, expires) VALUES (?,?,?)').bind(await sha('link:' + code), u.id, now() + 5 * 60000).run();
      return json({ code, expires: now() + 5 * 60000 });
    }
    case 'POST link/options': {
      await throttle(db, req);
      const code = String(body.code || '').replace(/\D/g, '');
      const l = code.length === 6 && await db.prepare('SELECT * FROM links WHERE hash=? AND expires>?').bind(await sha('link:' + code), now()).first();
      if (!l) { await fail(db, req); throw new Http(400, 'Code invalide ou expiré'); }
      const u = await db.prepare('SELECT id, email FROM users WHERE id=?').bind(l.user_id).first();
      const existing = (await db.prepare('SELECT id, transports FROM creds WHERE user_id=?').bind(u.id).all()).results;
      await db.prepare('DELETE FROM links WHERE hash=?').bind(l.hash).run();
      return regOptions(db, rp, u, existing, 'link');
    }
    case 'POST link/verify': {
      const ch = await takeChallenge(db, body.cid, 'link');
      const cred = await verifyReg(rp, ch, body.response);
      await insertCred(db, ch.user_id, cred, body.device).run();
      return newSession(db, ch.user_id, { email: ch.email });
    }

    case 'POST logout': {
      const t = cookie(req);
      if (t) await db.prepare('DELETE FROM sessions WHERE hash=?').bind(await sha(t)).run();
      return json({ ok: true }, 200, { 'set-cookie': setCookie('', 0) });
    }

    // création d'un lien de partage (inscrits seulement)
    case 'POST share': {
      const u = need();
      const r = body.route;
      if (!r || typeof r !== 'object' || !Array.isArray(r.wps) || !r.v) throw new Http(400, 'Parcours invalide');
      const data = JSON.stringify(r), gpx = typeof body.gpx === 'string' ? body.gpx : null;
      if (data.length + (gpx ? gpx.length : 0) > MAX_ITEM) throw new Http(413, 'Parcours trop volumineux pour être partagé');
      const n = await db.prepare('SELECT COUNT(*) AS n FROM shares WHERE user_id=?').bind(u.id).first();
      if (n && n.n >= 300) throw new Http(429, 'Trop de liens de partage : supprimez-en quelques-uns');
      const id = rand(9);
      await db.prepare('INSERT INTO shares (id, user_id, name, data, gpx, mime, fname, created) VALUES (?,?,?,?,?,?,?,?)')
        .bind(id, u.id, String(r.name || 'Parcours').slice(0, 120), data, gpx, String(body.mime || 'application/gpx+xml').slice(0, 60), String(body.fname || 'parcours.gpx').slice(0, 120), now()).run();
      return json({ id });
    }

    // ---------- données : adresses favorites (fav), parcours (route), motos (bike), goûts (taste) et réglages personnels (pref)
    case 'GET items': {
      const u = need();
      const r = await db.prepare("SELECT kind, key, data, updated FROM items WHERE user_id=? AND NOT (kind='pref' AND key='trip')").bind(u.id).all();
      return json({ user: u.email, items: r.results.map(x => ({ kind: x.kind, key: x.key, updated: x.updated, data: JSON.parse(x.data) })) });
    }
    // trajet en cours : renvoyé seulement s'il est plus récent que « since » et vient d'un autre appareil
    case 'GET trip': {
      const u = need();
      const r = await db.prepare("SELECT data, updated FROM items WHERE user_id=? AND kind='pref' AND key='trip' AND updated>?").bind(u.id, Number(url.searchParams.get('since')) || 0).first();
      if (!r) return json({});
      const data = JSON.parse(r.data);
      return json(data.dev === url.searchParams.get('dev') ? { updated: r.updated } : { updated: r.updated, data });
    }
    case 'PUT items': {
      const u = need();
      // la page croit être sur un autre compte (changement dans un autre onglet) : ne rien écrire
      if (body.who && body.who !== u.email) throw new Http(409, 'Le compte connecté a changé');
      const list = Array.isArray(body.items) ? body.items.slice(0, 500) : [];
      const st = [], t = now();
      for (const it of list) {
        if (!['fav', 'route', 'bike', 'taste', 'pref'].includes(it.kind) || typeof it.key !== 'string' || !it.key || it.key.length > 300) throw new Http(400, 'Élément invalide');
        if (it.data == null) { st.push(db.prepare('DELETE FROM items WHERE user_id=? AND kind=? AND key=?').bind(u.id, it.kind, it.key)); continue; }
        const data = JSON.stringify(it.data);
        if (data.length > MAX_ITEM) throw new Http(413, 'Parcours trop volumineux pour être synchronisé');
        st.push(db.prepare('INSERT INTO items (user_id, kind, key, data, updated) VALUES (?,?,?,?,?) ON CONFLICT(user_id, kind, key) DO UPDATE SET data=excluded.data, updated=excluded.updated')
          .bind(u.id, it.kind, it.key, data, t));
      }
      if (st.length) await db.batch(st);
      return json({ ok: true, n: st.length, t });
    }
  }
  throw new Http(404, 'Inconnu');
}

// ---------- passkeys
async function regOptions(db, rp, u, existing, kind) {
  const opts = await generateRegistrationOptions({
    rpName: 'Bikap GPX', rpID: rp.rpID, userName: u.email, userDisplayName: 'Bikap GPX · ' + u.email,
    userID: new TextEncoder().encode(u.id), attestationType: 'none',
    excludeCredentials: existing.map(c => ({ id: c.id, transports: c.transports ? JSON.parse(c.transports) : undefined })),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' },
  });
  const cid = await saveChallenge(db, opts.challenge, kind, u.id, u.email);
  return json({ cid, options: opts });
}
async function verifyReg(rp, ch, response) {
  let v;
  try {
    v = await verifyRegistrationResponse({ response, expectedChallenge: ch.challenge, expectedOrigin: rp.origin, expectedRPID: rp.rpID, requireUserVerification: false });
  } catch (e) { throw new Http(400, 'Passkey refusée : ' + e.message); }
  if (!v.verified) throw new Http(400, 'Passkey refusée');
  return v.registrationInfo.credential;
}
const insertCred = (db, uid, c, device) => db.prepare('INSERT INTO creds (id, user_id, pubkey, counter, transports, device, created) VALUES (?,?,?,?,?,?,?)')
  .bind(c.id, uid, b64u(c.publicKey), c.counter || 0, c.transports ? JSON.stringify(c.transports) : null, String(device || 'Appareil').slice(0, 60), now());

async function saveChallenge(db, challenge, kind, uid, email) {
  const id = rand(16);
  await db.prepare('DELETE FROM challenges WHERE expires<?').bind(now()).run();
  await db.prepare('INSERT INTO challenges (id, challenge, kind, user_id, email, expires) VALUES (?,?,?,?,?,?)').bind(id, challenge, kind, uid, email, now() + 5 * 60000).run();
  return id;
}
async function takeChallenge(db, cid, kind) {
  if (typeof cid !== 'string') throw new Http(400, 'Demande incomplète');
  const ch = await db.prepare('SELECT * FROM challenges WHERE id=? AND kind=? AND expires>?').bind(cid, kind, now()).first();
  if (!ch) throw new Http(400, 'Demande expirée : recommencez');
  await db.prepare('DELETE FROM challenges WHERE id=?').bind(cid).run();
  return ch;
}

// ---------- sessions (cookie HttpOnly, seul le hash du jeton est gardé)
function cookie(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  return m ? m[1] : null;
}
const setCookie = (v, days) => `${COOKIE}=${v}; Path=/ap_bikegpx; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.round(days * 86400)}`;
async function sessionUser(req, db) {
  const t = cookie(req);
  if (!t) return null;
  return db.prepare('SELECT u.id, u.email, u.seen FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires>?').bind(await sha(t), now()).first();
}
async function newSession(db, uid, extra) {
  const t = rand(32);
  await db.prepare('DELETE FROM sessions WHERE expires<?').bind(now()).run();
  await db.prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?,?,?)').bind(await sha(t), uid, now() + SESSION_DAYS * DAY).run();
  return json({ ok: true, user: extra }, 200, { 'set-cookie': setCookie(t, SESSION_DAYS) });
}

// ---------- frein aux essais répétés (codes d'ajout d'appareil, connexions refusées) : 10 échecs par 15 minutes et par adresse IP
const ipOf = req => req.headers.get('cf-connecting-ip') || 'local';
async function throttle(db, req) {
  const n = await db.prepare('SELECT COUNT(*) AS n FROM fails WHERE ip=? AND ts>?').bind(ipOf(req), now() - 15 * 60000).first();
  if (n && n.n >= 10) throw new Http(429, 'Trop d\'essais : réessayez dans 15 minutes');
}
async function fail(db, req) {
  await db.batch([
    db.prepare('DELETE FROM fails WHERE ts<?').bind(now() - DAY),
    db.prepare('INSERT INTO fails (ip, ts) VALUES (?,?)').bind(ipOf(req), now()),
  ]);
}
