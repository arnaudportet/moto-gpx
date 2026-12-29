// node --test test/ : anciens réglages repris sans erreur, et la route du niveau choisi passe devant
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)};
const conv=new Function(cut('const critOf=','\n')+'return{critOf,avOf,wpsOf}')();
test('anciens réglages : Petites routes devient Sinueux, les niveaux de villes deviennent oui ou non',()=>{
 assert.deepEqual(['small','fast','bal','curvy','super',undefined].map(conv.critOf),['curvy','fast','bal','curvy','super','curvy']);
 assert.deepEqual([0,1,2,3,true,false,undefined].map(conv.avOf),[0,2,2,2,2,0,0]);
 assert.deepEqual(conv.wpsOf([{lat:1,st:'small'},{lat:2,st:'bal'},{lat:3}]),[{lat:1,st:'curvy'},{lat:2,st:'bal'},{lat:3}]);
});
const lead=(crit,L,fair=true)=>{const variants=L.map(([id,viol,rk])=>({preset:{id},viol:viol?['péage']:[],rk}));
 new Function('S','variants','fair',cut('const ORDER=','// retire une variante')+cut(' const own=v=>',' const best='))({crit},variants,fair);
 return variants.reduce((a,b)=>b.rk>a.rk?b:a).preset.id};
test('la route du niveau choisi passe devant une route mieux notée',()=>assert.equal(lead('fast',[['super',0,90],['fast',0,40],['country',0,70]]),'fast'));
test('si elle ne respecte pas une consigne, le niveau voisin la remplace',()=>assert.equal(lead('bal',[['bal',1,50],['super',0,90],['country',0,80]]),'country'));
test('si aucune ne respecte la consigne, le niveau choisi reste devant',()=>assert.equal(lead('bal',[['bal',1,50],['country',1,80]]),'bal'));
test('très long trajet, variantes pas toutes analysées : une consigne non respectée ne change pas l’ordre',()=>assert.equal(lead('bal',[['bal',1,50],['country',0,80]],false),'bal'));
