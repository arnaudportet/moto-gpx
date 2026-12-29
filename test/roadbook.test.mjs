// npm test : découpage du roadbook imprimé en pages
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8'),i=src.indexOf('function rbPages('),j=src.indexOf('\n}',i)+2;
const pages=new Function(src.slice(i,j)+';return rbPages')();
test('aucune ligne perdue ni répétée, aucune page trop haute',()=>{const h=Array.from({length:97},(_,k)=>k%7?13:18),P=pages(h,250,10);let a=0;for(const[x,y]of P){assert.equal(x,a);assert.ok(y>x);assert.ok(h.slice(x,y).reduce((s,v)=>s+v,0)<=250);a=y}assert.equal(a,97)});
test('le pied de page garde sa place sous la dernière ligne',()=>{assert.deepEqual(pages([50,50],100,0),[[0,2]]);assert.deepEqual(pages([50,50],100,10),[[0,1],[1,2]])});
test('une ligne plus haute que la page reste seule, sans page vide',()=>assert.deepEqual(pages([300,10],250,0),[[0,1],[1,2]]));
