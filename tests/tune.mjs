// Automatische Feinabstimmung: ändert Technik- und Gegnerwerte in kleinen Schritten, bis Testspieler die Zielquoten erreichen.
// node tests/tune.mjs [minuten]  -> schreibt Vorschlag nach /tmp/tune.json
import fs from 'fs';import {run} from './balance.mjs';import {human,P} from './human.mjs';import {TECH} from '../js/combat.js';import {LEVELS} from '../js/ai.js';
const N=+process.argv[3]||130,end=Date.now()+(+process.argv[2]||20)*6e4;let seed=1;
const goalT={ap:70,dollyo:70,dollyoH:68,yop:68,naeryo:68,dwit:70,huryeo:62,jirugi:30};
const goalL=[['Neuling','leicht',66],['Neuling','mittel',9],['Geübt','leicht',92],['Geübt','mittel',50],['Geübt','schwer',8],['Könner','mittel',80],['Könner','schwer',38]];
function score(){let e=0;const o={};seed+=1000;for(const t in goalT){const w=run(null,'mittel',N,seed,human({...P['Könner'],keys:[t]})).w[0]/N*100;o[t]=Math.round(w);e+=((w-goalT[t])/10)**2}for(const[p,l,g]of goalL){const w=run(null,l,N,seed,human(P[p])).w[0]/N*100;o[p+'/'+l]=Math.round(w);e+=1.6*((w-g)/10)**2}return{e,o}}
const knobs=[];for(const t in TECH){knobs.push([TECH[t],'w',1,9,38],[TECH[t],'r',2,14,42],[TECH[t],'cost',1,4,34],[TECH[t],'lunge',.03,.15,.6])}for(const l in LEVELS){const L=LEVELS[l];knobs.push([L,'react',1,14,36],[L,'defend',.04,.08,.92],[L,'counter',.04,.05,.8],[L,'aggr',.012,.06,.4],[L,'calm',8,30,140])}
let best=score();console.log('Start',best.e.toFixed(2),JSON.stringify(best.o));let n=0,acc=0;
while(Date.now()<end){n++;const ch=[];for(let i=0;i<1+Math.random()*3;i++){const k=knobs[Math.random()*knobs.length|0],old=k[0][k[1]];k[0][k[1]]=Math.max(k[3],Math.min(k[4],+(old+(Math.random()<.5?-1:1)*k[2]*(Math.random()<.3?2:1)).toFixed(3)));ch.push([k,old])}
 const s=score();if(s.e<best.e){// Zufall ausschließen: Gegenprobe
  const s2=score();const m=(s.e+s2.e)/2;if(m<best.e){best={e:m,o:s2.o};acc++;console.log(n,'besser',m.toFixed(2),ch.map(([k])=>k[1]+'='+k[0][k[1]]).join(' '));fs.writeFileSync('/tmp/tune.json',JSON.stringify({e:m,o:s2.o,TECH,LEVELS}));continue}}
 for(const[k,old]of ch.reverse())k[0][k[1]]=old}
console.log('Versuche',n,'übernommen',acc,'Ende',best.e.toFixed(2),JSON.stringify(best.o));
