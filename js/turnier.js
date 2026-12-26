// Turnier: 6 Gürtel, je drei Kämpfe. Dazu kleine Herausforderungen, die Sterne bringen und Arenen freischalten.
import {LEVELS} from './ai.js';
export const BELTS=[['Weiß',0xf1efe8],['Gelb',0xf0c419],['Grün',0x1f8a45],['Blau',0x1a56c4],['Rot',0xc41a22],['Rot mit schwarzer Spitze',0x7d0d12],['Schwarz, 1. Dan',0x0b0c10]].map(([name,c])=>({name,c}));
export const STAGES=['Viertelfinale','Halbfinale','Finale'];
// name, Geschlecht, Haut 0–4, Haare, Stil, Stimme, Gesichtsform [Breite, Nase, Mund], ein Satz
const O=[
 ['Mila','f',0,0x8a5a2a,'allround',0,[1.02,1,1],'Heute ihr erster Wettkampf, genau wie bei dir.'],['Jonas','m',0,0x3a2616,'druck',1,[.97,1.05,1],'Stürmt gern los und vergisst dabei die Deckung.'],['Aylin','f',1,0x120c0a,'technik',1,[.98,.96,1.03],'Übt seit Wochen den Tritt zum Kopf.'],
 ['Tarek','m',2,0x120c0a,'allround',0,[1.04,1.08,.98],'Ruhig, freundlich, aber zäh.'],['Lena','f',0,0xc79a5a,'konter',2,[1,1,1],'Wartet, bis du einen Fehler machst.'],['Minho','m',1,0x0d0a09,'technik',2,[1.03,.94,1],'Seine Drehtritte kommen aus dem Nichts.'],
 ['Zoe','f',3,0x0d0a09,'druck',1,[1.03,.97,1.05],'Lässt dir keine Sekunde zum Atmen.'],['Emil','m',0,0xb98a4e,'konter',1,[.95,1.06,1.02],'Blockt alles und schlägt sofort zurück.'],['Sora','f',1,0x0d0a09,'technik',0,[1.01,.93,.98],'Hessenmeisterin mit gefürchtetem Naeryo Chagi.'],
 ['Kofi','m',4,0x0a0808,'druck',0,[1.05,1.02,1.04],'Riesige Reichweite, noch größerer Wille.'],['Ines','f',2,0x1c110b,'allround',2,[.97,1.04,1],'Kann alles, und zwar gleich gut.'],['Viktor','m',0,0x2b1c12,'konter',2,[.94,1.1,.97],'Eiskalt. Ein Fehler reicht ihm.'],
 ['Amara','f',4,0x0a0808,'technik',1,[1.04,.98,1.05],'Trifft den Kopf aus jeder Lage.'],['Rafael','m',2,0x120c0a,'druck',1,[1.01,1.03,1],'Südeuropas Nummer eins im Angriff.'],['Hana','f',1,0x0d0a09,'konter',0,[.99,.94,1],'Liest deine Gewohnheiten nach zwei Tritten.'],
 ['Darius','m',3,0x0a0808,'technik',2,[1.05,1,1.02],'Sein Dwit Huryeo entscheidet Finalkämpfe.'],['Yuna','f',1,0x0d0a09,'druck',2,[1.02,.95,.98],'Zweifache Siegerin dieses Turniers.'],['Meister Baek','m',1,0x8d9096,'allround',0,[1.02,1.04,1.02],'Dein eigener Trainer. Er kennt jeden deiner Tritte.']];
const mix=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,typeof a[k]==='number'?a[k]+(b[k]-a[k])*t:a[k]]));
// Eigenheit je Gegner, dazu ein Tipp für den Turnierplan
export const TRAITS={nerven:'Verliert bei Rückstand die Ruhe.',finten:'Täuscht viele Tritte nur an.',kopf:'Sucht immer den Kopf.',dreh:'Liebt Drehtritte. Danach ist die Deckung offen.',schnell:'Entscheidet schneller als andere.',sperre:'Stoppt Angriffe mit Yop Chagi. Komm nicht gerade.',verwalter:'Zieht sich bei Führung zurück.',spaet:'Dreht in den letzten 20 Sekunden auf.'};
const TR=['','nerven','kopf','verwalter','sperre','dreh','spaet','sperre','kopf','nerven','finten','verwalter','kopf','schnell','finten','dreh','spaet','schnell'];
// Stärke stufenlos: -0,5 sehr sanft (für Kinder und Anfänger), 0 Leicht, 0,5 Mittel, 1 Schwer
const SANFT={...LEVELS.leicht,react:42,think:46,defend:.05,counter:.01,aggr:.050,err:.6,spin:.01,combo:0};
export const stufe=t=>t<0?mix(LEVELS.leicht,SANFT,Math.min(1,-t*2)):t<.5?mix(LEVELS.leicht,LEVELS.mittel,t*2):mix(LEVELS.mittel,LEVELS.schwer,(Math.min(1,t)-.5)*2);
// Automatische Stärke: nach jeder Runde etwas rauf oder runter, je deutlicher das Ergebnis, desto mehr
export const nachRunde=(w,sieg,abstand)=>Math.max(-.5,Math.min(1,w+(sieg?.045:-.06)*(.6+.8*Math.min(1,abstand/10))));
export const wort=w=>w<-.2?'sehr leicht':w<.12?'leicht':w<.38?'zwischen Leicht und Mittel':w<.62?'mittel':w<.88?'zwischen Mittel und Schwer':'schwer';
// Stärke der 18 Turniergegner, abgestimmt mit tests/turnier.mjs: Stil und Eigenheit machen manche von Natur aus schwerer (Angreifer) oder leichter (Konterkämpfer).
// Die Werte gleichen das aus, damit jeder Gegner nur ein kleines Stück schwerer ist als der davor. Wer Stil, Eigenheit oder Stufen ändert, misst neu
const STAERKE=[0,-.22,.07,.17,.32,.24, .16,.48,.46,.41,.63,.65, .65,.73,.78,.74,.92,.96];
// hilfe: Niederlagen in Folge gegen diesen Gegner. Er wird dann etwas nachsichtiger (höchstens drei Schritte)
export function opponent(belt,stage,hilfe=0){const n=Math.min(17,belt*3+stage),[name,sex,skin,hair,style,voice,f,text]=O[n],t=Math.max(-.5,STAERKE[n]-.07*Math.min(3,hilfe));let L=stufe(t);if(n===0)L={...L,defend:Math.min(L.defend,.08),aggr:Math.min(L.aggr,.085)};
  return{name,sex,skin,hair,style,voice,face:f,text,level:L,trait:TR[n],belt:n===17?6:Math.min(6,belt+(stage===2?1:0)),n}}
// Herausforderungen: g = Zähler aus dem Kampf, need = Ziel
const Z=n=>['','einmal','zweimal','dreimal'][n]||n+'-mal';
export const TASKS={
  kopf:{t:n=>`Triff ${Z(n)} den Kopf`,n:[1,2,3]},perfekt:{t:n=>`Blocke ${Z(n)} perfekt`,n:[1,2,3]},konter:{t:n=>n>1?`Lande ${n} Konter`:'Lande einen Konter',n:[1,2,4]},kombi:{t:n=>n>1?`Lande ${n} Kombinationen`:'Lande eine Kombination',n:[1,2,3]},dreh:{t:n=>`Triff ${Z(n)} mit einem Drehtritt`,n:[1,2,3]},aus:{t:n=>`Weiche ${n} Tritten aus`,n:[2,3,5]},
  sauber:{t:()=>'Gewinne ohne Gam-jeom',n:[1],end:true},glatt:{t:()=>'Gewinne ohne Rundenverlust',n:[1],end:true}};
export function pickTasks(diff,seed){const k=Object.keys(TASKS);let s=seed*9301+49297;const r=()=>(s=(s*9301+49297)%233280)/233280,o=[];while(o.length<3){const x=k[r()*k.length|0];if(!o.some(q=>q.k===x))o.push({k:x,need:TASKS[x].n[Math.min(TASKS[x].n.length-1,diff)],g:0,done:false})}return o.map(q=>({...q,text:TASKS[q.k].t(q.need)}))}
// Tagesaufgabe: jeden Tag eine andere, für alle am selben Tag dieselbe. Zählt über mehrere Kämpfe, bringt 2 Sterne
export const TAGSTERNE=2,heute=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export function tagesaufgabe(alt,tag=heute()){if(alt?.d===tag)return alt;let h=7;for(const c of tag)h=(h*31+c.charCodeAt(0))%100003;const L=[['kopf',4],['perfekt',4],['konter',5],['kombi',3],['dreh',3],['aus',6]],[k,need]=L[h%L.length];
  const g=new Date(tag+'T12:00:00');g.setDate(g.getDate()-1);return{d:tag,k,need,g:0,done:false,serie:alt?.done&&alt.d===heute(g)?alt.serie||0:0,text:TASKS[k].t(need)}}
export const ARENAS={verein:{name:'TG Nettetal',verein:true,stars:0,inn:'#123a86',out:'#a3151f',led:['#0a2a6e','#1250c4','#a3151f','#1250c4','#0a2a6e'],beam:[0xbfd6ff,0xffffff],strip:0xdfe9ff},
  klassik:{name:'Klassik',stars:0,inn:'#12458f',out:'#861620',led:['#08245f','#0b46b0','#6d0e1c','#b3131b','#08245f'],beam:[0x8fb6ff,0xfff4e4],strip:0x3d8bff},
  tiger:{name:'Tigerhalle',stars:6,inn:'#1d5a3c',out:'#8a4a10',led:['#0b3a22','#167a42','#8a4305','#e07a12','#0b3a22'],beam:[0xffc887,0xfff4e4],strip:0xff9a3d},
  nacht:{name:'Nachtkampf',stars:14,inn:'#232842',out:'#4a1658',led:['#1b0b45','#4a1fd0','#0b7f9c','#c01f8c','#1b0b45'],beam:[0xb48cff,0x6fe6ff],strip:0xc05cff},
  gold:{name:'Goldfinale',stars:24,inn:'#1a1c22',out:'#7a5a14',led:['#1a1408','#6d5214','#c4952a','#6d5214','#1a1408'],beam:[0xffd98a,0xfff4e4],strip:0xffc23d}};
// Anzüge für den eigenen Kämpfer: mit Sternen freispielen, der Meisteranzug kommt mit dem ersten Turniersieg
export const ANZUEGE={weiss:{name:'Weiß',stars:0,c:null},verein:{name:'TG Nettetal',stars:0,c:0xf1efe8,verein:true,feld:0x14306e},schwarz:{name:'Schwarz',stars:4,c:0x1b1d23},nacht:{name:'Nachtblau',stars:10,c:0x1c2c58},gruen:{name:'Tannengrün',stars:18,c:0x1d4634},meister:{name:'Meister',champ:true,c:0xd9b866}};
export const offen=(k,t)=>{const a=ANZUEGE[k];return !!a&&(a.champ?(t.champ||0)>0||!!t.black:t.stars>=a.stars)};
// Rekorde aus Kämpfen gegen den Computer. Gibt zurück, was in diesem Kampf neu ist
export const REKORDE={serie:{name:'Längste Siegesserie',e:v=>v+(v===1?' Sieg':' Siege')},punkte:{name:'Meiste Punkte in einer Runde',e:v=>v+' Punkte'},blitz:{name:'Schnellster Sieg',klein:true,e:v=>`${v/60|0}:${String(Math.round(v%60)).padStart(2,'0')} Minuten`},quote:{name:'Beste Trefferquote (ab 10 Tritten)',e:v=>v+' %'}};
export function rekorde(R,m){const neu=[],me=m.winner===0,s=m.f[0].stats,set=(k,v)=>{const a=R[k];if(v>0&&(a===undefined||(REKORDE[k].klein?v<a:v>a))){if(a!==undefined||k!=='serie'||v>1)neu.push(k);R[k]=v}};
  R.lauf=me?(R.lauf||0)+1:0;set('serie',R.lauf);set('punkte',Math.max(...m.log.map(l=>l.score[0])));if(me)set('blitz',Math.round((m.kampf||0)/60));if(me&&s.thrown>=10)set('quote',Math.round(s.landed/s.thrown*100));return neu}
