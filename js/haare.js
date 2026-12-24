// Haare: einzelne Strähnen auf der Grundform, dazu Glanz entlang der Haarrichtung (statt eines Glanzpunkts wie auf Plastik).
import * as T from '../lib/three.min.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function straehnen(g,parts,bones,lod,ref){
  const at=n=>g.attributes[n],P=at('position').array,N=at('normal').array,U=at('uv').array,SI=at('skinIndex').array,SW=at('skinWeight').array,I=g.index.array,n0=P.length/3,bp=n=>{const b=bones.find(b=>b.n===n);return b&&V(...b.pos)},head=bp('head');
  let s=11;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,p=V(),n=V(),d=V(),w=V(),q=V(),c=V(head.x-.095,head.y+.135,0);
  const pony=[bp('pony1'),bp('pony2'),bp('pony3')],hasP=!!pony[0];if(hasP)pony.push(pony[2].clone().add(V(-.005,-.15,0)));
  // Haarrichtung: vom Wirbel am Hinterkopf nach außen, im Zopf an ihm entlang
  const flow=(x,isP)=>{if(isP){let i=0;while(i<2&&x.y<pony[i+1].y)i++;return d.copy(pony[i+1]).sub(pony[i]).normalize()}d.copy(x).sub(c);d.y-=.03;return d.addScaledVector(n,-d.dot(n)).normalize()};
  const pos=[],nor=[],uv=[],si=[],sw=[],tg=[],ix=[];const TG=new Float32Array(n0*3);
  for(const t of parts)for(let i=t.v0;i<t.v0+t.n;i++){p.fromArray(P,i*3);n.set(N[i*4],N[i*4+1],N[i*4+2]).normalize();flow(p,t.name==='pony').toArray(TG,i*3)}
  let q0=0;for(const t of parts){const isP=t.name==='pony',kurz=t.name==='kappe',nt=t.ni/3,ar=new Float32Array(nt);let S=0;const A=V(),B=V(),C=V();
    for(let k=0;k<nt;k++){A.fromArray(P,I[q0+k*3]*3);B.fromArray(P,I[q0+k*3+1]*3).sub(A);C.fromArray(P,I[q0+k*3+2]*3).sub(A);S+=B.cross(C).length();ar[k]=S}
    const Z=Math.round((isP?170:kurz?3600:800)*[1,.45,1.5][lod]),seg=isP?6:2;
    for(let z=0;z<Z;z++){const u=rnd()*S;let a=0,b=nt-1;while(a<b){const m=a+b>>1;ar[m]<u?a=m+1:b=m}const i=[0,1,2].map(e=>I[q0+a*3+e]);let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2}const W=[1-r1-r2,r1,r2];p.set(0,0,0);n.set(0,0,0);i.forEach((v,e)=>{p.x+=P[v*3]*W[e];p.y+=P[v*3+1]*W[e];p.z+=P[v*3+2]*W[e];n.x+=N[v*4]*W[e];n.y+=N[v*4+1]*W[e];n.z+=N[v*4+2]*W[e]});n.normalize();
      const v=i[0],len=isP?.05+rnd()*.06:kurz?.016+rnd()*.018:.012+rnd()*.022,br=(isP?.0026:.0017)*(.6+.8*rnd()),jx=(rnd()-.5)*(isP?.12:.24),up=isP?.0015+rnd()*.007:.001+rnd()*.003;
      const o=pos.length/3,D=flow(p,isP).clone();D.addScaledVector(w.crossVectors(D,n),jx).normalize();w.crossVectors(D,n).normalize();q.copy(p).addScaledVector(n,-.0008);
      const near=y=>{let bst=v,bd=9;if(!isP)return v;for(let h=0;h<14;h++){const j=t.v0+(rnd()*t.n|0),e=Math.abs(P[j*3+1]-y);if(e<bd){bd=e;bst=j}}return bst};
      for(let e=0;e<=seg;e++){const f=e/seg,h=br*(1-f)*(f<.01?.6:1),nv=near(q.y);for(const g2 of e<seg?[-1,1]:[0]){pos.push(q.x+w.x*h*g2,q.y+w.y*h*g2,q.z+w.z*h*g2);nor.push(n.x,n.y,n.z);uv.push(U[v*2],U[v*2+1]);for(let k=0;k<4;k++){si.push(SI[nv*4+k]);sw.push(SW[nv*4+k])}tg.push(D.x,D.y,D.z)}
        if(e<seg){const a0=o+e*2;if(e<seg-1)ix.push(a0,a0+1,a0+2,a0+1,a0+3,a0+2);else ix.push(a0,a0+1,a0+2)}
        if(isP)D.lerp(flow(q,true),.35).normalize();else D.addScaledVector(n,-.30/seg).normalize();if(!isP)D.y-=.05;q.addScaledVector(D,len/seg).addScaledVector(n,up/seg)}}
    q0+=t.ni}
  const m=pos.length/3,J=(a,b,K,sc=1)=>{const r=new K(a.length+b.length);r.set(a);for(let i=0;i<b.length;i++)r[a.length+i]=b[i]*sc;return r},NN=new Int16Array((n0+m)*4);NN.set(N);for(let i=0;i<m;i++)for(let k=0;k<3;k++)NN[(n0+i)*4+k]=nor[i*3+k]*32767;
  const G=new T.BufferGeometry(),Q=new T.BufferAttribute(J(P,pos,Float32Array),3);G.setAttribute('position',Q);G.setAttribute('rest',Q);G.setAttribute('normal',new T.BufferAttribute(NN,4,true));G.setAttribute('uv',new T.BufferAttribute(J(U,uv,Uint16Array),2,true));G.setAttribute('skinIndex',new T.BufferAttribute(J(SI,si,Uint8Array),4));G.setAttribute('skinWeight',new T.BufferAttribute(J(SW,sw,Uint8Array),4,true));G.setAttribute('tg',new T.BufferAttribute(J(TG,tg,Float32Array),3));
  const all=n0+m>65535?new Uint32Array(I.length+ix.length):new Uint16Array(I.length+ix.length);all.set(I);for(let i=0;i<ix.length;i++)all[I.length+i]=ix[i]+n0;G.setIndex(new T.BufferAttribute(all,1));G.boundingSphere=g.boundingSphere;G.userData=g.userData;return G}
// Zwei Glanzbänder quer zum Haar: ein helles schmales und ein breites in Haarfarbe
export function haarShader(s){
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 tg;varying vec3 vTg;').replace('#include <project_vertex>','#include <project_vertex>\nvTg=(modelViewMatrix*skinMatrix*vec4(tg,0.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTg;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{vec3 T0=normalize(vTg),Vv=normalize(vViewPosition);float j=ns(vRest*vec3(900.,60.,900.))-.5;vec3 Ta=normalize(T0+normal*(.10+j*.35)),Tb=normalize(T0+normal*(-.12+j*.5));vec3 hs1=vec3(0.),hs2=vec3(0.);
#pragma unroll_loop_start
for(int i=0;i<NUM_DIR_LIGHTS;i++){{vec3 L=directionalLights[i].direction,H=normalize(L+Vv);float a=dot(Ta,H),b=dot(Tb,H),f=saturate(dot(normal,L)*.7+.3);vec3 C=directionalLights[i].color*f;hs1+=C*pow(1.-a*a,60.);hs2+=C*pow(1.-b*b,14.);}}
#pragma unroll_loop_end
reflectedLight.directSpecular+=(hs1*.018+hs2*(diffuseColor.rgb*.8+.002));}
#endif`)}
