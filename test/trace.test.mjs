// npm test : le nettoyage des GPX importés et le report des indications de virage
import test from 'node:test';import assert from 'node:assert/strict';import'../trace.js';
const{chain,clean,holes,parts,lay,cumul,hav}=globalThis.Trace;
// repère local en mètres autour de Barr
const X=73900,Y=111195,at=(x,y)=>[7.449+x/X,48.408+y/Y],xy=p=>[(p[0]-7.449)*X,(p[1]-48.408)*Y];
const line=(a,b,st)=>{const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/st));return Array.from({length:n+1},(_,i)=>at(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))};
const path=(L,st)=>L.slice(1).flatMap((b,i)=>line(L[i],b,st).slice(i?1:0));
const rec=(P,dt=2)=>P.map((p,i)=>({p,t:1e12+i*dt*1000})),raw=P=>P.map(p=>({p,t:null}));
test('tracés qui se suivent réunis, les autres comptés',()=>{const a=raw(line([0,0],[5000,0],50)),b=raw(line([5500,0],[9000,0],50)),c=raw(line([0,40000],[1000,40000],50));
 let r=chain([a,b,c]);assert.equal(r.pts.length,a.length+b.length);assert.equal(r.left,1);r=chain([b,a]);assert.equal(r.left,1);assert.equal(chain([]).pts.length,0);assert.equal(chain([a]).left,0)});
test('saut du GPS retiré, vrai aller-retour sans horodatage gardé',()=>{const P=line([0,0],[2000,0],40);P.splice(20,0,at(800,9000));
 let r=clean(rec(P));assert.equal(r.jumps,1);assert.ok(r.pts.every(p=>xy(p)[1]<1));r=clean(raw(P));assert.equal(r.jumps,0);assert.equal(r.pts.length,P.length)});
test('arrêt : la pelote est réduite à un point ; lacet et rond-point intacts',()=>{const P=line([0,0],[2000,0],40),k=25,q=xy(P[k]);P.splice(k,0,...Array.from({length:90},(_,i)=>at(q[0]+12*Math.cos(i*2.4),12*Math.sin(i*2.4))));
 const r=clean(rec(P));assert.equal(r.stops,1);assert.ok(cumul(r.pts).pop()<2080);
 const ring=[...line([0,0],[500,0],20),...Array.from({length:11},(_,i)=>at(520-20*Math.cos((i+1)/2),-20*Math.sin((i+1)/2))),...line([540,0],[1000,0],20)];assert.equal(clean(raw(ring)).stops,0);assert.equal(clean(raw(ring)).pts.length,ring.length)});
test('points illisibles et doublons',()=>{const p=at(0,0);assert.equal(clean(raw([p,p,[NaN,2],[0,0],[7,99],at(100,0)])).pts.length,2)});
test('coupure repérée ; trace aux points espacés sans coupure',()=>{assert.deepEqual(holes([...line([0,0],[2000,0],50),...line([9000,0],[11000,0],50)]),[40]);assert.deepEqual(holes(line([0,0],[90000,0],1500)),[])});
test('découpe : moins de 180 km par demande, rien de perdu',()=>{const P=line([0,0],[500000,0],100),c=cumul(P),k=parts(P);assert.equal(k[0],0);assert.equal(k[k.length-1],P.length-1);k.slice(1).forEach((b,i)=>{assert.ok(b>k[i]);assert.ok(c[b]-c[k[i]]<=180001);assert.ok(b-k[i]<=6000)});assert.deepEqual(parts(line([0,0],[9e5,0],3e5)).length,4)});
const road=path([[0,0],[1000,0],[1000,1000]],50),noisy=path([[0,0],[1000,0],[1000,1000]],30).map((p,i)=>{const q=xy(p);return at(q[0]+6*Math.sin(i),q[1]+6*Math.cos(i*1.7))});
test('la trace se pose sur la route, l’indication tombe au carrefour',()=>{const r=lay(noisy,[{pts:road,mans:[{i:20,type:15,s:'Rue'}]}]);assert.ok(r.share>.95,r.share);assert.equal(r.off,0);assert.equal(r.mans.length,1);assert.equal(r.mans[0].s,'Rue');assert.ok(hav(r.pts[r.mans[0].i],at(1000,0))<1);assert.equal(r.at.length,noisy.length);assert.ok(r.at.every((x,i)=>!i||x>=r.at[i-1]));assert.equal(r.at[r.at.length-1],r.pts.length-1)});
test('chemin inconnu : la trace du fichier est gardée, sans indication fausse',()=>{
 const P=path([[0,0],[1000,0],[1000,1000],[2000,1000],[3000,1000]],50),wrong=path([[0,0],[2000,0],[2000,1000],[3000,1000]],50);
 const r=lay(P,[{pts:wrong,mans:[{i:40,type:15}]}]);assert.equal(r.mans.length,0);assert.ok(r.share<.7);assert.ok(r.off>900&&r.off<2100,r.off);assert.ok(r.pts.some(p=>hav(p,at(1000,500))<1));assert.ok(!r.pts.some(p=>hav(p,at(2000,500))<100))});
test('demi-tour entre deux morceaux reconnus',()=>{const P=[...line([0,0],[1000,0],50),...line([1000,0],[0,0],50).slice(1)];
 const r=lay(P,[{pts:line([0,0],[1000,0],50),mans:[]},{pts:line([1000,0],[0,0],50),mans:[{i:10,type:10}]}]);assert.ok(Math.abs(cumul(r.pts).pop()-2000)<5);assert.deepEqual(r.mans.map(m=>m.type),[13,10]);assert.ok(hav(r.pts[r.mans[1].i],at(500,0))<1);assert.ok(r.mans[0].i<r.mans[1].i)});
test('service muet : rien ne change',()=>{const r=lay(noisy,[]);assert.equal(r.pts,noisy);assert.equal(r.share,0);assert.equal(r.at[5],5)});
