// „Zu zweit“: Menüseiten und Ablauf (Codes tauschen, Treffpunkt, Pause, Abbruch, Revanche). Verbindung und Gleichlauf stecken in js/zuzweit.js.
import {verbinde,Wirt,Gast,steckbrief,lesePerson,KENN,FASSUNG} from './zuzweit.js';
import {svg,lies} from './qrcode.js';
import {BELTS} from './turnier.js';
import {TECH} from './combat.js';
import {S,pauseTon,cheer} from './audio.js';
const $=i=>document.getElementById(i),GEDULD=45;
let wartet=null;
// Aufruf über den QR-Code: Adresse mit #z=… . Der Teil hinter # bleibt auf dem Handy und geht nicht an die Internetseite
// Der Antwort-Code trägt ein Stück des ersten Codes. So fällt auf, wenn die Kamera noch einen alten Code sieht
const marke=c=>c.slice(20,26);
const ausLink=t=>/#z=([\w-]{60,400})$/.exec(t)?.[1];
export function ladeLink(UI){const c=ausLink(location.hash);if(!c)return;history.replaceState(null,'',location.pathname+location.search);if(wartet?.match())return;UI.zweiBei(c)}
// Kamera als QR-Leser: erst der eingebaute des Browsers (Android), sonst der eigene. nimm(text) gibt true zurück, wenn es der gesuchte Code war
async function leser(video,nimm){if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error(),{name:'NotSupportedError'});const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}});let aus=false,D=null;video.srcObject=s;await video.play().catch(()=>{});
  try{if((await window.BarcodeDetector?.getSupportedFormats?.())?.includes('qr_code'))D=new BarcodeDetector({formats:['qr_code']})}catch{}
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});let n=0;
  (async()=>{while(!aus){await new Promise(r=>setTimeout(r,110));if(aus||document.hidden||video.readyState<2)continue;let T=[];if(D&&n++%3)try{T=(await D.detect(video)).map(x=>x.rawValue)}catch{D=null}else{const k=Math.min(1,800/Math.max(video.videoWidth,video.videoHeight));c.width=video.videoWidth*k;c.height=video.videoHeight*k;g.drawImage(video,0,0,c.width,c.height);const t=lies(g.getImageData(0,0,c.width,c.height).data,c.width,c.height);if(t)T=[t]}if(!aus&&T.some(nimm))break}})();
  return()=>{aus=true;s.getTracks().forEach(t=>t.stop());video.srcObject=null}}
const KAMERA=e=>({NotAllowedError:'Die Kamera ist nicht erlaubt. Tippe in der Adresszeile auf das Schloss und erlaube die Kamera für diese Seite.',NotFoundError:'Keine Kamera gefunden.',NotReadableError:'Die Kamera wird gerade von einer anderen App benutzt.',NotSupportedError:'Dieser Browser gibt keine Kamera frei.'}[e?.name]||'Die Kamera startet nicht.');
export const seiten=({UI,G:g,show,seg,esc,rollt,full,bel,touchDev})=>{
  let N=null,V=null,zu=()=>{},uhr=0;
  const kurz=()=>g().cfg.p[0].name.toLowerCase()==='du'?'':g().cfg.p[0].name;
  const nameFeld=()=>`<label class="zn">Dein Name <input type="text" id="zn" maxlength="14" autocomplete="off" value="${esc(kurz())}" placeholder="Spitzname reicht"></label>`;
  const nameHoeren=()=>{$('zn').oninput=e=>{const G=g();G.cfg.p[0].name=e.target.value.trim()||'Du';G.save()}};
  const seite=(h,on)=>{const u=show(h,on);return u};
  const fehler=(t,h,neu=UI.zwei)=>{weg();UI.back=UI.main;show(`<div class="scr dark"><h2>${t}</h2><p class="note" style="max-width:560px">${h}</p><div class="row" style="margin-top:16px"><button class="b p" data-a="n">Noch einmal</button><button class="b" data-a="b">Zum Menü</button></div></div>`,{n:neu,b:UI.main})};
  const WLAN='Beide Handys müssen im selben WLAN sein. In manchen Netzen dürfen Geräte nicht miteinander reden, zum Beispiel im Gäste-WLAN, in der Schule oder im Hotel. Dort klappt es nicht. Schalte auch ein VPN aus, falls eins läuft.';
  // Alles abbauen, was zur Verbindung gehört
  const weg=()=>{clearInterval(uhr);uhr=0;zu();zu=()=>{};V?.ende();V=null;const G=g();if(N){const war=!!N.p;N=wartet=G.netz=null;if(war)G.setFighter(1)}};
  const heim=()=>{const G=g();if(V&&N?.da)V.sag({k:'tschuess'});if(G.match)G.ruhe();weg();UI.main()};
  // ---- Sitzung: hängt als G.netz am Spiel
  const sitzung=gast=>{const G=g();return{gast,p:null,takt:null,da:false,nr:0,ich:null,er:null,verloren:false,bereit:[false,false],siege:[0,0],zuletzt:performance.now(),seitWeg:0,
    match:()=>!!G.match,verlassen:heim,
    // Einmal je Bild: der Wirt schickt Schritte, der Gast seine Eingaben
    bild(){const m=G.match;if(!m||!this.takt||!V)return;if(!gast)return V.wirf(this.takt.paket());const i=G.input.read(),k=m.phase==='fight'&&!G.paused;V.wirf(this.takt.paket(k?i:{mx:0,mz:0}))},
    pause(b){this.setzeIch(b?'pause':null)},
    sicht(h){if(!G.match||G.match.phase==='matchEnd'){V?.sag({k:'halt',g:h?'weg':null});return}if(h)this.setzeIch('weg');else if(this.ich==='weg')this.setzeIch('pause')},
    setzeIch(x){this.ich=x;V?.sag({k:'halt',g:x});halt()}}};
  // Pausiert, solange einer Pause macht, weg ist oder keine Nachrichten mehr kommen
  let weiter=0;function halt(){const G=g(),m=G.match;if(!N||!m)return;const an=N.ich||N.er||N.verloren;clearTimeout(weiter);weiter=0;if(m.phase==='matchEnd')return;
    if(an){if(!G.paused){G.paused=true;pauseTon(true);G.input.on=false;G.input.clear()}UI.zweiHalt()}
    else if(G.paused){UI.close();G.msg('Gleich geht’s weiter');weiter=setTimeout(()=>{if(!N||!G.match)return;G.paused=false;pauseTon(false);G.input.on=true;G.input.clear()},1300)}}
  function takt(){if(!N||!V)return;const G=g(),t=performance.now();V.sag({k:'p'});const still=t-N.zuletzt,v=still>1800;if(!document.hidden&&v!==N.verloren&&N.da){N.verloren=v;halt()}
    const fehlt=N.verloren||N.er==='weg';if(!fehlt||document.hidden)N.seitWeg=t;else if((t-N.seitWeg)/1000>GEDULD)return getrennt(`${N.p.name} ist nicht zurückgekommen.`);const e=$('zr');if(e&&fehlt&&!N.ich)e.textContent=`Noch ${Math.ceil(GEDULD-(t-N.seitWeg)/1000)} Sekunden, dann endet der Kampf.`}
  function getrennt(t){if(!N)return;const G=g();if(G.match)G.ruhe();fehler('Kampf beendet',esc(t))}
  // ---- Verbindung steht: vorstellen, dann Treffpunkt
  const kanal=gast=>verbinde({auf(){if(!N)return;zu();zu=()=>{};N.da=true;N.zuletzt=N.seitWeg=performance.now();clearInterval(uhr);uhr=setInterval(takt,500);const G=g();V.sag({k:'hallo',v:FASSUNG,p:steckbrief(G.P(0),G.myBelt(),gast?'Gast':'Gastgeber')})},
    zu(){if(!N)return;if(N.da)getrennt(N.p?`Die Verbindung zu ${N.p.name} ist weg.`:'Die Verbindung ist weg.');else fehler('Keine Verbindung',WLAN)},
    paket(p){if(!N)return;N.zuletzt=performance.now();if(N.takt&&g().match)N.takt.empfang(p,g().match.frame)},
    post(d){if(!N)return;N.zuletzt=performance.now();if(d.k==='hallo')return kommt(d);if(!N.p)return;
      if(d.k==='bereit'){N.bereit[1]=true;S.ui();stand();anfang()}else if(d.k==='zeit'&&gast){N.zeit=d.s===120?120:60;stand()}else if(d.k==='los'&&gast)los(d);
      else if(d.k==='halt'){N.er=d.g==='weg'||d.g==='pause'?d.g:null;N.seitWeg=performance.now();halt();stand()}else if(d.k==='tschuess')getrennt(`${N.p.name} hat aufgehört.`)}});
  async function kommt(d){if(N.p)return;const G=g(),n=N;if(d.v!==FASSUNG)return fehler('Unterschiedliche Fassungen','Ein Handy hat noch eine ältere Fassung des Spiels. Ladet beide die Seite neu und versucht es noch einmal.');n.p=lesePerson(d.p);await G.setFighter(1);if(N!==n)return;S.ok();cheer(.4);n.zeit=G.cfg.roundTime;if(!n.gast)V.sag({k:'zeit',s:n.zeit});UI.zweiTreff()}
  // Beide bereit: Der Wirt gibt das Startzeichen
  function anfang(){if(!N||N.gast||!N.bereit[0]||!N.bereit[1])return;const d={k:'los',nr:N.nr+1,seed:Math.random()*1e6|0,rt:N.zeit};V.sag(d);los(d)}
  function los(d){const G=g(),nr=d.nr|0;N.nr=nr;N.bereit=[false,false];N.ich=N.er=null;N.verloren=false;N.gezaehlt=false;N.takt=N.gast?new Gast(nr):new Wirt(nr);if(G.match)G.ruhe();UI.close();G.start('fight',{seed:(d.seed|0)+1,roundTime:d.rt===120?120:60,quick:nr>1,tasks:[]})}
  const drueck=()=>{if(!N||N.bereit[0])return;N.bereit[0]=true;S.ok();full();V.sag({k:'bereit'});stand();anfang()};
  // Zeile und Knopf auf Treffpunkt und Ergebnis nachführen
  function stand(){const e=$('zst'),b=$('zb');if(!N?.p||!e)return;const n=N.p.name;e.textContent=N.bereit[0]?`Warte auf ${n} …`:N.bereit[1]?`${n} ist bereit.`:N.er==='weg'?`${n} ist kurz weg.`:'';if(b)b.disabled=N.bereit[0];if(N.gast&&$('zz'))$('zz').textContent=N.zeit>60?'2 Minuten':'1 Minute'}
  return{
  zwei(){if(N)weg();const G=g();G.view=null;UI.back=UI.main;show(`<div class="scr dark"><h2>Zu zweit</h2><p class="note" style="max-width:600px;margin-bottom:12px">Ihr kämpft gegeneinander, jeder auf seinem eigenen Handy. Beide müssen im selben WLAN sein. Jeder scannt einmal den Code des anderen, dann geht es los.</p>${nameFeld()}<div class="lv" style="max-width:640px"><button data-a="e"><b>Spiel eröffnen</b><span>Du zeigst den ersten Code. Der andere scannt ihn mit seiner Kamera-App.</span></button><button data-a="m"><b>Mitmachen</b><span>Der andere hat eröffnet. Du scannst seinen Code hier im Spiel.</span></button></div><p class="note" style="max-width:600px;margin-top:10px">Das andere Handy bekommt deinen Namen, deine Figur, Anzug und Gürtel. Dein Foto bleibt hier.</p><div class="row"><button class="b" data-a="b">Zurück</button></div></div>`,{e:UI.zweiAuf,m:UI.zweiScan,b:UI.main});nameHoeren()},
  // Wirt: eigenen Code zeigen und gleichzeitig nach dem Code des Gastes schauen
  async zweiAuf(){weg();const G=g();await G.clearOpp();N=wartet=G.netz=sitzung(false);const n=N;V=kanal(false);const v=V;UI.back=heim;
    show(`<div class="scr dark qs"><div class="qk zq"><div class="qw" id="zc"><p class="note">Kamera wird geöffnet …</p></div><div><h2>Zu zweit</h2><ol class="zs"><li>Der andere scannt diesen Code mit seiner Kamera-App und öffnet den Link.</li><li>Auf seinem Handy erscheint auch ein Code. Halte deine Kamera darauf.</li></ol><div class="zv"><video id="zv" muted playsinline autoplay></video></div><p class="note" id="zm" role="status"></p><nav><button class="b" data-a="b">Abbrechen</button></nav></div></div></div>`,{b:heim});
    let halten,eigen='';try{halten=await leser($('zv'),t=>{if(N!==n||!t.startsWith(KENN)||!eigen)return false;const m=$('zm'),r=t.slice(KENN.length);if(!r.startsWith(eigen)){if(m)m.textContent='Das ist ein alter Code. Der andere muss deinen neuen scannen.';return false}v.nimm(r.slice(eigen.length)).then(()=>{S.ok();if(m)m.textContent='Code erkannt, verbinde …';setTimeout(()=>{if(N===n&&!n.da)fehler('Keine Verbindung',WLAN,UI.zweiAuf)},15000)}).catch(e=>{console.warn('Zu zweit',e);if(N===n)fehler(e.name==='Fassung'?'Unterschiedliche Fassungen':'Der Code passt nicht','Fangt bitte noch einmal von vorn an. Der andere scannt dabei deinen neuen Code.',UI.zweiAuf)});return true})}catch(e){if(N===n)fehler('Kamera fehlt',KAMERA(e)+' Du brauchst sie, um den Code des anderen zu scannen.',UI.zweiAuf);return}
    if(N!==n){halten();return}zu=halten;
    // Erst mit erlaubter Kamera nennt der Browser die echte Adresse im WLAN, darum kommt der Code danach
    try{const a=await v.eroeffne();if(N!==n)return;if(!a.adressen)return fehler('Kein WLAN gefunden','Verbinde dieses Handy mit dem WLAN und versuche es noch einmal. '+WLAN,UI.zweiAuf);eigen=marke(a.text);const z=$('zc');if(z)z.innerHTML=svg(location.origin+location.pathname+'#z='+a.text,'gross','Code zum Mitmachen')}catch(e){console.warn('Zu zweit',e);if(N===n)fehler('Das klappt hier nicht','Dieser Browser erlaubt keine direkte Verbindung. Versuche es mit Chrome oder Safari.',UI.zweiAuf)}},
  // Gast über „Mitmachen“: ersten Code im Spiel scannen
  async zweiScan(){weg();N=wartet=null;let da=true;const raus=()=>{da=false;zu();zu=()=>{};UI.zwei()};UI.back=raus;show(`<div class="scr dark qs"><div class="qk zq"><div class="zv gr"><video id="zv" muted playsinline autoplay></video></div><div><h2>Mitmachen</h2><p>Halte deine Kamera auf den Code des anderen.</p><p class="note" role="status" id="zm"></p><nav><button class="b" data-a="b">Zurück</button></nav></div></div></div>`,{b:raus});
    try{const h=await leser($('zv'),t=>{const c=ausLink(t);if(!da||!c)return false;S.ok();UI.zweiBei(c);return true});if(da&&$('zv')&&!N)zu=h;else h()}catch(e){if(da)fehler('Kamera fehlt',KAMERA(e)+' Du kannst den Code auch mit der Kamera-App deines Handys scannen.',UI.zweiScan)}},
  // Gast: Antwort-Code zeigen und warten
  async zweiBei(c){const G=g();weg();if(G.match)G.ruhe();await G.clearOpp();N=wartet=G.netz=sitzung(true);const n=N;V=kanal(true);const v=V;UI.back=heim;
    show(`<div class="scr dark qs"><div class="qk zq"><div class="qw" id="zc"><p class="note">Code wird gemacht …</p></div><div><h2>Zu zweit</h2><p>Halte diesen Code vor die Kamera des anderen. Danach geht es von selbst weiter.</p>${nameFeld()}<p class="note" id="zm" role="status"></p><nav><button class="b" data-a="b">Abbrechen</button></nav></div></div></div>`,{b:heim});nameHoeren();
    try{const a=await v.tritt(c);if(N!==n)return;const z=$('zc');if(z)z.innerHTML=svg(KENN+marke(c)+a,'gross','Dein Antwort-Code');setTimeout(()=>{const m=$('zm');if(N===n&&!n.da&&m)m.textContent='Klappt es nicht? Brecht beide ab und fangt neu an. Ihr müsst im selben WLAN sein.'},40000)}
    catch(e){console.warn('Zu zweit',e);if(N===n)fehler(e.name==='Fassung'?'Unterschiedliche Fassungen':'Der Code passt nicht',e.name==='Fassung'?'Ein Handy hat noch eine ältere Fassung des Spiels. Ladet beide die Seite neu.':'Lass den anderen einen neuen Code zeigen und scanne ihn noch einmal.')}},
  // Treffpunkt: beide sehen sich, wählen die Länge und melden sich bereit
  zweiTreff(){const G=g();if(!N?.p)return;UI.back=heim;G.view='both';const p=G.P(0),q=N.p,k=(x,b,r)=>`<div class="card ${r?'r':''}"><b>${esc(x.name)}</b><p class="note">${bel(BELTS[b])} ${BELTS[b].name}</p></div>`;show(`<div class="scr ztr"><div class="two zt">${k(p,G.myBelt())}${k(q,q.belt,1)}</div><div class="bot"><div class="opt"><div>Rundenlänge<small>Zwei gewonnene Runden entscheiden</small></div>${N.gast?'<b id="zz"></b>':seg('r',N.zeit,[[60,'1 Minute'],[120,'2 Minuten']])}</div><div class="row"><button class="b p" id="zb" data-a="go">Bereit</button><button class="b" data-a="b">Abbrechen</button><p class="note" id="zst" role="status"></p></div></div></div>`,{r(v){N.zeit=+v;V.sag({k:'zeit',s:N.zeit});UI.zweiTreff()},go:drueck,b:heim});stand()},
  // Pause: eigene mit Knöpfen, sonst Hinweis, worauf gewartet wird
  zweiHalt(){if(!N?.p)return;const n=esc(N.p.name),ich=N.ich;UI.back=ich==='pause'?()=>N?.pause(false):null;show(`<div class="scr full"><div class="menu"><h2>${ich?'Pause':N.er==='pause'?`${n} macht Pause`:N.er==='weg'?`${n} ist kurz weg`:'Verbindung unterbrochen'}</h2><p class="note" id="zr" role="status">${ich||N.er==='pause'?'Der Kampf steht auf beiden Handys.':''}</p><nav>${ich?'<button class="b p" data-a="w">Weiter</button><button class="b" data-a="h">So wird gespielt</button>':''}<button class="b" data-a="q">Kampf verlassen</button></nav></div></div>`,{w(){N?.pause(false)},h:UI.help,q:heim})},
  // Ergebnis: ohne Sterne, Gürtel und Rekorde. Revanche ohne neues Scannen
  zweiErg(){const G=g(),m=G.match,me=m.winner===0,s=m.f.map(f=>f.stats),R=m.f.map(f=>f.rounds),q=N.p,du=esc(G.P(0).name),er=esc(q.name);if(!N.gezaehlt){N.gezaehlt=true;N.siege[me?0:1]++}$('msg').className='';$('sub').className='';G.input.on=false;$('hud').classList.add('hide');UI.back=null;
    const b=i=>{const y=s[i].by||{},k=Object.keys(y).sort((a,c)=>y[c].pts-y[a].pts)[0];return k&&y[k].pts?TECH[k].name:'–'};
    rollt(show(`<div class="scr dark erg ${me?'sieg':''}"><div class="menu res" style="max-width:640px"><h1>${me?'Gewonnen!':'Verloren'}</h1><div class="est"><span class="bl"><small>${du}</small><b>${R[0]}</b></span><i>:</i><span class="rt"><b>${R[1]}</b><small>${er}</small></span><em>Runden</em></div>${N.nr>1?`<p style="color:var(--gold);font-weight:700">Kämpfe heute: ${N.siege[0]} : ${N.siege[1]}</p>`:''}<table><tr><th></th><th>${du}</th><th>${er}</th></tr>${m.log.map(l=>`<tr><td>Runde ${l.round} <small style="color:var(--dim)">${esc(l.why)}</small></td><td>${l.w===0?'<b>'+l.score[0]+'</b>':l.score[0]}</td><td>${l.w===1?'<b>'+l.score[1]+'</b>':l.score[1]}</td></tr>`).join('')}<tr><td>Treffer / Versuche</td><td>${s[0].landed} / ${s[0].thrown}</td><td>${s[1].landed} / ${s[1].thrown}</td></tr><tr><td>Geblockt</td><td>${s[0].blocked}</td><td>${s[1].blocked}</td></tr><tr><td>Beste Technik</td><td>${b(0)}</td><td>${b(1)}</td></tr></table><p class="note" id="zst" role="status"></p><nav><button class="b p" id="zb" data-a="n">Revanche</button><button class="b" data-a="q">Zum Menü</button></nav></div></div>`,{n:drueck,q:heim}));stand()}}};
