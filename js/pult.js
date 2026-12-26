// Mischpult: Gruppen (nah, stimme, menge, musik, taste), Hallenklang, Klangbild für kleine und große Lautsprecher, Begrenzer. Es kennt keine einzelnen Klänge.
// Weg: Gruppe -> Summe -> Klangbild -> Verdichter -> weiche Grenze -> Lautstärke. Die Lautstärke steht ganz hinten, damit leise genauso ausgewogen klingt wie laut.
const DB=d=>10**(d/20),PI=Math.PI;
// Maße der Hallen in Metern und Nachhallzeit: Die Vereinshalle klingt eng, das Goldfinale weit
export const HALLEN={verein:[22,34,8,1.15],klassik:[32,48,11,1.45],tiger:[28,40,9,1.3],nacht:[30,44,10,1.25],gold:[42,64,16,1.85]};
const zufall=s=>()=>{s=s*16807%2147483647;return s/2147483647};
// Hallenklang rechnen: erste Rückwürfe von Wänden und Decke (Spiegelquellen), dann dichter Nachhall, bei dem hohe Töne schneller verklingen.
// Jeder Rückwurf ist ein kurzes Rauschen, links und rechts verschieden. Einzelne Knacke, wie früher, färben den Klang metallisch
export function hallIR(ac,[b,l,h,rt]){const sr=ac.sampleRate,n=Math.ceil(sr*Math.min(2.3,rt*1.1+.12)),ir=ac.createBuffer(2,n,sr),R=zufall(4711),k=f=>1-Math.exp(-2*PI*f/sr),ka=k(320),kb=k(1500),kd=k(5000),q=z=>Math.exp(-6.91/(z*sr));
  for(let c=0;c<2;c++){const x=ir.getChannelData(c);let a=0,m=0,d=0,e0=.95,e1=1.02,e2=.80,e3=.46;const q0=q(rt*1.18),q1=q(rt),q2=q(rt*.72),q3=q(rt*.4),t0=.011*sr,t1=.052*sr;
    for(let i=0;i<n;i++){const w=R()*2-1;a+=ka*(w-a);m+=kb*(w-m);d+=kd*(w-d);e0*=q0;e1*=q1;e2*=q2;e3*=q3;if(i>t0){const g=i<t1?((i-t0)/(t1-t0))**1.4:1;x[i]=(a*e0+(m-a)*e1+(d-m)*e2+(w-d)*e3)*g}}}
  // Kampf in der Mitte, Zuhörer 4,5 m davor. Der Mattenboden zählt nicht, er käme zu früh und würde den Klang färben
  const S=[0,1.1,0],Z=[0,1.35,4.5],r0=4.5,L=[-b/2,0,-l/2],M=[b,h,l];
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let o=-3;o<=3;o++){const N=[i,j,o],sum=Math.abs(i)+Math.abs(j)+Math.abs(o);if(!sum||sum>3||(j===-1&&sum===1))continue;const p=N.map((v,c)=>{const s=S[c]-L[c];return L[c]+v*M[c]+(v&1?M[c]-s:s)}),v=p.map((w,c)=>w-Z[c]),r=Math.hypot(...v),t=(r-r0)/343;if(t<.004||t>.13)continue;
    const g=r0/r*.86**sum*(j?.8:1)*2.4,pan=v[0]/r*.8,len=(.0011+.0008*sum)*sr|0,lp=.62/sum;for(let c=0;c<2;c++){const x=ir.getChannelData(c),a=(t+(c?-1:1)*pan*.0003)*sr|0,gg=g*Math.sqrt((1+(c?pan:-pan))/2)*1.41;let y=0;for(let z=0;z<len&&a+z<n;z++){y+=lp*((R()*2-1)-y);x[a+z]+=y*gg*Math.sin(PI*(z+.5)/len)/Math.sqrt(len)*9}}}
  let s=0;for(let c=0;c<2;c++)for(const v of ir.getChannelData(c))s+=v*v;s=1/Math.sqrt(s/2);for(let c=0;c<2;c++){const x=ir.getChannelData(c);for(let i=0;i<n;i++)x[i]*=s}return ir}
// Der alte Hall zum Vergleichen in der Hörprobe
const hallAlt=ac=>{const n=ac.sampleRate*1.9|0,ir=ac.createBuffer(2,n,ac.sampleRate),R=Math.random;for(let c=0;c<2;c++){const x=ir.getChannelData(c);let y=0;for(let i=0;i<n;i++){const t=i/ac.sampleRate,k=Math.min(1,.10+.5*Math.exp(-t*3));y+=k*((R()*2-1)-y);x[i]=y*Math.exp(-t*3.6)*Math.min(1,t*30)}for(const[d,g]of[[.013,.5],[.021,.42],[.034,.36],[.047,.3],[.068,.24],[.093,.18]])x[(d+c*.003)*ac.sampleRate|0]+=g*(R()<.5?-1:1)}
  let s=0;for(let c=0;c<2;c++)for(const v of ir.getChannelData(c))s+=v*v;s=1/Math.sqrt(s/2);for(let c=0;c<2;c++){const x=ir.getChannelData(c);for(let i=0;i<n;i++)x[i]*=s}return ir};
export function bauePult(ac){
  const G=(v=1)=>{const g=ac.createGain();g.gain.value=v;return g},F=(t,f,q,d)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;if(q!==undefined)b.Q.value=q;if(d!==undefined)b.gain.value=d;return b},kette=(...k)=>{for(let i=1;i<k.length;i++)k[i-1].connect(k[i]);return k.at(-1)};
  const kurve=(f,w)=>{const s=ac.createWaveShaper(),c=new Float32Array(4097);for(let i=0;i<4097;i++)c[i]=f((i-2048)/2048*w);s.curve=c;s.oversample='2x';return s};
  const summe=G(),P={nah:G(),stimme:G(),taste:G(),menge:G(),musik:G()},out=G(.8),offen=20000;
  // Publikum und Musik: eigener Regler, Zeitlupenfilter, und ein Regler, der bei harten Treffern kurz Platz macht
  const tief={},platz={},eigen={};for(const k of['menge','musik']){eigen[k]=G();tief[k]=F('lowpass',offen,.3);platz[k]=G();kette(P[k],eigen[k],tief[k],platz[k],summe)}
  P.nah.connect(summe);P.stimme.connect(summe);P.taste.connect(summe);
  P.hall=ac.createConvolver();P.hall.normalize=false;const hallG=G(.5);kette(P.hall,hallG,summe);
  // Verdichter hält alles zusammen, Schläge kommen durch, weil er erst nach 7 ms greift. Danach eine weiche Grenze mit doppelter Rate, damit sie nicht kratzt
  const ein=G(),komp=ac.createDynamicsCompressor(),grenze=ac.createDynamicsCompressor(),knie=.72,weich=kurve(x=>{const a=Math.abs(x);return Math.sign(x)*(a<knie?a:knie+(1-knie)*Math.tanh((a-knie)/(1-knie)))*.97},2),halb=G(.5);
  const setze=(k,o)=>{for(const n in o)k[n].value=o[n]};setze(komp,{knee:10,attack:.008,release:.22});setze(grenze,{threshold:-4,knee:3,ratio:14,attack:.0015,release:.09});kette(ein,komp,grenze,halb,weich,out,ac.destination);
  // Klangbild. „gross“ für Kopfhörer und Boxen: unverändert bis auf unhörbar tiefe Töne. „handy“: Kleine Lautsprecher geben unter etwa 300 Hz fast nichts ab. Darum wird der Bass abgezweigt und zweimal gleichgerichtet. Das verdoppelt
  // seine Tonhöhe je Stufe, ohne Leises lauter zu machen; das Ohr ergänzt den fehlenden Grundton selbst, Schläge bekommen so auch am Handy Wucht
  let zweig=[];const bild=n=>{summe.disconnect();zweig.forEach(k=>k.disconnect());zweig=[];const neu=(...k)=>{zweig.push(...k);return k};
    if(n==='handy'){const hoch=neu(F('highpass',130,.6),F('peaking',2600,.8,3),F('highshelf',7500,undefined,1.5),G(DB(1.5))),bass=neu(F('lowpass',175,.7),F('lowpass',175,.7),kurve(Math.abs,2),F('highpass',65,.7),kurve(Math.abs,2),F('highpass',230,.8),F('lowpass',1300,.6),G(1.5));kette(summe,...hoch,ein);kette(summe,...bass,ein)}
    else kette(summe,...neu(F('highpass',34,.7),G(DB(1))),ein);
    // Am Handy enger zusammen, damit Leises nicht untergeht; über Kopfhörer bleibt der Unterschied zwischen Block und Volltreffer groß
    setze(komp,n==='handy'?{threshold:-12,ratio:1.75}:{threshold:-11,ratio:1.6});P.stimme.gain.value=n==='handy'?.70:.9;P.bild=n};bild('gross');
  const ziel=(p,v,t,z)=>{p.setTargetAtTime(v,t,z)};let muff=0;
  P.out=out;P.summe=summe;P.klangbild=bild;P.laut=v=>ziel(out.gain,v,ac.currentTime,.03);
  P.halle=(n,neu=true)=>{P.hall.buffer=null;P.hall.buffer=neu?hallIR(ac,HALLEN[n]||HALLEN.verein):hallAlt(ac);hallG.gain.value=neu?.5:.3};
  P.regler=(k,v)=>ziel(eigen[k].gain,v<=0?0:DB((v-.7)*28),ac.currentTime,.05);
  P.platz=(k=1)=>{const t=ac.currentTime;for(const[n,d]of[['menge',9],['musik',6]]){const g=platz[n].gain;g.cancelScheduledValues(t);ziel(g,DB(-d*k),t,.007);ziel(g,1,t+.10+.05*k,.13)}};
  // Zeitlupe: Halle und Musik klingen wie unter Wasser, nah bleibt klar
  P.dumpf=(an,f=520,z=.05)=>{muff=an;const t=ac.currentTime;for(const k in tief){const q=tief[k].frequency;q.cancelScheduledValues(t);ziel(q,an?f:offen,t,an?z:.16)}};
  return P}
