# Boule-App (PWA) – Version 1

Fünf Reiter: **Messen** (Kamera → die 6 nächsten Kugeln mit Abstand), **Spielstand**, **Spieler** (Liste, Statistik, Rangliste), **Regeln** (Übersicht + Regel-Chat), **Trainer**.

## Dateien
| Datei | Zweck |
|---|---|
| `index.html` | Oberfläche + Styles |
| `app.js` | App-Logik (Kamera, Libelle, Auswertung, Spielstand, Chat) |
| `detect.js` | Kugel- und Schweinchenerkennung (OpenCV.js) |
| `stats.js` | Statistik (Siege, Partner/Gegner, Verlauf, Rangliste) |
| `trainer.js` | Trainer: Übungskatalog, geführte Einheiten, Auswertung |
| `bogen.js` | Trainingsbogen: feste Übungen mit Werten je Wurf, Datum + Spieler, Verlauf, eigene Übungen |
| `rules.js` | Regelkunde: alle 43 Artikel des FIPJP-Reglements ab 1.1.2027 in eigenen Worten + Kapitel „Neu ab 2027“ |
| `sw.js`, `manifest.webmanifest`, `icon*.{svg,png}` | Offline-Fähigkeit, „Zum Home-Bildschirm“ |
| `sync.js` | Gemeinsame Daten: Abgleich über Gruppen-Code mit dem Sync-Worker |
| `worker/boule-sync-worker.js` | Cloudflare Worker + D1 „boule-data“ für die gemeinsamen Daten |
| `worker/boule-chat-worker.js` | Cloudflare Worker für den Regel-Chat (nicht nach GitHub Pages hochladen nötig) |

## Einrichtung (nur Browser)
1. **GitHub:** neues Repo, z. B. `boule`, alle Dateien außer `worker/` hochladen → Settings → Pages → Branch `main`, Ordner `/` → URL z. B. `https://rsab19630401.github.io/boule/`.
2. **Cloudflare Worker:** Dashboard → Workers → *Create* → Name `boule-chat` → Code aus `worker/boule-chat-worker.js` einfügen → Deploy.
   - Settings → Variables: Secret `ANTHROPIC_API_KEY`, Variable `ALLOWED_ORIGIN` = `https://rsab19630401.github.io`, optional `MODEL` (Standard `claude-sonnet-5-5`, günstiger: `claude-haiku-5-5`).
3. In der App ⚙️ → Worker-Adresse prüfen (Standard `https://boule-chat.rsab1963.workers.dev`).
4. Auf dem Handy öffnen → „Zum Home-Bildschirm“. Kamera nur über HTTPS (GitHub Pages passt).

## So funktioniert das Messen
- Libelle über den Lagesensor; ist das Handy ~1 s waagerecht (< 2,5°), wird automatisch ausgelöst (abschaltbar).
- Erkennung: Kreise (Hough) auf mehreren Glättungsstufen, jede Kandidatin wird an der Randkante geprüft; Schweinchen zuerst über Farbe, sonst über Form.
- Maßstab über den bekannten Kugeldurchmesser (⚙️, Standard 73 mm). Abstand = Kante zu Kante.
- **Höhen- und Neigungskorrektur (v4):** Kamerahöhe aus der Kugelgröße, Neigung aus dem Lagesensor (nur Hochformat, ≤ 15°); jede Position wird auf ihre Bodenlage zurückgerechnet (Kugelmitte 36,5 mm, Schweinchenmitte 15 mm hoch). Brennweite (KB-äquiv., Standard 26 mm) in ⚙️. Bei Fotos aus der Galerie nur Höhenkorrektur.
- Korrektur: „+ Kugel“, „− Kugel“, „Schweinchen“ antippen; „Nahansicht“ zoomt auf Schweinchen + Platz 1–2.
- Beim ersten Messen werden ca. 10 MB OpenCV geladen, danach aus dem Cache (offline).

## Ehrliche Grenzen (Stand Test mit synthetischen Bildern)
- Bei weichem Licht: ~5 mm mittlerer Fehler, Reihenfolge korrekt, solange alle Kugeln erkannt sind.
- **Harter Sonnenschatten** verschiebt die Kreismitten um 1–3 cm → selbst Schatten spenden.
- Unter dem eingestellten „knapp“-Wert (Standard 1,5 cm) zeigt die App „nachmessen“.
- Im offiziellen Wettkampf ist Handynutzung während des Spiels untersagt (ab 2027 Art. 40, inkl. vernetzter Geräte); es zählt die Messung durch Spieler/Schiedsrichter.
- **Nächster Schritt:** mit echten Fotos vom Platz die Parameter in `detect.js` nachjustieren.

## Spieler & Statistik (v2)
- Spieler anlegen (Name, Kürzel, Lizenz-Nr., Kontakt, aktiv); beim Spielstart je Team aus der Liste wählen.
- Statistik je Spieler: Siege/Niederlagen, Punkte, je Spielform, beste Partner, schwierigste Gegner (ab 2 gemeinsamen Spielen), Verlauf.
- Rangliste nach Siegquote, dann Punktdifferenz; Mindestanzahl Spiele in ⚙️ (Standard 3).
- Daten nur auf dem Handy → regelmäßig **Exportieren** (JSON). Import führt zusammen, überschreibt nichts.

## Trainer (v3)
- **Legen:** Distanzleiter (6–10 m), Zufallsdistanz, Kurz–lang. Erfassung per Zone (≤10 / 10–30 / 30–50 / >50 cm) oder per Kamera je Runde.
- **Schießen:** Trefferserie (6–9 m, Carreau/Treffer/Fehl), Kugel am Schweinchen, Schweinchen schießen.
- **Präzisionsschießen:** komplett (5 Aufgaben × 6–9 m, max. 100) und kurz (6 m, max. 25); vereinfachte Wertung 5/3/1/0 nach DPV-Richtlinie DM Tireur (Stand 03/2026).
- **Taktik-Quiz (v8):** 25 Situationen mit maßstäblicher Skizze, je 3 Antworten (gemischt) und Erklärung; Themen Legen oder Schießen, Kugelzählen & Spielstand, Schweinchen & Regeln, Rollen im Team. „Taktik-Quiz“ zieht 10 zufällige, „nach Thema“ geht ein Thema komplett durch. Regelfragen nach FIPJP 2027 (Art. 8, 14, 16, 28, 30), Taktik = Empfehlungen.
- Einzeln oder Gruppe (Auswahlreihenfolge = Wurfreihenfolge), „Gast“ ohne Statistik; laufende Einheit übersteht einen Neustart.
- Auswertung je Spieler und Bereich; Trainings sind im Export enthalten.

## Mein Trainingsplan (v9)
- Im Trainer ganz oben: Plan je Spieler nach dem Karteikarten-Prinzip (Leitner), Abstände nach **Plan-Einheiten**, nicht nach Tagen.
- Stufen: 1 Lernen (jede Einheit) · 2 (jede 2.) · 3 (jede 4.) · 4 Gekonnt (jede 8.) · 5 (jede 16.). Stufe 1 → 2 nach Zielwert 2× in Folge (1–3 einstellbar), danach Ziel erreicht = Stufe hoch, verfehlt = Stufe runter.
- 12 Übungskarten für Anfänger: Legen 6/7/8/9/10 m, hoch legen über Sperre, Zufallsdistanz, kurz–lang, Schweinchen werfen, Schießen 6/7/8 m. Schwerere Karten werden freigeschaltet, wenn die leichtere Stufe 2 erreicht.
- Jede Einheit: 4 Übungen, 75 % Legen / 25 % Schießen (einstellbar); zuerst fällige Karten mit niedriger Stufe, freie Plätze mit vorgezogenen Karten (zählen nicht für die Stufe).
- Messwert: Legen = Anteil ≤ 30 cm, Schießen = Trefferquote, Schweinchen = Anteil im Zielbereich ± 50 cm. Startziele je Karte, änderbar (±5 %).
- Fortschritt: Stufen-Punkte, Mini-Verlauf je Karte, Detailansicht mit Diagramm und Verlauf inkl. Boden (fest/normal/lose), Trend Start → zuletzt.
- Pläne sind im Export enthalten; Import übernimmt fehlende oder weiter fortgeschrittene Pläne.
- **Taktik-Quiz: Meine Wiederholung (v10):** Karteikarten-Prinzip je Frage und Spieler. Runde = bis zu 10 Fragen (fällige zuerst, dann bis zu 4 neue). Richtig → Stufe hoch (neue Frage direkt Stufe 2), falsch → Stufe 1. Abstände in Quiz-Runden (1/2/4/8/16). Fortschritt als Stufenbalken; Stand im Export enthalten.

## Neue Übungen & Verlauf (v11)
- **Sau werfen 6–7 / 7–8 m** (Bereich „Schweinchen werfen“, ganz oben): 3 Würfe in die Zone 6–7 m, 3 in 7–8 m. Je Wurf Foto von oben: Schweinchen und zwei Punkte der Linie antippen, Linie (6/7/8 m) und Seite wählen → Weite, Zone, Abweichung von der Zonenmitte. Maßstab über den Schweinchen-Durchmesser (⚙️). Ersatz: Weite in m eintippen.
- **Legen 6–9 m mit Messung** (erste Legen-Übung): je Distanz 3 × 3 Kugeln, nach jeder Runde Kamera-Messung (Ergänzen per „+ Kugel“ oder cm eintippen) → Ø-Abstand je Distanz.
- **Verlauf** in „Auswertung je Spieler“: Diagramm je Übung über alle Einheiten (Legen mit Messung: Ø-Abstand je Distanz; Sau werfen: Ø-Abweichung + Treffer in der Zone; sonst Punkte in %; Quiz: % richtig).
- sw.js wiederhergestellt (war seit „Meine Wiederholung“ leer → App nicht offline-fähig).

## Regelkunde 2027 (v12)
- Vollständige Abdeckung aller Artikel (1–43, 2 bis, 20 bis) des FIPJP-Reglements, gültig ab 1.1.2027 (Kongress Khon Kaen, 21.11.2026), in eigenen Worten mit allen Zahlen; erstes Kapitel „Neu ab 2027“.
- Grundlage: französischer FIPJP-Originaltext + offizielle Zusammenfassung der Änderungen. Offizielle DPV-Übersetzung stand noch aus → Begriffe später daran angleichen.
- Regel-Chat-Worker auf das Reglement 2027 umgestellt; Quiz-Artikelnummern angepasst (gleicher Abstand Art. 30, aufgehobene Kugel Art. 28), neue Frage zum Schweinchenwurf 2027.

## Trainingsbogen (v13)
- Im Trainer oben „📋 Trainingsbogen“: Datum + Spieler wählen, Werte je Wurf eintippen, speichern („Speichern + nächster Spieler“ behält das Datum).
- Start-Übungen nach dem Bogen des Trainers: Schweinchen werfen 6–7 m und 7–8 m (Treffer je 6er-Block → Quote), Legen 6/7/8/9 m (12 × Abstand in cm → Mittelwert). Leere Felder zählen nicht mit.
- Übungen verwalten (⚙️): eigene Übungen anlegen mit Art „Treffer je Block“, „Abstand in cm“, „Treffer ja/nein je Wurf“ oder „Punkte je Wurf“ und 1–30 Würfen; sortieren, ausblenden. Hat eine Übung Werte, sind Art/Blockgröße fest.
- Verlauf je Spieler und Übung: zuletzt, Ø, bester Wert, Trend erste 3 → letzte 3, Diagramm mit gleitendem Mittel, letzte 5 Bögen.
- Ein angefangener Bogen bleibt bei Neustart erhalten. Bögen und Bogen-Übungen sind im Export enthalten (Import: neuerer Stand gewinnt).

## Gemeinsame Daten & Gruppenübersicht (v14)
- ⚙️ → „Gemeinsame Daten“: einmal „Neue Gruppe anlegen“ (Code ≥ 8 Zeichen), alle anderen tragen denselben Code ein → „Verbinden“.
- Abgeglichen werden Spieler, Spiele, Trainings, Trainingspläne, Quiz-Stände, Trainingsbögen und Bogen-Übungen. Lizenz-Nr. und Kontakt bleiben auf dem Handy.
- Offline zuerst: Speichern wie bisher lokal; Abgleich beim Start, beim Zurückkehren in die App, 2,5 s nach jeder Änderung und jede Minute. Beim ersten Verbinden gewinnt der Stand der Gruppe, eigene zusätzliche Einträge werden hochgeladen.
- Konflikte: der letzte Abgleich gewinnt (je Eintrag). Löschen wird an alle weitergegeben. Jeder mit dem Code darf alles sehen, ändern und löschen.
- Server: Worker `boule-sync` mit D1-Bindung `DB` und Variable `ALLOWED_ORIGIN`; Code nur als SHA-256-Hash gespeichert.
- Trainingsbogen → „👥 Übersicht“: alle Spieler je Übung mit Bögen, Ø, bestem und letztem Wert, Trend (letzte 3 gegen die 3 davor), Zeitraum 30 Tage/3/12 Monate/alle; Zeile antippen → Verlauf.

## Einzelnen Bogen ansehen (v15)
- Trainingsbogen → „🔍 Bogen“ oder einen gespeicherten Bogen bzw. eine Verlaufszeile antippen: Spieler und Datum wählen, ‹ älter / neuer › blättern.
- Zeigt jede Übung wie auf dem Papierbogen (Werte je Kugel bzw. Treffer je Block, farbig nach Güte), Kennzahl und Abweichung zum Ø der übrigen Bögen des Spielers. „✎ Ändern“ öffnet die Eingabe.

## Bogen-Eingabe: Name sichtbar, Spieler gemerkt (v16)
- Beim Eintragen bleibt oben eine Leiste „📋 Name · Datum“ stehen, auch beim Scrollen.
- Ein neuer Bogen schlägt den zuletzt gewählten Spieler vor (je Handy, wird nicht abgeglichen). „Speichern + nächster Spieler“ startet weiter ohne Vorauswahl.

## Ideen für später
Turniermodus (Supermêlée), Trainer (Legen/Schießen mit Messung), Messung direkt in den Spielstand übernehmen.
