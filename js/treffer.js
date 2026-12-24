// Trefferreaktionen: Was der Körper nach einem Treffer tut, hängt von Tritt, Stelle, Richtung, Wucht und Müdigkeit ab.
// Die Bewegung liegt als Schicht über der normalen Haltung und klingt aus, auch wenn der Kämpfer schon wieder steuern kann.
import {C,NC} from './moves.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=x=>{x=cl(x,0,1);return x*x*(3-2*x)};
// Hüllkurve: d Verzögerung, a Anstieg, r Ausklang (Sekunden); schwingt am Ende leicht über die Mitte hinaus
const env=(t,d,a,r)=>{t-=d;if(t<=0)return 0;if(t<a)return ss(t/a);const x=(t-a)/r;return x>6?0:Math.exp(-x)*(Math.cos(1.15*x)+.35*Math.sin(1.15*x))};
export function treffer({tech='',head=false,push=0,pow=20,tired=0,weak=false,block=false}){
  const typ=block?'block':head?(tech==='naeryo'?'oben':'kopf'):Math.abs(push)>.3&&(tech.startsWith('dollyo')||tech==='huryeo'||weak)?'seite':'vorn';
  const r=()=>.86+Math.random()*.28;return{typ,t:0,w:1,s:Math.sign(push)||(Math.random()<.5?-1:1),k:cl((weak?.34:block?.6+pow/65:.88+pow/52)*(1+.3*tired),.3,2.0),l:(block?1.25:weak?1.2:1.55+pow/90)*(1+.35*tired),v:[r(),r(),r(),r()],hart:!weak&&!block&&pow>30}}
// schreibt die Abweichungen in o (Kanäle wie in moves.js) und den Ausfallschritt in fuss; true, solange noch etwas zu sehen ist
export function reagiere(q,dt,act,front,o,fuss){
  o.fill(0);fuss.L[0]=fuss.L[1]=fuss.R[0]=fuss.R[1]=0;q.t+=dt;
  if(act==='down'||act==='getup'||act==='show')q.w=Math.max(0,q.w-dt/.10);else if(act==='attack'||act==='hop'||act==='side'||act==='lean')q.w=Math.max(0,q.w-dt/.16);
  if(q.w<=0||q.t>3)return false;
  const t=q.t,k=q.k*q.w,s=q.s,l=q.l,[a,b,c,d]=q.v,E=(dl,an,ab)=>env(t,dl,an,ab*l),A=(n,v)=>{o[C[n]]+=v*k},hinten=front==='L'?'R':'L',vorn=front;
  const wank=(st)=>{const e=Math.exp(-t/(.42*l))*ss(t/.18)*st;A('pux',Math.sin(t*7.4+a)*.05*e);A('cuz',Math.sin(t*6.1+b*2)*.10*e);A('cux',Math.sin(t*7.4+a+.5)*.07*e);A('huz',Math.sin(t*6.1+b*2-.6)*.12*e);A('hyaw',Math.sin(t*9)*7*e)};
  switch(q.typ){
    case'vorn':{ // Bauch zieht ein, Oberkörper klappt über den Fuß, Kopf nickt nach
      const p=E(0,.055,.17),r=E(.02,.07,.20),h=E(.065,.07,.17),ar=E(.03,.08,.26);A('px',-.12*p*a);A('py',-.075*r);A('pux',.13*p);A('cux',.46*r*b);A('hux',.50*h*c);A('cuz',.05*(d-1)*4*r);
      for(const S of'LR'){A(S+'hx',-.05*ar);A(S+'hy',-.17*ar);A(S+'hz',(S==='L'?1:-1)*.05*ar)}
      if(q.hart){const n=E(.16,.14,.42);A(hinten+'hy',-.15*n);A(hinten+'hx',-.07*n);A('cux',.13*n);A('py',-.03*n)}
      fuss[hinten][0]=-.17*k*E(.03,.05,.34);fuss[vorn][0]=-.05*k*r;break}
    case'seite':{ // Körper biegt sich um das Bein, der Ellbogen deckt die getroffene Seite
      const p=E(0,.05,.17),r=E(.015,.06,.21),h=E(.06,.08,.18),ar=E(.03,.08,.30),H=s>0?'L':'R';A('pz',s*.075*p*a);A('py',-.055*r);A('puz',s*.15*p);A('cuz',-s*.40*r*b);A('cux',.17*r);A('huz',-s*.42*h*c);A('hux',.12*h);
      A(H+'hy',-.19*ar);A(H+'hx',-.09*ar);A(H+'hz',(H==='L'?1:-1)*.03*ar);A((H==='L'?'R':'L')+'hy',-.05*ar);
      if(q.hart){const n=E(.15,.14,.40);A(H+'hy',-.10*n);A('cuz',-s*.10*n);A('py',-.025*n)}
      fuss[s>0?'R':'L'][1]=s*.13*k*E(.03,.05,.34);fuss[hinten][0]+=-.06*k*r;break}
    case'kopf':{ // Kopf schnellt weg, Schultern folgen, Hände verlieren die Deckung, Knie geben nach
      const h=E(0,.045,.20),h2=E(.035,.08,.24),r=E(.04,.08,.24),p=E(.08,.10,.26),ar=E(.05,.09,.34);A('huz',s*.66*h*a);A('hux',-.16*h);A('hyaw',-s*52*h2*b);A('cuz',s*.34*r*c);A('cux',-.13*r);A('puz',-s*.08*r+s*.10*p);A('pz',s*.05*p);A('py',-.10*p*d);
      for(const S of'LR'){const z=S==='L'?-1:1;A(S+'hy',(-.13-(z===s?-.10:.02))*ar);A(S+'hx',-.06*ar);A(S+'hz',z*.10*ar)}
      wank(q.hart?1:.6);fuss[s>0?'R':'L'][1]=s*.19*k*E(.05,.06,.38);fuss[hinten][0]+=-.10*k*p;break}
    case'oben':{ // von oben: Kopf auf die Brust, die Knie sacken durch
      const h=E(0,.05,.20),r=E(.03,.07,.24),p=E(.06,.10,.26),ar=E(.04,.09,.32);A('hux',.62*h*a);A('cux',.40*r*b);A('pux',.08*r);A('px',-.05*p);A('py',-.17*p*c);A('huz',s*.12*h);for(const S of'LR'){A(S+'hy',-.15*ar);A(S+'hz',(S==='L'?-1:1)*.05*ar)}
      wank(q.hart?.9:.5);fuss[hinten][0]=-.10*k*E(.08,.06,.36);break}
    case'block':{ // Arme federn zum Körper, die Schultern nehmen den Druck auf
      const p=E(0,.04,.12),r=E(.02,.05,.14);A('px',-.06*p);A('py',-.045*r);A('cux',-.15*r*a);A('pux',-.05*p);A('hux',.12*r);A('cuz',s*.12*r);for(const S of'LR'){A(S+'hx',-.10*p);A(S+'hy',-.03*p*b)}fuss[hinten][0]=-.10*k*E(.02,.05,.26);break}}
  return true}
export const leer=()=>new Float64Array(NC);
