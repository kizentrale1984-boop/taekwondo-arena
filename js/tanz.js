// Siegestanz nach einem gewonnenen Kampf. Eigene Choreografie aus Taekwondo-Bewegungen: zwei Fauststöße, gekreuzte Deckung,
// Knie rechts und links, Seittritt, Drehsprung, Landung, Faust nach oben. Dazu Trommel und Klatschen im Takt.
// Raum wie in js/moves.js: x = zur Kamera, y = oben, z = rechts. Zeiten in Sekunden, B(n) = Schlag n
export const SCHLAG=.5,VOR=.6,B=n=>VOR+(n-1)*SCHLAG,DAUER=B(13)+.5;
const ab=B(8)+.30,luft=.60,hoch=.42; // Absprung, Flugzeit, Höhe des Drehsprungs
export const LANDUNG=ab+luft;
const hr=[.03,-.27,.22],hl=[.03,-.27,-.22]; // Fäuste an der Hüfte
const y=u=>hoch*4*u*(1-u);
const RU={th:[.95,.22,.10],sh:[-.12,-.99,.02],kn:[.25,.96,0]},LU={lth:[.95,.22,-.10],lsh:[-.12,-.99,-.02],lkn:[.25,.96,0]};
const FLUG={th:[.42,-.90,.12],sh:[-.62,-.78,.06],kn:[.9,.4,.1],lth:[.20,-.97,-.10],lsh:[-.45,-.89,-.04],lkn:[.9,.4,-.1]};
export const schritte=K=>[
  K(0,{kw:0,Lk:0}),
  K(VOR-.05,{pyaw:0,cyaw:0,hyaw:0,pu:[0],cu:[.04],hu:[0],pel:[0,-.04],rh:hr,lh:hl,Rhr:0,Lhr:0,Rhe:0,Lhe:0}),
  // 1, 2: Fauststöße
  K(B(1),{rh:[.55,-.05,.05],lh:hl,cyaw:-30,pyaw:-12,cu:[.10],pel:[.02,-.14]}),K(B(1)+.28,{rh:[.52,-.06,.06],pel:[0,-.05],cyaw:-24}),
  K(B(2),{rh:hr,lh:[.55,-.05,-.05],cyaw:30,pyaw:12,cu:[.10],pel:[.02,-.14]}),K(B(2)+.28,{lh:[.52,-.06,-.06],pel:[0,-.05],cyaw:24}),
  // 3: Arme kreuzen, 4: aufreißen
  K(B(3),{rh:[.27,.02,-.12],lh:[.25,-.06,.12],cyaw:0,pyaw:0,cu:[.26],hu:[.30],pel:[-.02,-.17]}),K(B(3)+.24,{rh:[.27,.02,-.12],lh:[.25,-.06,.12],cu:[.28],hu:[.32],pel:[-.02,-.18]}),
  K(B(4),{rh:[.12,-.30,.44],lh:[.12,-.30,-.44],cu:[-.14],hu:[-.14],pel:[.02,-.02]}),K(B(4)+.2,{kw:0,rh:[.12,-.32,.43],lh:[.12,-.32,-.43],cu:[-.12],hu:[-.10],pel:[0,-.04],...RU}),
  // 5, 6: Knie hoch, Gegenhand ans Knie, andere Faust nach oben
  K(B(5),{kw:1,Lk:0,...RU,rh:[.06,.44,.30],lh:[.36,-.24,-.02],cyaw:22,pyaw:8,cu:[.08],hu:[0],pel:[-.02,-.01],Lhe:.03}),K(B(5)+.16,{kw:1,...RU,...LU}),K(B(5)+.34,{kw:0,Lk:0,pel:[0,-.07],Lhe:0}),
  K(B(6),{kw:0,Lk:1,...LU,lh:[.06,.44,-.30],rh:[.36,-.24,.02],cyaw:-22,pyaw:-8,cu:[.08],pel:[-.02,-.01],Rhe:.03}),K(B(6)+.16,{Lk:1,...LU,th:[.55,-.10,.70],sh:[-.10,-.90,-.42],kn:[.6,.7,.3]}),K(B(6)+.32,{kw:0,Lk:0,pel:[0,-.09],Rhe:0,cyaw:0,pyaw:0,lh:hl,rh:hr}),
  // 7: Seittritt nach rechts, der Oberkörper legt sich dagegen
  K(B(7)-.12,{kw:1,th:[.55,-.05,.75],sh:[-.12,-.88,-.45],kn:[.6,.7,.3],pu:[0,-.10],cu:[.02,-.12],hu:[0,-.05]}),
  K(B(7)+.04,{kw:1,th:[.10,.16,.98],sh:[.06,.20,.97],kn:[.9,.1,-.2],ft:0,pu:[0,-.34],cu:[0,-.42],hu:[0,-.20],hyaw:26,pyaw:-6,rh:[.10,-.24,.38],lh:[.26,-.02,-.16],pel:[0,-.03,-.05]}),
  K(B(7)+.26,{kw:1,th:[.10,.17,.98],sh:[.06,.21,.97],pu:[0,-.35],cu:[0,-.43],hu:[0,-.21],hyaw:26,pel:[0,-.03,-.05]}),
  K(B(7)+.42,{kw:.6,th:[.50,-.30,.60],sh:[-.12,-.92,-.25],kn:[.7,.6,.3],pu:[0,-.10],cu:[.05,-.12],hu:[0,-.05],hyaw:8}),
  // 8: in die Knie, Arme holen Schwung, dann Drehsprung
  K(B(8),{kw:0,Lk:0,pu:[.10,0],cu:[.42,0],hu:[.10,0],hyaw:0,pyaw:0,cyaw:0,pel:[-.05,-.30,0],rh:[-.16,-.42,.30],lh:[-.16,-.42,-.30]}),
  K(ab-.06,{kw:0,Lk:0,pu:[.04],cu:[.12],hu:[-.05],pel:[0,-.03],rh:[.20,.10,.24],lh:[.20,.10,-.24],Rhe:.06,Lhe:.06,...FLUG}),
  K(ab+.05,{kw:1,Lk:1,pel:[0,y(.083)],cu:[.04],rh:[.24,.00,.02],lh:[.24,-.06,-.02],Rhe:0,Lhe:0,...FLUG}),
  K(ab+luft*.25,{pel:[0,y(.25)],rh:[.20,-.06,-.12],lh:[.22,-.13,.10],cu:[.03],hu:[0],...FLUG}),K(ab+luft*.5,{pel:[0,hoch]}),K(ab+luft*.75,{pel:[0,y(.75)],rh:[.20,-.06,-.10],lh:[.22,-.13,.08],...FLUG}),
  K(LANDUNG-.07,{kw:1,Lk:1,pel:[0,.09],rh:[.24,.06,.20],lh:[.16,-.06,-.34],th:[.16,-.95,.26],sh:[-.12,-.98,.16],lth:[.16,-.95,-.26],lsh:[-.12,-.98,-.16]}),
  // Landung breit und tief, die Faust schlägt nach unten
  K(LANDUNG+.03,{kw:0,Lk:0,pel:[0,-.12],cu:[.24]}),K(LANDUNG+.17,{pel:[-.04,-.36],pu:[.12],cu:[.62],hu:[.22],rh:[.34,-.50,.02],lh:[-.02,-.02,-.46]}),K(LANDUNG+.48,{pel:[-.04,-.35],pu:[.12],cu:[.60],hu:[.10],rh:[.34,-.50,.02],lh:[-.02,-.02,-.46]}),
  // Schluss: aufrichten, Faust nach oben, zweimal nachwippen
  K(B(12),{pel:[0,-.02],pu:[0],cu:[-.12],hu:[-.18],rh:[.10,.62,.17],Rhr:-60,lh:hl,cyaw:-12}),K(B(12)+.25,{pel:[0,-.07],rh:[.12,.55,.18]}),K(B(12)+.5,{pel:[0,-.02],rh:[.10,.62,.17]}),K(B(12)+.75,{pel:[0,-.06],rh:[.12,.56,.18]}),K(DAUER,{pel:[0,-.03],rh:[.10,.61,.17],Rhr:-60,lh:hl,cu:[-.10],hu:[-.16],cyaw:-12})];
// Wohin die Füße gehören: erst schulterbreit, nach dem Sprung breit
const ENG={L:[0,-.13,-12],R:[0,.13,12]},WEIT={L:[0,-.27,-26],R:[0,.27,26]},MITTEL={L:[0,-.17,-16],R:[0,.17,16]};
export const fuesse=t=>t<ab+.2?ENG:t<B(12)-.35?WEIT:MITTEL;
// Drehung des ganzen Körpers im Sprung: eine volle Umdrehung, in der Luft gleichmäßig
export const drehung=t=>{const u=Math.max(0,Math.min(1,(t-ab+.05)/(luft+.03)));return Math.PI*2*(u*.7+.3*u*u*(3-2*u))};
// Begleitung: Trommel auf jedem Schlag, Klatschen dazwischen, am Ende ein Wirbel. Liefert, was zwischen zwei Zeitpunkten erklingt
const NOTEN=[];for(let n=1;n<=8;n++){NOTEN.push([B(n),'trommel',n%4===1?1:.7]);if(n<8)NOTEN.push([B(n)+SCHLAG/2,'klatsch',.8])}NOTEN.push([LANDUNG,'landung',1],[B(12)-.375,'trommel',.5],[B(12)-.25,'trommel',.65],[B(12)-.125,'trommel',.8],[B(12),'schluss',1],[B(12)+.5,'klatsch',1],[B(12)+1,'klatsch',1]);
export const noten=(a,b)=>NOTEN.filter(([t])=>t>a&&t<=b);
export const freude=t=>t>LANDUNG&&t<LANDUNG+.45||t>B(12)-.1&&t<B(12)+.7?.85:Math.abs(t-B(1))<.14||Math.abs(t-B(2))<.14||Math.abs(t-B(7)-.1)<.18?.6:.10;
