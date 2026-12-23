// Lädt die Körpermodelle und baut daraus bewegliche 3D-Figuren.
import * as T from '../lib/three.min.js';
const cache={};
export async function loadBody(sex,lod=0){
  const k=sex+lod;if(cache[k])return cache[k];
  return cache[k]=(async()=>{
    const base=new URL('../data/',import.meta.url);
    const [meta,buf]=await Promise.all([fetch(new URL(`body_${k}.json`,base)).then(r=>r.json()),fetch(new URL(`body_${k}.bin`,base)).then(r=>r.arrayBuffer())]);
    const byMat={};
    for(const p of meta.parts)(byMat[p.mat]??=[]).push(p);
    const geos={};
    for(const mat in byMat){
      const ps=byMat[mat];const n=ps.reduce((s,p)=>s+p.n,0),ni=ps.reduce((s,p)=>s+p.ni,0);
      const P=new Float32Array(n*3),N=new Int8Array(n*4),A=new Uint8Array(n*4),SI=new Uint8Array(n*4),SW=new Uint8Array(n*4),I=n>65535?new Uint32Array(ni):new Uint16Array(ni);
      const uv=mat==7?new Float32Array(n*2):null;let v=0,q=0;
      for(const p of ps){
        const a=new Uint16Array(buf,p.o[0],p.n*3),b=new Int8Array(buf,p.o[1],p.n*3),c=new Uint8Array(buf,p.o[2],p.n);
        SI.set(new Uint8Array(buf,p.o[3],p.n*4),v*4);SW.set(new Uint8Array(buf,p.o[4],p.n*4),v*4);
        const ix=p.i32?new Uint32Array(buf,p.o[5],p.ni):new Uint16Array(buf,p.o[5],p.ni);
        for(let i=0;i<p.n;i++){const o=(v+i)*3,w=(v+i)*4;
          for(let d=0;d<3;d++){P[o+d]=p.lo[d]+a[i*3+d]/65535*p.sc;N[w+d]=b[i*3+d]}
          A[w]=A[w+1]=A[w+2]=c[i];A[w+3]=255;
          if(uv){uv[(v+i)*2]=.5-Math.atan2(P[o+2],P[o]+.02)/(Math.PI*1.1);uv[(v+i)*2+1]=(P[o+1]-meta.lm.hy-1.55)/.22}}
        for(let i=0;i<p.ni;i++)I[q+i]=ix[i]+v;
        v+=p.n;q+=p.ni;}
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));
      g.setAttribute('color',new T.BufferAttribute(A,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.BufferAttribute(SW,4,true));
      g.setAttribute('rest',g.attributes.position);
      if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2));
      g.setIndex(new T.BufferAttribute(I,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3);
      geos[mat]=g;
    }
    const id={};meta.bones.forEach((b,i)=>id[b.n]=i);
    return {meta,geos,id,bones:meta.bones,lm:meta.lm,s:meta.s,sex};
  })();
}
// Stoffstruktur: feines Gewebe direkt im Shader, ohne Bilddatei
let QL=2; // Grafikstufe: feine Stoffstruktur kostet auf Handys zu viel
function detail(m,freq,amp,kind,deco=''){
  const ql=QL,lite=ql<1,mid=ql<2;
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;varying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRest;
float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float hgt(vec3 p){${kind==='weave'?`vec3 q=p*${freq.toFixed(1)};${mid?'return sin(q.x+q.z)*sin(q.y)*.6-abs(ns(p*vec3(30.,17.,30.))*2.-1.)*12.;':'float r1=abs(ns(p*vec3(30.,17.,30.))*2.-1.),r2=abs(ns(p*vec3(52.,40.,52.)+7.)*2.-1.);return sin(q.x+q.z)*sin(q.y)*.5+ns(p*260.)*.6-r1*11.-r2*4.;'}`:`return ns(p*${freq.toFixed(1)})+.5*ns(p*${(freq*2.3).toFixed(1)});`}}`)
    .replace('#include <color_fragment>','#include <color_fragment>\n'+deco).replace('#include <normal_fragment_maps>',lite?'#include <normal_fragment_maps>':`#include <normal_fragment_maps>
{float fw=max(length(dFdx(vRest)),length(dFdy(vRest)));float fade=clamp(1.-fw*${(freq*.35).toFixed(1)},0.,1.);
if(fade>0.){float h0=hgt(vRest);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=hgt(vRest+dFdx(vRest))-h0,hy=hgt(vRest+dFdy(vRest))-h0;
vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(hx*r1+hy*r2);normal=normalize(abs(dt)*normal-gr*${amp.toFixed(5)}*fade);}}`);
  };
  m.customProgramCacheKey=()=>kind+freq+amp+deco+ql;return m;
}
// Weiße Zierstreifen und Ring auf der Weste, gestochen scharf im Shader gezeichnet
const hogu=s=>`{float y=vRest.y/${s.toFixed(3)},z=vRest.z/${s.toFixed(3)},az=abs(z),fw=fwidth(y)+fwidth(az)+1e-5;
#define LN(d,w) (1.-smoothstep((w)-fw*.5,(w)+fw*.5,abs(d)))
if(y<1.46){float w=max(LN(y-1.052,.0075),LN(y-1.069,.0022));float fr=step(.03,vRest.x);
float ch=y-1.30+az*.55;w=max(w,fr*step(az,.125)*max(LN(ch,.0075),LN(ch+.02,.0024)));
float r=length(vec2(y-1.205,z));w=max(w,fr*max(LN(r-.03,.0032),1.-smoothstep(.0085,.0085+fw,r)));
w=max(w,(1.-fr)*step(.03,az)*LN(y-1.33+az*.25,.0075));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82)*vColor.r,w);}
else{float w=LN(az-.006,.0026)*step(vRest.y,9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82),w*.9);}}`;
export const TEAM={blue:0x1453c4,red:0xc4161f};
export function makeFigure(body,opt){
  QL=opt.q??2;
  const S=o=>new T.MeshStandardMaterial({vertexColors:true,...o});
  const team=TEAM[opt.team]||opt.team;
  const mats=[detail(S({color:0xf3f2ee,roughness:.95,envMapIntensity:.6}),1500,.00022,'weave'),detail(S({color:0x15161a,roughness:.8}),1500,.0002,'weave'),detail(S({color:0x111216,roughness:.62}),900,.0003,'weave'),
    detail(S({color:team,roughness:.42}),420,.00028,'leather',hogu(body.s)),S({color:0x18191d,roughness:.7}),S({color:opt.skin||0xd9a583,roughness:.55}),detail(S({color:0xf4f4f2,roughness:.6}),420,.0002,'leather'),
    S({color:0xffffff,roughness:.52}),S({color:opt.hair||0x1d1410,roughness:.5}),detail(S({color:0xf3f2ee,roughness:.95,envMapIntensity:.6}),1500,.00022,'weave')];if(opt.referee){mats[0].color.set(0xb9cfe6);mats[9].color.set(0x141c2e);mats[1].color.set(0x22304a);mats[2].color.set(0x0c0f16);mats[6].color.set(0x0e1118)}
  const bones=body.bones.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b});
  const inv=body.bones.map(b=>new T.Matrix4().makeTranslation(-b.pos[0],-b.pos[1],-b.pos[2]));
  const skel=new T.Skeleton(bones,inv);const group=new T.Group();const meshes=[];
  for(const k in body.geos){if(opt.referee&&(k==3||k==4))continue;const m=new T.SkinnedMesh(body.geos[k],mats[k]);m.bind(skel,new T.Matrix4());m.bindMode='detached';m.frustumCulled=false;m.castShadow=k!=1&&k!=4;m.receiveShadow=true;m.userData.mat=+k;group.add(m);meshes.push(m)}
  body.bones.forEach((b,i)=>bones[i].matrixWorld.makeTranslation(...b.pos));
  return {group,mats,bones,skel,meshes,body};
}
