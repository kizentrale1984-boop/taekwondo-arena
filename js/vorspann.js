// Vorspann beim Start: Vereinslogo, „TG NETTETAL“ und der Name des Spiels fliegen herein, während im Hintergrund geladen wird.
// Bewegt werden nur Lage, Drehung und Deckkraft, darum läuft es auch dann weiter, wenn das Laden den Prozessor beschäftigt.
(()=>{const L=document.getElementById('load');if(!L)return;const $=s=>L.querySelector(s);
// So fliegen die Buchstaben: jeder kommt aus einer anderen Richtung (Reihenfolge fest, damit es immer gleich aussieht)
const setze=(e,t,kl,f)=>{[...t].forEach((c,i)=>{const s=document.createElement('span');s.textContent=c===' '?'\u00a0':c;s.setAttribute('aria-hidden','true');const[x,y,r,z,d]=f(i,t.length);s.style.cssText=`--x:${x}vw;--y:${y}vh;--r:${r}deg;--z:${z};--d:${d}s`;if(kl)s.className=kl(i,c);e.append(s)});e.setAttribute('aria-label',t);e.setAttribute('role','text')};
setze($('.v1'),'TG NETTETAL',i=>i>7?'t':'',i=>[[-40,-60],[30,-80],[0,0],[60,-30],[70,40],[-50,60],[40,80],[-30,-90],[65,-55],[80,20],[55,70]][i].concat([i%2?160:-140,2.6,.95+i*.055]));
setze($('.v2'),'TAEKWONDO',null,(i,n)=>[(i-(n-1)/2)*7,34,0,1,1.75+Math.abs(i-(n-1)/2)*.05]);
setze($('.v3'),'CHAGI',i=>i>2?'t':'k',i=>i<3?[-95-i*8,-6+i*4,-40,1.5,3.02+(2-i)*.08]:[4,-28,0,.72,2.75+(i-3)*.12]);
const G=$('.vg');['#f4f2ea','#ffd23c','#2f9e57','#2467e0','#d8232f','#15161c'].forEach((c,i)=>{const b=document.createElement('i');b.style.cssText=`--c:${c};--i:${i}`;G.append(b)});
const q=new URLSearchParams(location.search),ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches;let schon=false;try{schon=!!sessionStorage.getItem('vorspann');sessionStorage.setItem('vorspann','1')}catch{}
let fertig,da=false;const ende=new Promise(r=>fertig=r),zeig=()=>{if(da)return;da=true;L.classList.add('los','fertig');fertig()},DAUER=4700;
// Nach einem Neuladen (z. B. andere Grafikstufe) nicht noch einmal abspielen
if(q.has('test')||schon||ruhig)zeig();else{// Ton nur, wenn er in der Hörprobe nicht abgeschaltet wurde. Verbietet der Browser ihn vor dem ersten Tippen, kommt die Trommel beim ersten Tippen
  let ton=null;try{const c=JSON.parse(localStorage.getItem('tkd-cfg')||'{}');const w=c.klang?.vorspann??'neu';if(w!=='aus'&&(c.vol??.8)>0){ton=new Audio(w==='alt'?'ton/vorspann.mp3':'ton/vorspann_neu.mp3');ton.volume=Math.min(1,c.vol??.8);ton.preload='auto';ende.then(()=>{const a=ton;if(!a||a.spaeter)return;const t=setInterval(()=>{a.volume=Math.max(0,a.volume-.12);if(!a.volume){a.pause();clearInterval(t)}},60)})}}catch{}
  const los=()=>{if(L.classList.contains('los'))return;L.classList.add('los');ton?.play().catch(()=>{const a=ton;if(!a)return;a.spaeter=true;const E=['pointerup','keydown'],f=()=>{E.forEach(e=>removeEventListener(e,f,true));a.volume=Math.min(1,a.volume);if(!window.G?.match){a.currentTime=1.4;a.play().catch(()=>{})}};E.forEach(e=>addEventListener(e,f,true))});setTimeout(zeig,DAUER)},b=$('.vs');b.complete&&b.naturalWidth?los():(b.onload=los,setTimeout(los,1200));
  const weiter=e=>{if(e.type==='keydown'&&(e.repeat||/^F\d|Control|Alt|Meta|Shift/.test(e.key)))return;zeig()};L.addEventListener('pointerdown',weiter);addEventListener('keydown',weiter);ende.then(()=>removeEventListener('keydown',weiter))}
window.VORSPANN={ende,weg(){L.style.opacity=0;L.style.pointerEvents='none';setTimeout(()=>L.remove(),650)}}})();
