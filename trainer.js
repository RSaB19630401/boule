/* Boule-Trainer: Übungskatalog, geführte Einheiten (einzeln oder Gruppe), Auswertung je Spieler.
 * Braucht window.BouleApp (aus app.js): players(), pName(id), showTab(t), measure(n, cb), LS, esc
 */
(() => {
  'use strict';
  const A = window.BouleApp, $ = id => document.getElementById(id), esc = A.esc;
  const GAST = 'gast';

  /* ---------- Ergebnisarten ---------- */
  const ZONES = [ // Legen: Abstand Kugelkante – Schweinchen
    { k: 'z10', label: '≤ 10 cm', pts: 3, cls: 'z1' },
    { k: 'z30', label: '10–30 cm', pts: 2, cls: 'z2' },
    { k: 'z50', label: '30–50 cm', pts: 1, cls: 'z3' },
    { k: 'zx', label: '> 50 cm', pts: 0, cls: 'z4' },
  ];
  const zoneOf = mm => mm <= 100 ? 'z10' : mm <= 300 ? 'z30' : mm <= 500 ? 'z50' : 'zx';
  const SHOT = [
    { k: 'carreau', label: 'Carreau', pts: 2, cls: 'z1', hint: 'Treffer, eigene Kugel bleibt am Platz' },
    { k: 'treffer', label: 'Treffer', pts: 1, cls: 'z2', hint: 'Kugel getroffen' },
    { k: 'fehl', label: 'Fehlschuss', pts: 0, cls: 'z4', hint: 'nicht getroffen' },
  ];
  const SHOT_JACK = [ // Kugel direkt am Schweinchen wegschießen
    { k: 'sauber', label: 'Treffer, Schweinchen liegt', pts: 2, cls: 'z1' },
    { k: 'bewegt', label: 'Treffer, Schweinchen bewegt', pts: 1, cls: 'z2' },
    { k: 'fehl', label: 'Fehlschuss', pts: 0, cls: 'z4' },
  ];
  const HIT = [{ k: 'treffer', label: 'Treffer', pts: 1, cls: 'z1' }, { k: 'fehl', label: 'Fehlschuss', pts: 0, cls: 'z4' }];
  const PREC = [
    { k: 'p5', label: '5', pts: 5, cls: 'z1', hint: 'Treffer, Ziel raus, Schusskugel bleibt im Kreis' },
    { k: 'p3', label: '3', pts: 3, cls: 'z2', hint: 'Treffer, Ziel und Schusskugel raus' },
    { k: 'p1', label: '1', pts: 1, cls: 'z3', hint: 'Treffer, Ziel bleibt im Kreis – oder Hindernis berührt, bleibt im Kreis' },
    { k: 'p0', label: '0', pts: 0, cls: 'z4', hint: 'Fehlschuss oder Ziel und Hindernis raus' },
  ];
  const D4 = [6, 7, 8, 9];
  const blocks = (dists, n, extra = {}) => dists.map(d => ({ dist: d, n, label: `${d} m`, ...extra }));

  /* ---------- Übungskatalog ---------- */
  const PREC_TASKS = [
    { t: 'Aufgabe 1 – Kugel allein', setup: 'Treffkugel in der Mitte des Zielkreises (1 m), kein Hindernis.', tip: 'Direkt auf die Kugel (au fer). 5 Punkte gibt es nur, wenn deine Kugel im Kreis bleibt – sauber in die Mitte treffen.' },
    { t: 'Aufgabe 2 – Schweinchen davor', setup: 'Schweinchen als Hindernis vor der Treffkugel, 10 cm lichter Abstand.', tip: 'Etwas höhere Flugkurve, über das Schweinchen hinweg direkt auf die Kugel. Jedes Aufsetzen davor trifft das Schweinchen.' },
    { t: 'Aufgabe 3 – Kugel zwischen Hindernissen', setup: 'Treffkugel zwischen dunklen Hinderniskugeln, 3 cm lichter Abstand.', tip: 'Seitliche Genauigkeit zählt: Arm exakt in der Wurfebene pendeln, Schultern parallel zum Kreis. Die Hindernisse nicht ansehen, nur die Mitte der Treffkugel.' },
    { t: 'Aufgabe 4 – Kugel hinter Hindernis', setup: 'Hinderniskugel vor der Treffkugel, 10 cm lichter Abstand.', tip: 'Wie Aufgabe 2, nur ist das Hindernis größer: Flugbahn etwas höher wählen und direkt auf die hintere Kugel zielen.' },
    { t: 'Aufgabe 5 – Schweinchen', setup: 'Schweinchen allein, 20 cm hinter dem vorderen Rand des Zielkreises.', tip: 'Kleinstes Ziel: ruhig bleiben, auf das Schweinchen selbst zielen. Bleibt deine Kugel im Kreis, gibt es die volle Punktzahl.' },
  ];
  const EX = [
    { id: 'L1', cat: 'legen', title: 'Distanzleiter', mode: 'zones', short: 'Je 3 Kugeln auf 6, 7, 8, 9 und 10 m',
      howto: ['Schweinchen auf die Distanz legen (Abstand ab Kreisrand).', 'Jeder Spieler legt 3 Kugeln, dann Zone antippen oder per Kamera messen.', 'Bei Gruppen: nur die Kugeln des aktuellen Spielers liegen lassen, dann wegräumen.'],
      tips: ["Wähle die Technik nach Boden: Roller (rollt fast den ganzen Weg) auf glattem Boden, halbhoch (Aufsetzpunkt etwa auf halber Strecke) als Standard, hoch (Aufsetzen kurz vor dem Ziel) auf unruhigem oder sandigem Boden.", "Vor dem Wurf den Aufsetzpunkt (Donnée) festlegen und nur noch diesen ansehen, nicht das Schweinchen.", "In der Hocke: Gewicht auf Zehen und Fußballen, beim Rechtshänder zeigt das rechte Knie zum Ziel. Gleichgewicht halten, bis die Kugel liegt.", "Arm pendelt locker in einer Ebene, die Kugel verlässt die Hand mit gestrecktem Arm. Rückwärtsdrall (Handrücken oben, Kugel über die Fingerspitzen abrollen lassen) bremst die Kugel nach dem Aufsetzen.", "Bei langen Distanzen nicht fester werfen, sondern höher – so bleibt der Bewegungsablauf gleich."],
      make: () => blocks([6, 7, 8, 9, 10], 3) },
    { id: 'L2', cat: 'legen', title: 'Zufallsdistanz', mode: 'zones', short: '4 Runden à 3 Kugeln, Distanz wird zufällig zwischen 6 und 10 m vorgegeben',
      howto: ['Die App nennt je Runde eine Distanz – wie im Spiel, wo das Schweinchen überall liegen kann.', 'Zone antippen oder per Kamera messen.'],
      tips: ["Distanz erst abschreiten, dann den Aufsetzpunkt wählen.", "Bei jeder neuen Distanz denselben Ablauf beibehalten, nur die Höhe der Flugkurve anpassen.", "Nach der ersten Kugel kurz prüfen: Lag sie zu kurz oder zu lang? Den Aufsetzpunkt verschieben, nicht die Kraft."],
      make: () => Array.from({ length: 4 }, () => { const d = 6 + Math.round(Math.random() * 8) / 2; return { dist: d, n: 3, label: `${String(d).replace('.', ',')} m` }; }) },
    { id: 'L3', cat: 'legen', title: 'Kurz – lang', mode: 'zones', short: 'Abwechselnd 6 und 10 m, je 2 Kugeln, 4 Runden',
      howto: ['Trainiert das Umstellen der Wurfweite.', 'Schweinchen nach jeder Runde umlegen.'],
      tips: ["Der Wechsel kurz–lang ist im Spiel häufig. Konzentriere dich auf einen festen Aufsetzpunkt je Distanz.", "Nicht die Kraft „schätzen“: höher werfen für 10 m, flacher für 6 m.", "Ruhig atmen und vor jedem Wurf neu aufstellen, nicht hastig nachwerfen."],
      make: () => [6, 10, 6, 10].map(d => ({ dist: d, n: 2, label: `${d} m` })) },
    { id: 'S1', cat: 'schiessen', title: 'Trefferserie', mode: 'shot', short: 'Je 5 Schüsse auf eine freie Kugel aus 6, 7, 8 und 9 m',
      howto: ['Zielkugel frei hinlegen.', 'Nach jedem Schuss Ergebnis antippen.', 'Carreau: die eigene Kugel bleibt (fast) am Platz der getroffenen.'],
      tips: ["Stand: aufrecht, Füße schulterbreit im Kreis, Gewicht leicht nach vorn. Die Füße bleiben stehen, bis die Kugel aufgekommen ist.", "Nur die Zielkugel ansehen – nicht die eigene Kugel in der Hand und nicht die Flugbahn.", "Arm pendelt gerade wie ein Uhrpendel, die Schulter bleibt ruhig. Die Hand zeigt nach dem Abwurf zum Ziel.", "Aufbau in Stufen: erst 20–30 cm vor der Kugel aufsetzen (Schuss davor), dann den Aufsetzpunkt immer näher an die Kugel legen, bis du sie direkt triffst (au fer).", "Carreau entsteht bei einem vollen, mittigen Treffer mit Rückwärtsdrall: Die getroffene Kugel nimmt die Energie auf, deine bleibt liegen."],
      make: () => blocks(D4, 5) },
    { id: 'S2', cat: 'schiessen', title: 'Kugel am Schweinchen', mode: 'shotjack', short: 'Je 5 Schüsse aus 7 m: Kugel direkt hinter und direkt neben dem Schweinchen',
      howto: ['Runde 1: Zielkugel liegt direkt hinter dem Schweinchen (vom Kreis aus gesehen), berührend.', 'Runde 2: Zielkugel liegt seitlich am Schweinchen, berührend.', 'Ziel: Kugel weg, Schweinchen bleibt liegen.'],
      tips: ['Nur der direkte Schuss (au fer) funktioniert: Deine Kugel darf vorher nicht aufsetzen, sonst rollt sie ins Schweinchen.',
        'Kugel hinter dem Schweinchen: Flugkurve etwas höher als sonst, damit deine Kugel über das Schweinchen hinweg von oben auf die Zielkugel fällt. Ziel ist die hintere obere Hälfte der Zielkugel.',
        'Kugel neben dem Schweinchen: Die Zielkugel fliegt immer in Richtung der Linie von der Trefferstelle durch ihre Mitte. Triff sie auf der Seite zum Schweinchen hin, dann fliegt sie vom Schweinchen weg. Deine eigene Kugel wird dabei zur Schweinchenseite abgelenkt – deshalb von oben treffen, damit sie nach dem Treffer liegen bleibt statt weiterzurollen.',
        'Kugel vor dem Schweinchen (berührend): Hier wird das Schweinchen fast immer mitbewegt, weil die getroffene Kugel nach vorn ins Schweinchen läuft. Ein dünner, seitlicher Treffer gibt ihm nur einen leichten Stoß. Oft ist hier Legen oder Schweinchen mitnehmen die bessere Wahl.'],
      make: () => [{ dist: 7, n: 5, label: '7 m · Kugel hinter dem Schweinchen' }, { dist: 7, n: 5, label: '7 m · Kugel neben dem Schweinchen' }] },
    { id: 'S3', cat: 'schiessen', title: 'Schweinchen schießen', mode: 'hit', short: 'Je 5 Schüsse auf das Schweinchen aus 6 und 8 m',
      howto: ['Für die Situation „Aufnahme retten“: Schweinchen ins Aus schießen.', 'Treffer zählt, wenn das Schweinchen getroffen wurde.'],
      tips: ["Das Schweinchen ist kleiner als eine Kugel: genau zielen, lieber direkt (au fer) als davor.", "Bei einem Schuss davor auf glattem Boden mit wenig Steinen funktioniert auch Aufsetzen knapp vor dem Schweinchen.", "Typische Lage: Rettet eine Aufnahme, wenn das Schweinchen ins Aus fliegt – vorher prüfen, ob es nah genug an der Linie liegt."],
      make: () => blocks([6, 8], 5) },
    { id: 'P1', cat: 'praezision', title: 'Präzisionsschießen (komplett)', mode: 'prec', short: '5 Aufgaben × 6, 7, 8, 9 m = 20 Schüsse, max. 100 Punkte',
      howto: ['Zielkreis 1 m; Wurfkreise 50 cm, vordere Ränder 6–9 m vom vorderen Rand des Zielkreises.', 'Treffkugeln liegen in der Mitte des Zielkreises.', 'Im Wettkampf: 15 Minuten für alle 5 Aufgaben; gültig nur, wenn der Aufschlag im Zielkreis liegt.', 'Vereinfachte Wertung 5/3/1/0 – Sonderfälle siehe DPV-Richtlinie DM Tireur.'],
      tips: ["Gleiche Wurfroutine bei jedem Schuss: aufstellen, Ziel anvisieren, ausatmen, schießen.", "Die Zeit ist großzügig (15 Minuten für 20 Schüsse) – nicht hetzen.", "Tipps für die einzelnen Aufgaben erscheinen während der Übung."],
      make: () => PREC_TASKS.flatMap((t, i) => D4.map(d => ({ dist: d, n: 1, label: `A${i + 1} · ${d} m`, task: i }))) },
    { id: 'P2', cat: 'praezision', title: 'Präzisionsschießen kurz (6 m)', mode: 'prec', short: 'Alle 5 Aufgaben je einmal aus 6 m – wie im K.-o.-Duell',
      howto: ['Format der Duelle ab dem Viertelfinale: je ein Schuss pro Aufgabe aus 6 m.', 'Max. 25 Punkte.'],
      tips: ["Wie im Duell: nur ein Versuch je Aufgabe, also maximale Konzentration bei jedem Schuss.", "Tipps für die einzelnen Aufgaben erscheinen während der Übung."],
      make: () => PREC_TASKS.map((t, i) => ({ dist: 6, n: 1, label: `A${i + 1} · 6 m`, task: i })) },
    { id: 'Q1', cat: 'situation', title: 'Taktik-Quiz', mode: 'quiz', short: '10 zufällige Situationen aus 26 – je 3 Antworten mit Erklärung',
      howto: ['Lage ansehen, eine von drei Antworten wählen, Erklärung lesen.', 'Themen: Legen oder Schießen, Kugelzählen & Spielstand, Schweinchen & Regeln, Rollen im Team.', 'Regelfragen folgen dem FIPJP-Reglement; Taktik-Antworten sind Empfehlungen, keine Regeln.'],
      make: () => shuffle(SIT).slice(0, 10).map((s, i) => ({ n: 1, label: `Frage ${i + 1} von 10`, sid: s.id, order: shuffle([0, 1, 2]) })) },
    { id: 'Q3', cat: 'situation', title: 'Taktik-Quiz: Meine Wiederholung', mode: 'quiz', short: 'Karteikarten-Prinzip je Frage: Falsches kommt sofort wieder, Sicheres immer seltener',
      howto: ['Eine Runde hat bis zu 10 Fragen: zuerst die fälligen, dann bis zu 4 neue.', 'Richtig → die Frage steigt eine Stufe und kommt seltener (Stufe 1: jede Runde, 2: jede 2., 3: jede 4., 4: jede 8., 5: jede 16. Runde).', 'Falsch → zurück auf Stufe 1, die Frage kommt in der nächsten Runde wieder.', 'Gut für zu Hause: eine Runde dauert 3–5 Minuten.'],
      make: () => [] },
    { id: 'Q2', cat: 'situation', title: 'Taktik-Quiz nach Thema', mode: 'quiz', short: 'Alle Situationen eines Themas der Reihe nach',
      howto: ['Wähle beim Start ein Thema.', 'Gut, um ein Thema gezielt mit der Gruppe durchzusprechen.'],
      make: th => SIT.filter(s => !th || s.th === th).map((s, i, arr) => ({ n: 1, label: `Frage ${i + 1} von ${arr.length}`, sid: s.id, order: shuffle([0, 1, 2]) })) },
  ];
  const CATS = [
    { k: 'schweinchen', label: 'Schweinchen werfen', icon: '•' },
    { k: 'legen', label: 'Legen', icon: '◎' }, { k: 'schiessen', label: 'Schießen', icon: '✕' },
    { k: 'praezision', label: 'Präzisionsschießen', icon: '◉' }, { k: 'situation', label: 'Taktik', icon: '?' },
  ];
  const JACKT = [ // Schweinchen werfen: liegt es im Bereich ± 50 cm um die angesagte Distanz?
    { k: 'treffer', label: 'Im Zielbereich', pts: 1, cls: 'z1', hint: '± 50 cm um die angesagte Distanz' },
    { k: 'fehl', label: 'Daneben', pts: 0, cls: 'z4', hint: 'zu kurz, zu lang oder ungültig' },
  ];
  const JACKLINE = [ // Sau werfen in eine Zone zwischen zwei Linien; Lage per Foto zur Linie gemessen
    { k: 'in', label: 'In der Zone', pts: 1, cls: 'z1' },
    { k: 'kurz', label: 'Zu kurz', pts: 0, cls: 'z3' },
    { k: 'lang', label: 'Zu lang', pts: 0, cls: 'z4' },
  ];
  const OUT = { zones: ZONES, cm: ZONES, shot: SHOT, shotjack: SHOT_JACK, hit: HIT, prec: PREC, jack: JACKT, jackline: JACKLINE };

  /* ---------- Trainingsplan: Übungskarten (Karteikarten-Prinzip) ----------
   * Jede Karte misst einen Wert in %: Legen = Anteil ≤ 30 cm, Schießen = Trefferquote, Schweinchen = im Zielbereich.
   * target = Startziel für Anfänger (im Plan je Karte änderbar); pre = wird freigeschaltet, wenn diese Karte Stufe 2 erreicht.
   */
  const rounds = (d, r, n, label) => Array.from({ length: r }, () => ({ dist: d, n, label: label || `${String(d).replace('.', ',')} m` }));
  const LEG_TIPS = EX[0].tips, SHOT_TIPS = EX[3].tips;
  const legHow = d => [`Schweinchen auf ${d} m legen (Abstand ab Kreisrand).`, '4 Runden à 3 Kugeln. Nach jeder Runde Zonen antippen oder per Kamera messen, dann wegräumen.', 'Gewertet wird der Anteil der Kugeln ≤ 30 cm.'];
  const PLAN_EX = [
    { id: 'PL6', cat: 'legen', title: 'Legen 6 m', target: 50, pre: null, make: () => rounds(6, 4, 3) },
    { id: 'PL7', cat: 'legen', title: 'Legen 7 m', target: 45, pre: 'PL6', make: () => rounds(7, 4, 3) },
    { id: 'PL8', cat: 'legen', title: 'Legen 8 m', target: 40, pre: 'PL7', make: () => rounds(8, 4, 3) },
    { id: 'PL9', cat: 'legen', title: 'Legen 9 m', target: 35, pre: 'PL8', make: () => rounds(9, 4, 3) },
    { id: 'PL10', cat: 'legen', title: 'Legen 10 m', target: 30, pre: 'PL9', make: () => rounds(10, 4, 3) },
    { id: 'PLP', cat: 'legen', title: 'Hoch legen über Sperre', target: 30, pre: 'PL7', short: '7 m, Sperrkugel 1 m vor dem Schweinchen, 4 Runden à 3 Kugeln',
      howto: ['Schweinchen auf 7 m, eine fremde Kugel 1 m davor genau auf die Linie zum Wurfkreis legen.', 'Die Sperrkugel darf nicht berührt werden – sonst zählt die Kugel als „> 50 cm“.', 'Gewertet wird der Anteil ≤ 30 cm.'],
      tips: ['Hoch werfen (Portée): Aufsetzpunkt hinter der Sperrkugel, etwa 50–70 cm vor dem Schweinchen.', 'Viel Rückwärtsdrall, damit die Kugel nach dem Aufsetzen kaum noch rollt.', 'Arm höher durchschwingen als beim halbhohen Legen, Ablauf sonst gleich.'],
      make: () => rounds(7, 4, 3, '7 m · Sperrkugel 1 m davor') },
    { id: 'PLZ', cat: 'legen', title: 'Legen Zufallsdistanz', target: 35, pre: 'PL8', short: '4 Runden à 3 Kugeln, Distanz zufällig 6–10 m',
      howto: ['Die App nennt je Runde eine Distanz.', 'Gewertet wird der Anteil ≤ 30 cm.'], tips: EX[1].tips, make: EX[1].make },
    { id: 'PLK', cat: 'legen', title: 'Legen kurz – lang', target: 35, pre: 'PL10', short: 'Abwechselnd 6 und 10 m, 6 Runden à 2 Kugeln',
      howto: ['Schweinchen nach jeder Runde umlegen.', 'Gewertet wird der Anteil ≤ 30 cm.'], tips: EX[2].tips, make: () => [6, 10, 6, 10, 6, 10].map(d => ({ dist: d, n: 2, label: `${d} m` })) },
    { id: 'PJ', cat: 'schweinchen', title: 'Schweinchen werfen', target: 60, pre: null, mode: 'jack', short: '12 Würfe auf angesagte Distanzen zwischen 6 und 10 m',
      howto: ['Die App sagt die Zieldistanz an. Zielbereich mit zwei Markierungen ± 50 cm abstecken.', 'Gültig ist ein Schweinchen 6–10 m vom Kreisrand entfernt und mindestens 1 m von Hindernissen/Auslinie (FIPJP Art. 7).', 'Gewertet wird der Anteil im Zielbereich.'],
      tips: ['Wer das Schweinchen wirft, bestimmt die Distanz – ein großer Vorteil, wenn du deine Lieblingsdistanz sicher triffst.', 'Das Schweinchen ist leicht: flach und mit wenig Kraft werfen, Aufsetzpunkt etwa auf halber Strecke.', 'Gleicher Stand wie beim Legen, damit du danach nicht umstellen musst.'],
      make: () => [6, 8, 10, 7, 9, 6].flatMap(d => [{ dist: d, n: 2, label: `Ziel ${d} m` }]) },
    { id: 'PS6', cat: 'schiessen', title: 'Schießen 6 m', target: 40, pre: null, mode: 'shot', make: () => rounds(6, 2, 5) },
    { id: 'PS7', cat: 'schiessen', title: 'Schießen 7 m', target: 35, pre: 'PS6', mode: 'shot', make: () => rounds(7, 2, 5) },
    { id: 'PS8', cat: 'schiessen', title: 'Schießen 8 m', target: 30, pre: 'PS7', mode: 'shot', make: () => rounds(8, 2, 5) },
  ].map(p => {
    const mode = p.mode || 'zones', d = parseInt(p.title.match(/\d+/)?.[0], 10);
    return { plan: true, mode,
      short: p.short || (mode === 'shot' ? `2 Runden à 5 Schüsse auf eine freie Kugel aus ${d} m` : `4 Runden à 3 Kugeln auf ${d} m`),
      howto: p.howto || (mode === 'shot' ? ['Zielkugel frei hinlegen, nach jedem Schuss Ergebnis antippen.', 'Gewertet wird die Trefferquote (Carreau zählt als Treffer). Schüsse davor sind erlaubt.'] : legHow(d)),
      tips: p.tips || (mode === 'shot' ? SHOT_TIPS : LEG_TIPS), ...p };
  });
  EX.push(...PLAN_EX);
  EX.unshift(
    { id: 'J1', cat: 'schweinchen', title: 'Sau werfen 6–7 / 7–8 m', mode: 'jackline', short: '6 Schweinchen: 3 in die Zone 6–7 m, dann 3 in 7–8 m – Lage per Foto zur Linie gemessen',
      howto: ['Drei Linien ziehen: 6, 7 und 8 m vom Innenrand des Kreises.', 'Würfe 1–3: Ziel ist die Zone zwischen 6 und 7 m, Würfe 4–6: zwischen 7 und 8 m.',
        'Nach jedem Wurf Foto von oben: Handy waagerecht über Schweinchen und nächste Linie halten, beide müssen im Bild sein.',
        'Im Foto das Schweinchen und zwei Punkte auf der Linie antippen, Linie (6/7/8 m) und Seite wählen – die App rechnet die Weite aus.',
        'Ohne Foto geht es auch: Weite mit dem Maßband messen und eintippen.'],
      tips: ['Wie beim Legen wird beim Abwurf die Stelle anvisiert, auf der das Schweinchen aufsetzen soll – nicht das Ziel selbst.',
        'Das Schweinchen mit Handballen und den drei mittleren Fingern fassen, Handrücken oben; flach und mit wenig Kraft werfen.',
        'Für die nahe Zone (6–7 m) den Aufsetzpunkt bei etwa 4–5 m wählen, für die weite (7–8 m) etwas weiter – den Bewegungsablauf gleich lassen.',
        'Gültig ist ein Schweinchen 6–10 m vom Kreisrand; im Spiel bestimmst du mit dem Wurf die Distanz, die dir am besten liegt.'],
      make: () => [{ zone: [6, 7], n: 3, label: 'Zone 6–7 m' }, { zone: [7, 8], n: 3, label: 'Zone 7–8 m' }] },
    { id: 'L0', cat: 'legen', title: 'Legen 6–9 m mit Messung', mode: 'cm', short: 'Je Distanz 3 × 3 Kugeln, nach jeder Runde Foto – Durchschnitt je Distanz (36 Kugeln, 12 Fotos)',
      howto: ['Schweinchen nacheinander auf 6, 7, 8 und 9 m legen.', 'Je Distanz 3 Runden à 3 Kugeln. Nach jeder Runde ein Foto – die App misst die 3 Abstände.',
        'Erkennt die Kamera nicht alle Kugeln: im Foto mit „+ Kugel“ ergänzen oder den Abstand in cm eintippen.',
        'Am Ende steht je Distanz der Durchschnitt der 9 Kugeln – im Verlauf siehst du, wie er sich entwickelt.'],
      tips: EX[0].tips,
      make: () => [6, 7, 8, 9].flatMap(d => [1, 2, 3].map(r => ({ dist: d, n: 3, label: `${d} m · Runde ${r}/3` }))) },
  );
  const METRIC = { zones: '≤ 30 cm', shot: 'Treffer', hit: 'Treffer', jack: 'im Zielbereich' };
  const metricOf = (mode, res) => {
    if (!res.length) return 0;
    const good = res.filter(r => mode === 'zones' ? (r.k === 'z10' || r.k === 'z30') : r.k !== 'fehl').length;
    return Math.round(100 * good / res.length);
  };

  /* ---------- Taktik-Quiz: Situationen ----------
   * Positionen polar: [Abstand Kante–Schweinchen in cm, Winkel in Grad]; 90° = hinter dem Schweinchen,
   * 270° = davor (Richtung Wurfkreis). Jede Situation hat genau 3 Antworten, genau eine ist richtig.
   * Themen: ls = Legen oder Schießen, kz = Kugelzählen & Spielstand, sr = Schweinchen & Regeln, ro = Rollen im Team
   */
  const pol = ([d, a]) => { const r = d + 5.15, w = a * Math.PI / 180; return [r * Math.cos(w), r * Math.sin(w)]; };
  const THEMES = { ls: 'Legen oder Schießen', kz: 'Kugelzählen & Spielstand', sr: 'Schweinchen & Regeln', ro: 'Rollen im Team' };
  const SIT_RAW = [
    { id: 'ls1', th: 'ls', title: 'Gegner liegt am Schweinchen', ours: [[30, 120]], theirs: [[1.5, 70]], hand: [3, 2],
      q: 'Die gegnerische Kugel liegt 1,5 cm am Schweinchen. Was spielt ihr?', a: [
        ['Schießen', true, 'So eine Kugel ist kaum zu überlegen. Mit 3 gegen 2 Kugeln könnt ihr euch den Schuss leisten – bleibt eure Kugel liegen (Carreau), habt ihr sogar den Punkt.'],
        ['Legen', false, 'Unter 1,5 cm zu legen gelingt selten. Meist verschenkt ihr damit eine Kugel und müsst danach doch schießen.'],
        ['Abwarten, der Gegner ist dran', false, 'Falsch: Es spielt immer das Team, das den Punkt nicht hält (Art. 16). Der Gegner liegt – also seid ihr dran.'],
      ] },
    { id: 'ls2', th: 'ls', title: 'Gegner ohne Kugeln', ours: [[45, 40]], theirs: [[20, 130]], hand: [2, 0],
      q: 'Der Gegner liegt mit 20 cm und hat keine Kugel mehr. Ihr habt zwei.', a: [
        ['Ruhig legen', true, 'Jetzt habt ihr alle Zeit: Jede Kugel unter 20 cm ist ein Punkt. Mit zwei Kugeln sind bis zu zwei Punkte möglich.'],
        ['Die gegnerische Kugel schießen', false, 'Bringt höchstens einen Punkt (Carreau) und riskiert bei einem Fehlschuss die Chance auf zwei.'],
        ['Schweinchen schießen', false, 'Ist das Schweinchen tot, bekommt das Team mit Kugeln so viele Punkte, wie es noch Kugeln hat (Art. 14) – nach dem Schuss wäre das nur noch eine. Legen bringt mehr.'],
      ] },
    { id: 'ls3', th: 'ls', title: 'Früh in der Aufnahme', ours: [], theirs: [[27, 50]], hand: [3, 2],
      q: 'Der Gegner hat mit seiner ersten Kugel 27 cm gelegt. Eure erste Kugel?', a: [
        ['Legen', true, '27 cm ist gut, aber schlagbar. Ein Leger holt den Punkt zurück, ohne Kugeln zu verschwenden. Schießen lohnt erst bei sehr guten Kugeln.'],
        ['Schießen', false, 'Auf eine mittelmäßige Kugel zu schießen kostet eine Kugel ohne Not – der Gegner legt danach in Ruhe neu.'],
        ['Schweinchen schießen', false, 'Beide Teams haben noch Kugeln: Ist das Schweinchen tot, wird die Aufnahme nur neu gespielt (Art. 14). Ihr gewinnt nichts.'],
      ] },
    { id: 'ls4', th: 'ls', title: 'Zwei gegnerische Kugeln liegen', ours: [[30, 140]], theirs: [[3, 80], [4.5, 330]], hand: [3, 1],
      q: 'Der Gegner hält zwei Punkte (3 und 4,5 cm) und hat noch eine Kugel. Ihr habt drei.', a: [
        ['Schießen', true, 'Zwei so gute Kugeln überlegt man kaum. Ein Schuss räumt eine ab; mit 3 gegen 1 Kugel habt ihr danach genug zum Nachlegen.'],
        ['Legen', false, 'Ihr müsstet unter 3 cm legen – und der Gegner hat noch eine Kugel zum Antworten.'],
        ['Erst eine Kugel „vorlegen“ als Sperre', false, 'Eine Sperrkugel hilft nicht gegen Kugeln, die schon am Schweinchen liegen.'],
      ] },
    { id: 'ls5', th: 'ls', title: 'Letzte Kugel gegen zwei Punkte', ours: [[18, 30]], theirs: [[3, 120], [6, 60]], hand: [1, 0],
      q: 'Der Gegner hält zwei Punkte (3 und 6 cm) und hat keine Kugel mehr. Ihr habt die letzte.', a: [
        ['Legen', true, 'Nur ein Leger kann euch selbst einen Punkt bringen (unter 3 cm), und jeder Leger unter 6 cm nimmt dem Gegner einen Punkt.'],
        ['Die beste Kugel schießen', false, 'Selbst ein Treffer lässt dem Gegner die zweite Kugel – also mindestens einen Punkt, außer bei einem perfekten Carreau.'],
        ['Schweinchen schießen', false, 'Liegt das Schweinchen danach noch im Feld, zählt neu – meist liegen die gegnerischen Kugeln immer noch besser. Ohne Auslinie in der Nähe lohnt das nicht.'],
      ] },
    { id: 'ls6', th: 'ls', title: 'Tête-à-tête, schwacher Start', ours: [], theirs: [[45, 30]], hand: [3, 2],
      q: 'Im Tête-à-tête hat euer Gegner mit der ersten Kugel 45 cm gelegt.', a: [
        ['Legen', true, 'Eine 45-cm-Kugel ist keine Bedrohung. Legt den Punkt – dann muss der Gegner Kugeln investieren.'],
        ['Schießen', false, 'Ihr würdet eine Kugel für eine schlechte gegnerische Kugel opfern.'],
        ['Absichtlich weit legen', false, 'Ihr müsst ohnehin spielen, bis ihr den Punkt habt – eine weite Kugel kostet nur.'],
      ] },
    { id: 'ls7', th: 'ls', title: 'Kugel versperrt den Weg', ours: [], theirs: [[25, 270]], hand: [3, 2],
      q: 'Die gegnerische Kugel liegt 25 cm direkt vor dem Schweinchen – genau auf eurer Rolllinie.', a: [
        ['Hoch legen (Portée)', true, 'Mit hoher Flugkurve setzt die Kugel kurz vor dem Schweinchen auf und rollt kaum noch – so umgeht ihr die Sperre.'],
        ['Rollen (Roulette)', false, 'Eine gerollte Kugel trifft die Sperrkugel und schiebt sie womöglich noch ans Schweinchen.'],
        ['Schießen', false, '25 cm ist keine Kugel, die man schießen muss – Legen über die Sperre ist günstiger.'],
      ] },
    { id: 'ls8', th: 'ls', title: 'Zwei gegen eine Kugel', ours: [[40, 200]], theirs: [[22, 60], [35, 150]], hand: [2, 0],
      q: 'Der Gegner liegt mit 22 cm, hat aber keine Kugel mehr. Ihr habt zwei.', a: [
        ['Legen', true, 'Wie immer, wenn der Gegner leer ist: in Ruhe legen. Jede Kugel unter 22 cm ist ein Punkt.'],
        ['Erst schießen, dann legen', false, 'Unnötig: Ein Fehlschuss kostet euch eine von zwei Chancen auf einen Punkt.'],
        ['Schweinchen schießen', false, 'Ein totes Schweinchen bringt euch nur die Kugeln, die ihr danach noch habt – also eine (Art. 14). Legen bringt bis zu zwei.'],
      ] },
    { id: 'kz1', th: 'kz', title: 'Punkte zählen I', ours: [[5, 60], [12, 180]], theirs: [[10, 300]], hand: [0, 0],
      q: 'Alle Kugeln sind gespielt. Wie viele Punkte bekommt ihr?', a: [
        ['1 Punkt', true, 'Gezählt wird jede eigene Kugel, die näher liegt als die beste gegnerische (10 cm). Nur eure 5-cm-Kugel ist besser.'],
        ['2 Punkte', false, 'Eure 12-cm-Kugel liegt schlechter als die gegnerische 10-cm-Kugel – sie zählt nicht.'],
        ['0 Punkte', false, 'Eure 5-cm-Kugel liegt am nächsten – ihr punktet.'],
      ] },
    { id: 'kz2', th: 'kz', title: 'Punkte zählen II', ours: [[6, 40], [9, 150], [14, 250]], theirs: [[16, 90]], hand: [0, 0],
      q: 'Alle Kugeln sind gespielt. Wie viele Punkte bekommt ihr?', a: [
        ['3 Punkte', true, 'Alle drei eigenen Kugeln (6, 9 und 14 cm) liegen näher als die beste gegnerische (16 cm).'],
        ['2 Punkte', false, 'Auch die 14-cm-Kugel liegt noch vor der gegnerischen 16-cm-Kugel.'],
        ['1 Punkt', false, 'Es zählt jede Kugel vor der besten gegnerischen, nicht nur die beste.'],
      ] },
    { id: 'kz3', th: 'kz', title: 'Matchball', ours: [[40, 140]], theirs: [[35, 50]], hand: [1, 3], score: '12 : 6',
      q: 'Ihr führt 12:6. Der Gegner liegt mit 35 cm, ihr habt eure letzte Kugel, der Gegner noch drei.', a: [
        ['Legen', true, 'Ein sicherer Leger holt den Punkt. Bei 12 Punkten reicht euch jeder einzelne Punkt – und der Gegner muss mit drei Kugeln reagieren.'],
        ['Schießen', false, 'Selbst ein Treffer nimmt nur eine mittelmäßige Kugel weg; der Gegner hat danach drei Kugeln.'],
        ['Schweinchen schießen', false, 'Beide haben noch Kugeln – die Aufnahme würde nur neu gespielt. Ihr verschenkt euren Matchball.'],
      ] },
    { id: 'kz4', th: 'kz', title: 'Der Gegner steht vor dem Sieg', ours: [[30, 160]], theirs: [[6, 70], [9, 20]], hand: [2, 0], score: '10 : 12',
      q: 'Ihr liegt 10:12 zurück. Der Gegner hält zwei Punkte (6 und 9 cm) und hat keine Kugel mehr. Ihr habt zwei.', a: [
        ['Legen, bis ihr den Punkt habt', true, 'Jeder gegnerische Punkt beendet das Spiel. Ein Schuss reicht nicht, denn die zweite Kugel bleibt. Ihr müsst unter 6 cm legen – zwei Versuche.'],
        ['Die beste Kugel schießen', false, 'Selbst ein Treffer lässt die 9-cm-Kugel liegen: Der Gegner punktet und gewinnt 13:10.'],
        ['Abwarten und zählen lassen', false, 'Dann bekommt der Gegner zwei Punkte und gewinnt. Kugeln zählen heißt: vorher rechnen, was reicht.'],
      ] },
    { id: 'kz5', th: 'kz', title: 'Kugelvorteil nutzen', ours: [], theirs: [[30, 40]], hand: [3, 1], score: '12 : 12',
      q: 'Bei 12:12 liegt der Gegner mit 30 cm und hat noch eine Kugel. Ihr habt drei.', a: [
        ['Erst legen', true, 'Mit 3 gegen 1 Kugel habt ihr die Kontrolle. Legt den Punkt; muss der Gegner dann schießen oder legen, habt ihr noch zwei Kugeln zum Antworten.'],
        ['Sofort schießen', false, 'Auf 30 cm zu schießen verschwendet euren Kugelvorteil.'],
        ['Schweinchen schießen', false, 'Beide haben Kugeln – die Aufnahme würde nur neu gespielt, euer Vorteil wäre weg.'],
      ] },
    { id: 'kz6', th: 'kz', title: 'Wie viele Punkte drohen?', ours: [[25, 200]], theirs: [[8, 40], [12, 130], [18, 300]], hand: [1, 0],
      q: 'Der Gegner hat keine Kugel mehr, ihr habt eine. Wie viele Punkte bekommt der Gegner, wenn ihr eure Kugel ins Aus werft?', a: [
        ['3 Punkte', true, 'Alle drei gegnerischen Kugeln (8, 12, 18 cm) liegen besser als eure beste (25 cm).'],
        ['1 Punkt', false, 'Es zählt jede gegnerische Kugel, die besser liegt als eure beste – nicht nur die beste.'],
        ['2 Punkte', false, 'Auch die 18-cm-Kugel liegt vor eurer 25-cm-Kugel.'],
      ] },
    { id: 'sr1', th: 'sr', title: 'Drei Punkte drohen', ours: [], theirs: [[3, 120], [5, 340], [10, 90]], hand: [1, 0], edge: true,
      q: 'Der Gegner liegt mit 3 Kugeln und hat keine mehr. Ihr habt die letzte. Das Schweinchen liegt 30 cm vor der Auslinie.', a: [
        ['Schweinchen ins Aus schießen', true, 'Verlässt das Schweinchen das Spielfeld, ist es tot. Da danach kein Team mehr Kugeln hat, ist die Aufnahme ungültig (Art. 14) – die 3 Punkte sind gerettet.'],
        ['Legen', false, 'Selbst ein perfekter Leger rettet nur Punkte, wenn er besser liegt als alle drei – sehr unwahrscheinlich.'],
        ['Eine Kugel wegschießen', false, 'Dann bekommt der Gegner immer noch 2 Punkte.'],
      ] },
    { id: 'sr2', th: 'sr', title: 'Schweinchen zurückholen', ours: [[30, 85], [38, 100]], theirs: [[6, 270]], hand: [2, 0],
      q: 'Der Gegner liegt 6 cm vor dem Schweinchen und hat keine Kugel mehr. Eure zwei Kugeln liegen 30–40 cm dahinter. Ihr habt noch zwei.', a: [
        ['Schweinchen zu euren Kugeln schießen', true, 'Bleibt das Schweinchen im Feld und rollt nach hinten, liegen plötzlich eure Kugeln vorn – das kann mehrere Punkte bringen. Ihr habt danach noch eine Kugel zum Legen.'],
        ['Legen', false, 'Ihr müsstet unter 6 cm legen; selbst dann bekommt ihr höchstens einen Punkt.'],
        ['Die gegnerische Kugel schießen', false, 'Möglich, aber dann zählen nur eure Kugeln in 30–40 cm – weniger als nach einem gelungenen Schweinchenschuss.'],
      ] },
    { id: 'sr3', th: 'sr', title: 'Wer spielt jetzt?', ours: [[15, 60]], theirs: [[8, 200]], hand: [2, 3],
      q: 'Der Gegner liegt mit 8 cm am nächsten. Ihr habt 2 Kugeln, der Gegner 3. Wer spielt?', a: [
        ['Ihr', true, 'Es spielt immer das Team, das den Punkt nicht hält – so lange, bis es den Punkt hat oder keine Kugeln mehr (Art. 16).'],
        ['Der Gegner, weil er mehr Kugeln hat', false, 'Die Zahl der Kugeln entscheidet nicht – nur, wer den Punkt hält.'],
        ['Abwechselnd', false, 'Abwechselnd gespielt wird nur bei exakt gleichem Abstand (Art. 30).'],
      ] },
    { id: 'sr4', th: 'sr', title: 'Gleich weit entfernt', ours: [[12, 30]], theirs: [[12, 150]], hand: [2, 2],
      q: 'Eure und die gegnerische Kugel liegen exakt gleich weit (12 cm). Ihr habt zuletzt gespielt; beide haben noch Kugeln.', a: [
        ['Ihr spielt weiter', true, 'Bei gleichem Abstand spielt das Team, das zuletzt gespielt hat, danach abwechselnd (Art. 30).'],
        ['Der Gegner spielt', false, 'Nein – bei Gleichstand spielt zuerst das Team, das zuletzt gespielt hat.'],
        ['Die Aufnahme ist ungültig', false, 'Ungültig ist sie nur, wenn es am Ende gleich bleibt und keiner mehr Kugeln hat.'],
      ] },
    { id: 'sr5', th: 'sr', title: 'Gleichstand am Ende', ours: [[10, 20]], theirs: [[10, 160]], hand: [0, 0],
      q: 'Alle Kugeln sind gespielt. Die besten Kugeln beider Teams liegen exakt gleich weit entfernt.', a: [
        ['Die Aufnahme ist ungültig, keiner punktet', true, 'Bleibt es gleich und hat keiner mehr Kugeln, ist die Aufnahme ungültig (Art. 30).'],
        ['Beide bekommen einen Punkt', false, 'Punkte gibt es nur für Kugeln, die besser liegen als die beste gegnerische.'],
        ['Wer zuletzt gespielt hat, bekommt den Punkt', false, 'Die Reihenfolge entscheidet nur, wer bei Gleichstand weiterspielt – nicht, wer punktet.'],
      ] },
    { id: 'sr6', th: 'sr', title: 'Totes Schweinchen I', ours: [[20, 40]], theirs: [[15, 140]], hand: [2, 1],
      q: 'Ein Schuss befördert das Schweinchen ins Aus. Ihr habt noch 2 Kugeln, der Gegner 1.', a: [
        ['Die Aufnahme wird neu gespielt', true, 'Haben beide Teams noch Kugeln, ist die Aufnahme ungültig und wird neu gespielt (Art. 14).'],
        ['Ihr bekommt 2 Punkte', false, 'Punkte für die verbleibenden Kugeln gibt es nur, wenn ausschließlich ein Team noch Kugeln hat.'],
        ['Es zählt, wie die Kugeln liegen', false, 'Ohne gültiges Schweinchen kann nicht gezählt werden.'],
      ] },
    { id: 'sr7', th: 'sr', title: 'Totes Schweinchen II', ours: [[20, 40]], theirs: [[15, 140]], hand: [2, 0],
      q: 'Das Schweinchen wird ins Aus geschossen. Ihr habt noch 2 Kugeln, der Gegner keine mehr.', a: [
        ['Ihr bekommt 2 Punkte', true, 'Hat nur ein Team noch Kugeln, erhält es so viele Punkte, wie es noch Kugeln in der Hand hat (Art. 14).'],
        ['Die Aufnahme wird neu gespielt', false, 'Neu gespielt wird nur, wenn beide Teams noch Kugeln haben.'],
        ['Der Gegner bekommt 1 Punkt', false, 'Seine Kugel zählt nicht mehr – ohne Schweinchen gibt es keine Lage zu werten.'],
      ] },
    { id: 'sr8', th: 'sr', title: 'Kugel zu früh aufgehoben', ours: [[8, 60]], theirs: [[12, 200]], hand: [0, 0],
      q: 'Euer Mitspieler hebt eure 8-cm-Kugel auf, bevor sich beide Teams über die Punkte geeinigt haben. Was gilt?', a: [
        ['Die Kugel zählt nicht', true, 'Kugeln, die vor der Einigung über die Punkte aufgehoben werden, sind tot (Art. 28). Erst messen und einigen, dann aufheben.'],
        ['Sie wird zurückgelegt', false, 'Zurücklegen geht nur bei markierten, versehentlich verschobenen Kugeln – nicht beim Aufheben vor dem Zählen.'],
        ['Der Gegner bekommt einen Strafpunkt', false, 'Es gibt keinen Strafpunkt – die Kugel ist einfach tot.'],
      ] },
    { id: 'sr9', th: 'sr', title: 'Schweinchenwurf misslungen', ours: [], theirs: [], hand: [3, 3],
      q: 'Euer Schweinchen landet bei 5,50 m – ungültig. Was passiert nach dem Reglement ab 2027?', a: [
        ['Der Gegner darf jetzt einmal werfen', true, 'Seit 1.1.2027 (Art. 8): Nach dem misslungenen Versuch wirft der Gegner. Misslingt auch sein Wurf, legt euer Team das Schweinchen regelgerecht hin.'],
        ['Der Gegner legt das Schweinchen hin', false, 'So war es bis Ende 2026. Seit 2027 wirft der Gegner erst selbst einmal.'],
        ['Ihr dürft noch einmal werfen', false, 'Jedes Team hat nur einen Versuch (Art. 8).'],
      ] },
    { id: 'ro1', th: 'ro', title: 'Triplette: Wer beginnt?', ours: [], theirs: [], hand: [6, 6],
      q: 'Triplette, neue Aufnahme. Ihr habt das Schweinchen geworfen. Wer spielt eure erste Kugel?', a: [
        ['Der Leger (Pointeur)', true, 'Üblich legt der Pointeur die erste Kugel. Der Schießer hält seine Kugeln zurück, bis es etwas zu schießen gibt.'],
        ['Der Schießer (Tireur)', false, 'Es liegt noch nichts zum Schießen – der Schießer würde nur legen müssen.'],
        ['Egal, wer zuerst bereitsteht', false, 'Mit fester Rollenverteilung spielt ihr planvoller: Erst legen, Schusskugeln aufheben.'],
      ] },
    { id: 'ro2', th: 'ro', title: 'Triplette: Sehr gute Gegnerkugel', ours: [[25, 150]], theirs: [[2, 60]], hand: [5, 5],
      q: 'Triplette. Der Gegner liegt mit 2 cm, eure erste Kugel liegt 25 cm. Wer spielt als Nächstes?', a: [
        ['Der Schießer', true, 'Eine 2-cm-Kugel überlegt man kaum – das ist die Aufgabe des Tireurs. Der Leger hebt sich seine Kugel für danach auf.'],
        ['Der Leger', false, 'Ein Leger unter 2 cm ist sehr unwahrscheinlich – die Kugel wäre meist verschenkt.'],
        ['Der Milieu legt eine Sperre', false, 'Gegen eine Kugel direkt am Schweinchen hilft keine Sperre.'],
      ] },
    { id: 'ro3', th: 'ro', title: 'Triplette: Wer legt nach?', ours: [], theirs: [[25, 70]], hand: [2, 0],
      q: 'Triplette. Der Gegner hat keine Kugel mehr und liegt mit 25 cm. Ihr habt noch je eine Kugel bei Leger und Schießer.', a: [
        ['Der Leger', true, 'Jetzt geht es ums Legen in Ruhe – das ist die Stärke des Pointeurs. Der Schießer bleibt als Reserve, falls der Leger zu kurz oder zu lang kommt.'],
        ['Der Schießer schießt', false, 'Es gibt nichts zu schießen, was mehr bringt als Legen: Der Gegner ist leer.'],
        ['Beide gleichzeitig', false, 'Kugeln werden einzeln gespielt (Art. 16).'],
      ] },
  ];
  const SIT = SIT_RAW.map(s => ({ ...s, ours: s.ours.map(pol), theirs: s.theirs.map(pol) }));
  const sitById = id => SIT.find(s => s.id === id);
  const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- Speicher ---------- */
  let trainings = A.LS.get('trainings', []);
  let S = A.LS.get('tsession', null);
  const saveT = () => A.LS.set('trainings', trainings);
  const saveS = () => A.LS.set('tsession', S);
  const exById = id => EX.find(e => e.id === id);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pname = id => id === GAST ? 'Gast' : A.pName(id);
  const cm = mm => (mm / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' cm';
  const meters = c => (c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m';
  const num = v => parseFloat(String(v || '').replace(',', '.').trim());
  // Weite (cm ab Kreis) → Ergebnis für eine Zielzone [von, bis] in m
  const jlResult = (pos, zone) => ({ k: pos < zone[0] * 100 ? 'kurz' : pos > zone[1] * 100 ? 'lang' : 'in', pos: Math.round(pos * 10) / 10, dev: Math.round((pos - (zone[0] + zone[1]) * 50) * 10) / 10 });

  /* ---------- Trainingsplan: Speicher und Stufenlogik ----------
   * Stufe 1 = jede Einheit, 2 = jede 2., 3 = jede 4., 4 = jede 8., 5 = jede 16. Einheit (gezählt werden Plan-Einheiten, keine Tage).
   * Stufe 1 → 2: Zielwert in „need“ Einheiten in Folge. Ab Stufe 2: Ziel erreicht → eine Stufe höher, verfehlt → eine Stufe zurück.
   */
  const IV = [0, 1, 2, 4, 8, 16];
  const STAGE_TXT = ['', 'Lernen', 'Festigen', 'Festigen', 'Gekonnt', 'Gekonnt'];
  const GROUND = { fest: 'fest/glatt', normal: 'normal', lose: 'lose/steinig' };
  let plans = A.LS.get('plans', {});
  const saveP = () => A.LS.set('plans', plans);
  let planP = A.LS.get('planP', null), planCard = null, planMsg = null;
  function newPlan() {
    const cards = {};
    PLAN_EX.forEach(d => { cards[d.id] = { stage: 1, streak: 0, last: null, target: d.target, open: !d.pre, hist: [] }; });
    return { created: Date.now(), ratio: 75, per: 4, need: 2, count: 0, cards, sessions: [], day: null };
  }
  const bucket = d => d.cat === 'schiessen' ? 's' : 'l';
  const isDue = (c, n) => c.last == null || n - c.last >= IV[c.stage];
  const dueIn = (c, n) => c.last == null ? 0 : Math.max(0, c.last + IV[c.stage] - n);
  function buildDay(pl) {
    const n = pl.count + 1, open = PLAN_EX.filter(d => pl.cards[d.id].open);
    const prio = (a, b) => pl.cards[a.id].stage - pl.cards[b.id].stage ||
      (n - (pl.cards[b.id].last ?? -99) - IV[pl.cards[b.id].stage]) - (n - (pl.cards[a.id].last ?? -99) - IV[pl.cards[a.id].stage]);
    const due = open.filter(d => isDue(pl.cards[d.id], n)).sort(prio);
    const nl = Math.round(pl.per * pl.ratio / 100), want = { l: nl, s: pl.per - nl };
    const pick = [];
    ['l', 's'].forEach(b => due.filter(d => bucket(d) === b).slice(0, want[b]).forEach(d => pick.push(d.id)));
    due.forEach(d => { if (pick.length < pl.per && !pick.includes(d.id)) pick.push(d.id); });
    // Noch Platz? Karten vorziehen, die als Nächstes fällig wären (zählen nicht für die Stufe)
    const extra = open.filter(d => !pick.includes(d.id)).sort((a, b) => dueIn(pl.cards[a.id], n) - dueIn(pl.cards[b.id], n) || pl.cards[a.id].stage - pl.cards[b.id].stage);
    const ex = [];
    extra.forEach(d => { if (pick.length + ex.length < pl.per) ex.push(d.id); });
    const order = id => PLAN_EX.findIndex(d => d.id === id);
    const cards = [...pick, ...ex].sort((a, b) => bucket(exById(a)).localeCompare(bucket(exById(b))) || order(a) - order(b));
    return { n, date: Date.now(), ground: 'normal', cards, extra: ex, done: {} };
  }
  // Ergebnis einer Plan-Übung eintragen; liefert Text für die Zusammenfassung
  function applyPlan(sess) {
    const pl = plans[sess.plan.pid], day = pl && pl.day; if (!pl) return null;
    const d = exById(sess.ex), c = pl.cards[sess.ex];
    const res = sess.steps.filter(s => s.p === sess.plan.pid).flatMap(s => s.res);
    const v = metricOf(d.mode, res), pass = v >= c.target, extra = !!(day && day.extra.includes(sess.ex));
    const n = day ? day.n : pl.count + 1, before = c.stage, msgs = [];
    c.hist.push({ n, date: sess.date, v, pass, tid: sess.id, ground: day ? day.ground : 'normal', extra, t: c.target });
    if (!extra) {
      if (c.stage === 1) {
        c.streak = pass ? c.streak + 1 : 0;
        if (c.streak >= pl.need) { c.stage = 2; c.streak = 0; }
      } else if (pass) c.stage = Math.min(5, c.stage + 1);
      else { c.stage--; c.streak = 0; }
      c.last = n;
    }
    PLAN_EX.forEach(x => { const cc = pl.cards[x.id]; if (!cc.open && x.pre && pl.cards[x.pre].stage >= 2) { cc.open = true; msgs.push(`Neu freigeschaltet: ${x.title}`); } });
    if (day) day.done[sess.ex] = { v, pass };
    saveP();
    return { v, pass, before, after: c.stage, streak: c.streak, need: pl.need, target: c.target, extra, msgs, metric: METRIC[d.mode] };
  }
  /* ---------- Taktik-Quiz: Wiederholung je Frage (Leitner) ---------- */
  let quizLt = A.LS.get('quizlt', {});
  const saveQ = () => A.LS.set('quizlt', quizLt);
  let quizMsg = null;
  const qState = pid => quizLt[pid] || (quizLt[pid] = { round: 0, q: {} });
  function quizRound(pid) {
    const st = qState(pid), n = st.round + 1, seen = SIT.filter(x => st.q[x.id]);
    const over = x => n - st.q[x.id].last - IV[st.q[x.id].stage];
    const due = seen.filter(x => over(x) >= 0).sort((a, b) => st.q[a.id].stage - st.q[b.id].stage || over(b) - over(a)).slice(0, 10);
    const fresh = shuffle(SIT.filter(x => !st.q[x.id])).slice(0, Math.min(4, 10 - due.length));
    let pick = [...due, ...fresh].map(x => ({ id: x.id, extra: false }));
    if (pick.length < 5) { // kaum etwas fällig: die als Nächstes fälligen vorziehen (zählen nur, wenn falsch)
      seen.filter(x => over(x) < 0).sort((a, b) => over(b) - over(a)).slice(0, 5 - pick.length).forEach(x => pick.push({ id: x.id, extra: true }));
    }
    pick = shuffle(pick);
    return pick.map((x, i) => ({ n: 1, label: `Frage ${i + 1} von ${pick.length}${x.extra ? ' · vorgezogen' : st.q[x.id] ? ' · Stufe ' + st.q[x.id].stage : ' · neu'}`, sid: x.id, extra: x.extra, order: shuffle([0, 1, 2]) }));
  }
  function applyQuiz(sess) {
    const pid = sess.players[0], st = qState(pid), n = st.round + 1;
    let up = 0, down = 0, ok = 0, tot = 0;
    sess.steps.forEach(stp => { const b = sess.blocks[stp.b], r = stp.res[0]; if (!r) return; tot++; if (r.ok) ok++;
      const q = st.q[b.sid] || (st.q[b.sid] = { stage: 0, last: n, hist: [] });
      q.hist.push({ n, ok: r.ok }); if (q.hist.length > 12) q.hist.shift();
      if (r.ok && !b.extra) { q.stage = Math.min(5, q.stage === 0 ? 2 : q.stage + 1); up++; }
      else if (!r.ok) { if (q.stage > 1) down++; q.stage = 1; }
      else if (q.stage === 0) q.stage = 1;
      if (!b.extra || !r.ok) q.last = n; });
    st.round = n; saveQ();
    return { ok, tot, up, down, ...quizOverview(pid) };
  }
  function quizOverview(pid) {
    const st = qState(pid), cnt = [0, 0, 0, 0, 0, 0];
    SIT.forEach(x => cnt[st.q[x.id] ? st.q[x.id].stage : 0]++);
    const n = st.round + 1, due = SIT.filter(x => st.q[x.id] && n - st.q[x.id].last >= IV[st.q[x.id].stage]).length;
    return { cnt, round: st.round, due, firm: cnt[4] + cnt[5] };
  }
  function quizStagesBar(o) {
    const cols = ['var(--sand-2)', '#b44a35', 'var(--warn)', '#6f9e3c', 'var(--ok)', '#1f5a37'], lab = ['neu', 'St. 1', 'St. 2', 'St. 3', 'St. 4', 'St. 5'];
    return `<div class="qbar">${o.cnt.map((c, i) => c ? `<i style="flex:${c};background:${cols[i]}" title="${lab[i]}: ${c}"></i>` : '').join('')}</div>
      <div class="chips" style="margin-top:6px">${o.cnt.map((c, i) => `<span class="tag"><i class="dot" style="background:${cols[i]}"></i>${lab[i]}: ${c}</span>`).join('')}</div>`;
  }

  function closeDay(pl) {
    const day = pl.day; if (!day) return;
    pl.count = day.n; pl.sessions.push({ n: day.n, date: day.date, ground: day.ground, done: day.done }); pl.day = null; saveP();
  }

  /* ---------- Ansichten ---------- */
  const root = $('trainRoot');
  let setupTheme = 'ls';
  let view = S ? 'run' : 'home', setupEx = null, setupSel = [], setupPlan = null, statP = null, statCat = 'schweinchen';
  function show(v) { view = v; render(); window.scrollTo(0, 0); }

  function render() {
    if (view === 'home') return renderHome();
    if (view === 'setup') return renderSetup();
    if (view === 'run') return S ? renderRun() : show('home');
    if (view === 'summary') return renderSummary();
    if (view === 'stats') return renderStats();
    if (view === 'plan') return renderPlan();
    if (view === 'pcard') return renderPlanCard();
    if (view === 'jl') return renderJL();
    if (view === 'bogen') return window.BouleBogen ? BouleBogen.render(root, () => show('home')) : show('home');
  }

  function renderHome() {
    const pl = planP && plans[planP], dueTxt = pl ? (pl.day ? `Einheit ${pl.day.n} läuft · ${Object.keys(pl.day.done).length}/${pl.day.cards.length} erledigt` : `${pl.count} Einheiten · nächste: Einheit ${pl.count + 1}`) : 'Übungen nach dem Karteikarten-Prinzip – mit Fortschritt';
    root.innerHTML = `
      <div class="card exc" data-act="plan" style="border:2px solid var(--jack)"><div style="display:flex;gap:12px;align-items:center">
        <span class="exi" style="background:var(--jack)">▦</span><div style="flex:1"><b>Mein Trainingsplan</b><div class="muted">${esc(dueTxt)}</div></div><span>›</span></div></div>
      <div class="card exc" data-act="bogen" style="border:2px solid var(--blue)"><div style="display:flex;gap:12px;align-items:center">
        <span class="exi" style="background:var(--blue)">📋</span><div style="flex:1"><b>Trainingsbogen</b><div class="muted">${window.BouleBogen ? (BouleBogen.hasDraft() ? 'Offener Bogen – fortsetzen' : `Werte je Wurf eintragen · ${BouleBogen.count()} Bögen gespeichert`) : ''}</div></div><span>›</span></div></div>
      <div class="row" style="margin-bottom:10px"><button class="btn block" data-act="stats">📊 Auswertung je Spieler</button></div>
      ${CATS.filter(c => EX.some(e => e.cat === c.k && !e.plan)).map(c => `<h2 class="tcat">${c.label}</h2>` + EX.filter(e => e.cat === c.k && !e.plan).map(e => `
        <div class="card exc" data-ex="${e.id}"><div style="display:flex;gap:12px;align-items:center">
          <span class="exi ${c.k}">${c.icon}</span><div style="flex:1"><b>${esc(e.title)}</b><div class="muted">${esc(e.short)}</div></div><span>›</span></div></div>`).join('')).join('')}`;
  }

  function renderSetup() {
    const e = setupEx, quiz = e.mode === 'quiz';
    const pl = A.players().filter(p => p.active !== false).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const intro = `
      <div class="card" style="margin-top:10px"><h2>${esc(e.title)}</h2><p class="muted" style="margin:0 0 6px">${esc(e.short)}</p>
        <ul class="tips">${e.howto.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>
      ${e.tips ? `<div class="card"><h2>💡 Worauf achten</h2><ul class="tips">${e.tips.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}`;
    if (setupPlan) {
      const c = plans[setupPlan].cards[e.id];
      root.innerHTML = `<button class="btn" data-act="plan">← Mein Plan</button>${intro}
        <div class="note" style="border-color:var(--jack);background:#fdeee8"><b>Ziel heute:</b> mindestens ${c.target} % ${esc(METRIC[e.mode])} · Stufe ${c.stage} (${STAGE_TXT[c.stage]})${c.stage === 1 ? ` · Serie ${c.streak}/${plans[setupPlan].need}` : ''}</div>
        <button class="btn primary block" data-act="start">Übung starten (${esc(pname(setupPlan))})</button>`;
      return;
    }
    root.innerHTML = `
      <button class="btn" data-act="home">← Übungen</button>${intro}
      ${e.id === 'Q2' ? `<div class="card"><h2>Thema</h2><select class="f" id="qTheme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}" ${k === setupTheme ? 'selected' : ''}>${v} (${SIT.filter(x => x.th === k).length})</option>`).join('')}</select></div>` : ''}
      <div class="card"><h2>${quiz ? 'Wer löst die Aufgaben?' : 'Wer trainiert?'}</h2>
        <p class="muted" style="margin:0 0 6px">${quiz ? 'Ein Spieler oder Gast.' : 'Ein oder mehrere Spieler – die Reihenfolge der Auswahl ist die Wurfreihenfolge.'}</p>
        <ul class="plist">${(e.id === 'Q3' ? pl : [{ id: GAST, name: 'Gast (ohne Statistik)' }, ...pl]).map(p => {
          const i = setupSel.indexOf(p.id);
          return `<li data-sel="${p.id}" class="${i >= 0 ? 'sel' : ''}"><span class="av">${i >= 0 ? i + 1 : (p.id === GAST ? '?' : esc(p.name.slice(0, 2).toUpperCase()))}</span><span class="grow">${esc(p.name)}</span></li>`;
        }).join('')}</ul></div>
      ${e.id === 'Q3' && setupSel[0] ? (o => `<div class="card"><h2>Stand von ${esc(pname(setupSel[0]))}</h2><p class="muted" style="margin:0 0 6px">${o.round} Runden · ${o.firm} von ${SIT.length} sitzen · nächste Runde: ${o.due} fällig${o.cnt[0] ? `, ${o.cnt[0]} noch neu` : ''}</p>${quizStagesBar(o)}</div>`)(quizOverview(setupSel[0])) : ''}
      ${e.id === 'Q3' && !pl.length ? '<div class="note">Für die Wiederholung braucht es einen Spieler (Reiter Spieler) – Gast geht hier nicht.</div>' : ''}
      <button class="btn primary block" data-act="start" ${setupSel.length ? '' : 'disabled'}>Training starten</button>`;
    const qt = $('qTheme'); if (qt) qt.onchange = () => { setupTheme = qt.value; };
  }

  function startSession() {
    const e = setupEx, bl = e.id === 'Q3' ? quizRound(setupSel[0]) : e.make(setupTheme);
    const steps = [];
    bl.forEach((b, bi) => setupSel.forEach(p => steps.push({ b: bi, p, res: [] })));
    S = { id: uid(), ex: e.id, date: Date.now(), players: [...setupSel], blocks: bl, steps, cur: 0 };
    if (setupPlan) S.plan = { pid: setupPlan };
    saveS(); show('run');
  }

  function curStep() { return S.steps[S.cur]; }
  function renderRun() {
    const e = exById(S.ex), st = curStep(), b = S.blocks[st.b], outs = OUT[e.mode];
    const prog = `${S.cur + 1}/${S.steps.length}`;
    let body = '';
    if (e.mode === 'quiz') body = renderQuiz(b, st);
    else {
      const slots = Array.from({ length: b.n }, (_, i) => {
        const r = st.res[i]; const o = r && outs.find(x => x.k === r.k);
        return `<span class="slot ${o ? o.cls : ''}">${o ? (r.pos != null ? meters(r.pos) : r.mm != null ? cm(r.mm) : esc(o.label)) : i + 1}</span>`;
      }).join('');
      const task = b.task != null ? `<div class="note" style="border-color:var(--blue);background:#eef4fa"><b>${esc(PREC_TASKS[b.task].t)}</b><br>${esc(PREC_TASKS[b.task].setup)}<br><span style="display:block;margin-top:6px">💡 ${esc(PREC_TASKS[b.task].tip)}</span></div>` : '';
      const full = st.res.length >= b.n;
      const tipBox = e.tips ? `<details class="card tipbox"><summary>💡 Technik-Tipps</summary><ul class="tips">${e.tips.map(h => `<li>${esc(h)}</li>`).join('')}</ul></details>` : '';
      body = `${task}${tipBox}
        <div class="card"><div class="slots">${slots}</div>
          ${e.mode === 'cm' ? `<button class="btn primary block" data-act="measure" ${full ? 'disabled' : ''}>📷 ${b.n - st.res.length} Kugel(n) per Kamera messen</button>
            <button class="btn block" data-act="cmin" style="margin-top:8px" ${full ? 'disabled' : ''}>✏️ Abstand in cm eintippen</button>`
          : e.mode === 'jackline' ? `<p class="muted" style="margin:0 0 8px">Ziel: ${b.zone[0]}–${b.zone[1]} m · Wurf ${Math.min(st.res.length + 1, b.n)} von ${b.n}</p>
            <button class="btn primary block" data-act="jlphoto" ${full ? 'disabled' : ''}>📷 Lage per Foto messen</button>
            <button class="btn block" data-act="jlin" style="margin-top:8px" ${full ? 'disabled' : ''}>✏️ Weite in Metern eintippen</button>`
          : `<div class="obtns">${outs.map(o => `<button class="ob ${o.cls}" data-out="${o.k}" ${full ? 'disabled' : ''}>${esc(o.label)}${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</button>`).join('')}</div>
          ${e.mode === 'zones' ? `<button class="btn block" data-act="measure" style="margin-top:10px" ${full ? 'disabled' : ''}>📷 ${b.n - st.res.length} Kugel(n) per Kamera messen</button>` : ''}`}
        </div>`;
    }
    root.innerHTML = `
      <div class="runhead"><div><div class="muted">${esc(e.title)} · Schritt ${prog}</div>
        <div class="who">${esc(pname(st.p))}</div><div class="dist">${esc(b.label)}${e.mode !== 'quiz' ? ` · ${b.n} ${e.mode === 'zones' || e.mode === 'cm' ? 'Kugel(n) legen' : e.mode === 'jackline' ? 'Würfe' : 'Schuss'}` : ''}</div></div></div>
      <div class="pbar"><i style="width:${(S.cur / S.steps.length) * 100}%"></i></div>
      ${body}
      <div class="row" style="margin-top:6px">
        <button class="btn" data-act="undo">Rückgängig</button>
        <button class="btn" data-act="abort">Abbrechen</button>
        ${st.res.length >= b.n && S.cur < S.steps.length - 1 ? '<button class="btn primary" data-act="next">Weiter</button>' : ''}
        ${st.res.length >= b.n && S.cur === S.steps.length - 1 ? '<button class="btn accent" data-act="finish">Fertig</button>' : ''}
      </div>`;
  }

  function sitSvg(s) {
    // maßstäblich: Kugel 7,3 cm, Schweinchen 3 cm; Ausschnitt ca. ±60 cm um das Schweinchen
    const sc = 2.6, W = 320, H = 250, cx = W / 2, cy = 120;
    const P = ([x, y]) => [cx + x * sc, cy - y * sc];
    const ball = (p, fill, stroke) => { const [x, y] = P(p); return `<circle cx="${x}" cy="${y}" r="${3.65 * sc}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`; };
    const [jx, jy] = P([0, 0]);
    const ey = cy - 30 * sc;
    return `<svg viewBox="0 0 ${W} ${H}" class="sit">
      <rect width="${W}" height="${H}" rx="12" fill="#e8dcc1"/>
      ${s.edge ? `<rect x="0" y="0" width="${W}" height="${ey}" fill="#d6c7a6"/><line x1="0" x2="${W}" y1="${ey}" y2="${ey}" stroke="#7a5c2e" stroke-width="3" stroke-dasharray="8 6"/><text x="${W - 8}" y="${ey - 6}" text-anchor="end" font-size="11" fill="#7a5c2e">Auslinie (dahinter: Aus)</text>` : ''}
      ${s.ours.map(p => ball(p, '#2c5d8a', '#18344f')).join('')}
      ${s.theirs.map(p => ball(p, '#b44a35', '#6e2a1d')).join('')}
      <circle cx="${jx}" cy="${jy}" r="${1.5 * sc}" fill="#f2b705" stroke="#8a6500"/>
      <g font-size="12" fill="#2b2620"><circle cx="16" cy="${H - 50}" r="6" fill="#2c5d8a"/><text x="27" y="${H - 46}">Ihr · noch ${s.hand[0]} in der Hand</text>
      <circle cx="16" cy="${H - 32}" r="6" fill="#b44a35"/><text x="27" y="${H - 28}">Gegner · noch ${s.hand[1]}</text>
      <circle cx="16" cy="${H - 14}" r="4" fill="#f2b705"/><text x="27" y="${H - 10}">Schweinchen</text></g>
      <text x="${W - 10}" y="${H - 10}" text-anchor="end" font-size="11" fill="#6b6255">↓ Wurfkreis</text>
      ${s.score ? `<text x="${W - 10}" y="${s.edge ? ey + 18 : 20}" text-anchor="end" font-size="13" font-weight="700">Stand ${s.score}</text>` : ''}
    </svg>`;
  }
  function renderQuiz(b, st) {
    const s = b.sid ? sitById(b.sid) : SIT[b.sit], ans = st.res[0];
    if (!s) return '<div class="card muted">Diese Situation gibt es nicht mehr – bitte „Weiter“.</div>';
    const order = b.order || s.a.map((_, i) => i);
    const right = s.a.find(x => x[1]);
    return `<div class="card"><div class="muted" style="font-size:13px">${esc(THEMES[s.th] || '')}</div><h2>${esc(s.title)}</h2>${sitSvg(s)}<p style="margin:8px 0">${esc(s.q)}</p>
      <div class="obtns qa">${order.map(i => { const [t, ok] = s.a[i];
        const cls = ans ? (ok ? 'z1' : (ans.i === i ? 'z4' : '')) : '';
        return `<button class="ob ${cls}" data-quiz="${i}" ${ans ? 'disabled' : ''}>${esc(t)}</button>`;
      }).join('')}</div>
      ${ans ? `<div class="note" style="border-color:${ans.ok ? 'var(--ok)' : '#b44a35'};background:${ans.ok ? '#e3f1e7' : '#fde8e4'}"><b>${ans.ok ? 'Richtig.' : 'Nicht ganz.'}</b> ${esc(s.a[ans.i][2])}${ans.ok ? '' : `<br><br><b>Besser: ${esc(right[0])}.</b> ` + esc(right[2])}</div>` : ''}
      </div>`;
  }

  // Punkte/Ergebnisse auswerten
  function summarize(sess) {
    const e = exById(sess.ex), outs = OUT[e.mode] || [];
    const per = {};
    for (const st of sess.steps) {
      const o = per[st.p] || (per[st.p] = { n: 0, pts: 0, max: 0, counts: {}, mm: [], ok: 0 });
      for (const r of st.res) {
        o.n++;
        if (e.mode === 'quiz') { if (r.ok) o.ok++; continue; }
        const def = outs.find(x => x.k === r.k); o.pts += def ? def.pts : 0; o.max += Math.max(...outs.map(x => x.pts));
        o.counts[r.k] = (o.counts[r.k] || 0) + 1; if (r.mm != null) o.mm.push(r.mm);
      }
    }
    return per;
  }
  // Kennzahlen einer Einheit für einen Spieler: Ø-Abstand je Distanz (cm-Modus) bzw. Weiten je Zone (Sau werfen)
  function sessionDetail(sess, pid) {
    const out = {};
    for (const st of sess.steps.filter(x => x.p === pid)) {
      const b = sess.blocks[st.b], key = b.zone ? b.label : b.dist + ' m';
      const o = out[key] || (out[key] = { mm: [], pos: [], dev: [], inz: 0, n: 0 });
      for (const r of st.res) { o.n++; if (r.mm != null) o.mm.push(r.mm); if (r.pos != null) { o.pos.push(r.pos); o.dev.push(Math.abs(r.dev)); } if (r.k === 'in') o.inz++; }
    }
    return out;
  }
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const fmt1 = v => v.toLocaleString('de-DE', { maximumFractionDigits: 1 });
  function detailRows(sess, pid) {
    const e = exById(sess.ex), d = sessionDetail(sess, pid);
    if (e.mode === 'cm') return `<table class="st" style="margin-top:8px"><tr><th>Distanz</th><th class="r">Kugeln</th><th class="r">Ø Abstand</th></tr>${Object.entries(d).map(([k, o]) =>
      `<tr><td>${k}</td><td class="r">${o.mm.length}/${o.n}</td><td class="r"><b>${o.mm.length ? cm(avg(o.mm)) : '–'}</b></td></tr>`).join('')}</table>`;
    return `<table class="st" style="margin-top:8px"><tr><th>Zone</th><th class="r">in der Zone</th><th class="r">Ø Weite</th><th class="r">Ø Abw. Mitte</th></tr>${Object.entries(d).map(([k, o]) =>
      `<tr><td>${k}</td><td class="r"><b>${o.inz}/${o.n}</b></td><td class="r">${o.pos.length ? meters(avg(o.pos)) : '–'}</td><td class="r">${o.dev.length ? fmt1(avg(o.dev)) + ' cm' : '–'}</td></tr>`).join('')}</table>`;
  }
  let lastSummary = null;
  function renderSummary() {
    const sess = lastSummary; if (!sess) return show('home');
    const e = exById(sess.ex), outs = OUT[e.mode] || [], per = summarize(sess);
    root.innerHTML = `<div class="card"><h2>Ergebnis: ${esc(e.title)}</h2><p class="muted" style="margin:0">${new Date(sess.date).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}</p></div>
      ${sess.players.map(p => { const o = per[p] || { n: 0 };
        const main = e.mode === 'quiz' ? `${o.ok} von ${o.n} richtig` : e.mode === 'prec' ? `${o.pts} von ${o.max} Punkten` : `${o.pts} von ${o.max} Punkten (${o.max ? Math.round(100 * o.pts / o.max) : 0} %)`;
        return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:18px">${esc(pname(p))}</b><b>${main}</b></div>
          ${e.mode !== 'quiz' ? `<div class="chips" style="margin-top:8px">${outs.map(x => `<span class="ob ${x.cls}" style="padding:4px 10px;min-height:0;font-size:13px">${esc(x.label)}: ${o.counts[x.k] || 0}</span>`).join('')}</div>` : ''}
          ${e.mode === 'cm' || e.mode === 'jackline' ? detailRows(sess, p) : o.mm && o.mm.length ? `<div class="muted" style="margin-top:6px">Gemessen: Ø ${cm(o.mm.reduce((a, b) => a + b, 0) / o.mm.length)} über ${o.mm.length} Kugeln</div>` : ''}</div>`; }).join('')}
      ${sess.plan && planMsg ? planBox(planMsg) : ''}
      ${sess.ex === 'Q3' && quizMsg ? `<div class="card"><h2>Wiederholung · Runde ${quizMsg.round}</h2>
        <p style="margin:0 0 8px">${quizMsg.up} Frage(n) eine Stufe höher${quizMsg.down ? `, ${quizMsg.down} zurück auf Stufe 1` : ''}. <b>${quizMsg.firm} von ${SIT.length}</b> Situationen sitzen (Stufe 4+).</p>
        ${quizStagesBar(quizMsg)}<p class="muted" style="margin:8px 0 0">Nächste Runde: ${quizMsg.due} Frage(n) fällig.</p></div>` : ''}
      <div class="row">${sess.plan ? '<button class="btn primary" data-act="plan">Zurück zum Plan</button>' : '<button class="btn primary" data-act="again">Nochmal</button><button class="btn" data-act="home">Übungen</button>'}</div>`;
  }
  function planBox(m) {
    const up = m.after > m.before, down = m.after < m.before;
    const stageTxt = m.extra ? 'Vorgezogene Übung – zählt für den Fortschritt, nicht für die Stufe.'
      : up ? `Stufe ${m.before} → <b>${m.after}</b> (${STAGE_TXT[m.after]}): kommt jetzt nur noch jede ${IV[m.after]}. Einheit.`
      : down ? `Stufe ${m.before} → <b>${m.after}</b>: wird wieder öfter geübt (jede ${IV[m.after] === 1 ? '' : IV[m.after] + '. '}Einheit).`
      : m.after === 1 ? `Stufe 1 · Serie ${m.streak}/${m.need} – ${m.pass ? 'weiter so, noch ' + (m.need - m.streak) + '× bis Stufe 2.' : 'Serie beginnt neu.'}`
      : `Stufe ${m.after} bleibt (Höchststufe).`;
    return `<div class="card" style="border:2px solid ${m.pass ? 'var(--ok)' : '#b44a35'}"><h2>${m.pass ? '✓ Ziel erreicht' : '✗ Ziel noch nicht erreicht'}</h2>
      <div class="kpis"><div class="kpi"><b>${m.v} %</b><span>${esc(m.metric)}</span></div><div class="kpi"><b>${m.target} %</b><span>Ziel</span></div><div class="kpi"><b>${m.after}</b><span>Stufe</span></div></div>
      <p style="margin:10px 0 0">${stageTxt}</p>${m.msgs.map(x => `<div class="note" style="border-color:var(--ok);background:#e3f1e7">🔓 ${esc(x)}</div>`).join('')}</div>`;
  }

  /* ---------- Trainingsplan: Ansichten ---------- */
  const pips = st => `<span class="pips">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= st ? 'on' : ''}"></i>`).join('')}</span>`;
  function spark(hist, target, w = 96, h = 28) { // letzte Ergebnisse als Balken, Ziel als gestrichelte Linie
    const hs = hist.slice(-8); if (!hs.length) return '';
    const bw = w / 8, y = v => h - 2 - (h - 4) * v / 100;
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${hs.map((x, i) =>
      `<rect x="${i * bw + 1}" y="${y(x.v)}" width="${bw - 2}" height="${Math.max(1, h - 2 - y(x.v))}" rx="1.5" fill="${x.extra ? 'var(--steel)' : x.pass ? 'var(--ok)' : '#b44a35'}"/>`).join('')}
      <line x1="0" x2="${w}" y1="${y(target)}" y2="${y(target)}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 2"/></svg>`;
  }
  function trend(pl, b) { // erste 3 vs. letzte 3 Ergebnisse je Bereich (ohne Schweinchen)
    const all = PLAN_EX.filter(d => d.cat === b).flatMap(d => pl.cards[d.id].hist).sort((a, c) => a.date - c.date);
    if (all.length < 4) return null;
    const avg = a => Math.round(a.reduce((s, x) => s + x.v, 0) / a.length);
    return [avg(all.slice(0, 3)), avg(all.slice(-3))];
  }
  function renderPlan() {
    const ps = A.players().filter(p => p.active !== false).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    if (!ps.length) { root.innerHTML = `<button class="btn" data-act="home">← Übungen</button><div class="card" style="margin-top:10px"><h2>Mein Trainingsplan</h2><p>Lege dich zuerst im Reiter <b>Spieler</b> an – der Plan gehört zu einem Spieler, damit Ergebnisse und Statistik zusammenpassen.</p></div>`; return; }
    if (!planP || !ps.some(p => p.id === planP)) { planP = (ps.find(p => plans[p.id]) || ps[0]).id; A.LS.set('planP', planP); }
    const pl = plans[planP];
    const head = `<button class="btn" data-act="home">← Übungen</button>
      <div class="filters" style="margin-top:10px"><select class="f" id="planSel">${ps.map(p => `<option value="${p.id}" ${p.id === planP ? 'selected' : ''}>Plan von ${esc(p.name)}${plans[p.id] ? '' : ' (neu)'}</option>`).join('')}</select></div>`;
    if (!pl) {
      root.innerHTML = head + `<div class="card"><h2>Trainingsplan anlegen</h2>
        <p style="margin-top:0">Der Plan stellt jede Einheit ${4} Übungen zusammen – 75 % Legen, 25 % Schießen. Was du sicher kannst, rückt nach hinten und kommt nur noch in größeren Abständen wieder:</p>
        <table class="st"><tr><th>Stufe</th><th>kommt dran</th><th>weiter, wenn …</th></tr>
          <tr><td>1 Lernen</td><td>jede Einheit</td><td>Ziel 2× in Folge</td></tr><tr><td>2 Festigen</td><td>jede 2. Einheit</td><td>Ziel erreicht</td></tr>
          <tr><td>3 Festigen</td><td>jede 4. Einheit</td><td>Ziel erreicht</td></tr><tr><td>4 Gekonnt</td><td>jede 8. Einheit</td><td>Ziel erreicht</td></tr><tr><td>5 Gekonnt</td><td>jede 16. Einheit</td><td>–</td></tr></table>
        <p class="muted">Ziel verfehlt → eine Stufe zurück. Neue Übungen (7 m, 8 m, Schießen 7 m …) werden freigeschaltet, sobald die leichtere Stufe 2 erreicht. Alles ist später unter „Einstellungen“ änderbar.</p>
        <button class="btn primary block" data-act="pnew">Plan anlegen</button></div>`;
    } else {
      if (!pl.day) { pl.day = buildDay(pl); saveP(); }
      const day = pl.day, doneN = Object.keys(day.done).length;
      const tl = trend(pl, 'legen'), ts = trend(pl, 'schiessen');
      const open = PLAN_EX.filter(d => pl.cards[d.id].open), firm = open.filter(d => pl.cards[d.id].stage >= 4).length;
      const today = day.cards.map(id => { const d = exById(id), c = pl.cards[id], r = day.done[id];
        return `<div class="card exc pday ${r ? 'done' : ''}" ${r ? '' : `data-pstart="${id}"`}><div style="display:flex;gap:12px;align-items:center">
          <span class="exi ${d.cat}">${r ? (r.pass ? '✓' : '✗') : CATS.find(x => x.k === d.cat).icon}</span>
          <div style="flex:1;min-width:0"><b>${esc(d.title)}</b>${day.extra.includes(id) ? ' <span class="tag">vorgezogen</span>' : ''}
            <div class="muted">${r ? `${r.v} % ${esc(METRIC[d.mode])} · Ziel ${c.target} %` : `Ziel ≥ ${c.target} % ${esc(METRIC[d.mode])} · ${esc(d.short)}`}</div></div>
          ${r ? '' : '<span>›</span>'}</div></div>`; }).join('');
      const list = CATS.filter(c => PLAN_EX.some(d => d.cat === c.k)).map(c => `<h2 class="tcat">${c.label}</h2>` + PLAN_EX.filter(d => d.cat === c.k).map(d => {
        const cc = pl.cards[d.id], last = cc.hist[cc.hist.length - 1], nIn = dueIn(cc, day.n);
        if (!cc.open) return `<div class="card prow locked"><b>${esc(d.title)}</b><div class="muted">🔒 frei ab Stufe 2 in „${esc(exById(d.pre).title)}“</div></div>`;
        return `<div class="card exc prow" data-pcard="${d.id}"><div style="display:flex;gap:10px;align-items:center">
          <div style="flex:1;min-width:0"><b>${esc(d.title)}</b> ${pips(cc.stage)}
            <div class="muted">${last ? `zuletzt ${last.v} % · ` : ''}Ziel ${cc.target} % · ${nIn ? `wieder in ${nIn} Einh.` : 'fällig'}</div></div>${spark(cc.hist, cc.target)}<span>›</span></div></div>`; }).join('')).join('');
      root.innerHTML = head + `
        <div class="card"><div class="kpis"><div class="kpi"><b>${pl.count}</b><span>Einheiten</span></div><div class="kpi"><b>${firm}/${open.length}</b><span>gekonnt (Stufe 4+)</span></div><div class="kpi"><b>${open.length}/${PLAN_EX.length}</b><span>freigeschaltet</span></div></div>
          ${tl || ts ? `<p class="muted" style="margin:10px 0 0">${tl ? `Legen ≤ 30 cm: Start ${tl[0]} % → zuletzt <b>${tl[1]} %</b>` : ''}${tl && ts ? '<br>' : ''}${ts ? `Schießen Treffer: Start ${ts[0]} % → zuletzt <b>${ts[1]} %</b>` : ''}</p>` : ''}</div>
        <h2 class="tcat">Heute · Einheit ${day.n}</h2>
        <div class="seg" id="pGround">${Object.entries(GROUND).map(([k, v]) => `<button data-ground="${k}" class="${day.ground === k ? 'on' : ''}">Boden ${v}</button>`).join('')}</div>
        ${today || '<div class="card muted">Keine Übung freigeschaltet.</div>'}
        <button class="btn ${doneN === day.cards.length ? 'accent' : ''} block" data-act="pclose" ${doneN ? '' : 'disabled'}>Einheit ${day.n} abschließen${doneN < day.cards.length ? ` (${doneN}/${day.cards.length} erledigt)` : ''}</button>
        <p class="muted" style="margin:6px 2px 0">Nicht erledigte Übungen bleiben fällig und kommen nächstes Mal zuerst.</p>
        ${list}
        <details class="card"><summary><b>⚙️ Einstellungen des Plans</b></summary>
          <label class="f">Anteil Legen (Rest Schießen)</label><div class="seg">${[50, 60, 75, 90].map(v => `<button data-pset="ratio:${v}" class="${pl.ratio === v ? 'on' : ''}">${v} %</button>`).join('')}</div>
          <label class="f">Übungen je Einheit</label><div class="seg">${[2, 3, 4, 5].map(v => `<button data-pset="per:${v}" class="${pl.per === v ? 'on' : ''}">${v}</button>`).join('')}</div>
          <label class="f">Stufe 1 → 2 nach … Einheiten in Folge mit Ziel</label><div class="seg">${[1, 2, 3].map(v => `<button data-pset="need:${v}" class="${pl.need === v ? 'on' : ''}">${v}×</button>`).join('')}</div>
          <p class="muted">Änderungen wirken ab der nächsten Einheit. ${doneN ? '' : '<button class="btn" data-act="prebuild" style="margin-top:6px">Heutige Auswahl neu zusammenstellen</button>'}</p>
          <button class="btn block" data-act="pdel" style="margin-top:10px;color:#b44a35">Plan löschen</button></details>`;
    }
    const sel = $('planSel'); if (sel) sel.onchange = () => { planP = sel.value; A.LS.set('planP', planP); renderPlan(); };
  }
  function renderPlanCard() {
    const pl = plans[planP], d = exById(planCard); if (!pl || !d) return show('plan');
    const c = pl.cards[d.id], hs = [...c.hist].reverse();
    const W = 320, H = 140, n = Math.min(c.hist.length, 20), hh = c.hist.slice(-20), bw = n ? (W - 30) / n : 0, y = v => H - 18 - (H - 28) * v / 100;
    const chart = n ? `<svg viewBox="0 0 ${W} ${H}" class="pchart" role="img" aria-label="Verlauf ${esc(d.title)}">
      ${[0, 50, 100].map(v => `<text x="0" y="${y(v) + 4}" font-size="10" fill="var(--ink-2)">${v}</text><line x1="24" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--sand-2)"/>`).join('')}
      ${hh.map((x, i) => `<rect x="${30 + i * bw + 1}" y="${y(x.v)}" width="${Math.max(2, bw - 2)}" height="${Math.max(1, y(0) - y(x.v))}" rx="2" fill="${x.extra ? 'var(--steel)' : x.pass ? 'var(--ok)' : '#b44a35'}"/>`).join('')}
      <line x1="24" x2="${W}" y1="${y(c.target)}" y2="${y(c.target)}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${W}" y="${y(c.target) - 4}" text-anchor="end" font-size="10" fill="var(--ink)">Ziel ${c.target} %</text>
      <text x="30" y="${H - 3}" font-size="10" fill="var(--ink-2)">Einheit ${hh[0].n}</text><text x="${W}" y="${H - 3}" text-anchor="end" font-size="10" fill="var(--ink-2)">Einheit ${hh[n - 1].n}</text></svg>` : '<p class="muted">Noch keine Ergebnisse.</p>';
    const nextN = pl.day ? pl.day.n : pl.count + 1;
    root.innerHTML = `<button class="btn" data-act="plan">← Mein Plan</button>
      <div class="card" style="margin-top:10px"><h2>${esc(d.title)} ${pips(c.stage)}</h2>
        <p class="muted" style="margin:0 0 8px">Stufe ${c.stage} · ${STAGE_TXT[c.stage]} · kommt jede ${IV[c.stage] === 1 ? '' : IV[c.stage] + '. '}Einheit · ${dueIn(c, nextN) ? `wieder in ${dueIn(c, nextN)} Einheit(en)` : 'fällig'}${c.stage === 1 ? ` · Serie ${c.streak}/${pl.need}` : ''}</p>
        ${chart}
        <p class="muted" style="margin:6px 0 0">Grün = Ziel erreicht, rot = verfehlt, grau = vorgezogen. Gestrichelt: aktuelles Ziel.</p></div>
      <div class="card"><h2>Ziel</h2><div style="display:flex;align-items:center;gap:10px"><button class="btn" data-ptarget="-5">−5</button><b style="flex:1;text-align:center;font-size:20px">${c.target} % ${esc(METRIC[d.mode])}</b><button class="btn" data-ptarget="5">+5</button></div>
        ${c.stage >= 4 ? '<div class="note" style="border-color:var(--ok);background:#e3f1e7">Diese Übung sitzt. Vorschlag: Ziel um 5 % anheben – die Karte startet dann wieder in Stufe 2.</div>' : ''}
        <button class="btn block" data-act="preset" style="margin-top:8px">Zurück auf Stufe 1 setzen</button></div>
      <div class="card"><h2>Verlauf</h2>${hs.length ? `<table class="st"><tr><th>Einheit</th><th>Datum</th><th>Boden</th><th class="r">Ergebnis</th></tr>${hs.map(x => `<tr><td>${x.n}${x.extra ? ' <span class="tag">vorgez.</span>' : ''}</td><td>${new Date(x.date).toLocaleDateString('de-DE')}</td><td>${esc(GROUND[x.ground] || '')}</td><td class="r"><b style="color:${x.extra ? 'var(--ink-2)' : x.pass ? 'var(--ok)' : '#b44a35'}">${x.v} %</b> <span class="muted">/ ${x.t} %</span></td></tr>`).join('')}</table>` : '<p class="muted">Noch nicht geübt.</p>'}</div>`;
  }


  /* ---------- Sau werfen: Lage zur Linie aus einem Foto ----------
   * Foto von oben mit Schweinchen und einer der Linien (6/7/8 m). Schweinchen antippen → Farbfläche um den
   * Tipp-Punkt wird gesucht (Mitte + Größe). Maßstab über den Schweinchen-Durchmesser (⚙️, Standard 30 mm).
   * Zwei Punkte auf der Linie antippen → senkrechter Abstand der Schweinchenmitte zur Linie.
   */
  let JL = null;
  function jlOpen() {
    let f = $('jlFile');
    if (!f) { f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.capture = 'environment'; f.id = 'jlFile'; f.className = 'hide'; document.body.appendChild(f);
      f.addEventListener('change', () => { const file = f.files[0]; f.value = ''; if (file) jlLoad(file); }); }
    f.click();
  }
  function jlLoad(file) {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
      const st = curStep(), b = S.blocks[st.b];
      JL = { c, data: ctx.getImageData(0, 0, c.width, c.height).data, jack: null, pts: [], line: null, side: null, zone: b.zone, msg: '' };
      show('jl');
    };
    img.onerror = () => alert('Foto konnte nicht gelesen werden.');
    img.src = URL.createObjectURL(file);
  }
  // Farbfläche um den Tipp-Punkt (Schweinchen ist farbig bzw. hebt sich vom Boden ab)
  function jlFindJack(x0, y0) {
    const { c, data } = JL, W = c.width, H = c.height, R = Math.min(W, H) * 0.12;
    x0 = Math.round(x0); y0 = Math.round(y0);
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const p = (y * W + x) * 4; sr += data[p]; sg += data[p + 1]; sb += data[p + 2]; n++; }
    sr /= n; sg /= n; sb /= n;
    const seen = new Uint8Array(W * H), q = [y0 * W + x0]; seen[q[0]] = 1;
    let area = 0, cx = 0, cy = 0, minx = x0, maxx = x0, miny = y0, maxy = y0;
    while (q.length && area < 200000) {
      const i = q.pop(), x = i % W, y = (i / W) | 0; area++; cx += x; cy += y;
      if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (seen[j]) continue; seen[j] = 1;
        if (Math.hypot(nx - x0, ny - y0) > R) continue;
        const p = j * 4, d = Math.hypot(data[p] - sr, data[p + 1] - sg, data[p + 2] - sb);
        if (d < 60) q.push(j);
      }
    }
    const bw = maxx - minx + 1, bh = maxy - miny + 1, asp = bw / bh;
    if (area < 30 || asp < 0.6 || asp > 1.6 || area > Math.PI * R * R * 0.8) return null;
    return { x: cx / area, y: cy / area, r: (bw + bh) / 4 };
  }
  function jlCalc() {
    const { jack, pts, line, side } = JL;
    if (!jack || pts.length < 2 || line == null || !side) return null;
    const [a, b] = pts, L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 5) return null;
    const dpx = Math.abs((b.x - a.x) * (a.y - jack.y) - (a.x - jack.x) * (b.y - a.y)) / L;
    const mmPerPx = (A.settings().jack / 2) / jack.r, dcm = dpx * mmPerPx / 10;
    return { dcm, ...jlResult(line * 100 + (side === 'hinter' ? dcm : -dcm), JL.zone) };
  }
  function renderJL() {
    if (!JL || !S) return show(S ? 'run' : 'home');
    const st = curStep(), res = jlCalc();
    const step = !JL.jack ? 1 : JL.pts.length < 2 ? 2 : 3;
    const hint = step === 1 ? 'Tippe auf das <b>Schweinchen</b>.' : step === 2 ? `Tippe <b>${2 - JL.pts.length} Punkt(e) auf der Linie</b> – möglichst weit auseinander.` : 'Linie und Seite wählen.';
    root.innerHTML = `<div class="runhead"><div><div class="muted">Sau werfen · ${esc(pname(st.p))} · Ziel ${JL.zone[0]}–${JL.zone[1]} m</div><div class="dist">Lage aus dem Foto</div></div></div>
      <p style="margin:8px 2px;min-height:4.4em">${hint}${JL.msg ? ` <span style="color:#b44a35">${esc(JL.msg)}</span>` : ''}</p>
      <div class="canvaswrap"><canvas id="jlCv"></canvas></div>
      <div class="card" style="margin-top:10px">
        <label class="f">Welche Linie ist im Bild?</label>
        <div class="seg">${[6, 7, 8].map(m => `<button data-jlline="${m}" class="${JL.line === m ? 'on' : ''}">${m} m</button>`).join('')}</div>
        <label class="f">Wo liegt das Schweinchen?</label>
        <div class="seg"><button data-jlside="vor" class="${JL.side === 'vor' ? 'on' : ''}">vor der Linie (Kreisseite)</button><button data-jlside="hinter" class="${JL.side === 'hinter' ? 'on' : ''}">dahinter</button></div>
        ${res ? `<div class="note" style="border-color:${res.k === 'in' ? 'var(--ok)' : '#b44a35'};background:${res.k === 'in' ? '#e3f1e7' : '#fde8e4'}">
          <b>Weite ${meters(res.pos)}</b> · ${res.k === 'in' ? 'in der Zone' : res.k === 'kurz' ? 'zu kurz' : 'zu lang'}<br>
          ${res.dcm.toLocaleString('de-DE', { maximumFractionDigits: 1 })} cm ${JL.side === 'vor' ? 'vor' : 'hinter'} der ${JL.line}-m-Linie · Abweichung von der Zonenmitte ${res.dev > 0 ? '+' : ''}${res.dev.toLocaleString('de-DE', { maximumFractionDigits: 1 })} cm</div>` : ''}
        <p class="muted" style="font-size:13px;margin:6px 0 0">Genauigkeit etwa ±1–2 cm. Maßstab über den Schweinchen-Durchmesser (${A.settings().jack} mm, ⚙️).</p>
      </div>
      <div class="row"><button class="btn" data-act="jlreset">Neu antippen</button><button class="btn" data-act="jlcancel">Abbrechen</button>
        <button class="btn accent" data-act="jlok" ${res ? '' : 'disabled'}>Übernehmen</button></div>`;
    jlDraw();
  }
  function jlDraw() {
    const cv = $('jlCv'); if (!cv) return;
    const c = JL.c, W = cv.parentElement.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1), sc = W / c.width;
    cv.width = Math.round(W * dpr); cv.height = Math.round(c.height * sc * dpr);
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0); ctx.drawImage(c, 0, 0);
    const lw = 3 / sc;
    if (JL.pts.length) {
      ctx.fillStyle = '#2c5d8a'; JL.pts.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 6 / sc, 0, 7); ctx.fill(); });
      if (JL.pts.length === 2) { // Linie über das ganze Bild verlängern
        const [a, b] = JL.pts, dx = b.x - a.x, dy = b.y - a.y, k = 4000;
        ctx.strokeStyle = '#2c5d8a'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a.x - dx * k, a.y - dy * k); ctx.lineTo(a.x + dx * k, a.y + dy * k); ctx.stroke();
        if (JL.jack) { // Lot vom Schweinchen auf die Linie
          const t = ((JL.jack.x - a.x) * dx + (JL.jack.y - a.y) * dy) / (dx * dx + dy * dy);
          ctx.setLineDash([6 / sc, 4 / sc]); ctx.strokeStyle = '#e0552b'; ctx.beginPath(); ctx.moveTo(JL.jack.x, JL.jack.y); ctx.lineTo(a.x + t * dx, a.y + t * dy); ctx.stroke(); ctx.setLineDash([]);
        }
      }
    }
    if (JL.jack) { ctx.strokeStyle = '#e0552b'; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(JL.jack.x, JL.jack.y, JL.jack.r * 1.5, 0, 7); ctx.stroke(); }
    cv.onclick = ev => {
      const rect = cv.getBoundingClientRect(), x = (ev.clientX - rect.left) / rect.width * c.width, y = (ev.clientY - rect.top) / rect.height * c.height;
      JL.msg = '';
      if (!JL.jack) { const j = jlFindJack(x, y); if (j) JL.jack = j; else JL.msg = 'Schweinchen nicht erkannt – genauer auf die Mitte tippen oder näher heran fotografieren.'; }
      else if (JL.pts.length < 2) JL.pts.push({ x, y });
      renderJL();
    };
  }

  /* ---------- Auswertung je Spieler ---------- */
  function playerTrainings(pid) { return trainings.filter(t => t.players.includes(pid)).sort((a, b) => a.date - b.date); }
  function statsFor(pid, cat) {
    const list = playerTrainings(pid).filter(t => exById(t.ex)?.cat === cat);
    const byDist = {}, sessions = [];
    let qn = 0, qok = 0;
    for (const t of list) {
      const e = exById(t.ex); let sp = 0, sm = 0, sn = 0;
      for (const st of t.steps.filter(s => s.p === pid)) {
        const b = t.blocks[st.b];
        for (const r of st.res) {
          if (e.mode === 'quiz') { qn++; if (r.ok) qok++; continue; }
          const key = cat === 'praezision' ? `A${b.task + 1}` : b.zone ? b.label : (b.dist + ' m');
          const d = byDist[key] || (byDist[key] = { n: 0, good: 0, top: 0, mm: [], pts: 0, dev: [], pos: [] });
          d.n++;
          if (e.mode === 'jackline') { if (r.k === 'in') d.good++; if (r.pos != null) { d.pos.push(r.pos); d.dev.push(Math.abs(r.dev)); } }
          else if (e.mode === 'zones' || e.mode === 'cm') { if (r.k === 'z10' || r.k === 'z30') d.good++; if (r.k === 'z10') d.top++; if (r.mm != null) d.mm.push(r.mm); }
          else if (e.mode === 'prec') { const pts = PREC.find(x => x.k === r.k).pts; d.pts += pts; if (pts >= 3) d.good++; }
          else { if (r.k !== 'fehl') d.good++; if (r.k === 'carreau' || r.k === 'sauber') d.top++; }
          { const outs = OUT[e.mode], def = outs.find(x => x.k === r.k); sp += def ? def.pts : 0; sm += Math.max(...outs.map(x => x.pts)); }
          sn++;
        }
      }
      sessions.push({ t, e, sp, sm, sn });
    }
    return { list, byDist, sessions, qn, qok };
  }

  /* ---------- Verlauf je Übung ----------
   * Je Einheit ein Punkt. Kennzahl je Übung: Legen mit Messung = Ø-Abstand je Distanz (cm, weniger ist besser),
   * Sau werfen = Ø-Abweichung von der Zonenmitte (cm) und Treffer in der Zone, sonst Punkte in %, Quiz = % richtig.
   */
  let statEx = null;
  const SERIES_COL = ['#2c5d8a', '#2f9e5b', '#e0552b', '#b7791f', '#7a4fa0'];
  function seriesFor(pid, exId) {
    const e = exById(exId), list = playerTrainings(pid).filter(t => t.ex === exId);
    const dates = list.map(t => t.date);
    if (e.mode === 'cm') {
      const keys = [...new Set(list.flatMap(t => Object.keys(sessionDetail(t, pid))))].sort((a, b) => parseFloat(a) - parseFloat(b));
      return { dates, unit: 'cm', lower: true, title: 'Ø Abstand zum Schweinchen je Distanz', series: keys.map(k => ({ name: k,
        v: list.map(t => { const o = sessionDetail(t, pid)[k]; return o && o.mm.length ? avg(o.mm) / 10 : null; }) })) };
    }
    if (e.mode === 'jackline') return { dates, unit: 'cm', lower: true, title: 'Ø Abweichung von der Zonenmitte', note: list.map(t => { const d = Object.values(sessionDetail(t, pid)); return `${d.reduce((a, o) => a + o.inz, 0)}/${d.reduce((a, o) => a + o.n, 0)}`; }),
      series: [{ name: 'Ø Abweichung', v: list.map(t => { const d = Object.values(sessionDetail(t, pid)).flatMap(o => o.dev); return d.length ? avg(d) : null; }) }] };
    const vals = list.map(t => { const res = t.steps.filter(x => x.p === pid).flatMap(x => x.res); if (!res.length) return null;
      if (e.mode === 'quiz') return 100 * res.filter(r => r.ok).length / res.length;
      const outs = OUT[e.mode], mx = Math.max(...outs.map(o => o.pts));
      return 100 * res.reduce((a, r) => a + ((outs.find(o => o.k === r.k) || {}).pts || 0), 0) / (mx * res.length); });
    return { dates, unit: '%', lower: false, title: e.mode === 'quiz' ? 'Anteil richtig' : 'Punkte in % der Höchstpunktzahl', series: [{ name: e.title, v: vals }] };
  }
  function lineChart(d) {
    const n = d.dates.length; if (!n) return '<p class="muted">Noch keine Einheiten.</p>';
    const all = d.series.flatMap(x => x.v).filter(v => v != null); if (!all.length) return '<p class="muted">Noch keine Messwerte.</p>';
    const W = 320, H = 170, L = 34, R = 8, T = 10, B = 24;
    let lo = d.unit === '%' ? 0 : 0, hi = d.unit === '%' ? 100 : Math.max(10, Math.ceil(Math.max(...all) / 10) * 10);
    const x = i => n === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const grid = [0, 0.5, 1].map(f => lo + (hi - lo) * f);
    const paths = d.series.map((sr, si) => { const col = SERIES_COL[si % SERIES_COL.length];
      const pts = sr.v.map((v, i) => v == null ? null : [x(i), y(v)]);
      let path = '', pen = false; pts.forEach(p => { if (!p) { pen = false; return; } path += (pen ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' '; pen = true; });
      return `<path d="${path}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>` + pts.map(p => p ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="${col}"/>` : '').join(''); }).join('');
    const dl = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
    return `<svg viewBox="0 0 ${W} ${H}" class="pchart" role="img" aria-label="${esc(d.title)}">
      ${grid.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--sand-2)"/><text x="${L - 4}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="var(--ink-2)">${Math.round(v)}</text>`).join('')}
      ${paths}
      <text x="${x(0)}" y="${H - 6}" font-size="10" fill="var(--ink-2)" text-anchor="${n === 1 ? 'middle' : 'start'}">${dl(d.dates[0])}</text>
      ${n > 1 ? `<text x="${x(n - 1)}" y="${H - 6}" font-size="10" fill="var(--ink-2)" text-anchor="end">${dl(d.dates[n - 1])}</text>` : ''}
    </svg>
    ${d.series.length > 1 ? `<div class="chips" style="margin-top:4px">${d.series.map((sr, i) => `<span class="tag"><i class="dot" style="background:${SERIES_COL[i % SERIES_COL.length]}"></i>${esc(sr.name)}</span>`).join('')}</div>` : ''}
    <p class="muted" style="margin:6px 0 0;font-size:13px">${esc(d.title)} in ${d.unit} · ${d.lower ? 'weniger ist besser' : 'mehr ist besser'} · ${n} Einheit(en)</p>`;
  }
  function verlaufCard(pid, sessions) {
    const exs = [...new Set(sessions.map(x => x.e.id))];
    if (!exs.length) return '';
    if (!exs.includes(statEx)) statEx = sessions[sessions.length - 1].e.id;
    const d = seriesFor(pid, statEx), last = d.dates.length - 1;
    const tbl = last >= 0 ? `<table class="st" style="margin-top:8px"><tr><th>Datum</th>${d.series.map(sr => `<th class="r">${esc(d.series.length > 1 ? sr.name : (d.unit === '%' ? 'Ergebnis' : 'Ø Abw.'))}${d.unit === 'cm' ? '<br><span style="font-weight:400">cm</span>' : ''}</th>`).join('')}${d.note ? '<th class="r">in Zone</th>' : ''}</tr>
      ${d.dates.map((t, i) => ({ t, i })).slice(-6).reverse().map(({ t, i }) => `<tr><td>${new Date(t).toLocaleDateString('de-DE')}</td>${d.series.map(sr => `<td class="r">${sr.v[i] == null ? '–' : fmt1(sr.v[i]) + (d.unit === '%' ? ' %' : '')}</td>`).join('')}${d.note ? `<td class="r">${d.note[i]}</td>` : ''}</tr>`).join('')}</table>` : '';
    return `<div class="card"><h2>📈 Verlauf</h2>
      <select class="f" id="tsEx" style="margin-bottom:8px">${exs.map(id => `<option value="${id}" ${id === statEx ? 'selected' : ''}>${esc(exById(id).title)}</option>`).join('')}</select>
      ${lineChart(d)}${tbl}</div>`;
  }

  function renderStats() {
    const pl = A.players().sort((a, b) => a.name.localeCompare(b.name, 'de')).filter(p => playerTrainings(p.id).length);
    if (!statP && pl.length) statP = pl[0].id;
    let s = statP ? statsFor(statP, statCat) : null;
    if (s && !s.list.length) { const last = playerTrainings(statP).slice(-1)[0], c = last && exById(last.ex); if (c && c.cat !== statCat) { statCat = c.cat; s = statsFor(statP, statCat); } }
    const pc = (a, b) => b ? Math.round(100 * a / b) + ' %' : '–';
    const keys = s ? Object.keys(s.byDist).sort((a, b) => parseFloat(a.replace(/^\D+/, '')) - parseFloat(b.replace(/^\D+/, ''))) : [];
    let table = '';
    if (s && statCat === 'legen') table = `<tr><th>Distanz</th><th class="r">Kugeln</th><th class="r">≤ 10 cm</th><th class="r">≤ 30 cm</th><th class="r">Ø gemessen</th></tr>` +
      keys.map(k => { const d = s.byDist[k]; return `<tr><td>${k}</td><td class="r">${d.n}</td><td class="r">${pc(d.top, d.n)}</td><td class="r"><b>${pc(d.good, d.n)}</b></td><td class="r">${d.mm.length ? cm(d.mm.reduce((a, b) => a + b, 0) / d.mm.length) : '–'}</td></tr>`; }).join('');
    if (s && statCat === 'schiessen') table = `<tr><th>Distanz</th><th class="r">Schüsse</th><th class="r">Treffer</th><th class="r">Carreau/sauber</th></tr>` +
      keys.map(k => { const d = s.byDist[k]; return `<tr><td>${k}</td><td class="r">${d.n}</td><td class="r"><b>${pc(d.good, d.n)}</b></td><td class="r">${pc(d.top, d.n)}</td></tr>`; }).join('');
    if (s && statCat === 'praezision') table = `<tr><th>Aufgabe</th><th class="r">Schüsse</th><th class="r">Ø Punkte</th><th class="r">3 oder 5</th></tr>` +
      keys.map(k => { const d = s.byDist[k]; return `<tr><td>${k}</td><td class="r">${d.n}</td><td class="r"><b>${(d.pts / d.n).toFixed(1).replace('.', ',')}</b></td><td class="r">${pc(d.good, d.n)}</td></tr>`; }).join('');
    if (s && statCat === 'schweinchen') table = `<tr><th>Ziel</th><th class="r">Würfe</th><th class="r">getroffen</th><th class="r">Ø Weite</th><th class="r">Ø Abw.</th></tr>` +
      keys.map(k => { const d = s.byDist[k]; return `<tr><td>${k}</td><td class="r">${d.n}</td><td class="r"><b>${pc(d.good, d.n)}</b></td><td class="r">${d.pos.length ? meters(avg(d.pos)) : '–'}</td><td class="r">${d.dev.length ? fmt1(avg(d.dev)) + ' cm' : '–'}</td></tr>`; }).join('');
    const prec = s && statCat === 'praezision' ? s.sessions.filter(x => x.e.id === 'P1' && x.sn === 20) : [];
    const recent = s ? s.sessions.slice(-8).reverse() : [];
    root.innerHTML = `<button class="btn" data-act="home">← Übungen</button>
      ${pl.length ? `<div class="filters" style="margin-top:10px">
        <select class="f" id="tsP">${pl.map(p => `<option value="${p.id}" ${p.id === statP ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
        <select class="f" id="tsC">${CATS.map(c => `<option value="${c.k}" ${c.k === statCat ? 'selected' : ''}>${c.label}</option>`).join('')}</select></div>
      ${!s.list.length ? '<div class="card muted">Noch kein Training in diesem Bereich.</div>' : `
        ${statCat === 'situation' ? `<div class="card"><div class="kpis"><div class="kpi"><b>${s.qn}</b><span>Aufgaben</span></div><div class="kpi"><b>${s.qok}</b><span>richtig</span></div><div class="kpi"><b>${pc(s.qok, s.qn)}</b><span>Quote</span></div></div></div>` :
          `<div class="card"><table class="st">${table}</table></div>`}
        ${prec.length ? `<div class="card"><h2>Präzisionsschießen komplett</h2><div class="kpis"><div class="kpi"><b>${prec.length}</b><span>Serien</span></div><div class="kpi"><b>${Math.max(...prec.map(x => x.sp))}</b><span>Bestwert</span></div><div class="kpi"><b>${Math.round(prec.reduce((a, x) => a + x.sp, 0) / prec.length)}</b><span>Ø Punkte</span></div></div></div>` : ''}
        ${verlaufCard(statP, s.sessions)}
        <div class="card"><h2>Letzte Einheiten</h2><ul class="hist">${recent.map(x => `<li><span>${esc(x.e.title)} <span class="muted">· ${new Date(x.t.date).toLocaleDateString('de-DE')}</span></span>
          <span style="white-space:nowrap;margin-left:10px"><b>${x.e.mode === 'quiz' ? '' : x.sm ? x.sp + '/' + x.sm : ''}</b><button class="x" data-tdel="${x.t.id}" aria-label="Einheit löschen">×</button></span></li>`).join('')}</ul></div>`}`
      : '<div class="card muted" style="margin-top:10px">Noch keine Trainingsdaten. Trainings mit „Gast“ werden nicht ausgewertet.</div>'}`;
    const p = $('tsP'), c = $('tsC');
    if (p) p.onchange = () => { statP = p.value; renderStats(); };
    if (c) c.onchange = () => { statCat = c.value; renderStats(); };
    const xe = $('tsEx'); if (xe) xe.onchange = () => { statEx = xe.value; renderStats(); };
  }

  /* ---------- Eingaben ---------- */
  function record(r) {
    const st = curStep(), b = S.blocks[st.b];
    if (st.res.length >= b.n) return;
    st.res.push(r); saveS();
    if (navigator.vibrate) navigator.vibrate(20);
    // automatisch weiter, wenn der Schritt voll ist (außer Quiz – Erklärung lesen)
    if (st.res.length >= b.n && exById(S.ex).mode !== 'quiz' && S.cur < S.steps.length - 1) { setTimeout(() => { S.cur++; saveS(); renderRun(); }, 350); }
    renderRun();
  }
  function finish() {
    const sess = { ...S }; trainings.push(sess); saveT();
    planMsg = sess.plan ? applyPlan(sess) : null;
    quizMsg = sess.ex === 'Q3' ? applyQuiz(sess) : null;
    lastSummary = sess; S = null; saveS(); show('summary');
  }
  root.addEventListener('click', ev => {
    const t = ev.target.closest('[data-act],[data-ex],[data-sel],[data-out],[data-quiz],[data-tdel],[data-pstart],[data-pcard],[data-pset],[data-ground],[data-ptarget],[data-jlline],[data-jlside],[data-tsex]'); if (!t) return;
    const d = t.dataset, pl = planP && plans[planP];
    if (d.ex) { setupEx = exById(d.ex); setupSel = []; setupPlan = null; show('setup'); return; }
    if (d.pstart) { setupEx = exById(d.pstart); setupSel = [planP]; setupPlan = planP; show('setup'); return; }
    if (d.pcard) { planCard = d.pcard; show('pcard'); return; }
    if (d.ground && pl && pl.day) { pl.day.ground = d.ground; saveP(); renderPlan(); return; }
    if (d.pset && pl) { const [k, v] = d.pset.split(':'); pl[k] = +v; saveP(); renderPlan(); return; }
    if (d.ptarget && pl) { const c = pl.cards[planCard], dv = +d.ptarget; c.target = Math.max(5, Math.min(100, c.target + dv)); if (dv > 0 && c.stage >= 4) { c.stage = 2; c.streak = 0; } saveP(); renderPlanCard(); return; }
    if (d.sel) {
      const quiz = setupEx.mode === 'quiz', i = setupSel.indexOf(d.sel);
      if (i >= 0) setupSel.splice(i, 1); else if (quiz) setupSel = [d.sel]; else setupSel.push(d.sel);
      renderSetup(); return;
    }
    if (d.jlline) { JL.line = +d.jlline; renderJL(); return; }
    if (d.jlside) { JL.side = d.jlside; renderJL(); return; }
    if (d.out) { const r = { k: d.out }; record(r); return; }
    if (d.quiz) { const st = curStep(), bb = S.blocks[st.b], s = bb.sid ? sitById(bb.sid) : SIT[bb.sit], i = +d.quiz; if (!s) return; record({ i, ok: !!s.a[i][1], sid: s.id, th: s.th }); return; }
    if (d.tdel) { if (confirm('Diese Trainingseinheit löschen?')) { trainings = trainings.filter(x => x.id !== d.tdel); saveT(); renderStats(); } return; }
    switch (d.act) {
      case 'home': show('home'); break;
      case 'stats': show('stats'); break;
      case 'bogen': show('bogen'); break;
      case 'plan': setupPlan = null; show('plan'); break;
      case 'pnew': plans[planP] = newPlan(); saveP(); renderPlan(); break;
      case 'prebuild': if (pl) { pl.day = buildDay(pl); saveP(); renderPlan(); } break;
      case 'pclose': if (pl && pl.day) { const open = pl.day.cards.length - Object.keys(pl.day.done).length;
        if (!open || confirm(`${open} Übung(en) noch offen. Einheit trotzdem abschließen? Offene Übungen bleiben fällig.`)) { closeDay(pl); renderPlan(); window.scrollTo(0, 0); } } break;
      case 'pdel': if (pl && confirm(`Plan von ${pname(planP)} mit allen Stufen löschen? Die einzelnen Trainingsergebnisse bleiben in der Auswertung.`)) { delete plans[planP]; saveP(); renderPlan(); } break;
      case 'preset': if (pl && confirm('Diese Übung zurück auf Stufe 1 setzen?')) { const c = pl.cards[planCard]; c.stage = 1; c.streak = 0; saveP(); renderPlanCard(); } break;
      case 'start': startSession(); break;
      case 'next': S.cur++; saveS(); renderRun(); break;
      case 'finish': finish(); break;
      case 'again': setupPlan = null; setupEx = exById(lastSummary.ex); setupSel = [...lastSummary.players]; startSession(); break;
      case 'undo': {
        const st = curStep();
        if (st.res.length) st.res.pop(); else if (S.cur > 0) { S.cur--; curStep().res.pop(); }
        saveS(); renderRun(); break;
      }
      case 'abort':
        if (confirm('Training abbrechen? Bisherige Würfe werden nicht gespeichert.')) { const back = S.plan ? 'plan' : 'home'; S = null; saveS(); show(back); }
        break;
      case 'cmin': {
        const st = curStep(), v = num(prompt(`Abstand Kugel ${st.res.length + 1} zum Schweinchen in cm (Kante zu Kante):`));
        if (isFinite(v) && v >= 0 && v < 1000) record({ k: zoneOf(v * 10), mm: Math.round(v * 10), manual: true });
        else if (v !== undefined && !isNaN(v)) alert('Bitte einen Wert zwischen 0 und 1000 cm eingeben.');
        break;
      }
      case 'jlin': {
        const st = curStep(), b = S.blocks[st.b], v = num(prompt(`Weite des Schweinchens ${st.res.length + 1} in Metern ab Kreis (z. B. 6,45):`));
        if (isFinite(v) && v > 2 && v < 15) record({ ...jlResult(v * 100, b.zone), manual: true });
        else if (!isNaN(v)) alert('Bitte die Weite in Metern eingeben, z. B. 6,45.');
        break;
      }
      case 'jlphoto': jlOpen(); break;
      case 'jlreset': JL.jack = null; JL.pts = []; JL.msg = ''; renderJL(); break;
      case 'jlcancel': JL = null; show('run'); break;
      case 'jlok': { const r = jlCalc(); if (!r) break; const { dcm, ...res } = r; JL = null; view = 'run'; record(res); window.scrollTo(0, 0); break; }
      case 'measure': {
        const st = curStep(), b = S.blocks[st.b], n = b.n - st.res.length;
        A.measure(n, `${pname(st.p)} · ${b.label}`, mms => {
          mms.slice(0, n).forEach(mm => st.res.push({ k: zoneOf(mm), mm: Math.round(mm) }));
          saveS(); A.showTab('trainer');
          if (st.res.length >= b.n && S.cur < S.steps.length - 1) { S.cur++; saveS(); }
          renderRun();
        });
        break;
      }
    }
  });

  // für Export/Import in app.js
  window.BouleTrainer = {
    all: () => trainings,
    merge: list => { const ids = new Set(trainings.map(t => t.id)); const add = list.filter(t => t && t.id && t.ex && !ids.has(t.id)); trainings = trainings.concat(add); saveT(); return add.length; },
    refresh: () => render(),
    reload: () => { trainings = A.LS.get('trainings', []); plans = A.LS.get('plans', {}); quizLt = A.LS.get('quizlt', {});
      if (['home', 'stats', 'plan', 'pcard'].includes(view) && document.getElementById('tab-trainer').classList.contains('active')) render(); },
    plans: () => plans,
    quiz: () => quizLt,
    mergeQuiz: obj => { let k = 0; if (obj && typeof obj === 'object') for (const [pid, q] of Object.entries(obj)) {
      if (!q || !q.q || typeof q.round !== 'number') continue;
      if (!quizLt[pid] || q.round > quizLt[pid].round) { quizLt[pid] = q; k++; } }
      if (k) saveQ(); return k; },
    // Pläne zusammenführen: fehlende übernehmen, vorhandene nur ersetzen, wenn der importierte weiter ist
    mergePlans: obj => { let k = 0; if (obj && typeof obj === 'object') for (const [pid, p] of Object.entries(obj)) {
      if (!p || !p.cards || typeof p.count !== 'number') continue;
      if (!plans[pid] || p.count > plans[pid].count) { plans[pid] = p; k++; } }
      if (k) { PLAN_EX.forEach(d => Object.values(plans).forEach(p => { if (!p.cards[d.id]) p.cards[d.id] = { stage: 1, streak: 0, last: null, target: d.target, open: !d.pre, hist: [] }; })); saveP(); }
      return k; },
  };
  render();
})();
