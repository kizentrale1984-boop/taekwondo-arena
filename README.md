# CHAGI

Das Taekwondo-Spiel der TG Nettetal. Chagi (gesprochen „Tschagi“) ist das koreanische Wort für Tritt. Es hieß früher „Taekwondo Arena“ und bis zum 25.12.2026 „KICKTAL“. Das Repository und die Adresse heißen weiter so, damit Spielstände und Installationen erhalten bleiben.

3D-Taekwondo-Kampfspiel für den Browser: ein Mensch gegen einen Computergegner.
Ohne Werbeanzeigen, ohne Tracking, ohne fremde Dienste. Das Spiel stellt den Taekwondo-Verein TG Nettetal vor; zwei Knöpfe öffnen auf Klick dessen Internetseite.

**Spielen:** https://kizentrale1984-boop.github.io/taekwondo-arena/

## Bedienung am PC
| Taste | Wirkung |
|---|---|
| A / D oder ← / → | zurück / vor |
| W / S oder ↑ / ↓ | seitwärts |
| Leertaste (halten) | Block |
| Shift | Ausweichen: allein zurücklehnen, mit A zurückspringen, mit W/S zur Seite |
| F | Finte |
| J | Fauststoß zum Körper (1 Punkt) |
| K | Ap Chagi (2) |
| L / Ö | Dollyo Chagi zum Körper (2) / zum Kopf (3) |
| U | Yop Chagi (2), stoppt Angreifer |
| I | Naeryo Chagi (3), durchbricht den Block |
| O | Dwit Chagi (4) |
| P | Dwit Huryeo Chagi (6) |
| Esc | Pause |

Am Handy: quer halten, links der Steuerkreis, rechts die Knöpfe.

## Gamepad
Linker Stick bewegen, LT blocken, RB ausweichen, LB Finte. A Dollyo, B Dollyo zum Kopf, X Ap, Y Naeryo. Mit gedrücktem RT: A Yop, B Dwit Huryeo, X Faust, Y Dwit. Start ist Pause. Die Menüs gehen ebenfalls mit Stick, A und B.

## Spielarten
- **Turnier:** 6 Gürtel mit je drei Kämpfen (Viertelfinale, Halbfinale, Finale) gegen 18 Gegner mit eigenem Aussehen, eigener Stimme, eigenem Stil und steigender Stärke. Nach einer Niederlage wiederholst du nur diesen Kampf. Nach dem gewonnenen Finale kommt die Gürtelprüfung, erst dann gibt es den Gürtel. Den verdienten Gürtel trägt deine Figur. Am Ende wartet der schwarze Gürtel. Seit dem 26.12.2026 wird es von Gegner zu Gegner gleichmäßig schwerer (`STAERKE` in `js/turnier.js`, vorher war zum Beispiel Zoe deutlich schwerer als Emil nach ihr). Insgesamt ist das Turnier gleich schwer geblieben. Nach Niederlagen wird jetzt jeder Gegner nachsichtiger, auch die ersten.
- **Freier Kampf:** Leicht, Mittel oder Schwer gegen den selbst eingestellten Gegner.
- **Gürtelprüfung:** Drei Teile vor jedem neuen Gürtel: zehn Pratzen, drei Brettertritte, eine kurze Runde (45 Sekunden) gegen den Halbfinal-Gegner. Was bestanden ist, bleibt bestanden, wiederholt wird nur der verpasste Teil. Nach verlorenen Prüfungskämpfen wird der Partner nachsichtiger. Wer alles im ersten Anlauf schafft, besteht mit Auszeichnung (2 Sterne). Danach lässt sich eine Urkunde als Bild teilen. Bereits verdiente Gürtel bleiben. Bei der Titelverteidigung gibt es keine Prüfung mehr. Kampfregeln unverändert.
- **Siegestanz:** Nach jedem gewonnenen Kampf, auch in Prüfung und Vereinsmeisterschaft. Zur Wahl stehen „Taekwondo“ (allein, etwa sieben Sekunden, eigenes Stück mit Trommeln und Fanfaren), „Rock ’n’ Roll“ (zu zweit mit dem Gegner, etwa elf Sekunden, eigene Boogie-Musik), „Zufall“ und „Kein Tanz“. Auswählen und ansehen unter Einstellungen oder „Kämpfer & Gesichter“. Beide Tänze sind eigene Folgen. Tippen oder eine Taste überspringt sie.
- **Vereinsmeisterschaft:** 2 bis 8 Personen spielen nacheinander an einem Gerät, gut für Vereinsfeste. Disziplin: Bruchtest (45 Sekunden je Person) oder Kampf (derselbe Gegner für alle, Stufe wählbar). Alle bekommen dieselben Tritte. Es gibt Zwischenstand, Stechen bei Gleichstand auf den Plätzen 1 bis 3 (höchstens zwei, danach geteilter Platz) und Siegerehrung. Fehlt jemand, geht es ohne ihn weiter. Eine unterbrochene Meisterschaft lässt sich fortsetzen. Namen bleiben im Browser und lassen sich löschen. Eigene Gürtel, Sterne, Rekorde und das eigene Gesicht bleiben davon unberührt.
- **Zu zweit:** Zwei Leute im selben WLAN kämpfen gegeneinander, jeder auf seinem eigenen Handy (oder PC mit Kamera). Hauptmenü, „Zu zweit“, „Spiel eröffnen“: Der andere scannt den Code mit seiner Kamera-App, auf seinem Handy erscheint ein Antwort-Code, den liest das erste Handy. Danach tippen beide auf „Bereit“. Jeder sieht sich als Blau. Wer sein Gesicht gescannt hat, wird beim ersten Mal gefragt, ob der andere es sehen darf. Einmal scannen und einmal antworten reicht, danach geht es von selbst. Ändern kann man es vor jedem Kampf mit „Mein Gesicht zeigen“. Beide sind gleich stark, die Regeln sind die üblichen. Sterne, Gürtel, Rekorde und Abzeichen zählen nicht, Zeitlupen-Wiederholungen gibt es hier nicht. Revanche geht ohne neues Scannen. Macht einer Pause, sperrt das Display oder reißt die Leitung ab, steht der Kampf auf beiden Handys. Ist jemand 45 Sekunden weg, endet er.
- **Bruchtest:** Bretter zertreten. Ein Zeiger läuft hin und her, der gefragte Tritt muss im grünen Feld kommen. Drei Stufen: „Ein Brett“, „Mehrere Bretter“ (bis fünf auf einmal), „Serie auf Zeit“ (45 Sekunden), mit Medaillen und Rekord. Kampfregeln und Gegner bleiben davon unberührt.
- **Pratzentraining** (unter „Training“): Der Trainer hält die Pratze an den Bauch, zum Kopf oder waagerecht, und du wählst schnell den passenden Tritt. „Mit Hilfe“ leuchten die richtigen Knöpfe (20 Pratzen), „Auf Tempo“ wird es immer schneller und endet nach drei Fehlern. Schwere Tritte bringen mehr Punkte, schnelle Antworten einen extra. Medaillen und Rekord.
- **Training mit Trainer:** neun kurze Lektionen, von Abstand bis Kombinationen. Dazu freies Training.
- **Abzeichen:** 20 Ziele zum Sammeln, zum Beispiel „Eiserne Deckung“ für 10 perfekte Blocks (Knopf oben im Hauptmenü). Bisherige Siege, Treffer und Gürtel zählen mit. Sie geben keine Vorteile, die Vereinsmeisterschaft zählt nicht dazu.
- **Dein Kämpfer:** Siege im Turnier bringen Punkte für Tempo, Ausdauer und Technik. Die Werte gelten nur im Turnier. Nach einem Turniersieg folgt die Titelverteidigung gegen stärkere Gegner.
- **Gegner mit Gedächtnis:** Jeder Turniergegner merkt sich deine häufigsten Tritte und hat eine eigene Schwäche oder Stärke. Der Tipp dazu steht im Turnierplan.
- **Aufgaben:** Jeder Kampf hat drei kleine Aufgaben. Gelöste Aufgaben bringen bei einem Sieg Sterne. 6, 14 und 24 Sterne öffnen neue Hallen (Freier Kampf, „Halle“).
- **Zeitlupe:** Starke Kopftreffer, Niederschläge und der letzte Treffer werden wiederholt. Tippen oder eine Taste überspringt sie, abschaltbar in den Einstellungen.
- **Musik und Publikum folgen dem Kampf:** Am Anfang läuft nur ein ruhiger Puls. Wird es knapp, kommen Trommeln und tiefe Streicher dazu, im Endspurt Blech und Chor. Das Publikum wird mit lauter, raunt, jubelt und klatscht im Takt. Einlauf, gewonnene und verlorene Runde, Sieg, Niederlage und neuer Gürtel haben eigene kurze Stücke. Die Musik verrät nichts, was die Anzeige nicht auch zeigt.
- **Ton einstellen:** Einstellungen, „Musik“ und „Publikum“ einzeln regeln. „Ton abgestimmt auf“: „Handy“ holt für den kleinen Lautsprecher hörbar nach vorn, was sonst im Bass verschwindet (Faust, Block, Sturz), „Kopfhörer, Boxen“ lässt den vollen Klang. „Auto“ nimmt am Handy „Handy“. Mit Kopfhörern am Handy von Hand umstellen, das Spiel erkennt sie nicht.

- **Lernende Gegner:** Ab „Mittel“ merken sich Gegner deinen Lieblingstritt und reagieren darauf schneller. Ein Hinweis im Kampf sagt dir, wenn es so weit ist.
- **Einseitig treten lohnt nicht:** Ab „Mittel“ greift der Gegner öfter an, wenn derselbe gerade Tritt fünfmal hintereinander kommt.
- **Automatische Stärke:** Im Freien Kampf passt sich der Gegner nach jeder Runde an, von sehr leicht bis schwer. Im Turnier wird ein Gegner nach Niederlagen etwas nachsichtiger.
- **Tagesaufgabe:** Jeden Tag eine andere, zählt über mehrere Kämpfe und bringt 2 Sterne.
- **Verein:** Halle und Anzug „TG Nettetal“ sind von Anfang an offen.
- **Knöpfe anordnen (Handy):** In den Einstellungen Größe wählen und Steuerkreis und Knöpfe verschieben (`js/tasten.js`). Die Leiste dabei lässt sich wegziehen und einklappen.
- **Rekorde:** Siegesserie, Punkte in einer Runde, schnellster Sieg und Trefferquote stehen unter „Turnier“, „Dein Kämpfer“.
- **Anzüge:** 4, 10 und 18 Sterne öffnen neue Farben, der erste Turniersieg den Meisteranzug (unter „Kämpfer & Gesichter“).
- **Weiterspielen:** Der goldene Knopf im Menü startet direkt deinen nächsten Turnierkampf oder die offene Gürtelprüfung.
- **Knöpfe zeigen, was geht:** Grün = der Tritt reicht, Gold = jetzt kontern, blass = zu müde. Am PC in der Tastenleiste, am Handy auf den Knöpfen.
- **Serie und Endspurt:** Ab drei Treffern ohne Gegentreffer erscheint die Serie. In den letzten 10 Sekunden glüht der Rand. Beides ist nur Anzeige und ändert keine Regel.
- **Dein Trainer:** Nach dem Kampf steht dort, was nicht geklappt hat, mit einem Knopf zur passenden Lektion.
- **Ergebnis teilen:** Nach einem Sieg oder einer Medaille entsteht ein Bild mit deiner Figur, dem Ergebnis und dem Vereinslogo, zum Teilen oder Speichern. Es wird auf dem Gerät gemalt und nirgends hochgeladen. Eigenes Gesicht und Name kommen nur nach Rückfrage mit aufs Bild.
- **Spiel weitergeben:** QR-Code mit der Adresse des Spiels. Am PC steht er lesbar im Hauptmenü, am Handy öffnet ihn der Knopf „Spiel weitergeben“, nach der Siegerehrung der Vereinsmeisterschaft erscheint er von selbst. Dazu „Link verschicken“ oder „Link kopieren“. Kein fremder Dienst, der Code ist fest eingebaut.
- **Hörprobe:** Einstellungen, „Klänge vergleichen“. Alte und neue Klänge anhören, auswählen und bewerten, dazu die kurzen Stücke. Voreingestellt ist überall „Neu“ (`STD` in `js/hoerprobe.js`, für den Vorspann auch in `js/vorspann.js`), beim Kampfschrei der Männer „Kurz“. Von Hand ausgesucht sind Faust, Block, Sturz, Schmerz- und Siegesschrei Mann, Gong, Signalton und Menümusik (`tools/klang/eigen.py`). Seit dem 26.12.2026 neu: Kopftreffer, Stimmen der Frauen, Publikum, Musik im Kampf, Klang der Halle. Alles Alte bleibt als „Alt“ wählbar. Die Wahl gilt nur auf diesem Gerät.
- **Vollbild:** Knopf im Menü und in der Pause, oder F11.

Der Spielstand liegt nur im Browser. Wer die Browserdaten löscht, löscht auch Gürtel und Sterne.

## Tipps
- **Konter:** Nach einem Block oder einer Ausweichbewegung ist der nächste Tritt schneller.
- **Perfekter Block:** Block erst im letzten Moment drücken. Das spart Kraft und öffnet ein längeres Konterfenster.
- **Kombination:** Nach einem sauberen Treffer sofort eine andere Technik drücken.
- **Abstand:** Zu weit weg oder zu nah streift der Fuß nur, das gibt keine Punkte.
- **Ausdauer:** Müde Tritte sind langsam und zählen nicht. Derselbe Tritt immer wieder kostet mehr Kraft, und der Gegner stellt sich darauf ein.
- **Gegnerstil:** Vor jedem Kampf wird ausgelost, ob du gegen einen Allrounder, Angreifer, Konterkämpfer oder Techniker antrittst.

## Regeln
Nach World Taekwondo, Fassung ab 1. Juni 2026: zwei Gewinnrunden, 15 Punkte Abstand oder fünf Gam-jeom beenden die Runde.
Regelwerk: https://www.worldtaekwondo.org/upload/files/2026/05/9c7b3e13-0f32-4b64-b36b-36ca01747ad3.pdf
Die Werte wurden über zwei Webseiten abgeglichen, die sich auf diese Fassung berufen, weil das Original nicht direkt lesbar war.
Vereinfacht für das Spiel: Runde 1 statt 2 Minuten (umstellbar), kurze Pause, Gam-jeom nur für Verlassen der Matte und Passivität.

## Fotos und Datenschutz
Fotos liegen nur im Browser des Geräts (IndexedDB). Sie werden nie hochgeladen und gehören nie in dieses Repository. Einzige Weitergabe: bei „Zu zweit“ direkt ans andere Gerät, nur mit Zustimmung (siehe unten).
Mit Foto bewegen sich die Augen (`findeAugen` in `js/face.js`). Eine Brille im Foto wird herausgerechnet und als 3D-Brille aufgesetzt (`js/brille.js`), im Foto-Editor umstellbar: „Automatisch“, „Keine“, „3D-Brille“. Schatten, Glanz und Zähne im Foto werden gemildert (`js/foto.js`). Am besten wirkt ein Foto von vorn, mit geschlossenem Mund und gleichmäßigem Licht.

**Gesicht scannen** („Kämpfer & Gesichter“, „Gesicht scannen“): Die Kamera nimmt drei Bilder auf (gerade, halb links, halb rechts) und löst selbst aus. Augen, Nase, Mund und Kinn werden automatisch gefunden, Kiefer, Wangen, Nase und Kinn des 3D-Kopfs angepasst und die Haut der Kopfseiten übernommen. Auch bei einem gewählten Foto setzt das Spiel die Punkte selbst, dort ändert sich die Form nur nach der Ansicht von vorn.
- Die Erkennung (MediaPipe Face Mesh von Google, Apache 2.0, `lib/gesicht`) läuft ganz auf dem Gerät. Sie wird erst beim ersten Scan oder Foto geladen, rund 11 MB.
- Sie steckt in einer eigenen, unsichtbaren Seite, weil sie mehr Rechte braucht als das Spiel. Diese Seite darf nur Dateien von derselben Webadresse laden.
- Die Kamera geht nur nach dem Druck auf den Knopf an und nach dem Scan oder beim Abbrechen sofort aus.
- Aufbau: `js/scan.js` Kamera und Anweisungen, `js/gesicht.js` lädt die Erkennung, `js/gesichtsform.js` rechnet Lage und Form, `js/kopfform.js` überträgt sie auf den Kopf, `js/gesichtsmass.js` Maße der beiden Modellköpfe.

Alle GitHub-Pages-Seiten desselben Kontos teilen sich technisch denselben Browserspeicher.
- „Zu zweit“: Die Handys reden direkt miteinander, verschlüsselt und ohne fremden Dienst. Übertragen werden Name, Figur, Hautton, Anzug, Gürtel und der Kampf. Das eigene Gesicht (Fotoausschnitt, Seitenbilder und Messpunkte) nur, wenn der Spieler zustimmt. Das andere Gerät behält es nur bis zum Ende der Verbindung im Arbeitsspeicher und speichert es nicht. Ein Bildschirmfoto kann das Spiel nicht verhindern. „Alle Fotos löschen“ setzt auch die Zustimmung zurück. Der Code im Link steht hinter dem `#`, der Browser schickt ihn nicht an die Internetseite.

## Aufbau
- `js/vorspann.js` Vorspann beim Start mit Vereinslogo. Er läuft, während das Spiel lädt, lässt sich durch Tippen überspringen und kommt nach einem Neuladen nicht noch einmal
- Den Namen ändern: `js/vorspann.js`, `js/ui.js` (Menü), `index.html` (Titel), `manifest.webmanifest`
- `icon-verein-*.png` App-Symbole mit dem Logo der TG Nettetal, mit Zustimmung des Vereins
- `js/vorab.js` lädt Figuren und Publikum als Erstes und gepackt (`data/*.bin.gz`). Nach jedem Bau der Figuren: `bash tools/figur/packen.sh`. Der Ton kommt nach den Figuren, der Schiedsrichter nach dem Menü
- `js/combat.js` Kampfregeln, `js/ai.js` Gegner (beides ohne Grafik, testbar mit Node)
- `js/meister.js` Vereinsmeisterschaft: Reihenfolge, Wertung, Stechen (ohne Grafik), `js/meisterseiten.js` deren Menüseiten, Ablauf in `js/main.js` (`G.mst…`, `G.gast` ersetzt beide Figuren)
- `js/zuzweit.js` Verbindung (WebRTC, ohne Server) und Gleichlauf, `js/zweiseiten.js` Seiten und Ablauf, `js/gesichtfunk.js` Gesicht übertragen und Empfangenes streng prüfen, `js/qrcode.js` QR-Codes schreiben und lesen ohne Bibliothek. Wer eröffnet, rechnet den Kampf und schickt jeden Schritt samt Ereignissen. Der Gast spielt sie gespiegelt ab, mit einem kleinen Vorrat gegen Schwankungen. Damit keiner im Vorteil ist, wirken die Eingaben des Eröffners um dieselbe Zeit später (`nach` in `Wirt`). Ändert sich der Inhalt der Nachrichten, `FASSUNG` erhöhen
- `js/bruch.js` Ablauf, Wertung und Stufen des Bruchtests (ohne Grafik), `js/bretter.js` Ständer, brechende Bretter, Splitter
- `js/pratze.js` Ablauf, Wertung und Stufen des Pratzentrainings (ohne Grafik), `js/pratzen.js` Pratze und Haltung des Trainers. Er übernimmt die Figur des Gegners (`G.trainer` in `js/main.js`), seine Hand folgt dem Griff (`halte` in `js/rig.js`)
- `js/abzeichen.js` Liste und Zählung der Abzeichen (ohne Grafik), Meldung und Übersicht in `js/ui.js` (`abz…`)
- `js/pruefung.js` Gürtelprüfung (Regeln und Schwierigkeit), `js/pruefseiten.js` die Seiten dazu
- `js/tanzwahl.js` Liste der Siegestänze, `js/tanz.js` Taekwondo-Tanz, `js/paar.js` Paartanz (Wege, Drehungen, Handfassung). Eigene Folgen, keine fremden Choreografien oder Lieder einbauen
- `ton/boogie.mp3` eigene Musik zum Paartanz, gebaut mit `tools/klang/boogie.py`. `ton/siegtanz.mp3` zum Taekwondo-Tanz, gebaut mit `tools/klang/musik.py stuecke`. Ändern sich die Zeiten in `js/tanz.js`, muss das Stück neu gebaut werden
- `js/qr.js` fertig gezeichneter QR-Code, gebaut mit `tools/qr/bauen.py`. Ändert sich die Adresse (anderer Kontoname, anderes Repository, eigene Domain), dort die Adresse ändern und neu bauen, sonst führt der Code ins Leere
- `js/teilen.js` malt das Ergebnisbild, `G.foto` in `js/main.js` zeichnet die Figur dafür
- `js/turnier.js` Gegner, Gürtel, Aufgaben, Hallen
- `data/verein.webp` Logo der TG Nettetal, mit Zustimmung des Vereins verwendet. Es gehört dem Verein und ist nicht frei nutzbar. `VEREIN` in `js/arena.js` leeren schaltet Logo und Namen in der Halle ab
- `js/gamepad.js` Gamepad, `js/lektionen.js` Trainer-Lektionen, `js/karriere.js` Werte des Kämpfers
- `js/ultra.js` weiche Schatten und Rücklicht der Matte
- `js/moves.js` Bewegungen, `js/rig.js` Skelett und Aufzeichnung für die Zeitlupe, `js/post.js` Licht- und Bildeffekte (nur Grafik „Hoch“)
- Kamera: weich gefederte Bewegung, Stoß in Trittrichtung, rückt bei Spannung (knapper Stand, letzte Sekunden) näher; Zeitlupe aus drei Blickwinkeln. Die Einstellung „Kamerawackeln“ schaltet Stoß und Wackeln ab
- Ton, fünf Dateien: `js/tonlader.js` lädt und packt aus, `js/pult.js` mischt (Gruppen, Hall je Halle, Begrenzer, Abstimmung aufs Handy), `js/publikum.js` drei Stimmungen und einzelne Rufe, `js/musik.js` Kampfmusik in drei Schichten und kurze Stücke, `js/audio.js` alle Geräusche und die Szenen (`szene('bereit')`, `szene('los')` …)
- Der Hall wird beim Start berechnet (`hallIR`, Maße der Hallen in `HALLEN`), keine Datei nötig. Schläge drücken Musik und Publikum kurz leiser (`platz`), damit sie vorn stehen
- Schwache Handys (Grafik „Sehr niedrig“) entpacken Publikum und Musik gröber und sparen so Speicher
- `js/treffer.js` Trefferreaktionen: vorn, Seite, Kopf, von oben, Block, gestreift; abhängig von Wucht, Richtung und Müdigkeit, nur sichtbar, ohne Einfluss auf die Regeln
- `js/haare.js` einzelne Haarsträhnen und Haarglanz
- `js/mimik.js` Mimik und Blick: Anspannung, Schrei, Schmerz, Freude, Enttäuschung, schweres Atmen, Lidschlag, kleine Augensprünge
- `js/face.js` Gesichter, `js/arena.js` Halle, `js/audio.js` Töne, `js/hoerprobe.js` Klangauswahl, `js/ui.js` Menüs
- Falten, Säume und Nähte in die Stoffbilder backen (einmal nach jedem vollen Bau, sonst werden sie doppelt aufgetragen): `python3 tools/figur/falten.py m f`
- Nur die Köpfe neu bauen: `NUR=1 LODS=0,1,2 python3 tools/figur/build.py m` (und `f`)
- `tools/figur/` erzeugt die Kämpfer in `data/fig_*` (Python und Blender, nur zum Bauen nötig, nicht zum Spielen). Körperform, Gesicht und Mimik stammen aus MakeHuman (CC0, also frei nutzbar). Anzug, Ausrüstung, Haut und Texturen sind selbst berechnet, der Faltenwurf mit einer eigenen Stoffsimulation (`cloth.c`)
- `js/schaerfe.js` passt die Auflösung an: bei Ruckeln runter, nach einer ruhigen Zeit in der nächsten Kampfpause wieder hoch. „Ultra“ am PC rechnet bis 130 % schärfer, wenn die Grafikkarte messbar Luft hat (`luft`), aber nur in Kampfpausen
- `js/strahlen.js` sichtbares Licht in der Luft, nur „Ultra“ am PC: Die Kämpfer schneiden dunkle Streifen in den Dunst
- Nur „Ultra“ am PC: farbige Lichter von hinten mit eigenen Schatten, Publikum spiegelt sich in der Matte (`pc` in `js/arena.js`), Haut mit rötlich eindringendem Licht (`hautFein` in `js/figur.js`), Westenkragen gibt am Kinn nach (`kinn`), Luftflimmern beim Treffer (`welle` in `js/arena.js`), Raumschatten in halber Größe mit kantengenauem Vergrößern
- Treffer auf allen Geräten: Schweißtropfen und Anzugstaub (`TROPFEN`, `wolke` in `js/arena.js`), am Handy mit wenigen Teilchen und einem zarten Ring ohne Speichen
- Feine Bewegungen (weiches Aufsetzen, ruhige Standfüße, Hände sinken nicht in die Weste) auf allen Grafikstufen außer „Niedrig“, abschaltbar mit „Weiche Bewegungen“ (`neuRig` in `js/main.js`)
- Handy: höchstens 60 Bilder auf 120-Hz-Bildschirmen, auch wenn das Handy unter Last keine 120 schafft, 30 im ruhenden Menü (`takt` in `js/main.js`), Bildschirm bleibt im Kampf an, kurze Vibration bei Treffern und Blocks
- Vollbild am Handy: Im Browser schaltet „Losspielen“ ins Vollbild, dabei zeigt Chrome kurz einen eigenen Hinweis. Die installierte App braucht das nicht (`app` in `js/ui.js`)
- Trommel beim Start der App und vor jedem Kampf (`ton/trommel.mp3`, Lizenz in `ton/QUELLEN.md`), abschaltbar unter Einstellungen, Hörprobe. Verbietet der Browser den Ton beim Start, kommt sie beim ersten Tippen
- „Grafik messen“ zeigt zusätzlich die Rechenzeit der Grafikkarte in Millisekunden, falls der Browser sie verrät
- Nahkampf (`beinFrei` und `PLATZ` in `js/rig.js`, alle Geräte mit „Weiche Bewegungen“): Beine in der Luft weichen den Beinen des Gegners aus, ganz nah stehen die Figuren sichtbar etwas weiter auseinander als in den Regeln. Unterbrochene hohe Tritte sinken im Bogen vor dem Körper ab. Die Kampfregeln bleiben davon unberührt
- Naeryo Chagi im Nahkampf (`absetzen` in `js/rig.js`): Nach dem Treffer gleitet das Bein vor Kopf und Brust des Gegners herunter. Ohne Berührung bleibt die Grundbewegung genau gleich
- `js/guertel.js` ersetzt den zu weiten Gürtel des Modells beim Laden durch ein anliegendes Band
- `js/stoff.js` echte Stoffsimulation für Jacke und Hose (ab Grafik „Mittel“). Gerechnet wird in `js/stoffkern.js`, normalerweise im Hintergrund auf einem anderen Prozessorkern (`js/stoffwerker.js`). Klappt das nicht, rechnet das Hauptprogramm selbst.
- `js/schweiss.js` Schweiß, gerötete Haut und Trefferspuren (Grafik „Mittel“ und „Hoch“)
- `js/mocap.js` echte Bewegungsaufnahmen für Ap Chagi, Dollyo Chagi, Yop Chagi, den Fauststoß und das Stehen, gebaut mit `tools/bewegung/bauen.py`. Quelle: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, laut Beschreibung frei nutzbar für Forschung und kommerzielle Projekte. „The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.“
- `js/figur.js` lädt die Kämpfer, `js/face.js` legt Hautton oder Foto auf den Kopf
- `data/publikum.*` Zuschauer, gebaut mit `tools/figur/publikum.py` (acht Staturen)
- `data/leute.*` genaue Zuschauer für die vorderen fünf Reihen, nur „Ultra“ am PC: zwölf Personen mit eigener Kleidung, Frisur, Gesicht und Haltung, sie lachen beim Jubeln. Gebaut mit `tools/figur/leute.py`. Körper, Kleidung, Frisuren und Hautbilder stammen aus MakeHuman und dessen Gemeinschaft (CC0, unter anderem Margaret Toigo und culturalibre), bezogen über das Paket [ara3d-data](https://www.npmjs.com/package/ara3d-data). Aufgedruckte Logos sind entfernt. Sie laden nach dem Menü und werden nie mitten im Kampf getauscht. Reicht die Leistung trotz gesenkter Auflösung nicht, kommen die einfachen Zuschauer zurück
- `ton/` echte Aufnahmen (meist CC0, einige von Pixabay: nur im Spiel nutzen, nicht einzeln weitergeben), Herkunft in `ton/QUELLEN.md`, gemischt mit den Programmen in `tools/klang/`: `mischen.py`, `neu.py`, `schrei.py` (Kampfschreie der Männer), `holz.py` (Bretter), `publikum.py`, `frauen.py`, `nah.py` (Kopftreffer, Stoff, Atem, Klatschen), `musik.py` mit `orchester.py`, gemeinsames Werkzeug in `werk.py`
- `lib/three.min.js` Three.js 0.188 (MIT-Lizenz, lokal)
- `tests/` Prüfprogramme, z. B. `node tests/balance.mjs 200`

## Prüfen
- `node tests/balance.mjs 200` Computer gegen Computer
- `python3 tests/stoff.py` Stoff im Hintergrund, auch bei Ausfall
- `python3 tests/stufe.py` Automatische Grafikstufe, „Sehr niedrig“
- `python3 tests/handy.py` Handy: Bildtakt, Vibration, Bildschirm an, feine Bewegungen
- `python3 tests/ultra.py` „Ultra“ am PC: Licht, Treffer, Spiegelung, ohne Fehler
- `python3 tests/leute.py` genaue Zuschauer: nur „Ultra“ am PC, auch wenn die Dateien fehlen
- `node tests/turnier.mjs` Schwierigkeitskurve des Turniers mit vier Testspielern, meldet Sprünge zwischen zwei Gegnern
- `node tests/pruefung.mjs`, `python3 tests/pruefung.py` Gürtelprüfung: Logik und kompletter Ablauf im Browser
- `python3 tests/tanz.py` Siegestanz: flüssig, Füße nicht im Boden, Überspringen, Ausschalten
- `python3 tests/qr.py` QR-Code: wird aus Bildschirmfotos wirklich gelesen, verdeckt nichts
- `python3 tests/qrcode.py` QR-Codes schreiben (gegen segno) und lesen (schräg, unscharf, verrauscht)
- `node tests/zuzweit.mjs` „Zu zweit“ über eine nachgestellte schlechte Leitung: gleicher Kampf auf beiden Seiten, gleich schnelle Eingaben, kein Vorteil für den Eröffner
- `python3 tests/zuzweit.py` „Zu zweit“ mit zwei getrennten Browsern, vom Scannen bis zur Revanche
- `node tests/zweigesicht.mjs` und `python3 tests/zweigesicht.py` Gesicht bei „Zu zweit“: Zustimmung, gleiches Aussehen auf dem anderen Gerät, nichts gespeichert, kaputte Daten
- `node tests/human.mjs` menschenähnliche Testspieler gegen die drei Stufen
- `node tests/motion.mjs 10` Bewegungssprünge, rutschende Füße
- `node tests/beine.mjs 16` Beine gegen Beine des Gegners (`FEIN=1` davor für „Ultra“)
- `node tests/naeryo.mjs` Naeryo Chagi im Nahkampf (`FEIN=1` davor für „Ultra“)
- `node tests/schaerfe.mjs` Auflösung erholt sich und pendelt nicht
- `python3 tests/vorspann.py` Vorspann, Name und Symbole
- `python3 tests/klang.py` Hörprobe, neue Klänge, Hauptmenü, Anzeigen im Kampf, Ergebnis
- `python3 tests/ton.py` Ton gemessen: rechnet ganze Kämpfe schneller als in Echtzeit (`tests/tonlabor.py`) und prüft Lautheit, Spitzen, Hall, metallische Töne, Schleifen, Handylautsprecher und ob die Musik der Spannung folgt
- `node tests/gesicht.mjs` Lage und Form beim Gesichtsscan, `python3 tests/scan.py` Scan mit nachgestellter Kamera (Bilder der eigenen Modellköpfe)
- `node tests/meister.mjs` und `python3 tests/meister.py` Vereinsmeisterschaft: Wertung, Ablauf, eigener Spielstand bleibt gleich
- `node tests/bruch.mjs` Bruchtest: Wertung und Schwierigkeit, `python3 tests/bruch.py` im Browser
- `node tests/pratze.mjs` und `python3 tests/pratze.py` Pratzentraining: Wertung, Schwierigkeit, Fuß trifft die Pratze
- `node tests/abzeichen.mjs` und `python3 tests/abzeichen.py` Abzeichen: Zählung, Meldung, Übersicht
- `python3 tests/teilen.py` Ergebnis teilen
- `python3 tests/oberflaeche.py` Schrägschrift ganz, Bildraten-Anzeige verdeckt nichts, Ergebnis-Knöpfe am Handy
- `python3 tests/laden.py` erster Start, gepackte Dateien, Ausweichwege
- `python3 tests/functional.py` Tasten, Touch, Ton, Menüs
- `python3 tests/soak.py 60` Dauertest

## Grafikstufen
Es gibt „Sehr niedrig“, „Niedrig“, „Mittel“, „Hoch“ und „Ultra“. „Auto“ wählt am PC „Hoch“. Am Handy nimmt es nach Kernen und Speicher „Mittel“ oder „Niedrig“ (`js/stufe.js`). Es misst nicht und stellt nichts von selbst um.
- Ruckelt es im Kampf, sinkt die Auflösung (bis 55 %, bei „Hoch“ bis 85 %), auch wenn „Niedrig“ oder „Mittel“ von Hand gewählt ist. Reicht das nicht, steht auf der Ergebnis-Seite der Knopf „Flüssiger spielen“.
- „Sehr niedrig“ (`js/leicht.js`) ist für schwache Handys und nur von Hand wählbar: Die Halle wird beim Start einmal fotografiert, ohne Schlagschatten und Glanz. Rund 70 % weniger Dreiecke als „Niedrig“. Regeln, Gegner und Bewegungen sind gleich. Schwankt es auch dort, läuft es gleichmäßig mit 30 Bildern.

„Ultra“ ist für Gaming-PCs gedacht: feinere Figuren (je rund 170.000 Dreiecke), feinerer Stoff, weiche Schatten, schärfere Spiegelung. Fällt die Bildrate, senkt das Spiel dort die Auflösung. In den Einstellungen stehen Bildrate und benutzte Grafikkarte.

**Nur „Ultra“ am PC** (`G.fein`, am Handy auch bei „Ultra“ aus, am Handy und auf anderen Stufen sparsamer):
- Weiche Bewegungen gelten seit dem 24.12. auf allen Stufen und Geräten (Einstellung „Weiche Bewegungen“, `rig.weich`): Tempo-Rucke der Tritte geglättet, Hüfte läuft dem Bein voraus, Arme folgen; der Fuß setzt weich über den Ballen auf; das Knie kippt nicht mehr um; beim Abwärtstritt führt das Knie; Treffer federn in den Tretenden zurück (`js/rig.js`, `evalFein` in `js/moves.js`)
- Stoff: feineres Netz, Biegesteife, Reibung am Körper, Jackenschoß liegt über der Hose, Falten treten hervor, wo der Stoff gestaucht wird (`js/stoffkern.js`, `js/stoff.js`)
- Schoß und Ärmel stoßen an die echte Weite von Hose und Weste (Tabelle aus dem Modell, `weste` in `js/figur.js`)
- Stürze, Aufstehen, Verbeugung und Jubel geglättet, Aufprall federt nach; Deckung hoch gegen Kopftritte, tief gegen Körpertritte; Schritte drehen Hüfte und Schultern mit
- Licht mit mehr Tiefe, Bild nachgeschärft (`js/post.js`), feinere Haut und feineres Gewebe, Zuschauer mit Gesichtern und Kleiderfalten, hellere Lichtkegel, Matte mit matten und glänzenden Stellen (`pc` in `js/arena.js`)
- Bewegungsunschärfe für schnelle Arme und Beine (`js/post.js`, Einstellung „Bewegungsunschärfe“), Umgebungsschatten auf der Matte, ruhige Plattenfugen, Stufenlichter
- Hände, Unterarme und Trittbein weichen Körper und Gegner aus, Standfuß dreht auf dem Ballen (`js/rig.js`); Schritt ohne Kanten, glatte Säume (`js/stoff.js`)
- Augen mit Hornhaut-Glanz und feuchtem Lidrand, gefederte Mimik; Einlauf und Siegerehrung mit Lichtbild, Fahnen und Kamerafahrt
- Prüfen: `FEIN=1 node tests/motion.mjs 8`

## Bekannte Schwächen

- „Zu zweit“ ist mit zwei Browsern auf einem Rechner geprüft, noch nicht auf zwei echten Handys. In Netzen, die Geräte voneinander trennen (Gäste-WLAN, Schule, Hotel), klappt es nicht, ebenso oft mit VPN. Zwei verschiedene Fassungen des Spiels verbinden sich nicht: beide neu laden.
- „Sehr niedrig“ läuft auf einem Samsung A14 (Rückmeldung vom 26.12.2026). Andere schwache Handys sind nicht geprüft.
- Einstellungen, „Bildrate anzeigen“: Bilder pro Sekunde in der Ecke, auch im Kampf („min“ ist der langsamste Moment der letzten 5 Sekunden). „Grafik messen“ lässt rund 30 Sekunden lang je einen Grafikschritt weg und zeigt, welcher das Gerät bremst. Auf „Ultra“ prüft sie zusätzlich 130 und 160 % Auflösung, um freie Leistung zu erkennen. Die Anzeige in der Ecke nennt auch die gerade benutzte Auflösung.
- „Hoch“ rechnet am Handy sparsamer als am PC (kleinere Zwischenbilder, Spiegelbild nur jedes zweite Bild, Kanten 2-fach statt 4-fach geglättet). Ruckelt es länger, sinkt die Auflösung auf höchstens 85 %. Gemessen auf einem Adreno 660: vorher 28, nach dem ersten Schritt 47 Bilder/s.
- „Ultra“, Gamepad, Vibration und Ansager wurden nur nachgestellt geprüft, nicht mit echter Grafikkarte, echtem Gamepad oder mit Ohren.
- Der Ansager nutzt nur Stimmen, die auf dem Gerät liegen. Gibt es dort keine deutsche Stimme, bleibt er stumm.
- Ein einziges Frontfoto zeigt keine Kopfseiten, Ohren oder Nasentiefe. Im vollen Profil ist die Ähnlichkeit nur ungefähr, besser mit dem Gesichtsscan. Ohren, Hinterkopf und Haare bleiben auch dort vom Modell. Der Scan ist automatisch nur mit den eigenen Modellköpfen geprüft, dazu einmal mit einem echten Gesicht (passt, 26.12.2026). Ein Lächeln auf dem Foto bleibt im Gesicht stehen, darum am besten mit geschlossenem Mund fotografieren.
- Bei Dwit Chagi, Dwit Huryeo Chagi und Naeryo Chagi ist die Bewegung der Beine gezeichnet. Rumpf, Höhe und Arme kommen zu einem kleineren Teil aus echten Aufnahmen ähnlicher Tritte, denn passende freie Aufnahmen dieser Tritte gab es nicht.
- Arme, Beine und Stoff können sich in engen Situationen kurz durchdringen. Beine nur noch selten (rund 0,1 % der Kampfbilder), meist wenn beide gleichzeitig treten.
- Die Geräusche wurden beim Bauen nur gemessen (Pegel, Klangbild, Ablauf), nicht gehört. Das gilt auch für alles Neue vom 26.12.2026: Publikum, Stimmen der Frauen, Kampfmusik, kurze Stücke, Kopftreffer, Hall. Die Bewertung in der Hörprobe steht noch aus.
- Der neue Ton ist größer: rund 4,2 statt 1,9 MB. Er lädt erst nach den Figuren, im Hintergrund. Beim allerersten Start auf langsamer Leitung kann der Kampf die ersten Sekunden ohne Musik laufen.
- Der Ton zum Vorspann spielt nur, wenn der Browser Ton vor dem ersten Tippen erlaubt. Beim ersten Besuch bleibt er meist stumm.
- Halle, Publikum und Spiegelungen sind auf echten Grafikkarten und Handys noch nicht getestet. Ruckelt es, senkt „Auto“ zuerst die Auflösung, dann die Effekte. Bis zum Menü lädt das Handy beim ersten Start etwa 4,7 MB (vorher 8,4), auf Grafik „Hoch“ etwa 9,7 MB (vorher 16,9), danach folgen rund 2 bis 3 MB im Hintergrund.
- Gam-jeom gibt es nur für das Verlassen der Matte und für Passivität, nicht für alle Regelverstöße.

Verlauf der Verbesserungen: siehe `PROTOKOLL.md`.

## Test-Checkliste
1. PC: Turnier starten und gegen Mila spielen. Läuft es flüssig, reagieren die Tritte sofort?
2. PC: Ton an. Klingen Treffer, Schreie und Publikum gut oder störend?
   Handy: Einstellungen, „Klänge vergleichen“. Bei Publikum, Musik im Kampf und Stimmen der Frauen „Alt“ und „Neu“ vergleichen, unten bewerten, „Ergebnis kopieren“. Danach ein ganzer Kampf: Wird die Musik zum Ende hin dichter? Ist sie zu laut oder zu leise?
3. Kämpfer & Gesichter: Foto laden, Punkte setzen, speichern, Seite neu laden. Ist das Gesicht noch da?
4. „Alle Fotos löschen“ drücken, neu laden. Ist es weg?
5. Handy quer: Turnier starten. Ist der Turnierplan lesbar, kommt nach einem starken Kopftreffer die Zeitlupe, lässt sie sich durch Tippen überspringen? Sind alle Knöpfe gut erreichbar, ruckelt etwas? Sonst Einstellungen, Grafik „Niedrig“.
6. Handy: „Bruchtest“, „Ein Brett“. Läuft der Zeiger flüssig, fühlt sich der grüne Bereich fair an? Danach „Ergebnis teilen“: Öffnet sich das Teilen-Menü?
7. Handy: „Kämpfer & Gesichter“, „Gesicht scannen“. Kommt die Frage nach der Kamera, löst der Scan dreimal aus, sieht der Kopf dir ähnlich?
8. Handy: „Zum Startbildschirm hinzufügen“, Flugmodus an, Spiel starten.
9. Handy: „Vereinsmeisterschaft“ mit zwei Namen, Bruchtest. Ist klar, wer dran ist? Kommt am Ende die Siegerehrung mit Konfetti?
10. PC: QR-Code im Hauptmenü mit dem Handy scannen. Öffnet sich CHAGI?
11. Turnier: Fühlt sich jeder Gegner nur ein kleines Stück schwerer an als der davor?
12. Handy: „Kämpfer & Gesichter“, „Siegestanz“, beide Tänze ansehen. Laufen sie flüssig, passt die Musik zu den Schritten? Danach einen Kampf gewinnen.
13. Finale gewinnen, dann die Gürtelprüfung. Sind Pratzen, Bretter und Kampf passend schwer?
14. Handy: „Training“, „Pratzentraining“, erst „Mit Hilfe“, dann „Auf Tempo“. Erkennst du die Lage der Pratze schnell genug? Passt das Tempo?
15. Zwei Handys im selben WLAN: „Zu zweit“. Klappt das Scannen in beide Richtungen? Läuft der Kampf auf beiden flüssig? Einmal Pause, einmal Display sperren, einmal Revanche.
16. „Zu zweit“ mit gescanntem Gesicht: Kommt beim ersten Mal die Frage? Sieht der andere dein Gesicht bei der Vorstellung und im Kampf? Neu verbinden: Kommt es ohne Scan und ohne Frage?
