// Ton im Spiel: alle Geräusche im Kampf und die Szenen (Einlauf, Runde, Sieg …). Echte Aufnahmen, siehe ton/QUELLEN.md.
// Mischpult und Hall: js/pult.js. Publikum: js/publikum.js. Musik: js/musik.js. Laden und Auspacken: js/tonlader.js.
import {tonLaden,darf,hole,packeAus,sammlung,vorlauf,knack,adresse} from './tonlader.js';
import {bauePult} from './pult.js';
import {bauePublikum} from './publikum.js';
import {baueMusik,baueLied} from './musik.js';
export {tonLaden};
let ac,P,Pu,Mu,ready=false,grund=null,trommel=null,vol=.8,last={},musikAn=true,offenSz=null,stand=.03;const R=Math.random,spar=!!globalThis.STUFE?.leicht;
// Regler, die auch schon gelten, bevor der Ton an ist
const PULT={bild:'gross',halle:'verein',musik:.7,menge:.7};
// Klangsätze: „alt“ steckt in klang.mp3. „neu“ heißt je nach Gruppe: vom Besitzer ausgesucht (eigen), echter Tritt auf die Weste (echt), Kopftreffer ohne nachklingenden Ton (nah), Frauenstimmen (frau). Voreinstellung in js/hoerprobe.js; geladen wird nur, was gewählt ist
const GRUPPE={weste:'treffer',leicht:'treffer',kopf:'treffer',block:'treffer',zug:'luft',schwer:'luft',schritt:'matte',sturz:'matte',km0_:'schrei',km1_:'schrei',km2_:'schrei',holz:'holz',klopf:'holz'},W={holz:'alt',treffer:'alt',luft:'alt',matte:'alt',schrei:'alt',schmerz:'alt',signal:'alt',frau:'alt',menge:'neu',kampfmusik:'neu',menuemusik:'neu',hall:'neu'},SATZ={},vorab={};
// EIGEN: Klang -> [Name in klang_eigen, Lautstärke gegenüber dem alten Klang]. Wofür es bei „neu“ keinen gibt, kommt der Klang aus dem Grundsatz
const GRUND={treffer:'wuchtig'},EIGEN={leicht:['leicht',.89],block:['block',.86],sturz:['sturz',.96],gong:['gong',.89],signal:['signal',1.41],sm:['schmerz',.96],jm:['sieg',.97]},EG={leicht:'treffer',block:'treffer',sturz:'matte',gong:'signal',signal:'signal',sm:'schmerz',jm:'schmerz'},art=g=>W[g]==='neu'?GRUND[g]||'alt':W[g];
const holeSatz=n=>vorab[n]??=Promise.all([hole(`klang_${n}.json`,'json'),hole(`klang_${n}.mp3`)]).catch(()=>{delete vorab[n]}),offen=n=>{const v=holeSatz(n);return ac&&grund?v.then(()=>SATZ[n]??=sammlung(ac,'klang_'+n)).then(q=>{q.da=q;SATZ[n]=q}).catch(()=>{delete SATZ[n]}):v};
const braucht=(g,n)=>({treffer:n==='neu'?['eigen','echt','nah','wuchtig']:[n],matte:n==='neu'?['eigen']:[n],signal:n==='neu'?['eigen']:[],schmerz:n==='neu'?['eigen']:[],frau:n==='neu'?['frau']:[]}[g]||(['menge','kampfmusik','menuemusik','hall'].includes(g)?[]:[n])).filter(x=>x!=='alt');
export function setKlang(g,n){if(!(g in W))return Promise.resolve();W[g]=n;if(g==='menge')return Pu?.waehle(n)||Promise.resolve();if(g==='menuemusik'||g==='kampfmusik'){const k=g==='menuemusik'?'menue':'kampf';if(Mu)Mu.neuWaehlen(k,n);return n==='neu'&&k==='kampf'&&Mu?Mu.laden():Promise.resolve()}if(g==='hall'){P?.halle(PULT.halle,n!=='alt');return Promise.resolve()}return Promise.all(braucht(g,n).map(offen))}
// Gleich nach den Figuren holen, was gebraucht wird: erst Schläge und Stimmen, dann Publikum, dann Musik
const grundDatei=darf.then(()=>Promise.all([hole('klang.json','json'),hole('klang.mp3'),hole('trommel.mp3')])).catch(()=>null);
grundDatei.then(()=>Promise.all(['nah',...Object.keys(W).flatMap(g=>braucht(g,W[g]))].map(holeSatz))).then(()=>{const N=[];if(W.menge==='neu')N.push('menge_0.mp3','menge_1.mp3','menge_2.mp3','rufe.mp3');else N.push('menge.mp3','jubel.mp3','beifall.mp3','raunen.mp3');if(W.kampfmusik==='neu')N.push('kampf_puls.mp3','kampf_druck.mp3','kampf_finale.mp3','akzente.mp3');for(const n of N)hole(n).catch(()=>{})});
export function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();P=bauePult(ac);P.halle(PULT.halle,W.hall!=='alt');P.klangbild(PULT.bild);P.laut(vol);for(const k of['musik','menge'])P.regler(k,PULT[k]);
  Pu=bauePublikum(ac,P,spar);Mu=baueMusik(ac,P,spar);Mu.erlaubt(musikAn);Mu.wahl.menue=W.menuemusik;Mu.wahl.kampf=W.kampfmusik;
  grundDatei.then(async L=>{if(!L)return;const d=await packeAus(ac,L[1]);vorlauf.setze(knack(d,L[0].weste0[0]));grund={d,p:L[0],v:vorlauf.fuer(44100)};
    await Promise.all([packeAus(ac,L[2]).then(t=>trommel=t),...new Set(['nah',...Object.keys(W).flatMap(g=>braucht(g,W[g]))])].map(x=>typeof x==='string'?offen(x):x));ready=true;
    Pu.stimmung(stand);if(offenSz){const s=offenSz;offenSz=null;s()}await Pu.waehle(W.menge);if(W.kampfmusik==='neu')await Mu.laden()}).catch(()=>{ready=!!grund})}
export const setVolume=v=>{vol=v;P?.laut(v)};
// 'handy' für den eingebauten Lautsprecher, 'gross' für Kopfhörer und Boxen; halle: Name aus js/turnier.js; musik und menge: 0 bis 1, 0,7 ist die gedachte Mischung
export const setPult=o=>{for(const k in o){if(PULT[k]===o[k])continue;PULT[k]=o[k];if(!P)continue;if(k==='bild')P.klangbild(o[k]);else if(k==='halle')P.halle(o[k],W.hall!=='alt');else P.regler(k,o[k])}};
export function suspend(b){if(ac)b?ac.suspend():ac.resume();Mu?.pause(b)}
export const crowdLevel=(v,t=.8)=>{stand=v;Pu?.stimmung(v,t)},cheer=(k=1,treffer=false)=>Pu?.jubel(k,treffer);
// Ort und Tempo des nächsten Klangs: x von links (-1) nach rechts (1), rate <1 in der Zeitlupe
let px=0,rate=1;export const at=(x,r=1)=>{px=Math.max(-1,Math.min(1,x));rate=r};
const neu=g=>{const a=art(g);return a!=='alt'&&SATZ[a]?.da?a:null},eig=k=>W[EG[k]]==='neu'&&SATZ.eigen?.da,nah=()=>SATZ.nah?.da;
// Welche Aufnahme gilt für den Klang n? Gibt {d Klang, p Stelle, v Vorlauf, g Lautstärke} zurück
function finde(n,alt){const st=n.replace(/\d*_?\d*$/,'');let q=null,k=n,g=1,ei=false;
  if(!alt){if(EIGEN[st]&&eig(st)){q=SATZ.eigen.da;k=EIGEN[st][0];g=EIGEN[st][1];ei=true}
    else if(W.treffer==='neu'&&st==='weste'&&SATZ.echt?.da){q=SATZ.echt.da;g=.86}
    else if(W.treffer==='neu'&&st==='kopf'&&nah()){q=SATZ.nah.da;g=1.45}
    else if(/^[ksj]f\d_/.test(n)&&W.frau==='neu'&&SATZ.frau?.da)q=SATZ.frau.da;
    else{const G=GRUPPE[n.replace(/\d+$/,'')],a=G&&neu(G);if(a)q=SATZ[a].da;else if(!grund?.p[n]&&nah())q=SATZ.nah.da}}
  q??=grund;return q?.p[k]?{d:q.d,p:q.p[k],v:q.v,g,ei,st}:null}
function play(n,g=1,{r=1,wet=.25,when=0,pan=px,dur,alt,bus}={}){if(!ready)return;const q=finde(n,alt);if(!q)return;g*=q.g;if(q.ei){wet=.3;dur=0;r=q.st==='sm'?[1,.93,1.07][+n[2]]*(.98+R()*.04):['gong','signal','jm'].includes(q.st)?1:.95+R()*.1}
  const s=ac.createBufferSource(),e=ac.createGain(),t=ac.currentTime+when;s.buffer=q.d;s.playbackRate.value=r*rate;e.gain.value=g;let o=s;
  // Von den ausgesuchten Schlägen gibt es je nur eine Aufnahme. Kleine Unterschiede in der Klangfarbe, damit sich zwei Schläge nie genau gleichen
  if(q.ei&&['leicht','block','sturz'].includes(q.st)){const a=ac.createBiquadFilter(),b=ac.createBiquadFilter();a.type='peaking';a.frequency.value=320*2**(R()*3.3);a.Q.value=.8;a.gain.value=(R()*2-1)*4;b.type='highshelf';b.frequency.value=3200;b.gain.value=(R()*2-1)*3;o.connect(a).connect(b);o=b}
  o.connect(e);o=e;if(ac.createStereoPanner){const w=ac.createStereoPanner();w.pan.value=pan*.55;e.connect(w);o=w}o.connect(bus||P.nah);if(wet){const w=ac.createGain();w.gain.value=wet;o.connect(w).connect(P.hall)}s.start(t,q.p[0]+q.v-.001,dur||q.p[1]+.03);return s}
const any=(n,c)=>{let i=R()*c|0;if(i===last[n])i=(i+1)%c;last[n]=i;return n+i},cnt=(n,p)=>{let i=0;while(p?.[n+i])i++;return i};
// Kurze reine Töne für Menü und Punkte, tiefe für den Druck unter Treffern
function tone(t,type,f0,f1,d,p,a=.003,wet=0,bus=P.taste){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d*.7);const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d);o.connect(g);g.connect(bus);if(wet){const w=ac.createGain();w.gain.value=wet;g.connect(w).connect(P.hall)}o.start(t);o.stop(t+d+a+.05)}
const now=()=>ac.currentTime+.001,duck=(k=1)=>P.platz(k);
let rb;// gefiltertes Rauschen mit weichem Anfang, Ersatz, falls die Aufnahmen fehlen: t Start, d Dauer, f0–f1 Tonlage, g Lautstärke, a Anstieg
function rausch(t,d,f0,f1,g,a){if(!rb){const n=ac.sampleRate;rb=ac.createBuffer(1,n,n);const x=rb.getChannelData(0);for(let i=0;i<n;i++)x[i]=R()*2-1}const s=ac.createBufferSource(),h=ac.createBiquadFilter(),l=ac.createBiquadFilter(),e=ac.createGain();s.buffer=rb;h.type='highpass';h.frequency.value=f0;l.type='lowpass';l.frequency.setValueAtTime(f1,t);l.frequency.exponentialRampToValueAtTime(f1*.6,t+d+a);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(.0004,t+a+d);let o=e;s.connect(h).connect(l).connect(e);if(ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=px*.55;e.connect(q);o=q}o.connect(P.nah);s.start(t,R()*.5,a+d+.05)}
let klatschT=-1;
export const S={
  // je Tritt eigener Klang: Ap kurz und spitz, Dollyo klatscht, Yop und Dwit dumpf und tief, Faust trocken
  body(p=.6,tech=''){if(!ac)return;const h=p>.62;
    if(neu('treffer')){const w=neu('treffer')==='wuchtig',l=tech==='jirugi'||p<.45,t={ap:1.09,dollyo:1.02,yop:.90,dwit:.83,naeryo:.90,huryeo:.96,jirugi:.92}[tech]||1;play(any(l?'leicht':'weste',l?4:6),(w?.62:.50)+(w?.42:.36)*p,{r:t-.04*p+R()*.05,wet:.22+.10*p});if(tech==='yop'||tech==='dwit')tone(now(),'sine',150,58,.14,(w?.34:.18)*p,.003,.08,P.nah);if(h)duck(p);return}
    if(tech==='ap'){play(any('leicht',4),.62+.4*p,{r:1.10+R()*.08,wet:.28});play(any('block',4),.20,{r:1.35+R()*.1,wet:.2});return}
    if(tech==='jirugi'){play(any('leicht',4),.70,{r:.86+R()*.06,wet:.14,dur:.16});return}
    if(tech==='yop'||tech==='dwit'){play(any('weste',6),.62+.5*p,{r:.80-.05*p+R()*.04,wet:.36});play(any('leicht',4),.45,{r:.62,wet:.2,when:.006});tone(now(),'sine',tech==='dwit'?84:98,40,.16,.30*p,.004,.1,P.nah);if(h)duck();return}
    if(tech==='dollyo'){play(any('weste',6),.55+.5*p,{r:1.12-.08*p+R()*.06,wet:.34});play(any('block',4),.34,{r:1.55+R()*.15,wet:.35,dur:.12});return}
    play(h?any('weste',6):any(p>.45?'weste':'leicht',p>.45?6:4),.55+.55*p,{r:1.08-.16*p+R()*.06,wet:.3});if(h)duck()},
  head(p=.8,tech=''){if(!ac)return;if(neu('treffer')){const w=neu('treffer')==='wuchtig';const n6=W.treffer==='neu'&&nah();play(any('kopf',n6?6:5),(w?.66:.54)+(w?.40:.34)*p,{r:(tech==='naeryo'?.87:tech==='huryeo'?.94:1.03)-.05*p+R()*.04,wet:n6?.40:.34});if(tech==='naeryo'||tech==='huryeo')play(any('weste',6),.22,{r:.86,wet:.25,when:.007});duck(.7+.5*p);return}const t=tech==='naeryo'?.84:tech==='huryeo'?.92:1.06;play(any('kopf',5),.62+.45*p,{r:t-.10*p+R()*.05,wet:.42});if(tech==='naeryo')play(any('weste',6),.38,{r:.78,wet:.3,when:.008});if(tech==='huryeo')play(any('block',4),.40,{r:1.3,wet:.5});duck()},
  // Anzugstoff: Rascheln beim Ansatz, trockenes Schnalzen bei gestrecktem Bein
  stoff(p=.5){if(!ac)return;if(ready&&nah()){play(any('stoff',6),.05+.07*p,{r:.9+R()*.2,wet:.06});return}rausch(now(),.16+.08*p,900,2600,.030+.028*p,.05)},
  schnalzen(p=.5){if(!ac)return;if(ready&&nah()){play(any('knall',6),.10+.17*p,{r:.92+R()*.16,wet:.16,when:.012});return}rausch(now()+.012,.045,2200,5200,.10+.13*p,.0015);play(any('leicht',4),.07+.08*p,{r:2.3+R()*.4,wet:.3,dur:.05,when:.012,alt:1})},
  // Aufsetzen nach dem Tritt
  landen(){if(!ac)return;neu('matte')?play(any('schritt',6),.34+R()*.1,{r:.72+R()*.1,wet:.18}):play(any('schritt',6),.17+R()*.05,{r:.62+R()*.1,wet:.16})},
  // hörbares Ausatmen, wenn der Kämpfer müde ist
  atem(p=.5,female){if(!ac)return;if(ready&&nah()){play(any(female?'atemf':'atemm',4),.05+.11*p,{r:.95+R()*.1,wet:.05,bus:P.stimme});return}const f=female?1.25:1;rausch(now(),.30,650*f,1500*f,.018+.035*p,.09)},
  block(){if(!ac)return;play(any('block',4),.62,{r:.95+R()*.12,wet:.25})},
  whoosh(p=.5){if(!ac)return;p>.55?play(any('schwer',3),.23+.24*p,{r:.95+R()*.15,wet:.12}):play(any('zug',5),.21+.31*p,{r:.9+R()*.25,wet:.1})},
  // Bruchtest: n Bretter brechen kurz nacheinander; n=0 heißt, das Brett hält
  bruch(n=1){if(!ac)return;if(!n){play(any('klopf',3),.8,{wet:.3});return}for(let i=0;i<Math.min(3,n);i++)play(any('holz',5),i?.55:.95,{r:1.04-.07*i+R()*.06,wet:.38,when:i*.028});if(n>1)tone(now(),'sine',120,46,.18,.3,.003,.1,P.nah);duck()},
  whiff(){if(!ac)return;play(any('zug',5),.3,{r:.8+R()*.15,wet:.1})},
  step(){if(!ac)return;play(any('schritt',6),(neu('matte')?.15:.07)+R()*.05,{r:.85+R()*.3,wet:.12})},
  // tiefer Druck unter harten Treffern, den man eher spürt als hört
  wucht(p=.6){if(!ac)return;const t=now();if(neu('treffer')){const w=neu('treffer')==='wuchtig';tone(t,'sine',118,46,.17,(w?.42:.22)*p,.003,.1,P.nah);return}tone(t,'sine',92,38,.19,.55*p,.004,.12,P.nah)},
  // Herzschlag, wenn die Kraft fast weg ist
  herz(){if(!ac)return;tone(now(),'sine',62,44,.10,.22,.008,0,P.nah);tone(now()+.17,'sine',56,40,.12,.16,.008,0,P.nah)},
  // Fans klatschen im Takt für ihre Seite
  klatsch(x=0,n=3){if(!ac||!ready)return;if(!nah()){for(let i=0;i<n;i++)for(let k=0;k<3;k++)play(any('leicht',4),.10,{r:2.1+R()*.5,wet:.7,when:i*.36+R()*.035,pan:x*.8+R()*.3-.15,dur:.12,alt:1});return}
    // läuft Musik, klatschen sie auf den Schlag; zwei Klatscher auf demselben Schlag werden einer
    const s=Mu.SCHLAG,b=Mu.bisSchlag(n===1?.5:1);for(let i=0;i<n;i++){const w=(b??0)+i*(b===null?.38:s),t=ac.currentTime+w;if(n===1&&Math.abs(t-klatschT)<.12)continue;klatschT=t;for(const u of[0,1])play(any('klatsch',6),u?.10:.17,{r:.94+R()*.12,wet:.34,when:w+u*(.012+R()*.02),pan:x*.9+(u?-.5*x:0),bus:P.menge})}},
  fall(){if(!ac)return;play(any('sturz',3),1,{r:.95+R()*.1,wet:.45})},
  tick(){if(!ac)return;tone(now(),'sine',1250,1240,.05,.09)},
  ui(){if(!ac)return;play(any('block',4),.22,{r:1.7,wet:.04,pan:0,dur:.09,alt:1,bus:P.taste})},
  ok(){if(!ac)return;play('weste0',.35,{r:1.25,wet:.2,pan:0,alt:1,bus:P.taste});tone(now()+.02,'sine',660,662,.2,.06,.004,.2);tone(now()+.1,'sine',990,992,.26,.06,.004,.2)},
  buzzer(){if(!ac)return;if(eig('signal')){play('signal',.32,{pan:0});return}const t=now(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=2100;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.012);g.gain.setValueAtTime(.16,t+.8);g.gain.linearRampToValueAtTime(0,t+.86);for(const[q,a]of[[233,.5],[234.6,.5],[349.5,.35],[466.8,.3]]){const o=ac.createOscillator(),k=ac.createGain();o.type='square';o.frequency.value=q;k.gain.value=a;o.connect(k).connect(f);o.start(t);o.stop(t+.9)}f.connect(g);g.connect(P.nah);const w=ac.createGain();w.gain.value=.4;g.connect(w).connect(P.hall)},
  // Zwei Trommelschläge, bevor es losgeht
  auftakt(){if(!ready||!trommel)return;const s=ac.createBufferSource(),e=ac.createGain(),w=ac.createGain();s.buffer=trommel;e.gain.value=.85;w.gain.value=.12;s.connect(e).connect(P.nah);e.connect(w).connect(P.hall);s.start()},
  gong(){if(!ac)return;play('gong',.75,{wet:.6,pan:0})},
  point(n=1){if(!ac)return;const t=now()+.05;for(let i=0;i<Math.min(3,n);i++){const f=880*(1+i*.26);tone(t+i*.075,'sine',f,f*1.001,.17,.055,.003,.10);tone(t+i*.075,'sine',f*3,f*3,.05,.012,.002)}},
  ooh(p=.5){if(ac&&ready)Pu.raunen(p)},
  drum(p=1){if(ac)play('sturz0',.6*p,{r:.7,wet:.6,pan:0,alt:1})},
  // Stimmen: voice 0–2 wählt den Sprecher
  kihap(female,strong=.6,voice=0){if(!ac)return;const n=`k${female?'f':'m'}${voice%3}_`,w=!female&&neu('schrei'),fr=female&&W.frau==='neu'&&SATZ.frau?.da,c=cnt(n,w?SATZ[w].da.p:fr?fr.p:grund?.p);if(c)play(any(n,c),(.42+.5*strong)*(w?.86:fr?.80:1),{r:.97+R()*.06,wet:.34,bus:P.stimme})},
  hurt(female,p=.6,voice=0){if(!ac)return;const n=`s${female?'f':'m'}${voice%3}_`,fr=female&&W.frau==='neu'&&SATZ.frau?.da,c=cnt(n,fr?fr.p:grund?.p);if(c)play(any(n,c),(.34+.4*p)*(fr?.8:1),{r:.97+R()*.06,wet:.3,when:.05,bus:P.stimme})},
  victory(female){if(!ac)return;play(any(female?'jf0_':'jm0_',3),.7,{wet:.4,when:.35,pan:0,bus:P.stimme})},
};
// Zeitlupe: Halle und Musik werden für s Sekunden dumpf und langsam, dann bricht alles wieder los
let zT=0,zBis=0;const offenKlingen=()=>{clearTimeout(zT);zBis=0;P.dumpf(false);Mu.tempo(1,.3);Pu.tempo(1,.16)};
export function zeitlupe(s=1){if(!ac||!ready)return;P.dumpf(true);Mu.tempo(.55,.10);Pu.tempo(.72,.05);clearTimeout(zT);zBis=ac.currentTime+s;zT=setTimeout(offenKlingen,s*1000)}
// Wiederholung in Zeitlupe: Halle und Musik treten zurück, bis sie vorbei ist
export const wiederholung=an=>{if(!ac||!ready)return;if(!an)return offenKlingen();clearTimeout(zT);P.dumpf(true,900,.08);Mu.tempo(.6,.15);Pu.tempo(.75,.1)};
export const entscheidung=()=>{if(!ac||!ready)return;P.platz(1.7);Mu.akzent('wucht',-1)};
// ---- Szenen: Musik und Publikum zu einem Abschnitt des Spiels. Die alte Kampfmusik läuft wie früher einfach durch
export const setMusik=b=>{musikAn=!!b;Mu?.erlaubt(musikAn)};
let pauseT=0,welleT=0;
// Kommt eine Szene, bevor der Ton fertig geladen ist, wird die letzte gemerkt und danach nachgeholt
export function szene(n,o={}){if(!ac||!ready){if(n!=='bereit'){const T=performance.now();offenSz=()=>{const t=(performance.now()-T)/1000;n==='start'&&o.t&&t>o.t?szene('los',{runde:true}):szene(n,{...o,t:o.t&&o.t-t})}}return}clearTimeout(pauseT);const rest=n==='runde'?Math.max(0,zBis-ac.currentTime):0;if(n!=='halt'&&!rest)offenKlingen();const M=musikAn,alt=W.kampfmusik==='alt';
  switch(n){
  // t: Sekunden bis „Joon-bi“, trommel: die eigene Trommel des Besitzers spielt gerade
  case'start':if(o.art==='training'){Mu.still();crowdLevel(.015);return}crowdLevel(o.art==='uebung'?.06:.075);
    if(o.art==='uebung'||alt){if(M)Mu.spiele('kampf',.13);Mu.spannung(alt?.12:.34);if(o.art==='uebung')return}else{Mu.still();if(M){Mu.laden();if(o.t>5.5){const ab=o.trommel&&o.t<7?2.83:0;Mu.stueck('einlauf',{ab,in:Math.max(0,o.t-6+ab),laut:-4.5})}}}
    if(o.t>3){Pu.welle(o.t+.92);welleT=ac.currentTime+o.t+.92}return;
  case'bereit':if(alt||!M)return;Mu.stueckAus(.25);if(o.runde)Mu.akzent('bereit',-3);return;
  case'los':if(welleT-ac.currentTime>.8)Pu.welleAus();welleT=0;if(alt||!M)return;if(o.runde){Mu.stueckAus(.08);Mu.akzent('los',-3);Mu.still(.05);Mu.spiele('kampf')}else Mu.ruhig(false);return;
  case'halt':if(alt)return;Mu.ruhig(true);if(o.zaehlt)P.dumpf(true,1500,.25);return;
  case'runde':if(alt||!M)return;Mu.still(rest?.6:.22);pauseT=setTimeout(()=>Mu.akzent(o.gut?'runde_gut':'runde_schlecht',-3.5),rest*1000);return;
  case'pause':if(alt||!M)return;pauseT=setTimeout(()=>{Mu.spiele('kampf');Mu.ruhig(true);pauseT=setTimeout(()=>Mu.ruhig(true),300)},1500);return;
  case'guertel':crowdLevel(.09);if(!alt&&M){Mu.still(.2);Mu.stueck('guertel',{laut:-2.5})}return;
  case'tanz':crowdLevel(.10);if(o.art==='rock'||!alt)Mu.still(.35);else if(M)Mu.spiele('kampf',.05);return;
  case'ergebnis':crowdLevel(o.gut?.075:.04);if(!alt&&M){Mu.still(.35);Mu.stueck(o.gut?'sieg':'niederlage',{laut:o.gut?-4:-3,in:.15})}return;
  case'ruhe':crowdLevel(.03);if(M)Mu.spiele('menue');else Mu.still();return}}
// Spiel angehalten: Halle und Musik klingen wie hinter einer Tür
export const pauseTon=an=>{if(!ac||!ready)return;P.dumpf(an,650,.1)};
export const spannung=v=>{crowdLevel(.055+.115*v,.9);if(musikAn)Mu?.spannung(v)};
// einfache Wahl für Einstellungen und Hörprobe: true oder 'menue', 'kampf', false
export function music(k,g=null){if(!ac||!ready){offenSz=()=>music(k,g);return}k?Mu.spiele(k,g):Mu.still()}
export const lied=baueLied(()=>({ac,P}));
// für die Hörprobe und die Prüfungen
export const stueckProbe=n=>{if(!ac||!ready)return;crowdLevel(.05);Mu.still(.2);n.startsWith('runde')?Mu.akzent(n,-2,true):Mu.stueck(n,{laut:-3,trotzdem:true})};
export const musikStand=()=>Mu?{laeuft:Mu.laeuft,stueck:Mu.stueckName,schichten:Mu.schichten}:null;

// Vorspann-Ton zum Anhören in der Hörprobe
let vsp;export function vorspannTon(w){vsp?.pause();vsp=new Audio(adresse(w==='alt'?'vorspann.mp3':'vorspann_neu.mp3').href);vsp.volume=Math.min(1,vol);return vsp.play().catch(()=>{})}
export const tonBereit=()=>ready;
