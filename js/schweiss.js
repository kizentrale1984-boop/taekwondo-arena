// Lebendige Haut: Schweißperlen und Rinnsale, die mit der Anstrengung zunehmen, gerötete Wangen und Trefferspuren.
export const sweatU=(T,e,m)=>({uMo:{value:new T.Vector4(...m)},uSw:{value:0},uHot:{value:0},uMk:{value:new T.Vector2()},uTm:{value:0},uEx:{value:new T.Vector4()},uEy:{value:new T.Vector3(...e)}});
const F=`uniform float uSw,uHot,uTm;uniform vec2 uMk;uniform vec3 uEy;uniform vec4 uMo,uEx;
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
// Perlen: x = Höhe, y = Nässe
vec2 beads(vec3 p,float f,float n){vec3 q=p*f,i=floor(q);vec2 r=vec2(0.);for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int c=0;c<2;c++){vec3 o=i+vec3(a,b,c)-step(fract(q),vec3(.5));float k=h1(o);if(k>n)continue;vec3 ce=o+.5+(vec3(h1(o+7.1),h1(o+3.7),h1(o+9.3))-.5)*.5;float R=.16+.26*h1(o+1.9),d=length((q-ce)*vec3(1.,.86,1.))/R;if(d<1.){float u=sqrt(1.-d*d);r=max(r,vec2(u*R/f,smoothstep(0.,.35,u)));}}return r;}
// Rinnsale: Tropfen laufen langsam herab und hinterlassen eine nasse Spur
vec2 runs(vec3 p){vec2 r=vec2(0.);float an=atan(p.z-uEy.z,p.x-uEy.x+.085)*11.;for(int k=0;k<2;k++){float x=an+float(k)*.5+sin(p.y*70.+float(k)*2.)*.10+sin(p.y*190.)*.03,c=floor(x),h=h1(vec3(c,float(k),3.));if(h>uSw*.75-.12)continue;float s=fract(uTm*(.035+.05*h)+h*17.),y0=uEy.y+.07-s*.24,dx=(fract(x)-.5)/11.*.09,dy=p.y-y0;
 float w=.0011*(1.-smoothstep(0.,.10,dy)*.6);float tr=smoothstep(w,w*.3,abs(dx))*step(0.,dy)*(1.-smoothstep(.03,.12,dy));float d=length(vec2(dx,dy*.62))/.0019;float u=d<1.?sqrt(1.-d*d):0.;r=max(r,vec2(max(u*.0011,tr*.00022),max(smoothstep(0.,.3,u),tr*.85)));}return r;}
vec2 sweat(vec3 p){float g=.45+.55*smoothstep(.3,.7,ns(p*38.));vec2 a=beads(p,330.,uSw*.62*g),b=beads(p+3.,640.,uSw*.80*g);b.x*=.8;a=max(a,b);return max(a,runs(p));}`;
// in den Hautshader einbauen; face: nur am Kopf gibt es Wangenröte und Trefferspuren
export function sweatShader(s,u,face){Object.assign(s.uniforms,u);s.fragmentShader=s.fragmentShader.replace('void main() {',F+`
void main() {`)
  .replace('#include <color_fragment>',`#include <color_fragment>
${face?`{vec3 e=vRest-uEy;float az=abs(e.z);float ck=exp(-(pow(e.y+.038,2.)*1.+pow(az-.040,2.))/.00062)*step(-.03,e.x),no=exp(-(pow(e.y+.036,2.)+az*az)/.00022)*step(.0,e.x),fo=exp(-(pow(e.y-.045,2.)+az*az*.4)/.0012)*step(-.02,e.x),nk=smoothstep(-.10,-.15,e.y);
float rd=uHot*(ck*.85+no*.7+fo*.4+nk*.35+.18);float bl=ns(vRest*160.)*.6+ns(vRest*420.)*.4;vec2 mk=uMk*exp(-(pow(e.y+.034,2.)+pow(e.x+.012,2.)*.7)/.0007)*(.55+.9*bl);float mr=e.z<0.?mk.x:mk.y;mr*=smoothstep(.012,.032,az);
diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.74,.71),clamp(rd*(.7+.6*bl),0.,1.)*.62);diffuseColor.rgb*=mix(vec3(1.),vec3(.98,.50,.50),clamp(mr,0.,1.)*.75);
// Mimikfalten: Zornfalte zwischen den Brauen, Krähenfüße, Nasen-Lippen-Falte, Stirnfalten
{float fr=step(.0,e.x),a=0.;float w0=(az-.0072-.10*(e.y-.020))/.0013;a+=uEx.x*.55*exp(-w0*w0)*smoothstep(.004,.012,e.y)*(1.-smoothstep(.026,.036,e.y))*fr;
float w4=(e.y-.0045-az*.12)/.0014;a+=uEx.x*.35*exp(-w4*w4)*(1.-smoothstep(.006,.011,az))*fr;
vec2 q=vec2(az-.034,e.y+.001);float rr=length(q),an=atan(q.y,q.x);a+=uEx.y*.38*pow(.5+.5*cos(an*11.+sin(rr*300.)*.4),7.)*smoothstep(.012,.016,rr)*(1.-smoothstep(.020,.030,rr))*smoothstep(1.15,.75,abs(an));
float t=clamp((uMo.y*.52-e.y)/(uMo.y*.52-uMo.y+.004),0.,1.),zc=mix(.0165,uMo.w+.0115,t)+.0035*sin(t*3.1416),w=(az-zc)/.0019;a+=uEx.z*.42*exp(-w*w)*smoothstep(0.,.18,t)*(1.-smoothstep(.80,1.,t))*step(-.02,e.x);
a+=uEx.w*.26*pow(.5+.5*sin((e.y+.0025*cos(az*60.))*900.),5.)*smoothstep(.034,.040,e.y)*(1.-smoothstep(.052,.060,e.y))*(1.-smoothstep(.028,.044,az))*fr;
diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.28,.25),clamp(a,0.,1.));}}`:'diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.88,.86),uHot*.5);'}
float inM=0.;
${face?`{vec3 e=vRest-uEy;float zz=e.z/uMo.w;float xs=uMo.x-(uMo.x-uMo.z)*zz*zz-.024*smoothstep(.003,.012,uMo.y-e.y)-.012*smoothstep(.006,.014,e.y-uMo.y);inM=smoothstep(.005,.010,xs-e.x)*(1.-smoothstep(.024,.032,abs(e.y-uMo.y)))*(1.-smoothstep(1.25,1.45,abs(zz)))*step(-.06,e.x);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.20,.035,.035),vec3(.02,.004,.004),smoothstep(.012,.035,xs-e.x)),inM);}`:''}
vec2 sw0=vec2(0.);float swF=0.;if(uSw>.02&&inM<.5){swF=1.-smoothstep(.0007,.0022,max(length(dFdx(vRest)),length(dFdy(vRest))));if(swF>0.)sw0=sweat(vRest)*swF;diffuseColor.rgb*=1.-.10*sw0.y-.05*uSw;}`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.13,max(sw0.y,.0));roughnessFactor*=1.-.34*uSw*(.6+.4*ns(vRest*60.));`)
  .replace('#include <clearcoat_normal_fragment_begin>',`if(sw0.y>.001){vec2 a=sweat(vRest+dFdx(vRest)),b=sweat(vRest+dFdy(vRest));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*((a.x*swF-sw0.x)*r1+(b.x*swF-sw0.x)*r2);normal=normalize(abs(dt)*normal-gr*1.1);}
#include <clearcoat_normal_fragment_begin>`);}
// Feuchter Lidrand („Ultra“): schmaler, rosiger, glänzender Saum, wo das Lid am Augapfel liegt. w = Radius des Auges, 0 schaltet ihn aus
export function lidShader(s,u){s.uniforms.uLid=u;s.fragmentShader=s.fragmentShader.replace('void main() {',`uniform vec4 uLid;float lidR(vec3 p){if(uLid.w<=0.)return 0.;vec3 e=vec3(p.x,p.y,abs(p.z))-uLid.xyz;return e.x<0.?0.:1.-smoothstep(uLid.w+.0003,uLid.w+.0019,length(e));}
void main() {float lidN=lidR(vRest);`).replace('#include <roughnessmap_fragment>','diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.74,.70),lidN);\n#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,lidN);')}
