// node --test test/ : l'assistant garde le tracé importé et la date choisie dans l'app
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import'../trace.js';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)};
const code=cut('function aiDay(x)','// relecture : seulement des faits');
const W=[['München',48.137,11.576],['Zillertal',47.207,11.872],['Hôtel 1',47.256,12.12,'night'],['Franz-Josefs-Höhe',47.075,12.752],['Station',46.65,13.2,'fuel',1],['Nassfeld',46.56,13.276],['Hôtel 2',46.183,13.733,'night'],['Station 2',46.6,14.9,'fuel',1],['Hôtel 3',47.575,14.46,'night'],['München',48.137,11.576]].map(([name,lat,lon,kind,soft])=>({name,lat,lon,kind,soft}));
const trip=(L,wps=W,imported={})=>new Function('S','imported','variants','hav','wpp',code+'return aiTrip')({wps},imported,[{}],Trace.hav,w=>[w.lon,w.lat])(L);
const day=(x,ck,msgs)=>{let set='';const r=new Function('ckDay','aiSrc','ymd','setDay',code+'return aiDay')(()=>ck,msgs.map(content=>({role:'user',content})),()=>'2026-12-29',d=>set=d)(x);return[r,set]};
const names=L=>L.map(x=>x.name);
test('mêmes lieux, pleins de l’app compris : même voyage, rien à ajouter',()=>{const t=trip(W);assert.equal(t.hard.length,8);assert.deepEqual([t.extra,t.missing],[[],[]])});
test('départ oublié ou pauses inventées : toujours le même voyage, et l’app le dit',()=>{assert.deepEqual(names(trip([...W.slice(1,3),{name:'Pause',lat:47.2,lon:12.5},...W.slice(3)]).extra),['Pause']);
 assert.deepEqual(names(trip(W.slice(1,-1)).missing),['München','München'])});
test('autre voyage : le tracé importé ne le bloque pas',()=>{assert.equal(trip([W[0],{name:'Salzburg',lat:47.8,lon:13.05}]),null);assert.equal(trip([...W].reverse()),null);assert.equal(trip(W,W,null),null)});
test('trajet importé sans étape : départ et arrivée suffisent',()=>{const Z=[W[0],W[6]];assert.ok(trip(Z,Z));assert.equal(trip([W[0],W[8]],Z),null)});
test('date : celle d’Étapes, sauf si le motard en écrit une autre ; jamais aujourd’hui par défaut',()=>{
 const ctx='[Contexte app] Date : 29/12/2026.\n\n';
 assert.deepEqual(day('2026-12-29','2027-06-23',[ctx+'Relis mon parcours']),['2027-06-23','']);
 assert.deepEqual(day(undefined,'2027-06-23',[]),['2027-06-23','']);
 assert.deepEqual(day('2027-07-05','2027-06-23',[ctx+'Finalement le 5 juillet 2027']),['2027-07-05','2027-07-05']);
 assert.deepEqual(day('2027-06-23','',[ctx+'Wir fahren am 23 Juni 2027']),['2027-06-23','2027-06-23']);
 assert.deepEqual(day('2026-12-29','',[ctx+'Relis']),['',''])});
test('le tracé est dessiné avant la légende et les repères',()=>{const f=cut('function drawVars(){','function drawTowns()');assert.ok(f.indexOf("getSource('vars')")<f.indexOf('legend'))});
