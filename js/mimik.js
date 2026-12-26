import {freude as tanzFreude} from './tanz.js';
import {freude as paarFreude} from './paar.js';
// Mimik und Blick: entscheidet jedes Bild, was im Gesicht passiert. Kostet fast nichts, weil nur ein paar Zahlen gerechnet werden.
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const RUHE=()=>({blink:0,shout:0,pain:0,focus:0,freude:0,trauer:0,atem:0,wach:0,lid:0});
// Lidschlag: zu geht es schnell, auf langsamer. Manchmal doppelt, im Kampf seltener
export function lidschlag(s,dt,fight){s.bl=(s.bl??1+Math.random()*3)-dt;if(s.bl>0)return 0;const t=-s.bl;if(t>.22){s.bl=Math.random()<.16?.09:(fight?2.2:1.5)+Math.random()*(fight?4.5:3.2);return 0}return t<.07?ss(0,.07,t):1-ss(.09,.22,t)}
// Augen stehen nie still: kleine Sprünge um das Ziel herum
export function blick(s,dt,rig,fight){s.sp=(s.sp??0)-dt;if(s.sp<0){const w=Math.random()<.12&&!fight?.22:fight?.045:.07;s.sp=.25+Math.random()*(fight?.9:1.5);rig.sac={y:(Math.random()*2-1)*w,z:(Math.random()*2-1)*w*.6}}}
// f: Kämpfer, g: sein Gegner, o: gezeigte Szene
export function mimik(s,e,f,g,o,m,dt,rig,tech){
  // s.fein („Ultra“): jede Regung läuft weich an und aus (gefedert), statt beim Wechsel sofort mit vollem Tempo loszulaufen
  const to=(k,v,r)=>{if(!s.fein){e[k]+=(v-e[k])*Math.min(1,dt*r);return}const V=s.v??={},w=r*1.9;let n=Math.max(1,Math.ceil(dt*120)),h=dt/n,x=e[k],q=V[k]||0;while(n--){q+=((v-x)*w*w-2*w*q)*h;x+=q*h}V[k]=q;e[k]=cl(x,0,1.05)},atk=f.act==='attack',ph=atk?f.t/f.wind:0,fight=!!m&&m.phase==='fight',down=f.act==='down',tired=m?1-f.st/100:0,show=o.show;
  if(!atk)s.yell=undefined;const ruf=atk&&ph>.55&&f.t<f.wind+f.actv+9&&(tech.pow>30||(s.yell??=Math.random())<.5);
  const froh=show==='win'||show==='tanz'||show==='paar',jubel=show==='tanz'?tanzFreude(o.showT):show==='paar'?paarFreude(o.showT):show==='win'?(o.showT>.3&&o.showT<1.7?.75:.12):0;to('shout',ruf?1:jubel,atk?22:9);
  to('pain',f.act==='stun'||down&&f.t<90?1:down?.35:rig.re&&rig.re.typ!=='block'?.42*rig.re.w*Math.max(0,1-rig.re.t/.9):0,f.act==='stun'?30:7);
  // Anspannung: steigt beim Ausholen, schwankt sonst leicht wie bei jedem Menschen
  s.n=(s.n??Math.random()*9)+dt;const un=Math.sin(s.n*.9)*.5+Math.sin(s.n*2.3)*.5;
  to('focus',froh?0:show==='lose'?.15:fight&&!down?(atk||f.act==='feint'?1:.72+.16*un):.3+.12*un,atk?14:4);
  // kurz geweitete Augen, wenn der Gegner losschlägt oder ein Tritt ins Leere geht
  if(fight&&g&&g.act==='attack'&&g.t<4&&f.act!=='attack')s.sch=.34;if(atk&&!f.landed&&f.t>f.wind+f.actv&&f.t<f.wind+f.actv+3)s.sch=.25;s.sch=Math.max(0,(s.sch||0)-dt);
  to('wach',s.sch>0?.9:down&&f.t>150?.5:0,s.sch>0?20:5);
  to('freude',froh?1:0,froh?5:3);to('trauer',show==='lose'?1:0,2.5);
  // schweres Atmen im Takt des Brustkorbs
  const er=m?ss(.25,.85,Math.max(tired,(m.phase==='rest'||m.phase==='roundEnd')?.55:0)):0;to('atem',er*(.45+.45*(rig.br||0))*(froh?.3:1),10);
  // Lider folgen dem Blick nach unten; wer müde ist, hält sie etwas tiefer
  e.lid=cl(-(rig.gz?.z||0)*1.1,0,.34)+er*.07;{const a=rig.sac?.y||0;blick(s,dt,rig,fight);
    // Bei größeren Blicksprüngen blinzelt man oft mit
    if(s.fein&&!fight&&Math.abs((rig.sac?.y||0)-a)>.11&&s.bl>.3&&Math.random()<.5)s.bl=0}
  e.blink=down&&f.t<150?1:Math.max(e.lid,lidschlag(s,dt,fight))}
