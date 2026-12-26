// Schwierigkeitskurve des Turniers: vier Testspieler (mittelstarker Computer, Neuling, Geübt, Könner) gegen alle 18 Gegner.
// Prüft, dass es von Gegner zu Gegner gleichmäßig schwerer wird. node tests/turnier.mjs [kämpfe je Spieler und Gegner] [Zufallsstart]
import {Match} from '../js/combat.js';import {AI} from '../js/ai.js';import {opponent} from '../js/turnier.js';import {human,P} from './human.mjs';
const N=+process.argv[2]||100,S=+process.argv[3]||0,HOCH=.07,SPRUNG=.15; // erlaubt: höchstens so viel leichter bzw. schwerer als der Gegner davor (Zufall der Stichprobe eingerechnet)
const TYP=[s=>new AI(0,'mittel',s*3+1,'allround'),...['Neuling','Geübt','Könner'].map(k=>s=>human(P[k])(0,s))],K=[];
console.log('Siege in %'.padEnd(20),'Computer Neuling Geübt Könner | Mittel');
for(let n=0;n<18;n++){const o=opponent(n/3|0,n%3),q=TYP.map(f=>{let w=0;for(let i=1;i<=N;i++){const s=i+S,m=new Match({seed:s*17+n,roundTime:60,introT:1,rest:1}),a=[f(s),new AI(1,o.level,s*5+2,o.style,{trait:o.trait})];let k=0;while(m.phase!=='matchEnd'&&k++<60000){m.step([a[0].step(m),a[1].step(m)]);m.takeEvents()}w+=m.winner===0}return w/N}),x=q.reduce((a,b)=>a+b)/4;K.push(x);
  console.log(String(n+1).padStart(2),o.name.padEnd(17),q.map(v=>(v*100).toFixed(0).padStart(7)).join(''),'|',(x*100).toFixed(0).padStart(5))}
const d=K.slice(1).map((x,i)=>x-K[i]),hoch=Math.max(...d),ab=-Math.min(...d),gut=hoch<=HOCH&&ab<=SPRUNG&&K[0]>.8&&K[17]<.3;
console.log(`${gut?'ok   ':'FEHLT'} gleichmäßig: höchstens ${(hoch*100).toFixed(0)} Punkte leichter, höchstens ${(ab*100).toFixed(0)} Punkte schwerer als der Gegner davor`);process.exit(gut?0:1);
