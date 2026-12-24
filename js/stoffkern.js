// Rechenkern der Stoffsimulation, ohne Grafik. Läuft im Hintergrund (stoffwerker.js) oder zur Not im Hauptprogramm.
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export class Kern{
  constructor(d){Object.assign(this,d);const K=this.K,f=()=>new Float32Array(K*3);this.x=f();this.v=f();this.t=f();this.t0=f();this.nx=f();this.nt=f();this.el=new Float32Array(this.ea.length);this.data=new Float32Array(K*(this.fein?12:8));this.fresh=true}
  // Zielpunkte: dieselbe Rechnung wie die Grafikkarte, nur für die groben Punkte
  skin(out){const B=this.B,R=this.R,K=this.K,p=this.p,I=this.I,m=this.m;
    for(let k=0;k<K;k++){const i=k*3;let x=p[i],y=p[i+1],z=p[i+2];for(let q=0;q<m.length;q++){const w=I[q];if(w){x+=m[q][i]*w;y+=m[q][i+1]*w;z+=m[q][i+2]*w}}let X=0,Y=0,Z=0;
      for(let j=0;j<4;j++){const w=this.sw[k*4+j];if(!w)continue;const b=this.si[k*4+j],e=b*16,a=x-R[b*3],c=y-R[b*3+1],d=z-R[b*3+2];X+=w*(B[e]*a+B[e+4]*c+B[e+8]*d+B[e+12]);Y+=w*(B[e+1]*a+B[e+5]*c+B[e+9]*d+B[e+13]);Z+=w*(B[e+2]*a+B[e+6]*c+B[e+10]*d+B[e+14])}
      out[i]=X;out[i+1]=Y;out[i+2]=Z}}
  normals(x,n){n.fill(0);const F=this.F;for(let t=0;t<F.length;t+=3){const a=F[t]*3,b=F[t+1]*3,c=F[t+2]*3,ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;n[a]+=X;n[a+1]+=Y;n[a+2]+=Z;n[b]+=X;n[b+1]+=Y;n[b+2]+=Z;n[c]+=X;n[c+1]+=Y;n[c+2]+=Z}
    for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}}
  // B: Knochenmatrizen hintereinander, I: Stärke der Hosenformen. Ergebnis steht danach in data
  step(B,I,dt,fresh,its,hz){this.B=B;this.I=I;const K=this.K,part=this.part,x=this.x,v=this.v,t=this.t,t0=this.t0,w=this.w,free=this.free;this.skin(t);
    let far=this.fresh||fresh;if(!far)for(let k=0;k<K*3;k+=57)if(Math.abs(t[k]-t0[k])>.45){far=true;break}
    if(far){x.set(t);v.fill(0);t0.set(t);this.fresh=false}
    dt=Math.min(dt,.05);if(dt<1e-5){return}
    const fein=this.fein,n=Math.max(1,Math.ceil(dt*hz)),h=dt/n,ea=this.ea,eb=this.eb,el=this.el,M=ea.length;
    for(let e=0;e<M;e++){const a=ea[e]*3,b=eb[e]*3;el[e]=Math.hypot(t[a]-t[b],t[a+1]-t[b+1],t[a+2]-t[b+2])}
    if(fein){const ga=this.ga,gb=this.gb,gl=this.gl??=new Float32Array(ga.length);for(let e=0;e<ga.length;e++){const a=ga[e]*3,b=gb[e]*3;gl[e]=Math.hypot(t[a]-t[b],t[a+1]-t[b+1],t[a+2]-t[b+2])*.955}}
    this.normals(x,this.nx);const nx=this.nx,ps=this.prev??=new Float32Array(K*3);
    for(let s=1;s<=n;s++){const f=s/n,dm=Math.exp(-h*1.3),iv=1/dt,fr=fein?7.2:7.5,ks=fein?25:34,cs=fein?2.6:3.2;ps.set(x);
      for(let k=0;k<K;k++){const i=k*3,tx=t0[i]+(t[i]-t0[i])*f,ty=t0[i+1]+(t[i+1]-t0[i+1])*f,tz=t0[i+2]+(t[i+2]-t0[i+2])*f;if(!w[k]){x[i]=tx;x[i+1]=ty;x[i+2]=tz;continue}
        // Luftwiderstand wirkt quer zur Stofffläche: das gibt das Flattern
        const vn=v[i]*nx[i]+v[i+1]*nx[i+1]+v[i+2]*nx[i+2],c=Math.min(.6,h*5.5*(1+Math.abs(vn)))*vn;v[i]=(v[i]-nx[i]*c)*dm;v[i+1]=(v[i+1]-nx[i+1]*c)*dm-9.8*h;v[i+2]=(v[i+2]-nx[i+2]*c)*dm;
        // Schnittform als weiche Feder: Der Stoff hängt durch, hinkt nach und schwingt aus. Je freier, desto lockerer
        const lo=1-Math.min(1,free[k]*fr),K0=((fein&&part[k]===1?44:ks)+720*lo*lo)*h,c0=1-Math.exp(-h*(cs+22*lo));
        v[i]+=(tx-x[i])*K0+((t[i]-t0[i])*iv-v[i])*c0;v[i+1]+=(ty-x[i+1])*K0+((t[i+1]-t0[i+1])*iv-v[i+1])*c0;v[i+2]+=(tz-x[i+2])*K0+((t[i+2]-t0[i+2])*iv-v[i+2])*c0;
        x[i]+=v[i]*h;x[i+1]+=v[i+1]*h;x[i+2]+=v[i+2]*h;
        // Höchstabstand zur Schnittform
        const dx=x[i]-tx,dy=x[i+1]-ty,dz=x[i+2]-tz,d=Math.hypot(dx,dy,dz),m=free[k];if(d>m){const q=m/d;x[i]=tx+dx*q;x[i+1]=ty+dy*q;x[i+2]=tz+dz*q}}
      for(let it=0;it<its;it++)for(let e=0;e<M;e++){const A=ea[e],C=eb[e],wa=w[A],wb=w[C],a=A*3,b=C*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,L=el[e];let q=d>L*1.02?d-L*1.02:d<L*.74?(d-L*.74)*.30:0;if(!q)continue;q/=d*(wa+wb);const ka=q*wa,kb=q*wb;x[a]+=dx*ka;x[a+1]+=dy*ka;x[a+2]+=dz*ka;x[b]-=dx*kb;x[b+1]-=dy*kb;x[b+2]-=dz*kb}
      // Biegesteife: zwei Dreiecke dürfen kaum enger zusammenklappen, als der Schnitt es vorgibt
      if(fein){const ga=this.ga,gb=this.gb,gl=this.gl;for(let r=0;r<2;r++)for(let e=0;e<ga.length;e++){const A=ga[e],C=gb[e],a=A*3,b=C*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],d2=dx*dx+dy*dy+dz*dz,L=gl[e];if(d2>=L*L)continue;const wa=w[A],wb=w[C],d=Math.sqrt(d2)+1e-9,q=(d-L)*.16/(d*(wa+wb)),ka=q*wa,kb=q*wb;x[a]+=dx*ka;x[a+1]+=dy*ka;x[a+2]+=dz*ka;x[b]-=dx*kb;x[b+1]-=dy*kb;x[b+2]-=dz*kb}}
      for(const[i0,i1,r0,r1,R0,R1,li]of this.caps){const a=i0*16,b=i1*16,ax=B[a+12],ay=B[a+13],az=B[a+14],bx=B[b+12]-ax,by=B[b+13]-ay,bz=B[b+14]-az,bb=1/(bx*bx+by*by+bz*bz);
        for(let h0=0;h0<li.length;h0++){const k=li[h0],i=k*3,px=x[i]-ax,py=x[i+1]-ay,pz=x[i+2]-az;let u=(px*bx+py*by+pz*bz)*bb;if(u<-.1||u>1.1)continue;u=u<0?0:u>1?1:u;const dx=px-bx*u,dy=py-by*u,dz=pz-bz*u,d2=dx*dx+dy*dy+dz*dz,j=part[k]===2,R0u=j?R0+(R1-R0)*u:r0+(r1-r0)*u;if(d2>.09||d2<1e-6)continue;{
          // nur wegschieben, wenn die Schnittform selbst außerhalb liegt
          const q0=t[i]-ax-bx*u,q1=t[i+1]-ay-by*u,q2=t[i+2]-az-bz*u,Tl=Math.sqrt(q0*q0+q1*q1+q2*q2),T2=j?(fein&&Tl<R0u&&R0?Math.min(Tl+.045,R0u):Math.min(Tl,Math.max(R0u,Tl-.035))):Math.max(R0u,Tl-.040),d=Math.sqrt(d2);
          // durch das Bein gerutscht? Dann zurück auf die richtige Seite
          if(dx*q0+dy*q1+dz*q2<.25*d*Tl){x[i]=t[i];x[i+1]=t[i+1];x[i+2]=t[i+2];if(!j&&Tl<R0u){const q=R0u/(Tl+1e-6)-1;x[i]+=q0*q;x[i+1]+=q1*q;x[i+2]+=q2*q}continue}if(d<T2){const q=T2/d-1;x[i]+=dx*q;x[i+1]+=dy*q;x[i+2]+=dz*q;
            // Reibung: Wo der Stoff aufliegt, nimmt ihn der Körper ein Stück mit
            if(fein){const mx=(x[i]-ps[i])-(t[i]-t0[i])/n,my=(x[i+1]-ps[i+1])-(t[i+1]-t0[i+1])/n,mz=(x[i+2]-ps[i+2])-(t[i+2]-t0[i+2])/n,nn=(mx*dx+my*dy+mz*dz)/d2,g=.22;x[i]-=(mx-dx*nn)*g;x[i+1]-=(my-dy*nn)*g;x[i+2]-=(mz-dz*nn)*g}}}}}
      // Ärmel gegen die Weste: im Raum des Brustkorbs nachsehen und nach außen schieben
      if(fein&&this.we){const W=this.we,e=W.cx*16,rx=this.R[W.cx*3],ry=this.R[W.cx*3+1],rz=this.R[W.cx*3+2];for(let h0=0;h0<this.wl.length;h0++){const i=this.wl[h0]*3,X=x[i]-B[e+12],Y=x[i+1]-B[e+13],Z=x[i+2]-B[e+14],ly=B[e+4]*X+B[e+5]*Y+B[e+6]*Z+ry,v0=(ly-W.y0)/(W.y1-W.y0)*12;if(v0<0||v0>=12)continue;const lx=B[e]*X+B[e+1]*Y+B[e+2]*Z+rx-W.x,lz=B[e+8]*X+B[e+9]*Y+B[e+10]*Z+rz,r=Math.hypot(lx,lz);if(r<.05)continue;const an=(Math.atan2(lz,lx)/6.28319+1)*24,a0=an|0,u=an-a0,b=(v0|0)*24,R=W.t[b+a0%24]*(1-u)+W.t[b+(a0+1)%24]*u+.008;if(r<R){const q=Math.min(.05,R-r)/r,dx=lx*q,dz=lz*q;x[i]+=B[e]*dx+B[e+8]*dz;x[i+1]+=B[e+1]*dx+B[e+9]*dz;x[i+2]+=B[e+2]*dx+B[e+10]*dz}}}
      const ih=1/h;for(let k=0;k<K;k++){const i=k*3;if(x[i+1]<.012)x[i+1]=.012;v[i]=clamp((x[i]-ps[i])*ih,-14,14);v[i+1]=clamp((x[i+1]-ps[i+1])*ih,-14,14);v[i+2]=clamp((x[i+2]-ps[i+2])*ih,-14,14)}}
    t0.set(t);this.normals(x,this.nx);this.normals(t,this.nt);const D=this.data,o=K*4;if(fein)for(let k=0;k<K;k++)for(let c=0;c<3;c++)D[K*8+k*4+c]=this.nx[k*3+c];for(let k=0;k<K;k++){const i=k*3,j=k*4;for(let c=0;c<3;c++){D[j+c]=x[i+c]-t[i+c];D[o+j+c]=this.nx[i+c]-this.nt[i+c]}}
    // Stauchung gegenüber dem Schnitt, für die Faltentiefe im Bild
    if(fein){const L0=this.L0,q=this.st??=new Float32Array(K*2),c=this.stz??=new Float32Array(K);q.fill(0);for(let e=0;e<M;e++){const a=ea[e],b=eb[e],d=clamp(1-Math.hypot(x[a*3]-x[b*3],x[a*3+1]-x[b*3+1],x[a*3+2]-x[b*3+2])/L0[e],-1,1);q[a*2]+=d;q[a*2+1]++;q[b*2]+=d;q[b*2+1]++}const g=far?1:1-Math.exp(-dt*22);for(let k=0;k<K;k++)c[k]+=((q[k*2+1]?q[k*2]/q[k*2+1]:0)-c[k])*g;{q.fill(0);for(let e=0;e<M;e++){const a=ea[e],b=eb[e];q[a*2]+=c[b];q[a*2+1]++;q[b*2]+=c[a];q[b*2+1]++}for(let k=0;k<K;k++)D[k*4+3]=q[k*2+1]?(c[k]+q[k*2]/q[k*2+1])*.5:c[k]}}
    // Zacken zwischen Nachbarpunkten ausgleichen, damit der Stoff rund fällt
    const S=this.sm??=new Float32Array(K*4);for(let r=0;r<2;r++){S.fill(0);for(let e=0;e<M;e++){const a=ea[e]*4,b=eb[e]*4;for(let c=0;c<3;c++){S[a+c]+=D[b+c];S[b+c]+=D[a+c]}S[a+3]++;S[b+3]++}for(let k=0;k<K;k++){const j=k*4,q=S[j+3];if(!q||!w[k])continue;let g=.42;if(fein&&!r){const d=Math.hypot(S[j]/q-D[j],S[j+1]/q-D[j+1],S[j+2]/q-D[j+2]);if(d>.012)g=Math.max(g,1-.007/d)}for(let c=0;c<3;c++)D[j+c]+=(S[j+c]/q-D[j+c])*g}}
    if(fein&&this.sa){const sa=this.sa,q=this.sq??=new Float32Array(sa.length);for(let r=0;r<3;r++){for(let e=0;e<sa.length;e+=3){const j=sa[e]*4,a=sa[e+1]*4,b=sa[e+2]*4;for(let c=0;c<3;c++)q[e+c]=((D[a+c]+D[b+c])*.5-D[j+c])*.55}for(let e=0;e<sa.length;e+=3){const j=sa[e]*4;for(let c=0;c<3;c++)D[j+c]+=q[e+c]}}}}
}
