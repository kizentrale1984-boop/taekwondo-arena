// Lädt die Kämpfermodelle (gebaut mit tools/figur) und setzt daraus bewegliche 3D-Figuren zusammen.
import * as T from '../lib/three.min.js';
import {RUHE} from './mimik.js';
import {mundInnen} from './face.js';
import {guertelAnlegen} from './guertel.js';
import {straehnen,haarShader} from './haare.js';
import {BOUNCE,bounceShader} from './ultra.js';
import {kurz} from './leicht.js';
import {sweatU,sweatShader,lidShader} from './schweiss.js';
import {clothNet,Cloth,clothShader,faltenShader,FALTENKOPF} from './stoff.js';
const cache={},base=new URL('../data/',import.meta.url);
const HEAD=['skin','lash','teeth','tongue'];
export async function loadBody(sex,lod=0){
  const k=sex+lod;if(cache[k])return cache[k];
  return cache[k]=(async()=>{
    const [meta,buf]=await Promise.all([HOLE(`fig_${k}.json`).then(b=>JSON.parse(new TextDecoder().decode(b))),HOLE(`fig_${k}.bin`)]);
    const by={};for(const p of meta.parts)(by[p.mat+(p.ref?'R':'')]??=[]).push(p);
    const geos={},bp3=x=>meta.bones.find(b=>b.n===x).pos;
    for(const mat in by){
      const ps=by[mat],n=ps.reduce((s,p)=>s+p.n,0),ni=ps.reduce((s,p)=>s+p.ni,0),nm=Math.max(...ps.map(p=>p.morph?.length||0));
      const P=new Float32Array(n*3),N=new Int16Array(n*4),U=new Uint16Array(n*2),SI=new Uint8Array(n*4),SW=new Uint8Array(n*4),I=n>65535?new Uint32Array(ni):new Uint16Array(ni);
      const KD=mat==='gear'||mat==='limb'?new Float32Array(n):null,bp=x=>meta.bones.find(b=>b.n===x).pos,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},MP=[...Array(nm)].map(()=>new Float32Array(n*3)),MN=[...Array(nm)].map(()=>new Float32Array(n*3));let v=0,q=0;
      for(const p of ps){const a=new Uint16Array(buf,p.o[0],p.n*3);for(let i=0;i<p.n*3;i++)P[v*3+i]=p.lo[i%3]+a[i]/65535*p.sc;
        N.set(new Int16Array(buf,p.o[1],p.n*4),v*4);U.set(new Uint16Array(buf,p.o[2],p.n*2),v*2);SI.set(new Uint8Array(buf,p.o[3],p.n*4),v*4);SW.set(new Uint8Array(buf,p.o[4],p.n*4),v*4);
        const ix=p.i32?new Uint32Array(buf,p.o[5],p.ni):new Uint16Array(buf,p.o[5],p.ni);for(let i=0;i<p.ni;i++)I[q+i]=ix[i]+v;
        p.morph?.forEach(([s,o1,o2],j)=>{const d=new Int16Array(buf,o1,p.n*3),e=new Int8Array(buf,o2,p.n*3);for(let i=0;i<p.n*3;i++){MP[j][v*3+i]=d[i]/32767*s;MN[j][v*3+i]=e[i]/127*2}});
        if(mat==='gear'){const k=p.name==='belt'?1:p.name==='collar'?2:p.name==='hogu'||p.name==='laces'?3:p.name.startsWith('sock')?4:0,a=bp('footL')[1];for(let i=0;i<p.n;i++)KD[v+i]=k===4?4+sm(a+.012,a+.05,P[(v+i)*3+1])+1.3*sm(a+.03,a+.055,P[(v+i)*3+1]):k}
        // Haut, die unter Hose oder Ärmel liegt, darf nie durch den Stoff scheinen: im Tiefenbild etwas nach hinten
        if(mat==='limb'){const S=p.name.at(-1),ft=p.name.startsWith('foot'),a=bp((ft?'foot':'hand')+S),e=bp((ft?'shin':'farm')+S),l=Math.hypot(e[0]-a[0],e[1]-a[1],e[2]-a[2]);
          // Wade steckt immer in der Hose: weglassen, dann kann sie nie durch den Stoff kommen
          if(ft){const hoch=i=>{const j=i*3;return((P[j]-a[0])*(e[0]-a[0])+(P[j+1]-a[1])*(e[1]-a[1])+(P[j+2]-a[2])*(e[2]-a[2]))/l>.14};let k=q;for(let i=q;i<q+p.ni;i+=3){const A=I[i],B=I[i+1],D=I[i+2];if(hoch(A)&&hoch(B)&&hoch(D))continue;I[k++]=A;I[k++]=B;I[k++]=D}I.fill(I[q],k,q+p.ni)}
          for(let i=0;i<p.n;i++){const j=(v+i)*3,t=((P[j]-a[0])*(e[0]-a[0])+(P[j+1]-a[1])*(e[1]-a[1])+(P[j+2]-a[2])*(e[2]-a[2]))/l;KD[v+i]=ft?1.4*sm(.010,.045,t)+1.3*sm(.020,.055,t):sm(-.005,.03,t)+.8*sm(.045,.09,t);
            // Lange Zacken am oberen Rand der Wade ragten bis 21 cm hoch und stachen beim Tritt durch die Hose: auf 14 cm kürzen und nach innen ziehen
            if(!ft&&t>.07){const g=1-.35*sm(.07,.15,t);for(let c=0;c<3;c++){const b=a[c]+(e[c]-a[c])/l*t;P[j+c]=b+(P[j+c]-b)*g}}
            if(ft&&t>.14)for(let c=0;c<3;c++){const ax=(e[c]-a[c])/l,q=P[j+c]-a[c]-ax*t;P[j+c]=a[c]+ax*.14+q*.7}}}
p.v0=v;
        // Hosensaum auf Knöchelhöhe: So sticht die Ferse nicht mehr durch den Stoff. Sauberer Schnitt durch die Dreiecke, sonst franst der Saum beim Tritt aus
        if(p.name==='hose'){const cut=bp('footL')[1]*1.5,hoch=i=>P[i*3+1]>=cut,alt=I.slice(q,q+p.ni),leer=[],E=new Map();for(let i=v;i<v+p.n;i++)if(!hoch(i))leer.push(i);
          // neue Punkte auf den Kanten; sie nehmen die Plätze der weggeschnittenen ein, gerechnet wird aus Kopien
          const K=A=>A.slice(v*(A.length/n),(v+p.n)*(A.length/n)),kP=K(P),kN=K(N),kU=K(U),kI=K(SI),kW=K(SW),kM=MP.map(K),kD=MN.map(K);let k=q;
          const punkt=(o,u)=>{const e=o*65536*4+u,x=E.get(e);if(x!==undefined)return x;const s=leer.pop();if(s===undefined)return u;E.set(e,s);const a=o-v,b=u-v,t=(kP[a*3+1]-cut)/(kP[a*3+1]-kP[b*3+1]),m=(A,B,z)=>{for(let j=0;j<z;j++)A[s*z+j]=B[a*z+j]+(B[b*z+j]-B[a*z+j])*t};m(P,kP,3);m(N,kN,4);m(U,kU,2);MP.forEach((A,i)=>m(A,kM[i],3));MN.forEach((A,i)=>m(A,kD[i],3));
            const w=new Map();for(let j=0;j<4;j++){w.set(kI[a*4+j],(w.get(kI[a*4+j])||0)+kW[a*4+j]*(1-t));w.set(kI[b*4+j],(w.get(kI[b*4+j])||0)+kW[b*4+j]*t)}const l=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),S=l.reduce((x,y)=>x+y[1],0);let rest=255;for(let j=0;j<4;j++){SI[s*4+j]=l[j]?.[0]||0;SW[s*4+j]=l[j]?Math.round(l[j][1]/S*255):0;rest-=SW[s*4+j]}SW[s*4]+=rest;return s},oben=new Uint8Array(p.n);for(let i=0;i<p.n;i++)oben[i]=hoch(v+i)?1:0;
          for(let i=0;i<alt.length;i+=3){let a=alt[i],b=alt[i+1],c=alt[i+2];const z=oben[a-v]+oben[b-v]+oben[c-v];if(!z)continue;if(z===3){I[k++]=a;I[k++]=b;I[k++]=c;continue}
            // so drehen, dass der einzelne Punkt vorn steht
            while(oben[a-v]!==(z===1?1:0)||oben[b-v]!==oben[c-v])[a,b,c]=[b,c,a];
            if(z===1){I[k++]=a;I[k++]=punkt(a,b);I[k++]=punkt(a,c)}else{const x=punkt(b,a),y=punkt(c,a);I[k++]=x;I[k++]=b;I[k++]=c;if(k+3<=q+p.ni){I[k++]=x;I[k++]=c;I[k++]=y}}}
          I.fill(I[q],k,q+p.ni);for(const i of leer)P[i*3+1]=cut}
        v+=p.n;q+=p.ni}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('uv',new T.BufferAttribute(U,2,true));g.setAttribute('skinIndex',new T.BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.BufferAttribute(SW,4,true));g.setAttribute('rest',new T.BufferAttribute(P,3));
      if(KD)g.setAttribute('kd',new T.BufferAttribute(KD,1));
      if(nm){g.morphTargetsRelative=true;g.morphAttributes.position=MP.map(a=>new T.BufferAttribute(a,3));g.morphAttributes.normal=MN.map(a=>new T.BufferAttribute(a,3))}
      g.setIndex(new T.BufferAttribute(I,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3);g.userData.names=ps[0].mnames;geos[mat]=mat.startsWith('hair')?straehnen(g,ps,meta.bones,lod):g;
      if(mat==='gear'){
        // Schiedsrichter und Betreuer tragen keine Handschuhe. Deren Form dient ihnen in Hautfarbe als ganze Hand.
        // Barfuß sind sie auch: Unter dem Fußschutz fehlt die Haut, dort klaffte am Knöchel eine Lücke. Die Form des Schutzes schließt sie
        {let q0=0;const L=[];for(const p of ps){if(p.name.startsWith('glove')||p.name.startsWith('sock'))L.push(...I.subarray(q0,q0+p.ni));q0+=p.ni}if(L.length){const h=g.clone();h.setIndex(new T.BufferAttribute(new I.constructor(L),1));h.boundingSphere=g.boundingSphere;geos.faustR=h}}
        let q0=0;for(const p of ps){if(p.name==='belt'){const h=g.clone();h.setIndex(new T.BufferAttribute(I.slice(q0,q0+p.ni),1));h.boundingSphere=g.boundingSphere;geos.beltR=h}q0+=p.ni}}}
    guertelAnlegen(geos,meta.parts,lod===2);
    if(geos.skin)mundInnen(geos.skin,meta.lm);
    // Frau ohne Helm (Betreuerin): Oberkopf aus der Kopfhaut ableiten und mit Strähnen bedecken
    if(sex==='f'&&geos.hair&&!geos.hairR){const S=geos.skin,P=S.attributes.position.array,N=S.attributes.normal.array,I=S.index.array,[ex,ey]=bp3('eyeL'),sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},on=i=>{const x=P[i*3]-ex,y=P[i*3+1]-ey,z=Math.abs(P[i*3+2]);return y-(.058-sm(-.035,-.075,x)*.070-sm(-.10,-.15,x)*.065-sm(.045,.068,z)*.020*sm(-.06,-.03,x))},map=new Map(),V=[],F=[];
      for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]];if(t.some(v=>on(v)<0||P[v*3+1]<ey-.09))continue;for(const v of t){if(!map.has(v)){map.set(v,V.length);V.push(v)}F.push(map.get(v))}}
      const n=V.length,H=geos.hair,hp=by.hair.find(p=>p.name==='pony')||by.hair[0],hu=H.attributes.uv.array,j=hp.v0+(hp.n>>1),g=new T.BufferGeometry(),pa=new Float32Array(n*3),na=new Int16Array(n*4),ua=new Uint16Array(n*2),pick=(A,K,z)=>{const r=new K(n*z);V.forEach((v,i)=>{for(let k=0;k<z;k++)r[i*z+k]=A[v*z+k]});return r};
      V.forEach((v,i)=>{const h=.0015+.0075*sm(0,.012,on(v));for(let k=0;k<3;k++){pa[i*3+k]=P[v*3+k]+N[v*4+k]/32767*h;na[i*4+k]=N[v*4+k]}ua[i*2]=hu[j*2];ua[i*2+1]=hu[j*2+1]});
      g.setAttribute('position',new T.BufferAttribute(pa,3));g.setAttribute('normal',new T.BufferAttribute(na,4,true));g.setAttribute('uv',new T.BufferAttribute(ua,2,true));g.setAttribute('skinIndex',new T.BufferAttribute(pick(S.attributes.skinIndex.array,Uint8Array,4),4));g.setAttribute('skinWeight',new T.BufferAttribute(pick(S.attributes.skinWeight.array,Uint8Array,4),4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(F),1));g.boundingSphere=S.boundingSphere;
      geos.hairR=straehnen(g,[{name:'kappe',v0:0,n,ni:F.length}],meta.bones,lod)}
    // Bilder: Falten und Nähte (n), Verschattung/Rauheit/Teamfarbe (o), Farbe (a)
    const L=new T.TextureLoader(),tex={};const get=(n,srgb)=>new Promise((ok,no)=>L.load(new URL(`fig_${k}_${n}.webp`,base).href,t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=lod===1?4:lod===2?16:8;tex[n]=t;ok()},undefined,()=>no(new Error('Bild fehlt: '+n))));
    await Promise.all(['cloth_n','cloth_o','gear_n','gear_o','hair_n','hair_o','skin_n','skin_o','skin_a','limb_o','limb_a'].map(n=>get(n)).concat(get('gear_a',true)));
    const id={};meta.bones.forEach((b,i)=>id[b.n]=i);
    return {meta,geos,tex,id,bones:meta.bones,lm:meta.lm,s:meta.s,sex,lod};
  })();
}
const NOISE=`varying vec3 vRest;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// Feinstruktur (Gewebe, Leder) direkt im Shader; frag: Zusätze zur Farbe
function patch(m,{h,freq=1000,amp=0,color='',pars='',light=''}){
  m.onBeforeCompile=s=>{
    if(m.userData.logo)s.uniforms.uLogo={value:m.userData.logo};
    if(m.userData.cl)clothShader(s,m.userData.cl,m.userData.fein);
    if(m.userData.team){s.uniforms.uTeam=m.userData.team;s.uniforms.uBelt=m.userData.belt;s.uniforms.uKr=m.userData.kr;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float kd;varying float vKd;').replace('#include <begin_vertex>','#include <begin_vertex>\nvKd=kd;')
.replace('#include <project_vertex>',`#include <project_vertex>
{float sh=kd>3.5?-.022*(kd-4.):kd>2.5?.009:kd>.5&&kd<1.5?.065:0.;if(sh!=0.){vec4 q=projectionMatrix*(mvPosition+vec4(0.,0.,sh,0.));gl_Position.z=q.z/q.w*gl_Position.w;}}`)}
    // Westenkragen ist weicher Schaumstoff: Kommt das Kinn zu nah, gibt er nach, statt in den Mund zu ragen
    if(m.userData.kinn){const[x,y,h]=m.userData.kinn;s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
{float kw=dot(skinWeight,step(abs(skinIndex-vec4(${h}.)),vec4(.5)));if(kw<.01){vec3 kc=(getBoneMatrix(${h}.)*vec4(${x.toFixed(4)},${y.toFixed(4)},0.,1.)).xyz,kv=transformed-kc;float kl=length(kv);const float KR=.096,KA=.140;if(kl<KA)transformed=kc+kv/max(kl,.001)*(KR+kl*(KA-KR)/KA);}}`)}
    if(m.userData.unter)s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float kd;').replace('#include <project_vertex>','#include <project_vertex>\nif(kd>0.){vec4 q=projectionMatrix*(mvPosition-vec4(0.,0.,.026*kd,0.));gl_Position.z=q.z/q.w*gl_Position.w;}');
    if(m.userData.hals)s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>\n{float hk=1.-smoothstep(${(m.userData.hals-.05).toFixed(3)},${m.userData.hals.toFixed(3)},rest.y);if(hk>0.){vec4 q=projectionMatrix*(mvPosition-vec4(0.,0.,${m.userData.tiefH||'.022'}*hk,0.));gl_Position.z=q.z/q.w*gl_Position.w;}}`);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;varying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;');
    let f=s.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+pars+(h?`float hgt(vec3 p){${h}}`:''));
    if(color)f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+color);
    if(h)f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float fw=max(length(dFdx(vRest)),length(dFdy(vRest)));float fade=clamp(1.-fw*${(freq*.35).toFixed(1)},0.,1.);
if(fade>0.){float h0=hgt(vRest);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=hgt(vRest+dFdx(vRest))-h0,hy=hgt(vRest+dFdy(vRest))-h0;
vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(hx*r1+hy*r2);${m.userData.ruhig?`vec3 pb=gr*${amp.toFixed(6)}*fade;pb*=min(1.,.34*abs(dt)/max(length(pb),1e-14));normal=normalize(abs(dt)*normal-pb);`:`normal=normalize(abs(dt)*normal-gr*${amp.toFixed(6)}*fade);`}}}`);
    if(light)f=light(f);if(m.userData.cl&&m.userData.fein)f=faltenShader(f,T.ShaderChunk.normal_fragment_maps,T.ShaderChunk.aomap_fragment).replace('//FALTEN','').replace(/SCHUL([XYZ])/g,(_,a)=>m.userData.schulter['XYZ'.indexOf(a)].toFixed(4)).replace('float hgt(',FALTENKOPF+'\nfloat hgt(');
    s.fragmentShader=bounceShader(f);s.uniforms.uBn=BOUNCE.uBn;if(m.userData.sw)sweatShader(s,m.userData.sw,m.userData.face);if(m.userData.lid)lidShader(s,m.userData.lid);kurz(s)};
  const key=[h,freq,amp,color,light&&light.name].join('|');m.customProgramCacheKey=()=>key+(m.userData.cl?'|stoff':'')+(m.userData.fein?'|fein':'')+(m.userData.ruhig?'|ruhig'+m.userData.schulter:'')+(m.userData.kinn?'|kinn':'')+(m.userData.unter?'|unter':'')+(m.userData.hals?'|h'+m.userData.hals.toFixed(3)+(m.userData.tiefH||''):'')+(m.userData.sw?'|sw'+(m.userData.face?1:0):'')+(m.userData.lid?'|lid':'');return m}
// Haut: Licht läuft an der Schattengrenze weich und rötlich aus (wie echtes Unterhautgewebe)
function skinLight(f){const c=T.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/,'float nl0=dot(geometryNormal,directLight.direction);float dotNL=saturate(nl0);vec3 wr=vec3(.26,.13,.10);vec3 irradiance=saturate((nl0+wr)/(1.+wr))*directLight.color;').replace(/reflectedLight\.directSpecular \+= irradiance \*/,'reflectedLight.directSpecular += dotNL * directLight.color *');return f.replace('#include <lights_physical_pars_fragment>',c)}
// „Ultra“: Rotes Licht dringt am tiefsten in die Haut. Darum sieht es die feinen Unebenheiten kaum, Blau dagegen voll. Dünne Stellen leuchten im Gegenlicht
function hautFein(f){const c=T.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/,`float nl0=dot(geometryNormal,directLight.direction),nl1=dot(hautN,directLight.direction);float dotNL=saturate(nl0);vec3 wr=vec3(.34,.15,.09);vec3 nl=mix(vec3(nl0),vec3(nl1),vec3(.78,.42,.22));vec3 irradiance=saturate((nl+wr)/(1.+wr))*directLight.color;
irradiance+=vec3(.12,.030,.016)*pow(saturate(dot(geometryViewDir,-normalize(directLight.direction+hautN*.35))),3.)*directLight.color*pow(1.-saturate(dot(hautN,geometryViewDir)),1.5);`).replace(/reflectedLight\.directSpecular \+= irradiance \*/,'reflectedLight.directSpecular += dotNL * directLight.color *');
  return f.replace('#include <lights_physical_pars_fragment>','vec3 hautN;\n'+c).replace('#include <normal_fragment_maps>','hautN=normal;\n#include <normal_fragment_maps>')
   .replace('#include <roughnessmap_fragment>',`{float a=ns(vRest*70.),b=ns(vRest*210.+3.),c2=ns(vRest*26.+9.);diffuseColor.rgb*=vec3(1.03,.995,.955);diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.90,.86),smoothstep(.42,.85,a*.65+b*.35)*.65);diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,1.01,.92),smoothstep(.5,.9,c2)*.5);}
#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor*(.80+.34*ns(vRest*130.)),.24,1.);`)}
const haarLicht=f=>f;
// Westenform als Tabelle (12 Höhen, 24 Richtungen): Der Ärmel darf nicht in die Weste sinken
function weste(b){if(b.weste)return b.weste;const g=b.geos.gear,P=g.attributes.position.array,p=b.meta.parts.find(p=>p.name==='hogu');if(!p)return null;const c=b.bones[b.id.chest].pos,y0=1.06*b.s,y1=1.42*b.s,t=new Float32Array(12*24);for(let i=p.v0;i<p.v0+p.n;i++){const y=(P[i*3+1]-y0)/(y1-y0)*12;if(y<0||y>=12)continue;const x=P[i*3]-c[0]-.03,z=P[i*3+2],r=Math.hypot(x,z),a=((Math.atan2(z,x)/6.28319+1)*24|0)%24,k=(y|0)*24+a;t[k]=Math.max(t[k],r)}
  for(let k=0;k<288;k++)if(!t[k])t[k]=Math.max(t[(k+24)%288],t[(k+264)%288],.12);return b.weste={t,y0,y1,x:c[0]+.03,cx:b.id.chest}}
let LGT=null;
const VEREIN=(c,s)=>{const k=new T.Color(c);return`{float hB=1.-smoothstep(.4,.6,texture2D(aoMap,vAoMapUv).b);if(hB>.01){vec3 h=vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})*(.45+.55*aoC);vec2 q=vec2((vRest.x-.012)*sign(vRest.z),vRest.y-${(.63*s).toFixed(3)})/${(.165*s).toFixed(4)};float au=smoothstep(${(.125*s).toFixed(3)},${(.15*s).toFixed(3)},abs(vRest.z));vec4 l=textureGrad(uLogo,clamp(q+.5,0.,1.),dFdx(q),dFdy(q));float in1=step(max(abs(q.x),abs(q.y)),.495);h=mix(h,l.rgb*(.55+.45*aoC),l.a*au*in1);diffuseColor.rgb=mix(diffuseColor.rgb,h,hB);}}`};
export const TEAM={blue:0x0f4fc8,red:0xc8121c};
const lashTex=()=>{const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,128);g.fillStyle='#fff';
  // jedes Haar läuft spitz zu und biegt sich zur Schläfe; am Lidrand ein schmaler dunkler Saum
  for(let i=0;i<74;i++){const u=(i+Math.random()*.8)/74,x=u*1024,l=(52+Math.random()*50)*(.72+.28*Math.sin(Math.min(1,u*1.15)*Math.PI)),b=(u-.32)*46+(Math.random()-.5)*16,w=6+Math.random()*3.5;g.globalAlpha=.8+Math.random()*.2;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x+b*.2-w*.5,128-l*.55,x+b,128-l);g.quadraticCurveTo(x+b*.2+w*.5,128-l*.55,x+w,128);g.fill()}
  const G=g.createLinearGradient(0,128,0,112);G.addColorStop(0,'rgba(255,255,255,.9)');G.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=1;g.fillStyle=G;g.fillRect(0,112,1024,16);const t=new T.CanvasTexture(c);t.anisotropy=8;return t};let LT;
export function makeFigure(body,o){
  const q=o.q??2,X=body.tex,ref=o.referee,S=p=>new T.MeshStandardMaterial(p),nv=k=>new T.Vector2(k,k);
  const orm=(k,ao=1)=>({normalMap:X[k+'_n'],aoMap:X[k+'_o'],roughnessMap:X[k+'_o'],aoMapIntensity:ao,roughness:1});
  const AOC='float aoC=texture2D(aoMap,vAoMapUv).r;';
  const m={};
  // Vereinsanzug: weiße Jacke, dunkelblaue Hose, Logo außen auf beiden Oberschenkeln
  const vereinT=!ref&&o.verein?.logo?(LGT??=(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t})(new T.Texture(o.verein.logo))):null;
  const weave='vec3 q=p*1150.;return sin(q.x+q.z)*sin(q.y)*.55+ns(p*240.)*.5;';
  // „Ultra“: feiner Faserflaum auf dem Baumwollstoff, dünner Lack auf dem Leder
  const S2=p=>q>2?new T.MeshPhysicalMaterial({...p,sheen:o.fein?.09:.16,sheenRoughness:.55,sheenColor:new T.Color(.9,.93,1)}):S(p),S3=p=>q>2?new T.MeshPhysicalMaterial({...p,clearcoat:.28,clearcoatRoughness:.34}):S(p);
  m.cloth=patch(S2({color:o.cloth&&ref?o.cloth:ref?0xaec6e2:o.anzug!=null?o.anzug:o.fein?0xf0eee8:0xf4f3ef,...orm('cloth'),normalScale:nv(1.15),side:2,envMapIntensity:.75}),{h:o.fein?'vec3 q=p*2300.;vec3 w=q+ns(p*90.)*9.;return sin(w.x+w.z)*sin(w.y)*.16+ns(p*260.)*.5+ns(p*700.)*.42;':q>1?weave:'',freq:o.fein?2300:1150,amp:o.fein?.00011:.00018,color:AOC+`diffuseColor.rgb*=mix(vec3(.76,.77,.80),vec3(1.),smoothstep(.1,.85,aoC));`+(o.fein?'diffuseColor.rgb*=mix(vec3(.80,.81,.84),vec3(1.),smoothstep(.25,.95,aoC));':'')+(ref?'float hB=texture2D(aoMap,vAoMapUv).b;diffuseColor.rgb=mix(vec3(.018,.024,.045)*(.4+.6*aoC),diffuseColor.rgb,smoothstep(.4,.6,hB));':'')+(vereinT?VEREIN(o.verein.c,body.s):''),pars:vereinT?'uniform sampler2D uLogo;':''});if(vereinT){m.cloth.userData.logo=vereinT}if(o.fein){m.cloth.userData.ruhig=true;const u=body.bones[body.id.uarmR].pos;m.cloth.userData.schulter=[u[0],u[1],Math.abs(u[2])-.01]}
  m.gear=patch(S3({color:0xffffff,map:X.gear_a,...orm('gear'),envMapIntensity:.95}),{h:q>1?'return ns(p*620.)+.5*ns(p*1500.);':'',freq:620,amp:.00016,pars:'uniform vec3 uTeam,uBelt,uKr;varying float vKd;',color:`vec3 gO=texture2D(roughnessMap,vRoughnessMapUv).rgb;diffuseColor.rgb*=mix(vec3(1.),uTeam,smoothstep(.25,.75,gO.b));if(vKd>.5&&vKd<2.5){float lq=clamp(dot(diffuseColor.rgb,vec3(.33))/.03,.5,1.4);float tp=step(.12,diffuseColor.r-diffuseColor.b);if(vKd<1.5)diffuseColor.rgb=mix(uBelt*lq,diffuseColor.rgb,tp*step(dot(uBelt,vec3(1.)),.05));else diffuseColor.rgb=uKr*lq;}diffuseColor.rgb*=mix(vec3(.55),vec3(1.),smoothstep(.1,.9,gO.r));`});
  m.gear.userData.team={value:new T.Color(TEAM[o.team]??TEAM.blue)};m.gear.userData.belt={value:new T.Color(o.belt??0x0b0c10)};m.gear.userData.kr={value:new T.Color((o.belt??0x0b0c10)===0x0b0c10?0x0b0c10:0xe9e7e0)};
  m.skin=patch(o.fein?new T.MeshPhysicalMaterial({color:0xffffff,...orm('skin'),normalScale:nv(1.12),envMapIntensity:.8,sheen:.22,sheenRoughness:.42,sheenColor:new T.Color(.95,.62,.48)}):S({color:0xffffff,...orm('skin'),normalScale:nv(1),envMapIntensity:.7}),{h:q>1?'return ns(p*900.)+.6*ns(p*2100.);':'',freq:900,amp:o.fein?.00015:.00010,light:q>0?(o.fein?hautFein:skinLight):''});
  m.limb=patch(S({color:0xd9a583,map:X.limb_a,aoMap:X.limb_o,roughnessMap:X.limb_o,roughness:1,envMapIntensity:.7}),{light:q>0?(o.fein?hautFein:skinLight):'',color:'diffuseColor.rgb=diffuse*pow(sampledDiffuseColor.rgb*2.,vec3(2.2));'});
  m.limb.userData.unter=true;const eb=body.bones[body.id.eyeL]?.pos||[0,1.6,0];if(o.fein&&!ref&&body.geos.eye){const P=body.geos.eye.attributes.position;let r=0;for(let i=0;i<P.count;i++)if(P.getZ(i)*eb[2]>0)r=Math.max(r,Math.abs(P.getY(i)-eb[1]));m.skin.userData.lid={value:new T.Vector4(eb[0],eb[1],Math.abs(eb[2]),r)}}const sw=sweatU(T,[eb[0],eb[1],0],body.lm?.mouth?[body.lm.mouth[0],body.lm.mouth[1],body.lm.corner[0],body.lm.corner[2]]:[.034,-.07,.018,.024]);if(q>0&&o.sim!==false){m.skin.userData.sw=m.limb.userData.sw=sw;m.skin.userData.face=true}
  // Haut am Nacken liegt im Tiefenbild etwas weiter hinten, damit der Kragen sauber darüber sitzt
  if(ref)m.skin.userData.tiefH='.070'; // ohne Weste liegt die Jacke direkt auf der Brust
  m.skin.userData.hals=(body.bones[body.id.head]?.pos[1]||9)-.075;
  m.eye=o.fein&&!ref?new T.MeshPhysicalMaterial({color:0xffffff,roughness:.42,envMapIntensity:1.35,clearcoat:1,clearcoatRoughness:.045}):S({color:0xffffff,roughness:.09,envMapIntensity:1.1});
  // Iris liegt hinter der gewölbten Hornhaut: je nach Blickwinkel verschoben, gegenüber dem Licht heller. Bei eigenem Foto aus (uTief = 0)
  if(o.fein&&!ref){const tief=m.eye.userData.tief={value:1};m.eye.onBeforeCompile=s=>{s.uniforms.uTief=tief;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uTief;').replace('#include <map_fragment>',`#ifdef USE_MAP
{vec2 eu=vMapUv,q=eu-.5;float ir=1.-smoothstep(.17,.215,length(q));if(uTief>.5&&ir>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);float dt=ux.x*uy.y-uy.x*ux.y;if(abs(dt)>1e-12){vec3 tu=normalize((sx*uy.y-sy*ux.y)*sign(dt)),tv=normalize((sy*ux.x-sx*uy.x)*sign(dt)),ev=normalize(vViewPosition);eu-=clamp(vec2(dot(ev,tu),dot(ev,tv)),-.8,.8)*.050*ir;}}
vec4 sampledDiffuseColor=texture2D(map,eu);if(uTief>.5){vec2 p=eu-.5;float r=length(p),ii=smoothstep(.072,.095,r)*(1.-smoothstep(.17,.205,r));sampledDiffuseColor.rgb*=1.+ii*(.05+.5*smoothstep(.06,-.17,p.y));sampledDiffuseColor.rgb*=1.-.35*smoothstep(.14,.19,length(q))*(1.-smoothstep(.19,.235,length(q)));}diffuseColor*=sampledDiffuseColor;}
#endif`)};m.eye.customProgramCacheKey=()=>'augefein'}
  // Rückseite des Stoffs: Wo sich Falten kreuzen, sah man dunkle Flecken. Weißer Stoff lässt Licht durch, also bleibt er auch innen hell
  {const h=m.cloth.onBeforeCompile;m.cloth.onBeforeCompile=s=>{h(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','if(!gl_FrontFacing)outgoingLight=max(outgoingLight,diffuseColor.rgb*vec3(.50,.52,.57));\n#include <opaque_fragment>')}}
  m.hair=patch(S({color:o.hair||0x1a120d,...orm('hair'),roughness:1,normalScale:nv(.8),envMapIntensity:.28,side:2}),{light:haarLicht,color:AOC+'diffuseColor.rgb*=(.35+.65*aoC)*(.7+.6*ns(vRest*vec3(420.,30.,420.)));'});
  {const h=m.hair.onBeforeCompile;m.hair.onBeforeCompile=s=>{h(s);haarShader(s)}}
  if(o.fein&&!ref&&body.lm?.mouth)m.gear.userData.kinn=[eb[0]+body.lm.mouth[0]-.062,eb[1]+body.lm.mouth[1]-.012,body.id.head];
  m.belt=S({color:0x101218,roughness:.7});if(ref){m.faust=S({roughness:.62,envMapIntensity:.6,side:2});m.faust.color=m.limb.color}m.lash=S({color:0x120a07,roughness:.7,alphaMap:LT??=lashTex(),transparent:true,alphaTest:.04,depthWrite:false,side:2});m.teeth=S({color:0xded6c6,roughness:.22});m.tongue=S({color:0x8c3f3f,roughness:.35});
  let zb=null;if(body.geos.teeth){const p=body.geos.teeth.attributes.rest;let a=9,b=-9,x=-9;for(let i=0;i<p.count;i++){a=Math.min(a,p.getY(i));b=Math.max(b,p.getY(i));x=Math.max(x,p.getX(i))}zb=new T.Vector4((a+b)/2,(b-a)/2,x,0)}
  // Zähne und Zunge im Tiefenbild etwas nach hinten, damit sie nie durch Lippen oder Wangen stechen
  for(const k of['teeth','tongue']){m[k].onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=projectionMatrix*(mvPosition-vec4(0.,0.,.011,0.));gl_Position.z=q.z/q.w*gl_Position.w;}');
    // einzelne Zähne, Zahnfleisch und Schatten im Mund
    if(k==='teeth'&&zb){s.uniforms.uZb={value:zb};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;varying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uZb;varying vec3 vRest;').replace('#include <color_fragment>',`#include <color_fragment>
{float v=(vRest.y-uZb.x)/uZb.y,up=step(0.,v),av=abs(v),an=atan(vRest.z,vRest.x-uZb.z+.030)*(up>.5?4.2:5.4)+(up>.5?0.:.5),f=abs(fract(an)-.5)*2.;
float gap=smoothstep(.80,1.,f),gum=smoothstep(.50,.66,av+.16*f*f);diffuseColor.rgb*=1.-.42*gap*(1.-gum);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.13,.12),gum);
diffuseColor.rgb*=(up>.5?1.:.55)*mix(.25,1.,smoothstep(uZb.z-.030,uZb.z-.004,vRest.x));}`)}};m[k].customProgramCacheKey=()=>k}
  m.belt.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=projectionMatrix*(mvPosition+vec4(0.,0.,.028,0.));gl_Position.z=q.z/q.w*gl_Position.w;}')};m.belt.customProgramCacheKey=()=>'guertel';
  const bones=body.bones.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b});
  const skel=new T.Skeleton(bones,body.bones.map(b=>new T.Matrix4().makeTranslation(-b.pos[0],-b.pos[1],-b.pos[2])));
  const group=new T.Group(),meshes={},heads=[];let hose=null;
  for(const k in body.geos){const R=k.endsWith('R'),mat=R?k.slice(0,-1):k;if(R&&!ref||ref&&mat==='gear'||(q<1&&(mat==='tongue')))continue;
    let g=body.geos[k];if(mat==='cloth'&&q<1&&g.morphAttributes.position){g=g.clone();g.morphAttributes={}}
    const x=new T.SkinnedMesh(g,m[mat]);x.bind(skel,new T.Matrix4());x.bindMode='detached';x.frustumCulled=false;x.castShadow=!['eye','lash','teeth','tongue'].includes(mat);x.receiveShadow=!(o.fein&&!ref&&k==='eye');x.name=k;group.add(x);meshes[k]=x;
    if(HEAD.includes(mat)&&x.morphTargetInfluences)heads.push(x);if(k==='cloth'&&x.morphTargetInfluences)hose=x}
  // dunkle Mundhöhle, sonst sieht man bei offenem Mund durch den Kopf
  if(meshes.teeth&&body.lm?.mouth){const g=new T.SphereGeometry(1,14,10);g.scale(.030,.026,.027);g.translate(eb[0]+body.lm.mouth[0]-.036,eb[1]+body.lm.mouth[1]-.008,0);{const k=g.clone(),c=[eb[0]+body.lm.mouth[0]-.036,eb[1]+body.lm.mouth[1]-.008];k.translate(-c[0],-c[1],0);k.scale(.022/.030,.034/.026,.0205/.027);k.translate(c[0]-.005,c[1]-.004,0);g.morphAttributes.position=[k.attributes.position]} // beim Schrei schmaler, sonst ragt sie aus der Wange
    const n=g.attributes.position.count,si=new Uint8Array(n*4),w=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=body.id.head;w[i*4]=1}g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4));const x=new T.SkinnedMesh(g,m.hoehle=new T.MeshBasicMaterial({color:0x120505,side:T.BackSide}));x.bind(skel,new T.Matrix4());x.bindMode='detached';x.frustumCulled=false;x.name='hoehle';group.add(x);meshes.hoehle=x}
  body.bones.forEach((b,i)=>bones[i].matrixWorld.makeTranslation(...b.pos));
  const fig={fein:!!o.fein,group,mats:m,bones,skel,meshes,body,hose,ex:RUHE(),
    sweat(v,hot=v,t=0){sw.uSw.value=v;sw.uHot.value=hot;sw.uTm.value=t},mark(side,v){const k=side<0?'x':'y';sw.uMk.value[k]=Math.min(1,sw.uMk.value[k]+v)},clean(){sw.uMk.value.set(0,0)},
    face(e){const op=e.shout>.03||e.pain>.12||(e.freude||0)>.25||(e.atem||0)>.3;for(const k of['teeth','tongue','hoehle'])if(meshes[k])meshes[k].visible=op;if(meshes.hoehle)meshes.hoehle.morphTargetInfluences[0]=Math.min(1,Math.max(0,e.shout,.6*e.pain,.55*(e.freude||0),.35*(e.atem||0)));for(const h of heads){const I=h.morphTargetInfluences;I[0]=e.blink*(1-.75*e.pain);I[1]=e.shout*.82;I[2]=e.pain*(1-e.shout);I[3]=e.focus*(1-e.pain)*(1-e.shout);if(I.length>4){const k=(1-e.pain)*(1-e.shout*.8);I[4]=(e.freude||0)*k;I[5]=(e.trauer||0)*k;I[6]=(e.atem||0)*k*(1-.5*(e.freude||0));I[7]=(e.wach||0)*k*(1-e.blink)}}
      const f=e.freude||0;sw.uEx.value.set(Math.min(1,Math.max(e.focus*.55,e.shout*.8,e.pain)),Math.min(1,f*.8+e.pain+e.shout*.35),Math.min(1,f*.9+e.shout*.75+e.pain*.7),Math.min(1,(e.trauer||0)+(e.wach||0)*.7))},
    legs(bl,br,cl,cr){if(hose){const I=hose.morphTargetInfluences;I[0]=bl;I[1]=br;I[2]=cl;I[3]=cr}},
    dispose(){for(const k in m){if(k==='skin'||k==='eye')m[k].map?.dispose();m[k].dispose()}skel.dispose();meshes.hoehle?.geometry.dispose()}};
  // Stoffsimulation: am Handy mit gröberem Netz, auf „Niedrig“ ohne
  const grob=globalThis.matchMedia?.('(pointer:coarse)').matches; // Handy: etwas gröberes Stoffnetz, schont Akku und Wärme
  if(q>0&&(!ref||q>1)&&meshes.cloth&&o.cloth!==false&&o.sim!==false){body.net||clothNet(body,o.fein?.0255:q>2?.031:q>1?(grob?.045:.039):.058,!!o.fein);fig.cloth=new Cloth(fig,{fein:!!o.fein,weste:o.fein&&!ref?weste(body):null,it:q>2?7:q>1&&!grob?5:4,hz:q>2?150:q>1?110:62});const u={value:fig.cloth.tex};m.cloth.userData.cl=u;m.cloth.userData.fein=!!o.fein;const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:2});d.onBeforeCompile=s=>clothShader(s,u);d.customProgramCacheKey=()=>'stoffschatten';meshes.cloth.customDepthMaterial=d;const od=fig.dispose;const cl=fig.cloth;cl.off=()=>{cl.ende();cl.wk=null;cl.data.fill(0);cl.tex.needsUpdate=true;fig.cloth=null};fig.dispose=()=>{od();cl.dispose();d.dispose()}}
  return fig}
