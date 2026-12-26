// Bewegungen als Schlüsselbilder. Raum: x = zum Gegner, y = oben, z = rechts. Trittbein ist immer rechts,
// links wird gespiegelt. Zeit p: 0-1 Ausholen, 1-2 Treffer, 2-3 Zurücknehmen.
import {MOCAP} from './mocap.js';
import {schritte as tanzSchritte} from './tanz.js';
import {schritte as paarSchritte} from './paar.js';
// Lebendiges Stehen: kleine Gewichts- und Armbewegungen eines echten Boxers als Endlosschleife
export const IDLE=MOCAP.idle.map(l=>({n:Object.values(l.c)[0].length,hz:l.hz,c:Object.entries(l.c)}));
export const CH=['px','py','pz','pux','puz','pyaw','cux','cuz','cyaw','hux','huz','hyaw',
 'Rk','Rtx','Rty','Rtz','Rsx','Rsy','Rsz','Rnx','Rny','Rnz','Rft','Lk','Ltx','Lty','Ltz','Lsx','Lsy','Lsz','Lnx','Lny','Lnz','Lft',
 'Rhx','Rhy','Rhz','Rhr','Lhx','Lhy','Lhz','Lhr','Rfy','Rhe','Lfy','Lhe'];
export const C={};CH.forEach((n,i)=>C[n]=i);export const NC=CH.length;
export const YAW=new Set([C.pyaw,C.cyaw,C.hyaw,C.Rfy,C.Lfy]);
const NEG=['pz','puz','pyaw','cuz','cyaw','huz','hyaw','Rtz','Rsz','Rnz','Ltz','Lsz','Lnz','Rhz','Lhz','Rfy','Lfy'].map(n=>C[n]);
const SWAP=CH.map((n,i)=>n[0]==='R'?C['L'+n.slice(1)]:n[0]==='L'?C['R'+n.slice(1)]:i);
export function mirror(a,o=new Float64Array(NC)){for(let i=0;i<NC;i++)o[i]=a[SWAP[i]];for(const i of NEG)o[i]=-o[i];return o}
const P=o=>{const a=new Float64Array(NC);for(const k in o)a[C[k]]=o[k];return a};
const legHang={Rtx:.1,Rty:-1,Rtz:.05,Rsx:-.1,Rsy:-1,Rsz:0,Rnx:1,Rny:0,Rnz:.3,Ltx:.1,Lty:-1,Ltz:-.05,Lsx:-.1,Lsy:-1,Lsz:0,Lnx:1,Lny:0,Lnz:-.3};
// Kampfstellung, links vorn
export const STANCE=P({...legHang,py:-.092,pux:.03,pyaw:50,cux:.08,cyaw:44,hux:.1,hyaw:4,
  Lhx:.31,Lhy:-.10,Lhz:-.21,Lhr:10,Rhx:.25,Rhy:-.07,Rhz:.045,Rhr:-10,Rfy:62,Rhe:.035,Lfy:14,Lhe:.015});
export const BLOCK=P({...legHang,py:-.12,pux:-.02,pyaw:44,cux:.1,cyaw:26,hux:.16,hyaw:4,
  Lhx:.25,Lhy:.13,Lhz:-.17,Lhr:20,Rhx:.24,Rhy:-.19,Rhz:-.07,Rhr:-30,Rfy:60,Rhe:.02,Lfy:14});
export const ATTENTION=P({...legHang,py:0,cux:0,Lhx:.03,Lhy:-.53,Lhz:-.27,Rhx:.03,Rhy:-.53,Rhz:.27});
export const FEET={L:[.27,-.075,14],R:[-.29,.115,62]}; // Kampfstellung links vorn: x,z,Drehung
export const REST_FEET={L:[0,-.1,-8],R:[0,.1,8]};
const v3=(o,k,n)=>{o[k+'x']=n[0];o[k+'y']=n[1];o[k+'z']=n[2]};
// kompakte Schreibweise: K(p,{th:[..],sh:[..],kn:[..],pu:[x,z],...})
const K=(p,o)=>{const r={};for(const k in o){const x=o[k];if(k==='th')v3(r,'Rt',x);else if(k==='sh')v3(r,'Rs',x);else if(k==='kn')v3(r,'Rn',x);else if(k==='lth')v3(r,'Lt',x);else if(k==='lsh')v3(r,'Ls',x);else if(k==='lkn')v3(r,'Ln',x);else if(k==='rh')v3(r,'Rh',x);else if(k==='lh')v3(r,'Lh',x);else if(k==='pel'){r.px=x[0];r.py=x[1];r.pz=x[2]||0}else if(k==='pu'){r.pux=x[0];r.puz=x[1]||0}else if(k==='cu'){r.cux=x[0];r.cuz=x[1]||0}else if(k==='hu'){r.hux=x[0];r.huz=x[1]||0}else if(k==='ft')r.Rft=x;else if(k==='kw')r.Rk=x;else if(k==='sfy')r.Lfy=x;else if(k==='she')r.Lhe=x;else r[k]=x}return{p,r}};
const guardL=[.24,-.13,-.12],guardR=[.22,-.12,.07];
export const MOVES={
 ap:{keys:[
  K(0,{kw:0}),K(.16,{kw:.15,pyaw:44,pel:[-.02,-.095]}),
  K(.45,{kw:1,th:[.45,-.86,.12],sh:[-.72,-.68,.05],kn:[.85,.5,.05],pyaw:22,cyaw:34,pu:[.02],cu:[.04],lh:guardL}),
  K(.78,{th:[.86,.47,.03],sh:[-.28,-.95,.02],kn:[-.45,.88,0],pyaw:2,cyaw:22,pu:[-.1],cu:[-.05],pel:[.05,-.02],sfy:-28,she:.03}),
  K(1.05,{th:[.95,.26,0],sh:[.965,.24,0],kn:[-.25,.96,0],ft:-6,pyaw:-14,cyaw:14,pu:[-.3],cu:[-.27],pel:[.15,.0],hu:[-.02],rh:[.06,-.38,.27],lh:[.26,-.09,-.17],sfy:-42,she:.05}),
  K(1.8,{th:[.95,.24,0],sh:[.965,.22,0],pyaw:-15,pu:[-.3],cu:[-.25]}),
  K(2.3,{kw:1,th:[.83,.4,.03],sh:[-.3,-.95,0],kn:[-.4,.9,0],ft:0,pyaw:-18,cyaw:4,pu:[-.08],cu:[-.02],pel:[.05,-.03],sfy:-45}),
  K(2.75,{kw:.1,th:[.35,-.92,0],sh:[-.1,-1,0]})],flip:true},
 dollyo:{keys:[
  K(0,{kw:0}),K(.15,{kw:.1,pyaw:46,cyaw:48,pel:[-.03,-.1]}),
  K(.42,{kw:1,th:[.42,-.82,.34],sh:[-.66,-.62,.42],kn:[.8,.45,-.1],pyaw:14,cyaw:36,pu:[0],cu:[.03],sfy:-30,she:.04}),
  K(.78,{th:[.9,.28,.2],sh:[-.62,-.18,.76],kn:[.3,.45,-.84],ft:35,pyaw:-48,cyaw:-4,pu:[-.2],cu:[-.13],pel:[.05,.0],sfy:-92,she:.05,rh:[.14,-.3,.2],lh:[.2,-.1,-.1]}),
  K(.93,{sh:[.28,.06,.95]}),K(1.05,{th:[.975,.2,.02],sh:[.965,.2,-.04],kn:[.02,.2,-.98],ft:62,pyaw:-96,cyaw:-52,pu:[-.42,.02],cu:[-.36,.04],hu:[-.12],pel:[.14,.02],sfy:-134,rh:[-.08,-.42,.3],lh:[.2,-.08,.0]}),
  K(1.45,{th:[.965,.2,-.1],sh:[.955,.18,-.16],pyaw:-104,cyaw:-60}),
  K(1.98,{sh:[.42,.08,.9]}),K(2.3,{th:[.93,.3,-.06],sh:[-.36,-.14,.85],kn:[.12,.4,-.9],ft:40,pyaw:-92,cyaw:-62,pu:[-.24],cu:[-.18],pel:[.08,-.01],sfy:-128}),
  K(2.6,{kw:.9,th:[.72,-.42,-.05],sh:[-.3,-.9,.2],kn:[.7,.5,-.4],ft:10,pyaw:-70,cyaw:-54}),
  K(2.88,{kw:.05,th:[.3,-.94,0],sh:[-.1,-1,0]})],flip:true},
 dollyoH:{keys:[
  K(0,{kw:0}),K(.14,{kw:.1,pyaw:47,cyaw:50,pel:[-.03,-.11]}),
  K(.4,{kw:1,th:[.44,-.78,.36],sh:[-.66,-.62,.42],kn:[.8,.45,-.1],pyaw:14,cyaw:38,pu:[0],cu:[.03],sfy:-30,she:.04}),
  K(.76,{th:[.84,.52,.2],sh:[-.55,-.36,.76],kn:[.3,.5,-.8],ft:35,pyaw:-50,cyaw:-10,pu:[-.32],cu:[-.24],pel:[.03,.02],sfy:-96,she:.06,rh:[.1,-.3,.22],lh:[.2,-.1,-.1]}),
  K(.93,{sh:[.25,.2,.94]}),K(1.05,{th:[.77,.64,.02],sh:[.76,.65,-.04],kn:[.05,.2,-.98],ft:64,pyaw:-100,cyaw:-62,pu:[-.68,.02],cu:[-.6,.06],hu:[-.3],pel:[.1,.04],sfy:-146,rh:[-.12,-.42,.32],lh:[.2,-.06,.02]}),
  K(1.45,{th:[.76,.63,-.12],sh:[.75,.62,-.2],pyaw:-108,cyaw:-70}),
  K(1.98,{sh:[.4,.35,.84]}),K(2.3,{th:[.86,.48,-.08],sh:[-.3,-.1,.88],kn:[.12,.4,-.9],ft:40,pyaw:-94,cyaw:-66,pu:[-.36],cu:[-.3],pel:[.06,0],sfy:-132}),
  K(2.62,{kw:.9,th:[.72,-.36,-.05],sh:[-.3,-.9,.2],kn:[.7,.5,-.4],ft:10,pyaw:-70,cyaw:-55}),
  K(2.9,{kw:.05,th:[.3,-.94,0],sh:[-.1,-1,0]})],flip:true},
 yop:{front:true,keys:[
  K(0,{kw:0}),K(.14,{kw:.25,pel:[-.03,-.09]}),
  K(.55,{kw:1,th:[.52,.5,-.62],sh:[.12,-.66,.72],kn:[.45,.78,-.3],ft:-8,pyaw:-84,cyaw:-60,pu:[-.16],cu:[-.06],pel:[0,-.01],sfy:-118,she:.03,lh:[.2,-.12,-.02]}),
  K(1.05,{th:[.975,.19,-.02],sh:[.975,.19,0],kn:[.0,.02,-1],ft:-4,pyaw:-108,cyaw:-88,pu:[-.52],cu:[-.52],hu:[-.2],pel:[.12,.02],sfy:-150,she:.03,rh:[-.02,-.42,.26],lh:[.2,-.1,.02]}),
  K(1.9,{th:[.975,.18,-.02],sh:[.975,.18,0],pyaw:-108,cyaw:-88,pu:[-.5],cu:[-.5]}),
  K(2.35,{kw:1,th:[.6,.42,-.5],sh:[.1,-.72,.66],kn:[.45,.78,-.3],pyaw:-84,cyaw:-66,pu:[-.18],cu:[-.1],pel:[.0,-.02],sfy:-115}),
  K(2.8,{kw:.05,th:[.3,-.94,0],sh:[-.1,-1,0],kn:[1,0,0]})]},
 // Abwärtstritt: tief ansetzen, Hüfte schiebt nach vorn, Ferse des Standfußes hebt ab, nach dem Treffer sinkt der ganze Körper mit
 naeryo:{keys:[
  K(0,{kw:0}),K(.16,{kw:.1,pyaw:47,cyaw:50,pel:[-.05,-.15],pu:[.05],cu:[.13],hu:[.1],she:.0}),
  K(.38,{kw:1,th:[.58,-.70,.36],sh:[-.42,-.88,.2],kn:[.8,.55,.1],pyaw:28,cyaw:42,pu:[.0],cu:[.05],pel:[.0,-.10],sfy:-8,she:.03,lh:[.27,-.08,-.17],rh:[.16,-.22,.16]}),
  K(.66,{th:[.62,.70,.40],sh:[.50,.76,.42],kn:[-.7,.66,0],ft:16,pyaw:4,cyaw:32,pu:[-.18],cu:[-.10],pel:[.05,-.01],sfy:-28,she:.08}),
  K(.9,{th:[.42,.96,.14],sh:[.38,.98,.10],kn:[-.95,.42,0],ft:26,pyaw:-12,cyaw:25,pu:[-.27],cu:[-.17],hu:[.05],pel:[.09,.03],she:.10,rh:[-.02,-.38,.32],lh:[.26,-.02,-.22]}),
  K(1.12,{th:[.77,.64,0],sh:[.78,.64,0],kn:[-.6,.78,0],ft:30,pyaw:-22,cyaw:12,pu:[-.18],cu:[-.06],hu:[.16],pel:[.14,.02],sfy:-42,she:.07}),
  K(1.55,{pu:[-.03],cu:[.14],hu:[.18],pel:[.15,-.05],she:.03}),
  K(1.9,{th:[.97,.02,-.02],sh:[.96,-.10,0],kn:[0,1,0],ft:20,pyaw:-30,cyaw:-6,pu:[.02],cu:[.20],hu:[.16],pel:[.15,-.08],rh:[.10,-.26,.22],lh:[.22,-.2,-.16]}),
  K(2.3,{kw:1,th:[.74,-.55,0],sh:[.34,-.94,0],kn:[.75,.6,0],pyaw:-40,cyaw:-22,pu:[.06],cu:[.19],pel:[.12,-.13],sfy:-52,she:.03}),
  K(2.62,{kw:.05,th:[.36,-.92,0],sh:[-.12,-1,0],pel:[.05,-.17],pu:[.05],cu:[.15]})],flip:true},
 // Drehtritt nach hinten: Kopf zuerst, tief drehen, Knie an die Brust ziehen, dann gerade durchstoßen und wieder anziehen
 dwit:{keys:[
  K(0,{kw:0}),K(.16,{kw:0,pyaw:60,cyaw:82,pel:[-.03,-.16],hyaw:44,pu:[.03],cu:[.1],lh:[.24,-.14,-.02],rh:[.2,-.16,.06]}),
  K(.38,{kw:.55,th:[-.25,-.94,.12],sh:[-.35,-.92,.1],kn:[-.7,.1,.6],pyaw:124,cyaw:146,hyaw:204,pu:[-.03],cu:[-.05],pel:[-.01,-.14],sfy:96,she:.05,lh:[.22,-.16,-.10],rh:[.2,-.18,.10]}),
  K(.62,{kw:1,th:[-.80,-.52,.06],sh:[.55,-.80,.0],kn:[-.85,.5,0],ft:-10,pyaw:172,cyaw:182,hyaw:266,pu:[-.17],cu:[-.16],pel:[.0,-.12],sfy:152,she:.02,lh:[.24,-.18,-.13],rh:[.22,-.2,.12]}),
  K(.80,{th:[-.42,-.74,.06],sh:[.86,-.38,0],pyaw:184,cyaw:184,hyaw:276,pu:[-.42],cu:[-.42],pel:[.06,-.06]}),
  K(1.05,{th:[.985,.1,.02],sh:[.985,.14,0],kn:[.12,-.98,-.1],ft:-10,pyaw:192,cyaw:182,hyaw:280,pu:[-.68],cu:[-.74],hu:[-.42],pel:[.16,-.01],sfy:182,she:.05,rh:[.10,-.34,.24],lh:[.22,-.26,-.14]}),
  K(1.85,{th:[.985,.1,.02],sh:[.985,.12,0],pyaw:194,cyaw:186,pu:[-.64],cu:[-.68],hyaw:282,pel:[.16,-.02]}),
  K(2.27,{kw:1,th:[.24,-.76,.24],sh:[.66,-.70,.1],kn:[-.15,-.6,.7],ft:0,pyaw:232,cyaw:236,hyaw:318,pu:[-.26],cu:[-.25],pel:[.09,-.09],sfy:218}),
  K(2.5,{kw:.7,th:[.28,-.90,.22],sh:[-.05,-1,.05],kn:[.4,0,.8],pyaw:262,cyaw:272,hyaw:340,pu:[-.05],cu:[-.02],pel:[.07,-.13],sfy:246}),
  K(2.72,{kw:.05,th:[.25,-.94,.1],sh:[-.05,-1,0],kn:[.8,0,.5],pyaw:292,cyaw:304,hyaw:353,sfy:275,pel:[.03,-.17],pu:[.05],cu:[.12]}),K(3,{pyaw:310,cyaw:316,hyaw:356,sfy:298})],flip:true,turn:360},
 // gedrehter Hakentritt: Oberkörper dreht voraus und kippt weit weg, das Bein peitscht hinterher
 huryeo:{keys:[
  K(0,{kw:0}),K(.16,{kw:0,pyaw:62,cyaw:90,pel:[-.03,-.17],hyaw:40,pu:[.02],cu:[.08],lh:[.24,-.12,.0],rh:[.18,-.16,.05]}),
  K(.34,{kw:.4,th:[-.1,-.96,.1],sh:[-.3,-.93,0],kn:[-.7,.1,.5],pyaw:126,cyaw:166,hyaw:226,pu:[-.03],cu:[-.04],pel:[-.01,-.15],sfy:100,she:.06,lh:[.2,-.14,-.14],rh:[.2,-.14,.10]}),
  K(.56,{kw:1,th:[-.42,-.66,-.46],sh:[.18,-.84,-.44],kn:[-.8,-.1,.3],pyaw:180,cyaw:226,hyaw:326,pu:[-.26],cu:[-.30],pel:[.0,-.08],sfy:172,she:.05,rh:[.1,-.2,.24],lh:[.2,-.18,-.2]}),
  K(.82,{th:[.32,.20,-.92],sh:[.52,.34,-.78],kn:[-.9,.1,-.35],ft:12,pyaw:228,cyaw:252,hyaw:352,pu:[-.62],cu:[-.66],pel:[.03,-.01],sfy:216,she:.07,rh:[-.12,-.30,.40],lh:[.12,-.2,-.32]}),
  K(1.06,{th:[.8,.58,-.02],sh:[.8,.59,.02],kn:[-.1,.12,-.98],ft:26,pyaw:264,cyaw:264,hyaw:356,pu:[-.76],cu:[-.78],hu:[-.40],pel:[.08,.03],sfy:246,she:.07}),
  K(1.55,{th:[.78,.54,.24],sh:[.60,.52,.52],kn:[.3,.1,-.9],pyaw:280,cyaw:276,pu:[-.70],cu:[-.70]}),
  K(1.9,{th:[.70,.42,.52],sh:[.36,.36,.85],kn:[.6,.1,-.75],pyaw:296,cyaw:288,pu:[-.60],cu:[-.56],hyaw:358,rh:[.04,-.34,.34],lh:[.2,-.1,-.2]}),
  K(2.22,{kw:1,th:[.42,-.12,.86],sh:[-.62,-.36,.66],kn:[.8,.3,-.35],ft:20,pyaw:336,cyaw:324,hyaw:360,pu:[-.30],cu:[-.24],pel:[.02,-.08],sfy:314,she:.04}),
  K(2.5,{kw:.7,th:[-.10,-.92,.36],sh:[-.45,-.88,.1],kn:[.6,.1,.7],pyaw:380,cyaw:362,pu:[-.02],cu:[.05],pel:[.0,-.14]}),
  K(2.75,{kw:0,pyaw:402,cyaw:392,pel:[-.01,-.17],pu:[.05],cu:[.13]}),K(3,{pyaw:410,cyaw:404,hyaw:364,sfy:374})],turn:360},
 jirugi:{keys:[
  K(0,{}),K(.32,{pyaw:56,cyaw:60,rh:[.1,-.26,.2],Rhr:0,pel:[-.03,-.11],lh:[.36,-.1,-.2]}),
  K(1.05,{pyaw:-4,cyaw:-26,cu:[.16],pu:[.1],rh:[.66,-.24,.13],Rhr:-85,lh:[.1,-.24,-.2],pel:[.14,-.13],Rhe:.09,Rfy:20,hu:[.1]}),
  K(1.8,{pyaw:-4,cyaw:-26,rh:[.66,-.24,.13],Rhr:-85}),
  K(2.4,{rh:[.3,-.12,.08],Rhr:-30,pyaw:26,cyaw:20,Rhe:.05,Rfy:44})]},
 feint:{keys:[
  K(0,{kw:0}),K(.5,{kw:.4,pyaw:36,cyaw:46,pel:[-.01,-.1]}),
  K(1.2,{kw:1,th:[.72,-.12,.3],sh:[-.6,-.6,.5],kn:[.6,.6,-.4],ft:20,pyaw:6,cyaw:30,pu:[-.06],cu:[.0],pel:[.06,-.03],sfy:-30,she:.05,lh:[.36,-.05,-.2]}),
  K(1.7,{kw:1,th:[.5,-.5,.25],sh:[-.6,-.75,.3],pyaw:14,cyaw:32}),K(2.5,{kw:0,pyaw:44,cyaw:42})]},
 lean:{keys:[K(0,{}),K(.8,{pel:[-.13,-.13],pu:[-.2],cu:[-.56],hu:[-.5],lh:[.3,-.06,-.14],rh:[.28,.0,.03],Lhe:.0}),K(1.9,{pel:[-.13,-.13],pu:[-.2],cu:[-.58],hu:[-.5]})]},
 hitBody:{keys:[K(0,{}),K(.5,{pel:[-.17,-.15],pu:[.16],cu:[.54],hu:[.5],rh:[.24,-.3,.04],lh:[.27,-.28,-.1],cyaw:34}),K(1.3,{pel:[-.08,-.12],pu:[.08],cu:[.33],hu:[.3]})]},
 // Abwärtstritt trifft von oben: Kopf und Rumpf werden nach unten gedrückt
 hitTop:{keys:[K(0,{}),K(.4,{pel:[-.05,-.19],pu:[.10],cu:[.34],hu:[.62],hyaw:4,rh:[.26,-.28,.14],lh:[.3,-.22,-.2]}),K(1.4,{pel:[-.05,-.15],cu:[.22],hu:[.32]})]},
 hitHead:{keys:[K(0,{}),K(.45,{pel:[-.08,-.11],pu:[-.1,.05],cu:[-.3,.26],hu:[-.42,.62],hyaw:-55,cyaw:16,rh:[.26,-.3,.2],lh:[.3,-.28,-.26]}),K(1.4,{pel:[-.05,-.13],cu:[-.12,.2],hu:[-.1,.4],hyaw:-28,rh:[.24,-.28,.14],lh:[.3,-.25,-.24]})]},
 // Niederschlag und Aufstehen: Zeit in Sekunden
 down:{abs:true,hold:true,keys:[
  K(0,{kw:0,Lk:0}),K(.14,{kw:.2,Lk:.2,pel:[-.12,-.12],pu:[-.3,.1],cu:[-.4,.2],hu:[-.5,.3],lh:[.3,.1,-.4],rh:[.3,.1,.4]}),
  K(.36,{kw:1,Lk:1,pel:[-.42,-.56],pu:[-.66,.06],cu:[-.6,.1],hu:[-.3,.1],th:[.86,.42,.1],sh:[.35,-.9,.05],kn:[-.3,.9,0],lth:[.8,.1,-.16],lsh:[.6,-.78,-.05],lkn:[-.2,.9,0],lh:[-.02,-.35,-.42],rh:[-.02,-.35,.42]}),
  K(.56,{pel:[-.56,-.79],pu:[-.93,.02],cu:[-.94,.05],hu:[-.86,.1],th:[.8,.72,.1],sh:[.85,.2,.05],lth:[.9,.42,-.18],lsh:[.96,.0,-.1],pyaw:14,cyaw:10,hyaw:0}),
  K(.8,{pel:[-.6,-.8],pu:[-.985,.0],cu:[-.985,.03],hu:[-.975,.12],th:[.82,.56,.14],sh:[.72,-.69,.05],lth:[.97,.12,-.2],lsh:[.98,-.13,-.1],lh:[-.09,-.36,-.46],rh:[-.09,-.26,.5]}),
  K(3.6,{pel:[-.6,-.8],pu:[-.985,.0],cu:[-.98,.03],hu:[-.96,.2]})]},
 // Sturz zur Seite (nach Tritten von der Seite an den Kopf)
 downS:{abs:true,hold:true,keys:[
  K(0,{kw:0,Lk:0}),K(.14,{kw:.2,Lk:.15,pel:[-.05,-.12,.05],pu:[-.04,.30],cu:[-.08,.5],hu:[-.1,.75],rh:[.2,-.1,.45],lh:[.3,.05,-.35]}),
  K(.38,{kw:1,Lk:.9,pel:[-.08,-.52,.24],pu:[-.08,.74],cu:[-.06,.84],hu:[-.05,.88],th:[.62,-.62,-.42],sh:[-.35,-.72,-.6],kn:[1,.2,0],lth:[.35,-.72,-.6],lsh:[-.1,-.6,-.8],lkn:[1,.2,0],rh:[.16,.1,.4],lh:[.34,-.05,-.2],pyaw:30,cyaw:26,hyaw:10}),
  K(.58,{pel:[-.1,-.80,.40],pu:[-.05,.975],cu:[.02,.975],hu:[.05,.95],th:[.62,-.02,-.78],sh:[-.42,-.04,-.9],lth:[.38,.10,-.92],lsh:[-.12,-.05,-.99],rh:[.2,.34,.12],lh:[.36,-.10,.02],pyaw:22,cyaw:16,hyaw:4}),
  K(.8,{pel:[-.1,-.82,.42],pu:[-.05,.985],cu:[.02,.985],hu:[.03,.97],th:[.66,-.06,-.74],sh:[-.42,-.05,-.9],lth:[.42,.06,-.90],lsh:[-.15,-.10,-.98],rh:[.18,.36,.10],lh:[.34,-.16,.04]}),
  K(3.6,{pel:[-.1,-.82,.42],hu:[.03,.985]})]},
 // Zusammensacken auf die Knie und nach vorn (nach dem Abwärtstritt)
 downF:{abs:true,hold:true,keys:[
  K(0,{kw:0,Lk:0}),K(.12,{kw:.1,Lk:.1,pel:[-.03,-.16],pu:[.12],cu:[.42],hu:[.75],rh:[.2,-.35,.2],lh:[.2,-.35,-.2]}),
  K(.40,{kw:1,Lk:1,pel:[.02,-.50],pu:[.18],cu:[.45],hu:[.6],th:[.34,-.92,.18],sh:[-.94,-.30,.05],kn:[1,.2,0],lth:[.30,-.94,-.18],lsh:[-.95,-.28,-.05],lkn:[1,.2,0],rh:[.26,-.36,.2],lh:[.26,-.36,-.22]}),
  K(.72,{pel:[.12,-.70],pu:[.80],cu:[.90],hu:[.80],th:[-.20,-.96,.2],sh:[-.98,-.10,.05],lth:[-.26,-.95,-.2],lsh:[-.98,-.10,-.05],rh:[.36,.26,.3],lh:[.36,.26,-.3],hyaw:30}),
  K(.92,{pel:[.12,-.80],pu:[.965],cu:[.985],hu:[.95],th:[-.90,-.40,.16],sh:[-.985,.06,.04],lth:[-.93,-.34,-.16],lsh:[-.985,.05,-.04],rh:[.30,.36,.30],lh:[.30,.36,-.30],hyaw:55}),
  K(3.6,{hyaw:60})]},
 getup:{abs:true,keys:[
  K(0,{kw:1,Lk:1,pel:[-.6,-.8],pu:[-.985,0],cu:[-.98,.03],hu:[-.9,.1],th:[.82,.56,.14],sh:[.72,-.69,.05],kn:[-.3,.9,0],lth:[.97,.12,-.2],lsh:[.98,-.13,-.1],lkn:[-.2,.9,0],pyaw:14,cyaw:10,lh:[-.09,-.36,-.46],rh:[-.09,-.26,.5]}),
  K(.35,{pel:[-.42,-.76],pu:[-.5,.1],cu:[-.1,.15],hu:[.2,0],th:[.66,.72,.16],sh:[.25,-.97,.05],lth:[.9,-.05,-.3],lsh:[-.1,-.7,-.7],lh:[-.1,-.42,-.42],rh:[.15,-.3,.4]}),
  K(.7,{kw:.6,Lk:.7,pel:[-.12,-.42],pu:[.2,0],cu:[.4,0],hu:[.3,0],th:[.7,-.2,.1],sh:[-.3,-.95,0],lth:[.3,-.75,-.2],lsh:[-.8,-.6,-.1],lh:[.25,-.35,-.2],rh:[.3,-.32,.15],pyaw:30,cyaw:24}),
  K(1.0,{kw:0,Lk:0,pel:[0,-.16],pu:[.1,0],cu:[.24,0]})]},
 bow:{abs:true,att:true,keys:[K(0,{}),K(.3,{cu:[0],hu:[0]}),K(.75,{pu:[.16],cu:[.62],hu:[.72],pel:[-.07,0]}),K(1.15,{pu:[.16],cu:[.62],hu:[.72],pel:[-.07,0]}),K(1.65,{pu:[0],cu:[0],hu:[0],pel:[0,0]})]},
 win:{abs:true,keys:[K(0,{}),K(.45,{pyaw:62,cyaw:66,hyaw:62,cu:[-.06],hu:[-.1],rh:[.12,.5,.24],lh:[.12,.42,-.3],Rhr:-60,Lhr:60,pel:[0,-.12]}),K(.7,{rh:[.1,.62,.2],lh:[.1,.6,-.22],pel:[0,-.0],cu:[-.12],hu:[-.22]}),K(1.1,{rh:[.14,.5,.22],lh:[.14,.5,-.24],pel:[0,-.1]}),K(1.5,{rh:[.1,.62,.2],lh:[.1,.6,-.22],pel:[0,-.0]}),K(2.4,{rh:[.1,.6,.22],lh:[.18,-.42,-.3],Lhr:0,cu:[-.08],hu:[-.12],pel:[0,-.03]})],hold:true},
 tanz:{abs:true,att:true,hold:true,keys:tanzSchritte(K)},
 paar:{abs:true,att:true,spiegel:true,hold:true,keys:paarSchritte(K)},
 refReady:{abs:true,hold:true,keys:[K(0,{}),K(.35,{rh:[.42,-.05,.12],lh:[.42,-.05,-.12],Rhr:60,Lhr:-60}),K(.9,{rh:[.42,-.05,.12],lh:[.42,-.05,-.12]}),K(1.2,{rh:[.3,-.02,.42],lh:[.3,-.02,-.42]})]},
 refStart:{abs:true,hold:true,keys:[K(0,{rh:[.3,-.02,.42],lh:[.3,-.02,-.42]}),K(.16,{rh:[.45,-.02,.02],lh:[.45,-.02,-.02],cu:[.1]}),K(.6,{rh:[.42,-.06,.05],lh:[.42,-.06,-.05],cu:[.06]}),K(1.1,{rh:[.05,-.5,.27],lh:[.05,-.5,-.27],cu:[0]})]},
 refStop:{abs:true,hold:true,keys:[K(0,{}),K(.14,{rh:[.55,-.12,.05],Rhr:-60,cu:[.12]}),K(1.1,{rh:[.55,-.1,.05],Rhr:-60}),K(1.5,{rh:[.05,-.5,.27],Rhr:0,cu:[0]})]},
 refPenR:{abs:true,hold:true,keys:[K(0,{}),K(.3,{rh:[.3,.05,.45],cyaw:26,hyaw:26}),K(.6,{rh:[.36,.02,.5],cyaw:28}),K(1.3,{rh:[.36,.02,.5],cyaw:28,hyaw:28}),K(1.8,{rh:[.05,-.5,.27],cyaw:0,hyaw:0})]},
 refPenL:{abs:true,hold:true,keys:[K(0,{}),K(.3,{lh:[.3,.05,-.45],cyaw:-26,hyaw:-26}),K(.6,{lh:[.36,.02,-.5],cyaw:-28}),K(1.3,{lh:[.36,.02,-.5],cyaw:-28,hyaw:-28}),K(1.8,{lh:[.05,-.5,-.27],cyaw:0,hyaw:0})]},
 refWinR:{abs:true,hold:true,keys:[K(0,{}),K(.4,{rh:[.1,.36,.42],cyaw:8,hyaw:20}),K(3,{rh:[.08,.4,.42]})]},
 refWinL:{abs:true,hold:true,keys:[K(0,{}),K(.4,{lh:[.1,.36,-.42],cyaw:-8,hyaw:-20}),K(3,{lh:[.08,.4,-.42]})]},
 refCount:{abs:true,hold:true,keys:[K(0,{}),K(.25,{rh:[.46,.0,.1],cu:[.16],hu:[.3]}),K(3.4,{rh:[.46,-.02,.1],cu:[.16],hu:[.3]}),K(3.8,{rh:[.05,-.5,.27],cu:[0],hu:[0]})]},
 lose:{abs:true,keys:[K(0,{}),K(.8,{pyaw:44,cyaw:40,hyaw:30,cu:[.3],hu:[.52],rh:[.12,-.46,.2],lh:[.12,-.46,-.22],pel:[0,-.09]}),K(2,{cu:[.34],hu:[.6]})],hold:true},
};
// Echte Aufnahmen über die gezeichneten Schlüsselbilder legen: Rumpf, Hüfte und Tritt- und Standbein kommen vom Menschen,
// Fußhaltung und Blick bleiben. Die Arme halten im Taekwondo mehr Deckung als im Karate, darum nur zum Teil.
{const at=(m,c,p)=>{const k=m.keys.filter(x=>c in x.r).map(x=>[x.p,x.r[c]]);if(!k.length)return null;if(p<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(p<=k[i][0]){const s=(p-k[i-1][0])/(k[i][0]-k[i-1][0]);return k[i-1][1]+(k[i][1]-k[i-1][1])*s}return k.at(-1)[1]};
 const add=(name,src,fn,hw=.5)=>src.forEach((s,i)=>{const o=MOVES[name],keys=o.keys.map(k=>({p:k.p,r:Object.fromEntries(Object.entries(k.r).filter(([c])=>!(c in s.c)||c==='Rk'&&(k.p===0||k.p>2.7)))}));
  s.p.forEach((p,j)=>{const r={};for(const c in s.c)r[c]=s.c[c][j];for(const S of'RL')for(const a of'xyz'){const c=S+'h'+a,g=at(o,c,p)??STANCE[C[c]];if(c in r)r[c]=g+(r[c]-g)*hw}if('hux'in r){r.hux*=.6;r.huz*=.6}fn?.(r,p);if(p>2.7)delete r.Rk;keys.push({p,r})});keys.sort((a,b)=>a.p-b.p);MOVES[name+'#'+i]={...o,keys}});
 const torso=['pux','puz','cux','cuz','py','Lhe','Rhx','Rhy','Rhz','Lhx','Lhy','Lhz'],only=(s,ks,p0=0,p1=3)=>s.map(m=>{const ix=m.p.map((p,i)=>i).filter(i=>m.p[i]>=p0&&m.p[i]<=p1);return{p:ix.map(i=>m.p[i]),c:Object.fromEntries(ks.filter(k=>m.c[k]).map(k=>[k,ix.map(i=>m.c[k][i])]))}});
 // mischt die Aufnahme mit der gezeichneten Haltung (w = Anteil der Aufnahme)
 const soft=(name,w)=>(r,p)=>{for(const c in r)if(c[1]!=='h'){const g=at(MOVES[name],c,p);if(g!==null)r[c]=g+(r[c]-g)*w}};
 const nrm=(r,k)=>{const l=Math.hypot(r[k+'x'],r[k+'y'],r[k+'z']);for(const a of'xyz')r[k+a]/=l};
 add('ap',MOCAP.ap);add('dollyoH',MOCAP.dollyoH);add('yop',MOCAP.yop);
 // Fauststoß: ganzer Oberkörper vom Boxer, Hand trifft waagrecht auf die Weste
 add('jirugi',only(MOCAP.jirugi,Object.keys(MOCAP.jirugi[0].c),0,2),(r,p)=>{for(const c of['pux','cux','pyaw','cyaw']){const g=at(MOVES.jirugi,c,p);if(g!==null)r[c]=g+(r[c]-g)*.6}r.py=at(MOVES.jirugi,'py',p)*.6+r.py*.4;r.puz*=.6;r.cuz*=.6},1);
 // Abwärtstritt: Rumpf und Arme aus hohen Beinschwüngen; der Fuß ist vor dem Treffer am höchsten, darum etwas früher
 add('naeryo',only(MOCAP.naeryo,torso).map(m=>({p:m.p.map(p=>p<1?p*.88:p<2?.9+(p-1)*.5:p),c:m.c})),soft('naeryo',.32));
 // Drehtritte: die Drehung ist gezeichnet, Neigung, Höhe und Arme kommen aus Seit- und Halbkreistritt
 add('dwit',only(MOCAP.yop,torso,.6,2.6),soft('dwit',.25));add('huryeo',only(MOCAP.dollyoH,torso,.6,2.6),soft('huryeo',.25));
 // Halbkreistritt zum Körper: dieselbe Aufnahme, Bein und Oberkörper weniger weit geneigt
 add('dollyo',MOCAP.dollyoH,(r,p)=>{const w=p<.5?0:p<1?(p-.5)*2:p<2?1:Math.max(0,3-p);r.Rty-=.24*w;r.Rsy-=.2*w;nrm(r,'Rt');nrm(r,'Rs');const k=1-.32*w;r.pux*=k;r.puz*=k;r.cux*=k;r.cuz*=k-.15*w;r.hux*=.6;r.huz*=.6})}
// Fassung für „Ultra“: Beim Abwärtstritt führt das Knie, der Unterschenkel schwingt in einem Bogen nach (Endung ~)
for(const n of['naeryo','naeryo#0','naeryo#1'])if(MOVES[n]){const leg=new Set(['Rtx','Rty','Rtz','Rsx','Rsy','Rsz']);const neu=[[.47,[.72,-.22,.42],[-.06,-.95,.28]],[.56,[.76,.24,.44],[.42,-.62,.40]],[.65,[.70,.52,.42],[.66,.18,.46]],[.75,[.60,.74,.34],[.60,.66,.36]]].map(([p,t,u])=>K(p,{th:t,sh:u}));
  const keys=MOVES[n].keys.map(k=>k.p>.6&&k.p<.7?{p:k.p,r:Object.fromEntries(Object.entries(k.r).filter(([c])=>!leg.has(c)))}:k).concat(neu).sort((a,b)=>a.p-b.p);MOVES[n+'~']={...MOVES[n],keys}}
// Glatte Kurve ohne Überschwingen (PCHIP) je Kanal
for(const n in MOVES){const m=MOVES[n],tr={};for(const k of m.keys)for(const c in k.r)(tr[C[c]]??=[]).push([k.p,k.r[c]]);m.tr=Object.entries(tr).map(([c,k])=>({c:+c,k}));m.end=m.abs?m.keys.at(-1).p:3}
const steig=(k,n,j)=>{if(j<=0||j>=n-1)return 0;const h0=k[j][0]-k[j-1][0],h1=k[j+1][0]-k[j][0],a=(k[j][1]-k[j-1][1])/h0,b=(k[j+1][1]-k[j][1])/h1;if(a*b<=0)return 0;const w1=2*h1+h0,w2=h1+2*h0;return(w1+w2)/(w1/a+w2/b)};
function evalK(k,t){const n=k.length;if(t<=k[0][0])return k[0][1];if(t>=k[n-1][0])return k[n-1][1];let i=0;while(t>k[i+1][0])i++;const h=k[i+1][0]-k[i][0],m0=steig(k,n,i),m1=steig(k,n,i+1),s=(t-k[i][0])/h,s2=s*s,s3=s2*s;return k[i][1]*(2*s3-3*s2+1)+m0*h*(s3-2*s2+s)+k[i+1][1]*(-2*s3+3*s2)+m1*h*(s3-s2)}
const buf=[],anf=[0,0],enf=[0,0];
// Wert eines Kanals; fehlende Anfangs- und Endwerte kommen aus der Haltung davor und danach
function kanal(m,c,k,p,start,end){const L=k[k.length-1],vorn=k[0][0]>0,hint=!m.hold&&L[0]<m.end;if(!vorn&&!hint)return evalK(k,p);buf.length=0;if(vorn){anf[1]=start[c];buf.push(anf)}for(let i=0;i<k.length;i++)buf.push(k[i]);if(hint){let e=end[c];if(YAW.has(c))e+=360*Math.round((L[1]-e)/360);enf[0]=m.end;enf[1]=e;buf.push(enf)}return evalK(buf,p)}
const uebergang=(m,p)=>{const s=Math.min(1,Math.max(0,(p/m.end-.55)/.4));return s*s*(3-2*s)};
export function evalMove(name,p,start,end,out){const m=MOVES[name];out.set(p<m.end*.5?start:end);
  for(const{c,k}of m.tr)out[c]=kanal(m,c,k,p,start,end);
  // nicht belegte Kanäle sanft von Start- zu Endhaltung
  const e=uebergang(m,p),used=m.used??=new Set(m.tr.map(x=>x.c));for(let i=0;i<NC;i++)if(!used.has(i))out[i]=start[i]+(end[i]-start[i])*e;return out}

// „Weiche Bewegungen“: tastet die Bewegung in echter Zeit rund um den Augenblick ab und mittelt. Weil auch nach vorn geschaut wird, entsteht
// keine Verzögerung, aber alle Tempo-Rucke an den Phasengrenzen verschwinden. Hüfte läuft voraus, Arme und Kopf folgen (Bilder zu 1/60 s).
const VOR=new Float64Array(NC);for(const n of['pyaw','px','py','pz'])VOR[C[n]]=1.3;for(const n of['pux','puz'])VOR[C[n]]=.9;for(const n of['cyaw','cux','cuz'])VOR[C[n]]=.3;for(const S of'RL'){for(const a of'xyz'){VOR[C[S+'t'+a]]=.5;VOR[C[S+'h'+a]]=-1.5}VOR[C[S+'ft']]=-.6;VOR[C[S+'hr']]=-1.5}
const G5=[[-1.6,.0625],[-.8,.25],[0,.375],[.8,.25],[1.6,.0625]],gr=[...new Set(VOR)];
// Je Zeitversatz nur die Kanäle rechnen, die ihn brauchen. teile: einmal je Bewegung vorbereitet
const teile=m=>m.teile??=gr.map(v=>({tr:m.tr.filter(x=>VOR[x.c]===v),frei:[...VOR.keys()].filter(i=>VOR[i]===v&&!m.tr.some(x=>x.c===i))}));
function dazu(m,q,p,w,start,end,out){for(let i=0;i<q.tr.length;i++){const x=q.tr[i];out[x.c]+=kanal(m,x.c,x.k,p,start,end)*w}if(q.frei.length){const e=uebergang(m,p);for(let i=0;i<q.frei.length;i++){const c=q.frei[i];out[c]+=(start[c]+(end[c]-start[c])*e)*w}}}
const phase=(t,d)=>t<=0?0:t<=d[0]?t/d[0]:t<=d[0]+d[1]?1+(t-d[0])/d[1]:Math.min(3,2+(t-d[0]-d[1])/d[2]);
export function evalFein(name,p,d,start,end,out){const m=MOVES[name],T=teile(m),zeit=p<=1?p*d[0]:p<=2?d[0]+(p-1)*d[1]:d[0]+d[1]+(p-2)*d[2];out.fill(0);
  for(let g=0;g<gr.length;g++)for(let j=0;j<5;j++)dazu(m,T[g],phase(zeit+gr[g]+G5[j][0],d),G5[j][1],start,end,out);return out}
// Dasselbe für Bewegungen, deren Zeit in Sekunden läuft (Sturz, Aufstehen, Verbeugung, Jubel, Handzeichen)
export function evalGlatt(name,t,start,end,out){const m=MOVES[name],T=teile(m);out.fill(0);for(let g=0;g<gr.length;g++)for(let j=0;j<5;j++)dazu(m,T[g],Math.max(0,Math.min(m.end,t+(gr[g]+G5[j][0]*1.35)/60)),G5[j][1],start,end,out);return out}
