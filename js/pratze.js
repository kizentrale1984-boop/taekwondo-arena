// Pratzentraining: Der Trainer hält die Pratze, der Spieler wählt schnell den passenden Tritt. Reine Logik ohne Grafik (tests/pratze.mjs).
// Gleiche Ablaufphasen wie js/bruch.js (wechsel, ziel, tritt, danach, ende), darum läuft beides über denselben Spielablauf in js/main.js.
import {TECH} from './combat.js';
// Lagen der Pratze: welche Tritte passen, Kurztext, Abstand der Figur
export const LAGEN={
  bauch:{t:'Bauch seitlich',tech:['dollyo'],ab:1.42},
  vorn:{t:'Bauch gerade',tech:['ap','yop','dwit'],ab:1.38},
  kopf:{t:'Kopf seitlich',tech:['dollyoH','huryeo'],ab:1.35},
  oben:{t:'Von oben',tech:['naeryo'],ab:1.24}};
export const STUFEN={
  lernen:{name:'Mit Hilfe',text:'Die passenden Knöpfe leuchten. 20 Pratzen, viel Zeit. Gut zum Lernen.',hilfe:true,anzahl:20,frist:()=>4.5},
  tempo:{name:'Auf Tempo',text:'Ohne Hilfe, es wird immer schneller. Drei Fehler, dann ist Schluss.',leben:3,frist:i=>Math.max(.72,2.5*Math.pow(.962,i))}};
// Medaillen: beim Lernen nach Treffern, auf Tempo nach Punkten
export const ZIELE={lernen:[14,17,20],tempo:[25,60,110]};
export const SCHNELL=.45;
export class Pratze{
  // stufe: Name aus STUFEN oder eine eigene Stufe der Gürtelprüfung (js/pruefung.js)
  constructor(stufe,r=Math.random){this.pads=true;this.stufe=stufe;this.S=stufe.pruef?stufe:STUFEN[stufe];this.r=r;this.i=0;this.leben=this.S.leben??0;this.n=0;this.punkte=0;this.fehler=0;this.serie=0;this.beste=0;this.flott=0;this.x=1;this.tech='dollyo';this.ev=[];this.neu()}
  emit(type,d={}){this.ev.push({type,...d})}
  ereignisse(){const e=this.ev;this.ev=[];return e}
  zu(z){this.z=z;this.t=0}
  // Nie dieselbe Lage öfter als zweimal hintereinander
  neu(){const k=this.S.lagen||Object.keys(LAGEN);let l;do l=k[this.r()*k.length|0];while(l===this.lage&&l===this.vor);this.vor=this.lage;this.lage=l;this.frist=this.S.frist(this.i);this.i++;this.zu('wechsel');this.emit('weg')}
  passt(t){return LAGEN[this.lage].tech.includes(t)}
  // Abstand zur Pratze: beim Treten zählt der gewählte Tritt
  abst(){return LAGEN[this.lage].ab}
  // Anteil der Zeit, der noch bleibt
  get rest(){return this.z==='ziel'?Math.max(0,1-this.t/this.frist):this.z==='wechsel'?1:this.rest0??0}
  tritt(tech){if(this.z!=='ziel'||!TECH[tech])return null;this.rest0=this.rest;if(!this.passt(tech)){this.daneben('falsch',tech);return null}
    this.tech=tech;this.schnell=this.t<this.frist*SCHNELL;this.zu('tritt');this.emit('tritt',{tech});return tech}
  daneben(type,tech){this.fehler++;this.serie=0;if(this.S.leben)this.leben--;this.alle=false;this.zu('danach');this.emit(type,{tech,lage:this.lage})}
  treffer(){if(this.z!=='tritt')return;const p=TECH[this.tech].pts+(this.schnell?1:0);this.n++;this.punkte+=p;if(this.schnell)this.flott++;this.serie++;this.beste=Math.max(this.beste,this.serie);this.alle=true;this.zu('danach');this.emit('treffer',{tech:this.tech,punkte:p,schnell:this.schnell})}
  step(dt,bereit=true){this.t+=dt;
    if(this.z==='wechsel'){if(this.t>(this.i===1?1:.28)&&bereit){this.zu('ziel');this.emit('ziel',{lage:this.lage})}}
    else if(this.z==='ziel'){if(this.t>=this.frist){this.rest0=0;this.daneben('spaet')}}
    else if(this.z==='danach'&&bereit&&this.t>(this.alle?.16:.75)){if((this.S.leben&&this.leben<=0)||(this.S.anzahl&&this.i>=this.S.anzahl))this.schluss();else this.neu()}}
  schluss(){if(this.S.noetig){this.geschafft=this.n>=this.S.noetig;this.medaille=this.geschafft?1:0;this.zu('ende');this.emit('ende');return}const w=this.S.leben?this.punkte:this.n;this.medaille=ZIELE[this.stufe].filter(x=>w>=x).length;this.zu('ende');this.emit('ende')}
}
// Rekord merken; liefert true, wenn er neu ist
export function merke(cfg,b){const R=cfg.pratze??={},a=R[b.stufe]||{n:0,p:0,m:0},neu=b.S.leben?b.punkte>a.p:b.n>a.n;R[b.stufe]={n:Math.max(a.n,b.n),p:Math.max(a.p,b.punkte),m:Math.max(a.m,b.medaille),s:Math.max(a.s||0,b.beste)};return neu&&b.n>0}
