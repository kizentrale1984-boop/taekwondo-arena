import {Match,TECH} from '../js/combat.js';import {AI,LEVELS} from '../js/ai.js';
const run=(la,lb,n,seed0=1,mk)=>{const w=[0,0],by=[{},{}],tot={dur:0,pts:0,gj:0,downs:0,why:{}},n0=n;for(let s=0;s<n;s++){const m=new Match({seed:s+seed0,introT:1,rest:1});const ai=[mk?mk(0,s):new AI(0,la,s*2+seed0),new AI(1,lb,s*2+1+seed0)];let k=0;while(m.phase!=='matchEnd'&&k++<60*60*8){m.step(m.phase==='fight'?[ai[0].step(m),ai[1].step(m)]:[]);for(const e of m.takeEvents()){if(e.type==='gamjeom')tot.gj++;if(e.type==='hit'&&e.down)tot.downs++}}
 w[m.winner??0]++;tot.dur+=k/60;for(const l of m.log){tot.pts+=l.score[0]+l.score[1];tot.why[l.why.split(' (')[0]]=(tot.why[l.why.split(' (')[0]]||0)+1}for(const f of m.f)for(const t in f.stats.by){const b=by[f.i][t]??={n:0,hit:0,pts:0},x=f.stats.by[t];b.n+=x.n;b.hit+=x.hit;b.pts+=x.pts}}return{w,by,tot,n}};
export {run};
if(process.argv[1].endsWith('balance.mjs')){
const N=+process.argv[2]||200;
for(const l of['leicht','mittel','schwer']){const a=run(l,l,N);console.log(`\n== ${l} gegen ${l}: Siege ${a.w}  Punkte/Kampf ${(a.tot.pts/N).toFixed(1)}  Gam-jeom ${(a.tot.gj/N).toFixed(2)} Zählen ${(a.tot.downs/N).toFixed(2)}`,JSON.stringify(a.tot.why));
 for(const t in TECH){const b=[0,1].map(i=>a.by[i][t]||{n:0,hit:0,pts:0});const n=b[0].n+b[1].n,h=b[0].hit+b[1].hit,p=b[0].pts+b[1].pts;console.log(t.padEnd(8),'n/K',(n/N).toFixed(1).padStart(5),' Treffer',(100*h/n).toFixed(0).padStart(3)+'%',' Punkte/Versuch',(p/n).toFixed(2),' Punkte/Ausdauer',(p/n/TECH[t].cost).toFixed(3))}}
for(const[a,b]of[['leicht','mittel'],['mittel','schwer'],['leicht','schwer']])console.log(a,'gegen',b,run(a,b,N).w.join(':'));
// Wildes Tastendrücken und Einzeltechnik-Spammer
const mash=(keys,every)=>(i,s)=>{let t=0,q=s;return{step(m){const inp={mx:1,mz:0,block:false,dodge:false,feint:false,tech:null};if(++t%every===0)inp.tech=keys[(q=(q*16807+7)%2147483647)%keys.length];return inp}}};
for(const l of['leicht','mittel','schwer']){console.log('Wild drücken gegen',l,run(null,l,N,1,mash(Object.keys(TECH),6)).w.join(':'));}
for(const t in TECH)console.log('Nur',t.padEnd(8),['leicht','mittel','schwer'].map(l=>l+' '+run(null,l,N,1,mash([t],6)).w.join(':')).join('   '));
}
