// Läuft als Allererstes und holt die Figuren und das Publikum schon, während der Rest noch geladen wird.
// Die großen Dateien liegen zusätzlich gepackt vor (.gz, rund halb so groß). Kann der Browser das nicht entpacken, kommt die ungepackte Datei.
(()=>{const M=new Map(),basis=new URL('data/',document.baseURI).href,kann=typeof DecompressionStream==='function';
const roh=n=>fetch(basis+n).then(r=>{if(!r.ok)throw new Error('Datei fehlt: '+n);return r.arrayBuffer()});
const gz=async n=>{const r=await fetch(basis+n+'.gz');if(!r.ok)throw 0;const b=await r.arrayBuffer(),u=new Uint8Array(b,0,2);if(u[0]!==0x1f||u[1]!==0x8b)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const hol=n=>n.endsWith('.bin')&&kann?gz(n).catch(()=>roh(n)):roh(n);
// Jede Datei wird einmal abgeholt und danach vergessen, damit sie keinen Speicher belegt
window.HOLE=n=>{const p=M.get(n);M.delete(n);return p?p.catch(()=>hol(n)):hol(n)};
const vor=n=>{const p=hol(n);p.catch(()=>{});M.set(n,p)};
try{const q=new URLSearchParams(location.search),c=JSON.parse(localStorage.getItem('tkd-cfg')||'{}'),t=matchMedia('(pointer:coarse)').matches,auto=t?((navigator.hardwareConcurrency||4)>=8&&(navigator.deviceMemory||4)>=6?1:0):2,s=q.has('q')?+q.get('q'):(c.quality??'auto')==='auto'?auto:+c.quality,l=s>2?2:s>1?0:1;
  const F=[...new Set([c.p?.[0]?.sex||'m',c.p?.[1]?.sex||'f'])].map(x=>'fig_'+x+l);for(const f of F)vor(f+'.json');vor('publikum.json');for(const f of F)vor(f+'.bin');vor('publikum.bin');
  // Bilder der Figuren: der Browser merkt sie sich und nimmt sie gleich danach für die 3D-Figur
  const B=window.VORBILD=[];Promise.all(F.map(f=>M.get(f+'.bin'))).catch(()=>{}).then(()=>{for(const f of F)for(const n of['gear_n','cloth_n','gear_o','cloth_o','skin_n','skin_a','gear_a','skin_o','limb_a','limb_o']){const i=new Image();i.src=basis+f+'_'+n+'.webp';B.push(i)}})}catch{}
})();
