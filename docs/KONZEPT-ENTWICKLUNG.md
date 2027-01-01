# Konzept: Was die Auswertung noch leisten kann

Stand 29.12.2026: Stufen A, B und C sind umgesetzt. Ergänzt [KONZEPT.md](KONZEPT.md). „Heute“ meint den Stand vor der
Umsetzung. Die gültigen Texte stehen in lib/types.js.

## 1. Ergebnis

Heute erklärt die Auswertung, was hinter einem Muster steckt (Fixierung) und was dadurch ausbleibt (Blockade). Danach
steht man allein da. Drei Bausteine schließen die Lücke, in dieser Reihenfolge des Nutzens:

1. **Woran du es merkst:** drei beobachtbare Anzeichen je Typ.
2. **Ein kleiner Versuch:** ein Wenn-dann-Satz je Typ, der beim Anzeichen ansetzt.
3. **Wohin es gehen kann:** eine Richtung je Typ, abgeleitet aus der eigenen Blockade und nicht aus den Linien der Figur.

Dazu kommt eine Verbesserung ohne neue Texte: Die Auswertung soll sich nach dem Selbstabgleich richten (Abschnitt 5).

Nicht empfohlen werden Entwicklungs- und Stresslinien als Aussage über die Person, Kindheitsbotschaften, „Leidenschaften“
und die drei Zentren.

## 2. Was es schon gibt

| Frage | Feld in lib/types.js | Beim Ergebnis | In der Typbeschreibung |
|---|---|---|---|
| Was treibt mich? | `motive`, `portrait` | nein | ja |
| Woran halte ich fest? | `fixation` | ja | ja |
| Was bleibt aus? | `block` | ja | ja |
| Was kann ich gut? | `strengths` | nein | ja |
| Was passiert unter Druck? | `pressure` | nein | ja |
| Worüber lohnt es nachzudenken? | `question` | nein | ja |
| Woran merke ich es im Alltag? | fehlt | – | – |
| Was kann ich ausprobieren? | fehlt | – | – |
| In welche Richtung? | fehlt | – | – |

`pressure` beschreibt, wie es aussieht, wenn das Muster schon läuft. Frühe Anzeichen sind das nicht.

## 3. Was die Forschung hergibt

| Befund | Folge für die App |
|---|---|
| **Entwicklungs- und Stresslinien:** Zwei Studien haben die Stressrichtung geprüft, beide ohne Bestätigung. Beide waren Querschnitte und dafür nur bedingt geeignet. Auch unter Lehrenden ist umstritten, was die Linien bedeuten (Hook u. a. 2021, Volltext). | Nicht als Aussage über die Person verwenden |
| **Nutzen des Enneagramms für die Entwicklung:** Befragungen berichten Gutes, messende Studien ein gemischtes Bild. Für die Ich-Entwicklung (Daniels u. a. 2018) führt die Übersicht keinen signifikanten Effekt an. | Keine Wirkung versprechen |
| **Wenn-dann-Pläne** helfen, Vorsätze umzusetzen. Mit vorheriger Vorstellung von Wunsch und Hindernis: g = 0,34, bei rein schriftlicher Anleitung 0,28, wegen Publikationsverzerrung eher weniger (Wang u. a. 2021). Auch beim gezielten Verändern von Eigenschaften halfen sie (Hudson & Fraley 2015). | Versuche als Wenn-dann-Satz formulieren |
| **Tun entscheidet:** In einer Studie über 15 Wochen sagten nur ausgeführte Aufgaben eine Veränderung voraus, bloß angenommene nicht (Hudson u. a. 2019). | Ein kleiner Versuch statt einer Liste guter Ratschläge |
| **Fortschritt festhalten** fördert das Erreichen von Zielen (d = 0,40), stärker, wenn man ihn aufschreibt (Harkin u. a. 2016). | Spricht für einen gespeicherten Vorsatz mit Rückblick (Stufe C) |
| **Fremdblick:** Ängste und Selbstzweifel schätzt man selbst am besten ein, stark wertende Eigenschaften eher Freunde (Vazire 2010). | Anzeichen „bei anderen“ aufnehmen und zum Nachfragen anregen |
| **Aufbauende Sätze** wie „Ich bin liebenswert“ verschlechterten bei geringem Selbstwert die Stimmung (Wood u. a. 2009). | Keine Zusprüche der Art „Du bist gut“ |

Diese Studien haben Wenn-dann-Pläne, Aufgaben und Rückmeldung untersucht, nicht deren Verbindung mit
Enneagramm-Typen. Die ist eine eigene Annahme und muss in der App auch so heißen.

## 4. Mehrwert im Einzelnen

### Eigenschaften aus dem Enneagramm Explorer

Der Explorer ist ein Nachschlagewerk und wertet nichts aus. Sein Code steht unter der MIT-Lizenz, die Texte weist er in
`src/data/contents.ts` aber fast alle Riso/Hudson zu, die „Selbsthilfegruppe“ Reifarth. Eine Code-Lizenz macht fremde
Buchtexte nicht frei. Übernommen wird deshalb höchstens die **Frage** hinter einer Eigenschaft, nie der Wortlaut (Regel 7).

| Eigenschaft im Explorer | Mehrwert | Entscheidung |
|---|---|---|
| Alarmzeichen | **hoch:** macht das Muster im Alltag erkennbar | aufnehmen als „Woran du es merkst“ |
| Integrationsrichtung | **hoch** als Frage, als Linie nicht belegt | aufnehmen als „Wohin es gehen kann“, ohne Linie |
| Manipulation | **mittel:** zeigt die Wirkung auf andere, klingt aber nach Vorwurf | in die Anzeichen, sachlich als „Bei anderen“ |
| Desintegrationsrichtung | gering: als Linie nicht belegt, der Rest steht in `pressure` | weglassen |
| Grundangst, Grundbedürfnis | keiner: steht in `fixation` und `motive` | vorhanden |
| Schattenseite | keiner: steht in `pressure` und `block` | vorhanden |
| Verlorene Ermunterung | fraglich: Zuspruch kann schaden (Wood u. a.) | weglassen |
| Unbewusstes Kindheitsgebot | negativ: behauptet etwas über die Kindheit, das der Test nicht wissen kann | weglassen |
| Leidenschaft | negativ: „Zorn“ oder „Geiz“ werten und erklären wenig | weglassen |
| Stolperstein zur Spiritualität | gering: setzt eine Weltanschauung voraus | weglassen, seit 1.1.2027 als freiwilliger Link (Abschnitt 10) |
| Selbsthilfegruppe | nur Witz, auf Kosten der Person | weglassen |
| Zentren, Achsen in der Figur | gering: keine Handlung folgt daraus, und an der Figur stehen nur Ziffern | weglassen |

### Ideen aus der Forschung

| Baustein | Mehrwert | Aufwand | Entscheidung |
|---|---|---|---|
| Wenn-dann-Versuch | **hoch:** beantwortet „Und jetzt?“, bestbelegter Baustein | ein Satz je Typ | aufnehmen |
| Stärken beim Ergebnis | **mittel:** zeigt, wozu die Gewohnheit gut ist | keine neuen Texte | aufnehmen |
| Frage an eine vertraute Person | **mittel:** Fremdblick, den die App nicht liefern kann | ein Satz für alle Typen | aufnehmen |
| Eigener Vorsatz mit Rückblick | **mittel bis hoch**, aber nur wenn er genutzt wird | neues Datenfeld | später (Stufe C) |

## 5. Vorschlag für die Auswertung

### Welcher Typ gezeigt wird

Heute richtet sich „Fixierung und Blockade dahinter“ allein nach den Testantworten. Wer im Selbstabgleich etwas anderes
gewählt hat, bekommt den Text zur eigenen Wahl dort nicht. Tritt kein Typ hervor, steht trotz Wahl gar nichts da. Das
widerspricht dem Satz „Dein eigener Eindruck gilt“.

| Lage | Gezeigt wird |
|---|---|
| Typ im Selbstabgleich gewählt | dieser Typ ausführlich, andere vorn liegende Typen zugeklappt |
| keine Wahl oder „keine davon“, ein bis drei Typen vorn | diese Typen wie heute, alle mit Anzeichen und Richtung, ohne Versuch |
| keine Wahl oder „keine davon“, kein Typ tritt hervor | nichts, dafür ein Verweis auf Selbstabgleich und Typbeschreibungen |

Den Versuch gibt es beim Ergebnis nur für den gewählten Typ. Drei Versuche auf einmal wären eine Liste und kein Versuch. In den
Typbeschreibungen stehen alle neun.

### Aufbau je Typ

1. **Woran du es merkst:** je ein Gedanke, ein Verhalten und eine Wirkung auf andere
2. **Was dahintersteckt:** Fixierung und Blockade wie bisher
3. **Was du daran hast:** Stärken
4. **Wohin es gehen kann:** Richtung
5. **Ein kleiner Versuch:** Wenn-dann-Satz
6. Für alle gleich: „Frag jemanden, der dich gut kennt: Woran merkst du, dass ich gerade in diesem Muster bin?“

Der Hinweis „Das ist eine Deutung, kein Befund“ bleibt und gilt für alles. Die Überschrift lautet „Ausprobieren“ und nicht
„Blockaden überwinden“, denn das wäre ein Versprechen.

In den Karten zu Bedingungen und Rollen bleibt es bei Fixierung und Blockade, sonst steht vieles doppelt. Diese Karten sind
zugleich die ehrlichere Antwort auf die Stresslinie: Sie zeigen, wie sich das Bild nach den **eigenen Antworten**
verschiebt, wenn Bedingungen nicht erfüllt sind. Der Selbstabgleich bleibt unverändert.

## 6. Entwurf der Texte

### Richtung und Versuch für alle neun

| Typ | Richtung | Versuch |
|---|---|---|
| 1 | Vom Berichtigen zum Geltenlassen | Wenn ich etwas zum zweiten Mal nachbessere, dann höre ich auf, lege es für heute weg und nenne eine Sache, die daran schon gelungen ist. |
| 2 | Vom Geben zum Bitten | Wenn ich ungefragt helfen will, dann frage ich erst, ob Hilfe erwünscht ist, und bitte am selben Tag auch selbst jemanden um etwas. |
| 3 | Vom Vorzeigen zum Spüren | Wenn ich eine Aufgabe abschließe, dann warte ich fünf Minuten mit der nächsten und benenne, wie es mir geht, auch wenn es nichts zum Vorzeigen ist. |
| 4 | Von der Sehnsucht zum Vorhandenen | Wenn ich mich mit jemandem vergleiche, dann bringe ich erst eine alltägliche Sache zu Ende und nenne etwas, das mir daran gefallen hat. |
| 5 | Vom Vorbereiten zum Mitmachen | Wenn ich vor dem Reden noch etwas nachlesen will, dann sage ich erst einen unfertigen Gedanken und gebe zu, was ich noch nicht weiß. |
| 6 | Vom Prüfen zum eigenen Urteil | Wenn ich zum dritten Mal nachfrage, dann entscheide ich mit dem, was ich weiß, und notiere später, wie es ausging und was ich richtig eingeschätzt habe. |
| 7 | Vom Weiterziehen zum Bleiben | Wenn mir mitten in etwas Unangenehmem ein neuer Plan einfällt, dann notiere ich ihn und bleibe noch zwei Minuten bei der Sache und bei dem, was ich spüre. |
| 8 | Vom Starksein zum Sichzeigen | Wenn mich etwas trifft und ich laut werde, dann sage ich später einer vertrauten Person, was mich getroffen oder gar verletzt hat oder was ich ungerecht fand. |
| 9 | Vom Mitgehen zum Mitreden | Wenn mich jemand fragt, was ich möchte, dann nenne ich einen Wunsch, bevor ich zurückfrage, und lasse ihn stehen, ohne ihn gleich abzuschwächen. |

### Zwei Beispiele für die Anzeichen

**Typ 1**
- Gedanke: „Das hätte man besser machen können“, noch bevor du dich gefreut hast, aus Angst, dass ein Fehler auf dich zurückfällt.
- Verhalten: Du besserst etwas nach, das längst fertig war. Du glaubst dafür sorgen zu müssen, dass alles stimmt, obwohl niemand etwas beanstandet hat.
- Bei anderen: Sie zeigen dir ihre Arbeit erst spät oder gar nicht, wenn aus Sorgfalt Nörgelei oder gar Bevormundung wurde.
- Richtung: Vom Berichtigen zum Geltenlassen. Dein Blick für Fehler bleibt dir. Dazu kommt die Freiheit, einen stehen zu lassen.

**Typ 8**
- Gedanke: „Bloß nichts anmerken lassen.“ wegen Angst, dass etwas als Schwäche gedeutet werden könnte.
- Verhalten: Du wirst lauter oder schneller, obwohl niemand widersprochen hat. Du glaubst dich durchsetzen zu müssen, obwohl sich dir niemand in den Weg stellt.
- Bei anderen: Sie sagen dir erst spät oder über Dritte, dass ihnen etwas zu viel war, wenn aus Führung Übergriffigkeit oder gar Kontrolle wurde.
- Richtung: Vom Starksein zum Sichzeigen. Deine Kraft bleibt dir. Dazu kommt, dass andere merken, wann du selbst Beistand brauchst.

### Regeln für diese Texte

- Gleicher Aufbau für alle neun: drei Anzeichen, Richtung „Vom/Von … zum …“ mit zwei Sätzen („… bleibt dir. Dazu kommt …“),
  ein Versuch „Wenn …, dann …“. Ein Test prüft die Form in beiden Sprachen.
- Langform nach dem Vorbild von Typ 8 (31.12.2026), für alle neun: Der Gedanke nennt die Angst dahinter, das Verhalten den
  vermeintlichen Zwang („Du glaubst … zu müssen, obwohl …“), die Wirkung den Punkt, an dem eine Stärke kippt („wenn aus …
  wurde“). `strengths` endet mit einer Kehrseite („aber auch …“), `pressure` mit dem, was man selbst nicht merkt, `question`
  beginnt mit einer Frage an andere.
- Gleiche Gewichtung: In jedem Feld sind alle neun Texte ähnlich lang. Erlaubt ist ein Viertel Abstand vom Median der anderen
  acht, mindestens aber 40 Zeichen.
- `npm test` nennt jede verletzte Regel mit Typ, Feld und Sprache (tests/text-rules.js). Dass die Richtung nichts wegnimmt, prüft
  es nur an typischen Wörtern wie „fallen weg“ oder „nicht mehr“.
- Ein Anzeichen muss man bemerken können. „Du bist unsicher“ genügt nicht.
- Ein Versuch ist am selben Tag machbar, harmlos und hängt nicht davon ab, dass andere mitspielen.
- Die Richtung nimmt nichts weg. Sie ergänzt, was die Blockade verhindert.
- Eigene Formulierungen. Vor dem Übernehmen gegen die Texte des Explorers lesen, damit nichts ungewollt ähnlich klingt.

## 7. Umsetzung in Stufen

| Stufe | Inhalt | Betroffen |
|---|---|---|
| **A** | Selbstabgleich bestimmt den gezeigten Typ, Stärken beim Ergebnis | auswertung.js, tools/test-browser.mjs |
| **B** | Felder `signs`, `direction`, `step` für neun Typen in zwei Sprachen, Frage an andere, Erklärung und Quellen | lib/types.js, lib/types.en.js, auswertung.js, auswertung.html, info.html, style.css, tests/suite.js, KONZEPT.md |
| **C** | Eigener Vorsatz, vorbelegt mit dem Versuch, und Rückblick beim nächsten Öffnen: „Ausprobiert? Was ist passiert?“ | zusätzlich lib/config.js, lib/profiles.js, Import- und Exporttests |

A und B ändern weder Testwerte noch gespeicherte Daten. `TEST_VERSION`, `DB_VERSION` und `SCHEMA_VERSION` bleiben.

Zu C:
- Kein Erinnern per Benachrichtigung. Der Rückblick erscheint nur, wenn man die Auswertung ohnehin öffnet.
- Vorsätze liegen im Profil unter eigenen Schlüsseln, `plans: { "<id>": { type, text, createdAt, tried, note, reviewedAt } }`. Ein einzelnes
  Objekt `plan` würde der Import feldweise vermischen, sodass aus zwei Vorsätzen einer aus beiden Teilen entstünde.
  Innerhalb eines Eintrags führt der Import dagegen Feld für Feld zusammen, sonst ginge ein Rückblick verloren, den die
  Datei noch nicht kennt.
- Gefragt wird ab dem nächsten Kalendertag. „Noch nicht“ lässt den Vorsatz offen, denn nur das Tun zählt. Solange einer
  offen ist, schlägt die App keinen zweiten vor.
- `DB_VERSION` und `SCHEMA_VERSION` steigen, alte Dateien bleiben lesbar.
- Vorsatz und Rückblick sind persönlich und stünden auch in der Datei, die man zum Vergleich weitergibt. Beim Speichern
  kann man sie deshalb weglassen. Dateien, die zum Vergleich geöffnet werden, zeigen keine.

**Empfehlung:** A und B zusammen umsetzen. C erst, wenn sich zeigt, dass die Versuche genutzt werden.

## 8. Entscheidungen

Am 29.12.2026 wie empfohlen entschieden: Richtung ohne Linien, zuerst A und B, Texte wie in Abschnitt 6. Danach auch C.

1. **Entwicklungsrichtung ohne Linien?** Empfohlen: ja. Bei den Typen 1, 2, 5, 7 und 8 kommt nach eigener Einschätzung ohnehin
   etwas Ähnliches heraus wie in der Lehre, die Linie brächte also wenig hinzu. Wer sie sucht, fände auf der Info-Seite einen Absatz: was die
   Lehre sagt (Entwicklung 1–7–5–8–2–4–1 und 3–6–9–3, unter Stress umgekehrt) und dass zwei Studien die Stressrichtung nicht bestätigt haben.
2. **Umfang:** A und B, oder C gleich mit?
3. **Texte:** Treffen Ton und Richtung in Abschnitt 6? Danach entstehen die übrigen sieben Anzeichen und das Englische.

## 9. Nachtrag 1.1.2027: Anregungen aus einem Interview

Geprüft wurde ein Gespräch mit dem Psychologen und spirituellen Lehrer Christian Meyer im Podcast „Evolution Yoga“ (Susanne Mors), das
das Enneagramm am Typ 6 ausführlich erklärt. Übernommen wurden Gedanken, keine Formulierungen.

| Aussage im Interview | Prüfung | Entscheidung |
|---|---|---|
| Körperempfindung, Gefühl und Impuls unterscheiden; das Gefühl fühlen, auf den Impuls verzichten | für alle Typen gleich brauchbar, schließt die Lücke zwischen Anzeichen und Versuch | aufgenommen als „Bevor du handelst“ |
| Hinter dem Muster steht eine Angst, die man vermeidet | steht in `fixation` und im ersten Anzeichen („aus Angst, dass …“) | vorhanden |
| Eigenes Feld „Impuls“ je Typ | das zweite Anzeichen nennt Verhalten und vermeintlichen Zwang schon | weglassen, wäre doppelt |
| Die Wüstenväter haben die Enneagrammarbeit erfunden | Evagrius nennt acht Gedanken, nicht neun Typen; die Verbindung mit der Figur stammt nach Huggins (2022) von Ichazo | Herkunft auf der Info-Seite klargestellt |
| Typ 6 wird unter Stress zu 3, entspannt zu 9 | Stressrichtung zweimal geprüft und nicht bestätigt (Abschnitt 3) | weglassen |
| Etwa 50 % der Menschen sind Typ 6 | im Interview ohne Quelle. Der Test hat keine Normstichprobe und könnte es nicht prüfen | weglassen |
| 95 % kennen nach einem viertägigen Seminar ihren Typ | zeigt, dass Menschen sich zuordnen, nicht, dass die Zuordnung stimmt | weglassen |
| 27 Untertypen | dafür müssten schon die neun Typen getrennt messbar sein, und das sind sie meist nicht (Hook u. a. 2021) | weglassen |

## 10. Nachtrag 1.1.2027: Links zu Near Misses

[Near Misses](https://mkaul.github.io/near-misses/) sammelt Sätze auf spirituellen Wegen, die fast stimmen. Es zeigt, **wo** ein Satz
kippt. Das Enneagramm nennt ein **Motiv**, das ihn anziehend machen kann. Derselbe Rat hilft deshalb dem einen und dient dem anderen als
Ausrede: „Nimm alles an“ kann Typ 1 lockern und Typ 9 in seinem Muster bestätigen.

- **Was sich gegenüber Abschnitt 4 ändert:** Der Einwand „setzt eine Weltanschauung voraus“ gilt für ein festes Feld. Der Abschnitt ist
  zugeklappt, richtet sich nur an Menschen, die einen solchen Weg gehen, und verlinkt auf vier Traditionen.
- **Auswahl nach dem Motiv** (`fixation`), nicht nach dem Stolperstein des Explorers. Bei Typ 2 und 5 passt der kaum, bei Typ 4 nur teilweise. Die Texte des
  Explorers sind nicht frei und wurden nicht übernommen.
- **Gleiches Gewicht:** je Typ eine Frage gleicher Form und zwei Links aus verschiedenen Karten.
- **Kein Befund:** Dass ein Typ zu einem bestimmten Near Miss neigt, hat niemand untersucht. Jeder kann jedem passieren. Deshalb steht
  nichts davon beim Ergebnis, und die App sagt es dazu.
- **Keine Rücklinks:** Near Misses kommt ohne Typenlehre aus und soll es bleiben.
- **Pflege:** `npm run check:links` meldet, wenn ein Eintrag dort fehlt oder anders heißt.

## Quellen

Falls nicht anders vermerkt, wurde nur die Zusammenfassung gelesen.

- Enneagramm Explorer: https://ptandler.github.io/enneagram-explorer/ (PDF-Ausdruck und Quelltext gelesen:
  https://github.com/ptandler/enneagram-explorer)
- Hook, J. N. u. a. (2021): The Enneagram: A systematic review. J. Clin. Psychol. 77(4), 865–883.
  https://pubmed.ncbi.nlm.nih.gov/33332604/ (Volltext, Abschnitte zu Linien und Entwicklung). Die Studien zu den Linien,
  Thrasher (1994) und Twomey (1995), sind nur von dort bekannt.
- Daniels, D. u. a. (2018): Advancing ego development in adulthood through study of the Enneagram. J. Adult Dev. 25(4), 229–241.
  https://pubmed.ncbi.nlm.nih.gov/30416328/ (Die Zusammenfassung berichtet Fortschritte bei einem Teil der Teilnehmenden.)
- Harkin, B. u. a. (2016): Does monitoring goal progress promote goal attainment? Psychol. Bull. 142(2), 198–229.
  https://pubmed.ncbi.nlm.nih.gov/26479070/
- Huggins, R. V. (2022) und Kjærvik, S. L., Bushman, B. J. (2024): siehe [KONZEPT.md](KONZEPT.md).
- Hudson, N. W., Fraley, R. C. (2015): Volitional personality trait change. J. Pers. Soc. Psychol. 109(3), 490–507.
  https://pubmed.ncbi.nlm.nih.gov/25822032/
- Hudson, N. W. u. a. (2019): You have to follow through. J. Pers. Soc. Psychol. 117(4), 839–857.
  https://pubmed.ncbi.nlm.nih.gov/30359069/
- Vazire, S. (2010): Who knows what about a person? J. Pers. Soc. Psychol. 98(2), 281–300.
  https://pubmed.ncbi.nlm.nih.gov/20085401/
- Wang, G. u. a. (2021): A meta-analysis of the effects of mental contrasting with implementation intentions on goal
  attainment. Front. Psychol. 12, 565202. https://pubmed.ncbi.nlm.nih.gov/34054628/
- Wood, J. V. u. a. (2009): Positive self-statements: Power for some, peril for others. Psychol. Sci. 20(7), 860–866.
  https://pubmed.ncbi.nlm.nih.gov/19493324/
