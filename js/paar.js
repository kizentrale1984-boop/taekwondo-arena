// Paartanz nach dem Sieg: Rock ’n’ Roll mit dem Gegner. Eigene Folge aus üblichen Grundfiguren: Kicks am Platz, Öffnen zum Publikum, Drehung unter dem Arm, freie Drehung, Schlusspose.
// Musik: ton/boogie.mp3 (tools/klang/boogie.py), 150 Schläge je Minute. Zeiten in Sekunden, P(n) = Schlag n des Tanzes nach zwei Schlägen Auftakt.
// Beide tanzen dieselben Schlüsselbilder, der Gegner gespiegelt. Wo sie stehen, wie sie sich drehen und wo sich die Hände treffen, steht in lage()
export const SCHLAG=.4,VOR=.8,P=n=>VOR+n*SCHLAG,DAUER=P(22)+1.7,AUFSTEHEN=1.25;
const kl=(x,a=0,b=1)=>x<a?a:x>b?b:x,e=(a,b,t)=>{const x=kl((t-a)/(b-a));return x*x*(3-2*x)};
// weicher Verlauf durch Stützpunkte [Zeit, Wert]
const kurve=(L,t)=>{if(t<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(t<=L[i][0])return L[i-1][1]+(L[i][1]-L[i-1][1])*e(L[i-1][0],L[i][0],t);return L.at(-1)[1]};
const hr=[.24,-.24,.20],hl=[.24,-.24,-.20];
export const schritte=K=>{const L=[K(0,{kw:0,Lk:0}),K(.35,{pyaw:0,cyaw:0,hyaw:0,pu:[0],cu:[.05],hu:[0],pel:[0,-.04],rh:hr,lh:hl,Rhr:0,Lhr:0,Rhe:0,Lhe:0})];
  const wipp=(n,o={})=>{L.push(K(P(n),{pel:[0,-.10],...o}),K(P(n)+.2,{pel:[0,-.035]}))};
  // Kick: Knie an, Unterschenkel schnellt schräg nach außen, absetzen
  const kick=(n,re)=>{const z=re?1:-1,b=(t,s,k)=>re?{th:t,sh:s,kn:k}:{lth:t,lsh:s,lkn:k},w=re?'kw':'Lk',f=re?'Lhe':'Rhe',v=(x,y,q)=>[x,y,q*z];
    L.push(K(P(n)-.20,{[w]:0,...b(v(.55,-.80,.20),v(-.45,-.88,.05),v(.8,.5,.2))}),K(P(n)-.06,{[w]:1,...b(v(.72,-.62,.30),v(-.30,-.95,.10),v(.8,.5,.2)),pel:[0,-.02],[f]:.03}),
      K(P(n)+.07,{[w]:1,...b(v(.52,-.70,.49),v(.44,-.72,.54),v(.8,.5,.2)),pel:[-.03,-.045],cu:[-.03,-.04*z],cyaw:-8*z}),K(P(n)+.20,{[w]:.7,...b(v(.60,-.76,.30),v(-.10,-.98,.12),v(.8,.5,.2)),pel:[0,-.03]}),K(P(n)+.34,{[w]:0,pel:[0,-.09],[f]:0,cu:[.05,0],cyaw:0}))};
  wipp(-1);kick(0,true);wipp(1);kick(2,false);wipp(3);kick(4,true);wipp(5);kick(6,false);wipp(7);
  // 8, 9: öffnen, der freie Arm geht weit auf. Danach wieder zusammen
  L.push(K(P(8)+.1,{rh:[.10,.02,.56],lh:hl,cu:[-.08],hu:[-.10],pel:[0,-.10]}),K(P(9),{rh:[.06,.12,.56],pel:[0,-.03]}),K(P(9)+.2,{rh:[.06,.10,.56],pel:[0,-.08]}),K(P(10),{rh:hr,cu:[.04],hu:[0],pel:[0,-.05]}));
  wipp(11);wipp(12);wipp(13);wipp(14);wipp(15);kick(16,true);wipp(17);
  // 18 bis 20: freie Drehung, Arme eng am Körper
  L.push(K(P(18),{rh:[.22,-.10,-.02],lh:[.22,-.16,.02],pel:[0,-.03],cu:[0],Rhe:.03,Lhe:.03}),K(P(20),{rh:[.22,-.10,-.02],lh:[.22,-.16,.02],pel:[0,-.03],Rhe:.03,Lhe:.03}));
  // Schluss: nebeneinander zum Publikum, gemeinsame Hände hoch, freie Faust in die Luft
  L.push(K(P(21),{rh:[.10,-.34,.34],lh:[.10,-.20,-.34],pel:[0,-.16],cu:[.18],hu:[.05],Rhe:0,Lhe:0}),K(P(22),{rh:[.08,.52,.40],lh:[.06,.50,-.30],pel:[0,-.01],cu:[-.10],hu:[-.14]}),K(P(22)+.4,{rh:[.08,.48,.40],pel:[0,-.05]}),K(P(22)+.8,{rh:[.08,.52,.40],pel:[0,-.02]}),K(DAUER,{rh:[.08,.51,.40],lh:[.06,.50,-.30],pel:[0,-.03],cu:[-.08],hu:[-.12]}));
  return L.sort((a,b)=>a.p-b.p)};
export const fuesse=t=>{const w=t>P(21)-.1?.15:t>P(8)&&t<P(10)?.16:.11;return{L:[0,-w,-10],R:[0,w,10]}};
export const eilig=t=>t>P(11)&&t<P(14)+.2||t>P(18)&&t<P(20)+.4; // schnelle kleine Schritte beim Drehen
const G=Math.PI/180;
// abst: Abstand der beiden, dreh: Drehung des Paares, a/b: Drehung von Sieger und Gegner gegenüber „schaut den anderen an“,
// h1: Hand links am Sieger mit rechts am Gegner, h2: umgekehrt. w = wie fest, y = Höhe über den Schultern, k = Lage zwischen beiden (0 Sieger, 1 Gegner)
export const lage=t=>({
  abst:kurve([[P(7),1.02],[P(9),1.22],[P(9)+.25,1.22],[P(10)+.3,.86],[P(11),.70],[P(14),.70],[P(15),1.02],[P(17),1.02],[P(18)+.2,1.18],[P(20),1.16],[P(21)+.2,.92]],t),
  dreh:kurve([[P(0),0],[P(3),24*G],[P(7),-20*G],[P(9),0],[P(14),0],[P(17),16*G],[P(21),0]],t),
  a:-kurve([[P(7)+.1,0],[P(8)+.3,62],[P(9)+.2,62],[P(10)+.2,8],[P(14),8],[P(15),0],[P(17)+.2,0],[P(20)+.1,360],[P(21)+.25,438]],t)*G,
  b:kurve([[P(7)+.1,0],[P(8)+.3,62],[P(9)+.2,62],[P(10)+.2,0],[P(11),0],[P(14),360],[P(20),360],[P(21)+.25,438]],t)*G,
  h1:{w:kurve([[.35,0],[VOR,1],[P(17)+.1,1],[P(18),0],[P(20)+.3,0],[P(21)+.1,1]],t),y:kurve([[P(10),-.36],[P(11)+.1,.50],[P(14),.50],[P(15),-.36],[P(21)+.05,-.36],[P(22),.44]],t),k:kurve([[P(10),.5],[P(11),.62],[P(14),.62],[P(15),.5]],t)},
  h2:{w:kurve([[.35,0],[VOR,1],[P(7),1],[P(7)+.35,0],[P(14)+.1,0],[P(15),1],[P(17)+.1,1],[P(18),0]],t),y:-.36,k:.5}});
const NOTEN=[];for(const n of[1,3,5,7,11,13,15,17,19])NOTEN.push([P(n),'fans',.8]);NOTEN.push([P(9),'jubel',.4],[P(14),'jubel',.5],[P(20),'jubel',.5],[P(22),'schluss',1]);
export const noten=(a,b)=>NOTEN.filter(([t])=>t>a&&t<=b);
export const freude=t=>t>P(22)-.1&&t<P(22)+.8||t>P(8)&&t<P(9)+.3?.8:t>P(18)&&t<P(20)?.4:.12;
