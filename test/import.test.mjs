// node --test test/ : un tracé importé garde sa route d'origine, et son nom suit la langue de l'app
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import'../trace.js';
const{back,dist}=globalThis.Trace,src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const O=Array.from({length:101},(_,i)=>[7+i/1000,48]),off=(n,y)=>Array.from({length:n},(_,i)=>[7+i/1000,48+y]);
// tracé retouché : les points a..b d'origine sont remplacés par un crochet de n points
const mod=(P,a,b,n,y=.01)=>[...P.slice(0,a+1),...off(n,y),...P.slice(b)];
const put=(P,x)=>[...P.slice(0,x.i),...O.slice(x.oi,x.oj+1),...P.slice(x.j+1)];
test('étape jamais retouchée : rien à rendre',()=>assert.equal(back(O,0,100,50,O),null));
test('crochet retiré : le tracé d’origine revient tel quel',()=>{const P=mod(O,40,60,7);assert.deepEqual(put(P,back(P,0,P.length-1,44,O)),O)});
test('deux crochets : seul celui de l’étape retirée disparaît',()=>{const P=mod(mod(O,70,80,5,.02),30,40,9),b=30+1+9+(75-40);const x=back(P,0,b,35,O);assert.deepEqual(put(P,x),mod(O,70,80,5,.02))});
test('étape voisine hors du tracé d’origine : seul le bout entre les deux est à relier',()=>{const P=mod(O,40,60,10),x=back(P,43,P.length-1,46,O);assert.equal(x.oi,undefined);assert.equal(x.i,43);assert.deepEqual(P[x.j],O[60])});
test('aller-retour sur la même route : le retour n’est pas pris pour l’aller',()=>{const T=[...O,...O.slice(0,-1).reverse()],P=[...T.slice(0,151),...off(5,.01),...T.slice(160)],x=back(P,100,P.length-1,152,T);assert.deepEqual([x.oi,x.oj],[150,160])});
test('étape au bord du trait, entre deux points éloignés',()=>assert.ok(dist([[7,48],[7.1,48]],0,[7.05,48.0001])<15));
// noms d'itinéraires
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)};
const win={};new Function('window',readFileSync(new URL('../i18n.js',import.meta.url),'utf8'))(win);
const nameIn=l=>new Function('window','tx',cut('const NAMES=','const packV=')+'return nameIn')(win,(k,o)=>{let t=l==='fr'?k:win.I18N[l][k];for(const x in o||{})t=t.replace('{'+x+'}',o[x]);return t});
test('nom traduit depuis n’importe quelle langue',()=>{
 assert.equal(nameIn('de')('Tracé importé'),'Importierte Strecke');assert.equal(nameIn('fr')('Importierte Strecke · angepasst'),'Tracé importé · ajusté');
 assert.equal(nameIn('en')('Très sinueux · contournement'),'Very twisty · bypass');assert.equal(nameIn('it')('Sinueux · par Metz, Toul · modifiée'),'Tortuoso · via Metz, Toul · modificata');
 assert.equal(nameIn('es')('Mon nom à moi'),'Mon nom à moi')});
const wpN=l=>new Function('window','tx',cut('const AUTON=','const mob=')+'return W=>wpNames(W.map(name=>({name}))).map(w=>w.name)')(win,(k,o)=>{let t=l==='fr'?k:win.I18N[l][k];for(const x in o||{})t=t.replace('{'+x+'}',o[x]);return t});
test('étapes nommées par l’app : traduites ; lieux et noms du motard : intacts',()=>{const de=wpN('de')(['Départ','Étape 3','München','Étape 3 du Tour']);assert.equal(de[0],win.I18N.de['Départ']);assert.equal(de[1],win.I18N.de['Étape {n}'].replace('{n}',3));assert.deepEqual(de.slice(2),['München','Étape 3 du Tour']);assert.deepEqual(wpN('fr')(de),['Départ','Étape 3','München','Étape 3 du Tour'])});
