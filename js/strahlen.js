// „Ultra“ am PC: sichtbares Licht in der Luft. Entlang jedes Blickstrahls wird geprüft, wo das Licht der drei Scheinwerfer ankommt.
// Steht ein Kämpfer im Licht, zieht er einen dunklen Streifen durch den Dunst. Gerechnet in halber Größe, danach geglättet.
import * as T from '../lib/three.min.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Strahlen{
  constructor(){const v=x=>({value:x}),o={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};this.a=new T.WebGLRenderTarget(4,4,o);this.b=new T.WebGLRenderTarget(4,4,o);
    this.U={dt:v(null),t:v(null),iv:v(new T.Matrix4()),cp:v(new T.Vector3()),mi:v(new T.Vector3()),px:v(new T.Vector2()),nf:v(new T.Vector2()),ti:v(0),k:v(1)};for(let i=0;i<3;i++){this.U['s'+i]=v(null);this.U['m'+i]=v(new T.Matrix4());this.U['c'+i]=v(new T.Color());this.U['d'+i]=v(new T.Vector3())}
    const M=f=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:this.U,depthTest:false,depthWrite:false,toneMapped:false}),LICHT=i=>`{vec3 l=(m${i}*vec4(q,1.)).xyz;float s=1.;if(all(greaterThan(l.xy,vec2(0.)))&&all(lessThan(l.xy,vec2(1.)))&&l.z<1.)s=step(l.z-.0012,textureLod(s${i},l.xy,0.).r);float g=.06+.94*smoothstep(.40,.78,n2(l.xy*vec2(${['6.,2.','8.,3.','8.,3.'][i]})+vec2(ti*.03,${i}.7)));sum+=c${i}*p${i}*s*g*w;}`;
    this.m=M(`varying vec2 vUv;uniform sampler2D dt,s0,s1,s2;uniform mat4 iv,m0,m1,m2;uniform vec3 cp,mi,c0,c1,c2,d0,d1,d2;uniform float ti,k;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float ph(float c){return .10+.24/pow(1.42-1.18*c,1.5);}
void main(){vec4 a=iv*vec4(vec3(vUv,texture2D(dt,vUv).r)*2.-1.,1.);vec3 e=a.xyz/a.w-cp;float L=length(e);vec3 r=e/L;
 float b=dot(cp-mi,r),c=dot(cp-mi,cp-mi)-30.,D=b*b-c;if(D<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}D=sqrt(D);float t0=max(.15,-b-D),t1=min(L,-b+D);if(t1<=t0){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 float p0=ph(dot(r,d0)),p1=ph(dot(r,d1)),p2=ph(dot(r,d2)),st=(t1-t0)/40.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 sum=vec3(0.);
 for(int i=0;i<40;i++){vec3 q=cp+r*(t0+st*(float(i)+j));if(q.y<0.)continue;vec3 o=q-mi;float w=smoothstep(30.,6.,dot(o,o))*exp(-q.y*.16)*(.72+.56*n2(q.xz*1.3+vec2(ti*.11,q.y*1.7-ti*.05)));${[0,1,2].map(LICHT).join('')}}
 gl_FragColor=vec4(sum*st*k,1.);}`);
    this.g=M(`varying vec2 vUv;uniform sampler2D t,dt;uniform vec2 px,nf;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
void main(){float z=lin(texture2D(dt,vUv).r),W=0.;vec3 c=vec3(0.);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=vUv+vec2(x,y)*px;float w=exp(-abs(lin(texture2D(dt,u).r)-z)*3.);W+=w;c+=texture2D(t,u).rgb*w;}gl_FragColor=vec4(c/W,1.);}`)}
  size(w,h){this.a.setSize(w,h);this.b.setSize(w,h);this.U.px.value.set(1/w,1/h)}
  // L: Hauptlicht und zwei farbige Gegenlichter; liefert das fertige Lichtbild
  male(post,cam,L,mitte,staerke,zeit){const U=this.U;if(L.some(l=>!l.shadow.map?.depthTexture))return null;U.dt.value=post.main.depthTexture;U.iv.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).invert();U.cp.value.copy(cam.position);U.mi.value.copy(mitte).setY(1.3);U.nf.value.set(cam.near,cam.far);U.ti.value=zeit%600;U.k.value=staerke;
    L.forEach((l,i)=>{U['s'+i].value=l.shadow.map.depthTexture;U['m'+i].value.copy(l.shadow.matrix);U['c'+i].value.copy(l.color).multiplyScalar(l.intensity*(i?1.15:.62));U['d'+i].value.copy(l.position).sub(l.target.position).normalize()});
    U.t.value=null;post.pass(this.m,this.a);U.t.value=this.a.texture;post.pass(this.g,this.b);return this.b.texture}
}
