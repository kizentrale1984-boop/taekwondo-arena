// Filmischer Look: Leuchten heller Stellen, leichte Randabdunklung, Farbstimmung. Nur bei Grafik "Hoch".
import * as T from '../lib/three.min.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(R){this.R=R;const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};this.main=new T.WebGLRenderTarget(4,4,{...o,samples:4});this.b=[0,1,2,3].map(()=>[new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false}),new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false})]);
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new T.Scene();this.s.add(this.q);
    const M=(f,u,x={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,toneMapped:false,...x});
    this.pre=M('varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.)*px;vec3 s=min(texture2D(t,vUv+o).rgb,vec3(6.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.95,1.9,l);}gl_FragColor=vec4(c*.25,1.);}',{t:null,px:new T.Vector2()});
    this.blur=M('varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:null,d:new T.Vector2()});
    this.out=M(`varying vec2 vUv;uniform sampler2D t,b0,b1,b2,b3;uniform float kick,time;
      void main(){vec2 p=vUv-.5;float r=dot(p,p);vec2 ca=p*r*(.004+kick*.014);vec3 c=vec3(texture2D(t,vUv-ca).r,texture2D(t,vUv).g,texture2D(t,vUv+ca).b);
      c+=(texture2D(b0,vUv).rgb*.5+texture2D(b1,vUv).rgb*.6+texture2D(b2,vUv).rgb*.6+texture2D(b3,vUv).rgb*.6)*.34;
      c*=1.-smoothstep(.12,.62,r)*.62;float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,1.08);c*=mix(vec3(.93,.98,1.09),vec3(1.05,1.,.95),smoothstep(.02,.7,l));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float n=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);gl_FragColor.rgb+=(n-.5)*.012;}`,{t:null,b0:null,b1:null,b2:null,b3:null,kick:0,time:0},{toneMapped:true});}
  size(w,h){this.main.setSize(w,h);let a=w>>1,b=h>>1;for(const p of this.b){a=Math.max(2,a>>1);b=Math.max(2,b>>1);p[0].setSize(a,b);p[1].setSize(a,b)}this.w=w;this.h=h}
  pass(m,to){this.q.material=m;this.R.setRenderTarget(to);this.R.render(this.s,this.cam)}
  render(scene,cam,kick,time){const R=this.R;R.setRenderTarget(this.main);R.render(scene,cam);const am=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;this.pre.uniforms.t.value=this.main.texture;this.pre.uniforms.px.value.set(1.2/this.w,1.2/this.h);let src=null;
    this.b.forEach((p,i)=>{if(!i)this.pass(this.pre,p[0]);const u=this.blur.uniforms;u.t.value=i?src:p[0].texture;u.d.value.set(1/p[0].width,0);this.pass(this.blur,p[1]);u.t.value=p[1].texture;u.d.value.set(0,1/p[0].height);this.pass(this.blur,p[0]);src=p[0].texture});
    const u=this.out.uniforms;u.t.value=this.main.texture;this.b.forEach((p,i)=>u['b'+i].value=p[0].texture);u.kick.value=kick;u.time.value=time%10;this.pass(this.out,null);R.shadowMap.autoUpdate=am}
}
