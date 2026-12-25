// Stufe „Sehr niedrig“ für schwache Handys. Spielregeln, Gegner und Bewegungen bleiben gleich, nur das Bild wird billiger.
// 1. Die Halle samt Publikum wird beim Start EINMAL rundum fotografiert und steht danach als Rundbild hinter der Matte (ein Auftrag statt rund 80).
// 2. Kein Schattenbild (die Figuren werden sonst doppelt gezeichnet), dafür kräftigere Kontaktschatten unter den Füßen.
// 3. Einfaches Licht: zwei Lampen ohne Glanz statt vier mit Glanz und Spiegelumgebung.
import * as T from '../lib/three.min.js';
export const LEICHT=!!globalThis.STUFE?.leicht;
const KURZ=`#include <lights_physical_pars_fragment>
#undef RE_Direct
#define RE_Direct RE_Direct_Leicht
#undef RE_IndirectDiffuse
#define RE_IndirectDiffuse RE_IndirectDiffuse_Leicht
#undef RE_IndirectSpecular
void RE_Direct_Leicht(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){reflectedLight.directDiffuse+=saturate(dot(geometryNormal,directLight.direction))*directLight.color*BRDF_Lambert(material.diffuseContribution);}
void RE_IndirectDiffuse_Leicht(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){reflectedLight.indirectDiffuse+=irradiance*BRDF_Lambert(material.diffuseContribution);}`;
// Für die Figuren: gleiche Farben, Falten und Verschattung, aber ohne Glanzrechnung
export const kurz=s=>{if(LEICHT)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',KURZ)};
const N=1024,MITTE=[0,1.4,0],RW=12.5;
export function halleAlsBild(scene,R,A,q){
  const g=A.floor.parent,karte=o=>[o.material].flat()[0]?.map,lebt=o=>o.isLight||o===A.floor||o===A.strip||karte(o)===A.led||karte(o)===A.sct||o.isSprite;
  const weg=g.children.filter(o=>!lebt(o)),aus=new Set([...(A.props||[]),...(A.off||[]).map(o=>o.im)]);
  // Leute am Mattenrand stünden im Rundbild falsch: weglassen. Alles Lebendige kommt nicht mit aufs Foto
  const zu=[...scene.children.filter(o=>o!==g&&!o.isLight),...g.children.filter(o=>!o.isLight&&(lebt(o)||aus.has(o)))].filter(o=>o.visible);zu.forEach(o=>o.visible=false);
  const rt=new T.WebGLCubeRenderTarget(N,{format:T.RGBFormat,type:T.UnsignedInt101111Type,generateMipmaps:false,minFilter:T.LinearFilter}),k=new T.CubeCamera(.1,60,rt);k.position.set(...MITTE);A.show=0;A.update(.016,0,null);k.update(R,scene);zu.forEach(o=>o.visible=true);
  for(const o of weg)g.remove(o);const frei=new Set();for(const w of weg)w.traverse(o=>{o.geometry?.dispose();for(const m of[o.material].flat())if(m)frei.add(m)});for(const m of frei)m.dispose();
  // Rundbild auf Boden und Rängen: an der echten Stelle, darum verschiebt es sich beim Schwenken fast wie die echte Halle
  const m=new T.ShaderMaterial({side:2,depthWrite:false,uniforms:{b:{value:rt.texture},t:A.cu.t,e:A.cu.e},vertexShader:`varying vec3 w;void main(){w=position-vec3(${MITTE.map(x=>x.toFixed(2))});gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    // Beim Jubel wippen die Ränge: das Bild wird dort leicht auf und ab geschoben
    fragmentShader:`uniform samplerCube b;uniform float t;uniform vec2 e;varying vec3 w;void main(){vec3 d=w;float r=step(-1.2,d.y)*step(d.y,3.2),a=d.x*9.+d.z*7.;d.y+=r*sin(a*1.7+t*9.)*.10*max(0.,(d.x<0.?e.x:e.y)-.12);gl_FragColor=vec4(textureCube(b,d).rgb,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  const boden=new T.CircleGeometry(RW,48);boden.rotateX(-Math.PI/2);boden.translate(0,-.5,0);const wand=new T.CylinderGeometry(RW,RW,14.5,48,1,true);wand.translate(0,6.75,0);
  A.rund=[boden,wand].map(x=>{const o=new T.Mesh(x,m);o.frustumCulled=false;o.renderOrder=0;g.add(o);return o});
  g.traverse(o=>{if(karte(o)===A.led||karte(o)===A.sct)o.renderOrder=1});A.floor.renderOrder=-2;A.strip.renderOrder=-2;
  A.crowd=[];A.beams=[];A.off=null;A.props=[];
  // Matte: nur Farbbild und einfaches Licht
  const alt=A.floor.material;A.floor.material=[new T.MeshLambertMaterial({color:0x0d1017}),new T.MeshLambertMaterial({map:A.fm.map}),alt[2]];A.fm.normalMap?.dispose();A.floor.receiveShadow=false;
  // Licht: Haupt- und Frontlicht bleiben, die farbigen Gegenlichter gehen, Himmelslicht gleicht die fehlende Spiegelumgebung aus
  const L=scene.children.filter(o=>o.isDirectionalLight);L[0].castShadow=false;for(const l of L.slice(2))scene.remove(l);R.shadowMap.enabled=false;scene.environment?.dispose?.();scene.environment=null;
  const u0=A.update;A.update=(dt,t,cam)=>{u0(dt,t,cam);A.hemi.intensity=A.hemi.intensity*3.4};
  const b0=A.blob;A.blob=(i,x,z,y,h,w,l,o)=>b0(i,x,z,y,h,w*1.15,l*1.15,Math.min(1,o*1.45))}
