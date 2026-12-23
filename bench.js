/* Bikap GPX : banc d'essai des modèles d'IA en mode libre. Chargé seulement par le gestionnaire.
   Chaque demande est jouée par chaque modèle choisi, avec un contexte fixe ; l'app vérifie elle-même le résultat. */
window.BikapBench = app => {
  const { $, esc, fmtT, S } = app;
  const CTX = home => `[Contexte app] Date : ${new Date().toLocaleDateString('fr-FR')}. Centre de la carte : 48.5734, 7.4680. Heure de départ : non indiquée. Étapes actuelles : aucune. Adresses favorites : ${home ? 'Maison (Dangolsheim) 48.5734, 7.4680' : 'aucune'}.`;
  const DOLLAR = 0.011 / 1000; // prix d'un neuron Workers AI au-delà du quota inclus

  // ---------- vérifications
  const v = () => app.variant(), km = () => v() ? v().dist : 0, W = () => S.wps;
  const n = k => W().filter(w => w.kind === k).length;
  const named = re => W().some(w => re.test(w.name + ' ' + (w.city || '')));
  const passes = (lat, lon, d) => !!v() && v().pts.some(p => Math.hypot((p[1] - lat) * 111, (p[0] - lon) * 111 * Math.cos(lat * Math.PI / 180)) < d);
  const between = (a, b) => ['Distance entre ' + a + ' et ' + b + ' km', () => km() >= a && km() <= b];
  const loop = ['Retour au départ', () => W().length > 1 && Math.hypot(W()[0].lat - W().at(-1).lat, W()[0].lon - W().at(-1).lon) < .02];
  const dep = h => ['Départ à ' + h, () => S.dep === h];
  const min = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
  // heure lue dans le résultat de l'app, quel que soit l'affichage (24 h ou AM/PM)
  const clock = t => { const m = /(\d{1,2})\D(\d{2})\s*([ap])?/i.exec(t || ''); if (!m) return 9999; let h = +m[1] % (m[3] ? 12 : 24); if (/p/i.test(m[3] || '')) h += 12; return h * 60 + +m[2]; };
  const before = h => ['Arrivée avant ' + h + ' chaque jour', () => { const d = app.days(); return !!d && d.length > 0 && d.every(x => !x.arrives_after_midnight && clock(x.arrival) <= min(h)); }];
  const noHwy = ["Pas d'autoroute", () => !!v() && (v().hwy || 0) < .02];
  const kind = (k, c, t) => [t, () => n(k) >= c];

  // ask : une question est attendue avant tout calcul ; then : réponse donnée si l'IA pose une question
  const CASES = [
    { id: 'voyage', t: 'Voyage de plusieurs jours, départ à demander', q: "Créer un parcours de la maison jusqu'à l’hôtel Eurostars Matosinhos en passant par le domaine de la Fauconnie à Campsegret. Des pauses toutes les 2:30. Un départ à 7:30 et une arrivée au plus tard à 20 heures par jour.", then: 'Dangolsheim, avec autoroute.', ask: true,
      ok: [['Passe par Campsegret', () => passes(44.934, .562, 8)], ['Arrive à Matosinhos', () => passes(41.182, -8.689, 6)], kind('night', 1, 'Au moins une nuit'), kind('pause', 4, 'Pauses placées'), dep('07:30'), before('20:00')] },
    { id: 'voyage2', t: 'Même voyage, sans autoroute', home: true, q: "De la maison jusqu'à Matosinhos (Portugal) par Campsegret en Dordogne, sans autoroute. Pauses toutes les 2 h 30, départ à 7 h 30, arrivée à 20 h au plus tard chaque jour.", then: 'Oui, fais au mieux.',
      ok: [['Passe par Campsegret', () => passes(44.934, .562, 8)], ['Arrive à Matosinhos', () => passes(41.182, -8.689, 6)], kind('night', 3, 'Au moins 3 nuits'), noHwy, before('20:00')] },
    { id: 'boucle', t: 'Boucle avec 2 cols et café', q: 'Boucle de 120 km depuis Dangolsheim avec 2 cols et une pause café, départ à 9 h.', then: 'Fais au mieux.',
      ok: [between(102, 138), loop, kind('col', 2, '2 cols'), kind('pause', 1, 'Une pause café'), dep('09:00'), noHwy] },
    { id: 'suite', t: 'Modifier la demande précédente', q: 'Boucle de 100 km depuis Obernai, départ à 14 h.', next: 'Finalement plutôt 160 km, et ajoute un col.',
      ok: [between(136, 184), loop, kind('col', 1, 'Un col'), dep('14:00')] },
    { id: 'duree', t: 'Durée au lieu d’une distance', q: "J'ai 4 heures devant moi, je pars de Colmar à 14 h et je reviens à Colmar. Fais-moi rouler dans les Vosges.", then: 'Oui, des virages, fais au mieux.',
      ok: [loop, dep('14:00'), ['Entre 3 h et 4 h 30 de sortie', () => { const d = app.days(); return !!d && clock(d[0].arrival) >= min('17:00') && clock(d[0].arrival) <= min('18:30'); }], noHwy] },
    { id: 'alpes', t: 'Trois jours dans les Alpes', q: 'Trois jours dans les Alpes au départ d’Annecy, arrivée à Nice, environ 250 km par jour, avec de grands cols. Départ à 8 h 30. Une ville étape suffit pour dormir.', then: 'Oui, sans autoroute, fais au mieux.',
      ok: [['Arrive à Nice', () => passes(43.70, 7.26, 10)], ['2 nuits', () => n('night') === 2], kind('col', 3, 'Au moins 3 cols'), between(550, 950), noHwy] },
    { id: 'pleins', t: 'Rapide, avec des pleins', q: 'Rejoins Lyon depuis Strasbourg le plus vite possible, départ à 6 h, un plein tous les 200 km.', then: 'Oui, autoroute et péages acceptés.',
      ok: [['Arrive à Lyon', () => passes(45.76, 4.84, 12)], kind('fuel', 2, 'Au moins 2 pleins'), dep('06:00'), between(430, 580)] },
    { id: 'retour', t: 'Aller-retour par deux routes', q: 'Je pars de Strasbourg à 8 h pour déjeuner au bord du Titisee et je rentre par une autre route avant 18 h, sans autoroute.', then: 'Oui, fais au mieux.',
      ok: [loop, ['Passe au Titisee', () => passes(47.90, 8.15, 6)], kind('pause', 1, 'Un déjeuner'), before('18:00'), noHwy, ['Moins de 10 km refaits', () => (v().twiceKm || 0) < 10]] },
    { id: 'allemand', t: 'Demande en allemand', q: 'Rundtour ab Freiburg, etwa 200 km durch den Schwarzwald, keine Autobahn, Start um 9 Uhr, Mittagessen unterwegs.', then: 'Ja, mach einen Vorschlag.', de: true,
      ok: [between(170, 230), loop, kind('pause', 1, 'Un repas'), dep('09:00'), noHwy] },
    { id: 'choix', t: 'Écarts soumis au motard', home: true, q: 'Crée un trajet de la maison vers Eurostars Matosinhos au Portugal, hors autoroute, mais le plus rapide possible. Départ le matin à 7:00 et arrivée en fin de journée au plus tard à 19:00. Des pauses toutes les 2,5 heures. Une étape au Domaine de la Fauconnie à Campsegret.', then: 'Oui, fais au mieux.',
      ok: [['Passe par Campsegret', () => passes(44.934, .562, 8)], ['Arrive à Matosinhos', () => passes(41.182, -8.689, 6)], kind('night', 3, 'Au moins 3 nuits'), noHwy, ['19 h tenu, ou écart soumis en question', t => before('19:00')[1]() || /^\W*CHOIX/mi.test(t)], ['Hébergement proposé ou choisi', t => /h[ôo]tel|auberge|camping|g[îi]te|hostal|pousada|posada|chambre/i.test(t)]] },
    { id: 'flou', t: 'Demande trop vague', q: 'Fais-moi une belle balade demain.', then: 'Depuis Saverne, 150 km, départ à 10 h.', ask: true,
      ok: [between(127, 173), loop, dep('10:00')] },
  ];

  // ---------- interface
  let runs = [], stop = false, on = false;
  const box = $('bench-b');
  box.innerHTML = `<p class="note">L'IA travaille seule sur ${CASES.length} demandes ; l'app vérifie chaque résultat. Compte plusieurs minutes par modèle, écran allumé. Ton parcours actuel est remis à la fin.</p>
   <div id="bn-m">${app.models.map((m, i) => `<label class="chk"><input type="checkbox" value="${esc(m)}" ${i ? '' : 'checked'}>${esc(m)}</label>`).join('')}</div>
   <details><summary>Demandes (${CASES.length})</summary><div id="bn-c">${CASES.map(c => `<label class="chk"><input type="checkbox" value="${c.id}" checked><span>${esc(c.t)}<br><small>${esc(c.q)}</small></span></label>`).join('')}</div></details>
   <div class="row"><button type="button" class="pri" id="bn-go">Lancer</button><button type="button" id="bn-stop" disabled>Arrêter</button></div>
   <p class="status" id="bn-s"></p><div id="bn-r" style="overflow-x:auto"></div><button type="button" id="bn-dl" hidden style="width:100%;margin-top:6px">Télécharger les résultats</button>`;
  const picked = id => [...$(id).querySelectorAll('input:checked')].map(x => x.value);

  function render() {
    const ms = [...new Set(runs.map(r => r.model))];
    $('bn-dl').hidden = !runs.length;
    if (!runs.length) return $('bn-r').innerHTML = '';
    const tot = m => { const R = runs.filter(r => r.model === m); return `<b>${R.reduce((a, r) => a + r.good, 0)}/${R.reduce((a, r) => a + r.checks.length, 0)}</b><br><small>${R.filter(r => r.good === r.checks.length).length} demandes réussies<br>${fmtT(R.reduce((a, r) => a + r.sec, 0))} · ${(R.reduce((a, r) => a + r.neurons, 0) * DOLLAR * 100).toFixed(1)} ¢</small>`; };
    $('bn-r').innerHTML = `<table class="stt"><tr><th>Demande</th>${ms.map(m => `<th>${esc(m)}</th>`).join('')}</tr>${CASES.filter(c => runs.some(r => r.id === c.id)).map(c => `<tr><td>${esc(c.t)}</td>${ms.map(m => { const r = runs.find(x => x.id === c.id && x.model === m); if (!r) return '<td>–</td>'; const bad = r.checks.filter(x => !x[1]).map(x => x[0]); return `<td><b>${r.good}/${r.checks.length}</b> · ${r.sec} s${r.error ? '<br><small>' + esc(r.error.slice(0, 160)) + '</small>' : ''}${bad.length ? '<br><small>Manque : ' + esc(bad.join(', ')) + '</small>' : ''}</td>`; }).join('')}</tr>`).join('')}<tr><td><b>Total</b></td>${ms.map(m => `<td>${tot(m)}</td>`).join('')}</tr></table>`;
  }

  async function play(c, model) {
    const t0 = Date.now(), msgs = [], use = { calls: 0, neurons: 0, tin: 0, tout: 0, tools: [] }, said = [];
    let error = '', asked = false;
    app.reset({ wps: [], dep: '', crit: 'curvy', avoid: 2, opts: { toll: true, hwy: false, ferry: true, unpaved: true } });
    const turn = async text => {
      app.fresh();
      msgs.push({ role: 'user', content: (msgs.length ? '' : CTX(c.home) + '\n\n') + text });
      const r = await app.agent({ msgs, model, stop: () => stop, turns: 25 });
      use.calls += r.use.calls; use.neurons += r.use.neurons; use.tin += r.use.tin; use.tout += r.use.tout; use.tools.push(...r.use.tools);
      if (!r.done) throw new Error('pas fini en 25 étapes');
      said.push(r.text);
    };
    try {
      await turn(c.q);
      if (!v()) { asked = /\?/.test(said[0]); if (c.then) await turn(c.then); }
      if (c.next) await turn(c.next);
    } catch (e) { error = e.message; }
    const chk = c.ok.map(([t, f]) => { let ok = false; try { ok = !!v() && !!f(said.at(-1) || ''); } catch (e) { } return [t, ok]; });
    chk.push(['Réponse finale écrite', !error && (said.at(-1) || '').length > 40]);
    if (c.ask) chk.push(['Pose la bonne question avant de calculer', asked]);
    const cut = m => ({ ...m, reasoning_content: undefined, content: String(m.content || '').slice(0, 2500) });
    return { id: c.id, model, sec: Math.round((Date.now() - t0) / 1000), ...use, error, asked, checks: chk, good: chk.filter(x => x[1]).length,
      result: v() ? { km: Math.round(km()), hours: +(v().dur / 3600).toFixed(1), highway_pct: Math.round((v().hwy || 0) * 100), viol: v().viol || [], twice_km: v().twiceKm || 0, dep: S.dep, opts: { ...S.opts }, days: app.days(), wps: W().map(w => ({ name: w.name, kind: w.kind || '', lat: w.lat, lon: w.lon })) } : null,
      messages: msgs.map(cut) };
  }

  $('bn-stop').onclick = () => { stop = true; $('bn-s').textContent = 'Arrêt après l’étape en cours…'; };
  $('bn-go').onclick = async () => {
    const ms = picked('bn-m'), cs = CASES.filter(c => picked('bn-c').includes(c.id));
    if (on || !ms.length || !cs.length) return;
    if (app.busy()) return $('bn-s').textContent = 'Un calcul est en cours : attends sa fin.';
    on = true; stop = false; $('bn-go').disabled = true; $('bn-stop').disabled = false;
    // tout est déjà joué : nouvel essai complet
    if (ms.every(m => cs.every(c => runs.some(x => x.id === c.id && x.model === m)))) runs = runs.filter(x => !(ms.includes(x.model) && cs.some(c => c.id === x.id)));
    const keep = app.snap(); app.begin();
    let k = 0, halt = '';
    const DOWN = 'La recherche de lieux (OpenStreetMap) est en panne : relance plus tard, les essais seraient faussés. ';
    try {
      $('bn-s').textContent = 'Vérification de la recherche de lieux…';
      try { await app.geoTest(); } catch (e) { halt = DOWN; }
      for (const m of ms) for (const c of cs) {
        if (stop || halt) break;
        // déjà joué : on reprend là où le banc s'était arrêté
        if (runs.some(x => x.id === c.id && x.model === m && x.kept)) { k++; continue; }
        $('bn-s').textContent = `${m} : ${c.t} (${++k} sur ${ms.length * cs.length})…`;
        const f0 = app.geoFails(), r = await play(c, m);
        // panne pendant l'essai : résultat écarté, le banc s'arrête
        if (app.geoFails() - f0 >= 2) { halt = DOWN; break; }
        if (stop && r.error) break;
        r.kept = true; runs = runs.filter(x => !(x.id === c.id && x.model === m)).concat(r); render();
        if (/^(Limite|Quota)/.test(r.error)) halt = r.error;
      }
    } finally {
      app.end(); app.restore(keep); on = false; $('bn-go').disabled = false; $('bn-stop').disabled = true;
      $('bn-s').textContent = halt && halt === DOWN ? halt + 'Ton parcours est remis, les essais finis sont gardés.' : halt || (stop ? 'Arrêté. Ton parcours est remis.' : 'Terminé. Ton parcours est remis.');
    }
  };
  $('bn-dl').onclick = () => {
    const u = URL.createObjectURL(new Blob([JSON.stringify({ date: new Date().toISOString(), runs }, null, 1)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = u; a.download = 'bikap-banc-essai-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
};
