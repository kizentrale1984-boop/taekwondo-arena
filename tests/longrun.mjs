// Lange Statistik: node tests/longrun.mjs [kämpfe]
import {run} from './balance.mjs';import {human,P} from './human.mjs';import {TECH} from '../js/combat.js';
const N=+process.argv[2]||600;const all={};let gj=0,dn=0;
for(const n in P)for(const l of['leicht','mittel','schwer']){const a=run(null,l,N,1000,human(P[n]));console.log(n.padEnd(8),l,(a.w[0]/N*100).toFixed(1)+'%','Dauer',(a.tot.dur/N).toFixed(0)+'s','Punkte',(a.tot.pts/N).toFixed(0),'Gam-jeom',(a.tot.gj/N).toFixed(2),'Zählen',(a.tot.downs/N).toFixed(2))}
for(const t in TECH)console.log('nur',t.padEnd(8),(run(null,'mittel',N,5000,human({...P['Könner'],keys:[t]})).w[0]/N*100).toFixed(1)+'%');
