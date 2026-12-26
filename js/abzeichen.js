// Abzeichen: 20 Ziele zum Sammeln. Reine Logik ohne Grafik (tests/abzeichen.mjs). Sie ändern keine Regel und geben keine Vorteile.
// Vieles zählt das Spiel schon (Siege, Treffer, Gürtel). Nur was dort fehlt, steht in cfg.abz.z. Verdientes bleibt in cfg.abz.da, auch wenn ein Wert später sinkt.
const summe=(c,L)=>L.reduce((a,k)=>a+(c.kar?.tritte?.[k]||0),0),z=k=>c=>c.abz?.z?.[k]||0;
export const ABZEICHEN=[
  {id:'sieg1',ic:'f',name:'Erster Sieg',text:'Gewinne einen Kampf',need:1,w:c=>c.kar?.siege||0},
  {id:'sieg10',ic:'f',name:'Zehn Siege',text:'Gewinne zehn Kämpfe',need:10,w:c=>c.kar?.siege||0},
  {id:'dabei',ic:'f',name:'Kampfgeist',text:'Bestreite 25 Kämpfe, auch verlorene zählen',need:25,w:c=>(c.kar?.siege||0)+(c.kar?.niederlagen||0)},
  {id:'weste',ic:'f',name:'Weiße Weste',text:'Gewinne eine Runde ohne Gegenpunkt',need:1,w:z('zunull')},
  {id:'abstand',ic:'f',name:'Klare Sache',text:'Gewinne eine Runde mit 15 Punkten Abstand',need:1,w:z('abstand')},
  {id:'wende',ic:'f',name:'Nie aufgeben',text:'Verliere die erste Runde und gewinne den Kampf',need:1,w:z('wende')},
  {id:'block',ic:'k',name:'Eiserne Deckung',text:'Blocke 10-mal perfekt',need:10,w:z('perfekt')},
  {id:'aus',ic:'k',name:'Schwer zu fassen',text:'Weiche 25 Tritten aus',need:25,w:z('aus')},
  {id:'konter',ic:'k',name:'Konterkönig',text:'Lande 20 Konter',need:20,w:z('konter')},
  {id:'kombi',ic:'k',name:'Im Fluss',text:'Lande 15 Kombinationen',need:15,w:z('kombi')},
  {id:'kopf',ic:'k',name:'Kopfsache',text:'Triff 25-mal den Kopf',need:25,w:c=>summe(c,['dollyoH','naeryo','huryeo'])},
  {id:'dreh',ic:'k',name:'Wirbelwind',text:'Triff 10-mal mit einem Drehtritt',need:10,w:c=>summe(c,['dwit','huryeo'])},
  {id:'gelb',ic:'tu',name:'Gelber Gürtel',text:'Bestehe deine erste Gürtelprüfung',need:1,w:c=>c.tour?.black||c.tour?.belt>0?1:0},
  {id:'schwarz',ic:'tu',name:'Schwarzer Gürtel',text:'Bestehe alle sechs Gürtelprüfungen',need:6,w:c=>c.tour?.black?6:c.tour?.belt||0},
  {id:'lek',ic:'t',name:'Musterschüler',text:'Schaffe alle neun Lektionen',need:9,w:c=>Object.values(c.lek||{}).filter(Boolean).length},
  {id:'pratze',ic:'t',name:'Pratzenprofi',text:'Triff 100 Pratzen',need:100,w:z('pratze')},
  {id:'reflex',ic:'t',name:'Blitzreflexe',text:'Triff 20 Pratzen in Folge auf Tempo',need:20,w:c=>c.pratze?.tempo?.s||0},
  {id:'brett',ic:'br',name:'Brettbrecher',text:'Zerbrich 100 Bretter',need:100,w:z('brett')},
  {id:'stapel',ic:'br',name:'Fünf auf einmal',text:'Schaffe im Bruchtest „Mehrere Bretter“',need:1,w:c=>c.bruch?.stapel?.m?1:0},
  {id:'treu',ic:'we',name:'Dranbleiben',text:'Löse die Tagesaufgabe an drei Tagen in Folge',need:3,w:c=>c.tag?.serie||0}];
export const zaehle=(c,k,n=1)=>{if(!(n>0))return;const a=c.abz??={},q=a.z??={};q[k]=(q[k]||0)+n};
// Aus einem fertigen Kampf: Rundenverlauf auswerten
export function kampf(c,log,sieg){for(const l of log)if(l.w===0){if(!l.score[1]&&l.score[0]>0)zaehle(c,'zunull');if(l.why==='Punktabstand')zaehle(c,'abstand')}if(sieg&&log[0]?.w===1)zaehle(c,'wende')}
// Neu verdiente Abzeichen eintragen und zurückgeben
export function pruefe(c,tag){const da=(c.abz??={}).da??={},neu=[];for(const a of ABZEICHEN)if(!da[a.id]&&a.w(c)>=a.need){da[a.id]=tag||1;neu.push(a)}return neu}
export const stand=c=>ABZEICHEN.map(a=>({...a,da:!!c.abz?.da?.[a.id],hab:Math.min(a.need,a.w(c))}));
export const anzahl=c=>ABZEICHEN.filter(a=>c.abz?.da?.[a.id]).length;
