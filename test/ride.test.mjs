// npm test : le cœur du mode conduite, sur un tracé en grille simple
import test from 'node:test';import assert from 'node:assert/strict';import'../ride.js';
const{core,sim,bearing}=globalThis.Ride;
const LAT=48.6,mx=x=>7.5+x/(111195*Math.cos(LAT*Math.PI/180)),my=y=>LAT+y/111195;
const line=C=>{const P=[];C.forEach(([x,y],i)=>{if(!i)return P.push([mx(x),my(y)]);const[a,b]=C[i-1],n=Math.ceil(Math.hypot(x-a,y-b)/25);for(let k=1;k<=n;k++)P.push([mx(a+(x-a)*k/n),my(b+(y-b)*k/n)])});return P};
const fix=(x,y,t,o={})=>({lon:mx(x),lat:my(y),t:t*1000,speed:15,acc:5,...o});
// 2 km vers l'est, 1 km vers le nord, 2 km vers l'ouest, retour au départ
const loop={pts:line([[0,0],[2000,0],[2000,1000],[0,1000],[0,0]]),cues:[{m:2000,n:'a'},{m:3000,n:'b'},{m:5000,n:'c'},{m:6000,n:'fin',last:true}],dur:400};

test('une boucle entière : chaque manœuvre annoncée une fois juste avant, arrivée seulement à la fin',()=>{
 const c=core(loop),s=sim(loop),near=[];let st,prev=0,n=0;
 for(let t=0;t<900;t++){const f=s(t*1000);st=c.update(f);assert.equal(st.off,false);assert.ok(st.m>=prev-1);prev=st.m;const a=c.speak(st);if(a?.when==='near')near.push(a.cue.n);if(st.done){n=f.m;break}}
 assert.deepEqual(near,['a','b','c','fin']);assert.ok(st.done&&n>5900);
});
test('départ d’une boucle : le premier point est au début, pas à l’arrivée',()=>{const s=core(loop).update(fix(10,3,0,{heading:90}));assert.ok(s.m<50);assert.equal(s.cue.n,'a');assert.equal(s.done,false)});
test('hors parcours : confirmé après quelques secondes, puis repris plus loin',()=>{
 const c=core(loop);for(let t=0;t<=20;t++)c.update(fix(t*15,0,t,{heading:90}));
 let s;for(let t=21;t<=23;t++)s=c.update(fix(300,-(t-20)*30,t,{heading:180}));assert.equal(s.off,false);
 for(let t=24;t<=30;t++)s=c.update(fix(300,-(t-20)*30,t,{heading:180}));
 assert.equal(s.off,true);assert.equal(c.speak(s),null);assert.ok(Math.abs(s.away-300)<5);assert.ok(Math.abs(s.toBack)<3||Math.abs(s.toBack-360)<3);
 s=c.update(fix(2000,500,60,{heading:0}));assert.equal(s.off,false);assert.ok(Math.abs(s.m-2500)<10);assert.equal(s.cue.n,'b');
});
test('un saut isolé ou un signal imprécis ne déclenche rien',()=>{
 const c=core(loop);c.update(fix(100,0,0,{heading:90}));c.update(fix(115,0,1,{heading:90}));
 assert.equal(c.update(fix(130,150,2)).off,false);assert.equal(c.update(fix(145,0,3,{heading:90})).off,false);
 let s;for(let t=4;t<20;t++)s=c.update(fix(150,400,t,{acc:400}));assert.equal(s.off,false);assert.equal(s.weak,true);
});
test('route parcourue dans les deux sens : l’aller et le retour ne sont pas confondus',()=>{
 const r={pts:line([[0,0],[1500,0],[0,0]]),cues:[{m:1500,n:'demi-tour'},{m:3000,n:'fin'}],dur:200},c=core(r);let s;
 for(let t=0;t<=50;t++)s=c.update(fix(t*15,0,t,{heading:90}));assert.ok(Math.abs(s.m-750)<20);assert.equal(s.wrong,false);
 for(let t=51;t<=100;t++)s=c.update(fix(t*15,0,t,{heading:90}));
 for(let t=101;t<=150;t++)s=c.update(fix(1500-(t-100)*15,0,t,{heading:270}));assert.ok(Math.abs(s.m-2250)<20,'m='+s.m);assert.equal(s.wrong,false);
});
test('sens inverse signalé',()=>{const c=core(loop);let s;c.update(fix(1000,0,0,{heading:90}));for(let t=1;t<10;t++)s=c.update(fix(1000-t*15,0,t,{heading:270}));assert.equal(s.off,false);assert.equal(s.wrong,true)});
test('départ loin du parcours : hors parcours dès le premier point, puis accroché en arrivant',()=>{
 const c=core(loop);let s=c.update(fix(0,-3000,0,{heading:0}));assert.equal(s.off,true);assert.equal(s.done,false);
 s=c.update(fix(500,-10,200,{heading:90}));assert.equal(s.off,false);assert.ok(Math.abs(s.m-500)<10);
});
test('deux virages rapprochés sont annoncés ensemble',()=>{
 const r={pts:line([[0,0],[1000,0],[1000,80],[2000,80]]),cues:[{m:1000,n:'a'},{m:1080,n:'b'},{m:2080,n:'fin'}],dur:140},c=core(r);let a;
 for(let t=0;t<66&&!(a?.when==='near');t++)a=c.speak(c.update(fix(t*15,0,t,{heading:90})));assert.equal(a.cue.n,'a');assert.equal(a.then.n,'b');
});

// sortie du parcours : chemin de retour cousu devant la suite
const{target,join}=globalThis.Ride;
test('retour : on vise plus loin devant, jamais après le prochain arrêt',()=>{
 const p=core(loop),at=[mx(1200),my(-300)];
 const a=target(p,at,1000,3000,0),b=target(p,at,1000,3000,2);
 assert.ok(Math.abs(a-1600)<20);assert.ok(Math.abs(b-2800)<20);assert.equal(target(p,at,1000,1300,3),1300);
});
test('retour : pas encore parti, une boucle commence par son départ',()=>{assert.equal(target(core(loop),[mx(-200),my(100)],null,2000),0)});
test('retour : trajet cousu continu, annonces décalées, arrêt et arrivée gardés',()=>{
 const plan={...loop,cues:[{k:'man',m:1000,n:'passé'},{k:'wp',m:2000,n:'arrêt'},{k:'man',m:3000,n:'b'},{k:'wp',m:6000,n:'fin',last:true}]},p=core(plan);
 const j=join(plan,p,{pts:line([[1200,-500],[2000,-500],[2000,0]]),cues:[{k:'man',m:800,n:'gauche'}],dur:60},2000),c=core({...j,from:0});
 assert.ok(Math.abs(j.L-1300)<10);assert.ok(Math.abs(c.tot-5300)<15);
 assert.deepEqual(j.cues.map(x=>x.n),['gauche','arrêt','b','fin']);assert.ok(Math.abs(j.cues[3].m-c.tot)<5);
 for(let i=1;i<j.pts.length;i++)assert.ok(globalThis.Ride.hav(j.pts[i-1],j.pts[i])<60);
 const s=c.update(fix(1500,-500,1,{heading:90}));assert.equal(s.off,false);assert.equal(s.cue.n,'gauche');
});
test('retour : un virage au point de jonction est annoncé',()=>{
 const p=core(loop),j=join(loop,p,{pts:line([[1000,-500],[1000,0]]),cues:[],dur:40},1000);
 assert.equal(j.cues[0].type,10);assert.ok(Math.abs(j.cues[0].m-500)<10);
});
