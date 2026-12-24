// Filmischer Look: Leuchten heller Stellen, leichte Randabdunklung, Farbstimmung. Nur bei Grafik "Hoch".
import * as T from '../lib/three.min.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(R,ultra,mob,pc){this.pc=pc;this.R=R;this.u=ultra;
    // Handy: gleiche Bildschritte, aber sparsam mit dem Speicherverkehr. Der bremst Handy-Grafikchips am meisten.
    this.mob=mob=mob&&!!R.getContext().getExtension('EXT_color_buffer_float');const klein=mob?{format:T.RGBFormat,type:T.UnsignedInt101111Type}:{};
    const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};this.main=new T.WebGLRenderTarget(4,4,{...o,...klein,samples:ultra?8:mob?2:4,storeMultisampledColorBuffer:false,storeMultisampledDepthBuffer:false,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});this.d=[0,1].map(()=>new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false}));this.b=[0,1,2,3].map(()=>[0,1].map(()=>new T.WebGLRenderTarget(4,4,{...o,...klein,depthBuffer:false})));
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new T.Scene();this.s.add(this.q);
    const M=(f,u,x={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,toneMapped:false,...x});
    this.pre=M('varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.)*px;vec3 s=min(texture2D(t,vUv+o).rgb,vec3(6.));if(isnan(s.r+s.g+s.b))s=vec3(0.);float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.95,1.9,l);}gl_FragColor=vec4(c*.25,1.);}',{t:null,px:new T.Vector2()});
    this.blur=M('varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:null,d:new T.Vector2()});
    // Tiefenunschärfe: nur der Hintergrund wird weich, Vordergrund bleibt außen vor (Maske im Alphakanal)
    const LIN='uniform vec2 nf;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}';
    this.dpre=M('varying vec2 vUv;uniform sampler2D t,dt;uniform float fo;'+LIN+'void main(){float m=smoothstep(fo+1.2,fo+3.,lin(texture2D(dt,vUv).r));vec3 s=texture2D(t,vUv).rgb;if(isnan(s.r+s.g+s.b)){m=0.;s=vec3(0.);}gl_FragColor=vec4(min(s,vec3(4.))*m,m);}',{t:null,dt:null,fo:4,nf:new T.Vector2()});
    this.dblur=M(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float r;void main(){vec4 c=texture2D(t,vUv);for(int i=0;i<${ultra?36:mob?12:18};i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/${ultra?'36.':mob?'12.':'18.'})*r;c+=texture2D(t,vUv+vec2(cos(a),sin(a))*q*px);}gl_FragColor=c/${ultra?'37.':mob?'13.':'19.'};}`,{t:null,px:new T.Vector2(),r:4});
    // Raumschatten (SSAO): dunkelt Ecken, Falten und Berührungen aus der Tiefe heraus ab
    this.ao=[0,1].map(()=>new T.WebGLRenderTarget(4,4,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false}));
    this.aom=M('varying vec2 vUv;uniform sampler2D dt;uniform vec2 px,pr;'+LIN+`
      vec3 P(vec2 u){float z=lin(texture2D(dt,u).r);return vec3((u*2.-1.)*pr*z,-z);}
      void main(){vec3 p=P(vUv);if(-p.z>26.){gl_FragColor=vec4(1.);return;}vec3 l=p-P(vUv-vec2(px.x,0.)),r=P(vUv+vec2(px.x,0.))-p,d=p-P(vUv-vec2(0.,px.y)),u=P(vUv+vec2(0.,px.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
      float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;float R=mix(.22,.5,smoothstep(7.,14.,-p.z)),o=0.;vec2 sc=vec2(R/(-p.z))/pr*.5;
      for(int i=0;i<${ultra?28:mob?10:14};i++){float a=an+float(i)*2.39996,q=(float(i)+.6)/${ultra?'28.':mob?'10.':'14.'};vec3 s=P(vUv+vec2(cos(a),sin(a))*q*sc)-p;float L=length(s);o+=max(0.,dot(n,s)/(L+.0008)-.12)*smoothstep(R,R*.35,L);}
      gl_FragColor=vec4(vec3(clamp(1.-o/${ultra?'28.':mob?'10.':'14.'}*2.3,0.,1.)),1.);}`,{dt:null,px:new T.Vector2(),pr:new T.Vector2(),nf:new T.Vector2()});
    this.aob=M('varying vec2 vUv;uniform sampler2D t,dt;uniform vec2 d;'+LIN+'void main(){float z=lin(texture2D(dt,vUv).r),w=0.,c=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+d*float(i);float k=exp(-abs(lin(texture2D(dt,u).r)-z)*9.)*(1.-abs(float(i))*.18);w+=k;c+=texture2D(t,u).r*k;}gl_FragColor=vec4(vec3(c/w),1.);}',{t:null,dt:null,d:new T.Vector2(),nf:new T.Vector2()});
    // Tiefe einmal in halber Größe ablegen, statt für jeden Raumschatten-Punkt die volle zu lesen
    if(mob){this.dl=new T.WebGLRenderTarget(4,4,{format:T.RedFormat,type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});this.dlm=M('varying vec2 vUv;uniform sampler2D dt;'+LIN+'void main(){gl_FragColor=vec4(lin(texture2D(dt,vUv).r));}',{dt:null,nf:new T.Vector2()});for(const m of[this.aom,this.aob])m.fragmentShader=m.fragmentShader.replace(/lin\(texture2D\(dt,(\w+)\)\.r\)/g,'texture2D(dt,$1).r').replace(LIN,'');
      // Schatten und Tiefe gemeinsam in einem Bild: halb so viele Lesezugriffe beim Glätten
      this.ao.forEach(x=>x.dispose());this.ao=[0,1].map(()=>new T.WebGLRenderTarget(4,4,{format:T.RGFormat,type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false}));
      this.aom.fragmentShader=this.aom.fragmentShader.replace('gl_FragColor=vec4(1.);return;','gl_FragColor=vec4(1.,-p.z,0.,1.);return;').replace(/gl_FragColor=vec4\(vec3\((clamp\(.*?,0\.,1\.\))\),1\.\);/,'gl_FragColor=vec4($1,-p.z,0.,1.);');
      this.aob.fragmentShader='varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){float z=texture2D(t,vUv).g,w=0.,c=0.;for(int i=-3;i<=3;i++){vec2 s=texture2D(t,vUv+d*float(i)).rg;float k=exp(-abs(s.g-z)*9.)*(1.-abs(float(i))*.18);w+=k;c+=s.r*k;}gl_FragColor=vec4(c/w,z,0.,1.);}'}
    // alle vier Leuchtstufen einmal klein zusammenrechnen statt viermal in voller Größe
    this.sum=M('varying vec2 vUv;uniform sampler2D b0,b1,b2,b3;void main(){gl_FragColor=vec4(texture2D(b0,vUv).rgb*.5+(texture2D(b1,vUv).rgb+texture2D(b2,vUv).rgb+texture2D(b3,vUv).rgb)*.6,1.);}',{b0:null,b1:null,b2:null,b3:null});
    this.out=M(`varying vec2 vUv;uniform sampler2D t,b0,bd,dt,ao;uniform float kick,time,fo,ds;${LIN}
      void main(){vec2 p=vUv-.5;float r=dot(p,p);vec2 ca=p*r*(.004+kick*.014);vec3 c=vec3(texture2D(t,vUv-ca).r,texture2D(t,vUv).g,texture2D(t,vUv+ca).b);
      vec4 bg=texture2D(bd,vUv);if(isnan(c.r+c.g+c.b)||isinf(c.r+c.g+c.b))c=bg.a>.02?bg.rgb/bg.a:vec3(.02);
      {float o=texture2D(ao,vUv).r;float lu=dot(c,vec3(.3,.6,.1));o=mix(o,1.,smoothstep(.9,2.2,lu));c*=mix(vec3(.05,.06,.10),vec3(1.),o)*o*.35+vec3(o)*.65;}
      ${pc?`{vec2 e=1.15/vec2(textureSize(t,0));vec3 a=texture2D(t,vUv+vec2(e.x,0.)).rgb,b2=texture2D(t,vUv-vec2(e.x,0.)).rgb,d=texture2D(t,vUv+vec2(0.,e.y)).rgb,g=texture2D(t,vUv-vec2(0.,e.y)).rgb,m=(a+b2+d+g)*.25;vec3 lo=min(min(a,b2),min(d,g)),hi=max(max(a,b2),max(d,g));vec3 w=c+(c-m)*.62;if(!isnan(m.r+m.g+m.b))c=clamp(w,min(lo,c)*.94,max(hi,c)*1.05);}`:''}
      float coc=smoothstep(fo+1.6,fo+5.5,lin(texture2D(dt,vUv).r))*ds;if(bg.a>.02)c=mix(c,bg.rgb/bg.a,coc);
      c+=texture2D(b0,vUv).rgb*.34;
      c*=1.-smoothstep(.12,.62,r)*.62;float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,1.10);c*=mix(.74,1.04,smoothstep(0.,.5,l))*mix(1.,.9,smoothstep(.75,1.6,l));c*=mix(vec3(.93,.98,1.09),vec3(1.05,1.,.95),smoothstep(.02,.7,l));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float n=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);gl_FragColor.rgb+=(n-.5)*.012;}`,{t:null,ao:null,b0:null,bd:null,dt:null,nf:new T.Vector2(),fo:4,ds:.5,kick:0,time:0},{toneMapped:true});}
  size(w,h){this.main.setSize(w,h);let a=w>>1,b=h>>1;for(const p of this.b){a=Math.max(2,a>>1);b=Math.max(2,b>>1);p[0].setSize(a,b);p[1].setSize(a,b)}const s=this.mob?2:1;this.d.forEach(x=>x.setSize(w>>s,h>>s));this.dl?.setSize(w>>1,h>>1);this.ao.forEach(x=>x.setSize(this.u?w:w>>1,this.u?h:h>>1));this.w=w;this.h=h}
  pass(m,to){this.q.material=m;this.R.setRenderTarget(to);this.R.render(this.s,this.cam)}
  render(scene,cam,kick,time,fo=4,ds=.5){const R=this.R;R.setRenderTarget(this.main);R.render(scene,cam);const am=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;this.pre.uniforms.t.value=this.main.texture;this.pre.uniforms.px.value.set(1.2/this.w,1.2/this.h);let src=null;
    if(this.aus!=='bloom')this.b.forEach((p,i)=>{if(!i)this.pass(this.pre,p[0]);const u=this.blur.uniforms;u.t.value=i?src:p[0].texture;u.d.value.set(1/p[0].width,0);this.pass(this.blur,p[1]);u.t.value=p[1].texture;u.d.value.set(0,1/p[0].height);this.pass(this.blur,p[0]);src=p[0].texture});
    if(this.aus!=='dof'){const p=this.dpre.uniforms,q=this.dblur.uniforms;p.t.value=this.main.texture;p.dt.value=this.main.depthTexture;p.fo.value=fo;p.nf.value.set(cam.near,cam.far);this.pass(this.dpre,this.d[0]);q.px.value.set(1/this.d[0].width,1/this.d[0].height);q.r.value=this.h/1080*(4+ds*7)*(this.mob?.5:1);q.t.value=this.d[0].texture;this.pass(this.dblur,this.d[1]);q.r.value*=.45;q.t.value=this.d[1].texture;this.pass(this.dblur,this.d[0])}
    if(this.aus!=='ao'){const a=this.aom.uniforms,b=this.aob.uniforms,w=this.u?this.w:this.w>>1,h=this.u?this.h:this.h>>1,k=Math.tan(cam.fov*Math.PI/360);if(this.dl){const u=this.dlm.uniforms;u.dt.value=this.main.depthTexture;u.nf.value.set(cam.near,cam.far);this.pass(this.dlm,this.dl)}a.dt.value=b.dt.value=this.dl?this.dl.texture:this.main.depthTexture;a.nf.value.set(cam.near,cam.far);b.nf.value.copy(a.nf.value);a.px.value.set((this.dl?2:1)/this.w,(this.dl?2:1)/this.h);a.pr.value.set(k*cam.aspect,k);this.pass(this.aom,this.ao[0]);b.t.value=this.ao[0].texture;b.d.value.set(1/w,0);this.pass(this.aob,this.ao[1]);b.t.value=this.ao[1].texture;b.d.value.set(0,1/h);this.pass(this.aob,this.ao[0])}
    const u=this.out.uniforms;u.ao.value=this.ao[0].texture;u.bd.value=this.d[0].texture;u.dt.value=this.main.depthTexture;u.fo.value=fo;u.ds.value=ds;u.nf.value.set(cam.near,cam.far);u.t.value=this.main.texture;this.b.forEach((p,i)=>this.sum.uniforms['b'+i].value=p[0].texture);this.pass(this.sum,this.b[0][1]);u.b0.value=this.b[0][1].texture;u.kick.value=kick;u.time.value=time%10;this.pass(this.out,null);R.shadowMap.autoUpdate=am}
}
