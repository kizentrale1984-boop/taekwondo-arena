// „Zu zweit“: direkte Verbindung zweier Handys im selben WLAN, ohne Server dazwischen, und der Gleichlauf des Kampfes. Seiten dazu in js/zweiseiten.js.
// Verbindung: WebRTC-Datenkanal. Was sonst ein Vermittlungsdienst austauscht (Kennung, Kennwort, Fingerabdruck, Adresse im WLAN), steckt in zwei QR-Codes.
// Kampf: Wer eröffnet (Wirt), rechnet die Kampflogik. Der Gast bekommt jeden Schritt samt Ereignissen gespiegelt und spielt ihn kurz danach ab, so ist jeder auf seinem Handy Blau.
import {TECH,TECHS,noInput} from './combat.js';
import {ANZUEGE} from './turnier.js';
export const FASSUNG=2,KENN='CHAGI2:';
// ---------------------------------------------------------------- QR-Inhalt
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const rangIP=a=>/^192\.168\./.test(a)?0:/^10\./.test(a)?1:/^172\.(1[6-9]|2\d|3[01])\./.test(a)?2:/^127\./.test(a)?9:3;
export function packe(sdp){const g=r=>sdp.match(r)?.[1],fp=g(/a=fingerprint:sha-256 (\S+)/i)?.split(':').map(h=>parseInt(h,16)),u=g(/a=ice-ufrag:(\S+)/),p=g(/a=ice-pwd:(\S+)/);if(!fp||!u||!p)throw Error('Beschreibung unvollständig');
  const K=[...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\d+\.\d+\.\d+\.\d+) (\d+) typ host/gi)].map(m=>[m[1],+m[2]]).sort((a,b)=>rangIP(a[0])-rangIP(b[0])).slice(0,3),B=[FASSUNG,u.length,...new TextEncoder().encode(u+p),0,...fp,K.length];for(const[a,q]of K)B.push(...a.split('.').map(Number),q>>8,q&255);return{text:b64(new Uint8Array(B)),adressen:K.length}}
export function entpacke(s){const B=un(s);if(B[0]!==FASSUNG)throw Object.assign(Error('andere Fassung'),{name:'Fassung'});const z=B.indexOf(0,2),t=new TextDecoder().decode(B.slice(2,z)),u=t.slice(0,B[1]),p=t.slice(B[1]),fp=[...B.slice(z+1,z+33)],k=B[z+33],K=[];
  // Nur erlaubte Zeichen, sonst ließen sich über einen fremden Code Zeilen einschmuggeln
  if(!/^[\w+/-]{4,256}$/.test(u)||!/^[\w+/-]{22,256}$/.test(p)||fp.length!==32||!(k<=3)||B.length!==z+34+k*6)throw Error('Code unvollständig');for(let i=0;i<k;i++){const o=z+34+i*6;K.push([[...B.slice(o,o+4)].join('.'),B[o+4]*256+B[o+5]])}return{u,p,fp,K}}
const alsSdp=(d,rolle)=>`v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\na=ice-ufrag:${d.u}\r\na=ice-pwd:${d.p}\r\na=fingerprint:sha-256 ${d.fp.map(x=>x.toString(16).padStart(2,'0').toUpperCase()).join(':')}\r\na=setup:${rolle}\r\na=mid:0\r\na=sctp-port:5000\r\na=max-message-size:262144\r\n${d.K.map(([a,p],i)=>`a=candidate:${i+1} 1 udp ${2122260223-i} ${a} ${p} typ host generation 0\r\n`).join('')}`;
// ---------------------------------------------------------------- Verbindung. auf: verbunden, zu: endgültig getrennt, post: Nachricht (Objekt), paket: schneller Kanal (Liste)
export function verbinde({auf,zu,post,paket}){const pc=new RTCPeerConnection({iceServers:[]}),langsam=pc.createDataChannel('r',{negotiated:true,id:0}),schnell=pc.createDataChannel('k',{negotiated:true,id:1,ordered:false,maxRetransmits:0});let offen=0,aus=false;
  const weg=()=>{if(!aus){aus=true;try{pc.close()}catch{}zu()}},lies=f=>e=>{if(aus||typeof e.data!=='string'||e.data.length>6e4)return;let d;try{d=JSON.parse(e.data)}catch{return}try{f(d)}catch(x){console.error('Zu zweit',x)}};
  for(const c of[langsam,schnell]){c.onopen=()=>{if(++offen===2&&!aus)auf()};c.onclose=weg}langsam.onmessage=lies(d=>d&&typeof d==='object'&&post(d));schnell.onmessage=lies(d=>Array.isArray(d)&&paket(d));pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&offen>1||pc.connectionState==='closed')weg()};
  const fertig=()=>new Promise(r=>{const f=()=>{if(pc.iceGatheringState==='complete')r()};pc.addEventListener('icegatheringstatechange',f);setTimeout(r,4000);f()});
  return{pc,get offen(){return offen>1&&!aus},
    async eroeffne(){await pc.setLocalDescription(await pc.createOffer());await fertig();return packe(pc.localDescription.sdp)},
    async tritt(s){await pc.setRemoteDescription({type:'offer',sdp:alsSdp(entpacke(s),'actpass')});await pc.setLocalDescription(await pc.createAnswer());await fertig();return packe(pc.localDescription.sdp).text},
    async nimm(s){await pc.setRemoteDescription({type:'answer',sdp:alsSdp(entpacke(s),'active')})},
    sag(d){if(langsam.readyState==='open')try{langsam.send(JSON.stringify(d))}catch{}},
    wirf(t){if(schnell.readyState==='open'&&schnell.bufferedAmount<3e4)try{schnell.send(t)}catch{}},
    ende(){if(aus)return;aus=true;const c=()=>{try{pc.close()}catch{}};langsam.bufferedAmount?setTimeout(c,300):setTimeout(c,60)}}}
// ---------------------------------------------------------------- Kampfzustand als Zahlen
const PH=['intro','ready','fight','break','count','roundEnd','rest','matchEnd'],AC=['idle','attack','block','feint','side','hop','lean','blockstun','stun','down','getup'],ART=[...TECHS,'feint','dodge'];
const KOMMA=['x','z','face','vx','vz','aim','st'],GANZ=['score','gj','rounds','t','dur','wind','actv','rec','counter','block','side','moving'],JA=['landed','isCounter','weak'];
const r4=v=>Math.round(v*1e4)/1e4,kaempfer=f=>[...KOMMA.map(k=>r4(f[k])),...GANZ.map(k=>f[k]),JA.reduce((a,k,i)=>a|(f[k]?1<<i:0),0),AC.indexOf(f.act),TECHS.indexOf(f.tech),f.front==='L'?0:1];
export const bild=m=>[m.frame,PH.indexOf(m.phase),m.pt,m.time,m.round,m.roundWinner??-1,m.winner??-1,kaempfer(m.f[0]),kaempfer(m.f[1])];
const zahl=v=>typeof v==='number'&&isFinite(v)?v:0;
// Gespiegelt übernehmen: Plätze tauschen, Welt um die Hochachse halb drehen. Links und rechts bleiben dabei richtig
function setze(f,a){KOMMA.forEach((k,i)=>f[k]=zahl(a[i]));f.x=-f.x;f.z=-f.z;f.vx=-f.vx;f.vz=-f.vz;f.face+=Math.PI;f.aim+=Math.PI;let n=KOMMA.length;for(const k of GANZ)f[k]=zahl(a[n++]);const j=zahl(a[n++]);JA.forEach((k,i)=>f[k]=!!(j>>i&1));f.act=AC[a[n++]]||'idle';f.tech=TECHS[a[n++]]||null;f.front=a[n]?'R':'L';if(f.act==='attack'&&!f.tech)f.act='idle'}
export function spiegle(m,b){m.frame=b[0];m.phase=PH[b[1]]||'fight';m.pt=zahl(b[2]);m.time=zahl(b[3]);m.round=zahl(b[4]);const w=v=>v===0?1:v===1?0:undefined;m.roundWinner=w(b[5]);m.winner=w(b[6])??null;setze(m.f[0],b[8]);setze(m.f[1],b[7])}
// Ereignisse kommen vom anderen Handy: nur Bekanntes durchlassen, Text ohne Sonderzeichen
const TYP=new Set(['phase','attack','feint','dodge','swing','whiff','evade','block','combo','weakhit','hit','gamjeom','warn','round','reset']),text=(s,n=60)=>String(s??'').replace(/[<>&"'`]/g,'').slice(0,n);
export function ereignis(e){if(!e||!TYP.has(e.type))return null;const o={type:e.type,frame:zahl(e.frame)};for(const k of['who','on','by','w'])if(k in e)o[k]=e[k]===0?1:0;for(const k of['pts','power','n'])if(k in e)o[k]=zahl(e[k]);for(const k of['counter','interrupt','broken','down','final','spin','weak','graze','perfect','match'])if(k in e)o[k]=!!e[k];
  if('tech'in e){if(!TECH[e.tech]&&e.tech!=='feint')return null;o.tech=e.tech}if('level'in e)o.level=e.level==='head'?'head':'body';if('phase'in e){if(!PH.includes(e.phase))return null;o.phase=e.phase}if('why'in e)o.why=text(e.why);
  if(e.z)o.z={log:(Array.isArray(e.z.log)?e.z.log:[]).slice(0,3).map(l=>({round:zahl(l.round),score:[zahl(l.score?.[1]),zahl(l.score?.[0])],w:l.w===0?1:0,why:text(l.why)})),s:[1,0].map(i=>{const a=e.z.s?.[i]||{},by={};for(const k of TECHS)if(a.by&&Object.hasOwn(a.by,k))by[k]={n:zahl(a.by[k].n),hit:zahl(a.by[k].hit),pts:zahl(a.by[k].pts)};return{thrown:zahl(a.thrown),landed:zahl(a.landed),blocked:zahl(a.blocked),by}})};return o}
const begrenze=(v,a,b)=>v<a?a:v>b?b:v,vz=v=>Math.sign(zahl(v)),auftrag=i=>i.tech?TECHS.indexOf(i.tech):i.feint?ART.indexOf('feint'):i.dodge?ART.indexOf('dodge'):-1,ausfuehren=(i,a)=>{const k=ART[a];if(k)TECH[k]?i.tech=k:i[k]=true;return i};
// ---------------------------------------------------------------- Wirt: rechnet, schickt die letzten drei Schritte und alle noch nicht bestätigten Ereignisse. Geht ein Paket verloren, steht alles im nächsten
export class Wirt{constructor(nr){this.nr=nr;this.B=[];this.E=[];this.g={mx:0,mz:0,block:false,a:-1};this.aId=0;this.nach=4;this.eig=[];this.still=0}
  paket(){return JSON.stringify([this.nr,this.aId,this.B,this.E])}
  // Der Gast sieht jeden Schritt etwas später. Damit keiner im Vorteil ist, gelten die eigenen Eingaben um genau so viele Schritte später
  empfang(p,frame){const[nr,pf,mx,mz,bl,A,ack]=p;if(nr!==this.nr)return;this.still=0;this.g.mx=vz(mx);this.g.mz=vz(mz);this.g.block=!!bl;for(const[id,a]of Array.isArray(A)?A:[])if(id>this.aId){this.aId=id;if(ART[a])this.g.a=a}this.E=this.E.filter(e=>e[0]>zahl(ack));if(pf>0)this.nach+=(begrenze(frame-pf,0,12)-this.nach)*.03}
  eingabe(eigen){const e={...eigen};this.eig.push(e);const d=begrenze(Math.round(this.nach),0,9);let o=null;while(this.eig.length>d){const n=this.eig.shift();if(o){const a=auftrag(o);if(a>=0&&auftrag(n)<0)ausfuehren(n,a)}o=n}
    const g=noInput();if(++this.still<20){g.mx=this.g.mx;g.mz=this.g.mz;g.block=this.g.block}if(this.g.a>=0){ausfuehren(g,this.g.a);this.g.a=-1}return[o||{...noInput(),...(this.alt||{})},g].map((x,i)=>{if(!i)this.alt={mx:x.mx,mz:x.mz,block:x.block};return x})}
  schritt(m,ev){this.B.push(bild(m));if(this.B.length>3)this.B.shift();if(ev.length)this.E.push([m.frame,ev.map(e=>e.type==='round'?{...e,z:{log:m.log,s:m.f.map(f=>f.stats)}}:e)])}}
// ---------------------------------------------------------------- Gast: hält einen kleinen Vorrat an Schritten, damit Schwankungen im WLAN nicht ruckeln
export class Gast{constructor(nr){this.nr=nr;this.V=new Map();this.E=[];this.pf=0;this.max=0;this.ack=0;this.ziel=3;this.n=3;this.los=false;this.A=[];this.id=0;this.ruhe=0;this.stock=0}
  empfang(p){const[nr,aId,B,E]=p;if(nr!==this.nr||!Array.isArray(B)||!Array.isArray(E))return;this.A=this.A.filter(a=>a[0]>aId);for(const b of B)if(b[0]>this.pf&&b.length===9){this.V.set(b[0],b);this.max=Math.max(this.max,b[0])}for(const[f,L]of E)if(f>this.ack){this.ack=f;this.E.push([f,L.map(ereignis).filter(Boolean)])}}
  paket(i){const a=auftrag(i);if(a>=0){this.A.push([++this.id,a]);if(this.A.length>4)this.A.shift()}return JSON.stringify([this.nr,this.pf,i.mx,i.mz,i.block?1:0,this.A,this.ack])}
  darf(){if(!this.los)this.los=this.max-this.pf>=this.ziel;return this.los&&this.max>this.pf}
  // Wie schnell abspielen? Zu viel Vorrat: etwas schneller, zu wenig: etwas langsamer. z: Zeitlupe (1 = normal)
  tempo(dt,z=1){this.n+=(this.max-this.pf-this.n)*Math.min(1,dt*5);this.ruhe+=dt;if(this.ruhe>20){this.ruhe=0;this.ziel=Math.max(2,this.ziel-1)}const u=this.n-Math.max(.8,this.ziel*z);return begrenze(1+u*(u>0?.05:.07),.8,u>12?3:1.4)}
  leer(){if(!this.los)return;this.stock++;this.ruhe=0;this.ziel=Math.min(9,this.ziel+1);this.los=false}
  schritt(m){if(this.max-this.pf>120)this.pf=this.max-this.ziel-1;let k=this.pf+1;if(!this.V.has(k)){k=1/0;for(const f of this.V.keys())if(f>this.pf&&f<k)k=f}const b=this.V.get(k);if(!b)return[];this.pf=k;for(const f of this.V.keys())if(f<=k)this.V.delete(f);spiegle(m,b);const o=[];while(this.E.length&&this.E[0][0]<=k)for(const e of this.E.shift()[1]){if(e.z){m.log=e.z.log;m.f.forEach((f,i)=>f.stats=e.z.s[i])}o.push(e)}return o}}
// Wer bin ich? Geht an das andere Handy: Name, Figur, Hautton, Anzug, Gürtel. Das Gesicht kommt nur mit Zustimmung hinterher (js/gesichtfunk.js)
export const steckbrief=(p,belt,anders)=>({name:!p.name||p.name.trim().toLowerCase()==='du'?anders:p.name,sex:p.sex,skin:p.skin,anzug:p.anzug||'weiss',belt});
export const lesePerson=p=>({name:text(p?.name,14).trim()||'Gegner',sex:p?.sex==='f'?'f':'m',skin:begrenze(Math.round(zahl(p?.skin)),0,4),anzug:Object.hasOwn(ANZUEGE,p?.anzug)?p.anzug:'weiss',belt:begrenze(Math.round(zahl(p?.belt)),0,6)});
