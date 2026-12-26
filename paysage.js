
// Fond « Paysage » de Bikap GPX : le fond routier OpenFreeMap recoloré, avec relief ombré, cols et routes sinueuses surlignées.
// Le repérage des virages (Paysage.bends) ne touche ni à la page ni à la carte : il se teste avec Node.
(root=>{
const rad=d=>d*Math.PI/180;
const STEP=60;       // m : pas de rééchantillonnage, le même que la sinuosité des variantes
const HALF=10;       // pas de chaque côté : la sinuosité est mesurée sur une fenêtre d'environ 1,2 km
const MINLEN=600;    // m : en dessous, un simple carrefour passerait pour une route sinueuse
const MINBEND=300;   // m : morceau sinueux trop court pour être montré
const LEVELS=[220,420]; // ° de changement de cap par km : sinueuse, très sinueuse
const COL=['#F2B33D','#E4570F'];

// repère plat local : exact à mieux que 1 % sur la longueur d'une tuile, et bien plus rapide que la formule de la sphère
function resample(line){
 const kx=111320*Math.cos(rad(line[0][1])),ky=110574,out=[line[0]];let acc=0,a=line[0];
 for(let i=1;i<line.length;i++){
  const b=line[i];let d=Math.hypot((b[0]-a[0])*kx,(b[1]-a[1])*ky);
  while(acc+d>=STEP){const t=(STEP-acc)/d;a=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];out.push(a);d-=STEP-acc;acc=0}
  acc+=d;a=b;
 }
 return out;
}
// découpe une route en morceaux sinueux : [{l:1|2, pts}] ; les parties droites sont absentes
function bends(line){
 if(line.length<3)return[];
 const r=resample(line),n=r.length,len=(n-1)*STEP;if(len<MINLEN)return[];
 const kx=Math.cos(rad(line[0][1])),h=[],e=line[line.length-1];
 // grand rond-point ou bretelle en boucle : la ligne se referme sur elle-même
 if(len<1500&&Math.hypot((e[0]-line[0][0])*kx,e[1]-line[0][1])*111000<60)return[];
 for(let i=1;i<n;i++)h.push(Math.atan2((r[i][0]-r[i-1][0])*kx,r[i][1]-r[i-1][1])*180/Math.PI);
 // sum[i] : changements de cap cumulés jusqu'au point i ; demi-tours et tremblements du tracé ignorés
 const sum=[0,0];
 for(let i=1;i<h.length;i++){let d=Math.abs(h[i]-h[i-1]);if(d>180)d=360-d;sum.push(sum[i]+(d>3&&d<150?d:0))}
 const lev=[];
 for(let i=0;i<n-1;i++){const a=Math.max(0,i-HALF),b=Math.min(n-1,i+HALF),v=(sum[b]-sum[a])/((b-a)*STEP/1000);lev.push(v>=LEVELS[1]?2:v>=LEVELS[0]?1:0)}
 const out=[];
 for(let i=0;i<lev.length;){let j=i;while(j<lev.length&&lev[j]===lev[i])j++;if(lev[i])out.push({l:lev[i],pts:r.slice(i,j+1)});i=j}
 // un court passage très sinueux compte avec ses voisins : seule la longueur totale d'une suite de virages est jugée
 return out.filter((x,i)=>{let a=i,b=i,m=x.pts.length-1;while(a>0&&out[a-1].pts[out[a-1].pts.length-1]===out[a].pts[0])m+=out[--a].pts.length-1;while(b<out.length-1&&out[b].pts[out[b].pts.length-1]===out[b+1].pts[0])m+=out[++b].pts.length-1;return m*STEP>=MINBEND});
}
// zones habitées : polygones GeoJSON → test « ce point est-il en ville ? » (les rues à angles droits ne sont pas des virages)
function towns(geoms){
 const Z=geoms.flatMap(g=>g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).map(R=>{const b=[1e9,1e9,-1e9,-1e9];for(const[x,y]of R[0]){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}return{R,b}});
 return([x,y])=>Z.some(({R,b})=>{if(x<b[0]||x>b[2]||y<b[1]||y>b[3])return false;let c=false;
  for(const r of R)for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}
  return c});
}

const DEM={type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',
 // images de 256 px affichées sur 512 : quatre fois moins de données à charger sur la route
 tileSize:512,maxzoom:12,attribution:'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a> (Copernicus EU-DEM, USGS…)'};
const PAINT={
 background:{'background-color':'#F4F1E6'},
 park:{'fill-color':'#CFE3B8','fill-opacity':.35,'fill-outline-color':'rgba(0,0,0,0)'},
 park_outline:{'line-color':'#9DBF83'},
 landcover_wood:{'fill-color':'#A9CC8E','fill-opacity':.6},
 landcover_grass:{'fill-color':'#D3E3B4','fill-opacity':.55},
 landuse_residential:{'fill-color':'#E6DFD3'},
 water:{'fill-color':'#8FC1E3'},
 waterway_river:{'line-color':'#8FC1E3'},waterway_other:{'line-color':'#8FC1E3'},waterway_tunnel:{'line-color':'#8FC1E3'},
};
// l'orange est réservé aux virages : l'autoroute passe en gris-bleu, les autres routes en blanc et jaune pâle
const ROADS=[[/motorway(_link)?_casing$/,'#6C82A3'],[/motorway(_link)?$/,'#A9B9D0'],[/trunk_primary_casing$/,'#B09A62'],[/trunk_primary$/,'#FFF3BF'],[/(secondary_tertiary|_link)_casing$/,'#B5AB97'],[/(secondary_tertiary|_link)$/,'#FFFFFF']];

// à appeler quand le style routier vient d'être chargé, avant d'ajouter les tracés
function apply(map,lang){
 const layers=map.getStyle().layers;
 for(const id in PAINT)if(map.getLayer(id))for(const k in PAINT[id])map.setPaintProperty(id,k,PAINT[id][k]);
 for(const l of layers)if(l.type==='line'&&l['source-layer']==='transportation'){const c=ROADS.find(([re])=>re.test(l.id));if(c)map.setPaintProperty(l.id,'line-color',c[1])}
 const road=layers.find(l=>l['source-layer']==='transportation'),before=road&&road.id;
 map.addSource('dem',DEM);
 map.addLayer({id:'relief',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':['interpolate',['linear'],['zoom'],6,.3,10,.38,13,.38,16,.15],'hillshade-shadow-color':'#4A5A52','hillshade-highlight-color':'#FFFDF2','hillshade-accent-color':'#5F6F5A'}},before);
 map.addSource('bends',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 map.addLayer({id:'bends',type:'line',source:'bends',layout:{'line-cap':'round','line-join':'round','line-sort-key':['get','l']},paint:{'line-color':['match',['get','l'],2,COL[1],COL[0]],'line-width':['interpolate',['linear'],['zoom'],8,3.5,11,8,14,14,17,30]}},before);
 const label=layers.find(l=>l.id==='label_other');
 if(map.getSource('openmaptiles'))map.addLayer({id:'cols',type:'symbol',source:'openmaptiles','source-layer':'mountain_peak',minzoom:10,filter:['all',['==',['get','class'],'saddle'],['has','name']],
  layout:{'text-field':['concat','⌣ ',['coalesce',['get','name:'+lang],['get','name']],['case',['has','ele'],['concat','\n',['to-string',['get','ele']],' m'],'']],'text-font':['Noto Sans Bold'],'text-size':['interpolate',['linear'],['zoom'],10,10,13,13],'text-max-width':9,'symbol-sort-key':['get','rank']},
  paint:{'text-color':'#6B3A1E','text-halo-color':'#FFFDF2','text-halo-width':1.6}},label&&label.id);
 let key='',job=0;
 // carte immobile et tuiles chargées : on relit les routes visibles, par petites tranches pour ne jamais bloquer le doigt
 const scan=()=>{
  if(!map.getSource('bends')||!map.getLayer('bends')||map.getLayoutProperty('bends','visibility')==='none')return;
  const b=map.getBounds(),k=map.getZoom()<8?'loin':[Math.floor(map.getZoom()),b.toArray().flat().map(x=>x.toFixed(3))].join();
  if(k===key)return;key=k;const me=++job,feats=[];
  const F=k==='loin'?[]:map.querySourceFeatures('openmaptiles',{sourceLayer:'transportation',filter:['all',['in',['get','class'],['literal',['primary','secondary','tertiary']]],['!=',['get','ramp'],1],['!=',['get','surface'],'unpaved']]});
  const inTown=towns(F.length?map.querySourceFeatures('openmaptiles',{sourceLayer:'landuse',filter:['in',['get','class'],['literal',['residential','commercial','industrial','retail']]]}).map(f=>f.geometry):[]);
  let i=0;
  const step=()=>{
   if(me!==job)return;const t=performance.now();
   while(i<F.length&&performance.now()-t<8){const g=F[i++].geometry;for(const line of g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[])for(const p of bends(line))if(!inTown(p.pts[p.pts.length>>1]))feats.push({type:'Feature',properties:{l:p.l},geometry:{type:'LineString',coordinates:p.pts}})}
   if(i<F.length)return setTimeout(step,0);
   map.getSource('bends')?.setData({type:'FeatureCollection',features:feats});
  };
  step();
 };
 map.off('idle',map._bendScan);map._bendScan=scan;map.on('idle',scan);
}
root.Paysage={bends,towns,apply,COL,LEVELS};
})(typeof window!=='undefined'?window:globalThis);
