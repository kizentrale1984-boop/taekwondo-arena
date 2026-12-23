# Taekwondo Arena

3D-Taekwondo-Kampfspiel für den Browser: ein Mensch gegen einen Computergegner.
Ohne Werbung, ohne Tracking, ohne fremde Dienste.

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
Fotos liegen nur im Browser des Geräts (IndexedDB). Sie werden nie hochgeladen und gehören nie in dieses Repository.
Alle GitHub-Pages-Seiten desselben Kontos teilen sich technisch denselben Browserspeicher.

## Aufbau
- `js/combat.js` Kampfregeln, `js/ai.js` Gegner (beides ohne Grafik, testbar mit Node)
- `js/moves.js` Bewegungen, `js/rig.js` Skelett und Stoff, `js/body.js` Figuren
- `js/face.js` Gesichter, `js/arena.js` Halle, `js/audio.js` Töne, `js/ui.js` Menüs
- `tools/build-body.mjs` erzeugt die 3D-Körper in `data/`
- `lib/three.min.js` Three.js 0.188 (MIT-Lizenz, lokal)
- `tests/` Prüfprogramme, z. B. `node tests/balance.mjs 200`

## Prüfen
- `node tests/balance.mjs 200` Computer gegen Computer
- `node tests/human.mjs` menschenähnliche Testspieler gegen die drei Stufen
- `node tests/motion.mjs 10` Bewegungssprünge, rutschende Füße
- `node tests/holes.mjs` Löcher in den 3D-Modellen
- `python3 tests/functional.py` Tasten, Touch, Ton, Menüs
- `python3 tests/soak.py 60` Dauertest

## Bekannte Schwächen
- Ein einziges Frontfoto zeigt keine Kopfseiten, Ohren oder Nasentiefe. Im vollen Profil ist die Ähnlichkeit nur ungefähr. Die Mimik des Fotos bleibt stehen, nur das Blinzeln ist ergänzt.
- Arme, Beine und Stoff können sich in engen Situationen kurz durchdringen.
- Töne und Schreie sind künstlich erzeugt und klingen nicht wie echte Aufnahmen.
- Auf echten Handys nicht getestet (Bildrate, Touch-Gefühl).
- Gam-jeom gibt es nur für das Verlassen der Matte und für Passivität, nicht für alle Regelverstöße.

Verlauf der Verbesserungen: siehe `PROTOKOLL.md`.

## Test-Checkliste
1. PC: Kampf auf „Leicht“ spielen. Läuft es flüssig, reagieren die Tritte sofort?
2. PC: Ton an. Klingen Treffer, Schreie und Publikum gut oder störend?
3. Kämpfer & Gesichter: Foto laden, Punkte setzen, speichern, Seite neu laden. Ist das Gesicht noch da?
4. „Alle Fotos löschen“ drücken, neu laden. Ist es weg?
5. Handy quer: Sind alle Knöpfe gut erreichbar, ruckelt etwas? Sonst Einstellungen, Grafik „Niedrig“.
6. Handy: „Zum Startbildschirm hinzufügen“, Flugmodus an, Spiel starten.
