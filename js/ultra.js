// Licht für starke Grafikkarten: Schatten, die nah am Fuß scharf sind und mit dem Abstand weich auslaufen,
// und Licht, das von der farbigen Matte auf die Kämpfer zurückfällt.
import * as T from '../lib/three.min.js';
export const BOUNCE={uBn:{value:new T.Color(0,0,0)}};
// Rücklicht der Matte: je weiter eine Fläche nach unten zeigt und je tiefer sie liegt, desto mehr
export const bounceShader=f=>f.replace('#include <common>','#include <common>\nuniform vec3 uBn;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 upV=viewMatrix[1].xyz;upV=vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2]);float dn=clamp(.5-.62*dot(normal,upV),0.,1.);float hy=cameraPosition.y+dot(-vViewPosition,upV);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uBn*dn*dn*exp(-max(hy,0.)*.95);}`);
export function softShadows(){
  const c=T.ShaderChunk.shadowmap_pars_fragment,i=c.lastIndexOf('float getShadow( sampler2D shadowMap'),a=c.indexOf('float depth = textureLod( shadowMap',i),e=c.indexOf('#endif',a)+6;
  if(i<0||a<0)return false;
  T.ShaderChunk.shadowmap_pars_fragment=c.slice(0,a)+`
    // Suche nach dem Schattenwerfer, daraus die Breite des Halbschattens
    float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,z=shadowCoord.z,bs=0.,bn=0.;
    for(int k=0;k<14;k++){float t=float(k)*2.3999632+ph,r=sqrt((float(k)+.5)/14.)*.012;float d=textureLod(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r,0.).r;if(d<z-r*.05){bs+=d;bn+=1.;}}
    if(bn>.5){float w=clamp((z-bs/bn)*.062,.0006,.012);float s=0.;for(int k=0;k<28;k++){float t=float(k)*2.3999632+ph,r=sqrt((float(k)+.5)/28.)*w;s+=step(z-r*.06,textureLod(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r,0.).r);}shadow=s/28.;}`+c.slice(e);
  return true}
