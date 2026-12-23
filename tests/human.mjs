// Menschenähnliche Testspieler gegen die drei Stufen
import {run} from './balance.mjs';import {noInput,TECH,rng} from '../js/combat.js';
// react: Reaktionszeit in Bildern, guard: wie oft geblockt wird, pace: Bilder zwischen Angriffen, eye: Abstandsfehler in m
export const human=o=>(i,s)=>{const r=rng(s*31+5);const mem=[];let cd=20,blk=0,seen=-1;return{step(m){const me=m.f[i],op=m.f[1-i];mem.push({d:m.dist(),act:op.act,t:op.t,w:op.wind,id:op.lastAtk});if(mem.length>60)mem.shift();const v=mem[Math.max(0,mem.length-1-o.react)],inp=noInput();
 if(v.act==='attack'&&v.t<v.w&&v.id!==seen){seen=v.id;if(r()<o.guard)blk=18}
 if(blk>0){blk--;inp.block=true;if(me.counter>0&&r()<o.counter){blk=0;inp.block=false;inp.tech='dollyo'}return inp}
 const d=v.d+(r()-.5)*o.eye;if(d>1.8)inp.mx=1;else if(d<1.25)inp.mx=-1;
 if(--cd<=0&&d<1.95&&me.st>o.save){cd=o.pace*(.6+r()*.8);inp.tech=o.keys[r()*o.keys.length|0]}return inp}}};
export const P={'Neuling':{react:30,guard:.12,counter:0,pace:55,eye:.5,save:12,keys:['ap','dollyo','dollyo','yop','naeryo','jirugi','huryeo']},'Geübt':{react:20,guard:.5,counter:.1,pace:62,eye:.25,save:28,keys:['dollyo','ap','yop','dollyoH','dwit']},'Könner':{react:14,guard:.75,counter:.3,pace:60,eye:.12,save:35,keys:['dollyo','yop','ap','dwit','dollyoH']}};
if(process.argv[1].endsWith('human.mjs'))for(const n in P)console.log(n.padEnd(8),['leicht','mittel','schwer'].map(l=>{const a=run(null,l,150,1,human(P[n]));return`${l} ${(a.w[0]/1.5).toFixed(0)}% Siege`}).join('   '));
if(process.argv[1].endsWith('human.mjs'))console.log('Könner mit nur einer Technik gegen mittel:');if(process.argv[1].endsWith('human.mjs'))for(const t in TECH)console.log(' ',t.padEnd(8),(run(null,'mittel',120,1,human({...P['Könner'],keys:[t]})).w[0]/1.2).toFixed(0)+'%');
