// Ton: echte Aufnahmen (CC0, siehe ton/QUELLEN.md), gemischt mit Hall, Raumklang und weicher Begrenzung.
let vorlauf=0,ac,out,sfx,rev,crowdG,crowdT=.03,vol=.8,pos={},len={},B={},ready=false,mus=null,want=null,last={};
const R=Math.random,base=new URL('../ton/',import.meta.url),FILES=['klang','menge','jubel','beifall','raunen','kampf','trommel'];
// Der Ton kommt nach den Figuren (js/main.js ruft tonLaden), sonst nimmt er ihnen beim ersten Start die Leitung weg. Entpackt wird beim ersten Tippen
let freigabe;const darf=new Promise(r=>freigabe=r);export const tonLaden=()=>freigabe();
const raw=darf.then(()=>Promise.all([fetch(new URL('klang.json',base)).then(r=>r.json()).then(j=>pos=j),fetch(new URL('laenge.json',base)).then(r=>r.json()).then(j=>len=j),...FILES.map(n=>fetch(new URL(n+'.mp3',base)).then(r=>r.arrayBuffer()).then(b=>[n,b]))])).then(a=>a.slice(2)).catch(()=>[]);
export function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  out=ac.createGain();out.gain.value=vol;const comp=ac.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=3.5;comp.attack.value=.004;comp.release.value=.16;
  const sc=ac.createWaveShaper(),cu=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i-1024)/1024*3;cu[i]=Math.tanh(x*.9)*.96}sc.curve=cu;const pg=ac.createGain();pg.gain.value=1/3;out.connect(comp).connect(pg).connect(sc).connect(ac.destination);
  sfx=ac.createGain();sfx.gain.value=1;sfx.connect(out);
  // Hallenklang: frühe Rückwürfe von Boden und Tribüne, dann dichter Nachhall
  const n=ac.sampleRate*1.9|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const x=ir.getChannelData(c);let y=0;for(let i=0;i<n;i++){const t=i/ac.sampleRate,k=Math.min(1,.10+.5*Math.exp(-t*3));y+=k*((R()*2-1)-y);x[i]=y*Math.exp(-t*3.6)*Math.min(1,t*30)}for(const[d,g]of[[.013,.5],[.021,.42],[.034,.36],[.047,.3],[.068,.24],[.093,.18]])x[(d+c*.003)*ac.sampleRate|0]+=g*(R()<.5?-1:1)}
  rev=ac.createConvolver();rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.55;rev.connect(rg).connect(out);
  crowdG=ac.createGain();crowdG.gain.value=0;crowdG.connect(out);
  raw.then(L=>Promise.all(L.map(([n,b])=>new Promise(ok=>ac.decodeAudioData(b,d=>{B[n]=d;ok()},()=>ok()))))).then(()=>{ready=true;for(const g in wahl)setKlang(g,wahl[g]);if(B.klang){const x=B.klang.getChannelData(0);let i=0;while(i<9e3&&Math.abs(x[i])<.12)i++;vorlauf=Math.max(0,i/B.klang.sampleRate-pos.weste0[0]-.0015)} // Vorlauf des MP3-Formats, je nach Browser verschieden
    if(B.menge){const s=ac.createBufferSource();s.buffer=B.menge;s.loop=true;s.loopStart=vorlauf;s.loopEnd=Math.min(B.menge.duration,vorlauf+len.menge);s.connect(crowdG);s.start(0,R()*10);crowdLevel(crowdT)}if(want)music(want)})}
export const setVolume=v=>{vol=v;if(out)out.gain.setTargetAtTime(v,ac.currentTime,.03)};
export function suspend(b){if(ac)b?ac.suspend():ac.resume();if(mus?.a)b?mus.a.pause():mus.a.play().catch(()=>{})}
export const crowdLevel=(v,t=.8)=>{crowdT=v;if(ac)crowdG.gain.setTargetAtTime(v*5,ac.currentTime,t)};
// Ort und Tempo des nächsten Klangs: x von links (-1) nach rechts (1), rate <1 in der Zeitlupe
let px=0,rate=1;export const at=(x,r=1)=>{px=Math.max(-1,Math.min(1,x));rate=r};
// Klangsätze: „alt“ steckt in klang.mp3, „knackig“ und „wuchtig“ sind neue Mischungen, „kurz“ und „lang“ neue Kampfschreie der Männer. Je Gruppe wählbar, Voreinstellung in js/hoerprobe.js, geladen wird nur, was gebraucht wird
const GRUPPE={weste:'treffer',leicht:'treffer',kopf:'treffer',block:'treffer',zug:'luft',schwer:'luft',schritt:'matte',sturz:'matte',km0_:'schrei',km1_:'schrei',km2_:'schrei',holz:'holz',klopf:'holz'},wahl={holz:'alt',treffer:'alt',luft:'alt',matte:'alt',schrei:'alt',schmerz:'alt',signal:'alt',menuemusik:'alt'},SATZ={};
// „neu“: vom Besitzer ausgesuchte Klänge aus klang_eigen.mp3 (tools/klang/eigen.py). Wofür es keinen gibt, kommt der Klang aus dem Grundsatz. EIGEN: Klang -> [Name, Lautstärke gegenüber dem alten Klang]
const GRUND={treffer:'wuchtig'},EIGEN={leicht:['leicht',.89],block:['block',.86],sturz:['sturz',.96],gong:['gong',.89],signal:['signal',1.41],sm:['schmerz',.96],jm:['sieg',.97]},EG={leicht:'treffer',block:'treffer',sturz:'matte',gong:'signal',signal:'signal',sm:'schmerz',jm:'schmerz'},art=g=>wahl[g]==='neu'?GRUND[g]||'alt':wahl[g];
const hole=n=>SATZ[n]??=darf.then(()=>Promise.all([fetch(new URL(`klang_${n}.json`,base)).then(r=>r.json()),fetch(new URL(`klang_${n}.mp3`,base)).then(r=>r.arrayBuffer())])).then(([p,b])=>({p,b})).catch(e=>{delete SATZ[n];throw e});
const offen=async n=>{const q=await hole(n);if(!ac||q.d)return q;q.d=await ac.decodeAudioData(q.b.slice(0));const x=q.d.getChannelData(0);let i=0;while(i<9e3&&Math.abs(x[i])<.12)i++;q.v=Math.max(0,i/q.d.sampleRate-Object.values(q.p)[0][0]-.0015);SATZ[n].da=q;return q};
export function setKlang(g,n){if(!(g in wahl))return Promise.resolve();wahl[g]=n;if(g==='menuemusik'){if(mus?.k==='menue'){want='menue';stille();music('menue')}return Promise.resolve()}return Promise.all([n==='neu'?'eigen':'',n==='neu'&&g==='treffer'?'echt':'',art(g)].filter(x=>x&&x!=='alt').map(x=>offen(x).catch(()=>{})))}
const neu=g=>{const a=art(g);return a!=='alt'&&SATZ[a]?.da?a:null},eig=k=>wahl[EG[k]]==='neu'&&SATZ.eigen?.da,
  // Tritt auf die Weste bei „neu“: echte Aufnahmen aus klang_echt.mp3 (tools/klang/weste.py). Fehlt die Datei, bleibt es beim Grundsatz
  echt=st=>st==='weste'&&wahl.treffer==='neu'&&SATZ.echt?.da;
function play(n,g=1,{r=1,wet=.25,when=0,pan=px,dur,alt}={}){if(!ready)return;const st=n.replace(/\d*_?\d*$/,''),ei=!alt&&EIGEN[st]&&eig(st);if(ei){g*=EIGEN[st][1];wet=.3;dur=0;r=st==='sm'?[1,.93,1.07][+n[2]]*(.98+R()*.04):st==='gong'||st==='signal'||st==='jm'?1:.96+R()*.08}const gr=GRUPPE[n.replace(/\d+$/,'')],sa=!alt&&gr&&neu(gr),we=!alt&&echt(st),q=ei||we||(sa&&SATZ[sa].da),p=ei?ei.p[EIGEN[st][0]]:q?q.p[n]:pos[n],bu=q?q.d:B.klang,dly=q?q.v:vorlauf;if(!p||!bu)return;const s=ac.createBufferSource(),e=ac.createGain(),t=ac.currentTime+when,k=r*rate;if(we)g*=.86;s.buffer=bu;s.playbackRate.value=k;e.gain.value=g;let o=e;s.connect(e);if(ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=pan*.55;e.connect(q);o=q}o.connect(sfx);if(wet){const w=ac.createGain();w.gain.value=wet;o.connect(w).connect(rev)}s.start(t,p[0]+dly-.001,dur||p[1]+.03);return s}
const any=(n,c)=>{let i=R()*c|0;if(i===last[n])i=(i+1)%c;last[n]=i;return n+i},cnt=(n,p=pos)=>{let i=0;while(p[n+i])i++;return i};
function full(n,g,wet=0,when=0){if(!ready||!B[n])return;const s=ac.createBufferSource(),e=ac.createGain();s.buffer=B[n];s.playbackRate.value=.96+R()*.08;e.gain.value=g;s.connect(e).connect(out);if(wet){const w=ac.createGain();w.gain.value=wet;e.connect(w).connect(rev)}s.start(ac.currentTime+when)}
export function cheer(k=1){if(!ac)return;const t=ac.currentTime,g=crowdG.gain;g.cancelScheduledValues(t);g.setTargetAtTime((crowdT+.13*k)*5,t,.08);g.setTargetAtTime(crowdT*5,t+.6+k,1);if(k>.85)full('jubel',.62*Math.min(1,k));else if(k>.42)full('beifall',.55*k)}
// Kurze reine Töne für Menü und Punkte
function tone(t,type,f0,f1,d,p,a=.003,wet=0){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d*.7);const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d);o.connect(g);g.connect(out);if(wet){const w=ac.createGain();w.gain.value=wet;g.connect(w).connect(rev)}o.start(t);o.stop(t+d+a+.05)}
const now=()=>ac.currentTime+.001,duck=()=>{const g=crowdG.gain,t=ac.currentTime;g.setTargetAtTime(crowdT*2.6,t,.02);g.setTargetAtTime(crowdT*5,t+.22,.35)};
let rb;// gefiltertes Rauschen mit weichem Anfang: t Start, d Dauer, f0–f1 Tonlage, g Lautstärke, a Anstieg
function rausch(t,d,f0,f1,g,a){if(!rb){const n=ac.sampleRate;rb=ac.createBuffer(1,n,n);const x=rb.getChannelData(0);for(let i=0;i<n;i++)x[i]=R()*2-1}const s=ac.createBufferSource(),h=ac.createBiquadFilter(),l=ac.createBiquadFilter(),e=ac.createGain();s.buffer=rb;h.type='highpass';h.frequency.value=f0;l.type='lowpass';l.frequency.setValueAtTime(f1,t);l.frequency.exponentialRampToValueAtTime(f1*.6,t+d+a);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(.0004,t+a+d);let o=e;s.connect(h).connect(l).connect(e);if(ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=px*.55;e.connect(q);o=q}o.connect(sfx);s.start(t,R()*.5,a+d+.05)}
export const S={
  // je Tritt eigener Klang: Ap kurz und spitz, Dollyo klatscht, Yop und Dwit dumpf und tief, Faust trocken
  body(p=.6,tech=''){if(!ac)return;const h=p>.62;
    if(neu('treffer')){const w=neu('treffer')==='wuchtig',l=tech==='jirugi'||p<.45,t={ap:1.09,dollyo:1.02,yop:.90,dwit:.83,naeryo:.90,huryeo:.96,jirugi:.92}[tech]||1;play(any(l?'leicht':'weste',l?4:6),(w?.62:.50)+(w?.42:.36)*p,{r:t-.04*p+R()*.05,wet:.22+.10*p});if(tech==='yop'||tech==='dwit')tone(now(),'sine',150,58,.14,(w?.34:.18)*p,.003,.08);if(h)duck();return}
    if(tech==='ap'){play(any('leicht',4),.62+.4*p,{r:1.10+R()*.08,wet:.28});play(any('block',4),.20,{r:1.35+R()*.1,wet:.2});return}
    if(tech==='jirugi'){play(any('leicht',4),.70,{r:.86+R()*.06,wet:.14,dur:.16});return}
    if(tech==='yop'||tech==='dwit'){play(any('weste',6),.62+.5*p,{r:.80-.05*p+R()*.04,wet:.36});play(any('leicht',4),.45,{r:.62,wet:.2,when:.006});tone(now(),'sine',tech==='dwit'?84:98,40,.16,.30*p,.004,.1);if(h)duck();return}
    if(tech==='dollyo'){play(any('weste',6),.55+.5*p,{r:1.12-.08*p+R()*.06,wet:.34});play(any('block',4),.34,{r:1.55+R()*.15,wet:.35,dur:.12});return}
    play(h?any('weste',6):any(p>.45?'weste':'leicht',p>.45?6:4),.55+.55*p,{r:1.08-.16*p+R()*.06,wet:.3});if(h)duck()},
  head(p=.8,tech=''){if(!ac)return;if(neu('treffer')){const w=neu('treffer')==='wuchtig';play(any('kopf',5),(w?.66:.54)+(w?.40:.34)*p,{r:(tech==='naeryo'?.87:tech==='huryeo'?.94:1.03)-.05*p+R()*.04,wet:.34});if(tech==='naeryo'||tech==='huryeo')play(any('weste',6),.22,{r:.86,wet:.25,when:.007});duck();return}const t=tech==='naeryo'?.84:tech==='huryeo'?.92:1.06;play(any('kopf',5),.62+.45*p,{r:t-.10*p+R()*.05,wet:.42});if(tech==='naeryo')play(any('weste',6),.38,{r:.78,wet:.3,when:.008});if(tech==='huryeo')play(any('block',4),.40,{r:1.3,wet:.5});duck()},
  // Anzugstoff: Rascheln beim Ansatz, trockenes Schnalzen bei gestrecktem Bein
  stoff(p=.5){if(!ac)return;rausch(now(),.16+.08*p,900,2600,.030+.028*p,.05)},
  schnalzen(p=.5){if(!ac)return;rausch(now()+.012,.045,2200,5200,.10+.13*p,.0015);play(any('leicht',4),.07+.08*p,{r:2.3+R()*.4,wet:.3,dur:.05,when:.012,alt:1})},
  // Aufsetzen nach dem Tritt
  landen(){if(!ac)return;neu('matte')?play(any('schritt',6),.34+R()*.1,{r:.72+R()*.1,wet:.18}):play(any('schritt',6),.17+R()*.05,{r:.62+R()*.1,wet:.16})},
  // hörbares Ausatmen, wenn der Kämpfer müde ist
  atem(p=.5,female){if(!ac)return;const f=female?1.25:1;rausch(now(),.30,650*f,1500*f,.018+.035*p,.09)},
  block(){if(!ac)return;play(any('block',4),.62,{r:.95+R()*.12,wet:.25})},
  whoosh(p=.5){if(!ac)return;p>.55?play(any('schwer',3),.3+.3*p,{r:.95+R()*.15,wet:.12}):play(any('zug',5),.28+.4*p,{r:.9+R()*.25,wet:.1})},
  // Bruchtest: n Bretter brechen kurz nacheinander; n=0 heißt, das Brett hält
  bruch(n=1){if(!ac)return;if(!n){play(any('klopf',3),.8,{wet:.3});return}for(let i=0;i<Math.min(3,n);i++)play(any('holz',5),i?.55:.95,{r:1.04-.07*i+R()*.06,wet:.38,when:i*.028});if(n>1)tone(now(),'sine',120,46,.18,.3,.003,.1);duck()},
  whiff(){if(!ac)return;play(any('zug',5),.3,{r:.8+R()*.15,wet:.1})},
  step(){if(!ac)return;play(any('schritt',6),(neu('matte')?.15:.07)+R()*.05,{r:.85+R()*.3,wet:.12})},
  // tiefer Druck unter harten Treffern, den man eher spürt als hört
  wucht(p=.6){if(!ac)return;const t=now();if(neu('treffer')){const w=neu('treffer')==='wuchtig';tone(t,'sine',118,46,.17,(w?.42:.22)*p,.003,.1);return}tone(t,'sine',92,38,.19,.55*p,.004,.12)},
  // Herzschlag, wenn die Kraft fast weg ist
  herz(){if(!ac)return;tone(now(),'sine',62,44,.10,.17,.008);tone(now()+.17,'sine',56,40,.12,.12,.008)},
  // Fans klatschen im Takt für ihre Seite
  klatsch(x=0,n=3){if(!ac||!ready)return;for(let i=0;i<n;i++)for(let k=0;k<3;k++)play(any('leicht',4),.10,{r:2.1+R()*.5,wet:.7,when:i*.36+R()*.035,pan:x*.8+R()*.3-.15,dur:.12,alt:1})},
  fall(){if(!ac)return;play(any('sturz',3),1,{r:.95+R()*.1,wet:.45})},
  tick(){if(!ac)return;tone(now(),'sine',1250,1240,.05,.09)},
  ui(){if(!ac)return;play(any('block',4),.22,{r:1.7,wet:.08,pan:0,dur:.09,alt:1})},
  ok(){if(!ac)return;play('weste0',.35,{r:1.25,wet:.25,pan:0,alt:1});tone(now()+.02,'sine',660,662,.2,.06,.004,.5);tone(now()+.1,'sine',990,992,.26,.06,.004,.5)},
  buzzer(){if(!ac)return;if(eig('signal')){play('signal',.32,{pan:0});return}const t=now(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=2100;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.012);g.gain.setValueAtTime(.16,t+.8);g.gain.linearRampToValueAtTime(0,t+.86);for(const[q,a]of[[233,.5],[234.6,.5],[349.5,.35],[466.8,.3]]){const o=ac.createOscillator(),k=ac.createGain();o.type='square';o.frequency.value=q;k.gain.value=a;o.connect(k).connect(f);o.start(t);o.stop(t+.9)}f.connect(g);g.connect(out);const w=ac.createGain();w.gain.value=.7;g.connect(w).connect(rev)},
  // Zwei Trommelschläge, bevor es losgeht
  auftakt(){full('trommel',.85,.12)},
  gong(){if(!ac)return;play('gong',.75,{wet:.6,pan:0})},
  point(n=1){if(!ac)return;const t=now()+.05;for(let i=0;i<Math.min(3,n);i++)tone(t+i*.075,'sine',988*(1+i*.26),989*(1+i*.26),.24,.06,.003,.5)},
  ooh(p=.5){if(ac)full('raunen',.5*p,.2,.1)},
  drum(p=1){if(ac)play('sturz0',.6*p,{r:.7,wet:.6,pan:0,alt:1})},
  // Stimmen: voice 0–2 wählt den Sprecher
  kihap(female,strong=.6,voice=0){if(!ac)return;const n=`k${female?'f':'m'}${voice%3}_`,w=!female&&neu('schrei'),c=cnt(n,w?SATZ[w].da.p:pos);if(c)play(any(n,c),(.42+.5*strong)*(w?.86:1),{r:.98+R()*.05,wet:.38})},
  hurt(female,p=.6,voice=0){if(!ac)return;const n=`s${female?'f':'m'}${voice%3}_`,c=cnt(n);if(c)play(any(n,c),.34+.4*p,{r:.97+R()*.06,wet:.3,when:.05})},
  victory(female){if(!ac)return;play(any(female?'jf0_':'jm0_',3),.7,{wet:.5,when:.35,pan:0})},
};
// Trommelmusik: 'menue' oder 'kampf'; die Schleifen werden genau im Takt aneinandergesetzt
const stille=()=>{if(!mus)return;clearInterval(mus.i);const m=mus;m.g.gain.setTargetAtTime(0,ac.currentTime,.35);setTimeout(()=>{m.g.disconnect();m.a?.pause()},2500);mus=null};
// Neue Menümusik: läuft als Audio-Element, damit das lange Stück nicht entpackt im Speicher liegt. Alte Menümusik: erst laden, wenn sie gewählt ist
let menUrl,menAlt;const menueNeu=e=>{const m=mus,los=()=>m.a.play().catch(()=>{const f=()=>{removeEventListener('pointerup',f,true);if(mus===m&&ac.state==='running')m.a.play().catch(()=>{})};addEventListener('pointerup',f,true)});(menUrl??=fetch(new URL('menue_neu.mp3',base)).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>URL.createObjectURL(b)).catch(x=>{menUrl=null;throw x})).then(u=>{if(mus!==m)return;const a=m.a=new Audio(u);a.loop=true;ac.createMediaElementSource(a).connect(e);if(!document.hidden)los()}).catch(()=>{})};
export function music(k,g=null){if(k===true)k='menue';want=k||null;if(!ac||!ready)return;if(mus&&mus.k===k){if(g!==null)mus.g.gain.setTargetAtTime(g,ac.currentTime,.6);return}stille();const nm=k==='menue'&&wahl.menuemusik==='neu';if(k==='menue'&&!nm&&!B.menue){menAlt??=fetch(new URL('menue.mp3',base)).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(d=>{B.menue=d;if(want==='menue')music('menue',g)}).catch(()=>{menAlt=null});return}if(!k||!nm&&!B[k])return;
  const e=ac.createGain();e.gain.value=0;e.gain.setTargetAtTime(g??(k==='menue'?.42:.13),ac.currentTime,.5);e.connect(out);if(nm){mus={k,g:e};menueNeu(e);return}const L=len[k];let next=ac.currentTime+.08;const add=()=>{while(next<ac.currentTime+2){const s=ac.createBufferSource();s.buffer=B[k];s.connect(e);s.start(next,vorlauf,L);next+=L}};add();mus={k,g:e,i:setInterval(add,500)}}

// Musik zum Paartanz: erst laden, wenn der Tanz gewählt ist. zeit() sagt, wo das Lied gerade ist, danach richten sich die Tänzer
let liedB,liedS=null;const liedLaden=()=>liedB??=darf.then(()=>fetch(new URL('boogie.mp3',base))).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{liedB=null});
export const lied={laden:liedLaden,
  start(ab=0){lied.stopp();if(!ac)return;const z=liedS={t0:ac.currentTime-ab};liedLaden().then(b=>b&&ac.decodeAudioData(b.slice(0))).then(d=>{if(!d||liedS!==z)return;const s=ac.createBufferSource(),g=ac.createGain(),v=Math.max(0,d.duration-12),j=ac.currentTime-z.t0;s.buffer=d;g.gain.value=.62;s.connect(g).connect(out);const w=ac.createGain();w.gain.value=.10;g.connect(w).connect(rev);j<0?s.start(z.t0,v):s.start(0,v+j);z.s=s;z.g=g;z.an=true}).catch(()=>{})},
  zeit(){return liedS?.an&&ac.state==='running'?ac.currentTime-liedS.t0:null},
  stopp(){const z=liedS;liedS=null;if(z?.s){z.g.gain.setTargetAtTime(0,ac.currentTime,.18);z.s.stop(ac.currentTime+1.2)}}};

// Vorspann-Ton zum Anhören in der Hörprobe
let vsp;export function vorspannTon(w){vsp?.pause();vsp=new Audio(new URL(w==='alt'?'vorspann.mp3':'vorspann_neu.mp3',base).href);vsp.volume=Math.min(1,vol);return vsp.play().catch(()=>{})}
export const tonBereit=()=>ready;
