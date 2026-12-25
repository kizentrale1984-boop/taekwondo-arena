// Echter Stoff in Echtzeit: ein grobes Netz aus einigen hundert Punkten hängt an der bewegten Figur, wird von Trägheit,
// Luft und Schwerkraft gezogen und stößt an die Beine. Seine Abweichung verschiebt danach das feine sichtbare Netz.
import * as T from '../lib/three.min.js';
import {Kern} from './stoffkern.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// Nur „Ultra“: Im Modell hängt die Innenseite jedes Hosenbeins ein Stück am anderen Oberschenkel. Bei hohem Bein spannte sich dort
// ein dunkler, zerrissener Steg. Unterhalb des Schritts gehört jeder Punkt darum allein zu seinem Bein, weich auslaufend zum Schritt.
function beineTrennen(body){const g=body.geos.cloth,h=body.meta.parts.find(p=>p.name==='hose');if(!h||g.userData.getrennt)return;g.userData.getrennt=true;
  const P=g.attributes.position.array,SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array,a=h.v0,n=h.n,T3=[];let I=g.index.array;for(let t=0;t<I.length;t+=3)if(I[t]>=a&&I[t]<a+n&&I[t]!==I[t+1])T3.push(I[t]-a,I[t+1]-a,I[t+2]-a);
  const ort=new Map(),W=new Int32Array(n);for(let i=0;i<n;i++){const j=(i+a)*3,k=Math.round(P[j]*5e3)+','+Math.round(P[j+1]*5e3)+','+Math.round(P[j+2]*5e3);W[i]=ort.get(k)??(ort.set(k,i),i)}
  const Y=i=>P[(i+a)*3+1],f=new Int32Array(n),find=i=>{while(f[i]!==i)i=f[i]=f[f[i]];return i};
  // Winziges Loch in der Schrittnaht schließen: Beim Tritt wurde es handtellergroß, und man sah die dunkle Innenseite
  {const D=new Map(),z=body.bones[body.id.hips].pos[1],k0=body.bones[body.id.shinL].pos[1]+.05,neu=[];for(let t=0;t<T3.length;t++){const x=W[T3[t]],y=W[T3[t%3===2?t-2:t+1]];if(x!==y)D.set(x*65536+y,[x,y])}
    const auf=new Map();for(const[x,y]of D.values())if(!D.has(y*65536+x)&&Y(x)>k0&&Y(x)<z-.09&&Y(y)<z-.09)auf.set(x,y);
    while(auf.size){const s0=auf.keys().next().value,L=[];let v=s0;while(auf.has(v)&&L.length<40){L.push(v);const w=auf.get(v);auf.delete(v);v=w}if(v!==s0||L.length<3||L.length>30)continue;for(let i=1;i<L.length-1;i++)neu.push(L[0]+a,L[i+1]+a,L[i]+a)}
    if(neu.length){const J=new I.constructor(I.length+neu.length);J.set(I);J.set(neu,I.length);g.setIndex(new T.BufferAttribute(J,1));I=J;for(const x of neu)T3.push(x-a);g.userData.loch=neu.length/3}}
  // Höhe suchen, ab der die beiden Beine zusammenwachsen
  const teile=y=>{for(let i=0;i<n;i++)f[i]=i;for(let t=0;t<T3.length;t+=3){const q=W[T3[t]],r=W[T3[t+1]],u=W[T3[t+2]];if(Y(q)<y&&Y(r)<y&&Y(u)<y){f[find(q)]=find(r);f[find(r)]=find(u)}}const L=body.bones[body.id.shinL].pos,R=body.bones[body.id.shinR].pos,nah=p=>{let b=-1,d=1e9;for(let i=0;i<n;i++){const j=(i+a)*3,e=(P[j]-p[0])**2+(P[j+1]-p[1]+.05)**2+(P[j+2]-p[2])**2;if(e<d){d=e;b=i}}return find(W[b])};return[nah(L),nah(R)]};
  const kn=body.bones[body.id.shinL].pos[1],hp=body.bones[body.id.hips].pos[1];let lo=kn+.02,hi=hp;{const[l,r]=teile(lo);if(l===r)return}while(hi-lo>.002){const y=(lo+hi)/2,[l,r]=teile(y);l===r?hi=y:lo=y}
  const[l,r]=teile(lo),id=body.id,um=[{},{}];for(const k of['thigh','hHip','hKnee','shin','hem']){um[0][id[k+'R']]=id[k+'L'];um[1][id[k+'L']]=id[k+'R']}g.userData.schritt=lo;
  for(let i=0;i<n;i++){const s=find(W[i]),m=s===l?um[0]:s===r?um[1]:null;if(!m||Y(i)>=lo)continue;const v=(i+a)*4,w=ss(0,.075,lo-Y(i)),b=new Map();for(let j=0;j<4;j++){const q=SW[v+j],x=SI[v+j];if(!q)continue;const z=m[x];if(z===undefined)b.set(x,(b.get(x)||0)+q);else{b.set(z,(b.get(z)||0)+q*w);b.set(x,(b.get(x)||0)+q*(1-w))}}
    const e=[...b].sort((x,y)=>y[1]-x[1]).slice(0,4),S=e.reduce((x,y)=>x+y[1],0);let rest=255;for(let j=0;j<4;j++){SI[v+j]=e[j]?.[0]||0;SW[v+j]=e[j]?(Math.round(e[j][1]/S*255)):0;rest-=SW[v+j]}SW[v]+=rest}
  // Am Schritt selbst springen die Gewichte von Punkt zu Punkt. Über das Netz glätten, damit sich die Dehnung auf eine Handbreit verteilt
  {const bs=[...new Set([].concat(...Array.from({length:n},(_,i)=>i).filter(i=>W[i]===i&&Math.abs(Y(i)-lo)<.2).map(i=>[0,1,2,3].filter(j=>SW[(i+a)*4+j]).map(j=>SI[(i+a)*4+j]))))],q=bs.length,ix=new Map(bs.map((b,k)=>[b,k])),zone=[],nr=new Int32Array(n).fill(-1);for(let i=0;i<n;i++)if(W[i]===i&&Y(i)>lo-.13&&Y(i)<lo+.19){nr[i]=zone.length;zone.push(i)}
    const N=zone.map(()=>new Set());for(let t=0;t<T3.length;t++){const x=W[T3[t]],y=W[T3[t%3===2?t-2:t+1]];if(nr[x]>=0&&nr[y]>=0){N[nr[x]].add(nr[y]);N[nr[y]].add(nr[x])}}
    let A=new Float32Array(zone.length*q),B=new Float32Array(zone.length*q);const nb=N.map(x=>[...x]),mk=zone.map(i=>ss(lo-.12,lo-.05,Y(i))*(1-ss(lo+.09,lo+.18,Y(i))));zone.forEach((i,z)=>{for(let j=0;j<4;j++)if(SW[(i+a)*4+j])A[z*q+ix.get(SI[(i+a)*4+j])]+=SW[(i+a)*4+j]/255});
    for(let r=0;r<140;r++){for(let z=0;z<zone.length;z++){const l=nb[z],m=mk[z]*.7;for(let k=0;k<q;k++){let u=0;for(const y of l)u+=A[y*q+k];B[z*q+k]=l.length?A[z*q+k]*(1-m)+u/l.length*m:A[z*q+k]}}[A,B]=[B,A]}
    for(let i=0;i<n;i++){const z=nr[W[i]];if(z<0||!mk[z])continue;const e=bs.map((b,k)=>[b,A[z*q+k]]).sort((x,y)=>y[1]-x[1]).slice(0,4),S=e.reduce((x,y)=>x+y[1],0),v=(i+a)*4;let rest=255;for(let j=0;j<4;j++){SI[v+j]=e[j][0];SW[v+j]=Math.round(e[j][1]/S*255);rest-=SW[v+j]}SW[v]+=rest}}
  g.attributes.skinIndex.needsUpdate=g.attributes.skinWeight.needsUpdate=true}
// Grobes Netz aus dem feinen gewinnen (einmal je Körper): Punkte gleichmäßig verteilen, Nachbarschaften übernehmen
export function clothNet(body,r,fein=false){
  const g=body.geos.cloth;if(!g)return null;if(fein)beineTrennen(body);const P=g.attributes.position.array,I=g.index.array,n=P.length/3,parts=body.meta.parts.filter(p=>p.mat==='cloth'&&!p.ref);
  const part=new Uint8Array(n);parts.forEach(p=>part.fill(p.name==='hose'?1:p.name==='jacke'?2:0,p.v0,p.v0+p.n));
  // Punkte ohne Dreieck (unter dem gekürzten Hosensaum) nicht mitrechnen, sie kosteten rund ein Viertel der Zeit
  {const u=new Uint8Array(n);for(let t=0;t<I.length;t+=3)if(I[t]!==I[t+1]&&I[t+1]!==I[t+2]&&I[t]!==I[t+2])u[I[t]]=u[I[t+1]]=u[I[t+2]]=1;for(let i=0;i<n;i++)if(!u[i])part[i]=0}
  // gleiche Orte an Nähten zusammenlegen
  const W=new Int32Array(n),map=new Map(),V=[];for(let i=0;i<n;i++){if(!part[i]){W[i]=-1;continue}const k=part[i]+','+Math.round(P[i*3]*5e3)+','+Math.round(P[i*3+1]*5e3)+','+Math.round(P[i*3+2]*5e3);let j=map.get(k);if(j===undefined){j=V.length;map.set(k,j);V.push(i)}W[i]=j}
  const m=V.length,N=Array.from({length:m},()=>[]);for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const a=W[I[t+e]],b=W[I[t+(e+1)%3]];if(a>=0&&b>=0&&a!==b){N[a].push(b);N[b].push(a)}}
  const D=(a,b)=>{a=V[a]*3;b=V[b]*3;return Math.hypot(P[a]-P[b],P[a+1]-P[b+1],P[a+2]-P[b+2])};
  const near=Array.from({length:m},()=>[]),best=new Float32Array(m).fill(1e9),own=new Int32Array(m).fill(-1),seeds=[],dist=new Float32Array(m).fill(1e9);
  // Reihenfolge streuen, damit die Punkte keine Streifen bilden
  const ord=[...Array(m).keys()];let s=7;for(let i=m-1;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[ord[i],ord[j]]=[ord[j],ord[i]]}
  const buckets=[];for(const o of ord){if(best[o]<r)continue;const id=seeds.length;seeds.push(o);const R=r*2.1,st=r/12,tou=[];buckets.length=0;dist[o]=0;(buckets[0]=[]).push(o);tou.push(o);
    for(let b=0;b<buckets.length;b++){const q=buckets[b];if(!q)continue;for(let h=0;h<q.length;h++){const v=q[h],d=dist[v];if((d/st|0)!==b)continue;for(const w of N[v]){const e=d+D(v,w);if(e<R&&e<dist[w]-1e-6){if(dist[w]>1e8)tou.push(w);dist[w]=e;(buckets[e/st|0]??=[]).push(w)}}}}
    for(const v of tou){const d=dist[v];near[v].push([d,id]);if(d<best[v]){best[v]=d;own[v]=id}dist[v]=1e9}}
  const K=seeds.length,E=new Map(),F=[];for(let t=0;t<I.length;t+=3){const a=W[I[t]],b=W[I[t+1]],c=W[I[t+2]];if(a<0||b<0||c<0)continue;const A=own[a],B=own[b],C=own[c];for(const[x,y]of[[A,B],[B,C],[C,A]])if(x!==y)E.set(x<y?x*65536+y:y*65536+x,1);if(A!==B&&B!==C&&C!==A)F.push(A,B,C)}
  // Bindung des feinen Netzes: bis zu vier Punkte, weich nach Abstand entlang des Stoffs
  const ci=new Uint16Array(n*4),cw=new Uint8Array(n*4);const R=r*2.1;for(let i=0;i<n;i++){if(W[i]<0)continue;const l=near[W[i]].sort((a,b)=>a[0]-b[0]).slice(0,5),cut=l.length>4?l[4][0]:R;let q=l.slice(0,4).map(([d,id])=>[id,Math.max(0,1-d/cut)**2+1e-5]);const S=q.reduce((a,x)=>a+x[1],0);let left=255;q.forEach(([id,w],k)=>{const v=k===q.length-1?left:Math.min(left,Math.round(w/S*255));ci[i*4+k]=id;cw[i*4+k]=v;left-=v})}
  const vi=seeds.map(o=>V[o]),e=[...E.keys()].map(k=>[Math.floor(k/65536),k%65536]);
  g.setAttribute('ci',new T.BufferAttribute(ci,4));g.setAttribute('cw',new T.BufferAttribute(cw,4,true));
  // Brusteinsatz des Schiedsrichters liegt fest. Ohne eigene Werte nähme die Grafikkarte (0,0,0,1) und verschöbe ihn mit Punkt 0
  {const r=body.geos.clothR,k=r?.attributes.position.count;if(k){r.setAttribute('ci',new T.BufferAttribute(new Uint16Array(k*4),4));r.setAttribute('cw',new T.BufferAttribute(new Uint8Array(k*4),4,true));r.setAttribute('jk',new T.BufferAttribute(new Uint8Array(k),1,true))}}
  // Wie weit darf sich jeder Punkt lösen?
  const bp=n=>body.bones[body.id[n]].pos,by=bp('hips')[1]+.012*body.s,el=bp('farmL'),hd=bp('handL'),ua=bp('uarmL'),free=new Float32Array(K);
  const al=Math.hypot(hd[0]-el[0],hd[1]-el[1],hd[2]-el[2]),ax=[(hd[0]-el[0])/al,(hd[1]-el[1])/al,(hd[2]-el[2])/al];
  vi.forEach((v,k)=>{const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(part[v]===1)free[k]=.045*ss(by-.09,by-.24,y)+.088*ss(.70*body.s,.14,y);
    else{const t=(x-el[0])*ax[0]+(y-el[1])*ax[1]+(Math.abs(z)-Math.abs(el[2]))*Math.sign(1)*Math.abs(ax[2]);if(Math.abs(z)>.24*body.s){const u=Math.hypot(x-ua[0],y-ua[1],Math.abs(z)-Math.abs(ua[2]));free[k]=.030*ss(.035,.12,u)*ss(-al*1.6,-al*.9,t)+.052*ss(-.12,al*.85,t)}else free[k]=.24*ss(by-.02,by-.20,y)}});
  // Nur „Ultra“: Biegefedern zwischen den Spitzen benachbarter Dreiecke. Sie halten Falten rund, statt den Stoff knicken zu lassen
  let bg=null;if(fein){const G=new Map(),L=new Set();bg=[];for(let t=0;t<F.length;t+=3)for(let q=0;q<3;q++){const a=F[t+q],b=F[t+(q+1)%3],c=F[t+(q+2)%3],k=a<b?a*65536+b:b*65536+a,o=G.get(k);if(o===undefined)G.set(k,c);else if(o!==c){const j=o<c?o*65536+c:c*65536+o;if(!L.has(j)&&!E.has((o<c?o:c)*65536+(o<c?c:o))){L.add(j);bg.push([Math.min(o,c),Math.max(o,c)])}}}
    // etwas mehr Luft: Saum und Ärmel dürfen weiter ausschwingen
    for(let k=0;k<K;k++)free[k]*=part[vi[k]]===1?.92:1.14}
  // Säume: Ketten am offenen Rand. Echte Säume sind doppelt genäht und darum steifer, sie dürfen nicht ausfransen
  let sa=null;if(fein){const G=new Map(),N2=new Map();for(let t=0;t<F.length;t+=3)for(let q=0;q<3;q++){const a=F[t+q],b=F[t+(q+1)%3],k=a<b?a*65536+b:b*65536+a;G.set(k,(G.get(k)||0)+1)}for(const[k,c]of G)if(c===1){const a=Math.floor(k/65536),b=k%65536;(N2.get(a)||N2.set(a,[]).get(a)).push(b);(N2.get(b)||N2.set(b,[]).get(b)).push(a)}sa=[];for(const[k,l]of N2)if(l.length===2&&free[k]>.003)sa.push(k,l[0],l[1])}
  // Der Jackenschoß liegt immer über der Hose: im Tiefenbild etwas nach vorn, damit die Hose nicht durchbricht
  if(fein){const a=new Uint8Array(n);for(let i=0;i<n;i++)if(part[i]===2&&Math.abs(P[i*3+2])<.24*body.s)a[i]=Math.round(255*ss(by+.01,by-.05,P[i*3+1]));g.setAttribute('jk',new T.BufferAttribute(a,1,true))}
  return body.net={bg,sa,K,vi,e,F,free,part:vi.map(v=>part[v]),r}}
// Hintergrund-Rechner: so viele, wie der Prozessor übrig hat. Klappt keiner, rechnet das Hauptprogramm selbst.
const CL=new Map();let pool=null,nr=0;
function werker(){if(pool)return pool;pool=[];const p=new URLSearchParams(location.search),h=navigator.hardwareConcurrency||2;if((p.has('test')&&!p.has('werker'))||typeof Worker==='undefined'||h<3&&!p.has('werker'))return pool;
  try{for(let i=0;i<Math.min(3,Math.max(1,h-3));i++){const w=new Worker(new URL('./stoffwerker.js',import.meta.url),{type:'module'});w.onmessage=({data:q})=>{if(q.bereit)w.ok=true;else CL.get(q.id)?.fertig(q)};w.onerror=e=>{e.preventDefault?.();ausfall()};pool.push(w)}}catch{ausfall()}
  return pool}
function ausfall(){pool?.forEach(w=>w.terminate());pool=[];for(const c of CL.values())c.selbst()}
export const stoffInfo=()=>({werker:pool?.filter(w=>w.ok).length||0,schritte:[...CL.values()].map(c=>c.zahl)});
export class Cloth{
  constructor(fig,o={}){const b=fig.body,N=this.N=b.net;this.fig=fig;const K=N.K,g=b.geos.cloth,w=new Float32Array(K);
    for(let i=0;i<K;i++)w[i]=N.free[i]>.003?1:0;const SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array,P=g.attributes.position.array,mp=g.morphAttributes.position;
    const si=new Uint8Array(K*4),sw=new Float32Array(K*4),p=new Float32Array(K*3),m=mp?mp.map(()=>new Float32Array(K*3)):[];N.vi.forEach((v,k)=>{for(let j=0;j<4;j++){si[k*4+j]=SI[v*4+j];sw[k*4+j]=SW[v*4+j]/255}for(let j=0;j<3;j++){p[k*3+j]=P[v*3+j];m.forEach((a,q)=>a[k*3+j]=mp[q].array[v*3+j])}});
    const E=N.e.filter(([a,b])=>w[a]+w[b]>0),s=b.s,id=b.id;
    // Beine als Kapseln; Hose innen, Jackenschoß liegt über der Hose
    const caps=['L','R'].flatMap(S=>[[id['thigh'+S],id['shin'+S],.072*s,.058*s,.098*s,.085*s],[id['shin'+S],id['foot'+S],.070*s,.052*s,.090*s,.07*s]]);
    // Arme: Der Ärmel liegt oben auf und hängt unten durch
    const arme=['L','R'].flatMap(S=>[[id['uarm'+S],id['farm'+S],0,0,.050*s,.043*s],[id['farm'+S],id['hand'+S],0,0,.041*s,.031*s]]);
    // jede Kapsel prüft nur Punkte, die sie erreichen kann
    caps.forEach((c,q)=>{const lo=q%2,sd=q<2?'L':'R',zs=Math.sign(b.bones[id['thigh'+sd]].pos[2]),kn=b.bones[id['shin'+sd]].pos[1],by=b.bones[id.hips].pos[1];c.push(new Uint16Array([...Array(K).keys()].filter(k=>{if(!w[k])return false;const y=p[k*3+1],z=p[k*3+2]*zs;return N.part[k]===2?y<by+.03&&Math.abs(z)<.24*s&&y<by&&!lo:z>-.02&&(lo?y<kn+.12:y>kn-.12)})))});
    arme.forEach((c,q)=>{const zs=q<2?Math.sign(b.bones[id.uarmL].pos[2]):Math.sign(b.bones[id.uarmR].pos[2]),zu=Math.abs(b.bones[id.uarmL].pos[2]),ze=Math.abs(b.bones[id.farmL].pos[2]);c.push(new Uint16Array([...Array(K).keys()].filter(k=>{if(!w[k]||N.part[k]!==2)return false;const z=p[k*3+2]*zs;return z>zu-.02&&(q%2?z>ze-.09:z<ze+.09)})));caps.push(c)});
    // Rumpf mit Weste: Ärmel sinken nicht in sie hinein
    caps.push([id.hips,id.neck,0,0,.165*s,.150*s,new Uint16Array([...Array(K).keys()].filter(k=>w[k]&&N.part[k]===2&&Math.abs(p[k*3+2])>.24*s))]);
    this.d={K,w,p,m,si,sw,free:N.free,part:N.part,F:N.F,R:Float64Array.from(b.bones.flatMap(q=>q.pos)),ea:new Uint16Array(E.map(e=>e[0])),eb:new Uint16Array(E.map(e=>e[1])),caps};
    if(o.fein&&N.bg){if(o.weste){this.d.we=o.weste;this.d.wl=new Uint16Array([...Array(K).keys()].filter(k=>w[k]&&N.part[k]===2&&Math.abs(p[k*3+2])>.20*s))}
      // echte Weite der Hose am Oberschenkel, damit der Jackenschoß darüber liegt
      for(const q of[0,2]){const S=q?'R':'L',a=b.bones[id['thigh'+S]].pos,e=b.bones[id['shin'+S]].pos;let r=0,n=0;for(let k=0;k<K;k++)if(N.part[k]===1&&p[k*3+2]*Math.sign(a[2])>0&&p[k*3+1]<a[1]-.05&&p[k*3+1]>a[1]-.20){r+=Math.hypot(p[k*3]-a[0]-(e[0]-a[0])*.3,p[k*3+2]-a[2]);n++}if(n)caps[q][4]=caps[q][5]=Math.max(caps[q][4],r/n+.016)}
      const G=N.bg.filter(([a,b])=>w[a]+w[b]>0);this.d.fein=true;this.d.sa=new Uint16Array(N.sa);this.d.ga=new Uint16Array(G.map(e=>e[0]));this.d.gb=new Uint16Array(G.map(e=>e[1]));this.d.L0=Float32Array.from(E,([a,b])=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2])||1e-3)}
    const zl=this.d.fein?3:2;this.data=new Float32Array(K*4*zl);this.tex=new T.DataTexture(this.data,K,zl,T.RGBAFormat,T.FloatType);this.tex.needsUpdate=true;this.it=o.it||4;this.hz=o.hz||100;this.takt=!new URLSearchParams(location.search).has('test');
    this.nb=fig.bones.length;this.I=new Float64Array(m.length);this.fresh=true;this.acc=0;this.last=-1e9;this.gen=0;this.zahl=0;this.fern=false;this.id=++nr;CL.set(this.id,this);
    const L=werker();if(L.length){this.wk=L[this.id%L.length];this.wk.postMessage({id:this.id,neu:this.d});this.frei={B:new Float64Array(this.nb*16),D:new Float32Array(K*4*zl)}}else this.selbst()}
  selbst(){this.wk=null;this.kern=new Kern(this.d);this.B=new Float64Array(this.nb*16);this.fresh=true}
  // Einmal pro Bild. Gerechnet wird höchstens gut 90-mal je Sekunde echter Zeit, egal wie schnell der Monitor ist;
  // die Spielzeit dazwischen wird gesammelt. Der Schiedsrichter kommt aus der Ferne mit weniger aus.
  step(dt){this.acc=Math.min(.05,this.acc+dt);if(!this.fig.group.visible){this.fresh=true;return}if(this.acc<1e-5&&!this.fresh)return;const t=performance.now(),fern=this.fern;
    if((this.takt||this.wk)&&!this.fresh&&t-this.last<(fern?28:10.2))return;if(this.wk&&!this.frei)return;
    const B=this.wk?this.frei.B:this.B,b=this.fig.bones,I=this.fig.hose?.morphTargetInfluences;for(let i=0;i<b.length;i++)B.set(b[i].matrixWorld.elements,i*16);for(let q=0;q<this.I.length;q++)this.I[q]=I?I[q]||0:0;
    const it=fern?Math.min(4,this.it):this.it,hz=fern?Math.min(62,this.hz):this.hz,d=this.acc,f=this.fresh;this.acc=0;this.fresh=false;this.last=t;
    if(this.wk){this.wk.postMessage({id:this.id,gen:this.gen,B,D:this.frei.D,I:this.I,dt:d,fresh:f,it,hz},[B.buffer,this.frei.D.buffer]);this.frei=null}
    else{this.kern.step(B,this.I,d,f,it,hz);this.zeig(this.kern.data)}}
  fertig(q){if(!this.wk)return;if(q.gen===this.gen)this.zeig(q.D);this.frei={B:q.B,D:q.D}}
  zeig(D){this.data.set(D);this.tex.needsUpdate=true;this.zahl++}
  // Sprung (neue Runde, Kameraschnitt): alte Ergebnisse verwerfen und glatt neu anfangen
  reset(){this.fresh=true;this.gen++;if(this.wk){this.data.fill(0);this.tex.needsUpdate=true}}
  ende(){this.wk?.postMessage({id:this.id,weg:true});CL.delete(this.id)}
  dispose(){this.ende();this.tex.dispose()}
}
// Verschiebung in den Vertex-Shader einbauen (Bild und Schatten)
// fein („Ultra“): Gespreizte Beine: der eingebackene Schatten im Schritt hellt auf. Wo der Stoff gestaucht wird, treten die Falten hervor, wo er spannt, werden sie glatt
const FALTEN=`varying float vFa;
float falte(vec3 p){vec3 a=abs(p.z)>.23&&p.y>.7?vec3(0.,-.72,.69*sign(p.z)):vec3(0.,1.,0.);float w=ns(p*11.+3.)*5.5+ns(p*27.)*1.6;float s1=sin(dot(p,a)*118.+w),s2=sin(dot(p,a)*61.+w*1.7+2.);return (.5+.5*s1)*(.5+.5*s1)*.55+(.5+.5*s2)*.75*ns(p*19.+7.);}`;
export function faltenShader(f,chunk,ao){const auf='float aoC=texture2D(aoMap,vAoMapUv).r;';return f.replace(auf,auf+'aoC=mix(aoC,1.,.85*smoothstep(.02,.22,-vFa));').replace('#include <aomap_fragment>',ao.replace('texture2D( aoMap, vAoMapUv ).r','aoC')).replace('#include <common>','#include <common>\n//FALTEN').replace('#include <normal_fragment_maps>',chunk.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale*mix(.62,1.75,smoothstep(-.10,.34,vFa))*(1.-.9*smoothstep(.12,.5,-vFa))*(1.-.88*exp(-pow(length(vec3(vRest.x-SCHULX,vRest.y-SCHULY,abs(vRest.z)-SCHULZ))/.125,4.)));')+`
{float st=smoothstep(.05,.42,vFa)*.0034;if(st>1e-5){float h0=falte(vRest);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=falte(vRest+dFdx(vRest))-h0,hy=falte(vRest+dFdy(vRest))-h0,fd=clamp(1.3-max(length(dFdx(vRest)),length(dFdy(vRest)))*70.,0.,1.);
vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*st*fd);}}`)}
export function clothShader(s,u,fein){if(fein){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vFa;attribute float jk;').replace('#include <project_vertex>','#include <project_vertex>\nif(jk>0.){vec4 q=projectionMatrix*(mvPosition+vec4(0.,0.,.024*jk,0.));gl_Position.z=q.z/q.w*gl_Position.w;}')}s.uniforms.uCl=u;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform highp sampler2D uCl;attribute vec4 ci,cw;vec3 clD(int r){ivec4 i=ivec4(ci+.5);return texelFetch(uCl,ivec2(i.x,r),0).xyz*cw.x+texelFetch(uCl,ivec2(i.y,r),0).xyz*cw.y+texelFetch(uCl,ivec2(i.z,r),0).xyz*cw.z+texelFetch(uCl,ivec2(i.w,r),0).xyz*cw.w;}')
  .replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nobjectNormal=normalize(objectNormal+clD(1));').replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed+=clD(0);');
  // Stark gedehnt (Schritt): die mitgedrehten Normalen stimmen dort nicht mehr. Die des gerechneten Netzes nehmen, sie laufen weich durch
  if(fein)s.vertexShader=s.vertexShader.replace('objectNormal=normalize(objectNormal+clD(1));','{ivec4 i=ivec4(ci+.5);vFa=dot(cw,vec4(texelFetch(uCl,ivec2(i.x,0),0).w,texelFetch(uCl,ivec2(i.y,0),0).w,texelFetch(uCl,ivec2(i.z,0),0).w,texelFetch(uCl,ivec2(i.w,0),0).w));}\nobjectNormal=normalize(objectNormal+clD(1));{float dn=smoothstep(.08,.34,-vFa);if(dn>0.)objectNormal=normalize(mix(objectNormal,clD(2),dn));}')}
export const FALTENKOPF=FALTEN;
