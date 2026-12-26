// Publikum: drei Schleifen (ruhig, gespannt, tobend), zwischen denen je nach Spannung übergeblendet wird, dazu Jubel, Beifall, Aufschreie und Raunen. Alles aus echten Aufnahmen, siehe ton/QUELLEN.md.
// „alt“ ist das frühere Publikum mit einer Schleife, wählbar in der Hörprobe.
import {hole,packeAus,sammlung,vorlauf} from './tonlader.js';
const R=Math.random,PI=Math.PI,DB=d=>10**(d/20),DAUER=20,RATE=32000,RAND=.1;
// Pegel der Schleifen über der Stimmung v (0,03 Menü, 0,055 ruhiger Kampf, 0,17 Hochspannung)
const PEGEL=[[0,-60],[.015,-29],[.03,-23],[.055,-15.5],[.075,-14],[.12,-10.5],[.17,-7],[.3,-3]];
const pegel=v=>{for(let i=1;i<PEGEL.length;i++)if(v<=PEGEL[i][0]){const[a,b]=[PEGEL[i-1],PEGEL[i]];return a[1]+(b[1]-a[1])*(v-a[0])/(b[0]-a[0])}return PEGEL.at(-1)[1]};
export function bauePublikum(ac,P,spar){
  const hz=spar?16000:24000,B={};let art='neu',v=.03,L=null,jetzt=null,letzt={},reakT=-9,reakK=0,tempo=1;
  const G=(w=0)=>{const g=ac.createGain();g.gain.value=w;return g},aus=l=>{if(!l)return;for(const q of l){q.g.gain.setTargetAtTime(0,ac.currentTime,.3);q.s.stop(ac.currentTime+1.6)}};
  // Gewichte der drei Schleifen, gleich laut in jeder Mischung
  const mische=(w,t)=>{const x=Math.max(0,Math.min(1,(w-.045)/.125)),n=DB(pegel(w)),T=ac.currentTime;if(!L)return;if(art==='alt'){L[0].g.gain.setTargetAtTime(w*5,T,t);return}
    const a=[x<.5?Math.cos(PI*x):0,x<.5?Math.sin(PI*x):Math.cos(PI*(x-.5)),x>.5?Math.sin(PI*(x-.5)):0];L.forEach((q,i)=>q.g.gain.setTargetAtTime(a[i]*n,T,t))};
  const starte=()=>{aus(L);L=null;const N=art==='alt'?[B.menge]:B.neu&&B.neu.slice(0,3);if(!N||!N[0])return;L=N.map((d,i)=>{const s=ac.createBufferSource(),g=G(),vor=art==='alt'?vorlauf.fuer(44100):vorlauf.fuer(RATE)+RAND;s.buffer=d;s.loop=true;s.loopStart=vor;s.loopEnd=Math.min(d.duration,vor+(art==='alt'?22:DAUER));s.playbackRate.value=tempo;s.connect(g).connect(P.menge);s.start(0,vor+R()*10);return{s,g}});mische(v,.8)};
  const lade=a=>jetzt=(async()=>{if(a==='alt'){if(!B.menge)await Promise.all(['menge','jubel','beifall','raunen'].map(async n=>{B[n]=await packeAus(ac,await hole(n+'.mp3'),hz)}))}
    else if(!B.neu){const[x,y,z,r]=await Promise.all([...[0,1,2].map(i=>hole(`menge_${i}.mp3`).then(b=>packeAus(ac,b,hz))),sammlung(ac,'rufe',hz,RATE)]);B.neu=[x,y,z];B.rufe=r}if(a===art)starte()})().catch(()=>{});
  const spiel=(d,ab,dau,g,wann=0,r=1)=>{const s=ac.createBufferSource(),e=G(g),q=ac.createStereoPanner?.();s.buffer=d;s.playbackRate.value=r*tempo;s.connect(e);if(q){q.pan.value=(R()-.5)*.3;e.connect(q).connect(P.menge)}else e.connect(P.menge);s.start(ac.currentTime+wann,ab,dau);return e};
  const ruf=(n,g,wann=0)=>{const S=B.rufe;if(!S)return;const k=Object.keys(S.p).filter(x=>x.startsWith(n)),i=k.length>1?(Math.floor(R()*(k.length-1))+1+(letzt[n]??0))%k.length:0;letzt[n]=i;const[ab,dau]=S.p[k[i]];spiel(S.d,ab+S.v,dau,g,wann,.97+R()*.06)};
  const O={
    waehle(a){if(a===art&&L)return jetzt;art=a;aus(L);L=null;return lade(a)},
    stimmung(w,t=.8){v=w;mische(w,t)},get v(){return v},
    // kurz lauter, dann zurück: die Tribüne schwillt an
    schub(k){const t=ac.currentTime;mische(Math.min(.3,v+.13*k),.09);clearTimeout(O.z);O.z=setTimeout(()=>mische(v,1),600+k*900);return t},
    // k 0 bis 1, treffer: Aufschrei statt Klatschen. Mehrere Treffer kurz nacheinander ergeben einen langen Jubel, keinen Brei
    jubel(k=1,treffer=false){O.schub(k);const t=ac.currentTime;if(t-reakT<1.3&&k<reakK+.12)return;
      if(art==='alt'){const n=k>.85?'jubel':k>.42?'beifall':null;if(n&&B[n]){spiel(B[n],0,undefined,k>.85?.62*Math.min(1,k):.55*k,0,.96+R()*.08);reakT=t;reakK=k}return}
      const n=k>.85?'jubel':treffer?(k>.36?'auf':null):k>.4?'beifall':null;if(!n)return;ruf(n,DB(n==='jubel'?-7.5+3*Math.min(1,k):n==='auf'?-16.5+12*k:-15+9*k),treffer?.06+R()*.06:0);reakT=t;reakK=k},
    raunen(p=.5){if(art==='alt'){if(B.raunen)spiel(B.raunen,0,undefined,.5*p,.1);return}ruf('ooh',DB(-12+8*p),.1)},
    // schwillt an und bricht genau in „in“ Sekunden los (Höhepunkt bei 4,6 s der Aufnahme)
    welle(sek){if(art==='alt'||!B.rufe)return;const[ab,dau]=B.rufe.p.welle,vor=Math.max(0,4.6-sek);O.w=spiel(B.rufe.d,ab+B.rufe.v+vor,dau-vor,DB(-5),Math.max(0,sek-4.6))},
    welleAus(){O.w?.gain.setTargetAtTime(0,ac.currentTime,.25);O.w=null},
    tempo(r,z=.12){tempo=r;const t=ac.currentTime;L?.forEach(q=>{const p=q.s.playbackRate;p.cancelScheduledValues(t);p.setTargetAtTime(r,t,z)})}};
  return O}
