// Hörprobe: alte und neue Klänge nebeneinander anhören und auswählen. Die Auswahl gilt sofort im Spiel und nur auf diesem Gerät.
import {S,setKlang,vorspannTon,crowdLevel,cheer,music,at,tonBereit} from './audio.js';
export const NAMEN={alt:'Alt',knackig:'Knackig',wuchtig:'Wuchtig',neu:'Neu',aus:'Ohne',kurz:'Kurz',lang:'Lang'};
// Voreinstellung nach der Hörprobe vom 24.12.2026. Den Vorspann liest js/vorspann.js selbst, dort steht dieselbe Voreinstellung noch einmal
export const STD={treffer:'neu',luft:'neu',matte:'neu',schrei:'kurz',schmerz:'neu',signal:'neu',menuemusik:'neu',vorspann:'neu',auftakt:'neu'};
const NOTE={gut:'Gut',gehtso:'Geht so',schlecht:'Schlecht'};let lauf=[];const spaeter=(f,ms)=>lauf.push(setTimeout(f,ms)),stopp=()=>{lauf.forEach(clearTimeout);lauf=[]};
// je Gruppe: Titel, Erklärung, Auswahl, Beispiel
export const GRUPPEN=[
 {k:'treffer',t:'Treffer und Blocks',d:'Körper, Kopf, Faust, dann ein Block. Neu = Wuchtig mit neuem Tritt auf die Weste, neuer Faust und neuem Block',w:['alt','knackig','wuchtig','neu'],spiel(){at(0);S.body(.75,'dollyo');S.wucht(.5);spaeter(()=>{S.head(.85,'dollyo');S.wucht(.7)},750);spaeter(()=>{S.body(.95,'dwit');S.wucht(.8)},1500);spaeter(()=>S.body(.52,'jirugi'),2250);spaeter(()=>S.block(),3000)}},
 {k:'luft',t:'Luftzug beim Treten',d:'Zwei schnelle Tritte, ein schwerer',w:['alt','neu'],spiel(){at(0);S.whoosh(.4);spaeter(()=>S.whoosh(.5),550);spaeter(()=>S.whoosh(.95),1150)}},
 {k:'matte',t:'Schritte und Sturz',d:'Aufsetzen, Schritte, dann ein Sturz',w:['alt','knackig','wuchtig','neu'],spiel(){at(0);S.landen();for(let i=0;i<4;i++)spaeter(()=>S.step(),450+i*260);spaeter(()=>S.fall(),1800)}},
 {k:'schrei',t:'Kampfschrei Mann',d:'Drei Stimmen. Kurz = Hap!, Lang = Yaaa!',w:['alt','kurz','lang'],spiel(){at(0);for(let i=0;i<3;i++)spaeter(()=>S.kihap(false,.8,i),i*900)}},
 {k:'schmerz',t:'Schmerz- und Siegesschrei Mann',d:'Drei Stimmen, dann der Sieg',w:['alt','neu'],spiel(){at(0);for(let i=0;i<3;i++)spaeter(()=>S.hurt(false,.8,i),i*900);spaeter(()=>S.victory(false),2700)}},
 {k:'signal',t:'Gong und Signalton',d:'Rundenbeginn, dann Rundenende',w:['alt','neu'],spiel(){S.gong();spaeter(()=>S.buzzer(),2600)}},
 {k:'menuemusik',t:'Musik im Menü',d:'Läuft gleich im Menü weiter',w:['alt','neu'],spiel(){music('menue')}},
 {k:'vorspann',t:'Ton zum Vorspann',d:'Rund 5 Sekunden, Neu = mit Trommel',w:['aus','alt','neu'],spiel(w){if(w!=='aus')vorspannTon(w)}},
 {k:'auftakt',t:'Trommel vor dem Kampf',d:'Zwei Schläge, bevor es losgeht',w:['aus','neu'],spiel(w){if(w==='neu')S.auftakt()}}];
export const NOTEN=[
 {k:'kihap_f',t:'Kampfschrei Frau',spiel(){for(let i=0;i<3;i++)spaeter(()=>S.kihap(true,.8,i),i*750)}},
 {k:'publikum',t:'Publikum',spiel(){crowdLevel(.09,.2);spaeter(()=>cheer(1),900);spaeter(()=>S.ooh(.8),3800);spaeter(()=>crowdLevel(.03),5600)}},
 {k:'musik',t:'Musik im Kampf',spiel(){music('kampf',.4);spaeter(()=>music('menue'),7000)}}];
// Auswahl im Speicher -> Klangsatz. Beim Luftzug sind beide neuen Mischungen gleich
const OHNESATZ=['vorspann','auftakt'];export const satz=(g,w)=>g==='luft'?(w==='neu'?'wuchtig':'alt'):w;
// Ausgetauschte Klänge vom 25.12.2026 sollen auf allen Geräten ankommen: ältere eigene Auswahl in diesen Gruppen einmal zurücksetzen
export const ladeWahl=c=>{if((c.klangV||0)<2){c.klangV=2;if(c.klang){c.klang={...c.klang};delete c.klang.treffer;delete c.klang.matte}}for(const g of GRUPPEN)if(!OHNESATZ.includes(g.k))setKlang(g.k,satz(g.k,c.klang?.[g.k]||STD[g.k]))};
export const text=c=>['Hörprobe Chagi:',...GRUPPEN.map(g=>`${g.t}: ${NAMEN[c.klang?.[g.k]]||NAMEN[STD[g.k]]+' (Voreinstellung)'}`),...NOTEN.map(n=>`${n.t}: ${NOTE[c.klang?.[n.k]]||'nicht bewertet'}`)].join('\n');
export const seite=c=>{const k=c.klang||{};return`<div class="scr dark hp"><h2>Hörprobe</h2><p class="note">Tippe auf einen Klang: Du hörst ihn, und er gilt sofort im Spiel, nur auf diesem Gerät. Am besten einmal am Handy und einmal am PC hören.</p>
 ${GRUPPEN.map(g=>`<div class="opt"><div>${g.t}<small>${g.d}</small></div><div class="seg">${g.w.map(w=>`<button data-a="w" data-v="${g.k}:${w}" class="${(k[g.k]||STD[g.k])===w?'on':''}">${NAMEN[w]}</button>`).join('')}</div></div>`).join('')}
 <h3>Noch nicht neu gemacht: Wie findest du die?</h3>${NOTEN.map(n=>`<div class="opt"><div>${n.t}</div><div class="row hn"><button class="b s" data-a="h" data-v="${n.k}">▶ Anhören</button><div class="seg">${Object.entries(NOTE).map(([w,t])=>`<button data-a="n" data-v="${n.k}:${w}" class="${k[n.k]===w?'on':''}">${t}</button>`).join('')}</div></div></div>`).join('')}
 <div class="row" style="margin-top:16px"><button class="b p s" data-a="co">Ergebnis kopieren</button><button class="b s" data-a="b">Zurück</button></div><p class="note" id="hpk" role="status"></p></div>`};
export const griffe=(c,save,zurueck,neuZeigen)=>({async w(v){const[g,w]=v.split(':'),G=GRUPPEN.find(x=>x.k===g);stopp();c.klang={...c.klang,[g]:w};save();neuZeigen();if(!OHNESATZ.includes(g))await setKlang(g,satz(g,w));if(tonBereit()||g==='vorspann')G.spiel(w)},
  h(v){stopp();NOTEN.find(n=>n.k===v).spiel()},n(v){const[k,w]=v.split(':');c.klang={...c.klang,[k]:w};save();neuZeigen()},
  async co(){const t=text(c),p=document.getElementById('hpk');try{await navigator.clipboard.writeText(t);p.textContent='Kopiert. Füge es einfach bei Claude ein.'}catch{p.textContent=t}},b(){stopp();crowdLevel(.03);music(c.music?'menue':false);zurueck()}});
