// Gürtelprüfung: Nach dem gewonnenen Finale kommen drei Teile, erst dann gibt es den neuen Gürtel. Reine Logik ohne Grafik (tests/pruefung.mjs).
// Pratzen und Bretter laufen über js/pratze.js und js/bruch.js, der Kampf über die normale Kampflogik. Kampfregeln bleiben unberührt.
// Der Stand liegt in cfg.tour.pruef: teil = nächster Teil (0 bis 2), v = Anläufe insgesamt, pech = verlorene Prüfungskämpfe in Folge
export const TEILE=['Pratzen','Bretter','Kampf'],SEKUNDEN=45,AUSZEICHNUNG=2;
// Je Gürtel: Pratzen (nötige Treffer von zehn, Zeit je Pratze, Lagen), Bretter (Tritt und Anzahl, grünes Feld, Tempo des Zeigers). Es wird Schritt für Schritt schwerer
const P=[
  {noetig:6,frist:3.6,hilfe:true,lagen:['bauch','vorn'],plan:[['ap',1],['dollyo',1],['yop',1]],feld:.34,tempo:1.7},
  {noetig:7,frist:3.0,lagen:['bauch','vorn','kopf'],plan:[['dollyo',1],['naeryo',1],['yop',2]],feld:.32,tempo:1.8},
  {noetig:7,frist:2.6,plan:[['dollyoH',1],['dwit',1],['yop',2]],feld:.30,tempo:1.9},
  {noetig:7,frist:2.2,plan:[['naeryo',2],['dollyoH',1],['dwit',2]],feld:.28,tempo:2.0},
  {noetig:8,frist:1.9,plan:[['huryeo',1],['yop',2],['dwit',3]],feld:.26,tempo:2.15},
  {noetig:8,frist:1.7,plan:[['dollyoH',2],['huryeo',2],['dwit',4]],feld:.24,tempo:2.3}];
export const stufen=belt=>{const p=P[Math.max(0,Math.min(5,belt))];return{
  pratzen:{name:'Gürtelprüfung',pruef:true,anzahl:10,noetig:p.noetig,hilfe:!!p.hilfe,lagen:p.lagen,frist:()=>p.frist},
  bretter:{name:'Gürtelprüfung',pruef:true,leben:3,plan:p.plan,feld:i=>p.feld-.015*i,tempo:i=>p.tempo+.08*i}}};
// Was ist zu tun? Kurzer Satz je Teil
export function aufgabe(belt,teil){const s=stufen(belt);if(teil===0)return`Triff ${s.pratzen.noetig} von ${s.pratzen.anzahl} Pratzen mit dem passenden Tritt`;
  if(teil===1){const n=s.bretter.plan.reduce((a,x)=>a+x[1],0);return`Zerbrich ${n} Bretter mit ${s.bretter.plan.length} Tritten, drei Versuche`}return`Gewinne eine kurze Runde von ${SEKUNDEN} Sekunden`}
export const neu=()=>({teil:0,v:0,pech:0});
// Neuer Gürtel nach bestandener Prüfung
export const ziel=t=>t.belt>=5?6:t.belt+1;
// Gespeicherten Stand nur übernehmen, wenn er zum Turnierstand passt
export const heil=t=>{const p=t?.pruef;return!!p&&!t.black&&t.stage===2&&[0,1,2].includes(p.teil)&&Number.isInteger(p.v)&&p.v>=0&&Number.isInteger(p.pech)&&p.pech>=0};
export const start=t=>{t.pruef.v++};
// Ergebnis eines Teils eintragen. Nicht geschafft: nur dieser Teil wird wiederholt. Nach dem letzten Teil gibt es den Gürtel
export function trage(t,ok){const p=t.pruef,r={teil:p.teil,ok,fertig:false,belt:null,meister:false,sterne:0};if(!ok){if(p.teil===2)p.pech++;return r}
  if(p.teil<2){p.teil++;return r}
  r.fertig=true;r.belt=ziel(t);r.sterne=p.v<=TEILE.length?AUSZEICHNUNG:0;t.stars=(t.stars||0)+r.sterne;delete t.pruef;t.stage=0;t.pech=0;if(t.belt>=5){r.meister=true;t.champ=(t.champ||0)+1;t.black=true;t.belt=0}else t.belt++;return r}
