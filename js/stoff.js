// Echter Stoff in Echtzeit: ein grobes Netz aus einigen hundert Punkten hängt an der bewegten Figur, wird von Trägheit,
// Luft und Schwerkraft gezogen und stößt an die Beine. Seine Abweichung verschiebt danach das feine sichtbare Netz.
import * as T from '../lib/three.min.js';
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
  const bp=n=>body.bones[body.id[n]].pos,by=bp('hips')[1]+.012*body.s,el=bp('farmL'),hd=bp('handL'),free=new Float32Array(K);
  const al=Math.hypot(hd[0]-el[0],hd[1]-el[1],hd[2]-el[2]),ax=[(hd[0]-el[0])/al,(hd[1]-el[1])/al,(hd[2]-el[2])/al];
  vi.forEach((v,k)=>{const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(part[v]===1)free[k]=.022*ss(by-.10,by-.26,y)+.085*ss(.62*body.s,.12,y);
    else{const t=(x-el[0])*ax[0]+(y-el[1])*ax[1]+(Math.abs(z)-Math.abs(el[2]))*Math.sign(1)*Math.abs(ax[2]);if(Math.abs(z)>.24*body.s)free[k]=.05*ss(-.12,al*.8,t);else free[k]=.17*ss(by-.02,by-.20,y)}});
  return body.net={K,vi,e,F,free,part:vi.map(v=>part[v]),r}}
export class Cloth{
  constructor(fig,o={}){const b=fig.body,N=this.N=b.net;this.fig=fig;const K=N.K,g=b.geos.cloth;this.x=new Float32Array(K*3);this.v=new Float32Array(K*3);this.t=new Float32Array(K*3);this.t0=new Float32Array(K*3);this.w=new Float32Array(K);this.nx=new Float32Array(K*3);this.nt=new Float32Array(K*3);
    for(let i=0;i<K;i++)this.w[i]=N.free[i]>.003?1:0;const SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array,P=g.attributes.position.array,mp=g.morphAttributes.position;
    this.si=new Uint8Array(K*4);this.sw=new Float32Array(K*4);this.p=new Float32Array(K*3);this.m=mp?mp.map(()=>new Float32Array(K*3)):[];N.vi.forEach((v,k)=>{for(let j=0;j<4;j++){this.si[k*4+j]=SI[v*4+j];this.sw[k*4+j]=SW[v*4+j]/255}for(let j=0;j<3;j++){this.p[k*3+j]=P[v*3+j];this.m.forEach((a,q)=>a[k*3+j]=mp[q].array[v*3+j])}});
    const E=N.e.filter(([a,b])=>this.w[a]+this.w[b]>0);this.ea=new Uint16Array(E.map(e=>e[0]));this.eb=new Uint16Array(E.map(e=>e[1]));this.el=new Float32Array(E.length);
    this.data=new Float32Array(K*2*4);this.tex=new T.DataTexture(this.data,K,2,T.RGBAFormat,T.FloatType);this.tex.needsUpdate=true;this.fresh=true;this.it=o.it||4;this.hz=o.hz||100;this.acc=0;
    // Beine als Kapseln; Hose innen, Jackenschoß liegt über der Hose
    const s=b.s,id=b.id;this.caps=['L','R'].flatMap(S=>[[id['thigh'+S],id['shin'+S],.072*s,.058*s,.098*s,.085*s],[id['shin'+S],id['foot'+S],.060*s,.046*s,.085*s,.07*s]]);
    // jede Kapsel prüft nur Punkte, die sie erreichen kann
    this.caps.forEach((c,q)=>{const lo=q%2,sd=q<2?'L':'R',zs=Math.sign(b.bones[id['thigh'+sd]].pos[2]),kn=b.bones[id['shin'+sd]].pos[1],by=b.bones[id.hips].pos[1];c.push(new Uint16Array([...Array(K).keys()].filter(k=>{if(!this.w[k])return false;const y=this.p[k*3+1],z=this.p[k*3+2]*zs;return N.part[k]===2?y<by+.03&&Math.abs(z)<.24*s&&y<by&&!lo:z>-.02&&(lo?y<kn+.12:y>kn-.12)})))})}
  // Zielpunkte: dieselbe Rechnung wie die Grafikkarte, nur für die groben Punkte
  skin(out){const B=this.fig.bones,R=this.fig.body.bones,K=this.N.K,p=this.p,I=this.fig.hose?.morphTargetInfluences,m=this.m;
    for(let k=0;k<K;k++){const i=k*3;let x=p[i],y=p[i+1],z=p[i+2];if(I)for(let q=0;q<m.length;q++){const w=I[q];if(w){x+=m[q][i]*w;y+=m[q][i+1]*w;z+=m[q][i+2]*w}}let X=0,Y=0,Z=0;
      for(let j=0;j<4;j++){const w=this.sw[k*4+j];if(!w)continue;const b=this.si[k*4+j],e=B[b].matrixWorld.elements,r=R[b].pos,a=x-r[0],c=y-r[1],d=z-r[2];X+=w*(e[0]*a+e[4]*c+e[8]*d+e[12]);Y+=w*(e[1]*a+e[5]*c+e[9]*d+e[13]);Z+=w*(e[2]*a+e[6]*c+e[10]*d+e[14])}
      out[i]=X;out[i+1]=Y;out[i+2]=Z}}
  normals(x,n){n.fill(0);const F=this.N.F;for(let t=0;t<F.length;t+=3){const a=F[t]*3,b=F[t+1]*3,c=F[t+2]*3,ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;n[a]+=X;n[a+1]+=Y;n[a+2]+=Z;n[b]+=X;n[b+1]+=Y;n[b+2]+=Z;n[c]+=X;n[c+1]+=Y;n[c+2]+=Z}
    for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}}
  step(dt){const N=this.N,K=N.K,x=this.x,v=this.v,t=this.t,t0=this.t0,w=this.w,free=N.free;this.skin(t);
    let far=this.fresh;if(!far)for(let k=0;k<K*3;k+=57)if(Math.abs(t[k]-t0[k])>.45){far=true;break}
    if(far){x.set(t);v.fill(0);t0.set(t);this.fresh=false}
    dt=Math.min(dt,.05);if(dt<1e-5){return}
    const n=Math.max(1,Math.ceil(dt*this.hz)),h=dt/n,ea=this.ea,eb=this.eb,el=this.el,M=ea.length;
    for(let e=0;e<M;e++){const a=ea[e]*3,b=eb[e]*3;el[e]=Math.hypot(t[a]-t[b],t[a+1]-t[b+1],t[a+2]-t[b+2])}
    this.normals(x,this.nx);const nx=this.nx,B=this.fig.bones,ps=this.prev??=new Float32Array(K*3);
    for(let s=1;s<=n;s++){const f=s/n,kp=1-Math.exp(-h*16),dm=Math.exp(-h*2.2);ps.set(x);
      for(let k=0;k<K;k++){const i=k*3,tx=t0[i]+(t[i]-t0[i])*f,ty=t0[i+1]+(t[i+1]-t0[i+1])*f,tz=t0[i+2]+(t[i+2]-t0[i+2])*f;if(!w[k]){x[i]=tx;x[i+1]=ty;x[i+2]=tz;continue}
        // Luftwiderstand wirkt quer zur Stofffläche: das gibt das Flattern
        const vn=v[i]*nx[i]+v[i+1]*nx[i+1]+v[i+2]*nx[i+2],c=Math.min(.6,h*7*(1+Math.abs(vn)))*vn;v[i]=(v[i]-nx[i]*c)*dm;v[i+1]=(v[i+1]-nx[i+1]*c)*dm-3.2*h;v[i+2]=(v[i+2]-nx[i+2]*c)*dm;
        x[i]+=v[i]*h;x[i+1]+=v[i+1]*h;x[i+2]+=v[i+2]*h;
        // Rückstellung zur Schnittform, je freier desto schwächer; danach Höchstabstand
        const st=kp*(1.15-Math.min(1,free[k]*7));x[i]+=(tx-x[i])*st;x[i+1]+=(ty-x[i+1])*st;x[i+2]+=(tz-x[i+2])*st;
        const dx=x[i]-tx,dy=x[i+1]-ty,dz=x[i+2]-tz,d=Math.hypot(dx,dy,dz),m=free[k];if(d>m){const q=m/d;x[i]=tx+dx*q;x[i+1]=ty+dy*q;x[i+2]=tz+dz*q}}
      for(let it=0;it<this.it;it++)for(let e=0;e<M;e++){const A=ea[e],C=eb[e],wa=w[A],wb=w[C],a=A*3,b=C*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,L=el[e];let q=d>L*1.02?d-L*1.02:d<L*.86?(d-L*.86)*.35:0;if(!q)continue;q/=d*(wa+wb);const ka=q*wa,kb=q*wb;x[a]+=dx*ka;x[a+1]+=dy*ka;x[a+2]+=dz*ka;x[b]-=dx*kb;x[b+1]-=dy*kb;x[b+2]-=dz*kb}
      for(const[i0,i1,r0,r1,R0,R1,li]of this.caps){const a=B[i0].matrixWorld.elements,b=B[i1].matrixWorld.elements,ax=a[12],ay=a[13],az=a[14],bx=b[12]-ax,by=b[13]-ay,bz=b[14]-az,bb=1/(bx*bx+by*by+bz*bz);
        for(let h0=0;h0<li.length;h0++){const k=li[h0],i=k*3,px=x[i]-ax,py=x[i+1]-ay,pz=x[i+2]-az;let u=(px*bx+py*by+pz*bz)*bb;if(u<-.1||u>1.1)continue;u=u<0?0:u>1?1:u;const dx=px-bx*u,dy=py-by*u,dz=pz-bz*u,d2=dx*dx+dy*dy+dz*dz,j=N.part[k]===2,R0u=j?R0+(R1-R0)*u:r0+(r1-r0)*u;if(d2>.09||d2<1e-6)continue;{
          // nur wegschieben, wenn die Schnittform selbst außerhalb liegt
          const q0=t[i]-ax-bx*u,q1=t[i+1]-ay-by*u,q2=t[i+2]-az-bz*u,Tl=Math.sqrt(q0*q0+q1*q1+q2*q2),T2=j?Math.min(Tl,Math.max(R0u,Tl-.035)):Math.max(R0u,Tl-.010),d=Math.sqrt(d2);
          // durch das Bein gerutscht? Dann zurück auf die richtige Seite
          if(dx*q0+dy*q1+dz*q2<.55*d*Tl){x[i]=t[i];x[i+1]=t[i+1];x[i+2]=t[i+2];if(!j&&Tl<R0u){const q=R0u/(Tl+1e-6)-1;x[i]+=q0*q;x[i+1]+=q1*q;x[i+2]+=q2*q}continue}if(d<T2){const q=T2/d-1;x[i]+=dx*q;x[i+1]+=dy*q;x[i+2]+=dz*q}}}}
      const ih=1/h;for(let k=0;k<K;k++){const i=k*3;if(x[i+1]<.012)x[i+1]=.012;v[i]=clamp((x[i]-ps[i])*ih,-14,14);v[i+1]=clamp((x[i+1]-ps[i+1])*ih,-14,14);v[i+2]=clamp((x[i+2]-ps[i+2])*ih,-14,14)}}
    t0.set(t);this.normals(x,this.nx);this.normals(t,this.nt);const D=this.data,o=K*4;for(let k=0;k<K;k++){const i=k*3,j=k*4;for(let c=0;c<3;c++){D[j+c]=x[i+c]-t[i+c];D[o+j+c]=this.nx[i+c]-this.nt[i+c]}}
    this.tex.needsUpdate=true}
  reset(){this.fresh=true}
  dispose(){this.tex.dispose()}
}
// Verschiebung in den Vertex-Shader einbauen (Bild und Schatten)
export function clothShader(s,u){s.uniforms.uCl=u;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform highp sampler2D uCl;attribute vec4 ci,cw;vec3 clD(int r){ivec4 i=ivec4(ci+.5);return texelFetch(uCl,ivec2(i.x,r),0).xyz*cw.x+texelFetch(uCl,ivec2(i.y,r),0).xyz*cw.y+texelFetch(uCl,ivec2(i.z,r),0).xyz*cw.z+texelFetch(uCl,ivec2(i.w,r),0).xyz*cw.w;}')
  .replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nobjectNormal=normalize(objectNormal+clD(1));').replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed+=clD(0);')}
