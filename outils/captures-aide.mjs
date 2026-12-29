// Refait les captures des pages d'aide (aide/<langue>/*.webp) et la position des repères numérotés (aide/reperes.js).
// Usage : npm run build, puis node outils/captures-aide.mjs [langues, ex. fr,de] [captures, ex. gpx,depart]
// Parcours et carte réels (Valhalla, OpenFreeMap) ; compte, météo et cols simulés, à une date fixe, pour des images stables.
// Playwright doit être installé. MAPLIBRE=<dossier dist de maplibre-gl> évite unpkg.com quand il est bloqué.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = fileURLToPath(new URL('..', import.meta.url)), DIST = join(ROOT, 'dist'), OUT = join(ROOT, 'aide');
const CACHE = join(tmpdir(), 'bikap-captures');mkdirSync(CACHE, { recursive: true });
const LOC = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE', es: 'es-ES', it: 'it-IT' };
const langs = (process.argv[2] || 'fr,en,de,es,it').split(','), only = process.argv[3]?.split(',');
const wps = [{ lat: 48.4622, lon: 7.4817, name: 'Obernai' }, { lat: 48.4935, lon: 7.3225, name: 'Grendelbruch' }, { lat: 48.40282, lon: 7.26404, name: 'Champ du Feu', kind: 'col' }, { lat: 48.3425, lon: 7.3025, name: 'Villé', kind: 'pause' }, { lat: 48.40382, lon: 7.32674, name: 'Le Hohwald' }, { lat: 48.4622, lon: 7.4817, name: 'Obernai' }];
const ASK = {
  fr: 'Boucle de 120 km depuis Obernai, 2 cols et une pause café, départ 9 h, pas d’autoroute',
  en: '120 km loop from Obernai, 2 passes and a coffee stop, leaving at 9, no motorway',
  de: 'Runde von 120 km ab Obernai, 2 Pässe und eine Kaffeepause, Abfahrt 9 Uhr, keine Autobahn',
  es: 'Bucle de 120 km desde Obernai, 2 puertos y una pausa café, salida a las 9, sin autopista',
  it: 'Anello di 120 km da Obernai, 2 passi e una pausa caffè, partenza alle 9, niente autostrada',
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = createServer((q, r) => {
  const f = join(DIST, new URL(q.url, 'http://x').pathname);
  if (!existsSync(f) || !extname(f)) { r.writeHead(404);return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' });r.end(readFileSync(f));
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const HOST = 'http://localhost:' + srv.address().port;
const CORS = { 'access-control-allow-origin': '*' };

// réponses des services, gardées en mémoire d'une exécution à l'autre
async function cached(route) {
  const q = route.request(), k = join(CACHE, createHash('md5').update(q.url() + (q.postData() || '')).digest('hex'));
  if (existsSync(k + '.t')) return route.fulfill({ body: readFileSync(k), contentType: readFileSync(k + '.t', 'utf8'), headers: CORS });
  try {
    const x = await route.fetch({ timeout: 40000 }), body = await x.body();
    if (x.ok()) { writeFileSync(k, body);writeFileSync(k + '.t', x.headers()['content-type'] || 'application/json'); }
    await route.fulfill({ response: x, body });
  } catch { await route.abort().catch(() => {}); }
}
function weather(route) {
  const u = new URL(route.request().url()), n = u.searchParams.get('latitude').split(',').length, d0 = Date.parse(u.searchParams.get('start_date')) / 1000;
  const H = [...Array(72).keys()], wet = i => i % 24 === 9;
  const hourly = { time: H.map(i => d0 + i * 3600), temperature_2m: H.map(i => +(15 + 8 * Math.sin((i % 24 - 6) / 24 * 6.28)).toFixed(1)), precipitation: H.map(i => wet(i) ? .8 : 0), precipitation_probability: H.map(i => wet(i) ? 65 : 5), weather_code: H.map(i => wet(i) ? 61 : 1), wind_gusts_10m: H.map(() => 22) };
  route.fulfill({ json: n > 1 ? Array(n).fill({ hourly }) : { hourly }, headers: CORS });
}

async function open(browser, lang, { user = null, empty = false, desktop = false, base = 'road' } = {}) {
  const c = await browser.newContext({ viewport: desktop ? { width: 1280, height: 800 } : { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: !desktop, hasTouch: !desktop, locale: LOC[lang], timezoneId: 'Europe/Paris', geolocation: { latitude: 48.4622, longitude: 7.4817 }, permissions: ['geolocation'] });
  const p = await c.newPage();
  p.on('pageerror', e => console.log(lang, e.message.slice(0, 200)));
  await p.clock.install({ time: new Date('2027-06-12T08:10:00+02:00') });
  if (process.env.MAPLIBRE) await p.route('**/unpkg.com/**', r => r.fulfill({ path: join(process.env.MAPLIBRE, r.request().url().split('/').pop()) }));
  await p.route(/valhalla1|openfreemap|amazonaws/, cached);
  await p.route(/open-meteo/, weather);
  await p.route(/photon|nominatim/, r => r.fulfill({ json: { type: 'FeatureCollection', features: [] }, headers: CORS }));
  await p.route(/overpass/, r => r.fulfill({ json: { elements: [{ type: 'node', lat: 48.40282, lon: 7.26404, tags: { mountain_pass: 'yes', name: 'Col de la Charbonnière', ele: '961' } }] }, headers: CORS }));
  await p.route(HOST + '/api/**', r => r.fulfill({ json: r.request().url().endsWith('/me') ? { user } : { items: [], user: user?.email } }));
  await p.addInitScript(s => {
    if (localStorage.getItem('motogpx.v1')) return;
    localStorage.setItem('motogpx.welcome', '1');localStorage.setItem('motogpx.v1', s);
    navigator.wakeLock || Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => ({ addEventListener() {}, release: async () => {} }) } });
  }, JSON.stringify({ wps: empty ? [] : wps, dep: '09:00', day: '2027-06-12', crit: 'curvy', lang, theme: 'light', poi3: 'view,castle,water', base }));
  await p.goto(HOST + '/index.html');
  await p.waitForFunction(() => window.__moto && window.__moto.map());
  await p.waitForTimeout(2500);
  p.hit = s => p.evaluate(s => document.querySelector(s).click(), s);
  p.pane = (t, s, to) => p.evaluate(([t, s, to]) => { tab(t);setSheet(s);if (to) document.querySelector(to).scrollIntoView(); }, [t, s, to]).then(() => p.waitForTimeout(900));
  if (!empty) {
    await p.hit('#go');await p.waitForTimeout(1500);
    await p.waitForFunction(() => document.getElementById('calc').hidden && !document.body.classList.contains('calc-bg') && window.__moto.variants().length > 0, null, { timeout: 150000, polling: 500 });
    await p.waitForTimeout(5000);
  }
  return p;
}

const marks = {};
// marques : sélecteurs des éléments à entourer, dans l'ordre des numéros de la page
async function shoot(p, lang, name, sel = []) {
  if (only && !only.includes(name)) return;
  await p.evaluate(() => document.fonts.ready);
  const png = (await p.screenshot()).toString('base64');
  const url = await p.evaluate(async b => { const i = new Image();i.src = 'data:image/png;base64,' + b;await i.decode();const c = document.createElement('canvas');c.width = i.width;c.height = i.height;c.getContext('2d').drawImage(i, 0, 0);return c.toDataURL('image/webp', .78); }, png);
  mkdirSync(join(OUT, lang), { recursive: true });
  writeFileSync(join(OUT, lang, name + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
  const { width: w, height: h } = p.viewportSize(), R = [];
  for (const s of sel) {
    const b = await p.locator(s).first().boundingBox({ timeout: 1500 }).catch(() => null);
    if (!b || b.y >= h || b.y + b.height <= 0) { console.log(`${lang}/${name} : repère absent de l'image (${s})`);R.push(null);continue; }
    const x0 = Math.max(0, b.x), y0 = Math.max(0, b.y), pc = (v, t) => +(v / t * 100).toFixed(1);
    R.push([pc(x0, w), pc(y0, h), pc(Math.min(w, b.x + b.width) - x0, w), pc(Math.min(h, b.y + b.height) - y0, h)]);
  }
  if (sel.length) (marks[lang] ||= {})[name] = R;
}

const want = (...n) => !only || n.some(x => only.includes(x));
async function run(lang) {
  const b = await chromium.launch({ args: ['--lang=' + LOC[lang]], env: { ...process.env, LANGUAGE: lang } });
  try {
    await Promise.all([
      want('compte', 'priorite', 'assistant') && (async () => {
        const p = await open(b, lang, { empty: true });
        await p.pane('t-fav', 'full');await shoot(p, lang, 'compte', ['[data-tab=t-fav]', '#ac-email', '#ac-reg']);
        await p.pane('t-fav', 'full', '#calc-h');await shoot(p, lang, 'priorite', ['#nalt', '#rank [data-v=cali]', '#rank [data-v=note]']);
        await p.context().close();
        const q = await open(b, lang, { empty: true, user: { email: 'marie@exemple.fr', ai: true } });
        await q.pane('t-ai', 'full');await q.fill('#ai-q', ASK[lang]);await q.evaluate(() => document.activeElement.blur());
        await shoot(q, lang, 'assistant', ['#ai-q', '#ai-send', '#ai-ex']);
        await q.context().close();
      })(),
      want('ordinateur') && (async () => {
        const p = await open(b, lang, { desktop: true, base: 'pay' });
        await p.pane('t-rt', 'full', '#vars');await p.hit('#fit');await p.waitForTimeout(2500);await p.evaluate(() => { const m = window.__moto.map();m.jumpTo({ zoom: m.getZoom() - .35, center: [m.getCenter().lng, m.getCenter().lat - .03] }); });await p.waitForTimeout(4000);await shoot(p, lang, 'ordinateur');
        await p.context().close();
      })(),
      want('etapes', 'variantes', 'gpx', 'carte', 'fiche', 'lieux', 'depart', 'conduite') && (async () => {
        const p = await open(b, lang, {});
        await p.pane('t-wp', 'full');await shoot(p, lang, 'etapes', ['#deprow', '#wps .kbtn', '#wps select', '#wps .grip']);
        await p.pane('t-rt', 'full', '#vars');await shoot(p, lang, 'variantes', ['#vars .ci', '#vars .score', '#vars > :nth-child(2)']);
        await p.pane('t-gpx', 'full', '#fmt');await shoot(p, lang, 'gpx', ['#fmt', '#share', '#dl']);
        await p.pane('t-rt', 'mini');await p.hit('#fit');await p.waitForTimeout(4000);await shoot(p, lang, 'carte');
        await p.evaluate(() => openPlace({ lat: 48.3871, lon: 7.4166, name: 'Andlau', city: '67140 Andlau' }));await p.waitForTimeout(2500);await shoot(p, lang, 'fiche', ['#card .rol', '#card .star']);
        await p.evaluate(() => closeCard());
        await p.hit('#poi-go');await p.waitForTimeout(800);await p.hit('#poi [data-k=view]');await p.waitForTimeout(4000);
        await shoot(p, lang, 'lieux', ['#b3', '#poi .seg button:nth-child(2)', '#poi li button']);
        await p.evaluate(() => { document.getElementById('poi').hidden = true; });
        await p.hit('#ride-go');await p.waitForTimeout(4000);await shoot(p, lang, 'depart', ['#rd-pre .ckw', '#ck', '#rd-start', '#rd-sim']);
        await p.hit('#rd-sim');await p.waitForTimeout(3000);for (let i = 0; i < 2; i++) await p.hit('#rd-x1');
        await p.waitForTimeout(20000);await p.hit('#rd-x1');await p.waitForTimeout(3000);await shoot(p, lang, 'conduite', ['#rd-top', '#b3', '#rd-zoom', '#rd-bot']);
        await p.context().close();
      })(),
    ]);
  } finally { await b.close(); }
}

const file = join(OUT, 'reperes.js');
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^[^{]*/, '').replace(/;?\s*$/, '')) : {};
try { for (const l of langs) { await run(l);console.log(l, 'fait'); } } finally { srv.close(); }
for (const l in marks) old[l] = { ...old[l], ...marks[l] };
writeFileSync(file, '// Position des repères numérotés sur les captures, en % (x, y, largeur, hauteur). Écrit par outils/captures-aide.mjs.\nwindow.REPERES=' + JSON.stringify(old) + ';\n');
