// Echter Stoff in Echtzeit: ein grobes Netz aus einigen hundert Punkten hängt an der bewegten Figur, wird von Trägheit,
// Luft und Schwerkraft gezogen und stößt an die Beine. Seine Abweichung verschiebt danach das feine sichtbare Netz.
import * as T from '../lib/three.min.js';
import {Kern} from './stoffkern.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// Grobes Netz aus dem feinen gewinnen (einmal je Körper): Punkte gleichmäßig verteilen, Nachbarschaften übernehmen
export function clothNet(body,r){
  const g=body.geos.cloth;if(!g)return null;const P=g.attributes.position.array,I=g.index.array,n=P.length/3,parts=body.meta.parts.filter(p=>p.mat==='cloth'&&!p.ref);
  const part=new Uint8Array(n);parts.forEach(p=>part.fill(p.name==='hose'?1:p.name==='jacke'?2:0,p.v0,p.v0+p.n));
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
  const K=seeds.length,E=new Map(),F=[];for(let t=0;t<I.length;t+=3){const a=W[I[t]],b=W[I[t+1]],c=W[I[t+2]];if(a<0||b<0||c<0)continue;const A=own[a],B=own[b],C=own[c];for(const[x,y]of[[A,B],[B,C],[C,A]])if(x!==y)E.set(x<y?x*4096+y:y*4096+x,1);if(A!==B&&B!==C&&C!==A)F.push(A,B,C)}
  // Bindung des feinen Netzes: bis zu vier Punkte, weich nach Abstand entlang des Stoffs
  const ci=new Uint16Array(n*4),cw=new Uint8Array(n*4);const R=r*2.1;for(let i=0;i<n;i++){if(W[i]<0)continue;const l=near[W[i]].sort((a,b)=>a[0]-b[0]).slice(0,5),cut=l.length>4?l[4][0]:R;let q=l.slice(0,4).map(([d,id])=>[id,Math.max(0,1-d/cut)**2+1e-5]);const S=q.reduce((a,x)=>a+x[1],0);let left=255;q.forEach(([id,w],k)=>{const v=k===q.length-1?left:Math.min(left,Math.round(w/S*255));ci[i*4+k]=id;cw[i*4+k]=v;left-=v})}
  const vi=seeds.map(o=>V[o]),e=[...E.keys()].map(k=>[k/4096|0,k%4096]);
  g.setAttribute('ci',new T.BufferAttribute(ci,4));g.setAttribute('cw',new T.BufferAttribute(cw,4,true));
  // Wie weit darf sich jeder Punkt lösen?
  const bp=n=>body.bones[body.id[n]].pos,by=bp('hips')[1]+.012*body.s,el=bp('farmL'),hd=bp('handL'),ua=bp('uarmL'),free=new Float32Array(K);
  const al=Math.hypot(hd[0]-el[0],hd[1]-el[1],hd[2]-el[2]),ax=[(hd[0]-el[0])/al,(hd[1]-el[1])/al,(hd[2]-el[2])/al];
  vi.forEach((v,k)=>{const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(part[v]===1)free[k]=.045*ss(by-.09,by-.24,y)+.088*ss(.70*body.s,.14,y);
    else{const t=(x-el[0])*ax[0]+(y-el[1])*ax[1]+(Math.abs(z)-Math.abs(el[2]))*Math.sign(1)*Math.abs(ax[2]);if(Math.abs(z)>.24*body.s){const u=Math.hypot(x-ua[0],y-ua[1],Math.abs(z)-Math.abs(ua[2]));free[k]=.030*ss(.035,.12,u)*ss(-al*1.6,-al*.9,t)+.052*ss(-.12,al*.85,t)}else free[k]=.24*ss(by-.02,by-.20,y)}});
  return body.net={K,vi,e,F,free,part:vi.map(v=>part[v]),r}}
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
    this.data=new Float32Array(K*8);this.tex=new T.DataTexture(this.data,K,2,T.RGBAFormat,T.FloatType);this.tex.needsUpdate=true;this.it=o.it||4;this.hz=o.hz||100;this.takt=!new URLSearchParams(location.search).has('test');
    this.nb=fig.bones.length;this.I=new Float64Array(m.length);this.fresh=true;this.acc=0;this.last=-1e9;this.gen=0;this.zahl=0;this.fern=false;this.id=++nr;CL.set(this.id,this);
    const L=werker();if(L.length){this.wk=L[this.id%L.length];this.wk.postMessage({id:this.id,neu:this.d});this.frei={B:new Float64Array(this.nb*16),D:new Float32Array(K*8)}}else this.selbst()}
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
export function clothShader(s,u){s.uniforms.uCl=u;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform highp sampler2D uCl;attribute vec4 ci,cw;vec3 clD(int r){ivec4 i=ivec4(ci+.5);return texelFetch(uCl,ivec2(i.x,r),0).xyz*cw.x+texelFetch(uCl,ivec2(i.y,r),0).xyz*cw.y+texelFetch(uCl,ivec2(i.z,r),0).xyz*cw.z+texelFetch(uCl,ivec2(i.w,r),0).xyz*cw.w;}')
  .replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nobjectNormal=normalize(objectNormal+clD(1));').replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed+=clD(0);')}
