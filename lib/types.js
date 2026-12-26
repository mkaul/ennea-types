// The nine types in the words of this project (pure data, CC0, see
// LICENSE-CONTENT). Names describe a motive, not a kind of person: neutral,
// without gender, and our own. On the Enneagram figure only digits appear.
//
// `portrait` is also shown in the self-check, where neither number nor name
// may give the type away: keep both out of it (tests/suite.js checks this).

export const TYPES = [
  {
    name: 'Verbessern',
    motive: 'Es richtig machen',
    portrait: [
      'Du hast ein feines Gespür dafür, wie etwas sein sollte, und merkst schnell, wo es davon abweicht. Du willst ein anständiger Mensch sein und gute Arbeit leisten. Pfusch und Ausreden sind dir zuwider.',
      'In dir läuft ein strenger Prüfer mit, der vor allem dich selbst im Blick hat. Ärger spürst du deutlich, zeigst ihn aber ungern, weil auch das ein Fehler sein könnte. Man erkennt ihn dann an einem knappen Ton oder an verbissener Mühe.',
    ],
    strengths: 'Sorgfalt, Verlässlichkeit, Sinn für Gerechtigkeit, Ausdauer bei der Verbesserung von Dingen.',
    pressure: 'Du wirst strenger mit dir und mit anderen, verlierst dich in Einzelheiten und gönnst dir keine Pause.',
    question: 'Was wäre heute gut genug?',
    contrast: 'Typ 3 arbeitet ebenso hart, misst sich aber am Erfolg. Hier zählt, ob es richtig ist, auch wenn es niemand sieht.',
  },
  {
    name: 'Zuwenden',
    motive: 'Gebraucht werden',
    portrait: [
      'Du nimmst schnell wahr, wie es anderen geht und was ihnen fehlt. Beziehungen sind für dich das Wichtigste, und du steckst viel Zeit und Wärme hinein. Es tut dir gut, wenn du jemandem den Tag leichter machen kannst.',
      'Schwerer fällt dir die andere Richtung: selbst um etwas zu bitten oder zuzugeben, dass du etwas brauchst. Bleibt der Dank aus, bist du verletzt und fragst dich, ob du ohne deine Hilfe genauso gemocht würdest.',
    ],
    strengths: 'Einfühlung, Großzügigkeit, Wärme, die Gabe, Menschen zu verbinden.',
    pressure: 'Du drängst deine Hilfe auf, rechnest innerlich auf und übergehst deine eigene Erschöpfung.',
    question: 'Was brauche ich gerade selbst, und wen könnte ich darum bitten?',
    contrast: 'Typ 9 richtet sich ebenfalls nach anderen, will dabei aber vor allem Ruhe. Hier geht es darum, dem anderen wichtig zu sein.',
  },
  {
    name: 'Erreichen',
    motive: 'Erfolg haben und anerkannt werden',
    portrait: [
      'Du setzt dir Ziele und kommst in Bewegung. Du merkst rasch, worauf es in einer Runde ankommt, und kannst dich darauf einstellen. Ergebnisse geben dir Schwung, Stillstand macht dich nervös.',
      'Weil so vieles gelingt, wird leicht übersehen, wie sehr dein Selbstwert an der Leistung hängt. Gefühle stellst du zurück, bis die Aufgabe erledigt ist, und dann wartet schon die nächste. Manchmal weißt du selbst nicht, was hinter dem guten Eindruck steckt.',
    ],
    strengths: 'Tatkraft, Zuversicht, Anpassungsfähigkeit, die Gabe, andere mitzuziehen.',
    pressure: 'Du arbeitest noch mehr, beschönigst Rückschläge und verlierst den Kontakt zu dem, was du fühlst.',
    question: 'Wer bin ich, wenn ich heute nichts leiste?',
    contrast: 'Typ 8 setzt sich ebenso durch, braucht dafür aber keinen Beifall. Hier zählt, wie das Ergebnis ankommt.',
  },
  {
    name: 'Vertiefen',
    motive: 'Echt und unverwechselbar sein',
    portrait: [
      'Du erlebst Gefühle in vielen Schattierungen und willst ihnen auf den Grund gehen. Oberflächliches langweilt dich. Du suchst nach dem, was wirklich zu dir gehört, und möchtest ihm eine eigene Form geben.',
      'Oft begleitet dich der Eindruck, dass etwas Wesentliches fehlt und dass andere es haben. Was fern ist, leuchtet dann stärker als das, was da ist. Du willst verstanden werden und zweifelst zugleich, ob das jemandem gelingt.',
    ],
    strengths: 'Tiefe, Ausdruckskraft, Ehrlichkeit im Gefühl, Beistand auch in schweren Stunden.',
    pressure: 'Du ziehst dich in deine Stimmung zurück, vergleichst dich und wartest darauf, dass jemand dich findet.',
    question: 'Was ist heute schon da, ohne dass etwas fehlt?',
    contrast: 'Typ 5 zieht sich auch zurück, geht dabei aber auf Abstand zu Gefühlen. Hier werden sie gerade aufgesucht.',
  },
  {
    name: 'Verstehen',
    motive: 'Durchblicken und unabhängig bleiben',
    portrait: [
      'Du willst wissen, wie etwas zusammenhängt, und beobachtest erst einmal in Ruhe. In deinem Gebiet kennst du dich gründlich aus. Du kommst mit wenig aus und schätzt es, wenn man dich in Ruhe lässt.',
      'Deine Kraft erscheint dir begrenzt, also teilst du sie ein. Viele Erwartungen auf einmal lassen dich zurückweichen. Was dich berührt, merkst du manchmal erst hinterher, wenn du allein bist, und andere erfahren davon kaum etwas.',
    ],
    strengths: 'Klarheit, Sachkenntnis, Gelassenheit, eigenständiges Denken.',
    pressure: 'Du schottest dich ab, sammelst noch mehr Wissen und schiebst das Handeln hinaus.',
    question: 'Was könnte ich mitteilen oder tun, bevor ich alles weiß?',
    contrast: 'Typ 6 denkt ebenso viel nach, sucht dabei aber Halt bei anderen. Hier schafft Abstand die Sicherheit.',
  },
  {
    name: 'Absichern',
    motive: 'Sicherheit und Verlässlichkeit finden',
    portrait: [
      'Du siehst früh, wo etwas schiefgehen kann, und denkst für alle mit. Wer dein Vertrauen gewonnen hat, kann auf dich zählen, auch wenn es unbequem wird. Klare Absprachen tun dir gut.',
      'Bis es so weit ist, prüfst du. Du fragst nach, wägst ab und bist dir nach einer Entscheidung oft trotzdem nicht sicher. Manche Menschen in dieser Lage werden vorsichtig, andere gehen der Angst entgegen und fordern sie heraus.',
    ],
    strengths: 'Treue, Voraussicht, Verantwortungsgefühl, ein gutes Auge für versteckte Haken.',
    pressure: 'Du malst dir das Schlimmste aus, suchst nach Hintergedanken und kommst vor lauter Abwägen nicht los.',
    question: 'Was spricht dafür, dass es gut geht?',
    contrast: 'Typ 1 achtet ebenso auf Regeln, weil sie richtig sind. Hier geben sie vor allem Halt.',
  },
  {
    name: 'Entdecken',
    motive: 'Frei sein und das Leben auskosten',
    portrait: [
      'Du siehst überall Möglichkeiten und bist im Kopf schon beim nächsten Vorhaben. Mit deiner Begeisterung steckst du andere an. Auch in verfahrenen Lagen findest du etwas, worüber man lachen oder worauf man sich freuen kann.',
      'Enge und Eintönigkeit machen dich unruhig. Wird es schmerzhaft, bist du schnell woanders, mit einem Plan, einem Scherz oder einer Ablenkung. So bleibt manches unfertig und manches Gefühl ungefühlt.',
    ],
    strengths: 'Einfallsreichtum, Zuversicht, Vielseitigkeit, Schwung.',
    pressure: 'Du füllst jede Lücke, springst von einem zum anderen und redest Schwieriges klein.',
    question: 'Was würde ich spüren, wenn ich jetzt einfach hierbliebe?',
    contrast: 'Typ 3 ist ebenso beschäftigt, will aber ankommen. Hier ist der Weg zum nächsten Erlebnis das Ziel.',
  },
  {
    name: 'Bestimmen',
    motive: 'Stark sein und selbst entscheiden',
    portrait: [
      'Du sagst, was Sache ist, und packst an. Wenn niemand die Richtung vorgibt, tust du es. Menschen, die dir am Herzen liegen, verteidigst du mit vollem Einsatz, und Ungerechtigkeit lässt du nicht auf sich beruhen.',
      'Dass jemand über dich verfügt, erträgst du schlecht. Deshalb zeigst du ungern, wo du verletzlich bist. Deine Wucht überrascht andere manchmal mehr als dich selbst, denn für dich war es nur ein klares Wort.',
    ],
    strengths: 'Mut, Entschlossenheit, Direktheit, Schutz für Schwächere.',
    pressure: 'Du wirst härter, überfährst andere und hältst Nachgeben für eine Niederlage.',
    question: 'Wem könnte ich heute zeigen, dass mich etwas getroffen hat?',
    contrast: 'Typ 1 kämpft ebenso für das Richtige, zügelt dabei aber den Ärger. Hier darf er heraus.',
  },
  {
    name: 'Ausgleichen',
    motive: 'Frieden und Verbundenheit bewahren',
    portrait: [
      'Bei dir kommen Menschen zur Ruhe. Du kannst die Sicht beider Seiten nachvollziehen und findest oft den Punkt, an dem man sich treffen kann. Aufregung um Nebensachen liegt dir nicht.',
      'Deine eigenen Wünsche gehen dabei leicht unter. Du machst mit, und erst später fällt dir auf, dass du etwas anderes wolltest. Offen widersprechen magst du nicht. Eher wirst du still, langsam oder unauffällig stur.',
    ],
    strengths: 'Geduld, Unvoreingenommenheit, Vermittlung, eine beruhigende Art.',
    pressure: 'Du weichst aus, beschäftigst dich mit Kleinigkeiten und lässt Wichtiges liegen.',
    question: 'Was will ich eigentlich, bevor ich die anderen frage?',
    contrast: 'Typ 2 geht aktiv auf andere zu. Hier reicht es, wenn alle in Frieden sind.',
  },
];

export const TYPE_NAMES = TYPES.map(t => t.name);
