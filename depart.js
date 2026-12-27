// Contrôle avant départ de Bikap GPX : fermetures à la date du passage, cols en hiver, météo à l'heure du passage, arrivée de nuit.
// Ce fichier ne touche ni à la page ni à la carte : il se teste avec Node.
(root=>{
const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const HIGH=1500;      // m : au-dessus, un col peut être fermé en hiver sans que la carte le dise
const DAYS=15;        // jours de prévision disponibles après aujourd'hui
const NPTS=40;        // points météo au plus sur tout le parcours

// une condition OpenStreetMap (« Nov 15-Apr 30 », « 22:00-06:00 », « Nov-May ») est-elle vraie à cette date ?
// true, false, ou null quand on ne sait pas la lire : dans ce cas l'app dit « à vérifier », jamais « ouvert »
function holds(cond,d){
 const one=s=>{
  let r=true,found=false;const md=d.getMonth()*100+d.getDate(),mn=d.getHours()*60+d.getMinutes();
  s=s.replace(/\b([A-Z][a-z]{2})(?:\s+(\d{1,2})(?![\d:]))?(?:\s*-\s*(?:([A-Z][a-z]{2})(?:\s+(\d{1,2})(?![\d:]))?|(\d{1,2})(?![\d:])))?(?!\w)/g,(x,a,ad,b,bd,sd)=>{
   const i=MON.indexOf(a.toLowerCase()),j=b?MON.indexOf(b.toLowerCase()):i;if(i<0||j<0||sd&&!ad)return x;
   const from=i*100+(+ad||1),to=j*100+(+(bd||sd)||(b||!ad?31:+ad));found=true;
   if(!(from<=to?md>=from&&md<=to:md>=from||md<=to))r=false;return''});
  s=s.replace(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g,(x,a,b,c,e)=>{const f=+a*60+ +b,t=+c*60+ +e;found=true;if(!(f<=t?mn>=f&&mn<t:mn>=f||mn<t))r=false;return''});
  return!found||s.replace(/[\s:]/g,'')?null:r};
 const R=String(cond).split(';').map(s=>s.trim()).filter(Boolean).map(one);
 return R.includes(true)?true:!R.length||R.includes(null)?null:false;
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
root.Depart={refuel,holds,winterPass,spots,url,risk,read,sun,dusk,BAD,DAYS};
})(typeof window!=='undefined'?window:globalThis);
