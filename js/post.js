// Filmischer Look: Leuchten heller Stellen, leichte Randabdunklung, Farbstimmung. Nur bei Grafik "Hoch".
import * as T from '../lib/three.min.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(R){this.R=R;const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};this.main=new T.WebGLRenderTarget(4,4,{...o,samples:4,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});this.d=[0,1].map(()=>new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false}));this.b=[0,1,2,3].map(()=>[new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false}),new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false})]);
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new T.Scene();this.s.add(this.q);
    const M=(f,u,x={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,toneMapped:false,...x});
    this.pre=M('varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.)*px;vec3 s=min(texture2D(t,vUv+o).rgb,vec3(6.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.95,1.9,l);}gl_FragColor=vec4(c*.25,1.);}',{t:null,px:new T.Vector2()});
    this.blur=M('varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:null,d:new T.Vector2()});
    // Tiefenunschärfe: nur der Hintergrund wird weich, Vordergrund bleibt außen vor (Maske im Alphakanal)
    const LIN='uniform vec2 nf;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}';
    this.dpre=M('varying vec2 vUv;uniform sampler2D t,dt;uniform float fo;'+LIN+'void main(){float m=smoothstep(fo+1.2,fo+3.,lin(texture2D(dt,vUv).r));gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(4.))*m,m);}',{t:null,dt:null,fo:4,nf:new T.Vector2()});
    this.dblur=M('varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float r;void main(){vec4 c=texture2D(t,vUv);for(int i=0;i<18;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/18.)*r;c+=texture2D(t,vUv+vec2(cos(a),sin(a))*q*px);}gl_FragColor=c/19.;}',{t:null,px:new T.Vector2(),r:4});
    this.out=M(`varying vec2 vUv;uniform sampler2D t,b0,b1,b2,b3,bd,dt;uniform float kick,time,fo,ds;${LIN}
      void main(){vec2 p=vUv-.5;float r=dot(p,p);vec2 ca=p*r*(.004+kick*.014);vec3 c=vec3(texture2D(t,vUv-ca).r,texture2D(t,vUv).g,texture2D(t,vUv+ca).b);
      vec4 bg=texture2D(bd,vUv);float coc=smoothstep(fo+1.6,fo+5.5,lin(texture2D(dt,vUv).r))*ds;if(bg.a>.02)c=mix(c,bg.rgb/bg.a,coc);
      c+=(texture2D(b0,vUv).rgb*.5+texture2D(b1,vUv).rgb*.6+texture2D(b2,vUv).rgb*.6+texture2D(b3,vUv).rgb*.6)*.34;
      c*=1.-smoothstep(.12,.62,r)*.62;float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,1.08);c*=mix(vec3(.93,.98,1.09),vec3(1.05,1.,.95),smoothstep(.02,.7,l));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float n=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);gl_FragColor.rgb+=(n-.5)*.012;}`,{t:null,b0:null,b1:null,b2:null,b3:null,bd:null,dt:null,nf:new T.Vector2(),fo:4,ds:.5,kick:0,time:0},{toneMapped:true});}
  size(w,h){this.main.setSize(w,h);let a=w>>1,b=h>>1;for(const p of this.b){a=Math.max(2,a>>1);b=Math.max(2,b>>1);p[0].setSize(a,b);p[1].setSize(a,b)}this.d.forEach(x=>x.setSize(w>>1,h>>1));this.w=w;this.h=h}
  pass(m,to){this.q.material=m;this.R.setRenderTarget(to);this.R.render(this.s,this.cam)}
  render(scene,cam,kick,time,fo=4,ds=.5){const R=this.R;R.setRenderTarget(this.main);R.render(scene,cam);const am=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;this.pre.uniforms.t.value=this.main.texture;this.pre.uniforms.px.value.set(1.2/this.w,1.2/this.h);let src=null;
    this.b.forEach((p,i)=>{if(!i)this.pass(this.pre,p[0]);const u=this.blur.uniforms;u.t.value=i?src:p[0].texture;u.d.value.set(1/p[0].width,0);this.pass(this.blur,p[1]);u.t.value=p[1].texture;u.d.value.set(0,1/p[0].height);this.pass(this.blur,p[0]);src=p[0].texture});
    {const p=this.dpre.uniforms,q=this.dblur.uniforms;p.t.value=this.main.texture;p.dt.value=this.main.depthTexture;p.fo.value=fo;p.nf.value.set(cam.near,cam.far);this.pass(this.dpre,this.d[0]);q.px.value.set(1/this.d[0].width,1/this.d[0].height);q.r.value=this.h/1080*(4+ds*7);q.t.value=this.d[0].texture;this.pass(this.dblur,this.d[1]);q.r.value*=.45;q.t.value=this.d[1].texture;this.pass(this.dblur,this.d[0])}
    const u=this.out.uniforms;u.bd.value=this.d[0].texture;u.dt.value=this.main.depthTexture;u.fo.value=fo;u.ds.value=ds;u.nf.value.set(cam.near,cam.far);u.t.value=this.main.texture;this.b.forEach((p,i)=>u['b'+i].value=p[0].texture);u.kick.value=kick;u.time.value=time%10;this.pass(this.out,null);R.shadowMap.autoUpdate=am}
}
