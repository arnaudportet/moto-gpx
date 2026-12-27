// Pages d'aide : langue de l'app (la clé de traduction est le texte français) et captures avec leurs repères numérotés.
(()=>{
 const L={fr:1,en:1,de:1,es:1,it:1};let l='auto';try{l=(JSON.parse(localStorage.getItem('motogpx.v1'))||{}).lang||'auto'}catch(e){}
 if(!L[l])l=(navigator.languages||[navigator.language||'fr']).map(x=>String(x).slice(0,2).toLowerCase()).find(x=>L[x])||'en';
 document.documentElement.lang=l;
 const D={...(window.I18N||{})[l],...(window.I18N_AIDE||{})[l]},tx=t=>l==='fr'?t:D[t]??t;
 for(const f of document.querySelectorAll('.shot')){
  const k=f.dataset.shot,wide=f.classList.contains('wide'),R=(((window.REPERES||{})[l]||{})[k])||[];
  f.innerHTML=`<img src="aide/${l}/${k}.webp" width="${wide?1280:390}" height="${wide?800:844}" loading="${f.dataset.now?'eager':'lazy'}" decoding="async">`;
  f.firstChild.alt=tx(f.dataset.alt);
  if(f.dataset.marks!==undefined)R.forEach((r,i)=>{if(!r)return;
   // le numéro se pose sur le coin haut gauche du cadre, sans sortir de l'image
   f.insertAdjacentHTML('beforeend',`<i style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%"></i><b style="left:clamp(0px,calc(${r[0]}% - 13px),calc(100% - 26px));top:clamp(0px,calc(${r[1]}% - 13px),calc(100% - 26px))">${i+1}</b>`)});
 }
 if(l==='fr')return;
 document.title=tx(document.title);
 const ok=/^(A|B|I|BR|SMALL|CODE|EM|STRONG)$/;
 const walk=el=>{for(const a of['aria-label','title'])if(el.hasAttribute(a))el.setAttribute(a,tx(el.getAttribute(a)));
  if(/^(SCRIPT|STYLE|svg)$/i.test(el.tagName)||el.classList.contains('shot'))return;const h=el.innerHTML.trim();
  if(h&&![...el.children].some(c=>!ok.test(c.tagName))&&D[h]!=null){el.innerHTML=D[h];return}
  for(const n of el.childNodes)if(n.nodeType===3){const k=n.nodeValue.trim();if(k&&D[k]!=null)n.nodeValue=n.nodeValue.replace(k,D[k])}
  [...el.children].forEach(walk)};
 walk(document.body);
})();
