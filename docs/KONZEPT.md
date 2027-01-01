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
  Reaktionen gegenüber, fünf Antworten von „klar links“ über „kommt darauf an“ bis „klar rechts“.
- Die Reaktionen sollen sich in diesem Moment ausschließen. Echte Gegensätze sind nicht das Ziel, denn die neun Typen
  sind keine Gegensätze.
- Jede Situation verlangt eine Handlung oder Reaktion. Rückblicke und Fragen nach dem, was einem wichtig ist, eignen sich
  nicht: Beide Seiten können zugleich stimmen, und wovon das abhängt, lässt sich kaum sagen. Sieben Vergleiche wurden
  deshalb nach Version 2.0.0 neu geschrieben (Ids mit `x`).
- „Kommt darauf an“ zählt für beide Typen 50 Punkte. Ab einem Drittel solcher Antworten erscheint ein Hinweis.

#### Nachfrage zu „kommt darauf an“

- **Zeitpunkt:** sofort, in derselben Karte. Dann ist noch präsent, woran die Entscheidung hing. Kein Vergleich wird ein
  zweites Mal vorgelegt, auch nicht für Rollen.
- **Risiko:** Wer lernt, dass eine Antwort Nachfragen auslöst, wählt sie später seltener (Kreuter u. a. 2011). Deshalb
  genügen meist zwei Antippen, die Nachfrage ist freiwillig, klappt danach zu einem Satz zusammen, und die Anleitung
  kündigt sie an. Offene Nachfragen sperren nichts und lassen sich am Ende über „Nächste offene Frage“ nachholen.
- **Erste Frage:** „Es kommt darauf an, ob …“ mit vier Bedingungen, die zur Situation passen, dazu „meine Rolle“, „etwas
  anderes“ (eigene Worte) und „keine Seite passt“. Eine gemeinsame Liste für alle Situationen war gescheitert: „Bleibt es
  friedlich?“ ergibt bei vielen keinen Sinn, und abstraktere Worte wären vage geworden.
- **Gleiche Chancen:** Jede Bedingung gehört zu einem Typ (Tabelle). 36 mal vier Plätze ergeben genau 16 je Typ, ein Test
  prüft das. Die Reihenfolge ist je Profil und Vergleich gemischt.
- **Zweite Frage:** Welche Seite gilt, wenn das zutrifft? Sonst gilt die andere. Bei Rollen wählt man je Rolle eine Seite.
- **Hintergrund:** Stabile Wenn-dann-Muster gelten in der Persönlichkeitsforschung als kennzeichnend für einen Menschen
  (Mischel & Shoda 1995). Die Verbindung mit dem Enneagramm ist eine eigene Annahme.

| Typ | Worum es geht | | Typ | Worum es geht | | Typ | Worum es geht |
|---|---|---|---|---|---|---|---|
| 1 | richtig und fair? | | 4 | bedeutet es mir etwas? | | 7 | habe ich Lust? |
| 2 | liegt mir die Person am Herzen? | | 5 | reichen Kraft und Zeit? | | 8 | habe ich es in der Hand? |
| 3 | Aussicht auf Erfolg? | | 6 | ist Verlass auf die anderen? | | 9 | bleibt es friedlich? |

- **Auswertung, getrennt vom Gesamtwert:** Wenn-dann-Regeln im Wortlaut. Eine Kurve „Bedingung erfüllt“ und ihr Gegenstück
  „nicht erfüllt“, über alle Bedingungen zusammen, weil eine einzelne auf zu wenigen Antworten beruht. Damit
  das zusammenpasst, ist „erfüllt“ immer der günstige Fall. Bei eigenen Worten fragt die Auswertungsseite danach: günstig, weder
  noch oder ungünstig. Ungünstige zählen umgekehrt, „weder noch“ und offene stehen nur in den Regeln. Drei Stufen genügen,
  weil die Kurve nur die Richtung braucht; eine feinere Skala würde Genauigkeit vortäuschen. Gefragt wird erst dort, weil
  die eigenen Worte dann vor Augen stehen und der Fragebogen kurz bleibt. Je Rolle eine Kurve.
  Unter drei Vergleichen nennt die App dafür keinen führenden Typ.
  Dazu, welche Frage am häufigsten entscheidet, gemessen daran, wie oft sie zur Wahl stand. Ein Muster nennt die App erst ab fünf Antworten, wenn eine Frage
  mindestens dreimal, in 30 % der Fälle, bei der Hälfte ihrer Gelegenheiten und häufiger als jede andere vorkommt.
- **Grenzen:** Vier Bedingungen decken nicht alles ab, und auf Kraft und Zeit achtet fast jeder einmal. Ob die Zuordnung
  zu den Typen trägt, müsste eine Untersuchung zeigen. Erst dann dürfte sie in den Gesamtwert einfließen.

#### Aussagen auf „teils, teils“

Die Mitte einer Aussage kann „in mittlerem Maß“, „je nach Lage“ oder „weiß nicht“ heißen. Nur im zweiten Fall hilft eine
Nachfrage. Deshalb bleibt die Beschriftung, und unter der Skala steht freiwillig „Hängt es von etwas ab?“.

- Nichts klappt von selbst auf, und nichts zählt als offen. Sonst würde die Mitte gemieden, um der Nachfrage zu entgehen.
- Zur Wahl stehen nur Rollen und eigene Worte, für alle 54 Aussagen gleich. Fertige Bedingungen passten bei vielen Sätzen
  nicht, und nur bei situationsabhängigen Sätzen nachzufragen würde Typen ungleich behandeln.
- Der Gesamtwert ändert sich nicht. In den Kurven zählt die Antwort als „eher zu“ (75) oder „eher nicht“ (25): Gefragt
  wird nur eine Tendenz, und eine Aussage wiegt für ihren Typ schwerer als ein Vergleich.
- In „Was den Ausschlag gibt“ gehen Aussagen nicht ein.

### Stufe 3: Selbstabgleich

- Die App zeigt die Beschreibungen der naheliegenden Typen in zufälliger Reihenfolge und ohne Punktzahl.
- Die Person wählt, was am besten passt, oder „keine davon“. Ihre Wahl steht im Ergebnis neben dem Testwert.

### Fixierungen und Blockaden

- Jede Typbeschreibung nennt eine Fixierung (befürchteter Mangel und die Gewohnheit, die ihn ausgleichen soll) und eine
  Blockade (was dadurch ausbleibt). Aufbau und Tonfall sind bei allen neun gleich, damit keine besser wirkt.
- Sie stehen im Selbstabgleich, in den Typbeschreibungen und beim Ergebnis (siehe unten).
- Die Begriffe gehören zur Enneagramm-Lehre, die Texte sind eigene. Ein Vortragsmitschnitt gab den Anstoß, Formulierungen
  daraus wurden nicht übernommen.
- Die App nennt das ausdrücklich eine Deutung.

### Erkennen und ausprobieren

Herleitung, Belege und verworfene Ideen: [KONZEPT-ENTWICKLUNG.md](KONZEPT-ENTWICKLUNG.md).

- **Anzeichen** (`signs`): ein Gedanke, ein Verhalten und eine Wirkung auf andere, jeweils so, dass man es bemerken kann.
- **Richtung** (`direction`): was hinzukommt, wenn die Blockade nachlässt. Abgeleitet aus dem Text der Blockade, nicht aus den
  Linien der Figur. Was die Person gut kann, bleibt ausdrücklich erhalten.
- **Versuch** (`step`): ein Wenn-dann-Satz in der Ich-Form, am selben Tag machbar, harmlos, nicht auf andere angewiesen.
- Aufbau und Satzform sind bei allen neun Typen gleich, ein Test prüft das in beiden Sprachen.
- **Welcher Typ erklärt wird:** der im Selbstabgleich gewählte, auch wenn die Antworten etwas anderes nahelegen. Vorn liegende
  Typen stehen dann zugeklappt darunter. Ohne Wahl erscheinen die vorn liegenden Typen, wenn es höchstens drei sind.
- Den Versuch gibt es beim Ergebnis nur zum gewählten Typ, denn drei auf einmal wären eine Liste und kein Versuch.
- **Eigener Vorsatz:** Den Versuch kann man übernehmen und anpassen. Ab dem nächsten Tag fragt die Auswertung beim Öffnen, ob man
  ihn ausprobiert hat und was passiert ist. Es gibt keine Erinnerungen. Vorsätze ändern keinen Wert.
- **Bevor du handelst:** drei Fragen, für alle Typen gleich, einmal unter den Beschreibungen: Körperempfindung, Gefühl, Impuls. Der
  Versuch setzt beim Anzeichen an, und dort ist der Impuls oft schon da. Die Fragen sagen nicht, dass ein Gefühl falsch ist
  oder weg soll, nur dass man ihm nicht sofort folgen muss.
- **Falls du einen spirituellen Weg gehst** (`path`): zugeklappt und nur in den Typbeschreibungen, nicht beim Ergebnis. Eine Frage
  nach dem Motiv und zwei Links zu Einträgen in [Near Misses](https://mkaul.github.io/near-misses/), je aus verschiedenen Karten. Die App
  nennt die Auswahl eine Vermutung. Begründung: [KONZEPT-ENTWICKLUNG.md](KONZEPT-ENTWICKLUNG.md), Abschnitt 10.
- Keine aufbauenden Zusprüche und kein Versprechen, dass etwas wirkt.

## 4. Auswertung

- Werte von 0 bis 100 je Typ und Stufe, dazu der Mittelwert beider Stufen. Keine Normen, weil es keine Normstichprobe
  gibt. Der Wert beschreibt die eigenen Antworten, nicht den Vergleich mit anderen.
- **Unsicherheit:** Die App zieht die Antworten vielfach neu (Bootstrap) und zeigt, welche Typen dabei vorn liegen.
  Liegen mehrere gleichauf, nennt sie alle. Das misst, wie eindeutig die Antworten sind, nicht die Wahrscheinlichkeit,
  ein Typ zu „sein“.
- **Hinweise zur Antwortqualität:** fast nur gleiche Antworten, viel Mitte, oft „kommt darauf an“, Widerspruch zwischen Aussage und Gegenaussage.
- Flügel sowie Stress- und Entwicklungslinien werden nicht ausgewertet, weil Belege dafür fehlen.
- Ein fester Hinweis erklärt: nicht validiert, zur Selbstreflexion, nicht für Diagnosen oder Personalauswahl.

## 5. Veröffentlichung

- Statische Dateien mit relativen Pfaden, lauffähig unter `https://<name>.github.io/ennea-typen/`.
- Keine externen Dienste, Schriften oder Cookies. Hinweis, dass GitHub beim Aufruf die IP-Adresse protokolliert.
- Lizenzdateien, Quellenliste und Info-Seite gehören zur App.

## 6. Entscheidungen

- Drei Stufen, Code MIT, Inhalte CC0, neutraler Name in den Lizenzdateien.
- Sprachen Deutsch und Englisch, jederzeit umschaltbar. Deutsch ist die Ausgangsfassung. Das Englische ist übersetzt,
  bei den IPIP-Aussagen nach dem Wortlaut der Items, wo er zum deutschen Satz passt. Ob beide Fassungen gleich messen,
  ist nicht untersucht.
- Aus einer früheren eigenen App stammt nur selbst geschriebener Code (Offline-Gerüst, Speichern, Import, Radar).
- Kein Bild mit typischen Figuren oder Gesichtern: Es würde die Antworten vor dem Test beeinflussen und Klischees
  verfestigen.
- Die Typen tragen Namen für Beweggründe (Verbessern, Zuwenden, Erreichen, Vertiefen, Verstehen, Absichern, Entdecken,
  Bestimmen, Ausgleichen) statt Bezeichnungen für Menschen.

## 7. Prüfung durch Simulation

Je 1.500 künstliche Personen, deren Antworten aus bekannten Ausprägungen und Zufall entstehen. Das zeigt, ob die Rechnung
fair ist. Es zeigt **nicht**, ob die Sätze bei echten Menschen das Gemeinte messen. Stand: fünfstufige Vergleiche mit
Mittelantwort („kommt darauf an“).

| Fall | Ergebnis |
|---|---|
| überall dieselbe Antwort | alle neun Typen exakt gleich, kein Typ tritt hervor |
| zufällige Ausprägungen | jeder Typ liegt bei 10 bis 12 % vorn (ideal 11 %) |
| starke Ja-Sager und Nein-Sager | ebenfalls 10 bis 13 % je Typ, der Hinweis erscheint fast immer |
| „eindeutig“ gemeldet | in etwa 91 % der Fälle ist es der tatsächlich stärkste Typ |
| reiner Zufall ohne Ausprägung | nur 4 % werden als eindeutig gemeldet |
| rund 40 % der Vergleiche „kommt darauf an“ | der stärkste Typ liegt gleich oft vorn wie bei 16 % (76 %), der Hinweis erscheint bei 78 % |

Mit denselben künstlichen Personen schneidet die frühere vierstufige Fassung ohne Mittelantwort praktisch gleich ab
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
- Hudson, N. W. u. a. (2019): You have to follow through. J. Pers. Soc. Psychol. 117(4), 839–857.
  https://pubmed.ncbi.nlm.nih.gov/30359069/ (nur Zusammenfassung gelesen)
- Wang, G. u. a. (2021): A meta-analysis of the effects of mental contrasting with implementation intentions on goal
  attainment. Front. Psychol. 12, 565202. https://pubmed.ncbi.nlm.nih.gov/34054628/ (nur Zusammenfassung gelesen)
- Harkin, B. u. a. (2016): Does monitoring goal progress promote goal attainment? Psychol. Bull. 142(2), 198–229.
  https://pubmed.ncbi.nlm.nih.gov/26479070/ (nur Zusammenfassung gelesen)
- Huggins, R. V. (2022): The Enneagram’s false history and occult roots. Bibliotheca Sacra 179(714).
  https://www.galaxie.com/article/bsac179-714-03 (nur Zusammenfassung gelesen)
- Kjærvik, S. L., Bushman, B. J. (2024): A meta-analytic review of anger management activities that increase or decrease arousal.
  Clin. Psychol. Rev. 109, 102414. https://pubmed.ncbi.nlm.nih.gov/38518585/ (Zusammenfassung und Pressemitteilung gelesen)
- Kreuter, F. u. a. (2011): The effects of asking filter questions in interleafed versus grouped format. Sociol. Methods
  Res. 40(1), 88–104. https://ideas.repec.org/a/sae/somere/v40y2011i1p88-104.html (nur Zusammenfassung gelesen)
- Mischel, W., Shoda, Y. (1995): A cognitive-affective system theory of personality. Psychol. Rev. 102(2), 246–268.
  https://pubmed.ncbi.nlm.nih.gov/7740090/ (nur Zusammenfassung gelesen)
- Arica Institute, Inc. v. Palmer, 970 F.2d 1067 (2d Cir. 1992).
  https://law.resource.org/pub/us/case/reporter/F2/970/970.F2d.1067.91-7859.771.html
- International Personality Item Pool: https://ipip.ori.org/newPermission.htm
- Diagnostik- und Testkuratorium (2019): Tests in Lehre und Forschung.
  https://www.dgps.de/fileadmin/user_upload/PDF/Diagnostik-_und_Testkuratorium/DTK_2019_Broschuere_Testschutz.pdf
- Open Enneagram of Personality Scales, Entwicklung: https://openpsychometrics.org/tests/OEPS/development/
- GitHub Pages, Data collection: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
