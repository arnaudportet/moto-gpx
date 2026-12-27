// npm test : lieux lus dans les tuiles du fond de carte
import test from 'node:test';import assert from 'node:assert/strict';import'../ride.js';import'../lieux.js';
const{parse,store,uniq,detour,best,toTile}=globalThis.Lieux,{core}=globalThis.Ride;
// fabrique une petite tuile vectorielle
const vi=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);o.push(n?b+128:b)}while(n);return o};
const ld=(f,b)=>[...vi(f*8+2),...vi(b.length),...b],s=t=>[...new TextEncoder().encode(t)],zz=n=>n<0?-2*n-1:2*n;
function tile(layer,F){const K=['subclass','class','name'],V=[];const val=t=>{V.push(t);return V.length-1};
 const f=F.map(([x,y,sub,name])=>ld(2,[...ld(2,[0,val(sub),1,val(sub),...(name?[2,val(name)]:[])].flatMap(vi)),...vi(3*8),1,...ld(4,[9,zz(x),zz(y)].flatMap(vi))]));
 return new Uint8Array(ld(3,[...ld(1,s(layer)),...f.flat(),...K.flatMap(k=>ld(3,s(k))),...V.flatMap(v=>ld(4,ld(1,s(v)))),...vi(5*8),...vi(4096)]))}
const P=[7.1,48.04],[tx,ty]=toTile(...P).map(Math.floor);

test('une tuile rend les lieux connus, sans ceux qui débordent chez la voisine',()=>{
 const L=parse(tile('poi',[[2048,2048,'fuel','Station'],[100,100,'bench','Banc'],[-20,50,'fuel','Voisine'],[4096,5,'cafe','Voisin']]),tx,ty,'fr');
 assert.deepEqual(L.map(x=>[x.k,x.name]),[['fuel','Station']]);
 const[a,b]=toTile(L[0].lon,L[0].lat);assert.ok(Math.abs(a-tx-.5)<1e-6&&Math.abs(b-ty-.5)<1e-6);
 assert.equal(parse(tile('mountain_peak',[[1,1,'saddle','Col'],[2,2,'peak','Sommet']]),tx,ty,'fr').length,1);
 assert.equal(parse(new Uint8Array(0),tx,ty,'fr').length,0);
});
const world=F=>{let n=0;const st=store({base:()=>'{z}/{x}/{y}',get:async u=>{n++;const[,x,y]=u.split('/').map(Number),k=(x-tx)+','+(y-ty);if(F[k]==='panne')throw new Error('panne');return F[k]?tile('poi',F[k]):new Uint8Array(0)}});return{st,n:()=>n}};
test('le plus proche gagne, même dans la tuile voisine, et la recherche s’arrête dès que c’est sûr',async()=>{
 const w=world({'0,0':[[5,2048,'fuel','Loin']],'1,0':[[5,2048,'fuel','Proche']]}),p=[P[0],P[1]];
 // point tout à droite de sa tuile
 const lon=(tx+.99)/2**14*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(ty+.5)/2**14)))*180/Math.PI;
 const r=await w.st.around([lon,lat],['fuel']);assert.equal(r.fuel[0].name,'Proche');assert.equal(w.n(),9);
 await w.st.around([lon,lat],['fuel']);assert.equal(w.n(),9);
});
test('rien autour : on s’arrête au dernier anneau ; une tuile en panne est signalée, toutes en panne aussi',async()=>{
 const w=world({'1,1':'panne'}),r=await w.st.around(P,['fuel'],{rings:2});assert.equal(r.fuel.length,0);assert.equal(r.bad,1);assert.equal(w.n(),25);
 const st=store({base:()=>'{z}/{x}/{y}',get:async()=>{throw new Error('x')}});await assert.rejects(st.around(P,['fuel']));
});
test('le long du parcours : dans l’ordre de passage, sans ceux trop loin ni ceux déjà passés',async()=>{
 const ll=(x,y)=>{const n=2**14;return[(tx+x)/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(ty+y)/n)))*180/Math.PI]};
 const pts=[];for(let i=0;i<=40;i++)pts.push(ll(i/10,.5));const path=core({pts,cues:[],dur:600});
 const w=world({'0,0':[[1000,2048,'fuel','A']],'2,0':[[0,2300,'fuel','B'],[0,2048,'cafe','C']],'3,0':[[2048,2048,'fuel','D']],'2,3':[[0,0,'fuel','Loin']]});
 const all=await w.st.along(path,0,1e6,['fuel']);assert.deepEqual(all.map(x=>x.name),['A','B','D']);assert.ok(all[1].off>50&&all[1].off<150);
 assert.deepEqual((await w.st.along(path,all[0].m+500,1e6,['fuel'])).map(x=>x.name),['B','D']);
});
test('doublons retirés et détour estimé',()=>{
 const a={k:'fuel',lon:7,lat:48,name:'S'};assert.equal(uniq([a,{...a,lat:48.0005},{...a,lat:48.01},{...a,name:'T'}]).length,3);
 assert.equal(detour(30),0);assert.equal(detour(300),800);
});
test('lieu montré : au bord de la route d’abord, sauf s’il est bien plus loin',()=>{
 const u={m:5400,off:1029},t={m:11813,off:598},c={m:11831,off:371};assert.equal(best([u,t,c]),c);assert.equal(best([u,t]),u);
 assert.equal(best([u,{m:30000,off:10}]),u);assert.equal(best([c,{m:12000,off:0}]),c);assert.equal(best([]),undefined);
});
