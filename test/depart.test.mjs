// npm test : le contrôle avant départ
import test from 'node:test';import assert from 'node:assert/strict';import'../depart.js';
const{holds,winterPass,spots,url,risk,read}=globalThis.Depart;const D=(m,d,h=12)=>new Date(2027,m-1,d,h);
test('fermeture hivernale à cheval sur deux années',()=>{for(const[m,d,r]of[[12,27,true],[2,1,true],[4,30,true],[5,1,false],[11,14,false],[11,15,true]])assert.equal(holds('Nov 15-Apr 30',D(m,d)),r,m+'/'+d)});
test('mois entiers, un seul mois, jours d’un même mois',()=>{assert.equal(holds('Nov-May',D(5,31)),true);assert.equal(holds('Nov-May',D(6,1)),false);assert.equal(holds('Dec',D(12,3)),true);assert.equal(holds('Jul 1-15',D(7,20)),false);assert.equal(holds('Jul 1-15',D(7,10)),true);assert.equal(holds('Jul 14',D(7,15)),false)});
test('heures, et mois avec heures',()=>{assert.equal(holds('22:00-06:00',D(7,1,23)),true);assert.equal(holds('22:00-06:00',D(7,1,12)),false);assert.equal(holds('Jul-Aug 09:00-18:00',D(7,1,12)),true);assert.equal(holds('Jul-Aug 09:00-18:00',D(9,1,12)),false)});
test('plusieurs conditions ; une condition illisible n’est jamais « ouvert »',()=>{assert.equal(holds('Jan; Jul',D(7,2)),true);assert.equal(holds('Jan; Jul',D(3,2)),false);
 for(const c of['snow','winter','yes','Sa,Su','Jan; snow','Jul-Aug Sa 09:00-18:00','',"weight>3.5"])assert.equal(holds(c,D(7,3)),null,c)});
test('col élevé en hiver',()=>{assert.equal(winterPass(2000,D(1,5)),true);assert.equal(winterPass(2000,D(7,5)),false);assert.equal(winterPass(900,D(1,5)),false);assert.equal(winterPass(null,D(1,5)),false)});
test('points météo : départ et arrivée compris, 40 au plus',()=>{assert.deepEqual(spots(5000),[0,5000]);const s=spots(2e6);assert.equal(s.length,40);assert.equal(s[39],2e6)});
const P=[0,10000,20000].map((m,i)=>({m,lon:7.4+i/10,lat:48.5,t:new Date(Date.UTC(2027,5,1,8+i,30))}));
const hr=o=>({hourly:Object.assign({time:Array.from({length:24},(_,i)=>Date.UTC(2027,5,1,i)/1000),temperature_2m:Array(24).fill(15),precipitation:Array(24).fill(0),precipitation_probability:Array(24).fill(0),weather_code:Array(24).fill(1),wind_gusts_10m:Array(24).fill(20)},o)});
const at=(i,v,b)=>Array.from({length:24},(_,k)=>k===i?v:b);
test('météo : chaque point est lu à son heure de passage',()=>{
 const wet=h=>hr({precipitation:at(h,2,0),precipitation_probability:at(h,80,0)});
 assert.deepEqual(read(P,[wet(9),hr(),hr()]).list,[]);// pluie à 9 h, mais on y passe à 8 h 30
 const r=read(P,[hr(),wet(9),wet(10)]);assert.equal(r.list.length,1);assert.deepEqual([r.list[0].k,r.list[0].m0,r.list[0].m1,r.list[0].v],['rain',10000,20000,2]);assert.equal(r.min,15);
});
test('météo : gravité, valeurs absentes, réponse incomplète',()=>{
 const x={temp:15,rain:0,prob:0,code:1,gust:10};assert.equal(risk(x),null);assert.equal(risk({...x,code:95}),'storm');assert.equal(risk({...x,temp:1,rain:.4,prob:90}),'ice');assert.equal(risk({...x,rain:1,prob:10}),null);assert.equal(risk({...x,gust:75}),'wind');assert.equal(risk({...x,temp:null}),'none');
 assert.equal(read(P,[hr(),hr(),hr({temperature_2m:Array(24).fill(null)})]).miss,1);assert.throws(()=>read(P,[hr()]));
});
test('adresse : positions arrondies, jours du voyage',()=>{const u=url(P);assert.ok(u.includes('latitude=48.50,48.50,48.50'));assert.ok(u.includes('start_date=2027-06-01&end_date=2027-06-01'))});
const{sun,dusk}=globalThis.Depart,hm=(d,m)=>new Date(2027,0,d,0,m);
// journée de 100 km vers Barr, départ dep, durée len (minutes)
const ride=(dep,len,d=10)=>{const at=m=>hm(d,dep+len*m/1e5);return{m0:0,m1:1e5,lat:48.41,lon:7.45,dep:at(0),arr:at(1e5),at}};
const set=sun(48.41,7.45,hm(10,0)).set;
test('soleil : jour court en hiver, long en été, aucun coucher au cap Nord en juin',()=>{const a=sun(48.41,7.45,D(1,10)),b=sun(48.41,7.45,D(6,21));assert.ok(a.set-a.rise>480&&a.set-a.rise<540);assert.ok(b.set-b.rise>940&&b.set-b.rise<990);assert.equal(sun(71,25,D(6,21)),null);assert.equal(dusk({...ride(600,60),lat:71,lon:25}),null)});
test('arrivée de jour, puis de nuit : où la nuit tombe et dernier départ',()=>{
 assert.equal(dusk(ride(set-120,100)).night,false);
 const r=dusk(ride(set-60,120));assert.equal(r.night,true);assert.ok(Math.abs(r.from-5e4)<1000,r.from);const late=(hm(10,set-60)-r.go)/6e4;assert.ok(late>=59&&late<=66,late);
});
test('nuit : départ après le coucher, après minuit, et trajet plus long que le jour',()=>{
 const a=dusk(ride(set+30,60));assert.equal(a.night,true);assert.equal(a.from,0);
 const b=dusk(ride(60,60));assert.equal(b.night,true);assert.equal(b.set.getDate(),9);assert.equal(b.go,null);
 const c=dusk(ride(1380,180));assert.equal(c.night,true);assert.equal(c.set.getDate(),10);
 assert.equal(dusk(ride(480,700)).go,null);
});
const{refuel}=globalThis.Depart;
// stations le long d'un tracé : [mètre, écart] ; real : vrai détour de certaines
const world=(L,real={})=>{const S=L.map(([km,off])=>({m:km*1000,off,id:km})),asked=[];return{asked,find:async(a,b)=>S.filter(x=>x.m>a&&x.m<=b),check:async x=>{asked.push(x.id);return real[x.id]??Math.round(x.off*2)}}};
const run=(tot,lim,w,fix=[])=>refuel({tot:tot*1000,lim:lim*1000,fix:fix.map(x=>x*1000),find:w.find,check:w.check});
test('plein : la dernière station au bord de la route avant la limite, jamais après',async()=>{
 const r=await run(300,200,world([[50,0],[180,20],[196,30],[205,0]]));assert.deepEqual(r.list.map(x=>x.id),[196]);assert.deepEqual(r.miss,[]);
 assert.deepEqual((await run(190,200,world([[100,0]]))).list,[]);
});
test('plein : une station au bord passe devant une station plus loin mais à l’écart',async()=>{
 assert.equal((await run(300,200,world([[190,20],[198,1400]]))).list[0].id,190);
 // autoroute : tout près à vol d'oiseau, mais 18 km de détour
 const w=world([[180,10],[198,40]],{198:18000});assert.equal((await run(300,200,w)).list[0].id,180);assert.deepEqual(w.asked,[198,180]);
});
test('plein : longs trajets, pleins posés à la main, réserve et désert',async()=>{
 const every=Array.from({length:90},(_,i)=>[i*10+5,50]),r=await run(800,200,world(every));let at=0;for(const x of r.list){assert.ok(x.m-at<=200000);at=x.m}assert.ok(800000-at<=200500);assert.equal(r.list.length,4);
 assert.deepEqual((await run(300,200,world(every),[150])).list,[]);
 const l=await run(300,200,world([[230,10]]));assert.equal(l.list[0].late,1);
 const d=await run(400,200,world([[2,0],[300,0]]));assert.deepEqual(d.list,[]);assert.deepEqual(d.miss,[[0,250000]]);
});
test('plein : très petite autonomie, jamais deux fois la même station',async()=>{
 // station à 8 km de détour : le crochet mange le gain, elle n'est ni proposée ni répétée
 const r=await run(48,39,world([[3.7,307],[7.4,1199],[47.8,416]],{3.7:1075,7.4:8305,47.8:1220}));assert.deepEqual(r.list.map(x=>x.id),[47.8]);assert.equal(r.list[0].late,1);
 const l=await run(120,39,world([[7.4,1199],[30,50],[62,50],[95,50]],{7.4:8305}));assert.deepEqual(l.list.map(x=>x.id),[30,62,95]);
});
const{say,expired,group}=globalThis.Depart,T=(s,v={})=>s.replace(/\{(\w+)\}/g,(x,k)=>v[k]);
const GG='Nov-Apr; May 19:30-06:00; Jun-Aug 20:30-05:30; Sep-Oct 19:30-06:00';
test('condition en phrases',()=>{
 assert.deepEqual(say(GG,T,'fr-FR'),['Fermée de novembre à avril.','Fermée la nuit : 19:30-06:00 en mai et de septembre à octobre ; 20:30-05:30 de juin à août.']);
 assert.deepEqual(say('Nov 15-Apr 30',T,'fr-FR'),['Fermée du 15 novembre au 30 avril.']);assert.deepEqual(say('Oct-Apr',T,'fr-FR'),['Fermée d’octobre à avril.']);
 assert.deepEqual(say('Nov-Apr ; Nov-Apr',T,'fr-FR'),['Fermée de novembre à avril.']);assert.deepEqual(say('08:00-18:00',T,'fr-FR'),['Fermée à certaines heures : 08:00-18:00.']);
 assert.deepEqual(say('snow; ?',T,'fr-FR'),['Fermeture saisonnière, dates inconnues.','Fermeture sous condition : snow.']);
 assert.deepEqual(say('2026 Jul 08-2026 Aug 14',T,'fr-FR'),['Fermée du 8 juillet 2026 au 14 août 2026.']);
});
test('fermeture datée : lue, puis oubliée une fois terminée',()=>{
 const c='2027 Jul 08-2027 Aug 14';assert.equal(holds(c,D(7,8)),true);assert.equal(holds(c,D(8,14,20)),true);assert.equal(holds(c,D(8,15)),false);assert.equal(holds(c,D(6,1)),false);
 assert.equal(expired(c,D(8,14)),false);assert.equal(expired(c,D(8,15)),true);assert.equal(expired('Nov-Apr',D(8,15)),false);assert.equal(expired(c+' ; Nov-Apr',D(8,15)),false);assert.equal(expired('?',D(8,15)),false);assert.equal(expired('',D(8,15)),false);
});
test('avertissements regroupés : même chose et proche, une seule ligne',()=>{
 const f=(k,a,b,o)=>({k,m0:a*1000,m1:b*1000,...o}),S=g=>g.map(x=>[x.k,x.m0/1000,x.m1/1000,x.n,Math.round(x.len/100)/10]);
 const c=(a,b,raw=GG,label='Großglockner')=>f('closed',a,b,{raw,label});
 assert.deepEqual(S(group([c(273,274),c(275,284),c(310,311),c(319,323),c(291,302)])),[['closed',273,323,5,26]]);
 assert.equal(group([c(10,11),c(12,13,'Dec')]).length,2);assert.equal(group([c(10,11),c(12,13,'Dec'),c(14,15)]).length,2);assert.equal(group([c(10,11),c(22,23)]).length,2);
 assert.equal(group([c(10,11),c(12,13,GG,'Edelweiß')])[0].label,'Großglockner, Edelweiß');
 assert.deepEqual(S(group([f('toll',1,2),f('tunnel',2.5,2.6),f('toll',3.9,5),f('toll',7.1,8),f('border',9,9),f('border',9.5,9.5)])).map(x=>x[0]+x[3]),['toll2','tunnel1','toll1','border2']);
 assert.equal(group([f('toll',1,5),f('toll',2,3),f('toll',4,6)])[0].len,5000);
});
const{during}=globalThis.Depart;
test('au moment du passage : ouverte, fermée la nuit, fermée en saison, à vérifier',()=>{
 assert.deepEqual(during(GG,D(6,24,10),D(6,24,11)),{s:'open',hrs:['20:30-05:30']});// Großglockner un matin de juin
 assert.equal(during(GG,D(6,24,20),D(6,24,21)).s,'shut');// on y entre avant la fermeture, on en sort après
 assert.equal(during(GG,D(12,29,10)).s,'shut');assert.deepEqual(during('Nov-Apr',D(6,24)),{s:'open',hrs:[]});
 assert.equal(during('snow',D(6,24)).s,'maybe');assert.equal(during('?',D(6,24)).s,'maybe');assert.equal(during('',D(6,24)).s,'maybe');
 assert.equal(during('Nov-Apr ; ?',D(6,24)).s,'open');assert.equal(during('22:00-06:00 ; ?',D(6,24)).s,'maybe');
});
test('au moment du passage : travaux datés, et heure de départ inconnue',()=>{
 const c='2027 Jul 08-2027 Aug 14';assert.equal(during(c,D(6,24)).s,'open');assert.equal(during(c,D(7,20)).s,'shut');assert.equal(during(c,D(8,15)).s,'open');
 assert.deepEqual(during(GG,D(6,24,23),D(6,24,23),false),{s:'open',hrs:['20:30-05:30']});assert.equal(during(GG,D(12,1),D(12,1),false).s,'shut');
});
