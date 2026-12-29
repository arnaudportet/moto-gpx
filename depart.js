// Contrôle avant départ de Bikap GPX : fermetures à la date du passage, cols en hiver, météo à l'heure du passage, arrivée de nuit.
// Ce fichier ne touche ni à la page ni à la carte : il se teste avec Node.
(root=>{
const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const HIGH=1500;      // m : au-dessus, un col peut être fermé en hiver sans que la carte le dise
const DAYS=15;        // jours de prévision disponibles après aujourd'hui
const NPTS=40;        // points météo au plus sur tout le parcours

// une condition OpenStreetMap (« Nov 15-Apr 30 », « 22:00-06:00 », « Nov-May ») est-elle vraie à cette date ?
// true, false, ou null quand on ne sait pas la lire : dans ce cas l'app dit « à vérifier », jamais « ouvert »
const yearly=(r,d)=>{const md=d.getMonth()*100+d.getDate();return r.Y.every(([a,b])=>d>=a&&d<=b)
 &&r.M.every(({a,b})=>{const f=a[0]*100+(a[1]||1),t=b[0]*100+(b[1]||31);return f<=t?md>=f&&md<=t:md>=f||md<=t})};
function holds(cond,d){
 const mn=d.getHours()*60+d.getMinutes(),min=t=>+t.slice(0,-3)*60+ +t.slice(-2);
 const R=split(cond).map(rule).map(r=>r&&yearly(r,d)
  &&r.H.every(([a,b])=>{const f=min(a),t=min(b);return f<=t?mn>=f&&mn<t:mn>=f||mn<t}));
 return R.includes(true)?true:!R.length||R.includes(null)?null:false;
}
const split=c=>String(c).split(';').map(s=>s.trim()).filter(Boolean);
// une règle lue : Y = périodes datées [début, fin], M = périodes de l'année {a:[mois,jour],b:[mois,jour]}, H = heures ; null si une partie n'est pas comprise
function rule(s){
 const Y=[],M=[],H=[];
 s=s.replace(/\b(\d{4})\s+([A-Z][a-z]{2})(?:\s+(\d{1,2}))?\s*-\s*(?:(\d{4})\s+)?([A-Z][a-z]{2})(?:\s+(\d{1,2})(?![\d:]))?/g,(x,y,a,ad,z,b,bd)=>{const i=MON.indexOf(a.toLowerCase()),j=MON.indexOf(b.toLowerCase());if(i<0||j<0)return x;
  Y.push([new Date(+y,i,+ad||1),new Date(+(z||y),bd?j:j+1,+bd||0,23,59,59)]);return''});
 s=s.replace(/\b([A-Z][a-z]{2})(?:\s+(\d{1,2})(?![\d:]))?(?:\s*-\s*(?:([A-Z][a-z]{2})(?:\s+(\d{1,2})(?![\d:]))?|(\d{1,2})(?![\d:])))?(?!\w)/g,(x,a,ad,b,bd,sd)=>{
  const i=MON.indexOf(a.toLowerCase()),j=b?MON.indexOf(b.toLowerCase()):i;if(i<0||j<0||sd&&!ad)return x;
  M.push({a:[i,+ad||0],b:[j,+(bd||sd)||(b?0:+ad||0)]});return''});
 s=s.replace(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g,(x,a,b)=>{H.push([a,b]);return''});
 return Y.length+M.length+H.length&&!s.replace(/[\s:]/g,'')?{Y,M,H}:null;
}
// une route au moment du passage, de d0 (entrée) à d1 (sortie) : s = 'shut' fermée, 'maybe' à vérifier, 'open' ouverte ; hrs = heures de fermeture ce jour-là
// timed faux : heure de départ inconnue, seules les périodes (saison, travaux) comptent. « ? » (saison sans dates) s'efface devant une période connue.
function during(cond,d0,d1=d0,timed=true){
 let S=split(cond),R=S.map(rule);if(R.some(r=>r&&r.M.length+r.Y.length&&!r.H.length)){S=S.filter(s=>s!=='?');R=S.map(rule)}
 const hrs=[...new Set(R.filter(r=>r&&r.H.length&&(yearly(r,d0)||yearly(r,d1))).flatMap(r=>r.H.map(h=>h.join('-'))))];
 const all=R.some(r=>r&&!r.H.length&&(yearly(r,d0)||yearly(r,d1))),shut=all||timed&&[d0,d1].some(d=>holds(S.join(';'),d));
 if(all)hrs.length=0; // fermée toute la journée : les heures n'apportent rien
 return{s:shut?'shut':!R.length||R.includes(null)?'maybe':'open',hrs};
}
// fermeture datée (travaux) déjà terminée le jour du départ : elle ne concerne plus personne
const expired=(cond,d)=>{const R=split(cond).map(rule);return R.length>0&&R.every(r=>r&&r.Y.some(y=>y[1]<d))};
// une condition OpenStreetMap en phrases : [« Fermée de novembre à avril. », « Fermée la nuit : 19:30-06:00 en mai. »]
function say(cond,tx,loc){
 const and=L=>new Intl.ListFormat(loc,{type:'conjunction'}).format(L),fr=s=>/^fr/.test(loc)?s.replace(/\bde (?=[aeiouéh])/g,'d’'):s;
 const mo=i=>new Date(2001,i,1).toLocaleString(loc,{month:'long'}),dy=(i,d)=>new Date(2001,d?i:i+1,d||0).toLocaleDateString(loc,{day:'numeric',month:'long'}),full=d=>d.toLocaleDateString(loc,{day:'numeric',month:'long',year:'numeric'});
 const span=({a,b})=>a[1]||b[1]?a[0]===b[0]&&a[1]===b[1]?tx('le {a}',{a:dy(...a)}):tx('du {a} au {b}',{a:dy(a[0],a[1]||1),b:dy(...b)}):a[0]===b[0]?tx('en {a}',{a:mo(a[0])}):fr(tx('de {a} à {b}',{a:mo(a[0]),b:mo(b[0])}));
 const all=[],hrs=new Map(),odd=[];let sea=false;
 for(const s of new Set(split(cond))){
  if(s==='?'){sea=true;continue}
  const r=rule(s);if(!r){odd.push(s.replace(/\b[A-Z][a-z]{2}\b/g,m=>{const i=MON.indexOf(m.toLowerCase());return i<0?m:new Date(2001,i,1).toLocaleString(loc,{month:'short'}).replace(/\.$/,'')}));continue}
  const w=[...r.Y.map(([a,b])=>tx('du {a} au {b}',{a:full(a),b:full(b)})),...r.M.map(span)];
  if(!r.H.length)all.push(...w);else for(const h of r.H){const k=h.join('-');(hrs.get(k)||hrs.set(k,[]).get(k)).push(...w)}}
 const o=[],sep=/^fr/.test(loc)?' ; ':'; ';if(all.length)o.push(tx('Fermée {x}.',{x:and(all)}));
 const min=t=>+t.replace(':',''),H=[...hrs],put=(t,L)=>L.length&&o.push(tx(t,{x:L.map(([k,w])=>k+(w.length?' '+and(w):'')).join(sep)}));
 const night=([k])=>{const[a,b]=k.split('-').map(min);return a>b};
 put('Fermée la nuit : {x}.',H.filter(night));put('Fermée à certaines heures : {x}.',H.filter(x=>!night(x)));
 if(sea)o.push(tx('Fermeture saisonnière, dates inconnues.'));
 if(odd.length)o.push(tx('Fermeture sous condition : {x}.',{x:odd.join(sep)}));
 return o;
}
// avertissements regroupés : le même (même genre, même condition) qui reprend un peu plus loin ne fait qu'un.
// Fermetures : 10 km au plus entre deux morceaux ; le reste : 2 km, frontières comprises (la carte y compte souvent plusieurs passages). L'autonomie reste telle quelle.
// Entrée triée ou non : {k,m0,m1,label,raw,cond} ; sortie : m0, m1, n morceaux, len = longueur réellement signalée, parts, names
const NEAR={closed:10000,fuel:-1};
function group(items){
 const out=[],open=new Map();
 for(const x of[...items].sort((a,b)=>a.m0-b.m0)){
  const id=x.k+'|'+(x.k==='closed'?x.raw??x.cond:''),max=NEAR[x.k]??2000;let g=open.get(id);
  if(g&&max>=0&&x.m0-g.m1<=max){g.len+=Math.max(0,x.m1-Math.max(x.m0,g.m1));g.m1=Math.max(g.m1,x.m1);g.n++;g.parts.push(x)}
  else{g={...x,n:1,len:x.m1-x.m0,parts:[x],names:[]};open.set(id,g);out.push(g)}
  if(x.label&&!g.names.includes(x.label)){g.names.push(x.label);g.label=g.names.length>3?g.names.slice(0,3).join(', ')+'…':g.names.join(', ')}}
 return out;
}
// col élevé en saison froide (novembre à mai) : à vérifier, même si la carte ne signale rien
const winterPass=(ele,d)=>ele>=HIGH&&(d.getMonth()>=10||d.getMonth()<=4);

// points de passage pour la météo : un tous les 10 km au moins, départ et arrivée compris
const spots=(tot,n=NPTS)=>{const k=Math.max(1,Math.min(n-1,Math.ceil(tot/10000)));return Array.from({length:k+1},(_,i)=>tot*i/k)};
const day=d=>d.toISOString().slice(0,10);
// adresse de la demande : P = [{lon,lat,t:Date}], positions arrondies à environ 1 km
function url(P){
 const T=P.map(p=>+p.t),q=f=>P.map(p=>p[f].toFixed(2)).join(',');
 return'https://api.open-meteo.com/v1/forecast?latitude='+q('lat')+'&longitude='+q('lon')+'&hourly=temperature_2m,precipitation,precipitation_probability,weather_code,wind_gusts_10m&timeformat=unixtime&timezone=GMT&start_date='+day(new Date(Math.min(...T)))+'&end_date='+day(new Date(Math.max(...T)));
}
// ce qui compte à moto, du plus grave au moins grave ; un seul motif par point
function risk(x){
 if(x.temp==null||x.code==null)return'none';
 if(x.code>=95)return'storm';
 if([71,73,75,77,85,86].includes(x.code))return'snow';
 if([56,57,66,67].includes(x.code)||x.temp<=2&&x.rain>=.1)return'ice';
 if(x.rain>=.3&&(x.prob==null||x.prob>=40))return'rain';
 if(x.gust>=60)return'wind';
 if(x.temp<=2)return'cold';
 if(x.code===45||x.code===48)return'fog';
 if(x.temp>=36)return'hot';
 return null;
}
const BAD=new Set(['storm','snow','ice']);
// réponse du service vers des tronçons : [{k, m0, m1, t0, t1, v}] et l'écart de température
function read(P,data){
 const D=Array.isArray(data)?data:[data];if(D.length!==P.length)throw new Error('météo : réponse incomplète');
 const X=P.map((p,i)=>{const h=D[i].hourly,j=h.time.findLastIndex(t=>t*1000<=+p.t),g=f=>j<0?null:h[f][j];
  return{m:p.m,t:p.t,temp:g('temperature_2m'),rain:g('precipitation'),prob:g('precipitation_probability'),code:g('weather_code'),gust:g('wind_gusts_10m')}}).map(x=>({...x,k:risk(x)}));
 const L=[];
 X.forEach((x,i)=>{if(!x.k||x.k==='none')return;const p=L[L.length-1],v=x.k==='wind'?x.gust:x.k==='rain'?x.rain:x.temp;
  if(p&&p.k===x.k&&p.i===i-1){p.i=i;p.m1=x.m;p.t1=x.t;p.v=x.k==='cold'||x.k==='ice'?Math.min(p.v,v):Math.max(p.v,v)}else L.push({k:x.k,i,m0:x.m,m1:x.m,t0:x.t,t1:x.t,v})});
 const T=X.map(x=>x.temp).filter(x=>x!=null);
 return{list:L,min:T.length?Math.round(Math.min(...T)):null,max:T.length?Math.round(Math.max(...T)):null,miss:X.filter(x=>x.k==='none').length};
}
// lever et coucher du soleil (minutes locales, à quelques minutes près) ; null aux latitudes sans lever ou coucher
function sun(lat,lon,d){
 const rad=x=>x*Math.PI/180,n=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,0))/864e5),g=2*Math.PI/365*(n-1),
  eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),
  de=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),
  c=Math.cos(rad(90.833))/(Math.cos(rad(lat))*Math.cos(de))-Math.tan(rad(lat))*Math.tan(de);if(Math.abs(c)>1)return null;
 const h=Math.acos(c)*180/Math.PI,noon=720-4*lon-eq-new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTimezoneOffset();return{rise:noon-4*h,set:noon+4*h};
}
// fin d'une journée de route, x = {m0,m1,lat,lon,dep:Date,arr:Date,at:m=>Date}, et le soleil ; null si le soleil ne se couche pas
// night : arrivée de nuit ; from : mètre où la nuit tombe ; go : dernier départ pour arriver de jour, absent s'il faudrait partir avant le lever
function dusk(x){
 const t=(d,mn)=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,Math.round(mn)),su=d=>sun(x.lat,x.lon,d);
 let d=x.arr,s=su(d);if(!s)return null;
 const early=x.arr<t(d,s.rise);if(early){d=new Date(d.getFullYear(),d.getMonth(),d.getDate()-1,12);s=su(d);if(!s)return null}
 const set=t(d,s.set);if(x.arr<=set)return{night:false,set};
 let a=x.m0,b=x.m1;if(x.dep<set)for(let i=0;i<40;i++){const m=(a+b)/2;if(x.at(m)<set)a=m;else b=m}else b=a;
 const go=new Date(Math.floor((x.dep-(x.arr-set))/3e5)*3e5),r=su(go);
 return{night:true,set,from:b,go:r&&go.getDate()===x.dep.getDate()&&go>=t(go,r.rise)?go:null};
}
// stations où s'arrêter : départ avec le plein, un arrêt avant chaque limite (lim, en mètres).
// Pour chaque plein, on remonte le tracé depuis la limite ; le coût additionne le détour et 10 % du chemin perdu à s'arrêter plus tôt :
// une station au bord de la route passe donc devant une station plus lointaine à l'écart.
// find(a,b) : stations [{m,off}] le long du tracé entre deux distances ; check(x) : vrai détour en mètres (null si inconnu) ; fix : pleins déjà posés par le motard
// Sans station avant la limite, on cherche dans la réserve (late) ; sinon le tronçon est rendu dans miss.
const PAS=15000;
async function refuel({tot,lim,fix=[],find,check=async()=>null}){
 const list=[],miss=[];let at=0;
 const best=async(lo,top)=>{
  const L=[],seen=new Map(),est=x=>seen.has(x)?seen.get(x):x.off*2.6,cost=x=>est(x)+.1*(top-x.m);let n=0;
  for(let b=top;b>lo;b-=PAS){
   const a=Math.max(lo,b-PAS);L.push(...await find(a,b));
   while(L.length){
    const x=L.reduce((u,v)=>cost(v)<cost(u)?v:u);if(cost(x)>.1*(top-a)&&a>lo)break;
    if(seen.has(x))return{...x,extra:seen.get(x)};if(n>=6)return{...x,extra:null};
    const d=await check(x);n++;if(d==null)return{...x,extra:null};seen.set(x,d);if(x.m+d/2>top+500||x.m-d/2<=lo)L.splice(L.indexOf(x),1); // le crochet ferait dépasser la limite, ou mangerait tout ce que le plein fait gagner
   }
  }
  return null};
 for(const end of[...[...fix].sort((a,b)=>a-b),tot]){
  while(end-at>lim+500&&list.length<40){
   const top=at+lim,far=Math.min(end,at+lim*1.25);let x=await best(at+Math.min(5000,lim*.1),top);
   if(!x){const L=(await find(top,far)).sort((a,b)=>a.off-b.off);if(L[0])x={...L[0],late:1}}
   if(!x){miss.push([at,far]);break}
   list.push(x);at=Math.max(at+1000,x.m-(x.extra||0)/2)}
  at=end}
 return{list,miss};
}
root.Depart={say,during,expired,group,refuel,holds,winterPass,spots,url,risk,read,sun,dusk,BAD,DAYS};
})(typeof window!=='undefined'?window:globalThis);
