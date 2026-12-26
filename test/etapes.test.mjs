// node --test test/ : une étape demandée n'est jamais perdue quand l'app supprime un aller-retour
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)};
const deSpur=(v,S)=>new Function('v','S',`const KIND={col:1,pause:1};const wpp=w=>[w.lon,w.lat];${cut('const R=6371008.8','const wpp=')}${cut('function bearing(','\n')}\n${cut('const dAng=','\n')}\n${cut('function deSpur(v){','// tronçons parcourus deux fois')}deSpur(v);return v`)(v,S);
const pt=(x,y)=>[7.5+x/73500,48.6+y/111195];
const line=C=>{const P=[pt(...C[0])],E=[];for(let i=1;i<C.length;i++){const[a,b]=C[i-1],[x,y]=C[i],n=Math.ceil(Math.hypot(x-a,y-b)/25);for(let k=1;k<=n;k++)P.push(pt(a+(x-a)*k/n,b+(y-b)*k/n));E.push(P.length-1)}return{P,E}};
// 3 km tout droit, une antenne de n mètres vers l'étape au kilomètre 1,5, puis 1,5 km
const spur=(n,w)=>{const{P,E}=line([[0,0],[1500,0],[1500,n],[1500,0],[3000,0]]),q=pt(1500,n);return deSpur({pts:P,mans:[],legsEnd:[E[1],E[3]],dist:3+2*n/1000,dur:300},{wps:[{lon:7.5,lat:48.6},{lon:q[0],lat:q[1],...w},{lon:pt(3000,0)[0],lat:48.6}]})};
test('étape à 3 km de la route : gardée, avec son aller-retour',()=>{const v=spur(3000,{});assert.equal(v.spurs,0);assert.equal(v.dist,9)});
test('étape à 10 km : gardée aussi, même en plusieurs coupes',()=>assert.equal(spur(10000,{}).spurs,0));
test('étape posée à 300 m de la route : écart toujours supprimé',()=>{const v=spur(300,{});assert.ok(v.spurs>=1);assert.ok(v.dist<3.2)});
test('point de passage posé par l’app pour une boucle : toujours coupé',()=>assert.ok(spur(3000,{gen:1}).spurs>=1));
test('arrêt demandé (col) : gardé comme avant',()=>assert.equal(spur(300,{kind:'col'}).spurs,0));
