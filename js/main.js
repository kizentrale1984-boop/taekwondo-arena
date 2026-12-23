import * as T from '../lib/three.min.js';
import {loadBody,makeFigure} from './figur.js';
import {Rig} from './rig.js';
import {Match,TECH,TECHS,FPS,noInput} from './combat.js';
import {AI,LEVELS} from './ai.js';
import {BELTS,opponent,pickTasks,ARENAS} from './turnier.js';
import {buildArena,loadCrowd,Effects,Confetti} from './arena.js';
import {faceTexture,fitHead,eyeTexture,SKINS,loadFace} from './face.js';
import {initAudio,S,at,cheer,crowdLevel,music,setVolume,suspend} from './audio.js';
import {Input,LABEL,touchDev} from './input.js';
import {UI} from './ui.js';
import {Post} from './post.js';
const $=i=>document.getElementById(i),q=new URLSearchParams(location.search),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x;
const DEF={tour:{belt:0,stage:0,stars:0,best:{}},arena:'klassik',level:'leicht',roundTime:60,vol:.8,aid:true,keys:true,rec:{},music:true,quality:'auto',shake:true,p:[{name:'Du',sex:'m',skin:1},{name:'Gegner',sex:'f',skin:0}]};
export const G=window.G={cfg:DEF,mode:'menu',figs:[],rigs:[],faces:[null,null],scale:1,stop:0,shake:0,time:0};
try{const s=JSON.parse(localStorage.getItem('tkd-cfg')||'{}');G.cfg={...DEF,...s,p:[{...DEF.p[0],...s.p?.[0]},{...DEF.p[1],...s.p?.[1]}]}}catch{}
G.cfg.tour={...DEF.tour,...G.cfg.tour};
// Wer steht auf der Matte? Im Turnier ersetzt der Turniergegner den eingestellten Gegner
G.P=i=>i&&G.opp?G.opp:G.cfg.p[i];
G.save=()=>{try{localStorage.setItem('tkd-cfg',JSON.stringify(G.cfg))}catch{}};
const auto=touchDev()?((navigator.hardwareConcurrency||4)>=8&&(navigator.deviceMemory||4)>=6?1:0):2;
G.q=q.has('q')?+q.get('q'):G.cfg.quality==='auto'?auto:+G.cfg.quality;
const load=(p,t)=>{document.querySelector('.lb i').style.width=p+'%';$('loadT').textContent=t};
let R,scene,cam,arena,fx,post,ref;
async function setup(){
  R=G.R=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:q.has('test')});
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;
  scene=G.scene=new T.Scene();cam=G.cam=new T.PerspectiveCamera(30,1,.1,60);
  load(20,'Baue die Halle …');await tick();await loadCrowd();arena=G.arena=buildArena(scene,R,G.q,G.cfg.arena);fx=G.fx=new Effects(scene);G.conf=new Confetti(scene,G.q>0?260:120);
  load(50,'Kämpfer ziehen den Dobok an …');await tick();for(const i of[0,1])try{G.faces[i]=await loadFace('p'+i)||null}catch{}
  await Promise.all([G.setFighter(0),G.setFighter(1)]);
  if(G.q>0){const b=await loadBody('m',1),f=makeFigure(b,{skin:SKINS[1],hair:0x2a2320,referee:true,q:Math.min(1,G.q)});const r=faceTexture({skin:SKINS[1],body:b});f.mats.skin.map=r.tex;f.mats.limb.color.set(r.tone);f.mats.eye.map=eyeTexture();scene.add(f.group);ref=G.ref={fig:f,rig:new Rig(f),x:0,z:-2.3,face:-Math.PI/2,front:'L',vx:0,vz:0,st:100,act:'idle',t:0,dur:0,lastAtk:0,show:null,showT:0}}
  if(G.q>1)post=G.post=new Post(R);
  size();addEventListener('resize',size);
}
const tick=()=>new Promise(r=>setTimeout(r));
G.dpr=()=>Math.min(devicePixelRatio||1,G.q>1?2:G.q>0?1.6:1.2)*(G.res||1);
function size(){R.setPixelRatio(G.dpr());R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();if(post)post.size(R.domElement.width,R.domElement.height);fx.pts.material.uniforms.h.value=innerHeight*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360))}
G.resize=size;G.draw=()=>{arena.mirror&&post&&arena.mirror(R,cam);post?post.render(scene,cam,clamp(G.shake,0,1)*(G.stop>0?1:.4),G.time,G.focus||5,G.dof??.5):R.render(scene,cam)};
G.setFighter=async i=>{const c=G.P(i),b=await loadBody(c.sex,G.q>1?0:1);const old=G.figs[i];if(old){scene.remove(old.group);old.dispose()}
  const f=G.figs[i]=makeFigure(b,{team:i?'red':'blue',skin:SKINS[c.skin],hair:c.hair,belt:BELTS[c.belt??(i?6:G.myBelt())].c,q:G.q,cloth:!G.noCloth});scene.add(f.group);G.rigs[i]=new Rig(f);G.applyFace(i);G.rigs[i].update(G.match?.f[i]||G.pose[i],1/60,{show:G.mode==='menu'?'att':null});return f};
G.applyFace=i=>{const f=G.figs[i],c=G.P(i),F=i&&G.opp?null:G.faces[i],B=f.body;const r=faceTexture({skin:SKINS[c.skin],body:B,...(F?{photo:F.canvas||(F.canvas=toCanvas(F)),pts:F.pts}:{})});const m=f.mats;m.skin.map?.dispose();m.skin.map=r.tex;m.skin.needsUpdate=true;if(m.eye.map&&m.eye.map!==r.tex)m.eye.map.dispose();m.eye.map=F?r.tex:eyeTexture(['#5b7fa0','#5a3a22','#4a2c18','#3a2214','#2a180e'][c.skin]);m.eye.roughness=F?.22:.09;m.eye.needsUpdate=true;m.limb.color.set(r.tone);f.photo=!!F;
  for(const k of['skin','eye','lash','teeth','tongue']){const h=f.meshes[k];if(!h)continue;if(h.geometry!==B.geos[k])h.geometry.dispose();h.geometry=fitHead(B.geos[k],B.lm,r.fit||(c.face?shape(B.lm,c.face):null),!!F&&k==='eye')}if(f.meshes.lash)f.meshes.lash.visible=!F};
const shape=(lm,F)=>{const[w,no,mo]=F.map(x=>1+(x-1)*2);const e=lm.eye[1],n0=e-lm.nose[1],m0=e-lm.corner[1];return{w,no:n0*no,mo:m0*mo,n0,m0,h0:e-lm.chin[1]}};
function toCanvas(F){const c=document.createElement('canvas');c.width=F.w;c.height=F.h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(F.data),F.w,F.h),0,0);return c}
G.pose=[0,1].map(i=>({i,x:i?.62:-.62,z:0,face:i?-Math.PI+.75:-.75,front:'L',vx:0,vz:0,st:100,act:'idle',t:0,dur:0,lastAtk:0}));
// --------------------------------------------------------- Spielablauf
// Turnierkampf vorbereiten: Gegner anziehen, eigenen Gürtel anlegen
G.startTour=async()=>{const t=G.cfg.tour;G.opp=opponent(t.belt,t.stage);await Promise.all([G.setFighter(0),G.setFighter(1)]);G.start('fight')};
G.clearOpp=async()=>{if(!G.opp)return;G.opp=null;await Promise.all([G.setFighter(0),G.setFighter(1)])};
// Aufgaben erst nach dem Kampf fertig rechnen; Sterne gibt es nur für Siege
G.settle=()=>{const m=G.match,me=m.winner===0,t=G.cfg.tour;for(const q of G.tasks)if((q.k==='sauber'&&me&&!G.gjN)||(q.k==='glatt'&&me&&m.log.every(l=>l.w===0)))q.done=true;const n=me?G.tasks.filter(q=>q.done).length:0,before=t.stars;t.stars+=n;const r={stars:n,unlock:Object.values(ARENAS).filter(a=>a.stars>before&&a.stars<=t.stars).map(a=>a.name),belt:null,champ:false};
  if(G.opp&&me){if(++t.stage>2){t.stage=0;if(t.belt>=5){r.champ=true;t.champ=(t.champ||0)+1;t.black=true;t.belt=0}else t.belt++;r.belt=BELTS[r.champ?6:t.belt]}}G.save();return r};
G.myBelt=()=>G.cfg.tour.black?6:G.cfg.tour.belt;
G.start=(mode,o={})=>{G.mode=mode;G.paused=false;G.over=false;G.match=new Match({seed:o.seed??(Date.now()&0xffffff),roundTime:G.cfg.roundTime,training:mode==='training',introT:mode==='training'?1:o.quick?190:360,rest:8});G.ai=[mode==='demo'?new AI(0,o.level||G.cfg.level,(o.seed||Date.now())+1):null,mode==='training'?null:new AI(1,o.level||G.opp?.level||G.cfg.level,(o.seed||Date.now())+2,G.opp?.style)];G.trainMode='steht';G.trainAI=null;G.rec=[];G.replay=null;G.repN=0;G.repWait=null;G.gjN=0;G.sw=[0,0];G.work=[0,0];G.figs.forEach(f=>f.clean?.());$('hud').classList.remove('rep');UI.replay(null);G.tasks=mode==='fight'?(o.tasks||pickTasks(G.opp?Math.min(2,G.opp.n/6|0):['leicht','mittel','schwer'].indexOf(G.cfg.level),Date.now()%9999)):[];
  G.acc=0;G.scale=1;G.slow=0;G.stop=0;G.prev=G.match.f.map(f=>({x:f.x,z:f.z,face:f.face}));G.rigs.forEach(r=>r.reset());G.hitHead=[0,0];if(ref){ref.show=null;ref.rig.reset()}G.show=[null,null];G.showT=[0,0];G.camA=null;G.win=null;G.tip={weak:0,graze:0,blk:0,head:0,stale:0};$('hud').className='';$('touch').classList.toggle('hide',!touchDev());$('train').classList.toggle('hide',mode!=='training');$('train').classList.toggle('t',touchDev());$('msg').className='';$('sub').className='';G.input.on=true;G.input.clear();music(G.cfg.music&&mode!=='training'?'kampf':false);crowdLevel(mode==='training'?.015:.075);$('kh').classList.toggle('hide',touchDev()||mode!=='fight'||!G.cfg.keys);UI.keys();UI.trainPanel();UI.hud(true);UI.tasks();G.conf.stop();G.cut=-1};
G.quit=()=>{G.conf.stop();G.replay=null;G.repWait=null;G.clearOpp();G.mode='menu';G.match=null;G.paused=false;G.input.on=false;$('hud').classList.add('hide');G.rigs.forEach(r=>r.reset());G.scale=1;G.stop=0;G.camA=null;crowdLevel(.03);if(G.cfg.music)music(true);UI.main()};
const nm=i=>G.P(i).name,isDu=i=>nm(i).toLowerCase()==='du',fuer=i=>isDu(i)?'dich':nm(i);
const msg=(t,s,stay)=>{const m=$('msg');m.textContent=t;m.className='';void m.offsetWidth;m.className=stay?'stay':'on';$('sub').textContent=s||'';$('sub').className=s?'on':'';clearTimeout(G.mT);if(s&&!stay)G.mT=setTimeout(()=>$('sub').className='',1500)};
G.msg=msg;
function pop(p,html,col){const v=p.clone().project(cam);const d=document.createElement('div');d.className='pop';d.style.cssText=`left:${clamp((v.x+1)*50,8,92)}%;top:${clamp((1-v.y)*50,30,80)}%;color:${col}`;d.innerHTML=html;$('pops').append(d);setTimeout(()=>d.remove(),1050)}
const COL=['#8fb9ff','#ff9a9f'];
const task=(k,who)=>{if(who!==0||G.mode!=='fight')return;for(const t of G.tasks||[])if(t.k===k&&!t.done&&++t.g>=t.need){t.done=true;UI.toast('★ '+t.text);S.point(3)}UI.tasks()};
const vx=i=>{const p=G.rigs[i].pos('hips').clone().project(cam);return p.x},female=i=>G.P(i).sex==='f',voice=i=>i?G.opp?.voice??1:0;
function events(m){for(const e of m.takeEvents()){const w=e.on??e.who;at(w===0||w===1?vx(w):0,G.slow>0?.8:1);switch(e.type){
  case'phase':if(e.phase==='ready'){G.show=[null,null];$('hud').className='';G.cut=9;if(m.round>1)G.snap=true;if(m.o.training)break;refDo('refReady');msg('Joon-bi',m.round>1&&m.pt<2&&m.time>=m.o.roundTime*FPS-1?`Runde ${m.round}`:'')}if(e.phase==='fight'){if(!m.o.training){msg('Shi-jak!');refDo('refStart');S.gong();cheer(.4)}}if(e.phase==='count'){msg('Kal-yeo!','Der Schiedsrichter zählt');refDo('refCount');G.count=0}if(e.phase==='break'){}if(e.phase==='rest'){G.cut=-1;G.show=[null,null];UI.rest()}if(e.phase==='matchEnd'){UI.result()}break;
  case'attack':{const T0=TECH[e.tech];if(e.counter)pop(G.rigs[e.who].pos('head').clone().add(V(0,.45,0)),'<span>KONTER</span>','#ffcf5a');if(e.weak)pop(G.rigs[e.who].pos('head').clone().add(V(0,.4,0)),'<span>MÜDE</span>','#ff9d5c');if(T0.pow>30||Math.random()<.3)S.kihap(female(e.who),T0.pow>30?.75:.4,voice(e.who));UI.tech(e);break}
  case'swing':S.whoosh(e.tech==='feint'?.1:TECH[e.tech].pow/60);break;
  case'whiff':S.whiff();break;
  case'evade':task('aus',e.who);pop(G.rigs[e.who].pos('head').clone().add(V(0,.35,0)),'<span>AUSGEWICHEN</span>','#8df0c0');break;
  case'block':{if(!e.by)G.tip.blk++;const p=contact(e.by,e.who,e.tech);S.block();fx.burst(p,dirOf(e.by),6);G.stop=3;G.shake=Math.max(G.shake,.25);G.rigs[e.who].hit(-1,0,.7);pop(p.clone().add(V(0,.3,0)),e.perfect?'<b style="font-size:.8em">PERFEKT</b><span>GEBLOCKT</span>':'<span>GEBLOCKT</span>',e.perfect?'#7dffb0':'#dfe6f5');if(e.perfect){G.stop=6;S.point(1);task('perfekt',e.who)}break}
  case'combo':task('kombi',e.who);pop(G.rigs[e.who].pos('head').clone().add(V(0,.5,0)),`<span>KOMBINATION ×${e.n}</span>`,'#ffcf5a');break;
  case'weakhit':if(!e.who)G.tip[e.graze?'graze':'weak']++;G.hitHead[1-e.who]=TECH[e.tech].level==='head';S.block();pop(contact(e.who,1-e.who,e.tech),e.graze?'<span>GESTREIFT</span>':'<span>ZU SCHWACH</span>','#aab4c8');break;
  case'hit':{const p=contact(e.who,e.on,e.tech),h=e.level==='head';h?S.head(.5+e.power/90):S.body(.35+e.power/60);G.hitHead[e.on]=h;if(h){const q=G.rigs[e.on],l=p.clone().sub(q.pos('head')).applyQuaternion(q.Q[q.id.head].clone().invert());G.figs[e.on].mark(l.z,.22+e.power/160)}if(e.who&&h)G.tip.head++;if(h)task('kopf',e.who);if(e.counter)task('konter',e.who);if(TECH[e.tech].spin)task('dreh',e.who);wantReplay(e,p,h,m);fx.burst(p,dirOf(e.who),e.power,h);if(h||e.power>34)fx.sweat(p,dirOf(e.who));
    if(e.power>16||h)S.hurt(female(e.on),Math.min(1,e.power/45),voice(e.on));G.stop=e.final||e.down?9:3+Math.round(e.power/9);G.shake=Math.max(G.shake,.35+e.power/55);const r=G.rigs[e.on];r.hit(-1,(e.tech.startsWith('dollyo')?1:e.tech==='huryeo'?-1:(Math.random()-.5)*.5)*(G.rigs[e.who].kick==='R'?1:-1)*.75,h?3.4:2.3+e.power/15);G.punch=Math.min(1,.35+e.power/50);S.point(e.pts);cheer(.25+e.power/70);arena.excite=Math.min(1.2,arena.excite+.1+e.power/110);arena.fan(e.who,.25+e.pts*.13+e.power/90);
    const tag=e.counter?'KONTER ':e.broken?'DECKUNG DURCHBROCHEN ':'';pop(p.clone().add(V(0,.35,0)),`<b>+${e.pts}</b><span>${tag}${TECH[e.tech].name}</span>`,COL[e.who]);const s=$('s'+e.who);s.classList.remove('hit');void s.offsetWidth;s.classList.add('hit');if(e.who===1)G.au&&touchDev()&&navigator.vibrate?.(h?60:30);
    if(e.final||(e.down&&!m.o.training)){G.slow=e.final?1.5:.8;G.camHit=e.final?1.6:.9;flash(.5)}else if(e.power>34)flash(.16);if(e.power>30&&!m.o.training)S.ooh(Math.min(1,e.power/50));if(e.down)setTimeout(()=>S.fall(),420);break}
  case'gamjeom':if(!e.who)G.gjN++;S.buzzer();refDo(e.who?'refPenL':'refPenR');msg('Kal-yeo!',`Strafe für ${fuer(e.who)}: ${e.why} (+${e.pts} für ${fuer(1-e.who)})`);break;
  case'warn':$('sub').textContent='Passivität – angreifen!';$('sub').className='on';clearTimeout(G.mT);G.mT=setTimeout(()=>$('sub').className='',1600);break;
  case'round':S.buzzer();refDo(e.w?'refWinL':'refWinR');cheer(1);arena.fan(e.w,1.3);arena.excite=Math.max(arena.excite,e.match?.8:.5);G.show=[e.w===0?'win':'lose',e.w===1?'win':'lose'];G.showT=[-.7,-.7];S.victory(female(e.w));if(e.match)G.conf.start(m.f[e.w].x,m.f[e.w].z,e.w);msg(e.match?(e.w===0&&G.mode!=='demo'?'Sieg!':isDu(e.w)?'Sieg!':`${nm(e.w)} siegt`):isDu(e.w)?'Deine Runde!':`Runde an ${nm(e.w)}`,e.why,true);break;
  case'reset':G.show=[null,null];G.prev=null;break;
}}UI.hud()}
// Wiederholung: nur bei entscheidenden Treffern, höchstens zweimal pro Kampf plus Schlusstreffer
function wantReplay(e,p,h,m){if(m.o.training||G.cfg.replay===false)return;const big=e.final||e.down||(h&&e.power>38);if(!big||(!e.final&&G.repN>=2))return;if(!e.final)G.repN++;G.repWait={t:e.final?1.15:.85,p:p.clone(),d:dirOf(e.who),who:e.who,tech:e.tech,h,power:e.power,at:G.time,final:e.final}}
function startReplay(w){const R=G.rec;if(R.length<30)return;let i=R.findIndex(r=>r.t>=w.at);if(i<0)i=R.length-1;G.replay={R:R.slice(Math.max(0,i-52),Math.min(R.length,i+44)),hit:Math.min(52,i),i:0,...w,side:Math.random()<.5?-1:1,done:false};G.cut=77;if(ref)ref.fig.group.visible=false;$('hud').classList.add('rep');UI.replay(TECH[w.tech].name);at(0,.7);S.whiff()}
G.endReplay=()=>{if(!G.replay)return;G.replay=null;G.snap=true;$('hud').classList.remove('rep');UI.replay(null);G.rigs.forEach(r=>r.reset())};
function playReplay(dt){const r=G.replay,n=r.R.length-1,d=r.i-r.hit,sp=d<-22?1:d<-3?.42:d<9?.13:.5;r.i+=dt*60*sp;if(!r.done&&r.i>=r.hit){r.done=true;fx.burst(r.p,r.d,r.power,r.h,true);if(r.h)fx.sweat(r.p,r.d);at(0,.62);r.h?S.head(1):S.body(.95);G.shake=.5}
  if(r.i>=n){G.endReplay();return}const k=Math.floor(r.i),f=r.i-k,a=r.R[k],b=r.R[k+1];for(const i of[0,1]){G.rigs[i].play(a.s[i],b.s[i],f,dt*sp);G.figs[i].face(a.e[i])}const u=r.i/n,bk=V(-r.d.z,0,r.d.x).multiplyScalar(r.side),pos=r.p.clone().multiplyScalar(1).addScaledVector(bk,2.15-.35*u).addScaledVector(r.d,.75-1.25*u);pos.y=r.h?1.12+.12*u:.72+.2*u;cam.position.copy(pos);if(G.shake>0){cam.position.y+=Math.sin(G.time*90)*G.shake*.012;G.shake=Math.max(0,G.shake-dt*2)}const l=r.p.clone();{const hd=G.rigs[1-r.who].pos(r.h?'head':'chest'),s=clamp((r.i-r.hit)/14,0,1)*.6;l.lerp(hd,s);cam.position.addScaledVector(hd.clone().sub(r.p).setY(0),s*.8)}l.y-=r.h?.13:.02;cam.lookAt(l);cp.copy(cam.position);cl.copy(l);G.focus=cam.position.distanceTo(l)+.35;G.dof=.95;arena.light(V(r.p.x,0,r.p.z),bk.clone().cross(V(0,-1,0)),bk);arena.update(dt*.5,G.time,cam);fx.update(dt*sp*1.4,cam);G.conf.update(dt*.5,G.time)}
const dirOf=i=>{const f=G.match.f[i];return V(Math.cos(f.aim),0,-Math.sin(f.aim))};
function contact(by,on,tech){const r=G.rigs[on],fr=G.rigs[by].pos('chest');return TECH[tech].level==='head'?r.headPoint(fr):r.trunkPoint(fr)}
function flash(a){const f=$('flash');f.style.transition='none';f.style.opacity=a*.5;requestAnimationFrame(()=>{f.style.transition='opacity .35s';f.style.opacity=0})}
G.logic=()=>{const m=G.match,inp=[noInput(),noInput()];inp[0]=G.ai[0]?G.ai[0].step(m):G.input.read();if(m.phase!=='fight'&&!G.ai[0])inp[0]=noInput();
  if(m.o.training){const t=G.trainMode;if(t==='blockt')inp[1].block=true;else if(t==='kämpft'){G.trainAI??=new AI(1,'leicht',7);inp[1]=G.trainAI.step(m)}else if(t==='greift an'){if(m.frame%150===0){inp[1].tech=['dollyo','ap','naeryo','yop'][m.frame/150%4|0]}const d=m.dist();inp[1].mx=d>1.85?1:d<1.5?-1:0}else if(m.dist()>3)inp[1].mx=1}
  else inp[1]=G.ai[1].step(m);
  G.prev=m.f.map(f=>({x:f.x,z:f.z,face:f.face}));m.step(inp);if(!G.prev)G.prev=m.f.map(f=>({x:f.x,z:f.z,face:f.face}));events(m)};
const tp=[V(),V()];
G.frame=(dt)=>{ // dt in Sekunden
  G.time+=dt;const m=G.match;let gdt=dt,al=1;if(G.replay&&m&&!G.paused)return playReplay(dt);
  if(G.repWait&&m&&!G.paused){G.repWait.t-=dt;if(G.repWait.t<0){const w=G.repWait;G.repWait=null;startReplay(w);if(G.replay)return playReplay(dt)}}
  if(m&&!G.paused){
    if(G.stop>0){G.stop-=dt*60;gdt=dt*.04}else{let sc=1;if(G.slow>0){G.slow-=dt;sc=G.slow>.3?.22:.22+(.3-G.slow)*2.6}G.scale+=(sc-G.scale)*Math.min(1,dt*14);gdt=dt*G.scale;G.acc+=gdt*60;let n=0;while(G.acc>=1&&n<5){G.acc--;G.logic();n++;if(G.stop>0||!G.match)break}if(n>=5)G.acc=0}
    al=clamp(G.acc,0,1)}
  else if(G.paused)gdt=0;
  const F=[0,1].map(i=>{const f=m?m.f[i]:G.pose[i];if(!m){const w=G.view?-Math.PI/2+(i?-.3:.3):(i?-Math.PI+.75:-.75);f.face+=(w-f.face)*Math.min(1,dt*5);return f}const p=G.prev?.[i]||f;let df=f.face-p.face;df-=Math.PI*2*Math.round(df/(Math.PI*2));return{...f,x:p.x+(f.x-p.x)*al,z:p.z+(f.z-p.z)*al,face:p.face+df*al,t:Math.max(0,f.t-1+al),hitHead:G.hitHead?.[i]}});
  if(gdt>0||!m)for(const i of[0,1]){const f=F[i],r=G.rigs[i],o={};
      if(!m)o.show='att';else if(m.phase==='intro'){const t=(m.pt-(m.o.introT-190))/60-.5;o.show=t<0?'att':t<1.7?'bow':null;o.showT=t}else if(m.phase==='rest'){if(!f.moving&&m.pt>60&&f.act==='idle')o.show='att'}else if(G.show[i]&&f.act!=='down'){G.showT[i]+=gdt;if(G.showT[i]>0){o.show=G.show[i];o.showT=G.showT[i];o.side=i?-1:1}}
      if(!o.show&&f.act==='attack'){const T0=TECH[f.tech],t=G.rigs[1-i],d=Math.hypot(F[1-i].x-f.x,F[1-i].z-f.z);if(d<T0.max+.22&&F[1-i].act!=='down'&&!(F[1-i].act==='lean'&&T0.level==='head'&&!f.landed)){(T0.level==='head'?t.headPoint(r.pos('chest'),tp[i]).setY(tp[i].y+(f.tech==='naeryo'?.06:0)):t.trunkPoint(r.pos('chest'),tp[i]));if(f.tech==='jirugi')o.fist=tp[i];else o.target=tp[i]}
        const p=f.t/f.wind;if(f.tech!=='jirugi'&&r.ends){fx.trail(i,r.ends[r.kick],p>.62&&f.t<f.wind+f.actv+3,i?[1,.55,.5]:[.5,.72,1])}}else fx.trail(i,r.pos('hips'),false,i?[1,.55,.5]:[.5,.72,1]);
      {const g=G.figs[i],e=g.ex;g.bl=(g.bl??2)-gdt;if(g.bl<-.13)g.bl=1.4+Math.random()*3.2;const to=(k,v,s)=>e[k]+=(v-e[k])*Math.min(1,gdt*s);const atk=f.act==='attack',T0=atk?TECH[f.tech]:null,ph=atk?f.t/f.wind:0;
        to('shout',atk&&ph>.55&&f.t<f.wind+f.actv+9&&(T0.pow>30||(g.yell??=Math.random())<.5)?1:o.show==='win'&&o.showT>.3?.75:0,atk?22:9);if(!atk)g.yell=undefined;to('pain',f.act==='stun'||f.act==='down'&&f.t<90?1:0,f.act==='stun'?30:7);to('focus',m&&m.phase==='fight'&&f.act!=='down'?.85:o.show==='win'?0:.35,4);
        e.blink=f.act==='down'&&f.t<150?1:g.bl<0?Math.sin(Math.min(1,-g.bl/.13)*Math.PI):0;g.face(e);if(!g.photo)o.look=m?G.rigs[1-i].pos('head'):G.view?cam.position:G.rigs[1-i].pos('head')}r.update(f,Math.max(gdt,1e-4),o);
      for(const s of'LR'){const u=r.feet[s],l=u.lift>.012||(r.cur&&u.air);if(u.was&&!l&&m){at(vx(i));S.step();if(Math.random()<.4)fx.dust(u.x,u.z)}u.was=l}}
  {let n=0;const put=(r)=>{for(const s of'LR'){const a=r.pos('foot'+s),b=r.pos('toe'+s);arena.blob(n++,(a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(-(b.z-a.z),b.x-a.x),Math.max(0,Math.min(a.y-.08,b.y-.02)),.2,.36,.62)}};put(G.rigs[0]);put(G.rigs[1]);for(const i of[0,1]){const h=G.rigs[i].pos('hips');arena.blob(n++,h.x,h.z,0,0,.95,.95,h.y<.5?.5:.26)}if(ref&&ref.fig.group.visible)put({pos:x=>ref.rig.pos(x)});else for(;n<8;)arena.blob(n++,0,0,0,9,.1,.1,0)}
  if(m&&gdt>0&&!m.o.training&&(G.recT=(G.recT||0)+gdt)>=.0155){G.recT=0;G.rec.push({t:G.time,s:[G.rigs[0].snap(),G.rigs[1].snap()],e:[{...G.figs[0].ex},{...G.figs[1].ex}]});if(G.rec.length>260)G.rec.shift()}
  // Schweiß: steigt mit Kampfdauer und Erschöpfung, sinkt nur langsam
  {const w=G.sw??=[0,0];for(const i of[0,1]){if(m&&gdt>0){const live=m.phase==='fight'||m.phase==='count',to=Math.min(1,(1-m.f[i].st/100)*.34+(G.work??=[0,0])[i]);if(live)G.work[i]=Math.min(.75,G.work[i]+gdt/230*(m.f[i].act==='attack'?2.4:1));w[i]+=(Math.max(to,w[i]*.9)-w[i])*Math.min(1,gdt*(to>w[i]?.16:.03))}const v=m?G.pinSweat??w[i]:0;G.figs[i].sweat(v,Math.min(1,v*1.15),G.time)}}
  if(ref)referee(F,gdt,m);
  {const a=arena.aid,on=m&&m.phase==='fight'&&!G.paused&&(m.o.training||G.cfg.aid)&&G.mode!=='demo';let op=0;if(on){const f=F[0],d=Math.hypot(F[1].x-f.x,F[1].z-f.z),T0=TECH.dollyo,rr=T0.max+T0.lunge*.85-.09;const ok=d<rr&&d>T0.min+.1;a.position.x=f.x;a.position.z=f.z;a.rotation.set(-Math.PI/2,f.face,0);a.scale.setScalar(rr);a.material.color.set(ok?0x7dffb0:0x9fc4ff);op=f.act==='idle'||f.act==='block'?(ok?.75:.3):.12}a.material.opacity+=(op-a.material.opacity)*Math.min(1,dt*9);a.visible=a.material.opacity>.01}
  arena.show=!m?.35:m.phase==='intro'||m.phase==='roundEnd'||m.phase==='matchEnd'?1:0;arena.update(gdt,G.time,cam);fx.update(gdt,cam);G.conf.update(gdt,G.time);camera(dt,F,m);
  if(m&&!G.paused)UI.live();if(m){const s=Math.max(0,Math.ceil(m.time/FPS));arena.board({n:[nm(0),nm(1)],p:[m.f[0].score,m.f[1].score],t:m.o.training?'':`${s/60|0}:${String(s%60).padStart(2,'0')}`,r:m.round,w:[m.f[0].rounds,m.f[1].rounds]})}else arena.board({})};
// Schiedsrichter: hält sich auf der kamerafernen Seite und gibt Zeichen
const refDo=(s)=>{if(ref){ref.show=s;ref.showT=0}};
function referee(F,dt,m){const[a,b]=F;let tx=0,tz=-1.75;if(m){const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,rx=Math.cos(ang),rz=-Math.sin(ang);const near=m.phase==='fight'?2.5:1.8;const sd=ref.sd??=1;tx=mx+rz*near+rx*sd*.75;tz=mz-rx*near+rz*sd*.75;const l=Math.hypot(tx,tz);if(l>4.6){tx*=4.6/l;tz*=4.6/l}}
  const vis=!!m&&!m.o.training;ref.fig.group.visible=vis;if(!vis){ref.x=tx;ref.z=tz;return}const dx=tx-ref.x,dz=tz-ref.z,d=Math.hypot(dx,dz);if(d>5){ref.x=tx;ref.z=tz;ref.rig.reset()}const v=ref.go?Math.min(1.9,d*2.2):0;if(d>.55)ref.go=true;if(d<.08)ref.go=false;const k=Math.min(1,dt*5);ref.vx+=((d>.01?dx/d*v:0)-ref.vx)*k;ref.vz+=((d>.01?dz/d*v:0)-ref.vz)*k;ref.x+=ref.vx*dt;ref.z+=ref.vz*dt;
  const w=Math.atan2(-((a.z+b.z)/2-ref.z),(a.x+b.x)/2-ref.x);let t=w-ref.face;t-=Math.PI*2*Math.round(t/(Math.PI*2));ref.face+=t*Math.min(1,dt*6);if(ref.show){ref.showT+=dt}
  if(dt>0)ref.rig.update(ref,dt,{show:ref.show||'att',showT:ref.showT,ref:true})}
const cp=V(),cl=V(),cv=V();let ang=0;
function camera(dt,F,m){const[a,b]=F;const mid=V((a.x+b.x)/2,0,(a.z+b.z)/2);const asp=cam.aspect;let lit=null;const close=(ci,u)=>{const f=F[ci],hd=G.rigs[ci].pos('head'),d2=-f.face+(ci?-1:1)*(.62-.22*u);pos.set(hd.x+Math.cos(d2)*(1.75-.18*u),hd.y-.08,hd.z+Math.sin(d2)*(1.75-.18*u));const bk=V(Math.cos(d2),0,Math.sin(d2)),rt=V(bk.z,0,-bk.x),of=(ci?1:-1)*.3*Math.min(1,asp/1.78);look.set(hd.x,hd.y-.17,hd.z).addScaledVector(rt,-of);pos.addScaledVector(rt,-of);k=30;lit=[V(hd.x,0,hd.z),rt.clone().multiplyScalar(ci?-1:1),bk]};let right,pos=V(),look=V(),fov=30,k=5;
  if(!m){const t=G.time;const v=G.view;right=V(1,0,0);if(v==='p0'||v==='p1'){const f=F[v==='p1'?1:0],h=G.rigs[f.i].pos('head');const d=-f.face+Math.sin(t*.6)*.6;pos.set(h.x+Math.cos(d)*1.35,h.y+.06,h.z+Math.sin(d)*1.35);const sx=.3*asp/1.78;look.set(h.x-Math.sin(d)*-sx*-1,h.y-.07,h.z-Math.cos(d)*sx*-1);pos.x+=look.x-h.x;pos.z+=look.z-h.z;pos.y-=.1}
    else if(v==='both'){pos.set(0,1.3,asp>1.9?4.3:5.4);look.set(0,asp>1.9?1.12:.98,0)}
    else{const s=Math.sin(t*.13)*.45;pos.set(-.9+Math.sin(s)*4.3,1.2+Math.sin(t*.21)*.15,Math.cos(s)*4.3);look.set(asp>1.1?-.95:0,1.08,0)}k=3}
  else{const A=Math.atan2(-(b.z-a.z),b.x-a.x);if(G.camA===null){G.camA=A;ang=A;G.snap=true}let d=A-ang;d-=Math.PI*2*Math.round(d/(Math.PI*2));ang+=d*Math.min(1,dt*3.2);right=V(Math.cos(ang),0,-Math.sin(ang));const back=V(-right.z,0,right.x);const sep=Math.hypot(b.x-a.x,b.z-a.z);
    let D=(2.15+Math.max(1.5,sep)*.92)*Math.max(1,1.62/asp)*(TD?1.42:1.2),h=1.22;if(G.punch>0){D*=1-.075*G.punch;G.punch=Math.max(0,G.punch-dt*2.6)}const hy=(G.rigs[0].pos('chest').y+G.rigs[1].pos('chest').y)/2;
    if(m.phase==='intro'){const c0=m.o.introT-190,ci=m.pt>=c0?2:m.pt<c0/2?0:1;if(ci!==G.cut){G.cut=ci;G.snap=true;$('hud').className=ci<2?'cine c'+ci:'';if(ci<2)msg(nm(ci),ci?`${G.opp?G.opp.text+'\n':''}Stil: ${G.ai[1]?.st.name||''}`:G.opp?`Gürtel: ${BELTS[G.myBelt()].name}`:'in Blau',true);else msg('Kyeong-rye','Verbeugung')}
      const t=clamp((m.pt-c0)/190,0,1),e=t*t*(3-2*t);const r2=right.clone().multiplyScalar(-1.7*(1-e));pos.copy(mid).addScaledVector(back,D*(1.5-.5*e)).add(r2);pos.y=h+1.1*(1-e);
      if(ci<2)close(ci,(m.pt-ci*c0/2)/(c0/2))}
    else if(m.phase==='rest'&&m.pt>120&&m.pt<m.o.rest*FPS-30){const L=(m.o.rest*FPS-150)/2,ci=m.pt<120+L?0:1;if(ci!==G.cut){G.cut=ci;G.snap=true;$('hud').className='cine c'+ci;if(!ci)UI.coach();else{const f=m.f[1];msg(nm(1),`${m.log.at(-1).score[1]} Punkte in Runde ${m.round}`,true)}}close(ci,(m.pt-120-ci*L)/L)}
    else if(G.show[0]&&G.showT[0]>.2){const w=m.roundWinner,f=F[w],s=clamp((G.showT[0]-.2)/1.2,0,1);const d2=-ang+Math.PI/2+(w?.5:-.5);pos.set(f.x+Math.cos(d2)*3.5,1.05,f.z+Math.sin(d2)*3.5);{const o=m.phase==='matchEnd'?1.05:0;look.set(f.x-Math.sin(d2)*o,1.22,f.z+Math.cos(d2)*o)}k=2.4}
    else{pos.copy(mid).addScaledVector(back,D);pos.y=h}
    if(!look.lengthSq()){look.copy(mid);look.y=(TD?.5:m.o.training?.56:.47)+hy*.36;const sh=TD?.52:m.o.training?-.55:0;look.addScaledVector(right,sh);pos.addScaledVector(right,sh)}
    if(G.camHit>0){G.camHit-=dt;const s=Math.min(1,G.camHit*2);pos.lerp(mid.clone().addScaledVector(back,D*.68).addScaledVector(right,.5).setY(.85),s);k=9}
    lit?arena.light(...lit):arena.light(mid,right,back)}
  if(!m)arena.light(mid,right,V(0,0,1));
  const f=Math.min(1,dt*k);if(G.snap||!cp.lengthSq()){cp.copy(pos);cl.copy(look);G.snap=false}cp.lerp(pos,f);cl.lerp(look,Math.min(1,dt*k*1.3));
  cam.position.copy(cp);if(G.shake>0&&G.cfg.shake){const s=G.shake*.028,t=G.time*60;cam.position.x+=Math.sin(t*1.9)*s;cam.position.y+=Math.sin(t*2.7+1)*s;G.shake=Math.max(0,G.shake-dt*3.6)}else G.shake=0;cam.lookAt(cl);const near=lit||(!m&&G.view&&G.view!=='both');G.focus=cl.distanceTo(cam.position)+(near?.3:1.1);G.dof=near?.95:.55}
const TD=touchDev();let last=0,ft=16,fc=0;
function loop(t){requestAnimationFrame(loop);const raw=t-last,dt=Math.min(.05,raw/1000||.016);last=t;if(document.hidden)return;G.frame(dt);G.draw();
  // Auflösung automatisch anpassen, wenn das Gerät nicht mitkommt
  if(raw>90||!document.hasFocus()){fc=0;ft=16;return}ft+=(raw-ft)*.04;if(++fc>120){fc=0;if(G.cfg.quality==='auto'){const r=G.res||1;if(ft>21&&r>.55){G.res=r*.85;size()}else if(ft>24&&post){post=G.post=null}else if(ft>24&&!G.noCloth){G.noCloth=true;G.figs.forEach(f=>f.cloth?.off())}else if(ft<14&&r<1){G.res=Math.min(1,r*1.08);size()}}G.fps=Math.round(1000/ft)}}
G.pause=b=>{if(!G.match||G.match.phase==='matchEnd')return;G.paused=b;G.input.on=!b;G.input.clear();if(b)UI.pause();else UI.close()};
addEventListener('visibilitychange',()=>{suspend(document.hidden);if(document.hidden&&G.match&&!G.paused)G.pause(true)});
addEventListener('keydown',e=>{if(e.code==='Escape'){if(G.match)G.pause(!G.paused);else UI.back?.()}});
$('pauseB').onclick=()=>G.pause(true);
const skip=()=>{const m=G.match;if(G.replay){G.endReplay();return}if(m&&m.phase==='intro'&&m.pt>12&&!G.paused)m.pt=Math.max(m.pt,m.pt<m.o.introT-190?m.o.introT-190:m.o.introT-20);else if(m&&m.phase==='rest'&&m.pt>170&&!G.paused)m.pt=m.o.rest*FPS};
addEventListener('pointerdown',e=>{if(e.target.id==='gl'||e.target.closest?.('#touch'))skip();const f=!G.au;initAudio();setVolume(G.cfg.vol);if(f){G.au=true;crowdLevel(.03);if(G.mode==='menu'&&G.cfg.music)music(true)}},{capture:true});
addEventListener('keydown',e=>{if(!e.repeat&&e.code!=='Escape'&&G.input?.on)skip();if(!G.au){G.au=true;initAudio();setVolume(G.cfg.vol);if(G.mode==='menu'&&G.cfg.music)music(true)}},{capture:true});
(async()=>{try{G.input=new Input();await setup();load(85,'Licht an …');await tick();UI.init(G);R.compile(scene,cam);G.frame(.016);G.draw();load(100,'Bereit');$('load').style.opacity=0;setTimeout(()=>$('load').remove(),500);if(!q.has('test'))requestAnimationFrame(loop);UI.main();G.ready=true;if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){console.error(e);load(100,'Das Spiel konnte nicht starten: '+e.message+' – Unterstützt dein Browser WebGL 2?')}})();
