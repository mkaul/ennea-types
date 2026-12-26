# Konzept: Ennea-Typen

Ein freier Enneagramm-Selbsttest als Offline-App, geeignet für die Veröffentlichung auf GitHub Pages.
Status: umgesetzt in Version 1.0.0, Stand 25.12.2026.

## 1. Ziele

1. Alle Inhalte sind selbst geschrieben oder nachweislich gemeinfrei. Die Herkunft jeder Aussage ist dokumentiert.
2. Der Test vermeidet bekannte Messfehler, soweit das ohne eigene Normstichprobe möglich ist.
3. Das Ergebnis zeigt, wie sicher es ist, und lässt die Entscheidung bei der Person.
4. Alle Antworten bleiben auf dem Gerät. Die App sendet nichts.

## 2. Was frei ist und was nicht

| Baustein | Lage | Umgang |
|---|---|---|
| Idee der neun Typen, Reihenfolge, einzelne Typnamen | Ideen und Fakten sind nicht schutzfähig. So auch das US-Berufungsgericht in *Arica v. Palmer* (1992). | Nutzen, mit eigenen Worten |
| Neunspitzige Figur | Von Gurdjieff ab 1916 gelehrt (gest. 1949). Das Gericht wertete die Figur für sich als nicht schutzfähig. | Selbst aus der Geometrie zeichnen |
| **Zuordnung bestimmter Beschriftungen zur Figur** | Hielt dasselbe Gericht für schutzfähig und erlaubte sie nur als „fair use“, den es im deutschen Recht so nicht gibt. | An der Figur stehen nur Ziffern. Die Namen in der Legende sind eigene. |
| Texte aus Büchern, Tests und Webseiten | Geschützt, auch gegen Bearbeitung und Übersetzung | Nicht verwenden |
| Open Enneagram of Personality Scales (OEPS) | „Open source“ genannt, auf den geprüften Seiten steht aber keine konkrete Lizenz. | Nicht verwenden |
| International Personality Item Pool (IPIP) | Vom Betreiber ausdrücklich gemeinfrei gestellt, einschließlich Übersetzen und Ändern | Verwenden, wo es inhaltlich passt |
| Marken (z. B. RHETI, Enneagram Institute) | In den USA eingetragen | Nicht im Namen oder Auftritt verwenden |

Das ist eine sorgfältige Einschätzung, keine Rechtsberatung. DPMA- und EUIPO-Register wurden nicht geprüft.

## 3. Testaufbau

### Stufe 1: Aussagen (54)

- Je Typ sechs Aussagen, vier zustimmend und zwei umgepolt, fünfstufige Skala.
- Jede Aussage zählt für genau einen Typ.
- Alle Typen haben denselben Aufbau. Wer überall dasselbe ankreuzt, bekommt deshalb für alle Typen denselben Wert.
- Gefragt wird nach Beweggrund, Aufmerksamkeit und Umgang mit Druck, nicht nach Hobbys, Aussehen oder Besitz.

### Stufe 2: Vergleiche (36)

- Jeder Typ trifft einmal auf jeden anderen. Zu einer gemeinsamen Situation stehen sich zwei ähnlich annehmbare
  Reaktionen gegenüber, fünf Antworten von „klar links“ über „unentschieden“ bis „klar rechts“.
- Die Reaktionen sollen sich in diesem Moment ausschließen. Echte Gegensätze sind nicht das Ziel, denn die neun Typen
  sind keine Gegensätze.
- „Unentschieden“ zählt für beide Typen 50 Punkte. Die Anleitung bittet, es bewusst zu wählen, wenn die Antwort von
  Zusammenhang und Rolle abhängt. Ab einem Drittel solcher Antworten erscheint ein Hinweis.
- Zustimmungstendenz spielt hier keine Rolle, und Wunschantworten fallen schwerer.
- Reine Vergleichswerte sagen nichts über die Höhe eines Typs. Deshalb ergänzen sie Stufe 1 und ersetzen sie nicht.

### Stufe 3: Rollen (freiwillig)

- Nach allen 90 Fragen prüft die App, ob Vergleiche unentschieden sind. Wenn nicht, entfällt die Stufe.
- Die Person nennt bis zu fünf Rollen und beantwortet je Rolle nur diese Vergleiche noch einmal. Auch dort ist
  „unentschieden“ möglich.
- Für die Kurve einer Rolle ersetzen ihre Antworten die unentschiedenen. Aussagen und entschiedene Vergleiche gelten
  weiter. Offene Rollenantworten zählen wie „unentschieden“.
- **Grenze:** Eine Rolle beruht auf wenigen Antworten, und jeder Typ kommt nur in acht Vergleichen vor. Die Unterschiede
  sind deshalb klein. Die App nennt die Zahl der Antworten bei jeder Rolle. Ein zweites Radar zeigt nur die Unterschiede,
  vergrößert und mit angegebenem Maßstab.
- Wird ein Vergleich später allgemein entschieden, zählen die Rollenantworten dazu nicht mehr. Sie bleiben gespeichert.

### Stufe 4: Selbstabgleich

- Die App zeigt die Beschreibungen der naheliegenden Typen in zufälliger Reihenfolge und ohne Punktzahl.
- Die Person wählt, was am besten passt, oder „keine davon“. Ihre Wahl steht im Ergebnis neben dem Testwert.

### Fixierungen und Blockaden

- Jede Typbeschreibung nennt eine Fixierung (befürchteter Mangel und die Gewohnheit, die ihn ausgleichen soll) und eine
  Blockade (was dadurch ausbleibt). Aufbau und Tonfall sind bei allen neun gleich, damit keine besser wirkt.
- Sie stehen im Selbstabgleich, in den Typbeschreibungen und beim Ergebnis, wenn höchstens drei Typen vorn liegen.
- Die Begriffe gehören zur Enneagramm-Lehre, die Texte sind eigene. Ein Vortragsmitschnitt gab den Anstoß, Formulierungen
  daraus wurden nicht übernommen.
- Die App nennt das ausdrücklich eine Deutung.

## 4. Auswertung

- Werte von 0 bis 100 je Typ und Stufe, dazu der Mittelwert beider Stufen. Keine Normen, weil es keine Normstichprobe
  gibt. Der Wert beschreibt die eigenen Antworten, nicht den Vergleich mit anderen.
- **Unsicherheit:** Die App zieht die Antworten vielfach neu (Bootstrap) und zeigt, welche Typen dabei vorn liegen.
  Liegen mehrere gleichauf, nennt sie alle. Das misst, wie eindeutig die Antworten sind, nicht die Wahrscheinlichkeit,
  ein Typ zu „sein“.
- **Hinweise zur Antwortqualität:** fast nur gleiche Antworten, viel Mitte, viele unentschiedene Vergleiche, Widerspruch zwischen Aussage und Gegenaussage.
- Flügel sowie Stress- und Entwicklungslinien werden nicht ausgewertet, weil Belege dafür fehlen.
- Ein fester Hinweis erklärt: nicht validiert, zur Selbstreflexion, nicht für Diagnosen oder Personalauswahl.

## 5. Veröffentlichung

- Statische Dateien mit relativen Pfaden, lauffähig unter `https://<name>.github.io/ennea-typen/`.
- Keine externen Dienste, Schriften oder Cookies. Hinweis, dass GitHub beim Aufruf die IP-Adresse protokolliert.
- Lizenzdateien, Quellenliste und Info-Seite gehören zur App.

## 6. Entscheidungen

- Vier Stufen, davon eine freiwillig, Sprache Deutsch, Code MIT, Inhalte CC0, neutraler Name in den Lizenzdateien.
- Aus einer früheren eigenen App stammt nur selbst geschriebener Code (Offline-Gerüst, Speichern, Import, Radar).
- Kein Bild mit typischen Figuren oder Gesichtern: Es würde die Antworten vor dem Test beeinflussen und Klischees
  verfestigen.
- Die Typen tragen Namen für Beweggründe (Verbessern, Zuwenden, Erreichen, Vertiefen, Verstehen, Absichern, Entdecken,
  Bestimmen, Ausgleichen) statt Bezeichnungen für Menschen.

## 7. Prüfung durch Simulation

Je 1.500 künstliche Personen, deren Antworten aus bekannten Ausprägungen und Zufall entstehen. Das zeigt, ob die Rechnung
fair ist. Es zeigt **nicht**, ob die Sätze bei echten Menschen das Gemeinte messen. Stand: fünfstufige Vergleiche mit
„unentschieden“.

| Fall | Ergebnis |
|---|---|
| überall dieselbe Antwort | alle neun Typen exakt gleich, kein Typ tritt hervor |
| zufällige Ausprägungen | jeder Typ liegt bei 10 bis 12 % vorn (ideal 11 %) |
| starke Ja-Sager und Nein-Sager | ebenfalls 10 bis 13 % je Typ, der Hinweis erscheint fast immer |
| „eindeutig“ gemeldet | in etwa 91 % der Fälle ist es der tatsächlich stärkste Typ |
| reiner Zufall ohne Ausprägung | nur 4 % werden als eindeutig gemeldet |
| rund 40 % der Vergleiche „unentschieden“ | der stärkste Typ liegt gleich oft vorn wie bei 16 % (76 %), der Hinweis erscheint bei 78 % |

Mit denselben künstlichen Personen schneidet die frühere vierstufige Fassung ohne „unentschieden“ praktisch gleich ab
(stärkster Typ vorn: 78 % statt 76 %).

## 8. Offene Punkte

- Verständlichkeit mit einigen Testpersonen prüfen, besonders die umgekehrten Aussagen und die
  Satzpaare: Schließen sich beide Reaktionen wirklich aus, und klingt keine besser?
- Eine echte Überprüfung (Zuverlässigkeit, Wiederholung, Faktorenstruktur) braucht eine Stichprobe und Einwilligungen. Die
  App erhebt dafür keine Daten.
- Vor einer Veröffentlichung mit Marktbezug: Markenregister prüfen, Impressum klären.

## Quellen

- Hook, J. N. u. a. (2021): The Enneagram: A systematic review of the literature and directions for future research.
  J. Clin. Psychol. 77(4). https://pubmed.ncbi.nlm.nih.gov/33332604/
- Arica Institute, Inc. v. Palmer, 970 F.2d 1067 (2d Cir. 1992).
  https://law.resource.org/pub/us/case/reporter/F2/970/970.F2d.1067.91-7859.771.html
- International Personality Item Pool: https://ipip.ori.org/newPermission.htm
- Diagnostik- und Testkuratorium (2019): Tests in Lehre und Forschung.
  https://www.dgps.de/fileadmin/user_upload/PDF/Diagnostik-_und_Testkuratorium/DTK_2019_Broschuere_Testschutz.pdf
- Open Enneagram of Personality Scales, Entwicklung: https://openpsychometrics.org/tests/OEPS/development/
- GitHub Pages, Data collection: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
