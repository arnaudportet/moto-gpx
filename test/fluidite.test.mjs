// node --test test/ : premier lieu choisi, suivi des étapes et cadence des demandes au service de calcul
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)};
const geo=cut('const R=6371008.8','const wpp=')+'const wpp=w=>[w.lon,w.lat];';
const dest={lon:6.8785,lat:48.0733,name:'Gérardmer'};
// ce que donne le premier lieu choisi, selon la position connue
const goTo=async(here,pos)=>{const S={wps:[]},log=[];
 await new Function('S','log','here','askPos',geo+`let busy=false,aiBusy=false,viewOnly=false;const tx=t=>t,mark=()=>{},$=()=>({}),toast=t=>log.push(t),changed=()=>log.push('changed'),firstCalc=()=>log.push('calcul'),newWp=(lon,lat,name)=>({lon,lat,name});${cut('async function goTo(w){','// parcours vidé')}return goTo(${JSON.stringify(dest)})`)(S,log,here,pos);
 return{noms:S.wps.map(w=>w.name),log}};
test('premier lieu : arrivée, avec départ à la position du motard et calcul lancé',async()=>{const r=await goTo([7.48,48.46]);assert.deepEqual(r.noms,['Ma position','Gérardmer']);assert.ok(r.log.includes('calcul'))});
test('position refusée : le lieu devient le départ, sans calcul',async()=>{const r=await goTo(null,async()=>{throw new Error('refus')});assert.deepEqual(r.noms,['Gérardmer']);assert.ok(!r.log.includes('calcul'))});
test('lieu à moins de 500 m du motard : c’est le départ',async()=>assert.deepEqual((await goTo([6.8786,48.0734])).noms,['Gérardmer']));
// étape ajoutée : ajustement près du tracé, calcul complet si elle est loin, sauf pour un tracé importé
const follow=(lat,v={})=>{const log=[],P=[[7,48],[7.1,48],[7.2,48]],V={pts:P,legsEnd:[1,2],...v},S={wps:[{lon:7,lat:48},{lon:7.1,lat,dirty:1},{lon:7.2,lat:48}]};
 new Function('S','V','log',geo+`let stale=true,sel=0,part=false;const variants=[V,V],planOf=()=>null,wait=f=>f(),route=()=>log.push('complet'),liveAdjust=()=>log.push('ajuste');${cut('const follow=','// recalcul immédiat')}follow()`)(S,V,log);return log[0]};
test('étape à 2 km du tracé : ajustement local',()=>assert.equal(follow(48.018),'ajuste'));
test('étape à 11 km : trajet refait en entier',()=>assert.equal(follow(48.1),'complet'));
test('tracé importé : jamais refait en entier',()=>assert.equal(follow(48.1,{imported:true}),'ajuste'));
test('demandes simultanées : une par 1,1 seconde au plus',async()=>{const waits=[];
 const api=new Function('waits','fetch',`let avLines=[],lastCall=Date.now();const VAL='',tx=t=>t,sleep=async w=>{waits.push(w)};${cut('async function api(','function status(')}return api`)(waits,async()=>({ok:true,json:async()=>({})}));
 await Promise.all([api('a',{}),api('b',{}),api('c',{})]);assert.equal(waits.length,3);assert.ok(waits[1]-waits[0]>1000&&waits[2]-waits[1]>1000,String(waits))});
