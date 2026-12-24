// Kampfregeln. Reine Logik ohne Grafik, 60 Schritte pro Sekunde.
export const FPS=60, RING=4.0; // Achteck: 8 m breit
// w=Ausholen, a=Treffer, r=Zurücknehmen (in 1/60 s); reach=Abstand Körpermitte zu Körpermitte
export const TECH={
  ap:     {name:'Ap Chagi',    de:'Vorwärtstritt',      w:20,a:4,r:23,lunge:0.38,min:.45,max:1.3,lat:.30,level:'body',pts:2,cost:11, stun:17,push:.32,pow:18,leg:'rear'},
  dollyo: {name:'Dollyo Chagi',de:'Halbkreistritt',     w:23,a:4,r:19,lunge:0.46,min:.55,max:1.42,lat:.55,level:'body',pts:2,cost:14,stun:19,push:.28,pow:24,leg:'rear'},
  dollyoH:{name:'Dollyo Chagi (Kopf)',de:'Halbkreistritt zum Kopf',w:23,a:4,r:24,lunge:0.38,min:.6,max:1.32,lat:.5,level:'head',pts:3,cost:16,stun:30,push:.3,pow:34,leg:'rear'},
  yop:    {name:'Yop Chagi',   de:'Seitwärtstritt',     w:17,a:5,r:26,lunge:0.26,min:.7,max:1.5, lat:.26,level:'body',pts:2,cost:16,stun:18,push:.75,pow:22,leg:'front'},
  naeryo: {name:'Naeryo Chagi',de:'Abwärtstritt',       w:27,a:6,r:29,lunge:0.42,min:.4,max:1.24,lat:.34,level:'head',pts:3,cost:16,stun:30,push:.12,pow:36,leg:'rear',breaks:true},
  dwit:   {name:'Dwit Chagi',  de:'Rückwärtstritt',     w:32,a:4,r:34,lunge:0.52,min:.55,max:1.5,lat:0.26,level:'body',pts:4,cost:25,stun:28,push:.8,pow:40,leg:'rear',spin:true},
  huryeo: {name:'Dwit Huryeo Chagi',de:'Gedrehter Hakentritt',w:33,a:5,r:36,lunge:0.4,min:.6,max:1.42,lat:.75,level:'head',pts:6,cost:25,stun:40,push:.35,pow:62,leg:'rear',spin:true},
  jirugi: {name:'Momtong Jirugi',de:'Fauststoß zum Körper',w:12,a:3,r:17,lunge:0.26,min:.3,max:.98,lat:.28,level:'body',pts:1,cost:5,stun:12,push:.22,pow:10,leg:'fist'},
};
export const TECHS=Object.keys(TECH);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const noInput=()=>({mx:0,mz:0,block:false,dodge:false,feint:false,tech:null});
function fighter(i){return{i,x:i?1.15:-1.15,z:0,face:i?Math.PI:0,front:'L',vx:0,vz:0,st:100,score:0,gj:0,rounds:0,act:'idle',tech:null,t:0,dur:0,wind:0,actv:0,rec:0,aim:0,landed:false,weak:false,counter:0,isCounter:false,stale:{},buf:null,bufT:0,side:0,block:0,lastAtk:0,downs:0,moving:0,noStep:0,
  stats:{turn:0,head:0,trunk:0,punch:0,hits:0,thrown:0,landed:0,blocked:0,by:{}}}}
export class Match{
  constructor(o={}){this.o={roundTime:60,rest:8,gap:15,training:false,...o};this.r=rng(o.seed??Date.now());this.f=[fighter(0),fighter(1)];this.f.forEach((f,i)=>f.mod={tempo:0,ausdauer:0,technik:0,...o.mods?.[i]});this.round=1;this.time=this.o.roundTime*FPS;this.phase='intro';this.pt=0;this.ev=[];this.frame=0;this.idle=0;this.winner=null;this.log=[]}
  emit(type,d={}){this.ev.push({type,frame:this.frame,...d})}
  takeEvents(){const e=this.ev;this.ev=[];return e}
  dist(){const[a,b]=this.f;return Math.hypot(a.x-b.x,a.z-b.z)}
  // Startmarken liegen auf der Linie, auf der beide gerade stehen. So muss niemand am Gegner vorbeilaufen
  set(p){if(p==='break'||p==='count'||p==='roundEnd'){const[a,b]=this.f,d=Math.hypot(b.x-a.x,b.z-a.z);this.ax=d>.1?[(b.x-a.x)/d,(b.z-a.z)/d]:[1,0]}this.phase=p;this.pt=0;this.emit('phase',{phase:p})}
  resetPositions(){this.f.forEach((f,i)=>{const q=i?1.15:-1.15,[ax,az]=this.ax||[1,0];f.x=ax*q;f.z=az*q;f.face=Math.atan2(az*(i?1:-1),ax*(i?-1:1));f.vx=f.vz=0;f.act='idle';f.t=0;f.buf=null;f.counter=0;f.block=0});this.emit('reset')}
  // Nach einer Unterbrechung gehen beide zu ihrer Startmarke zurück. true, sobald sie stehen
  home(){let ok=true;for(const f of this.f){if(f.act==='down'||f.act==='getup'){ok=false;continue}if(f.act!=='idle'){this.advance(f,noInput(),this.f[1-f.i]);ok=false;continue}
      const q=f.i?1.15:-1.15,dx=this.ax[0]*q-f.x,dz=this.ax[1]*q-f.z,d=Math.hypot(dx,dz),v=Math.min(1.7,d*3.2);f.vx+=((d>.02?dx/d*v:0)-f.vx)*.15;f.vz+=((d>.02?dz/d*v:0)-f.vz)*.15;f.x+=f.vx/FPS;f.z+=f.vz/FPS;f.moving=d>.1?1:0;f.st=Math.min(100,f.st+.12);
      const o=this.f[1-f.i],w=Math.atan2(-(o.z-f.z),o.x-f.x);let t=w-f.face;t-=Math.PI*2*Math.round(t/(Math.PI*2));f.face+=Math.max(-.12,Math.min(.12,t));if(d>.06)ok=false}return ok}
  step(inp){
    this.frame++;this.pt++;const [a,b]=this.f;
    switch(this.phase){
      case'intro':if(this.pt>=(this.o.introT??150)){this.set('ready')}break;
      case'ready':if(this.pt>=55){this.set('fight');this.idle=0}break;
      case'fight':this.fight(inp);break;
      case'break':if(this.pt<40)this.f.forEach(f=>this.advance(f,noInput(),this.f[1-f.i]));else if((this.home()&&this.pt>95)||this.pt>330){this.resetPositions();this.set('ready')}break;
      case'count':this.f.forEach(f=>{if(f.act==='getup'&&f.t>=f.dur){this.begin(f,'idle',0)}else if(f.act!=='down'&&f.act!=='getup'){if(this.pt<235)this.advance(f,noInput(),this.f[1-f.i])}else{f.t++;if(f.act==='down'&&f.t>150){f.act='getup';f.t=0;f.dur=70}}});if(this.pt>=235&&(this.home()||this.pt>520)){this.f.forEach(f=>{f.st=Math.max(f.st,45)});this.resetPositions();this.set('ready')}break;
      case'roundEnd':this.f.forEach(f=>{if(f.act!=='down')this.advance(f,noInput(),this.f[1-f.i])});if(this.pt>=150){if(this.f[this.roundWinner].rounds>=2){this.winner=this.roundWinner;this.set('matchEnd')}else this.set('rest')}break;
      case'rest':this.f.forEach(f=>{if(f.act==='down'){f.act='getup';f.t=0;f.dur=70}else if(f.act==='getup'&&++f.t>=f.dur)this.begin(f,'idle',0)});this.home();if(this.pt>=this.o.rest*FPS){this.round++;this.time=this.o.roundTime*FPS;this.f.forEach(f=>{f.score=0;f.gj=0;f.st=Math.min(100,f.st+60);f.stats={...f.stats,turn:0,head:0,trunk:0,punch:0,hits:0};f.downs=0;f.lastAtk=this.frame});this.resetPositions();this.set('ready')}break;
      case'matchEnd':break;
    }
  }
  fight(inp){
    const [a,b]=this.f;
    if(!this.o.training){this.time--;this.kampf=(this.kampf||0)+1}
    // Reihenfolge abwechselnd, damit niemand bevorzugt wird
    const ord=this.frame&1?[a,b]:[b,a];
    for(const f of ord)this.advance(f,inp[f.i]||noInput(),this.f[1-f.i]);
    const hits=[];for(const f of ord){const h=this.check(f,this.f[1-f.i]);if(h)hits.push(h)}
    for(const h of hits)this.apply(h);
    this.separate();
    if(this.phase!=='fight')return;
    if(!this.o.training){
      // Mattengrenze
      for(const f of ord){const c=Math.max(Math.abs(f.x),Math.abs(f.z),(Math.abs(f.x)+Math.abs(f.z))/Math.SQRT2);if(c>RING&&f.act!=='down'){this.penal(f,'Matte verlassen',1);if(this.phase==='fight')this.set('break');return}}
      // Passivität
      this.idle++;if(this.idle===7*FPS)this.emit('warn');if(this.idle>=10*FPS){const p=a.lastAtk===b.lastAtk?(a.stats.thrown<=b.stats.thrown?a:b):a.lastAtk<b.lastAtk?a:b;this.idle=0;this.penal(p,'Passivität',this.time<=10*FPS?2:1);if(this.phase==='fight')this.set('break');return}
      if(this.time<=0)return this.endRound('Nach Punkten');
      if(Math.abs(a.score-b.score)>=this.o.gap)return this.endRound('Punktabstand');
    }
  }
  penal(f,why,pts){f.gj++;const o=this.f[1-f.i];o.score+=pts;this.emit('gamjeom',{who:f.i,why,pts});if(f.gj>=5)this.endRound('5 Gam-jeom',o.i);else if(Math.abs(o.score-f.score)>=this.o.gap)this.endRound('Punktabstand')}
  endRound(why,w){
    const[a,b]=this.f;if(w===undefined){if(a.score!==b.score)w=a.score>b.score?0:1;else{ // Reihenfolge nach Artikel 15.5: Drehtechniken, dann Kopf, Körper, Faust, Gam-jeom, Treffer
      for(const k of['turn','head','trunk','punch']){const d=a.stats[k]-b.stats[k];if(d){w=d>0?0:1;break}}
      if(w===undefined&&a.gj!==b.gj)w=a.gj<b.gj?0:1;if(w===undefined&&a.stats.hits!==b.stats.hits)w=a.stats.hits>b.stats.hits?0:1;
      if(w===undefined)w=a.st+this.r()*.01>=b.st?0:1;why+=' (Gleichstand, Überlegenheit)'}}
    this.roundWinner=w;this.f[w].rounds++;this.log.push({round:this.round,score:[a.score,b.score],w,why});this.emit('round',{w,why,match:this.f[w].rounds>=2});this.set('roundEnd')}
  can(f){return f.act==='idle'||f.act==='block'}
  begin(f,act,dur){f.act=act;f.t=0;f.dur=dur;f.buf=null}
  attack(f,o,k){
    const T=TECH[k],s=f.stale[k]||0;f.weak=f.st<T.cost*.8;const mul=(f.weak?1.3:f.st<30?1.12:1)*(1+.14*Math.min(s,3));
    f.isCounter=f.counter>0;f.act='attack';f.tech=k;f.t=0;f.wind=Math.max(8,Math.round(T.w*mul*(f.isCounter?.74:1)*(1-.012*f.mod.tempo)));f.actv=T.a;f.rec=Math.round(T.r*(f.weak?1.25:1));f.dur=f.wind+f.actv+f.rec;f.landed=false;f.clean=false;f.combo=0;f.buf=null;f.counter=0;
    const cost=T.cost*(1+.3*Math.min(s,4))*(f.isCounter?.5:1)*(1-.018*f.mod.ausdauer);f.st=Math.max(0,f.st-cost);for(const q in f.stale)f.stale[q]=Math.max(0,f.stale[q]-.5);f.stale[k]=s+1;
    f.aim=Math.atan2(-(o.z-f.z),o.x-f.x);f.lastAtk=this.frame;f.stats.thrown++;(f.stats.by[k]??={n:0,hit:0,pts:0}).n++;this.idle=0;
    // Mitte des Schwungs: so weit nach vorn, dass der Tritt passt (nie durch den Gegner)
    const d=Math.hypot(o.x-f.x,o.z-f.z);f.lunge=clamp(d-T.min-(T.max-T.min)*.62,-.08,T.lunge);
    this.emit('attack',{who:f.i,tech:k,counter:f.isCounter,weak:f.weak})}
  advance(f,inp,o){
    const fwd=()=>[Math.cos(f.face),-Math.sin(f.face)];
    if(f.counter>0)f.counter--;for(const k in f.stale)f.stale[k]=Math.max(0,f.stale[k]-1/110);
    // Ausdauer
    const rate=f.act==='idle'?(f.moving?.10:.165)*(1+.03*f.mod.ausdauer):f.act==='block'?-.075:.02;f.st=clamp(f.st+rate,0,this.o.training?100:100);if(this.o.training&&f.st<60)f.st=100;
    // Drehung zum Gegner
    const want=Math.atan2(-(o.z-f.z),o.x-f.x);let turn=((want-f.face+Math.PI*3)%(Math.PI*2))-Math.PI;
    const free=f.act==='attack'?(f.t<f.wind*.6?.10:0):f.act==='down'?0:.2;f.face+=clamp(turn,-free,free);
    if(f.act==='attack'&&f.t<f.wind*.6)f.aim=f.face;
    if(inp.tech||inp.feint||inp.dodge){f.buf=inp.tech||(inp.feint?'feint':'dodge');f.bufT=9;f.bufD=[inp.mx,inp.mz]}else if(f.bufT>0&&--f.bufT===0)f.buf=null;
    const [cx,cz]=fwd();let tvx=0,tvz=0,acc=.22;f.moving=0;
    if(this.can(f)){
      if(f.buf){const b=f.buf;f.buf=null;
        if(b==='feint'){if(f.st>4){f.st-=4;this.begin(f,'feint',20);this.emit('feint',{who:f.i})}}
        else if(b==='dodge'){const[dx,dz]=f.bufD;if(f.st>5){f.st-=5;if(dz){this.begin(f,'side',18);f.side=dz}else if(dx<0)this.begin(f,'hop',19);else this.begin(f,'lean',26);this.emit('dodge',{who:f.i,kind:f.act})}}
        else this.attack(f,o,b)}
      else if(inp.block&&f.st>1){if(f.act!=='block'){this.begin(f,'block',1e9)}f.block=Math.min(20,f.block+1)}
      else if(f.act==='block')this.begin(f,'idle',0);
      if(f.act!=='block')f.block=0;
      if(this.can(f)){const sp=(f.act==='block'?.45:1)*(f.st<25?.8:1)*(1+.01*f.mod.tempo);const v=inp.mx>0?1.9:inp.mx<0?-1.65:0;tvx=(cx*v-cz*inp.mz*1.15)*sp;tvz=(cz*v+cx*inp.mz*1.15)*sp;f.moving=inp.mx||inp.mz?1:0}
    }else{
      f.t++;
      switch(f.act){
        case'attack':{const T=TECH[f.tech];if(f.t<=f.wind){const k=f.t/f.wind,v=f.lunge/(f.wind/FPS)*(k<.25?0:k<.9?1.45:.6);const ax=Math.cos(f.aim),az=-Math.sin(f.aim);tvx=ax*v;tvz=az*v;acc=.5}
          if(f.t===f.wind)this.emit('swing',{who:f.i,tech:f.tech});
          if(f.t===f.wind+f.actv&&!f.landed){f.rec+=5;f.dur+=5;f.st=Math.max(0,f.st-3);this.emit('whiff',{who:f.i,tech:f.tech});
            // Konterfenster für den Gegner, wenn der Angriff knapp vorbeiging
            const d=Math.hypot(o.x-f.x,o.z-f.z);if(d<2.1&&['lean','side','hop','idle'].includes(o.act)&&(o.act!=='idle'||d<1.75)){if(o.act!=='idle'){o.counter=38;this.emit('evade',{who:o.i})}}}
          if(T.leg==='rear'&&f.t===f.wind+f.actv+Math.round(f.rec*.45)&&f.tech!=='huryeo'){f.front=f.front==='L'?'R':'L'}
          // Kombination: Nach einem sauberen Treffer darf eine andere Technik früher folgen
          if(f.clean&&f.buf&&TECH[f.buf]&&f.buf!==f.tech&&f.t>f.wind+f.actv+f.rec*.62){const c=(f.combo||1)+1;this.attack(f,o,f.buf);f.combo=c;this.emit('combo',{who:f.i,n:c});break}
          if(f.t>=f.dur){f.combo=0;this.begin(f,'idle',0)}break}
        case'feint':if(f.t===7)this.emit('swing',{who:f.i,tech:'feint'});if(f.t>=9&&f.buf&&f.buf!=='feint'&&f.buf!=='dodge')this.attack(f,o,f.buf);else if(f.t>=f.dur)this.begin(f,'idle',0);break;
        case'hop':{const v=f.t<13?-3.5:-.4;tvx=cx*v;tvz=cz*v;acc=.4;if(f.t>=f.dur)this.begin(f,'idle',0);break}
        case'side':{const v=f.t<13?3.1:.3;tvx=-cz*f.side*v;tvz=cx*f.side*v;acc=.45;if(f.t>=f.dur)this.begin(f,'idle',0);break}
        case'lean':{const v=f.t<8?-.9:0;tvx=cx*v;tvz=cz*v;if(f.t>=f.dur)this.begin(f,'idle',0);break}
        case'blockstun':case'stun':acc=.12;if(f.t>=f.dur)this.begin(f,'idle',0);break;
        case'down':acc=.1;break;
        case'getup':if(f.t>=f.dur)this.begin(f,'idle',0);break;
      }}
    f.vx+=(tvx-f.vx)*acc;f.vz+=(tvz-f.vz)*acc;f.x+=f.vx/FPS;f.z+=f.vz/FPS;
    if(this.o.training){const c=Math.hypot(f.x,f.z);if(c>3.4){f.x*=3.4/c;f.z*=3.4/c}}
  }
  separate(){const[a,b]=this.f;let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1e-3;const m=.8;if(d<m){const p=(m-d)/2;dx/=d;dz/=d;a.x-=dx*p;a.z-=dz*p;b.x+=dx*p;b.z+=dz*p}}
  check(f,o){
    if(f.act!=='attack'||f.landed||f.t<=f.wind||f.t>f.wind+f.actv||o.act==='down'||o.act==='getup')return null;
    const T=TECH[f.tech],dx=o.x-f.x,dz=o.z-f.z,ax=Math.cos(f.aim),az=-Math.sin(f.aim),along=dx*ax+dz*az,lat=Math.abs(-dx*az+dz*ax);
    if(along<T.min||along>T.max||lat>T.lat)return null;
    if(o.act==='lean'&&o.t>=3&&o.t<=21&&T.level==='head')return null;
    if(o.act==='lean'&&o.t>=3&&o.t<=21&&along>T.max-.16)return null;
    f.landed=true;
    if(o.act==='block'&&o.block>=4&&!T.breaks)return{f,o,T,key:f.tech,blocked:true};
    // Nur saubere Treffer zählen: zu weit weg oder zu nah streift der Fuß bloß
    const g=.09-.005*f.mod.technik;if(f.weak||along>T.max-g||along<T.min+g+.01)return{f,o,T,key:f.tech,weak:true,graze:!f.weak};
    const ch=(o.act==='attack'&&o.t<=o.wind+o.actv)||o.act==='feint';return{f,o,T,key:f.tech,ch,broken:o.act==='block'};
  }
  apply({f,o,T,key,blocked,weak,graze,ch,broken}){
    const ax=Math.cos(f.aim),az=-Math.sin(f.aim);
    const kb=(m)=>{o.vx+=ax*m*6.2;o.vz+=az*m*6.2};
    if(blocked){o.st=Math.max(0,o.st-(T.spin?14:5));kb(T.push*.55);const perfect=o.block<=9;o.act='blockstun';o.t=0;o.dur=perfect?4:T.spin?17:8;o.counter=(perfect?46:T.spin?26:34)+Math.round(1.5*o.mod.technik);if(perfect){o.st=Math.min(100,o.st+(T.spin?18:11));f.rec+=5;f.dur+=5}o.stats.blocked++;if(!T.spin){f.rec+=4;f.dur+=4}this.emit('block',{who:o.i,by:f.i,tech:key,perfect});return}
    if(weak){kb(.1);o.act='stun';o.t=0;o.dur=7;this.emit('weakhit',{who:f.i,tech:key,graze});return}
    f.clean=true;f.score+=T.pts;f.stats.landed++;f.stats.hits++;const by=f.stats.by[key];by.hit++;by.pts+=T.pts;
    if(T.spin)f.stats.turn+=T.pts;if(T.level==='head')f.stats.head+=T.pts;else if(key==='jirugi')f.stats.punch+=T.pts;else f.stats.trunk+=T.pts;
    kb(T.push*(ch?1.25:1));o.st=Math.max(0,o.st-T.pow*.28);
    const down=T.level==='head'&&!this.o.training&&(T.pow+(ch?14:0)+(f.isCounter?8:0))>o.st+41;
    o.tech=null;o.buf=null;o.counter=0;
    const gap=Math.abs(this.f[0].score-this.f[1].score)>=this.o.gap;const final=!this.o.training&&gap&&f.score>o.score&&f.rounds===1;
    this.emit('hit',{who:f.i,on:o.i,tech:key,pts:T.pts,level:T.level,counter:f.isCounter,interrupt:ch,broken,down,final,power:T.pow,spin:!!T.spin});
    if(down){o.act='down';o.t=0;o.dur=1e9;o.downs++;if(!gap){this.set('count')}}else{o.act='stun';o.t=0;o.dur=T.stun+(ch?6:0)}
  }
}
