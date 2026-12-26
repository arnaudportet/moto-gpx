// npm test : repérage des routes sinueuses du fond « Paysage »
import test from 'node:test';import assert from 'node:assert/strict';import'../paysage.js';
const{bends,towns}=globalThis.Paysage;
const LAT=48,at=(x,y)=>[7+x/(111320*Math.cos(LAT*Math.PI/180)),LAT+y/110574];
const road=(f,L=3000)=>{const P=[];for(let x=0;x<=L;x+=20)P.push(at(x,f(x)));return P};
const km=B=>B.reduce((t,b)=>t+(b.pts.length-1)*.06,0);

test('une ligne droite, un seul carrefour ou une route trop courte ne sont pas sinueux',()=>{
 assert.equal(bends(road(()=>0)).length,0);
 assert.equal(bends([at(0,0),at(1500,0),at(1500,1500)]).length,0);
 assert.equal(bends(road(x=>60*Math.sin(x/60),400)).length,0);
});
test('une suite de virages est surlignée, plus fort quand ils sont serrés',()=>{
 const a=bends(road(x=>100*Math.sin(x/80))),b=bends(road(x=>100*Math.sin(x/50)));
 assert.ok(km(a)>2.5&&a.every(x=>x.l===1));assert.ok(km(b)>2.5&&b.some(x=>x.l===2));
});
test('seule la partie sinueuse d’une route est gardée',()=>{
 const B=bends(road(x=>x<4000?0:100*Math.sin((x-4000)/80),7000));
 assert.ok(B.length&&B[0].pts[0][0]>at(3300,0)[0]);assert.ok(km(B)<6);
});
test('un grand rond-point est ignoré',()=>{const P=[];for(let a=0;a<=360;a+=10)P.push(at(150*Math.cos(a*Math.PI/180),150*Math.sin(a*Math.PI/180)));assert.equal(bends(P).length,0)});
test('zones habitées : dedans, dehors, et dans un trou',()=>{
 const sq=(a,b)=>[[a,a],[b,a],[b,b],[a,b],[a,a]],T=towns([{type:'Polygon',coordinates:[sq(0,10),sq(4,6)]},{type:'MultiPolygon',coordinates:[[sq(20,30)]]}]);
 assert.equal(T([2,2]),true);assert.equal(T([5,5]),false);assert.equal(T([25,25]),true);assert.equal(T([15,15]),false);
});
