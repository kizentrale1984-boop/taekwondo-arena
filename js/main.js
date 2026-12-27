import * as T from '../lib/three.min.js';
import {loadBody,makeFigure} from './figur.js';
import {Rig} from './rig.js';
import {Match,TECH,TECHS,FPS,noInput} from './combat.js';
import {AI,LEVELS} from './ai.js';
import {BELTS,opponent,pickTasks,ARENAS,ANZUEGE,offen,rekorde,stufe,nachRunde,tagesaufgabe,TAGSTERNE} from './turnier.js';
import {logoBild,buildArena,loadCrowd,ladeLeute,Effects,Confetti} from './arena.js';
import {faceTexture,fitHead,eyeTexture,augeFein,SKINS,loadFace} from './face.js';
import {lied,initAudio,tonLaden,setKlang,S,at,cheer,crowdLevel,music,setVolume,setPult,setMusik,suspend,szene,spannung,zeitlupe,wiederholung,entscheidung,pauseTon} from './audio.js';
import {moveFocus} from './gamepad.js';
import {LESSONS} from './lektionen.js';
import {luft,schritt,neu as neueSchaerfe} from './schaerfe.js';
import {ladeWahl} from './hoerprobe.js';
import {NEU,gewinn,gegnerWerte} from './karriere.js';
import {Input,LABEL,touchDev} from './input.js';
import {Bruch,merke} from './bruch.js';
import {Pratze,LAGEN,merke as merkePratze} from './pratze.js';
import {Pratzen} from './pratzen.js';
import {pruefe as pruefeAbz,zaehle,kampf as kampfAbz} from './abzeichen.js';
import {heil,dran as mstDran,art as mstArt,folge as mstFolge,figur as mstFigur,trage,ausBruch,ausKampf,GEGNER as MSTGEGNER} from './meister.js';
import {Bretter} from './bretter.js';
import {UI} from './ui.js';
import {init as tastenInit} from './tasten.js';
import {Post} from './post.js';
import {baueBrille} from './brille.js';
import {mimik,lidschlag,blick,RUHE} from './mimik.js';
import {softShadows} from './ultra.js';
import {LEICHT,halleAlsBild} from './leicht.js';
import {neu as pruefNeu,heil as pruefHeil,stufen as pruefStufen,start as pruefAnlauf,trage as pruefTrage,ziel as pruefZiel,SEKUNDEN as PRUEFZEIT} from './pruefung.js';
import {DAUER as TANZ,fuesse as tanzFuss,drehung as tanzDreh,noten as tanzNoten} from './tanz.js';
import {DAUER as PAAR,AUFSTEHEN,fuesse as paarFuss,lage as paarLage,noten as paarNoten,eilig as paarEilig} from './paar.js';
import {ziehe as tanzZiehe,wahl as tanzWahl} from './tanzwahl.js';
import {ladeLink} from './zweiseiten.js';
const $=i=>document.getElementById(i),q=new URLSearchParams(location.search),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x;
const DEF={rek:{},autoW:.3,tag:null,kar:{...NEU},mem:{},lek:{},tour:{belt:0,stage:0,stars:0,best:{}},arena:'verein',level:'auto',roundTime:60,vol:.8,aid:true,keys:true,rec:{},music:true,quality:'auto',shake:true,p:[{name:'Du',sex:'m',skin:1},{name:'Gegner',sex:'f',skin:0}]};
export const G=window.G={cfg:DEF,mode:'menu',figs:[],rigs:[],faces:[null,null],scale:1,stop:0,shake:0,time:0};
try{const s=JSON.parse(localStorage.getItem('tkd-cfg')||'{}');G.cfg={...DEF,...s,p:[{...DEF.p[0],...s.p?.[0]},{...DEF.p[1],...s.p?.[1]}]}}catch{}
G.cfg.tour={...DEF.tour,...G.cfg.tour};G.cfg.kar={...NEU,...G.cfg.kar,tritte:{...G.cfg.kar?.tritte}};G.cfg.mem={...G.cfg.mem};G.cfg.rek={...G.cfg.rek};if(!ARENAS[G.cfg.arena])G.cfg.arena='verein';if(!heil(G.cfg.mst))delete G.cfg.mst;if(!pruefHeil(G.cfg.tour))delete G.cfg.tour.pruef;G.cfg.abz={z:{...G.cfg.abz?.z},da:{...G.cfg.abz?.da}};G.cfg.lek={...G.cfg.lek};
// Wer steht auf der Matte? Im Turnier ersetzt der Turniergegner den eingestellten Gegner, in der Vereinsmeisterschaft (G.gast) sind beide Figuren Gäste
const TRAINER={name:'Trainer',sex:'m',skin:1,hair:0x2a2320};
// „Zu zweit“ (G.netz, js/zweiseiten.js): Der Gegner ist der Mensch am anderen Handy
G.P=i=>G.gast?G.gast[i]:i&&G.netz?.p?G.netz.p:i&&G.trainer?TRAINER:i&&G.opp?G.opp:G.cfg.p[i];
ladeWahl(G.cfg);setMusik(G.cfg.music);
// Klangbild: Kleine Lautsprecher brauchen eine andere Abmischung als Kopfhörer. „auto“ nimmt am Handy und Tablet die kleine
G.ton=()=>{const c=G.cfg;setPult({bild:c.tonBild==='handy'||c.tonBild==='gross'?c.tonBild:touchDev()?'handy':'gross',halle:c.arena,musik:c.volM??.7,menge:c.volP??.7})};G.ton();
G.save=()=>{try{localStorage.setItem('tkd-cfg',JSON.stringify(G.cfg))}catch{}};
// Abzeichen (js/abzeichen.js): bisherige Erfolge zählen beim ersten Start still mit, danach meldet sie das Spiel
const datum=()=>new Date().toISOString().slice(0,10);if(pruefeAbz(G.cfg,datum()).length)G.save();G.abzNeu=[];
G.abz=()=>{const n=pruefeAbz(G.cfg,datum());if(!n.length)return;G.save();G.abzNeu.push(...n);UI.abzMeldung(n)};
// Welche Stufe, entscheidet js/stufe.js. „Sehr niedrig“ ist „Niedrig“ (G.q=0) mit vereinfachter Halle und einfachem Licht (js/leicht.js)
const ST=window.STUFE;G.leicht=LEICHT;G.q=Math.max(0,ST.wert);G.stufe=LEICHT?-1:G.q;G.stufeName=LEICHT?'Sehr niedrig':['Niedrig','Mittel','Hoch','Ultra'][G.q];
// Feinere Bewegungen und besserer Stoff: nur „Ultra“ am PC, das Handy rechnet unverändert
G.fein=G.q>2&&!touchDev();
const load=(p,t)=>{document.querySelector('.lb i').style.width=p+'%';$('loadT').textContent=t};
let R,scene,cam,arena,fx,post,ref;
// „Weiche Bewegungen“ gilt auf allen Stufen und ist sofort umschaltbar
// Feine Bewegungen (weiches Aufsetzen, ruhige Standfüße, Hände sinken nicht in die Weste) kosten kaum Rechenzeit und laufen darum überall außer „Niedrig“
const neuRig=(f,kaempfer)=>{const r=new Rig(f);r.weich=G.cfg.weich!==false;if(kaempfer&&!r.fein&&G.q>0){r.feinMit=true;r.fein=r.weich}return r};
G.setWeich=v=>{G.cfg.weich=v;G.save();for(const r of[...G.rigs,ref?.rig,...(G.coach||[]).map(c=>c.rig)])r?.setWeich(v)};
// Schiedsrichter, auf stärkeren Geräten auch die Betreuer
// „Ultra“ am PC: genaue Zuschauer für die vorderen Reihen. Getauscht wird nie mitten im Kampf, damit nichts stockt
async function vorn(){if(!G.fein||G.vorn)return;G.vorn=true;const D=await ladeLeute(),n=arena.leute(D);R.initTexture(D.map);R.initTexture(D.nor);if(!q.has('test')){await R.compileAsync(n[0],cam,scene);while(G.match&&!G.paused&&G.match.phase==='fight')await new Promise(r=>setTimeout(r,400))}arena.vorn(true)}
async function dazu(){if(G.q<1||ref)return;const fein=G.q>2||(G.q>1&&!touchDev()),b=fein?await body('m'):await loadBody('m',1),f=makeFigure(b,{skin:SKINS[1],hair:0x2a2320,referee:true,q:fein?G.q:Math.min(1,G.q)});if(fein)G.coach=await coaches(b);const r=faceTexture({skin:SKINS[1],body:b});f.mats.skin.map=r.tex;f.mats.limb.color.set(r.tone);f.mats.eye.map=eyeTexture();if(q.has('test'))await vorn();scene.add(f.group);ref=G.ref={fig:f,rig:neuRig(f),x:0,z:-2.3,face:-Math.PI/2,front:'L',vx:0,vz:0,st:100,act:'idle',t:0,dur:0,lastAtk:0,show:null,showT:0}}
async function setup(){
  // Ab „Hoch“ glättet die Nachbearbeitung die Kanten selbst. Eine zweite Glättung der Leinwand wäre unsichtbar und kostet nur Zeit
  const direkt=G.q<2||(ST.auto&&!touchDev());
  R=G.R=new T.WebGLRenderer({canvas:$('gl'),antialias:direkt,depth:direkt,powerPreference:'high-performance',preserveDrawingBuffer:q.has('test')});
  R.shadowMap.enabled=true;R.shadowMap.type=G.q>2&&softShadows()?T.BasicShadowMap:T.PCFShadowMap;
  {const g=R.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');let n=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);n=String(n||'').replace(/ ?\((TM|R)\)/gi,'');G.gpu=(/ANGLE \([^,]*, ?([^,]*?)( Direct3D| \(0x|,|\))/.exec(n)?.[1]||n).replace(/\/PCIe.*|\(TM\)|\(R\)/g,'').trim();G.weakGpu=/intel|uhd|iris|swiftshader|llvmpipe|basic render/i.test(n)&&!/arc/i.test(n)}R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;
  scene=G.scene=new T.Scene();cam=G.cam=new T.PerspectiveCamera(30,1,.1,60);
  load(20,'Baue die Halle …');await tick();await loadCrowd();arena=G.arena=buildArena(scene,R,G.q,G.cfg.arena,G.fein);if(LEICHT){halleAlsBild(scene,R,arena);/* Das Rundbild lebt nur im Grafikspeicher: Geht der verloren (App-Wechsel), neu laden */$('gl').addEventListener('webglcontextrestored',()=>{if(G.ready)G.neuLaden()})}fx=G.fx=new Effects(scene,G.fein);G.conf=new Confetti(scene,G.fein?900:G.q>0?260:120,G.fein);
  load(50,'Kämpfer ziehen den Dobok an …');await tick();for(const i of[0,1])try{G.faces[i]=await loadFace('p'+i)||null}catch{}
  await Promise.all([G.setFighter(0),G.setFighter(1)]);window.VORBILD=null;tonLaden();
  // Schiedsrichter und Betreuer sieht man erst im Kampf: Sie kommen nach dem Menü dazu. Nur die Prüfprogramme warten darauf
  if(q.has('test'))await dazu();
  if(G.q>1)post=G.post=new Post(R,G.q>2,G.q===2&&matchMedia('(pointer:coarse)').matches,G.fein);if(post)post.scharf=G.cfg.unscharf===false;
  size();addEventListener('resize',size);
}
// Betreuer: stehen als ganze Figuren am Mattenrand und fiebern mit
async function coaches(b){const fb=await loadBody('f',1),mb=await loadBody('m',1),L=[];for(const i of[0,1]){const B=i?fb:mb,f=makeFigure(B,{skin:SKINS[i?0:2],hair:i?0x3a2214:0x17110d,referee:true,cloth:i?0x8e151c:0x123f9e,q:1,sim:false});const r=faceTexture({skin:SKINS[i?0:2],body:B});f.mats.skin.map=r.tex;f.mats.limb.color.set(r.tone);f.mats.eye.map=eyeTexture();f.group.visible=false;scene.add(f.group);L.push({fig:f,rig:neuRig(f),x:i?5.6:-5.6,z:-1.2,face:i?Math.PI:0,front:'L',vx:0,vz:0,st:100,act:'idle',t:0,dur:0,lastAtk:0,show:'att',showT:0,acc:.05/* sofort hinstellen, sonst steht er ein Bild lang in der Mitte */})}return L}
function coachStep(dt,m){for(const[i,c]of(G.coach||[]).entries()){const p=c.fig.group,cx=cam.position.x-c.x,cz=cam.position.z-c.z,look=V(0,0,-1).applyQuaternion(cam.quaternion),hide=Math.hypot(cx,cz)<3.2||(-cx*look.x-cz*look.z)<0;p.visible=!hide;if(hide||dt<=0)continue;c.acc=(c.acc||0)+dt;if(c.acc<.03)continue;c.showT+=c.acc;if(c.show!=='att'&&c.showT>(c.show==='win'?2.3:2))c.show='att';c.rig.update(c,c.acc,{show:c.show,showT:c.showT,ref:c.show==='att'});c.acc=0}}
const tick=()=>new Promise(r=>setTimeout(r));
G.dpr=()=>(G.q>2?Math.min(3,Math.max(1.5,(devicePixelRatio||1)*1.25)):Math.min(devicePixelRatio||1,G.q>1?2:G.q>0?1.6:LEICHT?1:1.2))*(G.res||1);
function size(){R.setPixelRatio(G.dpr());R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();if(post)post.size(R.domElement.width,R.domElement.height);fx.pts.material.uniforms.h.value=innerHeight*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360))}
// Augen, Wimpern und Mund sieht man im verschwommenen Spiegelbild der Matte nicht: am Handy dort weglassen
const kleinteile=()=>[...G.figs,ref?.fig].flatMap(f=>f?['eye','lash','teeth','tongue','hoehle'].map(k=>f.meshes[k]).filter(Boolean):[]);
// „Ultra“ am PC: echte Rechenzeit der Grafikkarte messen, sonst sieht man bei 60 Hz nicht, wie viel Luft ist. Nicht jeder Browser kann das
const uhr={x:null,q:null,ms:0,top:0,n:0,an(g){if(this.x===null)this.x=g.getExtension('EXT_disjoint_timer_query_webgl2')||false;if(!this.x)return;if(this.q&&g.isContextLost()){this.q=this.x=null;return}if(this.q){if(!g.getQueryParameter(this.q,g.QUERY_RESULT_AVAILABLE))return;const w=g.getParameter(this.x.GPU_DISJOINT_EXT)?0:g.getQueryParameter(this.q,g.QUERY_RESULT)/1e6;g.deleteQuery(this.q);this.q=null;if(w>.05&&w<200){this.ms=this.n?this.ms+(w-this.ms)*.08:w;this.n++;this.top=Math.max(this.ms,(this.top||0)*.9995)}}this.q=g.createQuery();g.beginQuery(this.x.TIME_ELAPSED_EXT,this.q);return true},aus(g){g.endQuery(this.x.TIME_ELAPSED_EXT)},neu(){this.n=this.top=0}};G.uhr=uhr;$('gl').addEventListener('webglcontextrestored',()=>{uhr.x=uhr.q=null});
const wv=new T.Vector4(),wp=new T.Vector3();
function fein(){arena.glied(G.rigs,ref);if(!post)return;post.glieder=G.rigs;post.licht=[arena.lichter,arena.mitte,.0062*(1-.35*arena.dim)*(1+.5*(arena.sh||0))];const w=fx.welle;if(w){wp.copy(w.p).project(cam);const d=w.p.distanceTo(cam.position),k=.5/(Math.tan(cam.fov*Math.PI/360)*d),e=1-(1-w.t)**2;post.welle={v:wv.set(wp.x*.5+.5,wp.y*.5+.5,w.r*k*(.15+e),wp.z<1?.020*w.s*(1-w.t)*Math.min(1,2.2/d):0),b:.055*k}}else post.welle=null}
G.resize=size;G.draw=()=>{const zeit=G.fein&&uhr.an(R.getContext());try{male()}finally{if(zeit)uhr.aus(R.getContext())}};const male=()=>{if(G.fein)fein();
  arena.mirror&&post&&G.aus!=='spiegel'&&arena.mirror(R,cam,post.mob?kleinteile():undefined);post?post.render(scene,cam,clamp(G.shake,0,1)*(G.stop>0?1:.4),G.time,G.focus||5,G.dof??.5):R.render(scene,cam)};
// „Ultra“ lädt die feinsten Figuren; klappt das nicht, geht es mit denen von „Hoch“ weiter
const body=async s=>{if(G.q>2)try{return await loadBody(s,2)}catch(e){console.warn(e)}return loadBody(s,G.q>1?0:1)};
G.setFighter=async i=>{const c=G.P(i),b=await body(c.sex);const old=G.figs[i];if(old){scene.remove(old.group);old.dispose();for(const x of old.brille||[]){x.geometry.dispose();x.material.dispose()}}
  const f=G.figs[i]=makeFigure(b,{verein:(!i||G.netz?.p)&&ANZUEGE[c.anzug]?.verein?{c:ANZUEGE[c.anzug].feld,logo:logoBild()}:null,team:i?'red':'blue',referee:!!i&&!!G.trainer,skin:SKINS[c.skin],hair:c.hair,belt:BELTS[c.belt??(i?6:G.myBelt())].c,anzug:(i?G.netz?.p&&ANZUEGE[c.anzug]:offen(c.anzug,G.cfg.tour))?ANZUEGE[c.anzug].c:null,q:G.q,fein:G.fein,cloth:!G.noCloth});scene.add(f.group);if(post?.mob||LEICHT)f.group.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=-3});G.rigs[i]=neuRig(f,true);G.applyFace(i);G.rigs[i].update(G.match?.f[i]||G.pose[i],1/60,{show:G.mode==='menu'?'att':null});return f};
G.applyFace=i=>{const f=G.figs[i],c=G.P(i),F=G.gast?null:i&&G.netz?.p?G.netz.p.gesicht||null:i&&(G.opp||G.trainer)?null:G.faces[i],B=f.body;const r=faceTexture({skin:SKINS[c.skin],body:B,...(F?{photo:F.canvas||(F.canvas=toCanvas(F)),pts:F.pts,brille:F.brille,scan:scanVon(F)}:{})});const N=F&&!r.augen,m=f.mats;m.skin.map?.dispose();m.skin.map=r.tex;m.skin.needsUpdate=true;if(m.eye.map&&m.eye.map!==r.tex)m.eye.map.dispose();m.eye.map=N?r.tex:(G.fein?augeFein:eyeTexture)(r.iris||['#5b7fa0','#5a3a22','#4a2c18','#3a2214','#2a180e'][c.skin]);m.eye.roughness=N?.22:G.fein?.42:.09;if(m.eye.userData.tief){m.eye.userData.tief.value=N?0:1;m.eye.clearcoat=N?0:1;m.eye.envMapIntensity=N?1.1:1.35;f.meshes.eye.receiveShadow=!!N;const l=m.skin.userData.lid.value;l.w=N?0:l.r??=l.w}m.eye.needsUpdate=true;m.limb.color.set(r.tone);f.photo=!!N;
  for(const k of['skin','eye','lash','teeth','tongue']){const h=f.meshes[k];if(!h)continue;if(h.geometry!==B.geos[k])h.geometry.dispose();h.geometry=fitHead(B.geos[k],B.lm,r.fit||(c.face?shape(B.lm,c.face):null),!!N&&k==='eye',k==='skin')}if(f.meshes.lash)f.meshes.lash.visible=!N;
  for(const x of f.brille||[]){f.group.remove(x);x.geometry.dispose();x.material.dispose()}f.brille=r.brille?baueBrille(r.brille,B,f.meshes.skin.geometry,G.fein):[];for(const x of f.brille){x.bind(f.skel,new T.Matrix4());x.bindMode='detached';f.group.add(x)}f.fund=F?{brille:!!r.brille,zaehne:r.zaehne,form:r.form,seiten:r.seiten}:null};
const shape=(lm,F)=>{const[w,no,mo]=F.map(x=>1+(x-1)*2);const e=lm.eye[1],n0=e-lm.nose[1],m0=e-lm.corner[1];return{w,no:n0*no,mo:m0*mo,n0,m0,h0:e-lm.chin[1]}};
// Gespeicherter Scan: Punkte und Seitenbilder für js/kopfform.js
const scanBild=new WeakMap();function scanVon(F){const s=F.scan;if(!s?.q)return;try{return{echt:s.echt,v:[{q:s.q,f:s.f},...(s.seiten||[]).map(a=>{let c=scanBild.get(a);if(!c)scanBild.set(a,c=a.canvas||toCanvas(a));return{q:a.q,f:a.f,c}})]}}catch(e){console.warn('Scan nicht lesbar',e)}}
function toCanvas(F){const c=document.createElement('canvas');c.width=F.w;c.height=F.h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(F.data),F.w,F.h),0,0);return c}
G.pose=[0,1].map(i=>({i,x:i?.62:-.62,z:0,face:i?-Math.PI+.75:-.75,front:'L',vx:0,vz:0,st:100,act:'idle',t:0,dur:0,lastAtk:0}));
// --------------------------------------------------------- Spielablauf
// Turnierkampf vorbereiten: Gegner anziehen, eigenen Gürtel anlegen
G.arenaName=()=>ARENAS[G.cfg.arena]?.name||'Arena';
G.startTour=async()=>{const t=G.cfg.tour;G.opp=opponent(t.belt,t.stage,t.pech);await Promise.all([G.setFighter(0),G.setFighter(1)]);G.start('fight')};
G.clearOpp=async()=>{if(!G.opp&&!G.gast&&!G.trainer)return;G.opp=G.gast=null;G.trainer=false;await Promise.all([G.setFighter(0),G.setFighter(1)])};
// Aufgaben erst nach dem Kampf fertig rechnen; Sterne gibt es nur für Siege
G.settle=()=>{const m=G.match,me=m.winner===0,t=G.cfg.tour;for(const q of G.tasks)if((q.k==='sauber'&&me&&!G.gjN)||(q.k==='glatt'&&me&&m.log.every(l=>l.w===0)))q.done=true;{const a=G.ai[1],h={};if(G.opp&&a){let s=0;for(const k in a.habits)s+=a.habits[k];for(const k in a.habits)h[k]=+(a.habits[k]*Math.min(1,14/s)*.7).toFixed(2);G.cfg.mem[G.opp.name]=h}const K=G.cfg.kar,b=m.f[0].stats.by;for(const k in b)K.tritte[k]=(K.tritte[k]||0)+b[k].hit;me?K.siege++:K.niederlagen++;K.ko+=m.f[1].downs}
  const n=me?G.tasks.filter(q=>q.done).length:0,before=t.stars;t.stars+=n;const r={stars:n,unlock:Object.values(ARENAS).filter(a=>a.stars>before&&a.stars<=t.stars).map(a=>a.name),anzug:Object.values(ANZUEGE).filter(a=>a.stars>before&&a.stars<=t.stars).map(a=>a.name),rekord:rekorde(G.cfg.rek,m),belt:null,champ:false,punkte:0};if(G.opp){r.punkte=gewinn(me,t.stage===2,t.stage===2&&t.belt>=5);G.cfg.kar.punkte+=r.punkte}
  kampfAbz(G.cfg,m.log,me);if(G.opp)t.pech=me?0:(t.pech||0)+1;if(G.opp&&me){if(t.stage===2&&!t.black){t.pruef=pruefNeu();r.pruef=true;r.champ=t.belt>=5}else if(++t.stage>2){t.stage=0;if(t.belt>=5){r.champ=true;t.champ=(t.champ||0)+1;t.black=true;t.belt=0}else t.belt++;r.belt=BELTS[r.champ?6:t.belt]}}G.save();G.abz();return r};
G.myBelt=()=>G.cfg.tour.black?6:G.cfg.tour.belt;
// „Automatisch“ in eine Stärke übersetzen
G.lv=l=>l==='auto'?stufe(G.cfg.autoW):l;G.istAuto=()=>G.mode==='fight'&&!G.opp&&!G.gast&&!G.netz&&G.cfg.level==='auto';
// Nach jeder Runde nachregeln; ab der nächsten Runde kämpft der Gegner mit der neuen Stärke, behält aber Stil und Gedächtnis
function regeln(e,m){if(!G.istAuto())return;const l=m.log.at(-1);G.cfg.autoW=nachRunde(G.cfg.autoW,e.w===0,Math.abs(l.score[0]-l.score[1]));G.save();if(!e.match)G.ai[1]=new AI(1,stufe(G.cfg.autoW),G.aiS,undefined,{habits:G.ai[1].habits})}
G.tag=()=>{const t=tagesaufgabe(G.cfg.tag);if(t!==G.cfg.tag){G.cfg.tag=t;G.save()}return t};
G.start=(mode,o={})=>{G.tanz=null;lied.stopp();if(mode==='fight')lied.laden(tanzWahl(G.cfg));bruchWeg();G.figs[1].group.visible=true;G.jubel=0;G.abzNeu=[];const uebung=mode==='training'||mode==='bruch';G.mode=mode;G.paused=false;G.over=false;G.match=new Match({seed:o.seed??(Date.now()&0xffffff),roundTime:o.roundTime||G.cfg.roundTime,training:uebung,introT:uebung?1:o.quick?190:G.opp&&!G.pruef?540:360,rest:8,mods:G.opp?[G.cfg.kar,gegnerWerte(G.cfg.tour.champ)]:[null,null]});G.lesson=null;G.cere=null;G.ai=[mode==='demo'?new AI(0,G.lv(o.level||G.cfg.level),(o.seed||Date.now())+1):null,uebung||G.netz?null:new AI(1,G.lv(o.level||G.opp?.level||G.cfg.level),G.aiS=(o.seed||Date.now())+2,o.style||G.opp?.style,{trait:G.opp?.trait,habits:G.opp?G.cfg.mem[G.opp.name]:null})];G.trainMode='steht';G.trainAI=null;G.rec=[];G.replay=null;G.repN=0;G.repWait=null;G.gjN=0;G.sw=[0,0];G.work=[0,0];G.figs.forEach(f=>f.clean?.());$('hud').classList.remove('rep');UI.replay(null);G.tasks=mode==='fight'?(o.tasks||pickTasks(G.opp?Math.min(2,G.opp.n/6|0):(G.cfg.level==='auto'?(G.cfg.autoW<.35?0:G.cfg.autoW<.7?1:2):['leicht','mittel','schwer'].indexOf(G.cfg.level)),Date.now()%9999)):[];
  G.acc=0;G.scale=1;G.slow=0;G.stop=0;G.prev=G.match.f.map(f=>({x:f.x,z:f.z,face:f.face}));G.rigs.forEach(r=>r.reset());G.hitHead=[0,0];if(ref){ref.show=null;ref.rig.reset()}G.show=[null,null];G.showT=[0,0];G.camA=null;G.win=null;G.tip={weak:0,graze:0,blk:0,head:0,stale:0};G.tipS={weak:0,graze:0,blk:0,head:0};G.serie=[0,0];UI.serie(0);UI.eng(false);$('hud').className='';$('touch').classList.toggle('hide',!touchDev());$('train').classList.toggle('hide',mode!=='training');$('train').classList.toggle('t',touchDev());$('msg').className='';$('sub').className='';G.input.on=true;G.input.clear();{const tr=!uebung&&!o.probe&&(G.cfg.klang?.auftakt??'neu')!=='aus';szene('start',{art:mode==='training'?'training':uebung?'uebung':'kampf',t:G.match.o.introT/60,trommel:tr});if(tr)S.auftakt()}$('kh').classList.toggle('hide',(touchDev()&&!G.input.pad?.active)||(mode!=='fight'&&mode!=='bruch')||!G.cfg.keys);UI.lesson();UI.keys();UI.trainPanel();UI.hud(true);UI.tasks();G.conf.stop();G.cut=-1;if(mode==='bruch'){G.bruchP=o.stufe?!!o.pratze:!!G.bruchP;bruchStart(o.stufe||G.bruchStufe||'brett',o.folge)}};
// Pratzentraining: Der Trainer (ohne Weste und Helm) übernimmt die Figur des Gegners
G.pratzeStart=async stufe=>{if(!G.trainer){G.trainer=true;await G.setFighter(1)}G.start('bruch',{stufe,pratze:true})};
// --------------------------------------------------------- Bruchtest: eigener Ablauf (js/bruch.js), benutzt nur die Tritte der Kampflogik
const STAND=.62,pruefWort=b=>b.geschafft?'Teil bestanden':'Noch nicht bestanden';
function bruchWeg(){const b=G.bruch;if(!b)return;b.holz.fort();G.bruch=null;$('hud').classList.remove('bruch');$('touch').classList.remove('br');$('br').className='hide';G.figs[1].group.visible=true;G.rigs.forEach(r=>r.reset())}
function bruchStart(stufe,folge){const pr=G.bruchP,m=G.match,b=pr?new Pratze(stufe):new Bruch(stufe,undefined,folge);if(!stufe.pruef)G.bruchStufe=stufe;if(!pr)setKlang('holz','bruch');b.holz=pr?new Pratzen(scene,G.fein):new Bretter(scene,G.fein);G.bruch=b;m.phase='fight';m.takeEvents();m.f[0].x=-1.1;m.f[1].x=STAND;G.prev=null;if(!pr){G.figs[1].group.visible=false;G.rigs[1].update({...m.f[1],x:60},1/60,{show:'att'})}$('hud').classList.add('bruch');$('touch').classList.add('br');UI.bruch();bruchEreignisse(true)}
// Abstand, aus dem der Tritt genau passt
const bruchAb=k=>{const T0=TECH[k];return T0.min+(T0.max-T0.min)*.62+T0.lunge*.75};
function bruchLogik(){const m=G.match,b=G.bruch,f=m.f[0],o=m.f[1],inp=G.input.read();m.frame++;G.prev=[{x:f.x,z:f.z,face:f.face},{x:o.x,z:o.z,face:o.face}];const dx=o.x-(b.pads?b.abst():bruchAb(b.tech))-f.x;
  if(inp.tech&&f.act==='idle'&&b.tritt(inp.tech)){f.st=100;f.stale={};f.counter=0;m.attack(f,o,b.tech)}
  if(f.act==='idle'){const v=clamp(dx*4,-1.8,1.8);f.vx+=((Math.abs(dx)>.02?v:0)-f.vx)*.18;f.vz+=(-f.z*3-f.vz)*.18;f.x+=f.vx/FPS;f.z+=f.vz/FPS;f.moving=Math.abs(dx)>.08?1:0;f.st=100;let t=Math.atan2(-(o.z-f.z),o.x-f.x)-f.face;t-=Math.PI*2*Math.round(t/(Math.PI*2));f.face+=clamp(t,-.12,.12)}else m.advance(f,noInput(),o);
  if(b.z==='tritt'&&f.act==='attack'&&f.t>f.wind){f.landed=true;b.treffer()}
  b.step(1/FPS,f.act==='idle'&&(b.pads||Math.abs(dx)<.08));events(m);bruchEreignisse()}
function bruchEreignisse(sofort){if(G.bruch.pads)return pratzeEreignisse();const b=G.bruch,m=G.match,f=m.f[0];for(const e of b.ereignisse()){if(e.type==='neu'){b.holz.stelle(e.tech,e.n,STAND-.13,0,f.front==='R',sofort);UI.bruch()}
  else if(e.type==='falsch'){if(G.time-(b.fT??-9)>1){b.fT=G.time;UI.toast('Gefragt ist '+TECH[b.tech].name)}}
  else if(e.type==='bruch'){const p=b.holz.punkt(),d=dirOf(0),k=TECH[e.tech];at(vx(0));b.holz.brich(e.n,e.kraft);S.bruch(e.n);if(e.alle){S.wucht(.35+e.n*.12);fx.burst(p,d,16+e.n*7);G.stop=3+e.n;G.shake=Math.max(G.shake,.3+.13*e.n);G.punch=Math.min(.6,.25+e.n*.08);if(e.n>2)G.slow=.55;pop(p.clone().add(V(.3,.12,0)),`<b>${e.von>1?e.n+' Bretter!':e.genau?'Perfekt!':'Durch!'}</b><span>${e.genau?(e.von>1?'PERFEKT · ':'')+(b.S.zeit?'+1 Sekunde':k.name):k.name}</span>`,e.genau?'#ffcf5a':'#8fb9ff');cheer(.3+.14*e.n+(e.genau?.12:0));arena.excite=Math.min(1.2,arena.excite+.15+e.n*.12);arena.fan(0,.3+e.n*.15);S.point(e.genau?3:1);G.input.pad?.rumble(.3+e.n*.12,.4,120)}
    else{G.stop=4;G.shake=Math.max(G.shake,.3);S.ooh(.6);pop(p.clone().add(V(.3,.12,0)),`<b>${e.n?`${e.n} von ${e.von}`:'Hält!'}</b><span>${b.kraft>0?'KNAPP DANEBEN':'ZU FRÜH ODER ZU SPÄT'}</span>`,'#ff9d5c')}UI.bruch()}
  else if(e.type==='ende'){szene('runde',{gut:!!(b.medaille||b.geschafft)});m.phase='matchEnd';m.roundWinner=0;if(!G.gast){if(!G.pruef)b.neuR=merke(G.cfg,b);zaehle(G.cfg,'brett',b.n);G.save();G.abz()}b.endT=1.9;G.show=[b.medaille||b.geschafft?'win':'lose',null];G.showT=[-.25,0];if(b.S.zeit)S.buzzer();if(b.medaille){S.victory(female(0));cheer(1);arena.wave?.();if(b.medaille>2)G.conf.start(f.x,f.z,0)}else S.ooh(.6);msg(b.geschafft?(b.S.zeit?`${b.n} Bretter`:'Geschafft!'):'Vorbei',G.pruef?pruefWort(b):b.medaille?['','Bronze','Silber','Gold'][b.medaille]:'',true);UI.bruch()}}}

function pratzeEreignisse(){const b=G.bruch,m=G.match,f=m.f[0],H=b.holz,kopf=()=>H.punkt().add(V(0,.26,0));for(const e of b.ereignisse()){
  if(e.type==='weg')H.ruhe();
  else if(e.type==='ziel'){H.zeige(LAGEN[e.lage].tech[0],STAND-.13,f.front==='R');at(vx(1));S.stoff(.5)}
  else if(e.type==='tritt')H.zeige(e.tech,STAND-.13,f.front==='R');
  else if(e.type==='treffer'){const T0=TECH[e.tech];at(vx(1));H.triff(.7+T0.pow/90);S.body(.55+T0.pow/90,'dollyo');S.wucht(.2+T0.pow/120);fx.burst(H.punkt(),dirOf(0),10+T0.pow*.35);G.stop=2+Math.round(T0.pow/16);G.shake=Math.max(G.shake,.18+T0.pow/130);G.punch=Math.min(.5,.18+T0.pow/110);G.rigs[1].hit(.6,0,.10+T0.pow/260);S.point(e.punkte>4?3:1);G.input.pad?.rumble(.2+T0.pow/120,.35,90);if(touchDev())navigator.vibrate?.(18);
    pop(kopf(),`<b>+${e.punkte}</b><span>${e.schnell?'SCHNELL! ':''}${T0.name}</span>`,e.schnell?'#ffcf5a':'#8fb9ff');if(b.serie%5===0){cheer(.35+Math.min(.5,b.serie/40));arena.excite=Math.min(1.2,arena.excite+.4);UI.toast(`${b.serie} Treffer in Folge`)}}
  else if(e.type==='falsch'||e.type==='spaet'){S.block();S.ooh(.4);H.ruhe();const L=LAGEN[e.lage].tech.map(t=>TECH[t].name);pop(kopf(),`<b>${e.type==='falsch'?'Falsch':'Zu spät'}</b><span>${e.type==='falsch'?TECH[e.tech].name.toUpperCase():''}</span>`,'#ff9d5c');UI.toast('Gefragt: '+L.join(' oder '))}
  else if(e.type==='ende'){szene('runde',{gut:!!b.medaille});H.ruhe();m.phase='matchEnd';m.roundWinner=0;if(!G.pruef)b.neuR=merkePratze(G.cfg,b);zaehle(G.cfg,'pratze',b.n);G.save();G.abz();b.endT=1.9;G.show=[b.medaille?'win':'lose',null];G.showT=[-.25,0];S.buzzer();if(b.medaille){S.victory(female(0));cheer(1);if(b.medaille>2)G.conf.start(f.x,f.z,0)}else S.ooh(.6);msg(b.S.leben?`${b.punkte} Punkte`:`${b.n} Treffer`,G.pruef?pruefWort(b):['','Bronze','Silber','Gold'][b.medaille],true)}
  UI.bruch()}}

// Heldenbild der eigenen Figur für „Ergebnis teilen“: einmal in Bildgröße zeichnen, danach alles zurückstellen. ohne=true zeigt die Spielfigur statt des eigenen Gesichts
G.foto=(w,h,ohne)=>{const f=G.match?.f[0]||G.pose[0],r=G.rigs[0],F0=G.faces[0],aus=[G.figs[1].group,ref?.fig.group,...(G.coach||[]).map(c=>c.fig.group),arena.aid,G.bruch?.holz.g].filter(o=>o?.visible),pr=R.getPixelRatio(),sch=post?.scharf,fo=G.focus,ds=G.dof,c=document.createElement('canvas');
  try{if(ohne&&F0){G.faces[0]=null;G.applyFace(0)}aus.forEach(o=>o.visible=false);for(let i=0;i<(G.show?.[0]==='win'&&!G.tanz?1:50);i++)r.update(f,1/60,{show:'win',showT:1.1+i/90,side:1});const k=Math.min(1.5,2048/h);R.setPixelRatio(1);R.setSize(Math.round(w*k),Math.round(h*k),false);cam.aspect=w/h;const fov=cam.fov;cam.fov=30;cam.updateProjectionMatrix();if(post){post.size(R.domElement.width,R.domElement.height);post.scharf=true}
    const p=r.pos('hips'),d=-f.face+.42,D=4.7,vor=V(Math.cos(d),0,Math.sin(d)),re=V(vor.z,0,-vor.x);cam.position.set(p.x,.82,p.z).addScaledVector(vor,D);cam.lookAt(p.x,.98,p.z);cam.updateMatrixWorld();arena.light(V(p.x,0,p.z),re,vor);G.focus=D+.35;G.dof=.5;G.draw();c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(R.domElement,0,0,w,h);cam.fov=fov}
  finally{aus.forEach(o=>o.visible=true);if(ohne&&F0){G.faces[0]=F0;G.applyFace(0)}if(post)post.scharf=sch;G.focus=fo;G.dof=ds;R.setPixelRatio(pr);size();G.draw()}return c};
// Vereinsmeisterschaft (js/meister.js, Seiten in js/meisterseiten.js). Vor jedem Durchgang ziehen sich die beiden Figuren um
G.mstFigur=async i=>{const M=G.cfg.mst;G.gast=[mstFigur(M.spieler[i],i),MSTGEGNER[M.level]];await Promise.all([G.setFighter(0),G.setFighter(1)])};
G.mstStart=()=>{const M=G.cfg.mst;if(mstArt(M)==='bruch')G.start('bruch',{stufe:'serie',folge:mstFolge(M)});else G.start('fight',{seed:M.seed%1e6+1,level:M.level,style:'allround',roundTime:60,tasks:[]})};
G.mstFertig=()=>{const M=G.cfg.mst,i=mstDran(M),e=G.mode==='bruch'?ausBruch(G.bruch):ausKampf(G.match);trage(M,e);G.save();G.ruhe();UI.mstStand(i,e)};
// Gürtelprüfung (js/pruefung.js, Seiten in js/pruefseiten.js): den nächsten Teil starten
G.pruefStart=async(da=()=>true)=>{const t=G.cfg.tour,p=t.pruef,s=pruefStufen(t.belt);if(!p)return;G.opp=null;if(p.teil===0){if(!G.trainer){G.trainer=true;await G.setFighter(1)}}else if(p.teil===2){G.trainer=false;G.opp=opponent(t.belt,1,p.pech);await G.setFighter(1)}if(!da())return;
  G.pruef=true;pruefAnlauf(t);G.save();if(p.teil<2)return G.start('bruch',{stufe:p.teil?s.bretter:s.pratzen,pratze:!p.teil});
  // Eine Runde entscheidet: Beide starten mit einem Rundensieg, wie im dritten Durchgang. So bleibt die Kampflogik unverändert
  G.start('fight',{roundTime:PRUEFZEIT,tasks:[]});G.match.f.forEach(f=>f.rounds=1);UI.hud()};
G.pruefFertig=()=>{const t=G.cfg.tour,b=G.bruch,m=G.match,teil=t.pruef.teil,l=m.log[0],e=teil===0?{ok:b.geschafft,n:b.n,von:b.S.anzahl}:teil===1?{ok:b.geschafft,n:b.n}:{ok:m.winner===0,punkte:l?l.score:[0,0]};
  if(teil===2){const K=G.cfg.kar,s=m.f[0].stats.by;for(const k in s)K.tritte[k]=(K.tritte[k]||0)+s[k].hit}const vor=t.stars,r=pruefTrage(t,e.ok),L=o=>Object.values(o).filter(a=>a.stars>vor&&a.stars<=t.stars).map(a=>a.name);G.save();G.abz();G.ruhe();
  if(!r.fertig)return UI.pruef({...e,teil});r.unlock=L(ARENAS);r.anzug=[...L(ANZUEGE),...(r.meister&&t.champ===1?[ANZUEGE.meister.name]:[])];G.clearOpp();UI.pruefErg(r)};
// Kampf oder Übung beenden, ohne die Seite zu wechseln
G.ruhe=()=>{G.pruef=false;if(G.tanz&&!G.tanz.fertig)lied.stopp();G.tanz=null;bruchWeg();G.lesson=null;G.cere=null;window.speechSynthesis?.cancel?.();$('le').classList.add('hide');G.conf.stop();G.replay=null;G.repWait=null;G.mode='menu';G.match=null;G.paused=false;G.input.on=false;$('hud').classList.add('hide');G.rigs.forEach(r=>r.reset());G.scale=1;G.stop=0;G.camA=null;G.jubel=0;szene('ruhe')};
G.quit=()=>{if(G.netz)return G.netz.verlassen();G.ruhe();G.clearOpp();UI.main()};
const nm=i=>G.P(i).name,isDu=i=>nm(i).toLowerCase()==='du',fuer=i=>isDu(i)?'dich':nm(i);
const msg=(t,s,stay)=>{const m=$('msg');m.textContent=t;m.className='';void m.offsetWidth;m.className=stay?'stay':'on';$('sub').textContent=s||'';$('sub').className=s?'on':'';clearTimeout(G.mT);if(s&&!stay)G.mT=setTimeout(()=>$('sub').className='',1500)};
G.msg=msg;
function pop(p,html,col){const v=p.clone().project(cam);const d=document.createElement('div');d.className='pop';d.style.cssText=`left:${clamp((v.x+1)*50,8,92)}%;top:${clamp((1-v.y)*50,30,80)}%;color:${col}`;d.innerHTML=html;$('pops').append(d);setTimeout(()=>d.remove(),1050)}
const COL=['#8fb9ff','#ff9a9f'];
const task=(k,who)=>{if(who!==0||G.mode!=='fight'||G.gast||G.netz)return;if(k!=='kopf'&&k!=='dreh'){zaehle(G.cfg,k);G.abz()}{const q=G.tag();if(q.k===k&&!q.done){if(++q.g>=q.need){q.done=true;q.serie++;G.cfg.tour.stars+=TAGSTERNE;UI.toast(`★ Tagesaufgabe geschafft: +${TAGSTERNE} Sterne`);S.point(3);G.abz()}G.save()}}
  for(const t of G.tasks||[])if(t.k===k&&!t.done&&++t.g>=t.need){t.done=true;UI.toast('★ '+t.text);S.point(3)}UI.tasks()};
const vx=i=>{const p=G.rigs[i].pos('hips').clone().project(cam);return p.x},female=i=>G.P(i).sex==='f',voice=i=>i?G.opp?.voice??1:0;
// Ansager: Sprachausgabe des Geräts, nur Stimmen, die ohne Internet auskommen
G.sag=(t,cut)=>{if(!G.cfg.ansager||!window.speechSynthesis)return;try{const s=speechSynthesis,v=s.getVoices().filter(v=>v.lang?.startsWith('de')&&v.localService)[0];if(!v)return;if(cut)s.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=1.04;u.pitch=.88;u.volume=Math.min(1,G.cfg.vol*1.1);s.speak(u)}catch{}};
// Siegerehrung: Verbeugung, dann bekommt die Figur ihren neuen Gürtel
function startCere(belt){G.cere={t:0,belt,done:false};G.show=[null,null];G.repWait=null;$('hud').className='cere';$('msg').className='';$('sub').className='';G.snap=true;arena.excite=1;arena.wave?.();szene('guertel')}
function endCere(){G.cere=null;$('hud').classList.remove('cere');$('msg').className='';$('sub').className='';tanzOderErgebnis()}
// Siegestanz (js/tanz.js): nur nach eigenen Siegen im Kampf. Tippen oder eine Taste überspringt ihn
const tanzOderErgebnis=()=>{const m=G.match,k=G.mode==='fight'&&m.winner===0?tanzZiehe(G.cfg):null;k?tanzStart(k):ergebnis()},ergebnis=()=>{szene('ergebnis',{gut:G.mode==='demo'||G.match.winner===0});UI.result()};
// Der Taekwondo-Tanz hat ein eigenes Stück, die Trommeln stecken darin. Ohne Musik oder mit der alten Kampfmusik trommelt das Spiel selbst
const eigeneMusik=()=>G.cfg.music&&(G.cfg.klang?.kampfmusik??'neu')==='neu';
function tanzStart(art,probe){const[a,b]=G.match.f,dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)||1,liegt=b.act==='down',z=G.tanz={art,probe,liegt,t:art==='rock'&&liegt?-AUFSTEHEN:0,fertig:false,face:a.face,face1:b.face,auf:-(-ang+Math.PI/2-.42),ang,nx:dx/d,nz:dz/d,weg:Math.max(0,2.3-d),mx:clamp((a.x+b.x)/2,-2.6,2.6),mz:clamp((a.z+b.z)/2,-2.6,2.6)};
  G.show[0]=null;G.repWait=null;$('hud').className='cere tz';$('msg').className='';msg('',touchDev()?'Tippen überspringt':'Eine Taste überspringt',true);szene('tanz',{art});if(art==='rock'||eigeneMusik())lied.start(z.t,art);cheer(.7);arena.wave?.()}
const tanzEnde=()=>{const z=G.tanz;z.fertig=true;$('hud').classList.remove('cere','tz');$('msg').className='';$('sub').className='';if(z.art!=='rock'||z.t<PAAR-.1)lied.stopp();if(z.probe){G.quit();UI.tanzWahl(z.probe)}else ergebnis()};
// Tanz im Menü ansehen: zwei Figuren auf der Matte, ohne Kampf und ohne Wertung
G.tanzProbe=(art,zurueck)=>{G.start('fight',{quick:true,tasks:[],probe:true});const m=G.match;m.phase='matchEnd';m.winner=m.roundWinner=0;m.takeEvents();G.input.clear();G.cut=9;ang=G.camA=0;if(art!=='rock')G.show=[null,'lose'];tanzStart(art,zurueck)};
function tanzTakt(dt){const z=G.tanz,a=z.t;let d=dt;const l=lied.zeit();if(!z.fertig){if(l!==null&&Math.abs(l-a)<1)d+=clamp((l-a-dt)*.15,-.5*dt,.5*dt)}z.t=a+d;if(z.fertig)return;const paar=z.art==='rock';
  for(const[,w,p]of(paar?paarNoten:tanzNoten)(a,z.t)){if(w==='trommel'){if(l===null)S.drum(p)}else if(w==='klatsch'){S.klatsch(-1,1);S.klatsch(1,1);arena.fan(0,.35)}else if(w==='fans'){S.klatsch(-1,1);S.klatsch(1,1);arena.fan(0,.3);arena.fan(1,.3)}else if(w==='jubel'){cheer(p);arena.fan(0,.7);arena.fan(1,.7)}else if(w==='landung'){if(l===null)S.drum(1);S.wucht(.7);G.shake=Math.max(G.shake,.5);const f=G.rigs[0].pos('hips');fx.dust(f.x-.2,f.z);fx.dust(f.x+.2,f.z);cheer(.8)}
    else{if(!paar){if(l===null)S.drum(1);S.victory(female(0))}cheer(1);arena.fan(0,1.2);if(paar)arena.fan(1,1.2);G.conf.start(paar?z.mx:G.match.f[0].x,paar?z.mz:G.match.f[0].z,0)}}
  if(z.t>(paar?PAAR:TANZ))tanzEnde()}
// Figuren während des Tanzes. Allein: zur Kamera drehen, etwas Abstand zum Gegner, volle Drehung im Sprung
const weich=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},kurz=d=>d-Math.PI*2*Math.round(d/(Math.PI*2));
const tanzFigur=(f,i)=>{const z=G.tanz;if(z.art==='rock')return paarFigur(f,i);const liegt=G.match.f[1].act==='down',s=weich(z.t/.9)*z.weg*(i?liegt?0:-.5:liegt?1:.5);return{...f,x:f.x+z.nx*s,z:f.z+z.nz*s,vx:0,vz:0,...(i?{}:{act:'idle',st:100,face:z.face+kurz(z.auf-z.face)*weich(z.t/.45)+tanzDreh(z.t)})}};
// Zu zweit: Platz und Drehung aus js/paar.js. Liegt der Gegner noch am Boden, steht er erst auf
const paarFigur=(f,i)=>{const z=G.tanz;if(i&&z.t<0)return{...f,act:'getup',t:(z.t+AUFSTEHEN)*FPS*.9,dur:70,vx:0,vz:0};const L=paarLage(z.t),r=z.ang+L.dreh,s=(i?.5:-.5)*L.abst,e=weich(z.t/.75),ziel=r+(i?Math.PI+L.b:L.a),von=i?z.face1:z.face,x=z.mx+Math.cos(r)*s,y=z.mz-Math.sin(r)*s;
  if(z.dreh===undefined)z.dreh=[0,0];if(z.t<.8)z.dreh[i]=von+kurz(ziel-von)-ziel;return{...f,act:'idle',st:100,vx:0,vz:0,x:f.x+(x-f.x)*e,z:f.z+(y-f.z)*e,face:ziel+z.dreh[i]*(1-e)}};
// Wo sich die Hände treffen: zwischen den Schultern beider Figuren
const hp=[V(),V()];function paarHand(i){const z=G.tanz,L=paarLage(Math.max(0,z.t)),o={};['h1','h2'].forEach((h,n)=>{const q=L[h];if(q.w<=0)return;const a=G.rigs[0].pos('uarm'+(n?'R':'L')),b=G.rigs[1].pos('uarm'+(n?'L':'R'));hp[n].copy(a).lerp(b,q.k);hp[n].y+=q.y;o[(n===0)===!i?'L':'R']={p:hp[n].clone(),w:q.w}});return o}
G.startLesson=i=>{const L=LESSONS[i];G.start('training');G.lesson={i,L,n:0,t:0};UI.lesson()};
function lesson(e,m){const l=G.lesson;if(!l||l.done||!l.L.ok(e,m))return;l.n++;S.point(1);if(l.n>=l.L.n){l.done=true;G.cfg.lek[l.L.id]=1;G.save();G.abz();UI.toast('★ Geschafft: '+l.L.name);cheer(.6);arena.excite=1}UI.lesson()}
function events(m){for(const e of m.takeEvents()){lesson(e,m);const w=e.on??e.who;at(w===0||w===1?vx(w):0,G.slow>0?.8:1);switch(e.type){
  case'phase':if(e.phase==='ready'){G.show=[null,null];$('hud').className='';G.cut=9;if(m.round>1)G.snap=true;if(m.o.training)break;szene('bereit',{runde:m.time>=m.o.roundTime*FPS-1});refDo('refReady');msg('Joon-bi',m.round>1&&m.pt<2&&m.time>=m.o.roundTime*FPS-1?`Runde ${m.round}`:'')}if(e.phase==='fight'){if(!m.o.training){msg('Shi-jak!');refDo('refStart');szene('los',{runde:m.time>=m.o.roundTime*FPS-2});S.gong();cheer(.4);if(m.pt<3&&m.time>=m.o.roundTime*FPS-2)G.sag(`Runde ${m.round}`)}}if(e.phase==='count'){msg('Kal-yeo!','Der Schiedsrichter zählt');refDo('refCount');G.count=0;szene('halt',{zaehlt:true})}if(e.phase==='break')szene('halt');if(e.phase==='rest'){szene('pause');G.cut=-1;G.show=[null,null];UI.rest()}if(e.phase==='matchEnd'){const t=G.cfg.tour;if(G.mode==='fight'&&G.opp&&m.winner===0&&t.stage===2&&!m.counted&&(t.black||G.pruef))startCere(BELTS[G.pruef?pruefZiel(t):t.belt>=5?6:t.belt+1]);else tanzOderErgebnis()}break;
  case'attack':{const T0=TECH[e.tech];S.stoff(.35+T0.pow/90);if(e.counter)pop(G.rigs[e.who].pos('head').clone().add(V(0,.45,0)),'<span>KONTER</span>','#ffcf5a');if(e.weak)pop(G.rigs[e.who].pos('head').clone().add(V(0,.4,0)),'<span>MÜDE</span>','#ff9d5c');if(T0.pow>30||Math.random()<.3)S.kihap(female(e.who),T0.pow>30?.75:.4,voice(e.who));UI.tech(e);
      // Hinweis, wenn der Gegner den eigenen Lieblingstritt durchschaut hat
      if(!e.who&&G.mode==='fight'&&G.ai[1]?.gewohnt?.(e.tech)&&G.time-(G.hinw??-99)>14){G.hinw=G.time;UI.toast('Er kennt deinen '+T0.name+'. Wechsle den Tritt!')}break}
  case'swing':S.whoosh(e.tech==='feint'?.1:TECH[e.tech].pow/60);if(e.tech!=='feint'&&e.tech!=='jirugi')S.schnalzen(TECH[e.tech].pow/60);break;
  case'whiff':S.whiff();if(!m.o.training&&TECH[e.tech].level==='head'&&m.dist()<1.9)S.ooh(.38);break;
  case'evade':task('aus',e.who);pop(G.rigs[e.who].pos('head').clone().add(V(0,.35,0)),'<span>AUSGEWICHEN</span>','#8df0c0');break;
  case'block':{if(!e.by)G.tip.blk++;const p=contact(e.by,e.who,e.tech);S.block();fx.burst(p,dirOf(e.by),6);G.stop=3;G.shake=Math.max(G.shake,.25);G.rigs[e.who].hit(-1,0,.3+TECH[e.tech].pow/110);G.rigs[e.who].reagiere({tech:e.tech,block:true,push:(e.tech.startsWith('dollyo')?1:-1)*(G.rigs[e.by].kick==='R'?1:-1),pow:TECH[e.tech].pow});if(!e.who||!e.by)G.input.pad?.rumble(e.who?.08:.2,.3,70);pop(p.clone().add(V(0,.3,0)),e.perfect?'<b style="font-size:.8em">PERFEKT</b><span>GEBLOCKT</span>':'<span>GEBLOCKT</span>',e.perfect?'#7dffb0':'#dfe6f5');if(e.perfect){G.stop=6;S.point(1);task('perfekt',e.who)}break}
  case'combo':task('kombi',e.who);if(!e.who&&G.tipS)G.tipS.kombi=1;pop(G.rigs[e.who].pos('head').clone().add(V(0,.5,0)),`<span>KOMBINATION ×${e.n}</span>`,'#ffcf5a');break;
  case'weakhit':if(!e.who)G.tip[e.graze?'graze':'weak']++;G.hitHead[1-e.who]=TECH[e.tech].level==='head';S.block();G.rigs[1-e.who].reagiere({tech:e.tech,weak:true,head:TECH[e.tech].level==='head',push:(e.tech==='huryeo'?-1:1)*(G.rigs[e.who].kick==='R'?1:-1),pow:12});pop(contact(e.who,1-e.who,e.tech),e.graze?'<span>GESTREIFT</span>':'<span>ZU SCHWACH</span>','#aab4c8');break;
  case'hit':{const p=contact(e.who,e.on,e.tech),h=e.level==='head';h?S.head(.5+e.power/90,e.tech):S.body(.35+e.power/60,e.tech);if(e.power>20)S.wucht(Math.min(1,e.power/50));G.hitHead[e.on]=h;if(h){const q=G.rigs[e.on],l=p.clone().sub(q.pos('head')).applyQuaternion(q.Q[q.id.head].clone().invert());G.figs[e.on].mark(l.z,.22+e.power/160)}if(e.who&&h)G.tip.head++;if(!e.who&&e.counter&&G.tipS)G.tipS.konter=1;
    // Serie: Treffer ohne Gegentreffer, reine Anzeige
    if(G.serie){G.serie[e.who]++;G.serie[e.on]=0;const n=G.serie[0];if(!e.who&&G.mode==='fight'){UI.serie(n);if(n===5)cheer(1)}else if(e.who)UI.serie(0)}if(h)task('kopf',e.who);if(e.counter)task('konter',e.who);if(TECH[e.tech].spin)task('dreh',e.who);wantReplay(e,p,h,m);fx.burst(p,dirOf(e.who),e.power,h);if(h||e.power>34)fx.sweat(p,dirOf(e.who));
    if(e.power>16||h)S.hurt(female(e.on),Math.min(1,e.power/45),voice(e.on));G.stop=e.final||e.down?9:3+Math.round(e.power/9);G.shake=Math.max(G.shake,.30+e.power/75);{const S0=G.stoss??={p:V(),v:V(),r:0,rv:0},q=(.25+e.power/42)*(h?1.15:1);S0.v.addScaledVector(dirOf(e.who),1.15*q);S0.v.y+=(e.tech==='naeryo'?-.9:.25)*q;S0.rv+=(dirOf(e.who).x>0?-1:1)*.42*q}const r=G.rigs[e.on];r.hit(-1,(e.tech.startsWith('dollyo')?1:e.tech==='huryeo'?-1:(Math.random()-.5)*.5)*(G.rigs[e.who].kick==='R'?1:-1)*.75,(e.down?1:.34)*(e.tech==='naeryo'?1.0:h?2.4+e.power/26:2.0+e.power/12),e.tech,e.power);if(!e.down)r.reagiere({tech:e.tech,head:h,push:r.push*.75,pow:e.power,tired:1-m.f[e.on].st/100});
    if(e.who)G.input.pad?.rumble(.35+e.power/60,.5,h?260:170);else G.input.pad?.rumble(.12+e.power/110,.35,90);G.punch=Math.min(1,.35+e.power/50);S.point(e.pts);cheer(.25+e.power/70,true);arena.excite=Math.min(1.2,arena.excite+.1+e.power/110);if(G.coach){const c=G.coach[e.who],l=G.coach[1-e.who];if(e.pts>2){c.show='win';c.showT=0}if(e.power>38){l.show='lose';l.showT=0}}arena.fan(e.who,.25+e.pts*.13+e.power/90);
    const tag=e.counter?'KONTER ':e.broken?'DECKUNG DURCHBROCHEN ':'';pop(p.clone().add(V(0,.35,0)),`<b>+${e.pts}</b><span>${tag}${TECH[e.tech].name}</span>`,COL[e.who]);const s=$('s'+e.who);s.classList.remove('hit');void s.offsetWidth;s.classList.add('hit');if(e.who===1)G.au&&touchDev()&&navigator.vibrate?.(h?60:30);
    if(e.final||(e.down&&!m.o.training)){zeitlupe(e.final?1.5:.8);entscheidung();G.slow=e.final?1.5:.8;G.camHit=e.final?1.6:.9;flash(.5)}else if(e.power>34)flash(.16);if(e.power>30&&!m.o.training)S.ooh(Math.min(1,e.power/50));if(e.down)setTimeout(()=>S.fall(),420);break}
  case'gamjeom':if(!e.who)G.gjN++;S.buzzer();refDo(e.who?'refPenL':'refPenR');msg('Kal-yeo!',`Strafe für ${fuer(e.who)}: ${e.why} (+${e.pts} für ${fuer(1-e.who)})`);break;
  case'warn':$('sub').textContent='Passivität – angreifen!';$('sub').className='on';clearTimeout(G.mT);G.mT=setTimeout(()=>$('sub').className='',1600);break;
  case'round':regeln(e,m);G.serie=[0,0];UI.serie(0);UI.eng(false);szene('runde',{gut:e.w===0||G.mode==='demo'});S.buzzer();refDo(e.w?'refWinL':'refWinR');cheer(1);arena.fan(e.w,1.3);arena.excite=Math.max(arena.excite,e.match?.8:.5);G.sag(e.match?`Sieger: ${nm(e.w)}`:`Runde ${m.round} geht an ${nm(e.w)}`,true);if(e.match)arena.wave?.();G.show=[e.w===0?'win':'lose',e.w===1?'win':'lose'];G.showT=[-.7,-.7];S.victory(female(e.w));if(e.match)G.conf.start(m.f[e.w].x,m.f[e.w].z,e.w);msg(e.match?(e.w===0&&G.mode!=='demo'?'Sieg!':isDu(e.w)?'Sieg!':`${nm(e.w)} siegt`):isDu(e.w)?'Deine Runde!':`Runde an ${nm(e.w)}`,e.why,true);break;
  case'reset':G.show=[null,null];G.prev=null;break;
}}UI.hud()}
// Wiederholung: nur bei entscheidenden Treffern, höchstens zweimal pro Kampf plus Schlusstreffer
function wantReplay(e,p,h,m){if(m.o.training||G.netz||G.cfg.replay===false)return;const big=e.final||e.down||(h&&e.power>38);if(!big||(!e.final&&G.repN>=2))return;if(!e.final)G.repN++;G.repWait={t:e.final?1.15:.85,p:p.clone(),d:dirOf(e.who),who:e.who,tech:e.tech,h,power:e.power,at:G.time,final:e.final}}
function startReplay(w){const R=G.rec;if(R.length<30)return;let i=R.findIndex(r=>r.t>=w.at);if(i<0)i=R.length-1;G.replay={R:R.slice(Math.max(0,i-52),Math.min(R.length,i+44)),hit:Math.min(52,i),i:0,...w,side:Math.random()<.5?-1:1,art:Math.random()*3|0,done:false};G.cut=77;if(ref)ref.fig.group.visible=false;$('hud').classList.add('rep');UI.replay(TECH[w.tech].name);wiederholung(true);at(0,.7);S.whiff()}
G.endReplay=()=>{if(!G.replay)return;G.replay=null;wiederholung(false);G.snap=true;$('hud').classList.remove('rep');UI.replay(null);G.rigs.forEach(r=>r.reset())};
function playReplay(dt){const r=G.replay,n=r.R.length-1,d=r.i-r.hit,zs=d<-22?1:d<-3?.42:d<9?.13:.5,sp=r.sp=(r.sp??1)+(zs-(r.sp??1))*Math.min(1,dt*13);r.i+=dt*60*sp;if(!r.done&&r.i>=r.hit){r.done=true;fx.burst(r.p,r.d,r.power,r.h,true);if(r.h)fx.sweat(r.p,r.d);at(0,.62);r.h?S.head(1,r.tech):S.body(.95,r.tech);G.shake=.5}
  if(r.i>=n){G.endReplay();return}const k=Math.floor(r.i),f=r.i-k,a=r.R[k],b=r.R[k+1];for(const i of[0,1]){G.rigs[i].play(a.s[i],b.s[i],f,dt*sp);G.figs[i].face(a.e[i])}const u=r.i/n,bk=V(-r.d.z,0,r.d.x).multiplyScalar(r.side),pos=r.p.clone().multiplyScalar(1).addScaledVector(bk,2.15-.35*u).addScaledVector(r.d,.75-1.25*u);pos.y=r.h?1.12+.12*u:.72+.2*u;
  if(r.art===1){pos.copy(r.p).addScaledVector(bk,1.75).addScaledVector(r.d,-1.15+.9*u);pos.y=r.h?.55+.35*u:.38+.3*u}else if(r.art===2){pos.copy(r.p).addScaledVector(bk,1.55-.2*u).addScaledVector(r.d,1.55-.5*u);pos.y=(r.h?1.5:1.25)-.25*u}
  cam.position.copy(pos);if(G.shake>0){cam.position.y+=Math.sin(G.time*90)*G.shake*.012;G.shake=Math.max(0,G.shake-dt*2)}const l=r.p.clone();{const hd=G.rigs[1-r.who].pos(r.h?'head':'chest'),s=clamp((r.i-r.hit)/14,0,1)*.6;l.lerp(hd,s);cam.position.addScaledVector(hd.clone().sub(r.p).setY(0),s*.8)}l.y-=r.h?.13:.02;cam.lookAt(l);cp.copy(cam.position);cl.copy(l);G.focus=cam.position.distanceTo(l)+.35;G.dof=.95;arena.light(V(r.p.x,0,r.p.z),bk.clone().cross(V(0,-1,0)),bk);arena.update(dt*.5,G.time,cam);fx.update(dt*sp*1.4,cam);G.conf.update(dt*.5,G.time)}
const dirOf=i=>{const f=G.match.f[i];return V(Math.cos(f.aim),0,-Math.sin(f.aim))};
function contact(by,on,tech){const r=G.rigs[on],fr=G.rigs[by].pos('chest');return TECH[tech].level==='head'?r.headPoint(fr):r.trunkPoint(fr)}
function flash(a){const f=$('flash');f.style.transition='none';f.style.opacity=a*.5;requestAnimationFrame(()=>{f.style.transition='opacity .35s';f.style.opacity=0})}
// Zu zweit: Der Wirt rechnet mit beiden Eingaben, der Gast übernimmt den nächsten Schritt aus dem Vorrat. Alles danach (Ton, Treffer, Anzeigen) läuft wie immer
function netzLogik(){const m=G.match,N=G.netz;G.prev=m.f.map(f=>({x:f.x,z:f.z,face:f.face}));if(N.gast)m.ev.push(...N.takt.schritt(m));else{const i=N.takt.eingabe(G.input.read());m.step(m.phase==='fight'?i:[noInput(),noInput()]);N.takt.schritt(m,m.ev)}if(m.ev.some(e=>e.type==='reset'))G.prev=null;events(m);if(!G.prev)G.prev=m.f.map(f=>({x:f.x,z:f.z,face:f.face}))}
G.logic=()=>{if(G.netz)return netzLogik();if(G.bruch)return bruchLogik();const m=G.match,inp=[noInput(),noInput()];inp[0]=G.ai[0]?G.ai[0].step(m):G.input.read();if(m.phase!=='fight'&&!G.ai[0])inp[0]=noInput();
  if(m.o.training){const t=G.trainMode;if(G.lesson)inp[1]=G.lesson.L.dummy(m);else if(t==='blockt')inp[1].block=true;else if(t==='kämpft'){G.trainAI??=new AI(1,'leicht',7);inp[1]=G.trainAI.step(m)}else if(t==='greift an'){if(m.frame%150===0){inp[1].tech=['dollyo','ap','naeryo','yop'][m.frame/150%4|0]}const d=m.dist();inp[1].mx=d>1.85?1:d<1.5?-1:0}else if(m.dist()>3)inp[1].mx=1}
  else inp[1]=G.ai[1].step(m);
  G.prev=m.f.map(f=>({x:f.x,z:f.z,face:f.face}));m.step(inp);if(!G.prev)G.prev=m.f.map(f=>({x:f.x,z:f.z,face:f.face}));events(m)};
const tp=[V(),V()],g0=i=>G.figs[i].photo;
G.frame=(dt)=>{ // dt in Sekunden
  G.netz?.bild();G.time+=dt;const m=G.match;let gdt=dt,al=1;if(G.replay&&m&&!G.paused)return playReplay(dt);
  if(G.repWait&&m&&!G.paused){G.repWait.t-=dt;if(G.repWait.t<0){const w=G.repWait;G.repWait=null;startReplay(w);if(G.replay)return playReplay(dt)}}
  if(m&&!G.paused){
    if(G.stop>0){G.stop-=dt*60;gdt=dt*.04}else{let sc=1;if(G.slow>0){G.slow-=dt;sc=G.slow>.3?.22:.22+(.3-G.slow)*2.6}G.scale+=(sc-G.scale)*Math.min(1,dt*14);gdt=dt*G.scale;const V=G.netz?.gast&&G.netz.takt;G.acc+=gdt*60*(V?V.tempo(dt,G.scale):1);let n=0;while(G.acc>=1&&n<5){if(V&&!V.darf()){if(G.scale>.9)V.leer();G.acc=1;break}G.acc--;G.logic();n++;if(G.stop>0||!G.match)break}if(n>=5)G.acc=0}
    al=clamp(G.acc,0,1)}
  else if(G.paused)gdt=0;
  const pre=m&&m.phase==='intro'?m.o.introT-360:0,walk=pre>0?1-clamp(m.pt/(pre+30),0,1):0;arena.dim=pre>0?clamp((pre+20-m.pt)/50,0,1):G.cere?(G.fein?.5:.25):0;
  if(arena.fest){const F0=arena.fest;F0.ziel=pre>0&&m.pt<pre+40||G.cere&&G.cere.t>.4||(G.mode==='fight'&&m?.phase==='matchEnd'&&m.winner===0&&G.conf.m.visible)?1:0;F0.gold=G.cere||m?.phase==='matchEnd'?1:0;for(const i of[0,1])if(m){const f=m.f[i];F0.wo[i].set(f.x,0,f.z)}}
  if(G.cere){const c=G.cere;c.t+=dt;if(!c.done&&c.t>2.5){c.done=true;G.figs[0].mats.gear.userData.belt.value.set(c.belt.c);const kr=G.figs[0].mats.gear.userData.kr;if(c.belt.c===0x0b0c10)kr.value.set(c.belt.c);flash(.7);S.drum(1);S.victory(female(0));cheer(1);arena.fan(0,1.3);G.conf.start(m.f[0].x,m.f[0].z,0);msg(c.belt.name,'Dein neuer Gürtel',true);G.sag(`Neuer Gürtel: ${c.belt.name}`)}if(c.t>7.6)endCere()}
  const F=[0,1].map(i=>{const f=m?m.f[i]:G.pose[i];if(walk>0){const s=walk*walk*(3-2*walk)*4.4+0,v=Math.min(2.1,walk*6)*(1-0),q=i?1:-1;return{...f,x:f.x+q*s,vx:-q*v,moving:1}}if(!m){const w=G.view?-Math.PI/2+(i?-.3:.3):(i?-Math.PI+.75:-.75);f.face+=(w-f.face)*Math.min(1,dt*5);return f}const p=G.prev?.[i]||f;let df=f.face-p.face;df-=Math.PI*2*Math.round(df/(Math.PI*2));return{...f,x:p.x+(f.x-p.x)*al,z:p.z+(f.z-p.z)*al,face:p.face+df*al,t:Math.max(0,f.t-1+al),hitHead:G.hitHead?.[i]}});if(m&&G.tanz){for(const i of[0,1])F[i]=tanzFigur(F[i],i)}if(m&&G.bruch?.pads)F[1]=G.bruch.holz.trainer(F[1]);
  if(!m)G.figs[1].group.visible=G.view!=='held';
  if(gdt>0||!m)for(const i of[0,1]){if(i&&G.bruch&&!G.bruch.pads)continue;const f=F[i],r=G.rigs[i],o={};
      if(!m){o.show=G.jubel&&!i?'win':'att';if(!i&&G.jubel)o.showT=G.jubel+=dt}else if(G.cere){const c=G.cere;o.show=c.t<.3?'att':c.t<2.1?'bow':i?'att':c.done?'win':'att';o.showT=c.t<2.1?c.t-.3:Math.max(0,c.t-2.7)}else if(G.tanz?.art==='rock'){if(G.tanz.t>=0){o.show='paar';o.showT=G.tanz.t;o.side=i?-1:1;o.fuss=paarFuss(G.tanz.t);o.eilig=paarEilig(G.tanz.t);o.hand=paarHand(i)}else if(!i){o.show='att'}}else if(G.tanz&&!i){o.show='tanz';o.showT=G.tanz.t;o.fuss=tanzFuss(G.tanz.t)}else if(i&&G.bruch){o.show='att';o.halte=G.bruch.holz.halte}else if(walk>0){}else if(m.phase==='intro'){const t=(m.pt-(m.o.introT-190))/60-.5;o.show=t<0?'att':t<1.7?'bow':null;o.showT=t}else if(m.phase==='rest'){if(!f.moving&&m.pt>60&&f.act==='idle')o.show='att'}else if(G.show[i]&&f.act!=='down'){G.showT[i]+=gdt;if(G.showT[i]>0){o.show=G.show[i];o.showT=G.showT[i];o.side=i?-1:1}}
      if(!o.show&&f.act==='attack'){const T0=TECH[f.tech],t=G.rigs[1-i],d=Math.hypot(F[1-i].x-f.x,F[1-i].z-f.z);if(d<T0.max+.22&&F[1-i].act!=='down'&&!(F[1-i].act==='lean'&&T0.level==='head'&&!f.landed)){(T0.level==='head'?t.headPoint(r.pos('chest'),tp[i]).setY(tp[i].y+(f.tech==='naeryo'?.06:0)):t.trunkPoint(r.pos('chest'),tp[i]));if(f.tech==='jirugi')o.fist=tp[i];else o.target=tp[i];if(G.bruch){const b=G.bruch;G.bruch.holz.punkt(b.z==='danach'&&b.alle&&f.t>f.wind?Math.min(.16,(f.t-f.wind)*.03):0,o.target)}}
        const p=f.t/f.wind;if(f.tech!=='jirugi'&&r.ends){fx.trail(i,r.ends[r.kick],p>.62&&f.t<f.wind+f.actv+3,i?[1,.55,.5]:[.5,.72,1])}}else fx.trail(i,r.pos('hips'),false,i?[1,.55,.5]:[.5,.72,1]);
      {const g=G.figs[i];mimik(g.mi??={fein:G.q>0},g.ex,f,m?F[1-i]:null,o,m,gdt,r,f.act==='attack'?TECH[f.tech]:null);g.face(g.ex);if(!g.photo)o.look=m?G.rigs[1-i].pos('head'):G.view?cam.position:G.rigs[1-i].pos('head')}if(m&&r.weich){const g=F[1-i];o.abwehr=g.act==='attack'&&g.t<=g.wind+g.actv?TECH[g.tech].level==='head'?'kopf':'rumpf':null}if(m&&r.weich&&!G.bruch)o.gegner=G.rigs[1-i];if(G.bruch&&!g0(i))o.look=G.bruch.holz.punkt(0,G.bruch.lk??=V());r.update(f,Math.max(gdt,1e-4),o);
      for(const s of'LR'){const u=r.feet[s],l=u.lift>.012||(r.cur&&u.air);if(m&&r.auf){at(vx(i));S.landen(r.auf);r.auf=0}if(u.was&&!l&&m){at(vx(i));S.step();if(Math.random()<.4)fx.dust(u.x,u.z)}u.was=l}}
  {let n=0;const put=(r)=>{for(const s of'LR'){const a=r.pos('foot'+s),b=r.pos('toe'+s);arena.blob(n++,(a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(-(b.z-a.z),b.x-a.x),Math.max(0,Math.min(a.y-.08,b.y-.02)),.2,.36,.62)}};put(G.rigs[0]);put(G.rigs[1]);for(const i of[0,1]){const h=G.rigs[i].pos('hips');arena.blob(n++,h.x,h.z,0,0,.95,.95,h.y<.5?.5:.26)}if(ref&&ref.fig.group.visible)put({pos:x=>ref.rig.pos(x)});else for(;n<8;)arena.blob(n++,0,0,0,9,.1,.1,0)}
  if(m&&gdt>0&&!m.o.training&&(G.recT=(G.recT||0)+gdt)>=.0155){G.recT=0;G.rec.push({t:G.time,s:[G.rigs[0].snap(),G.rigs[1].snap()],e:[{...G.figs[0].ex},{...G.figs[1].ex}]});if(G.rec.length>260)G.rec.shift()}
  // Herzschlag bei fast leerer Kraft, Klatschen der Fans in ruhigen Phasen
  if(m&&gdt>0&&m.phase==='fight'&&!m.o.training){G.hz=(G.hz||0)-gdt;if(m.f[0].st<16&&G.hz<0&&G.mode==='fight'){G.hz=.95;S.herz()}G.kl=(G.kl??6)-gdt;if(G.kl<0){G.kl=5+Math.random()*7;const s=Math.random()<.5?0:1;at(s?.9:-.9);S.klatsch(s?1:-1,3+(Math.random()*3|0));arena.fan(s,.22)}}
  // Spannung 0 bis 1: enger Spielstand, letzte Sekunden, müde Kämpfer. Steuert Kamera, Publikum und Musik
  if(m){const s=m.time/FPS,d=Math.abs(m.f[0].score-m.f[1].score),eng=clamp(1-d/7,0,1),end=clamp((18-s)/12,0,1),mue=1-Math.min(m.f[0].st,m.f[1].st)/100,z=m.phase==='fight'&&!m.o.training?clamp(end*(.35+.65*eng)+.18*eng*(m.round-1)+.14*mue+.28*clamp(arena.excite,0,1),0,1):0;G.span=(G.span||0)+(z-(G.span||0))*Math.min(1,gdt*1.3);
    G.spT=(G.spT||0)-gdt;if(G.spT<0&&!m.o.training&&gdt>0){G.spT=.5;if(m.phase==='fight')spannung(G.span);else if(G.spW!==m.phase&&m.phase!=='matchEnd')crowdLevel(.075)}G.spW=m.phase;
    if(m.phase==='fight'&&!m.o.training&&s<10.2&&eng>.3&&gdt>0){G.takt=(G.takt||0)-gdt;if(G.takt<0){G.takt=.34+.028*Math.max(0,s);const q=G.taktN=(G.taktN||0)+1;at(q&1?.8:-.8);S.klatsch(q&1?.9:-.9,1)}}
    // Atem des eigenen Kämpfers, wenn die Kraft nachlässt
    if(gdt>0&&!G.ai[0]&&m.phase==='fight'){const br=G.rigs[0].br||0;if(br>.2&&(G.brA??0)<=.2&&m.f[0].st<48){at(vx(0));S.atem(1-m.f[0].st/48,female(0))}G.brA=br}}
  // Schweiß: steigt mit Kampfdauer und Erschöpfung, sinkt nur langsam
  {const w=G.sw??=[0,0];for(const i of[0,1]){if(m&&gdt>0){const live=m.phase==='fight'||m.phase==='count',to=Math.min(1,(1-m.f[i].st/100)*.34+(G.work??=[0,0])[i]);if(live)G.work[i]=Math.min(.75,G.work[i]+gdt/230*(m.f[i].act==='attack'?2.4:1));w[i]+=(Math.max(to,w[i]*.9)-w[i])*Math.min(1,gdt*(to>w[i]?.16:.03))}const v=m?G.pinSweat??w[i]:0;G.figs[i].sweat(v,Math.min(1,v*1.15),G.time)}}
  if(m&&G.tanz&&gdt>0)tanzTakt(gdt);
  if(G.bruch){const b=G.bruch;b.holz.update(gdt);if(b.endT&&(b.endT-=gdt)<=0&&!G.paused){b.endT=0;G.gast?G.mstFertig():G.pruef?G.pruefFertig():b.pads?UI.pratzeErg(b):UI.bruchErg(b)}}
  if(ref?.fig.cloth){const c=ref.fig.cloth;const h=ref.rig.pos('hips');c.fern=Math.hypot(cam.position.x-h.x,cam.position.z-h.z)>3.6}
  if(ref)referee(F,gdt,m);coachStep(gdt,m);
  {const a=arena.aid,on=m&&m.phase==='fight'&&!G.paused&&(m.o.training||G.cfg.aid)&&G.mode!=='demo'&&!G.bruch;let op=0;if(on){const f=F[0],d=Math.hypot(F[1].x-f.x,F[1].z-f.z),T0=TECH.dollyo,rr=T0.max+T0.lunge*.85-.09;const ok=d<rr&&d>T0.min+.1;a.position.x=f.x;a.position.z=f.z;a.rotation.set(-Math.PI/2,f.face,0);a.scale.setScalar(rr);a.material.color.set(ok?0x7dffb0:0x9fc4ff);op=f.act==='idle'||f.act==='block'?(ok?.75:.3):.12}a.material.opacity+=(op-a.material.opacity)*Math.min(1,dt*9);a.visible=a.material.opacity>.01}
  arena.show=!m?.35:m.phase==='intro'||m.phase==='roundEnd'||m.phase==='matchEnd'?1:0;arena.update(gdt,G.time,cam);fx.update(gdt,cam);G.conf.update(gdt,G.time);camera(dt,F,m);
  if(m&&!G.paused)UI.live();if(m&&!G.bruch){const s=Math.max(0,Math.ceil(m.time/FPS));arena.board({n:[nm(0),nm(1)],p:[m.f[0].score,m.f[1].score],t:m.o.training?'':`${s/60|0}:${String(s%60).padStart(2,'0')}`,r:m.round,w:G.pruef?[0,0]:[m.f[0].rounds,m.f[1].rounds]})}else arena.board({})};
// Schiedsrichter: hält sich auf der kamerafernen Seite und gibt Zeichen
const refDo=(s)=>{if(ref){ref.show=s;ref.showT=0}};
function referee(F,dt,m){const[a,b]=F;let tx=0,tz=-1.75;if(m){const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,rx=Math.cos(ang),rz=-Math.sin(ang);const near=m.phase==='fight'?2.5:1.8;const sd=ref.sd??=1,ro=G.tanz?.art==='rock',nh=ro?2.9:near,se=ro?1.9:.75;/* beim Paartanz macht er Platz */tx=mx+rz*nh+rx*sd*se;tz=mz-rx*nh+rz*sd*se;const l=Math.hypot(tx,tz);if(l>4.6){tx*=4.6/l;tz*=4.6/l}}
  const vis=!!m&&!m.o.training;ref.fig.group.visible=vis;if(!vis){ref.x=tx;ref.z=tz;return}const dx=tx-ref.x,dz=tz-ref.z,d=Math.hypot(dx,dz);if(d>5){ref.x=tx;ref.z=tz;ref.rig.reset()}const v=ref.go?Math.min(1.9,d*2.2):0;if(d>.55)ref.go=true;if(d<.08)ref.go=false;const k=Math.min(1,dt*5);ref.vx+=((d>.01?dx/d*v:0)-ref.vx)*k;ref.vz+=((d>.01?dz/d*v:0)-ref.vz)*k;ref.x+=ref.vx*dt;ref.z+=ref.vz*dt;
  const w=Math.atan2(-((a.z+b.z)/2-ref.z),(a.x+b.x)/2-ref.x);let t=w-ref.face;t-=Math.PI*2*Math.round(t/(Math.PI*2));ref.face+=t*Math.min(1,dt*6);if(ref.show){ref.showT+=dt}
  if(dt>0){const g=ref.fig,s=g.mi??={};g.ex.blink=lidschlag(s,dt,false);g.ex.focus=.35;blick(s,dt,ref.rig,false);g.face(g.ex);ref.rig.update(ref,dt,{show:ref.show||'att',showT:ref.showT,ref:true,look:G.refL??=V()});G.refL.copy(G.rigs[Math.sin(G.time*.7)>0?0:1].pos('chest'))}}
const cp=V(),cl=V(),cv=V();let ang=0;
const ease=x=>x*x*x*(x*(x*6-15)+10);
function camera(dt,F,m){const[a,b]=F;const mid=V((a.x+b.x)/2,0,(a.z+b.z)/2);const asp=cam.aspect;let lit=null;const close=(ci,u)=>{const f=F[ci],hd=G.rigs[ci].pos('head'),d2=-f.face+(ci?-1:1)*(.62-.22*u);pos.set(hd.x+Math.cos(d2)*(1.75-.18*u),hd.y-.08,hd.z+Math.sin(d2)*(1.75-.18*u));const bk=V(Math.cos(d2),0,Math.sin(d2)),rt=V(bk.z,0,-bk.x),of=(ci?1:-1)*.3*Math.min(1,asp/1.78);look.set(hd.x,hd.y-.17,hd.z).addScaledVector(rt,-of);pos.addScaledVector(rt,-of);k=30;lit=[V(hd.x,0,hd.z),rt.clone().multiplyScalar(ci?-1:1),bk]};let right,pos=V(),look=V(),fov=30,k=5;
  if(!m){const t=G.time;const v=G.view;right=V(1,0,0);if(v==='p0'||v==='p1'){const f=F[v==='p1'?1:0],h=G.rigs[f.i].pos('head');const d=-f.face+Math.sin(t*.6)*.6;pos.set(h.x+Math.cos(d)*1.35,h.y+.06,h.z+Math.sin(d)*1.35);const sx=.3*asp/1.78;look.set(h.x-Math.sin(d)*-sx*-1,h.y-.07,h.z-Math.cos(d)*sx*-1);pos.x+=look.x-h.x;pos.z+=look.z-h.z;pos.y-=.1}
    else if(v==='held'){const h=G.pose[0],o=asp>1.1?1.12*Math.min(1.25,asp/1.78):0;pos.set(h.x-o+Math.sin(t*.35)*.35,1.2,h.z+(asp>1.1?4.5:6));look.set(h.x-o,1.0,h.z)}
    else if(v==='both'){pos.set(0,1.3,asp>1.9?4.3:5.4);look.set(0,asp>1.9?1.12:.98,0)}
    else{const s=Math.sin(t*.13)*.45;pos.set(-.9+Math.sin(s)*4.3,1.2+Math.sin(t*.21)*.15,Math.cos(s)*4.3);look.set(asp>1.1?-.95:0,1.08,0)}k=3}
  else{const A=Math.atan2(-(b.z-a.z),b.x-a.x);if(G.camA===null){G.camA=A;ang=A;G.snap=true}let d=A-ang;d-=Math.PI*2*Math.round(d/(Math.PI*2));ang+=d*Math.min(1,dt*3.2);right=V(Math.cos(ang),0,-Math.sin(ang));const back=V(-right.z,0,right.x);const sep=Math.hypot(b.x-a.x,b.z-a.z);
    let D=(2.15+Math.max(1.5,sep)*.92)*Math.max(1,1.62/asp)*(TD?1.42:1.2),h=1.22;D*=1-.085*(G.span||0);if(G.bruch)D*=.80;if(G.punch>0){D*=1-.075*G.punch;G.punch=Math.max(0,G.punch-dt*2.6)}const hy=(G.rigs[0].pos('chest').y+G.rigs[1].pos('chest').y)/2;
    if(G.cere){const c=G.cere,f=F[0],bk=V(back.x,0,back.z),u=clamp((c.t-2.2)/5,0,1);if(c.t<2.2){pos.copy(mid).addScaledVector(back,4.2).setY(1.15);look.copy(mid).setY(.95)}else if(G.fein){ // erst nah am neuen Gürtel, dann weit und hoch hinaus, bis Fahnen und Halle im Bild sind
        const e=ease(clamp((c.t-3.2)/4.2,0,1)),q=ease(clamp((c.t-2.95)/1.35,0,1)),n0=clamp((c.t-2.2)/1,0,1),w=-ang+Math.PI/2-.95+.62*e,r=1.45-.12*n0*(1-e)+1.35*q+1.4*e;if(!c.cut){c.cut=1;G.snap=true}pos.set(f.x+Math.cos(w)*r,.98+.10*e+.35*e*e,f.z+Math.sin(w)*r);look.set(f.x,.98+.40*q+.22*e,f.z);k=30}
      else{const w=-ang+Math.PI/2+.75-u*1.35,r=1.75+1.35*u;if(!c.cut){c.cut=1;G.snap=true}pos.set(f.x+Math.cos(w)*r,.98+.25*u,f.z+Math.sin(w)*r);look.set(f.x,.95+.32*u,f.z);k=30}}
    else if(G.tanz?.art==='rock'){const z=G.tanz,u=clamp(z.t/PAAR,0,1),w=-z.ang+Math.PI/2-.30+.52*u,r=(z.fertig?4.7:5.0)*Math.max(1,1.6/asp),o=z.fertig?1.25*Math.min(1,asp/1.5):0;if(!z.cut){z.cut=1;G.snap=true}pos.set(z.mx+Math.cos(w)*r,1.12,z.mz+Math.sin(w)*r);look.set(z.mx-Math.sin(w)*o,1.0,z.mz+Math.cos(w)*o);k=z.fertig?2.4:12}
    else if(G.tanz){const z=G.tanz,f=F[0],u=clamp(z.t/TANZ,0,1),w=-z.auf-.30+.60*u,r=(z.fertig?4.3:4.75)*Math.max(1,1.35/asp),o=z.fertig?1.05*Math.min(1,asp/1.5):0;if(!z.cut){z.cut=1;G.snap=true}pos.set(f.x+Math.cos(w)*r,1.0,f.z+Math.sin(w)*r);look.set(f.x-Math.sin(w)*o,.98,f.z+Math.cos(w)*o);k=z.fertig?2.4:12}
    else if(m.phase==='intro'&&m.pt<m.o.introT-360){const P0=m.o.introT-360,u=m.pt/P0,e=u*u*(3-2*u),w=-.9+1.7*e,r=8.4-3.0*e;if(G.cut!==5){G.cut=5;G.snap=true;$('hud').className='cine c3';msg(G.arenaName(),`${G.opp?['Viertelfinale','Halbfinale','Finale'][G.cfg.tour.stage]:''}`,true);G.sag(`${['Viertelfinale','Halbfinale','Finale'][G.cfg.tour.stage]}. ${nm(0)} gegen ${nm(1)}.`,true);arena.wave?.();cheer(.7)}if(G.fein){const q=ease(clamp(u*1.08,0,1)),v=-.75+1.35*q,R0=3.1+2.7*q;pos.set(Math.sin(v)*R0,6.0-4.45*q,Math.cos(v)*R0);look.set(0,.05+1.35*q,-.4*q)}else{pos.set(Math.sin(w)*r,4.3-2.6*e,Math.cos(w)*r);look.set(0,.9+.2*e,0)}k=30}
    else if(m.phase==='intro'){const P0=Math.max(0,m.o.introT-360),c0=m.o.introT-190,ci=m.pt>=c0?2:m.pt<P0+(c0-P0)/2?0:1;if(ci!==G.cut){G.cut=ci;G.snap=true;$('hud').className=ci<2?'cine c'+ci:'';if(ci<2)msg(nm(ci),ci?G.netz?`Gürtel: ${BELTS[G.P(1).belt].name}`:`${G.opp?G.opp.text+'\n':''}Stil: ${G.ai[1]?.st.name||''}`:G.opp?`Gürtel: ${BELTS[G.myBelt()].name}`:'in Blau',true);else msg('Kyeong-rye','Verbeugung')}
      const t=clamp((m.pt-c0)/190,0,1),e=t*t*(3-2*t);const r2=right.clone().multiplyScalar(-1.7*(1-e));pos.copy(mid).addScaledVector(back,D*(1.5-.5*e)).add(r2);pos.y=h+1.1*(1-e);
      if(ci<2)close(ci,(m.pt-P0-ci*(c0-P0)/2)/((c0-P0)/2))}
    else if(m.phase==='rest'&&m.pt>120&&m.pt<m.o.rest*FPS-30){const L=(m.o.rest*FPS-150)/2,ci=m.pt<120+L?0:1;if(ci!==G.cut){G.cut=ci;G.snap=true;$('hud').className='cine c'+ci;if(!ci)UI.coach();else{const f=m.f[1];msg(nm(1),`${m.log.at(-1).score[1]} Punkte in Runde ${m.round}`,true)}}close(ci,(m.pt-120-ci*L)/L)}
    else if(G.show[0]&&G.showT[0]>.2){const w=m.roundWinner,f=F[w],s=clamp((G.showT[0]-.2)/1.2,0,1);const d2=-ang+Math.PI/2+(w?.5:-.5);pos.set(f.x+Math.cos(d2)*3.5,1.05,f.z+Math.sin(d2)*3.5);{const o=m.phase==='matchEnd'?1.05:0;look.set(f.x-Math.sin(d2)*o,1.22,f.z+Math.cos(d2)*o)}k=2.4}
    else{pos.copy(mid).addScaledVector(back,D);pos.y=h}
    if(!look.lengthSq()){look.copy(mid);look.y=(TD?.5:m.o.training?.56:.47)+hy*.36;const sh=G.bruch?(TD?.34:0):TD?.52:m.o.training?-.55:0;look.addScaledVector(right,sh);pos.addScaledVector(right,sh)}
    if(G.camHit>0){G.camHit-=dt;const s=Math.min(1,G.camHit*2);pos.lerp(mid.clone().addScaledVector(back,D*.68).addScaledVector(right,.5).setY(.85),s);k=9}
    lit?arena.light(...lit):arena.light(mid,right,back)}
  if(!m)arena.light(mid,right,V(0,0,1));
  // im Kampf gefederte Kamera: läuft weich an und aus, statt am Ziel zu kleben
  if(G.snap||!cp.lengthSq()){cp.copy(pos);cl.copy(look);cpV.set(0,0,0);clV.set(0,0,0);G.snap=false}
  if(k<12){let r=Math.min(dt,.05);while(r>1e-5){const h=Math.min(r,1/90),w=k*1.75,u=w*1.35;r-=h;cpV.addScaledVector(cs.copy(pos).sub(cp),w*w*h).multiplyScalar(Math.exp(-2*w*h));cp.addScaledVector(cpV,h);clV.addScaledVector(cs.copy(look).sub(cl),u*u*h).multiplyScalar(Math.exp(-2*u*h));cl.addScaledVector(clV,h)}}else{const f=Math.min(1,dt*k);cp.lerp(pos,f);cl.lerp(look,Math.min(1,dt*k*1.3));cpV.set(0,0,0);clV.set(0,0,0)}
  cam.position.copy(cp);
  // Stoß in Trittrichtung, kurzes Verkanten und ruhige Hand; alles aus, wenn „Kamerawackeln“ aus ist
  {const S0=G.stoss??={p:V(),v:V(),r:0,rv:0};let r=Math.min(dt,.05);while(r>1e-5){const h=Math.min(r,1/120);r-=h;S0.v.addScaledVector(S0.p,-210*h).multiplyScalar(Math.exp(-15*h));S0.p.addScaledVector(S0.v,h);S0.rv=(S0.rv-190*S0.r*h)*Math.exp(-13*h);S0.r+=S0.rv*h}
    if(G.cfg.shake&&m){const t=G.time,q=m.phase==='fight'?.35+.65*(G.span||0):.25;cam.position.add(S0.p);cam.position.x+=(Math.sin(t*1.13)+Math.sin(t*2.17+1)*.5)*.0075*q;cam.position.y+=(Math.sin(t*1.37+2)+Math.sin(t*2.71)*.4)*.0065*q;G.roll=S0.r+Math.sin(t*.83)*.0022*q}else G.roll=0}
  if(G.shake>0&&G.cfg.shake){const s=G.shake*.028,t=G.time*60;cam.position.x+=Math.sin(t*1.9)*s;cam.position.y+=Math.sin(t*2.7+1)*s;G.shake=Math.max(0,G.shake-dt*3.6)}else G.shake=0;cam.lookAt(cl);if(G.roll)cam.rotateZ(G.roll);const near=lit||(!m&&G.view&&G.view!=='both');G.focus=cl.distanceTo(cam.position)+(near?.3:1.1);G.dof=near?.95:.55}
const TD=touchDev(),cpV=V(),clV=V(),cs=V();let last=0,ft=16,fc=0;
// Gamepad: im Kampf Steuerung, sonst Menü
const padMenu={move:moveFocus,ok(){const e=document.activeElement;if(e&&e!==document.body&&$('ui').contains(e))e.click();else if($('ui').children.length)moveFocus(0,1);else skip()},back(){if(G.paused)G.pause(false);else if(!G.match)UI.back?.()},start(){if(G.paused)G.pause(false)}};
G.padStep=dt=>{const p=G.input.pad;p.onstart??=()=>G.pause(true);p.onpress??=()=>{skip();wake()};p.onchange??=()=>{UI.keys?.();$('kh').classList.toggle('hide',(touchDev()&&!p.active)||(G.mode!=='fight'&&G.mode!=='bruch')||!G.cfg.keys);if(G.bruch)UI.bruch();if(G.mode==='training')UI.trainPanel();$('touch').classList.toggle('hide',!touchDev()||p.active||!G.match)};p.rumbleOn=G.cfg.rumble!==false;p.poll($('ui').children.length?padMenu:null,dt);if(p.active&&$('ui').children.length&&p.pad?.buttons.some(b=>b.pressed))wake()};
// Bildrate in der Ecke: Bilder in der letzten Sekunde, dazu der langsamste Augenblick der letzten fünf
// Bildraten-Anzeige: im Kampf oben links, auf Menüseiten in der Seite selbst (oben rechts), damit sie keine Überschrift verdeckt und mitrollt
const bz=[],fpsE=$('fps');let bn=0;function bilder(t){const e=fpsE,an=!!G.cfg.fps,wo=document.querySelector('#ui>.scr')||document.body;if(e.parentNode!==wo)wo===document.body?wo.prepend(e):wo.append(e);e.classList.toggle('hide',!an);if(!an){bz.length=0;return}bz.push(t);while(bz.length&&t-bz[0]>5000)bz.shift();if(t-bn<500||bz.length<8)return;bn=t;let n=0,m=0;for(let i=1;i<bz.length;i++){if(t-bz[i]<1000)n++;if(i>=4)m=Math.max(m,(bz[i]-bz[i-4])/4)}const s=Math.min(1000,t-bz[0]);n=Math.round(n*1000/s);e.innerHTML=`<b>${n}</b> Bilder/s<br><span>min ${Math.min(n,Math.round(1000/m))} · ${G.stufeName}<i><br>Auflösung ${Math.round(100*(G.res||1))} %${uhr.n>9?`<u><br>Grafikkarte ${uhr.ms.toFixed(1)} ms</u>`:''}</i></span>`;e.dataset.g=n>=50?2:n>=35?1:0}
G.bilder=bilder;
// Messung: lässt je einen Grafikschritt kurz weg und zeigt, wie viele Bilder das bringt
G.messen=async()=>{G.misst=true;UI.close();const P=post,L=[],w=()=>new Promise(r=>requestAnimationFrame(r)),box=fpsE,an=G.cfg.fps,res=G.res||1;G.cfg.fps=false;await w();await w();const S=[['Alles an']];
  if(P)S.push(['ohne Spiegelung','spiegel'],['ohne Raumschatten','ao'],['ohne Unschärfe','dof'],['ohne Leuchten','bloom']);if(G.fein)S.push(['ohne Lichtstrahlen','strahlen']);S.push(['ohne Schatten',()=>{R.shadowMap.autoUpdate=false},()=>{R.shadowMap.autoUpdate=true}],['ohne Publikum',()=>arena.crowd.forEach(c=>c.scale.setScalar(0)),()=>arena.crowd.forEach(c=>c.scale.setScalar(1))]);if(G.vorn)S.push(['ohne genaue Zuschauer',()=>arena.vorn(false),()=>arena.vorn(true)]);
  if(P)S.push([`Kanten ${P.main.samples>>1}-fach statt ${P.main.samples}-fach`,()=>{P.main.samples>>=1;P.main.dispose()},()=>{P.main.samples<<=1;P.main.dispose()}]);S.push(['Auflösung 80 %',()=>{G.res=res*.8;size()},()=>{G.res=res;size()}]);
  // „Ultra“ am PC: Hat die Grafikkarte noch Luft? Bei 60 Hz sieht man das nur, wenn man mehr verlangt
  if(G.fein)for(const k of[1.3,1.6])S.push([`Auflösung ${k*100} % (Reserve)`,()=>{G.res=res*k;size()},()=>{G.res=res;size()}]);
  try{for(const[n,a,z]of S){box.classList.remove('hide');box.textContent=`Messung ${L.length+1}/${S.length} …`;if(typeof a==='string')G.aus=a;else a?.();if(P)P.aus=G.aus;try{let t=performance.now();while(performance.now()-t<700)await w();t=performance.now();uhr.neu();let k=0;while(performance.now()-t<2200){await w();k++}L.push([n,k*1000/(performance.now()-t),uhr.n>9?uhr.ms:0])}finally{G.aus=null;if(P)P.aus=null;z?.()}}}finally{G.cfg.fps=an;box.classList.add('hide')}
  G.misst=false;G.messung=L;UI.messung(L,`${R.domElement.width} × ${R.domElement.height}`)};
const sch=neueSchaerfe();
// Handys mit 120-Hz-Bildschirm: 60 Bilder reichen und halten das Gerät kühl. Im Menü genügen 30. Heiße Handys werden langsam, darum lohnt sich das doppelt
// P: Zeit zwischen zwei Bildern des Bildschirms (ms). Kurze Abstände zählen sofort, lange kaum: Sonst hielte das Spiel einen 120-Hz-Bildschirm unter Last für einen langsameren und bremste nicht mehr
const takt={P:16.7,t0:0,letzt:0,weg(t){if(!touchDev())return false;const d=t-this.t0;this.t0=t;if(d>4&&d<40)this.P+=(d-this.P)*(d<this.P?.3:.002);const jede=Math.max(1,Math.floor((1000/this.P+4)/60))*(G.mode==='menu'&&!G.match&&!G.view&&performance.now()-(G.tipp||0)>1500||G.halb?2:1);if(jede>1&&t-this.letzt<(jede-.4)*this.P&&t>=this.letzt)return true;this.letzt=t;return false}};
G.takt=takt;addEventListener('pointerdown',()=>G.tipp=performance.now(),{passive:true,capture:true});
// Bildschirm bleibt im Kampf an (auch in Pausen und Wiederholungen, wenn niemand tippt)
let wach=null;const wachBleiben=async()=>{const soll=touchDev()&&(!!G.match&&!G.paused||!!G.netz)&&!document.hidden;try{if(soll&&!wach&&navigator.wakeLock){wach='…';wach=await navigator.wakeLock.request('screen');wach.addEventListener('release',()=>wach=null)}else if(!soll&&wach?.release){const w=wach;wach=null;await w.release()}}catch{wach=null}};setInterval(wachBleiben,2000);
// Handy, alle Stufen außer dem selbst gewählten „Hoch“: erst Auflösung senken, bei starkem Ruckeln in großen Schritten. Hilft das nicht, bietet die Ergebnis-Seite eine leichtere Stufe an. Von selbst stellt sich nichts um.
// Ganz unten bleibt nur noch: gleichmäßig 30 Bilder statt schwankender 40
let hak=0,tz=0;G.tiefer=false;
const handy=(r,setz)=>{const min=G.q>1?.85:.55,ab=G.halb?40:21;if(setz({ab,min,faktor:G.q>1?.95:ft>35?.7:.85}))return;
  if(r>min+.01||ft<=(G.halb?40:24))return;if(LEICHT){if(ft<45)G.halb=true}else G.tiefer=true};
G.handy=(r,t,setz)=>{ft=t;handy(r,setz)};
// Knopf „Flüssiger spielen“: eine Stufe leichter einstellen und neu laden
G.leichter=()=>{G.cfg.quality=String(Math.max(-1,G.stufe-1));G.save();G.neuLaden()};
G.neuLaden=()=>location.reload();
function loop(t){requestAnimationFrame(loop);if(takt.weg(t))return;const raw=t-last,dt=Math.min(.05,raw/1000||.016);last=t;if(document.hidden||G.still)return;G.padStep(dt);G.frame(dt);G.draw();bilder(t);
  // Auflösung automatisch anpassen, wenn das Gerät nicht mitkommt
  if(raw>400||!document.hasFocus()||(touchDev()&&!G.match)){fc=tz=0;ft=16;return}
  // Ein einzelner Hänger zählt nicht. Ist aber jedes Bild so langsam, muss gerade dann geholfen werden
  hak=raw>90?Math.min(9,hak+2):Math.max(0,hak-1);if(raw>90&&hak<6)return;ft+=(raw-ft)*.04;tz+=raw;if(++fc>120||(TD&&!post&&tz>2500&&fc>20)){fc=tz=0;const r=G.res||1,ruhe=!G.match||G.paused||G.match.phase!=='fight',setz=o=>{const n=schritt(sch,r,ft,ruhe,o);if(n!==r){G.res=n;size();ft=16}return n!==r};
    // „Hoch“ am Handy: erst wenn es länger ruckelt (z. B. weil das Handy heiß wird), Auflösung leicht senken, höchstens auf 85 %
    if(G.misst);else if(post?.mob&&G.cfg.quality!=='auto')setz({ab:19,min:.85,faktor:.95,geduld:3});
    else if(G.q>2&&G.cfg.quality!=='auto'){if(!setz({ab:19,min:.6,faktor:.9})){if(r<=.61&&ft>21)arena.vorn?.(false);else if(uhr.n>240&&ft<17.6){const n=luft(r,uhr.top,ruhe);if(n!==r){G.res=n;size();uhr.neu()}}}else uhr.neu()}
    else if(TD)handy(r,setz);
    else if(ST.auto){if(!setz({ab:21,min:.55,faktor:.85})&&r<=.55){if(ft>24&&post){post=G.post=null}else if(ft>24&&!G.noCloth){G.noCloth=true;G.figs.forEach(f=>f.cloth?.off())}}}G.fps=Math.round(1000/ft)}}
G.pause=b=>{if(!G.match||G.match.phase==='matchEnd')return;if(G.netz)return G.netz.pause(b);G.paused=b;pauseTon(b);G.input.on=!b;G.input.clear();if(b)UI.pause();else UI.close()};
addEventListener('visibilitychange',()=>{suspend(document.hidden);if(G.netz)return G.netz.sicht(document.hidden);if(document.hidden&&G.match&&!G.paused)G.pause(true)});
addEventListener('keydown',e=>{if(e.code==='Escape'){if(G.match)G.pause(!G.paused);else UI.back?.()}});
$('pauseB').onclick=()=>G.pause(true);
const skip=()=>{const m=G.match;if(G.tanz){if(!G.tanz.fertig&&G.tanz.t>.8)tanzEnde();return}if(G.replay){G.endReplay();return}if(G.cere){if(G.cere.t>1)G.cere.t=Math.max(G.cere.t,G.cere.done?9:2.45);return}if(G.netz)return;/* sonst spränge der Kampf nur auf einem Handy */if(m&&m.phase==='intro'&&m.pt<m.o.introT-360){if(m.pt>12&&!G.paused)m.pt=m.o.introT-360;return}if(m&&m.phase==='intro'&&m.pt>12&&!G.paused)m.pt=Math.max(m.pt,m.pt<m.o.introT-190?m.o.introT-190:m.o.introT-20);else if(m&&m.phase==='rest'&&m.pt>170&&!G.paused)m.pt=m.o.rest*FPS};
const wake=()=>{if(!G.au){G.au=true;initAudio();setVolume(G.cfg.vol);if(G.mode==='menu'&&G.cfg.music)music(true)}};
addEventListener('pointerdown',e=>{if(e.target.id==='gl'||e.target.closest?.('#touch'))skip();const f=!G.au;initAudio();setVolume(G.cfg.vol);if(f){G.au=true;crowdLevel(.03);if(G.mode==='menu'&&G.cfg.music)music(true)}},{capture:true});
addEventListener('keydown',e=>{if(!e.repeat&&e.code!=='Escape'&&G.input?.on)skip();if(!G.au){G.au=true;initAudio();setVolume(G.cfg.vol);if(G.mode==='menu'&&G.cfg.music)music(true)}},{capture:true});
const zweit=()=>{if(G.q>2)scene.traverse(o=>{for(const m of[o.material].flat())if(m&&!m.userData.v2){m.userData.v2=1;const k=m.customProgramCacheKey.bind(m);m.customProgramCacheKey=()=>k()+'|2';m.needsUpdate=true}})};
(async()=>{try{G.input=new Input();await setup();load(85,'Licht an …');await tick();UI.init(G);tastenInit(G);R.compile(scene,cam);G.frame(.016);G.draw();zweit();load(100,'Bereit');await window.VORSPANN?.ende;window.VORSPANN?window.VORSPANN.weg():$('load').remove();if(!q.has('test'))requestAnimationFrame(loop);UI.main();G.ready=true;ST.bereit();ladeLink(UI);addEventListener('hashchange',()=>ladeLink(UI));setTimeout(async()=>{try{await dazu();R.compile(scene,cam);zweit()}catch(e){console.warn('Schiedsrichter fehlt',e)}G.voll=true;vorn().catch(e=>console.warn('Genaue Zuschauer fehlen',e))},400);if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){console.error(e);load(100,'Das Spiel konnte nicht starten: '+e.message+' – Unterstützt dein Browser WebGL 2?')}})();
