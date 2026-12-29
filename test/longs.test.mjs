// node --test test/ : sur un très long trajet, l'itinéraire choisi est toujours analysé
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)};
const run=async(V,o={})=>{const log=[],st={busy:false,bg:false,hold:false,stale:false,aiBusy:false,...o};
 await new Function('V','log','st',`let{busy,bg,hold,stale,aiBusy}=st,sel=0;const variants=V,DETRUN=new Set(),fuelR=()=>0,analyze=async v=>{log.push(v.n)},scoreAll=()=>{},renderVars=()=>{},drawTowns=()=>{},saveLast=()=>{},renderDet=()=>{},drawDet=()=>{},elev=async v=>{log.push('alt')},osmChecks=async()=>{};
 ${cut('function reAn(v)','function fuelFind')}${cut('async function detLoad(){','// trois lignes entières')}return detLoad()`)(V,log,st);return log};
test('très long trajet : seul l’itinéraire choisi est analysé, et la marque est levée',async()=>{const V=[{n:'a',far:true},{n:'b',far:true}];assert.deepEqual(await run(V),['a']);assert.equal(V[0].far,false);assert.equal(V[1].far,true)});
test('recherche en cours : l’analyse attend',async()=>{for(const k of['busy','bg','hold','stale','aiBusy'])assert.deepEqual(await run([{n:'a',far:true}],{[k]:true}),[],k)});
test('déjà analysé : on passe aux altitudes',async()=>assert.deepEqual(await run([{n:'a',an:{}}]),['alt']));
test('deux demandes pour le même tracé : une seule analyse ; tracé changé : une nouvelle',async()=>{const log=[],v={pts:[1]};
 const analyze=new Function('log',`const ANRUN=new WeakMap(),analyze1=async v=>{log.push(v.pts[0]);await 0;await 0};${cut('const ANJOB=','async function analyze1(')}return analyze`)(log);
 const a=analyze(v),b=analyze(v);assert.equal(a,b);v.pts=[2];const c=analyze(v);await Promise.all([a,c]);await analyze(v);assert.deepEqual(log,[1,2,2])});
test('service muet : l’appel est abandonné avec un message',async()=>{
 const api=new Function('fetch',`let avLines=[],lastCall=0;const VAL='',tx=t=>t,sleep=async()=>{};${cut('async function api(','function status(')}return api`)(async(u,o)=>{assert.ok(o.signal);throw new DOMException('x','TimeoutError')});
 await assert.rejects(api('height',{}),/délai dépassé/)});
