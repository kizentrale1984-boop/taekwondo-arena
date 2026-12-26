// Vereinsmeisterschaft: mehrere spielen nacheinander am selben Gerät. Reine Logik ohne Grafik, darum mit Node prüfbar (tests/meister.mjs).
// Der ganze Stand ist ein einfaches Objekt und liegt in den Einstellungen des Browsers, damit ein Neuladen nichts verliert. Eigene Gürtel, Sterne und Rekorde bleiben unberührt.
import {rng} from './combat.js';
import {POOL} from './bruch.js';
export const MIN=2,MAX=8,PODEST=3,STECHEN=2;
export const MODI={bruch:{name:'Bruchtest',text:'45 Sekunden je Person. Wer zerbricht die meisten Bretter?'},kampf:{name:'Kampf',text:'Alle kämpfen gegen denselben Gegner. Dauert mehrere Minuten je Person.'}};
// Ein fester Gegner je Stufe, mit festem Stil und ohne Eigenheiten, damit alle dieselbe Aufgabe haben
export const GEGNER={leicht:{name:'Mila',sex:'f',skin:0,hair:0x8a5a2a,belt:1},mittel:{name:'Kofi',sex:'m',skin:4,hair:0x0a0808,belt:4},schwer:{name:'Meister Baek',sex:'m',skin:1,hair:0x8d9096,belt:6}};
const HAAR=[0x3a2616,0x8a5a2a,0x120c0a,0xc79a5a,0x1c110b,0x5a3018,0x0d0a09,0xb98a4e];
export const figur=(s,i)=>({name:s.n,sex:s.sex,skin:i*3%4,hair:HAAR[i%HAAR.length],belt:3,anzug:'verein'});
export const NAMEMAX=14;
// Leere Namen auffüllen, doppelte unterscheidbar machen
export function namen(L){const da=new Set();return L.map((s,i)=>{const n0=String(s||'').replace(/\s+/g,' ').trim().slice(0,NAMEMAX)||`Spieler ${i+1}`;let n=n0,k=2;while(da.has(n.toLowerCase()))n=`${n0.slice(0,NAMEMAX-2)} ${k++}`;da.add(n.toLowerCase());return n})}
export function neu({modus='bruch',level='leicht',spieler,seed}){const N=namen(spieler.map(s=>s.n));return{v:1,modus,level,seed:seed>>>0,spieler:spieler.map((s,i)=>({n:N[i],sex:s.sex==='f'?'f':'m',erg:null,st:[]})),dran:spieler.map((_,i)=>i),p:0,stich:0,ende:false}}
// Gespeicherten Stand nur übernehmen, wenn er heil ist
export const heil=m=>!!m&&m.v===1&&!!MODI[m.modus]&&!!GEGNER[m.level]&&Array.isArray(m.spieler)&&m.spieler.length>=MIN&&m.spieler.length<=MAX&&m.spieler.every(s=>s&&typeof s.n==='string'&&Array.isArray(s.st))&&Array.isArray(m.dran)&&(m.ende===true||Number.isInteger(m.dran[m.p])&&!!m.spieler[m.dran[m.p]]);
export const dran=m=>m.ende?-1:m.dran[m.p];
// Gestochen wird immer im Bruchtest, das geht schnell
export const art=m=>m.stich?'bruch':m.modus;
// Dieselbe Reihenfolge der Tritte für alle; beim Stechen eine neue
export function folge(m,n=120){const r=rng(m.seed+m.stich*7919),L=[];while(L.length<n){const t=POOL[r()*POOL.length|0];if(t!==L.at(-1))L.push(t)}return L}
// Ergebnis eines Durchgangs. k = Werte in der Reihenfolge, in der sie zählen
export const ausBruch=b=>({art:'bruch',k:[b.n,b.perfekt,-b.fehler],n:b.n,perfekt:b.perfekt});
export function ausKampf(m){const s=i=>m.log.reduce((a,l)=>a+l.score[i],0),r=m.f.map(f=>f.rounds),p=[s(0),s(1)];return{art:'kampf',k:[m.winner===0?1:0,r[0]-r[1],p[0]-p[1],p[0]],sieg:m.winner===0,runden:r,punkte:p}}
export const FEHLT={fehlt:true,k:[-1e6]};
const vgl=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(b[i]??0)-(a[i]??0);if(d)return d}return 0};
const spieler=(a,b)=>{let d=vgl(a.erg.k,b.erg.k);for(let i=0;!d&&i<Math.min(a.st.length,b.st.length);i++)d=vgl(a.st[i].k,b.st[i].k);return d};
// Rangliste: wer schon dran war, mit geteilten Plätzen. platz=0 heißt nicht angetreten
export function rang(m){const L=m.spieler.map((s,i)=>({...s,i})).filter(s=>s.erg).sort((a,b)=>spieler(a,b)||a.i-b.i);L.forEach((s,k)=>{s.platz=s.erg.fehlt?0:k&&!spieler(L[k-1],s)?L[k-1].platz:k+1});return L}
export const offen=m=>m.stich?[]:m.dran.slice(m.p).map(i=>m.spieler[i]);
// Ergebnis eintragen und weiterschalten. Sind alle durch, kommt bei Gleichstand auf dem Treppchen ein Stechen (höchstens zwei je Gruppe), sonst das Ende
export function trage(m,erg){if(m.ende)return m;const s=m.spieler[dran(m)];m.stich?s.st.push(erg):s.erg=erg;if(++m.p<m.dran.length)return m;
  const L=rang(m).filter(s=>s.platz);for(const p of new Set(L.map(s=>s.platz))){const g=L.filter(s=>s.platz===p);if(p<=PODEST&&g.length>1&&g[0].st.length<STECHEN&&!g.some(s=>s.st.at(-1)?.fehlt)){m.dran=g.map(s=>s.i).sort((a,b)=>a-b);m.p=0;m.stich++;return m}}
  m.ende=true;return m}
export const wert=e=>!e?'':e.fehlt?'nicht angetreten':e.art==='bruch'?`${e.n} ${e.n===1?'Brett':'Bretter'}`:e.sieg?`Sieg ${e.runden[0]}:${e.runden[1]}`:`Niederlage ${e.runden[0]}:${e.runden[1]}`;
export const fein=e=>!e||e.fehlt?'':e.art==='bruch'?`${e.perfekt} genau in der Mitte`:`Punkte ${e.punkte[0]}:${e.punkte[1]}`;
