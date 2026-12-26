// Hörprobe: alte und neue Klänge nebeneinander anhören und auswählen. Die Auswahl gilt sofort im Spiel und nur auf diesem Gerät.
import {S,setKlang,vorspannTon,crowdLevel,cheer,music,spannung,stueckProbe,at,tonBereit} from './audio.js';
export const NAMEN={alt:'Alt',knackig:'Knackig',wuchtig:'Wuchtig',neu:'Neu',aus:'Ohne',kurz:'Kurz',lang:'Lang'};
// Voreinstellung nach der Hörprobe vom 24.12.2026; Frauenstimmen, Publikum, Kampfmusik und Hall neu seit 26.12.2026. Den Vorspann liest js/vorspann.js selbst, dort steht dieselbe Voreinstellung noch einmal
export const STD={treffer:'neu',luft:'neu',matte:'neu',schrei:'kurz',schmerz:'neu',signal:'neu',menuemusik:'neu',vorspann:'neu',auftakt:'neu',frau:'neu',menge:'neu',kampfmusik:'neu',hall:'neu'};
const NOTE={gut:'Gut',gehtso:'Geht so',schlecht:'Schlecht'};let lauf=[];const spaeter=(f,ms)=>lauf.push(setTimeout(f,ms)),stopp=()=>{lauf.forEach(clearTimeout);lauf=[]};
// je Gruppe: Titel, Erklärung, Auswahl, Beispiel
export const GRUPPEN=[
 {k:'treffer',t:'Treffer und Blocks',d:'Körper, Kopf, Faust, dann ein Block. Neu = deine Faust und dein Block, echte Tritte auf Weste und Kopf',w:['alt','knackig','wuchtig','neu'],spiel(){at(0);S.body(.75,'dollyo');S.wucht(.5);spaeter(()=>{S.head(.85,'dollyo');S.wucht(.7)},750);spaeter(()=>{S.body(.95,'dwit');S.wucht(.8)},1500);spaeter(()=>S.body(.52,'jirugi'),2250);spaeter(()=>S.block(),3000)}},
 {k:'luft',t:'Luftzug beim Treten',d:'Zwei schnelle Tritte, ein schwerer',w:['alt','neu'],spiel(){at(0);S.whoosh(.4);spaeter(()=>S.whoosh(.5),550);spaeter(()=>S.whoosh(.95),1150)}},
 {k:'matte',t:'Schritte und Sturz',d:'Aufsetzen, Schritte, dann ein Sturz',w:['alt','knackig','wuchtig','neu'],spiel(){at(0);S.landen();for(let i=0;i<4;i++)spaeter(()=>S.step(),450+i*260);spaeter(()=>S.fall(),1800)}},
 {k:'schrei',t:'Kampfschrei Mann',d:'Drei Stimmen. Kurz = Hap!, Lang = Yaaa!',w:['alt','kurz','lang'],spiel(){at(0);for(let i=0;i<3;i++)spaeter(()=>S.kihap(false,.8,i),i*900)}},
 {k:'frau',t:'Stimmen der Frauen',d:'Drei Kampfschreie, ein Schmerzlaut, dann der Sieg',w:['alt','neu'],spiel(){at(0);for(let i=0;i<3;i++)spaeter(()=>S.kihap(true,.8,i),i*850);spaeter(()=>S.hurt(true,.8,0),2700);spaeter(()=>S.victory(true),3500)}},
 {k:'schmerz',t:'Schmerz- und Siegesschrei Mann',d:'Drei Stimmen, dann der Sieg',w:['alt','neu'],spiel(){at(0);for(let i=0;i<3;i++)spaeter(()=>S.hurt(false,.8,i),i*900);spaeter(()=>S.victory(false),2700)}},
 {k:'signal',t:'Gong und Signalton',d:'Rundenbeginn, dann Rundenende',w:['alt','neu'],spiel(){S.gong();spaeter(()=>S.buzzer(),2600)}},
 {k:'menge',t:'Publikum',d:'Ruhig, gespannt, Jubel, Raunen',w:['alt','neu'],spiel(){crowdLevel(.055,.2);spaeter(()=>crowdLevel(.16,.7),2500);spaeter(()=>cheer(1),5000);spaeter(()=>S.ooh(.9),9500);spaeter(()=>crowdLevel(.03),12500)}},
 {k:'kampfmusik',t:'Musik im Kampf',d:'Fängt ruhig an und steigert sich, rund 24 Sekunden',w:['alt','neu'],spiel(){music('kampf');spannung(0);spaeter(()=>spannung(.3),5000);spaeter(()=>spannung(.9),11000);spaeter(()=>{crowdLevel(.03);music('menue')},24000)}},
 {k:'hall',t:'Klang der Halle',d:'Kampfschrei und Kopftreffer mit Nachhall. Neu = jede Halle klingt anders',w:['alt','neu'],spiel(){at(0);S.kihap(false,.9,0);spaeter(()=>{S.head(.95,'dollyo');S.wucht(.8)},1100);spaeter(()=>S.klatsch(.6,3),2300)}},
 {k:'menuemusik',t:'Musik im Menü',d:'Läuft gleich im Menü weiter',w:['alt','neu'],spiel(){music('menue')}},
 {k:'vorspann',t:'Ton zum Vorspann',d:'Rund 5 Sekunden, Neu = mit Trommel',w:['aus','alt','neu'],spiel(w){if(w!=='aus')vorspannTon(w)}},
 {k:'auftakt',t:'Trommel vor dem Kampf',d:'Zwei Schläge, bevor es losgeht',w:['aus','neu'],spiel(w){if(w==='neu')S.auftakt()}}];
// kurze Stücke zum Anhören, sonst müsste man dafür erst gewinnen oder verlieren
export const STUECKE={einlauf:'Einlauf',runde_gut:'Runde gewonnen',runde_schlecht:'Runde verloren',sieg:'Sieg',siegtanz:'Siegestanz',niederlage:'Niederlage',guertel:'Neuer Gürtel'};
// Bewertungen, gehen beim Kopieren des Ergebnisses mit
export const NOTEN={r_frau:'Stimmen der Frauen',r_menge:'Publikum',r_kampfmusik:'Musik im Kampf',r_stuecke:'Kurze Stücke'};
// Auswahl im Speicher -> Klangsatz. Beim Luftzug sind beide neuen Mischungen gleich
const OHNESATZ=['vorspann','auftakt'];export const satz=(g,w)=>g==='luft'?(w==='neu'?'wuchtig':'alt'):w;
// Ausgetauschte Klänge vom 25.12.2026 sollen auf allen Geräten ankommen: ältere eigene Auswahl in diesen Gruppen einmal zurücksetzen
export const ladeWahl=c=>{if((c.klangV||0)<3&&c.klang){c.klang={...c.klang};for(const k of['kihap_f','publikum','musik'])delete c.klang[k]}if((c.klangV||0)>=2)c.klangV=3;if((c.klangV||0)<2){c.klangV=3;if(c.klang){c.klang={...c.klang};delete c.klang.treffer;delete c.klang.matte}}for(const g of GRUPPEN)if(!OHNESATZ.includes(g.k))setKlang(g.k,satz(g.k,c.klang?.[g.k]||STD[g.k]))};
export const text=c=>['Hörprobe Chagi:',...GRUPPEN.map(g=>`${g.t}: ${NAMEN[c.klang?.[g.k]]||NAMEN[STD[g.k]]+' (Voreinstellung)'}`),...Object.entries(NOTEN).map(([k,t])=>`Bewertung ${t}: ${NOTE[c.klang?.[k]]||'keine'}`),`Musik ${Math.round((c.volM??.7)*100)} %, Publikum ${Math.round((c.volP??.7)*100)} %, abgestimmt auf: ${{handy:'Handy',gross:'Kopfhörer, Boxen'}[c.tonBild]||'Auto'}`].join('\n');
export const seite=c=>{const k=c.klang||{};return`<div class="scr dark hp"><h2>Hörprobe</h2><p class="note">Tippe auf einen Klang: Du hörst ihn, und er gilt sofort im Spiel, nur auf diesem Gerät. Am besten einmal am Handy und einmal am PC hören.</p>
 ${GRUPPEN.map(g=>`<div class="opt"><div>${g.t}<small>${g.d}</small></div><div class="seg">${g.w.map(w=>`<button data-a="w" data-v="${g.k}:${w}" class="${(k[g.k]||STD[g.k])===w?'on':''}">${NAMEN[w]}</button>`).join('')}</div></div>`).join('')}
 <h3>Kurze Stücke</h3><div class="row hst">${Object.entries(STUECKE).map(([v,t])=>`<button class="b s" data-a="s" data-v="${v}">▶ ${t}</button>`).join('')}</div>
 <h3>Wie findest du das Neue?</h3>${Object.entries(NOTEN).map(([n,t])=>`<div class="opt"><div>${t}</div><div class="seg">${Object.entries(NOTE).map(([w,b])=>`<button data-a="n" data-v="${n}:${w}" class="${k[n]===w?'on':''}">${b}</button>`).join('')}</div></div>`).join('')}
 <div class="row" style="margin-top:16px"><button class="b p s" data-a="co">Ergebnis kopieren</button><button class="b s" data-a="b">Zurück</button></div><p class="note" id="hpk" role="status"></p></div>`};
export const griffe=(c,save,zurueck,neuZeigen)=>({async w(v){const[g,w]=v.split(':'),G=GRUPPEN.find(x=>x.k===g);stopp();c.klang={...c.klang,[g]:w};save();neuZeigen();if(!OHNESATZ.includes(g))await setKlang(g,satz(g,w));if(tonBereit()||g==='vorspann')G.spiel(w)},
  s(v){stopp();stueckProbe(v);spaeter(()=>music(c.music?'menue':false),{sieg:19500,siegtanz:9500,niederlage:15000,guertel:11000,einlauf:7500}[v]||5200)},n(v){const[k,w]=v.split(':');c.klang={...c.klang,[k]:w};save();neuZeigen()},
  async co(){const t=text(c),p=document.getElementById('hpk');try{await navigator.clipboard.writeText(t);p.textContent='Kopiert. Füge es einfach bei Claude ein.'}catch{p.textContent=t}},b(){stopp();crowdLevel(.03);music(c.music?'menue':false);zurueck()}});
