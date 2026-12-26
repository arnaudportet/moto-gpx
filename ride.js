// Mode conduite de Bikap GPX : suit la position sur le tracé choisi et annonce la prochaine manœuvre.
// Le parcours préparé n'est jamais modifié : en cas d'écart, un chemin de retour est calculé par l'app et cousu devant ce qui reste à faire (Ride.join). Le cœur (Ride.core, Ride.sim) ne touche ni à la page ni à la carte : il se teste avec Node et resservira ailleurs.
(root=>{
const R=6371008.8,rad=d=>d*Math.PI/180;
const hav=(a,b)=>{const dl=rad(b[1]-a[1]),dn=rad(b[0]-a[0]),h=Math.sin(dl/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const bearing=(a,b)=>{const y=Math.sin(rad(b[0]-a[0]))*Math.cos(rad(b[1])),x=Math.cos(rad(a[1]))*Math.sin(rad(b[1]))-Math.sin(rad(a[1]))*Math.cos(rad(b[1]))*Math.cos(rad(b[0]-a[0]));return(Math.atan2(y,x)*180/Math.PI+360)%360};
const dAng=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

const NEAR=35;     // m : on est sur la route du parcours
const OFF=60;      // m : au-delà (et au-delà de l'imprécision du GPS), on est peut-être sorti
const CONFIRM=4;   // s : durée à tenir avant d'annoncer une sortie ou un sens inverse
const BADACC=100;  // m : position trop imprécise pour conclure

// pts : [lon,lat][] ; cues : [{m,...}] triés, m = distance depuis le départ (la dernière est l'arrivée) ; dur : durée en secondes
// from : distance déjà parcourue, quand on reprend un parcours en route
function core({pts,cues,dur,from=null}){
 const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+hav(pts[i-1],pts[i]));
 const tot=cum[cum.length-1];
 const idx=m=>{let a=0,b=cum.length-1;while(a<b){const k=(a+b+1)>>1;if(cum[k]<=m)a=k;else b=k-1}return Math.min(a,pts.length-2)};
 const at=m=>{m=clamp(m,0,tot);const i=idx(m),l=cum[i+1]-cum[i],f=l?(m-cum[i])/l:0,A=pts[i],B=pts[i+1];return[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f]};
 const dirAt=m=>bearing(at(clamp(m-8,0,tot)),at(clamp(m+22,0,tot)));
 // point du segment i le plus proche de p
 const onSeg=(p,i)=>{const A=pts[i],B=pts[i+1],k=Math.cos(rad(p[1])),ax=(A[0]-p[0])*k,ay=A[1]-p[1],dx=(B[0]-A[0])*k,dy=B[1]-A[1],L=dx*dx+dy*dy,f=L?clamp(-(ax*dx+ay*dy)/L,0,1):0,q=[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f];return{d:hav(p,q),m:cum[i]+(cum[i+1]-cum[i])*f,q}};
 // meilleure projection entre deux distances ; expect et head départagent deux passages voisins (lacets, route prise deux fois)
 function proj(p,m0,m1,expect,head){
  let best=null;
  for(let i=idx(Math.max(0,m0));i<pts.length-1&&cum[i]<=m1;i++){
   const x=onSeg(p,i);if(best&&x.d>best.cost)continue;
   x.cost=x.d+(expect==null?0:.05*Math.abs(x.m-expect))+(head!=null&&dAng(head,dirAt(x.m))>100?40:0);
   if(!best||x.cost<best.cost-.5)best=x;
  }
  return best;
 }
 let prog=from,last=null,offT=null,off=false,wrongT=null,wrong=false,done=false;const said=new Set();
 function update(fix){
  const p=[fix.lon,fix.lat],v=Math.max(0,fix.speed||0),dt=last?clamp((fix.t-last.t)/1000,0,60):0,weak=fix.acc>BADACC;
  const head=v>1.5&&fix.heading!=null&&isFinite(fix.heading)?fix.heading:null;
  let x=null;const lim=Math.max(OFF,Math.min(BADACC,(fix.acc||0)*1.5));
  if(prog!=null){const e=prog+(off?0:v*dt);x=proj(p,prog-200,prog+Math.max(300,v*dt*2+150),e,head)}
  // perdu, ou premier point : on cherche d'abord dans ce qui reste à faire, puis partout ; à égalité, le passage le plus tôt
  if(!x||x.d>lim){let g=prog==null?null:proj(p,prog,tot,null,head);if(!g||g.d>NEAR)g=proj(p,0,tot,null,head);if(prog==null||(g.d<=NEAR&&(off||x.d>lim*2)))x=g;else if(off)x=g}
  const first=prog==null,isOff=x.d>lim;
  if(!weak){
   if(isOff){if(offT==null)offT=fix.t;if(first||fix.t-offT>=CONFIRM*1000)off=true}
   else{offT=null;if(!off||x.d<=NEAR)off=false}
  }
  if(!off&&!isOff)prog=x.m;else if(first)prog=null;
  const m=prog==null?x.m:prog,dir=dirAt(m);
  if(!off&&!isOff&&head!=null&&v>3&&dAng(head,dir)>130){if(wrongT==null)wrongT=fix.t;if(fix.t-wrongT>=CONFIRM*1000)wrong=true}else{wrongT=null;wrong=false}
  last=fix;
  const left=tot-m;if(!off&&!first&&left<40)done=true;
  let k=cues.findIndex(c=>c.m>m+5);if(k<0)k=cues.length-1;
  const cue=cues[k],dist=Math.max(0,cue.m-m),after=cues[k+1]||null;
  return{m,left,time:dur*left/tot,off,weak,wrong,done,away:x.d,back:x.q,toBack:bearing(p,x.q),pos:!off&&!isOff?x.q:p,head:!off&&!isOff?(head!=null&&dAng(head,dir)>60?head:dir):head,speed:v,k,cue,dist,after,gap:after?after.m-cue.m:null};
 }
 // annonce à dire maintenant pour la prochaine manœuvre : d'abord de loin, puis juste avant ; jamais deux fois la même
 function speak(s){
  if(s.off||s.weak||s.wrong||!s.cue)return null;
  const near=clamp(s.speed*6,45,180),far=clamp(s.speed*28,300,1000),a='n'+s.k,b='f'+s.k;
  if(s.dist<=near){if(said.has(a))return null;said.add(a);said.add(b);return{when:'near',cue:s.cue,then:s.after&&s.gap<=200?s.after:null}}
  if(s.dist<=far&&s.dist>=200&&s.dist>near*1.6&&!said.has(b)){said.add(b);return{when:'far',cue:s.cue,dist:s.dist}}
  return null;
 }
 // point du tracé le plus proche de p entre deux distances : {m, d, q}
 const near=(p,m0,m1)=>proj(p,m0,m1,null,null);
 return{update,speak,at,dirAt,near,idx,tot};
}

// où reprendre le parcours après un écart. path : cœur du parcours préparé ; prog : dernière distance atteinte (null : jamais rejoint) ;
// stop : distance du prochain arrêt, qu'on ne saute jamais ; n : essais déjà faits, on vise plus loin à chaque fois
function target(path,p,prog,stop,n=0){
 const near=path.near(p,prog||0,prog==null?path.tot:Math.max(prog,stop));
 // pas encore parti : si le départ est à peu près aussi proche que le reste, on commence par lui (boucle)
 if(prog==null&&hav(p,path.at(0))<near.d+1500)return 0;
 return Math.min(prog==null?path.tot:stop,near.m+Math.min(5000,400*2**n));
}
// coud un chemin de retour (conn) devant la fin du parcours, à partir de la distance m
function join(plan,path,conn,m){
 const L=core({pts:conn.pts,cues:[],dur:conn.dur}).tot,i=path.idx(m),J=path.at(m),pts=conn.pts.concat([J],plan.pts.slice(i+1)),gap=hav(conn.pts[conn.pts.length-1],J),off=L+gap-m;
 const cues=conn.cues.filter(c=>c.m<L-15);
 // virage au point de jonction : aucun des deux calculs ne l'annonce
 const a=bearing(conn.pts[Math.max(0,conn.pts.length-2)],conn.pts[conn.pts.length-1]),rel=((path.dirAt(m)-a)%360+540)%360-180;
 if(Math.abs(rel)>40&&L>30&&m<path.tot-30)cues.push({k:'man',m:L+gap,type:Math.abs(rel)>150?12:rel>0?10:15,rel});
 for(const c of plan.cues)if(c.m>m+5||c.last||c.k==='wp'&&c.m>=m-5&&m>0)cues.push({...c,m:Math.max(c.m,m)+off});
 return{pts,cues,dur:conn.dur+plan.dur*(path.tot-m)/path.tot,L:L+gap,m};
}

// trajet simulé : une position par seconde le long du tracé, à la vitesse moyenne du parcours et plus lentement dans les virages
function sim({pts,cues,dur}){
 const c=core({pts,cues,dur}),avg=c.tot/Math.max(1,dur);let m=0,v=0;
 return(t,dt=1)=>{const turn=dAng(c.dirAt(m),c.dirAt(m+40)),goal=clamp(avg*1.15,4,33)*(turn>60?.45:turn>25?.7:1);v+=clamp(goal-v,-4*dt,2.5*dt);m=Math.min(c.tot,m+v*dt);const p=c.at(m);return{lon:p[0],lat:p[1],speed:m>=c.tot?0:v,heading:c.dirAt(m),acc:5,t,m}};
}

// flèche de position : posée à plat sur la carte, en couches empilées, donc son épaisseur reste juste quand la carte s'incline ou tourne.
// Tracé propre à Bikap GPX : deux facettes, anneau ouvert vers l'arrière ; trois couleurs au choix de l'utilisateur.
const ARROWS={
 lime:{left:'#D0DB5E',right:'#9FAD33',side:'#5E6A1B',edge:'#1d2a36',ring:'#FFFFFF'},
 blue:{left:'#79AFE3',right:'#3376BC',side:'#163F70',edge:'#FFFFFF',ring:'#FFFFFF'},
 orange:{left:'#FAB340',right:'#DD6C1C',side:'#8F3C0F',edge:'#FFFFFF',ring:'#FFF3E2'},
};
function arrow(k){
 const c=ARROWS[k]||ARROWS.lime;
 const body='M48 21L73 70Q75 75 70 73L48 63L26 73Q21 75 23 70Z',arc='M27.5 84.5A42 42 0 1 1 68.5 84.5';
 const lay=(z,x)=>`<svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" style="transform:translateZ(${z}px)">${x}</svg>`;
 const p=(d,col,w,f='none')=>`<path d="${d}" fill="${f}" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
 // anneau translucide : la carte et le tracé restent lisibles dessous
 let o=lay(0,p(arc,'#1d2a3659',9.5)+p(body,'#1d2a3650',12,'#1d2a3650'))+lay(2,p(arc,c.ring+'99',5.5));
 for(const z of[4,5.5,7,8.5,10])o+=lay(z,p(body,z<9?c.side:c.edge,z<9?6:7,c.side));
 return o+lay(11,`<path d="M48 21L23 70Q21 75 26 73L48 63Z" fill="${c.left}"/><path d="M48 21L73 70Q75 75 70 73L48 63Z" fill="${c.right}"/>`);
}
// taille de la flèche selon le zoom de la carte : petite de loin pour ne pas cacher la route, plus grande de près
const arrowScale=z=>clamp(.3+(z-10)*.045,.28,.58);
root.Ride={arrow,ARROWS,arrowScale,core,target,join,sim,hav,bearing,dAng};
})(typeof window!=='undefined'?window:globalThis);
