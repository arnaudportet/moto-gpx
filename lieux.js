// Lieux utiles (stations, restaurants, points de vue…) de Bikap GPX, lus dans les tuiles du fond de carte OpenFreeMap (données OpenStreetMap).
// Rien d'autre à interroger : au zoom 14, ces tuiles contiennent déjà les lieux, avec leur nom mais sans horaires ni téléphone.
// Ce fichier ne touche ni à la page ni à la carte : il se teste avec Node.
(root=>{
const Z=14,N=2**Z,rad=d=>d*Math.PI/180;
const hav=(a,b)=>{const dl=rad(b[1]-a[1]),dn=rad(b[0]-a[0]),h=Math.sin(dl/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(dn/2)**2;return 2*6371008.8*Math.asin(Math.sqrt(h))};
const toTile=(lon,lat)=>[(lon+180)/360*N,(1-Math.asinh(Math.tan(rad(lat)))/Math.PI)/2*N];
const toLL=(x,y)=>[x/N*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/N)))*180/Math.PI];
const side=lat=>40075016.7*Math.cos(rad(lat))/N; // côté d'une tuile, en mètres

// catégories : ic = icône, c = couleur, sub = types OpenStreetMap, kind = rôle de l'arrêt une fois ajouté au parcours, ph = types pour la recherche de secours
const CATS={
 fuel:{t:'Carburant',ic:'gas-station',c:'#DDE58A',sub:['fuel'],kind:'fuel',ph:['amenity:fuel']},
 food:{t:'Restaurant',ic:'tools-kitchen-2',c:'#F2A65A',sub:['restaurant','fast_food'],kind:'pause',ph:['amenity:restaurant','amenity:fast_food']},
 view:{t:'Point de vue',ic:'binoculars',c:'#7EB0E2',sub:['viewpoint'],kind:'poi',ph:['tourism:viewpoint']},
 cafe:{t:'Café',ic:'coffee',c:'#F2A65A',sub:['cafe','bar','pub','biergarten','ice_cream'],kind:'pause',ph:['amenity:cafe','amenity:bar']},
 hotel:{t:'Hôtel',ic:'bed',c:'#B9A7E8',sub:['hotel','motel','guest_house','hostel'],kind:'night',ph:['tourism:hotel','tourism:guest_house','tourism:motel']},
 camp:{t:'Camping',ic:'tent',c:'#8FD19E',sub:['camp_site','caravan_site'],kind:'night',ph:['tourism:camp_site']},
 moto:{t:'Moto',ic:'motorbike',c:'#7EB0E2',sub:['motorcycle','motorcycle_repair'],kind:'poi',ph:['shop:motorcycle','shop:motorcycle_repair']},
 charge:{t:'Recharge',ic:'charging-pile',c:'#DDE58A',sub:['charging_station'],kind:'fuel',ph:['amenity:charging_station']},
 water:{t:'Eau potable',ic:'droplet',c:'#7FD6D6',sub:['drinking_water'],kind:'poi',ph:['amenity:drinking_water']},
 wc:{t:'Toilettes',ic:'toilet-paper',c:'#7FD6D6',sub:['toilets'],kind:'poi',ph:['amenity:toilets']},
 pharm:{t:'Pharmacie',ic:'pill',c:'#F08A80',sub:['pharmacy'],kind:'poi',ph:['amenity:pharmacy']},
 hosp:{t:'Hôpital',ic:'first-aid-kit',c:'#F08A80',sub:['hospital'],kind:'poi',ph:['amenity:hospital']},
 shop:{t:'Courses',ic:'shopping-cart',c:'#8FD19E',sub:['supermarket','convenience','bakery'],kind:'pause',ph:['shop:supermarket','shop:convenience','shop:bakery']},
 park:{t:'Parking',ic:'parking',c:'#B9A7E8',sub:['parking','motorcycle_parking'],kind:'poi',ph:['amenity:parking']},
 castle:{t:'Château',ic:'building-castle',c:'#8FD19E',sub:['castle'],kind:'poi',ph:['historic:castle']},
 pass:{t:'Col',ic:'mountain',c:'#7EB0E2',sub:['saddle'],kind:'col',ph:['mountain_pass','natural:saddle']},
};
const OF={};for(const k in CATS)for(const s of CATS[k].sub)OF[s]=k;

// lecture d'une tuile vectorielle (format Mapbox Vector Tile) : seulement les points des couches « poi » et « mountain_peak »
function reader(b){let p=0;const D=new TextDecoder(),V=new DataView(b.buffer,b.byteOffset,b.byteLength);
 const int=()=>{let r=0,m=1,x;do{x=b[p++];r+=(x&127)*m;m*=128}while(x>127);return r};
 return{
  each(end,f){while(p<end){const t=int(),w=t&7;if(w===2){const l=int(),e=p+l;f(t>>3,e);p=e}else if(w===0)f(t>>3,null,int());else if(w===5){f(t>>3,null,V.getFloat32(p,true));p+=4}else if(w===1){f(t>>3,null,V.getFloat64(p,true));p+=8}else throw new Error('tuile illisible')}},
  str:e=>D.decode(b.subarray(p,e)),ints(e){const o=[];while(p<e)o.push(int());return o},len:b.length};
}
const zig=n=>n%2?-(n+1)/2:n/2;
function parse(buf,x,y,lang){
 const r=reader(buf instanceof Uint8Array?buf:new Uint8Array(buf)),out=[];
 r.each(r.len,(f,e)=>{if(f!==3)return;
  let name='',ext=4096;const keys=[],vals=[],feats=[];
  r.each(e,(g,e2,v)=>{
   if(g===1)name=r.str(e2);else if(g===5)ext=v;else if(g===3)keys.push(r.str(e2));
   else if(g===4){let val='';r.each(e2,(h,e3,n)=>{val=h===1?r.str(e3):n});vals.push(val)}
   else if(g===2){const o={tags:[],geo:[]};r.each(e2,(h,e3)=>{if(h===2)o.tags=r.ints(e3);else if(h===4)o.geo=r.ints(e3)});feats.push(o)}
  });
  if(name!=='poi'&&name!=='mountain_peak')return;
  for(const o of feats){
   const P={};for(let i=0;i<o.tags.length;i+=2)P[keys[o.tags[i]]]=vals[o.tags[i+1]];
   const k=OF[name==='poi'?P.subclass:P.class];if(!k||o.geo.length<3)continue;
   const px=zig(o.geo[1]),py=zig(o.geo[2]);
   // hors de la tuile : le même lieu est aussi dans la tuile voisine
   if(px<0||py<0||px>=ext||py>=ext)continue;
   const[lon,lat]=toLL(x+px/ext,y+py/ext);out.push({k,lon,lat,name:String(P['name:'+lang]||P.name||'')});
  }
 });
 return out;
}

// lieux par tuile, gardés en mémoire ; get(url) rend le contenu d'une tuile ; base() rend l'adresse des tuiles du moment
function store({base,get,lang='fr',max=700,par=6}){
 const mem=new Map();let url=null;
 const tile=async key=>{
  if(mem.has(key)){const v=mem.get(key);mem.delete(key);mem.set(key,v);return v}
  if(!url){url=Promise.resolve(base());url.catch(()=>{url=null})}
  const u=await url,[x,y]=key.split('/').map(Number),p=(async()=>parse(await get(u.replace('{z}',Z).replace('{x}',x).replace('{y}',y)),x,y,lang))();
  mem.set(key,p);p.catch(()=>mem.delete(key));if(mem.size>max)mem.delete(mem.keys().next().value);return p;
 };
 // une tuile en échec n'arrête pas les autres ; si toutes échouent, on le dit
 async function load(keys){const L=[...keys],out=[];let i=0,bad=0;
  await Promise.all(Array.from({length:Math.min(par,L.length)},async()=>{while(i<L.length){const k=L[i++];try{out.push(...await tile(k))}catch(e){bad++}}}));
  if(L.length&&bad===L.length)throw new Error('tuiles indisponibles');return{list:out,bad}}
 // les plus proches de p pour chaque catégorie ; on élargit l'anneau de tuiles tant qu'une catégorie n'a pas assez de réponses sûres
 async function around(p,cats,{rings=3,want=1}={}){
  const[fx,fy]=toTile(...p),cx=Math.floor(fx),cy=Math.floor(fy),s=side(p[1]),edge=Math.min(fx-cx,cx+1-fx,fy-cy,cy+1-fy)*s;let all=[],res={},bad=0;
  for(let r=0;r<=rings;r++){
   const K=[];for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(Math.max(Math.abs(i),Math.abs(j))===r&&cy+j>=0&&cy+j<N)K.push(((cx+i+N)%N)+'/'+(cy+j));
   const d=await load(K);all=all.concat(d.list);bad+=d.bad;
   const safe=edge+r*s;let ok=true;
   for(const k of cats){res[k]=uniq(all.filter(x=>x.k===k).map(x=>({...x,d:hav(p,[x.lon,x.lat])})).sort((a,b)=>a.d-b.d));if(res[k].filter(x=>x.d<=safe).length<want)ok=false}
   if(ok)break;
  }
  res.bad=bad;return res;
 }
 // les lieux à moins de wide mètres d'un tracé, entre deux distances ; path : cœur du mode conduite (Ride.core)
 async function along(path,m0,m1,cats,{wide=1500}={}){
  const K=new Set(),a=Math.max(0,m0),b=Math.min(path.tot,m1);
  for(let m=a;;m=Math.min(b,m+400)){const q=path.at(m),[x,y]=toTile(...q),w=wide/side(q[1]);for(const i of[-w,0,w])for(const j of[-w,0,w])K.add(Math.floor(x+i)+'/'+Math.floor(y+j));if(m>=b)break}
  const d=await load(K),out=[];
  for(const x of d.list){if(!cats.includes(x.k))continue;const n=path.near([x.lon,x.lat],a,b);// avant le départ ou après l'arrivée : seulement s'il est tout près
   if(n&&n.d<=((n.m<5||n.m>path.tot-5)?400:wide)&&(!a||n.m>a))out.push({...x,m:n.m,off:n.d})}
  const res=uniq(out.sort((u,v)=>u.m-v.m));res.bad=d.bad;return res;
 }
 return{around,along,load};
}
// un même lieu est souvent dessiné deux fois (point et bâtiment) : même nom à moins de 120 m, ou sans nom à moins de 25 m
function uniq(L){const o=[];for(const x of L)if(!o.some(y=>y.k===x.k&&hav([x.lon,x.lat],[y.lon,y.lat])<(x.name&&x.name===y.name?120:!x.name||!y.name?25:0)))o.push(x);return o}
// détour aller-retour estimé à partir de la distance à vol d'oiseau (la route est environ 1,3 fois plus longue) ; 0 = sur la route
const detour=off=>off<60?0:Math.round(off*2.6/100)*100;
// le lieu à montrer, dans une liste rangée le long du parcours : le premier au bord de la route (moins de 500 m),
// sauf s'il faut rouler plus de 15 km de plus que pour le premier lieu un peu à l'écart
const BORD=500,PLUS=15000;
function best(L){const a=L[0],b=L.find(x=>x.off<=BORD);return b&&b.m-a.m<=PLUS?b:a}
root.Lieux={CATS,parse,store,uniq,detour,best,toTile,hav};
})(typeof window!=='undefined'?window:globalThis);
