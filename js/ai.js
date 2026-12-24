// Computergegner. Er sieht nur, was ein Mensch sehen könnte (Position, Haltung), und zwar verzögert.
// Tastendrücke oder geplante Aktionen des Spielers kennt er nicht.
import {TECH,FPS,RING,noInput,rng} from './combat.js';
export const LEVELS={
  leicht:{name:'Leicht',react:33,jit:11,think:32,defend:.14,counter:0.05,aggr:0.104,err:.46,spin:.04,feint:.02,range:.26,save:18,calm:115,combo:.05},
  mittel:{name:'Mittel',react:28,jit:9,think:22,defend:0.39,counter:0.19,aggr:0.150,err:.29,spin:.07,feint:.06,range:.18,save:34,calm:117,combo:.15},
  schwer:{name:'Schwer',react:19,jit:6,think:11,defend:0.74,counter:0.50,aggr:0.23,err:.08,spin:.13,feint:.14,range:.07,save:42,calm:60,combo:.38},
};
// Kampfstil: wird je Kampf ausgelost, damit sich der Gegner nicht immer gleich anfühlt
export const STYLES={
  allround:{name:'Allrounder',a:1,c:1,d:0,w:{}},
  druck:{name:'Angreifer',a:1.35,c:.8,d:-.1,w:{dollyo:1.3,ap:1.3,jirugi:1.6}},
  konter:{name:'Konterkämpfer',a:.68,c:1.35,d:.12,w:{yop:1.4,dwit:1.6}},
  technik:{name:'Techniker',a:.95,c:1,d:.06,w:{dollyoH:1.6,naeryo:1.6,huryeo:2,dwit:1.2,ap:.6}},
};
// Antwort auf denselben geraden Tritt immer wieder: ab dem wievielten in Folge, wie oft er nachsetzt, Anteil Naeryo Chagi (durchbricht den Block)
const SERIE={ab:5,ap:[.8,.22],yop:[.35,.02]};
export class AI{
  constructor(i,level='mittel',seed=1,style,o={}){this.i=i;this.L={...(typeof level==='string'?LEVELS[level]:level)};{const k=Object.keys(STYLES);this.st=STYLES[style]||STYLES[k[Math.floor(rng(seed*31+7)()*k.length)]];this.L.aggr*=this.st.a;this.L.counter*=this.st.c}// Lernfähigkeit 0–1: „Leicht“ lernt fast nichts, „Schwer“ schnell
    this.kl=Math.max(0,Math.min(1,(this.L.defend-.2)/.55));this.r=rng(seed*7919+13);this.mem=[];this.think=0;this.plan=null;this.hold=0;this.mx=0;this.mz=0;this.seen=null;this.resp=null;this.habits={...o.habits};this.tr=o.trait||'';if(this.tr==='finten')this.L.feint=Math.min(.6,this.L.feint*2.6+.12);if(this.tr==='kopf')this.st={...this.st,w:{...this.st.w,dollyoH:(this.st.w.dollyoH||1)*2.2,naeryo:(this.st.w.naeryo||1)*1.8}};if(this.tr==='dreh')this.L.spin*=1.9;if(this.tr==='schnell')this.L.think*=.8;this.style={dist:1.85+this.r()*.15+this.st.d};this.style2=this.r()}
  // Lieblingstritt des Spielers: Anteil an allem, was der Gegner bisher von ihm gesehen hat
  read(){let s=0,b=null;for(const k in this.habits){s+=this.habits[k];if(!b||this.habits[k]>this.habits[b])b=k}const n=this.kl>.3?3.4:5;return s>=n?{k:b,p:this.habits[b]/s}:null}
  // Kennt er diesen Tritt schon gut?
  gewohnt(k){const h=this.kl>.2&&this.read();return !!h&&h.k===k&&h.p>.42}
  // Passende Abwehr je Tritt: gerade Tritte seitlich umgehen, runde blocken oder weit raus, Kopftritte unterlaufen
  antwort(k,x){const T=TECH[k];return T.breaks?(x<.6?'hop':'side'):T.level==='head'?(T.spin?(x<.6?'lean':'hop'):x<.7?'lean':'block'):T.lat<.35?(x<.55?'side':x<.85?'block':'hop'):x<.62?'block':'hop'}
  // Was man von außen sieht: Bewegungsart ohne genaue Technik, erst ab der halben Ausholbewegung erkennbar
  observe(m){const o=m.f[1-this.i];let look='idle';if(o.act==='attack'){const k=o.t/o.wind;look=o.t>o.wind+o.actv?'recover':k<.3?'start':o.tech}else if(o.act==='feint')look=o.t<16?'start':'recover';else look=o.act;
    this.mem.push({x:o.x,z:o.z,look,id:o.lastAtk,vx:o.vx,vz:o.vz});if(this.mem.length>60)this.mem.shift()}
  view(d){return this.mem[Math.max(0,this.mem.length-1-d)]||this.mem[0]}
  step(m){
    this.uhr=(this.uhr||0)+1;this.observe(m);const L=this.L,r=this.r,me=m.f[this.i],inp=noInput();
    this.delay??=L.react;const v=this.view(Math.round(this.delay));if(!v)return inp;
    const px=v.x+v.vx*this.delay/FPS*.6,pz=v.z+v.vz*this.delay/FPS*.6;const d=Math.hypot(px-me.x,pz-me.z)+this.errD||0;
    // --- Abwehr: genau eine Entscheidung pro gesehenem Angriff
    if(v.look!==this.lastLook){this.delay=Math.max(8,L.react+(r()-.5)*2*L.jit);
      // Wer weiß, was kommt, reagiert schneller: Bei einem Lieblingstritt sinkt die Reaktionszeit, aber nie unter 12 Bilder (0,2 s)
      if(this.kl>.2){const h=this.read();if(h&&h.p>.42)this.delay=Math.max(12,this.delay*(1-0.42*Math.min(1,.4+this.kl)*(h.p-.25)))}
      const T=TECH[v.look];
      // Wie oft kam derselbe Tritt direkt hintereinander? Schon ein anderer Tritt dazwischen setzt das zurück
      if(T&&this.zid!==v.id){this.zid=v.id;this.serie=v.look===this.zuletzt?(this.serie||0)+1:1;this.zuletzt=v.look;this.warte=false}
      if(T&&this.answered!==v.id&&d<T.max+.55){this.answered=v.id;{const u=this.uhr-(this.uhr0??this.uhr-70);this.uhr0=this.uhr;if(u<240)this.takt=(this.takt||70)*.7+u*.3}for(const k in this.habits)this.habits[k]*=1-.10*this.kl;this.habits[v.look]=(this.habits[v.look]||0)+1;
        const p=L.defend+Math.min(.32,.05*Math.max(0,(this.habits[v.look]||0)-2));if(r()<p){const x=r();let a;
          if(r()<L.err)a=x<.5?'block':'lean';else if(T.breaks)a=x<.55?'hop':x<.85?'side':'lean';else if(T.level==='head')a=x<.4?'lean':x<.75?'block':'hop';else if(T.spin)a=x<.45?'side':x<.8?'hop':'block';else if(this.gewohnt(v.look))a=this.antwort(v.look,x);else a=x<.45?'block':x<.7?'hop':'side';this.resp={a,t:0}}}
      else if(v.look==='start'&&d<1.9){const h=this.read();
        // Wer immer dasselbe tritt, wird durchschaut: die passende Abwehr kommt schon beim Ausholen
        if(h&&h.p>.42&&r()<L.defend*(h.p-.25)*(1.7+.9*this.kl)){const T=TECH[h.k];this.lesen=h.k;this.resp={a:this.kl>.3?this.antwort(h.k,r()):T.breaks?'hop':T.level==='head'?'lean':'block',t:0};this.answered=v.id;this.habits[h.k]*=.97}
        else if(r()<L.defend*.3)this.resp={a:'block',t:0}}
      else if(v.look==='recover'&&d<1.95&&r()<L.counter*.5&&this.punished!==v.id){this.punished=v.id;this.plan={k:this.pick(me,d,true)}}
      this.lastLook=v.look}
    if(this.resp){const q=this.resp;q.t++;if(q.a==='block'){inp.block=true;if(q.t>20)this.resp=null}else{inp.dodge=true;inp.mx=q.a==='hop'?-1:0;inp.mz=q.a==='side'?(r()<.5?1:-1):0;this.resp=null}
      if(me.counter>0&&me.act!=='blockstun'&&r()<L.counter*.3){this.resp=null;inp.block=false;this.plan={k:this.pick(me,d,true)}}
      if(this.resp||inp.dodge)return inp}
    if(me.counter>4&&!this.plan&&this.cdone!==me.lastAtk+v.id*1e6){this.cdone=me.lastAtk+v.id*1e6;if(r()<L.counter)this.plan={k:this.pick(me,d,true)}}
    // Nach jedem Punkt lösen sich gute Kämpfer kurz und sortieren sich neu
    const sum=me.score+m.f[1-this.i].score;if(sum!==this.sum){if(this.sum!==undefined&&sum>this.sum){this.calm=L.calm*(.6+r()*.8);if(r()<.85)this.plan=null}this.sum=sum}if(m.round!==this.rd){this.rd=m.round;this.calm=L.calm*(1.2+r()*.8)}if(this.calm>0)this.calm--;
    // Kombination nach eigenem Treffer
    if(me.act==='attack'&&me.clean&&me.t===me.wind+me.actv+Math.round(me.rec*.6)&&me.st>40&&d<1.7&&r()<L.combo){let k=this.pick(me,d,false);if(k!==me.tech){inp.tech=k;return inp}}
    // Eigenheiten: Sperrer stoppen Angreifer mit dem Seitwärtstritt
    if(this.tr==='sperre'&&!this.plan&&!this.calm&&m.can(me)&&me.st>30&&d>1.15&&d<1.62&&(v.vx*(me.x-v.x)+v.vz*(me.z-v.z))>.9&&r()<.05+.10*L.defend)this.plan={k:'yop'};
    // Derselbe gerade Tritt (Ap, Yop) immer wieder, ohne etwas dazwischen: Der Gegner setzt in der Pause danach öfter selbst nach
    if(this.kl>.2&&this.serie>=SERIE.ab&&!this.warte&&!this.resp&&!this.plan&&m.can(me)&&me.st>30&&SERIE[this.zuletzt]){const T=TECH[this.zuletzt],[p,n]=SERIE[this.zuletzt];
      if(d<T.max+T.lunge+.35){this.warte=true;if(r()<p*Math.min(1,this.kl/.345)){this.lesen=this.zuletzt;this.plan={k:r()<n?'naeryo':this.pick(me,d,true)}}}}
    // Wer immer dasselbe tritt, wird erwartet: Er merkt sich den Rhythmus und nutzt die Pause danach
    if(this.kl>.2&&m.can(me)&&!inp.block){const h=this.read();if(h&&h.p>.5){const T=TECH[h.k],w=(this.uhr-(this.uhr0??0))/(this.takt||70);
      // kurz nach seinem Tritt ist er offen: selbst angreifen
      if(!this.plan&&!this.resp&&d<T.max+T.lunge+.3&&d>.9&&w<.5&&me.st>30&&r()<.10*this.kl*(h.p-.3))this.plan={k:this.pick(me,d,true)}}}
    // --- Eigene Absicht
    if(--this.think<=0){this.think=L.think*(.7+r()*.8);this.errD=(r()-.5)*2*L.range;this.decide(m,me,v,d)}
    inp.mx=this.mx;inp.mz=this.mz;
    if(this.plan&&m.can(me)){const T=TECH[this.plan.k];const reach=T.max+T.lunge*.9-.14;
      if(this.plan.feint){inp.feint=true;this.plan.feint=false;this.plan.wait=9}
      else if(this.plan.wait>0){this.plan.wait--;if(this.plan.wait===0){inp.tech=this.plan.k;this.plan=null}}
      else if(d<=reach){inp.tech=this.plan.k;this.plan=null}
      else{inp.mx=1;inp.mz=0;this.plan.age=(this.plan.age||0)+1;if(this.plan.age>38)this.plan=null}}
    else if(this.plan&&this.plan.wait>0&&me.act==='feint'){if(--this.plan.wait===0){inp.tech=this.plan.k;this.plan=null}}
    return inp}
  pick(me,d,counter){const L=this.L,r=this.r,w={};const add=(k,x)=>{const T=TECH[k];if(me.st<T.cost*1.3)x*=.05;const s=me.stale[k]||0;w[k]=x*(this.st.w[k]||1)/(1+s*1.6)};
    add('dollyo',3);add('ap',2);add('yop',counter?1.6:1.8);add('dollyoH',counter?1.8:1.3);add('naeryo',.9);add('dwit',L.spin*(counter?22:7));add('huryeo',L.spin*(counter?6:3));add('jirugi',d<1.25?3.2:.25);
    if(r()<L.err*.6){const k=Object.keys(w);return k[r()*k.length|0]}
    let s=0;for(const k in w)s+=w[k];let x=r()*s;for(const k in w)if((x-=w[k])<=0)return k;return'dollyo'}
  decide(m,me,v,d){const L=this.L,r=this.r,o=m.f[1-this.i];
    const edge=Math.max(Math.abs(me.x),Math.abs(me.z),(Math.abs(me.x)+Math.abs(me.z))/Math.SQRT2);const lead=me.score-o.score,late=m.time<15*FPS;
    let want=this.style.dist+(this.calm>0?.32:0)+(me.st<L.save?.4:0)+(late&&lead>0?.2:0);let aggr=L.aggr*(this.calm>0?.12:1)*(me.st<L.save?.22:1)*(late&&lead<0?1.5:1)*(m.idle>5*FPS?2.2:1);if(this.tr==='nerven'&&lead<=-3){aggr*=1.7;this.L.err=Math.max(this.L.err,.22)}if(this.tr==='verwalter'&&lead>=3){aggr*=.5;want+=.22}if(this.tr==='spaet'&&m.time<20*FPS)aggr*=1.6;
    this.mz=0;if(d>want+.18)this.mx=1;else if(d<want-.3)this.mx=r()<.75?-1:0;else this.mx=r()<.25?1:r()<.3?-1:0;
    if(r()<.2)this.mz=r()<.5?1:-1;
    if(edge>RING-1.05){const out=(me.x*(px=>px)(Math.cos(me.face))+me.z*-Math.sin(me.face));if(out<0){this.mx=Math.max(this.mx,r()<.85?1:0)}this.mz=0;const s=-Math.sin(me.face)*-1,c=Math.cos(me.face);const lx=s,lz=c;const dt=lx*me.x+lz*me.z;if(r()<.6)this.mz=dt>0?-1:1}
    if(!this.plan&&d<2.35&&r()<aggr*L.think/22){const k=this.pick(me,d,false);this.plan={k,feint:r()<L.feint}}
  }
}
