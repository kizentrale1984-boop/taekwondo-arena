// Musik: Menü, Kampf in drei Schichten (Puls, Druck, Finale), kurze Stücke und das Lied zum Paartanz. Gebaut mit tools/klang/musik.py.
// Die Schichten laufen gleichzeitig und taktgenau. Nach Spannung kommen sie dazu; das Finale setzt immer am Taktanfang ein.
import {hole,packeAus,sammlung,vorlauf,adresse,darf} from './tonlader.js';
const DB=d=>10**(d/20),RAND=.1,SCHLAG=60/132,TAKT=4*SCHLAG,LANG=16*TAKT,NAMEN=['puls','druck','finale'],glatt=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function baueMusik(ac,P,spar){
  const B={},wahl={menue:'neu',kampf:'neu'},G=(w=0)=>{const g=ac.createGain();g.gain.value=w;return g};let men=null,K=null,St=null,laenge=null,url,bereit=null,altB=null,wunsch=null,an=true;
  const ab=(g,z=.35)=>g.gain.setTargetAtTime(0,ac.currentTime,z),weg=(k,z,rest)=>{ab(k.g,z);setTimeout(()=>{rest?.();k.g.disconnect()},z*5000+200)};
  // ---- Menü: das neue Stück läuft als Audio-Element, damit es nicht ausgepackt im Speicher liegt
  const menAus=()=>{if(!men)return;const m=men;men=null;weg(m,.35,()=>{clearInterval(m.i);m.a?.pause();m.s?.stop?.()})};
  const menAn=(laut)=>{if(men)return;const m=men={g:G()};m.g.connect(P.musik);m.g.gain.setTargetAtTime(laut??.42,ac.currentTime,.5);
    if(wahl.menue==='neu'){(url??=hole('menue_neu.mp3','blob').then(b=>URL.createObjectURL(b)).catch(e=>{url=null;throw e})).then(u=>{if(men!==m)return;const a=m.a=new Audio(u);a.loop=true;ac.createMediaElementSource(a).connect(m.g);const los=()=>a.play().catch(()=>{const f=()=>{removeEventListener('pointerup',f,true);if(men===m&&ac.state==='running')a.play().catch(()=>{})};addEventListener('pointerup',f,true)});if(!document.hidden)los()}).catch(()=>{});return}
    altLaden('menue').then(d=>d&&men===m&&(m.s=schleife(d,vorlauf.fuer(44100),laenge.menue,m.g)))};
  const schleife=(d,vor,l,ziel,t=0)=>{const s=ac.createBufferSource();s.buffer=d;s.loop=true;s.loopStart=vor;s.loopEnd=Math.min(d.duration,vor+l);s.connect(ziel);s.start(t||ac.currentTime+.03,vor);return s};
  const altLaden=async n=>{try{laenge??=await hole('laenge.json','json');return B[n]??=await packeAus(ac,await hole(n+'.mp3'),spar?24000:0)}catch{return null}};
  // ---- Kampf
  const laden=()=>bereit??=Promise.all([...NAMEN.map(n=>hole(`kampf_${n}.mp3`).then(b=>packeAus(ac,b,spar?24000:0))),sammlung(ac,'akzente',0,48000)]).then(L=>{B.kampf=L.slice(0,3);B.akz=L[3]}).catch(()=>{bereit=null});
  const wo=t=>K?K.pos+(t-K.t)*K.r:0; // Stelle im Stück, die Zeitlupe eingerechnet
  const kampfAn=()=>{if(K||!B.kampf)return;const vor=vorlauf.fuer(48000)+RAND,t=ac.currentTime+.02;K={g:G(1),t,pos:0,r:1,v:0,fin:false};K.g.connect(P.musik);K.L=B.kampf.map((d,i)=>{const g=G(i?0:1);g.connect(K.g);return{g,s:schleife(d,vor,LANG,g,t)}})};
  const kampfAus=(z=.3)=>{if(!K)return;const k=K;K=null;weg(k,z,()=>k.L.forEach(q=>q.s.stop()))};
  const altAn=laut=>{if(altB){altB.g.gain.setTargetAtTime(laut,ac.currentTime,.6);return}const m=altB={g:G()};m.g.connect(P.musik);m.g.gain.setTargetAtTime(laut,ac.currentTime,.5);altLaden('kampf').then(d=>{if(d&&altB===m)m.s=schleife(d,vorlauf.fuer(44100),laenge.kampf,m.g)})},altAus=()=>{if(!altB)return;const m=altB;altB=null;weg(m,.35,()=>m.s?.stop())};
  const GRUND=DB(-6);
  // In jedem zweiten Durchgang (je 29 s) legt die Trommelgruppe von selbst zu, damit ruhige Runden nicht eintönig werden
  const mische=()=>{if(!K)return;const t=ac.currentTime,v=K.leise?0:K.v+(Math.floor(wo(t)/LANG)&1?.09:0);K.L[1].g.gain.setTargetAtTime(glatt(.03,.24,v),t,.8);const soll=K.fin?K.v>.42:K.v>.6;if(soll!==K.fin){K.fin=soll;const p=wo(t),T=t+(TAKT-p%TAKT)/K.r,g=K.L[2].g.gain;g.cancelScheduledValues(t);soll?g.setTargetAtTime(1,Math.max(t,T-.03),.03):g.setTargetAtTime(0,t,.6)}};
  // ---- einzelne Stücke. t0: Zeitpunkt, zu dem das Stück angefangen hätte; kommt die Datei später, steigt es an der richtigen Stelle ein
  const stueckAus=(z=.25)=>{if(!St)return;const m=St;St=null;weg(m,z,()=>m.s?.stop())};
  const spielAb=(m,d,abSek,dau,vor)=>{const s=m.s=ac.createBufferSource();s.buffer=d;s.connect(m.g);const j=ac.currentTime-m.t0;j<=0?s.start(m.t0,vor+abSek,dau):j<dau&&s.start(0,vor+abSek+j,dau-j);s.onended=()=>{if(St===m)St=null}};
  const stueck=(n,{ab=0,in:spaeter=0,laut=0,trotzdem=false}={})=>{stueckAus();if(!an&&!trotzdem)return;const m=St={n,g:G(DB(laut)),t0:ac.currentTime+spaeter-ab};m.g.connect(P.musik);const ak=B.akz?.p[n];if(ak){m.t0+=ab;spielAb(m,B.akz.d,ak[0]+ab,ak[1]-ab,B.akz.v);return}hole(n+'.mp3').then(b=>packeAus(ac,b,spar?24000:0)).then(d=>{if(St===m)spielAb(m,d,0,d.duration-.05,vorlauf.fuer(48000))}).catch(()=>{})};
  const akzent=(n,laut=0,trotzdem=false)=>{const a=B.akz?.p[n];if(!a||!an&&!trotzdem)return;const s=ac.createBufferSource(),g=G(DB(laut));s.buffer=B.akz.d;s.connect(g).connect(P.musik);s.start(0,a[0]+B.akz.v,a[1])};
  const O={laden,wahl,SCHLAG,get laeuft(){return K?'kampf':altB?'alt':men?'menue':St?St.n:null},get stueckName(){return St?.n??null},get schichten(){return K?K.L.map(q=>q.g.gain.value):null},
    erlaubt(b){an=b;if(!b)O.still()},
    // einfache Wahl wie früher: 'menue', 'kampf' oder nichts
    spiele(k,laut=null){if(k===true)k='menue';wunsch=k||null;if(k!=='menue')menAus();if(k!=='kampf'){kampfAus();altAus()}if(k==='menue'){stueckAus(.4);menAn(laut)}else if(k==='kampf'){if(wahl.kampf==='alt')altAn(laut??.13);else laden().then(()=>{if(wunsch==='kampf'){kampfAn();if(K){K.g.gain.setTargetAtTime(GRUND,ac.currentTime,.05)}}})}},
    still(z=.3){wunsch=null;menAus();kampfAus(z);altAus();stueckAus(z)},
    spannung(v){if(altB){altAn(.10+.13*v);return}if(K){K.v=v;mische()}},
    // leiser und dumpfer in der Pause oder wenn der Schiedsrichter zählt
    ruhig(b){if(!K)return;K.leise=b;K.g.gain.setTargetAtTime(b?GRUND*.55:GRUND,ac.currentTime,.35);if(b)K.v=0;mische()},
    stueck,akzent,stueckAus,
    // Sekunden bis zum nächsten Schlag der Musik (für das Klatschen im Takt), null ohne Musik
    bisSchlag(teil=1){if(!K)return null;const s=SCHLAG*teil,p=wo(ac.currentTime+.02);return((s-p%s)%s)/K.r+.02},
    tempo(r,z=.12){if(!K)return;const t=ac.currentTime;K.pos=wo(t)+(K.r+r)/2*z;K.t=t+z;const vor=K.r;K.r=r;for(const q of K.L){const p=q.s.playbackRate;p.cancelScheduledValues(t);p.setValueAtTime(vor,t);p.linearRampToValueAtTime(r,t+z)}},
    neuWaehlen(k,w){if(wahl[k]===w)return;wahl[k]=w;if(k==='menue'&&men){menAus();menAn()}},
    pause(b){if(men?.a)b?men.a.pause():men.a.play().catch(()=>{})}};
  return O}
// ---- Musik zu den Siegestänzen: geladen wird nur, was gewählt ist (laden mit 'taekwondo', 'rock' oder 'zufall'). zeit() sagt, wo das Stück gerade ist, danach richten sich die Tänzer
const TANZ={rock:'boogie.mp3',taekwondo:'siegtanz.mp3'};
export function baueLied(kontext){let S=null;const nimm=art=>hole(TANZ[art]).catch(()=>null),lied={laden(w){for(const a in TANZ)if(w===a||w==='zufall')nimm(a)},
  start(ab=0,art='rock'){lied.stopp();const{ac,P}=kontext();if(!ac)return;const z=S={t0:ac.currentTime-ab};nimm(art).then(b=>b&&packeAus(ac,b)).then(d=>{if(!d||S!==z)return;const s=ac.createBufferSource(),g=ac.createGain(),v=art==='rock'?Math.max(0,d.duration-12):vorlauf.fuer(48000),j=ac.currentTime-z.t0;s.buffer=d;g.gain.value=art==='rock'?.5:.66;s.connect(g).connect(P.musik);const w=ac.createGain();w.gain.value=.10;g.connect(w).connect(P.hall);j<0?s.start(z.t0,v):s.start(0,v+j);z.s=s;z.g=g;z.an=true}).catch(()=>{})},
  zeit(){const{ac}=kontext();return S?.an&&ac.state==='running'?ac.currentTime-S.t0:null},
  stopp(){const{ac}=kontext(),z=S;S=null;if(z?.s){z.g.gain.setTargetAtTime(0,ac.currentTime,.18);z.s.stop(ac.currentTime+1.2)}}};return lied}
export {adresse,darf};
