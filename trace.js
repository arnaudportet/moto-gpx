// GPX importés dans Bikap GPX : nettoyage de la trace, puis report des indications de virage sur cette trace.
// Règle : on suit toujours la route du fichier. La carte ne sert qu'à poser le trait sur la chaussée et à nommer les carrefours ;
// là où elle ne connaît pas le chemin, la trace du fichier reste telle quelle, sans indication.
// Ce fichier ne touche ni à la page ni au réseau : il se teste avec Node.
(root=>{
const R=6371008.8,rad=d=>d*Math.PI/180;
const hav=(a,b)=>{const dl=rad(b[1]-a[1]),dn=rad(b[0]-a[0]),h=Math.sin(dl/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const brg=(a,b)=>{const y=Math.sin(rad(b[0]-a[0]))*Math.cos(rad(b[1])),x=Math.cos(rad(a[1]))*Math.sin(rad(b[1]))-Math.sin(rad(a[1]))*Math.cos(rad(b[1]))*Math.cos(rad(b[0]-a[0]));return Math.atan2(y,x)*180/Math.PI};
const turn=(a,b)=>((b-a)%360+540)%360-180;
const cumul=P=>{const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+hav(P[i-1],P[i]));return c};
// projection de p sur le segment A-B : point, distance, position de 0 à 1
const onSeg=(p,A,B)=>{const k=Math.cos(rad(p[1])),ax=(A[0]-p[0])*k,ay=A[1]-p[1],dx=(B[0]-A[0])*k,dy=B[1]-A[1],L=dx*dx+dy*dy,f=L?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/L)):0,q=[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f];return{q,f,d:hav(p,q)}};

const JUMP=70;       // m/s : plus vite que cela entre deux points, le GPS a sauté
const STEP=15;       // m : écart gardé entre deux points d'un enregistrement
const STILL=30;      // m : on n'a pas bougé
const LINK=2000;     // m : deux tracés qui se suivent d'aussi près forment un seul parcours
const TOL=30;        // m : écart admis entre la trace et la route de la carte
const PART=150000,PARTMAX=180000,PARTPTS=6000; // longueur et points d'une demande au service de cartes (200 km au plus)

// plusieurs tracés dans le fichier : on garde le plus long et ceux qui le prolongent (un par jour, par exemple)
// T : liste de tracés, chacun une liste de points {p:[lon,lat], t:ms ou null}
function chain(T){
 T=T.filter(t=>t.length>1);if(T.length<2)return{pts:T[0]||[],left:0};
 const len=T.map(t=>cumul(t.map(x=>x.p)).pop());let a=len.indexOf(Math.max(...len)),b=a;
 while(b+1<T.length&&hav(T[b][T[b].length-1].p,T[b+1][0].p)<=LINK)b++;
 while(a>0&&hav(T[a-1][T[a-1].length-1].p,T[a][0].p)<=LINK)a--;
 return{pts:T.slice(a,b+1).flat(),left:T.length-(b-a+1)};
}
// points illisibles ou répétés, sauts du GPS, pelotes laissées pendant un arrêt
function clean(pts){
 let P=pts.filter(x=>x.p.every(Number.isFinite)&&Math.abs(x.p[1])<=90&&Math.abs(x.p[0])<=180&&(x.p[0]||x.p[1]));
 P=P.filter((x,i)=>!i||x.p[0]!==P[i-1].p[0]||x.p[1]!==P[i-1].p[1]||i===P.length-1);
 // saut : le point est trop loin, trop vite, alors que le suivant est revenu. Sans horodatage, on ne touche à rien : ce peut être un vrai aller-retour
 let jumps=0;const v=(a,b)=>a.t&&b.t&&b.t>a.t?hav(a.p,b.p)/((b.t-a.t)/1000):0,A=[];
 for(let i=0;i<P.length;i++){const a=A[A.length-1],x=P[i];
  if(a&&v(a,x)>JUMP&&hav(a.p,x.p)>80){let k=i+1;while(k<P.length&&k<i+20&&v(a,P[k])>JUMP)k++;if(k<P.length&&k<i+20){jumps+=k-i;i=k-1;continue}}
  A.push(x)}
 // arrêt : la trace piétine au même endroit. Un lacet ou un rond-point est bien plus court que 200 m dans ce rayon
 let stops=0;const O=[];
 for(let i=0;i<A.length;i++){O.push(A[i]);let k=i,L=0;while(k+1<A.length&&hav(A[i].p,A[k+1].p)<=STILL){L+=hav(A[k].p,A[k+1].p);k++}
  const s=A[i].t&&A[k].t?(A[k].t-A[i].t)/1000:0;
  if(k-i>=4&&(s>=60||L>=250)){stops++;i=k}}
 // enregistrement seconde par seconde : un point tous les 15 m suffit, et l'imprécision du GPS pèse moins
 const Q=O.filter(x=>x.t).length<O.length/2?O:O.reduce((a,x,i)=>{if(!i||i===O.length-1||hav(a[a.length-1].p,x.p)>=STEP)a.push(x);return a},[]);
 return{pts:Q.map(x=>x.p),jumps,stops};
}
// trous : la trace s'interrompt et reprend plus loin (enregistrement coupé). Une trace aux points espacés n'a pas de trou
function holes(P){
 const d=[];for(let i=1;i<P.length;i++)d.push(hav(P[i-1],P[i]));if(d.length<20)return[];
 const m=[...d].sort((a,b)=>a-b)[Math.floor(d.length*.9)],lim=Math.max(1000,20*m);
 return d.map((x,i)=>x>lim?i:-1).filter(i=>i>=0);
}
// découpe en demandes, en ligne droite plutôt qu'à un carrefour
function parts(P){
 const c=cumul(P),n=P.length-1,out=[0];let a=0;
 while(c[n]-c[a]>PARTMAX||n-a>PARTPTS){
  let best=-1,bd=1e9;
  for(let i=a+1;i<n&&c[i]-c[a]<=PARTMAX&&i-a<=PARTPTS;i++){if(c[i]-c[a]<PART&&i-a<PARTPTS*.8)continue;
   let x=i,y=i;while(x>a&&c[i]-c[x]<60)x--;while(y<n&&c[y]-c[i]<60)y++;
   const t=Math.abs(turn(brg(P[x],P[i]),brg(P[i],P[y])));if(t<bd){bd=t;best=i}}
  // aucun point convenable (très longue ligne droite) : on passe au point suivant
  a=best>0?best:a+1;out.push(a);
 }
 if(out[out.length-1]!==n)out.push(n);return out;
}
// P : trace nettoyée. pieces : morceaux de route reconnus, dans l'ordre : {pts, mans:[{i,...}]}, i dans pts
// Rend la trace posée sur la route là où les deux concordent, les indications, at[i] = nouvel index du point i de P,
// share = part reconnue (0 à 1), off = mètres sans indication, sans compter les écarts de moins de 300 m
function lay(P,pieces){
 const S=[],M=[],br=[];
 for(const x of pieces){if(!x.pts||x.pts.length<2)continue;const o=S.length;if(o)br.push(o);x.pts.forEach(p=>S.push(p));x.mans.forEach(m=>M.push({...m,i:m.i+o}))}
 const at=new Array(P.length),out=[],map=new Map();let on=0,off=0,run=0;const miss=ch=>{run+=ch};const hit=()=>{if(run>=300)off+=run;run=0};
 if(S.length<2)return{pts:P,mans:[],at:P.map((_,i)=>i),share:0,off:cumul(P).pop()};
 const C=cumul(S),cp=cumul(P);
 // position de chaque point de la trace sur la route reconnue, toujours en avançant
 const H=new Array(P.length).fill(null);let j=0,s=0,last=0;
 for(let i=0;i<P.length;i++){
  const go=cp[i]-cp[last],lim=s+go*2.5+250;let b=null;
  for(let k=j;k<S.length-1&&C[k]<=lim;k++){const x=onSeg(P[i],S[k],S[k+1]);x.s=C[k]+x.f*(C[k+1]-C[k]);if(x.s<s){x.s=s;x.q=null;const w=Math.min(k,S.length-2),f=C[w+1]>C[w]?(s-C[w])/(C[w+1]-C[w]):0;x.q=[S[w][0]+(S[w+1][0]-S[w][0])*f,S[w][1]+(S[w+1][1]-S[w][1])*f];x.d=hav(P[i],x.q)}
   x.k=k;x.c=x.d+.05*Math.abs(x.s-s-go);if(x.d<=TOL&&(!b||x.c<b.c))b=x}
  if(b){H[i]=b;j=b.k;s=b.s;last=i}
 }
 const put=p=>{const l=out[out.length-1];if(!l||l[0]!==p[0]||l[1]!==p[1])out.push(p);return out.length-1};
 for(let i=0;i<P.length;i++){
  const a=H[i],b=H[i+1];
  if(!at[i]&&at[i]!==0)at[i]=put(a?a.q:P[i]);
  if(!a||!b){if(i<P.length-1)miss(cp[i+1]-cp[i]);continue}
  // entre deux points reconnus : la route de la carte, si elle ne s'éloigne pas de la trace
  const ch=cp[i+1]-cp[i],ln=b.s-a.s,far=TOL+10+ch/2;let ok=ln<=3*ch+80;
  for(let k=a.k+1;ok&&k<=b.k;k++)if(onSeg(S[k],P[i],P[i+1]).d>far)ok=false;
  if(!ok){at[i+1]=put(b.q);miss(ch);continue}
  on+=ch;hit();for(let k=a.k+1;k<=b.k;k++)map.set(k,put(S[k]));
  // le dernier point avant de quitter la route, ou l'arrivée
  at[i+1]=i+2>=P.length||!H[i+2]?put(b.q):out.length-1;
 }
 hit();
 const mans=M.filter(m=>map.has(m.i)).map(m=>({...m,i:map.get(m.i)}));
 // la reconnaissance s'interrompt à un demi-tour : l'indication vient alors de la trace elle-même
 for(const k of br){if(!map.has(k)||!map.has(k-1)||hav(S[k-1],S[k])>60)continue;
  let x=k-1,y=k;while(x>0&&C[k-1]-C[x]<30)x--;while(y<S.length-1&&C[y]-C[k]<30)y++;
  const t=turn(brg(S[x],S[k-1]),brg(S[k],S[y]));if(Math.abs(t)<40)continue;
  mans.push({i:map.get(k),type:Math.abs(t)>=150?13:t>0?10:15})}
 mans.sort((a,b)=>a.i-b.i);
 return{pts:out,mans,at,share:cp[P.length-1]?on/cp[P.length-1]:0,off};
}
// distance de p au tracé P, autour du point i
const dist=(P,i,p)=>Math.min(hav(P[i],p),i?onSeg(p,P[i-1],P[i]).d:1e9,i<P.length-1?onSeg(p,P[i],P[i+1]).d:1e9);
// étape retirée d'un tracé retouché : quel bout de P, entre les étapes voisines a et b et autour du point c, est à remplacer par le tracé d'origine O ?
// Rend {i,j,oi,oj} (P[i..j] devient O[oi..oj]), {i,j} seuls si une étape voisine est hors du tracé d'origine, ou null si rien n'a été retouché
function back(P,a,b,c,O){
 const key=p=>p[0]+','+p[1],M=new Map();O.forEach((p,i)=>{const k=key(p);M.has(k)?M.get(k).push(i):M.set(k,[i])});
 const at=i=>M.get(key(P[i]))||[],eq=(i,o)=>o>=0&&o<O.length&&P[i][0]===O[o][0]&&P[i][1]===O[o][1];
 // une voisine peut être au bout d'un autre crochet : on part de là où il a rejoint le tracé
 let s=a,e=b;while(s<=c&&!at(s).length)s++;while(e>=c&&!at(e).length)e--;
 let A=null,B=null;
 if(s<=c)for(const o of at(s)){let n=0;while(s+n<e&&eq(s+n+1,o+n+1))n++;if(!A||s+n>A.i)A={i:s+n,o:o+n}}
 if(A&&A.i>=e&&e>=c)return null;
 if(e>=c)for(const o of at(e)){if(A&&o<=A.o)continue;let n=0;while(e-n>(A?A.i:a)+1&&o-n>(A?A.o:0)+1&&eq(e-n-1,o-n-1))n++;if(!B||e-n<B.i)B={i:e-n,o:o-n}}
 if(A&&B)return{i:A.i,j:B.i,oi:A.o,oj:B.o};
 // aucun point commun : le tracé a été reposé sur la route entre-temps, on se repère à la distance
 const near=(p,from)=>{let k=-1,d=TOL;for(let i=from;i<O.length;i++){const h=hav(O[i],p);if(h<d){d=h;k=i}}return k};
 const oi=A?A.o:near(P[a],0),oj=B?B.o:oi<0?-1:near(P[b],oi+1);
 if(oi>=0&&oj>oi)return{i:A?A.i:a,j:B?B.i:b,oi,oj,near:1};
 return{i:A?A.i:a,j:B?B.i:b};
}
root.Trace={chain,clean,holes,parts,lay,cumul,hav,dist,back,TOL};
})(globalThis);
