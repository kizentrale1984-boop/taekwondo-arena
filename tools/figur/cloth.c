// Stoffsimulation (XPBD): Dehnung, Biegung, Körper- und Selbstkollision
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef float f;
static int*head,*nxt;
void step(int n,f*x,f*v,const f*w,int ne,const int*E,const f*L,const f*cs,const f*lim,
 int nc,const int*C,const f*cp0,const f*cp1,const f*cn,f thick,f mu,
 const f*pin0,const f*pin1,const f*pinw,int sub,f dt,f g,f damp,f selfr,int nb,const int*NB,const f*wind){
 f h=dt/sub,h2=h*h;f*p=malloc(n*12);const int HS=1<<18;if(!head)head=malloc(HS*4);nxt=realloc(nxt,n*4);
 for(int s=0;s<sub;s++){f t=(s+1.f)/sub,kd=expf(-damp*h);
  for(int i=0;i<n;i++){f*a=x+3*i,*b=v+3*i,*q=p+3*i;for(int k=0;k<3;k++){q[k]=a[k];b[k]*=kd;}if(w[i]>0){b[1]-=g*h;f sp=sqrtf(b[0]*b[0]+b[1]*b[1]+b[2]*b[2]);if(sp>4){for(int k=0;k<3;k++)b[k]*=4/sp;}for(int k=0;k<3;k++)a[k]+=b[k]*h;}
   f pw=pinw[i];if(pw>0){for(int k=0;k<3;k++){f y=pin0[3*i+k]*(1-t)+pin1[3*i+k]*t;a[k]+=(y-a[k])*(pw>=1?1:pw*.5f);}}}
  for(int e=0;e<ne;e++){int i=E[2*e],j=E[2*e+1];f wi=w[i],wj=w[j],ws=wi+wj;if(ws<=0)continue;f*a=x+3*i,*b=x+3*j;f dx=a[0]-b[0],dy=a[1]-b[1],dz=a[2]-b[2];f l=sqrtf(dx*dx+dy*dy+dz*dz)+1e-9f;f c=l-L[e];if(lim[e]<0&&c<0)continue;f lam=c/(l*(ws+cs[e]/h2));wi*=lam;wj*=lam;a[0]-=wi*dx;a[1]-=wi*dy;a[2]-=wi*dz;b[0]+=wj*dx;b[1]+=wj*dy;b[2]+=wj*dz;}
  if(selfr>0&&s%2==0){memset(head,255,HS*4);f ih=1/selfr;
   #define HH(a,b,c) ((((unsigned)(a)*73856093u)^((unsigned)(b)*19349663u)^((unsigned)(c)*83492791u))&(HS-1))
   for(int i=0;i<n;i++){int c=HH((int)floorf(x[3*i]*ih),(int)floorf(x[3*i+1]*ih),(int)floorf(x[3*i+2]*ih));nxt[i]=head[c];head[c]=i;}
   for(int i=0;i<n;i++){int X=floorf(x[3*i]*ih),Y=floorf(x[3*i+1]*ih),Z=floorf(x[3*i+2]*ih);for(int o=0;o<27;o++){int c=HH(X+o%3-1,Y+o/3%3-1,Z+o/9-1);for(int j=head[c];j>=0;j=nxt[j]){if(j<=i)continue;f dx=x[3*i]-x[3*j],dy=x[3*i+1]-x[3*j+1],dz=x[3*i+2]-x[3*j+2],d2=dx*dx+dy*dy+dz*dz;if(d2>=selfr*selfr||d2<1e-12f)continue;int sk=0;for(int k=0;k<nb;k++)if(NB[nb*i+k]==j){sk=1;break;}if(sk)continue;f ws=w[i]+w[j];if(ws<=0)continue;f d=sqrtf(d2),m=(selfr-d)/d*.5f/ws;f a=w[i]*m,b=w[j]*m;x[3*i]+=a*dx;x[3*i+1]+=a*dy;x[3*i+2]+=a*dz;x[3*j]-=b*dx;x[3*j+1]-=b*dy;x[3*j+2]-=b*dz;}}}}
  for(int i=0;i<n;i++){if(w[i]<=0)continue;f*a=x+3*i,*q=p+3*i;for(int k=0;k<nc;k++){int c=C[nc*i+k];if(c<0)continue;const f*N=cn+3*c;f b[3],bv[3];for(int u=0;u<3;u++){b[u]=cp0[3*c+u]*(1-t)+cp1[3*c+u]*t;bv[u]=(cp1[3*c+u]-cp0[3*c+u])/sub;}
    f d=(a[0]-b[0])*N[0]+(a[1]-b[1])*N[1]+(a[2]-b[2])*N[2]-thick;if(d<0&&d>-.06f){f m=-d;for(int u=0;u<3;u++)a[u]+=N[u]*m;f r[3],rn=0;for(int u=0;u<3;u++){r[u]=a[u]-q[u]-bv[u];rn+=r[u]*N[u];}f rl=0;for(int u=0;u<3;u++){r[u]-=rn*N[u];rl+=r[u]*r[u];}rl=sqrtf(rl)+1e-12f;f fr=mu*m/rl;if(fr>1)fr=1;for(int u=0;u<3;u++)a[u]-=r[u]*fr;}}
    if(a[1]<.004f)a[1]=.004f;}
  for(int i=0;i<3*n;i++)v[i]=(x[i]-p[i])/h;
 }free(p);}
