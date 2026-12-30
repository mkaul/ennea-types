// The nine types in the words of this project (pure data, CC0, see
// LICENSE-CONTENT). Names describe a motive, not a kind of person: neutral,
// without gender, and our own. On the Enneagram figure only digits appear.
//
// `fixation`: the feared lack and the strategy that is meant to secure what one
// fears not to get. `block`: what this strategy keeps from happening. Both
// have the same form for every type: "Du glaubst insgeheim … Also …".
//
// `signs`: how to notice the pattern in everyday life, always in the order
// thought, behaviour, effect on others. `direction`: what is added when the
// blockage loosens, derived from `block` and not from the lines of the figure.
// `step`: an if-then plan in the first person, small, harmless, possible on the
// same day and not dependent on others. Same form for every type, too.
//
// `portrait`, `fixation` and `block` are also shown in the self-check, where
// neither number nor name may give the type away: keep both out of them
// (tests/suite.js checks this).
// English version: lib/types.en.js.
import { t } from './i18n.js';
import { TYPES_EN } from './types.en.js';

const TYPES_DE = [
  {
    name: 'Verbessern',
    motive: 'Es richtig machen',
    portrait: [
      'Du hast ein feines Gespür dafür, wie etwas sein sollte, und merkst schnell, wo es davon abweicht. Du willst ein anständiger Mensch sein und gute Arbeit leisten. Pfusch und Ausreden sind dir zuwider.',
      'In dir läuft ein strenger Prüfer mit, der vor allem dich selbst im Blick hat. Ärger spürst du deutlich, zeigst ihn aber ungern, weil auch das ein Fehler sein könnte. Man erkennt ihn dann an einem knappen Ton oder an verbissener Mühe.',
    ],
    fixation: 'Du glaubst insgeheim, nur ohne Fehler in Ordnung zu sein. Also prüfst und berichtigst du, dich zuerst und dann die anderen, damit niemand dir etwas vorwerfen kann.',
    block: 'Der Blick auf das, was noch nicht stimmt, verdeckt, was schon gelungen ist. Ärger und Lust erlaubst du dir kaum, und mit ihnen bleibt auch die Leichtigkeit weg.',
    signs: [
      '„Das hätte man besser machen können“, noch bevor du dich gefreut hast.',
      'Du besserst etwas nach, das längst fertig war.',
      'Sie zeigen dir ihre Arbeit erst, wenn sie fertig ist, oder gar nicht.',
    ],
    direction: 'Vom Berichtigen zum Geltenlassen. Dein Blick für Fehler bleibt dir. Dazu kommt die Freiheit, einen stehen zu lassen.',
    step: 'Wenn ich etwas zum zweiten Mal nachbessere, dann höre ich auf und nenne eine Sache, die gelungen ist.',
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
    fixation: 'Du glaubst insgeheim, für dich allein nicht zu genügen. Also machst du dich unentbehrlich und hoffst, dass man dich nicht verlässt, solange man dir etwas zu verdanken hat.',
    block: 'Du sagst nicht, was du selbst brauchst, und bist gekränkt, wenn es niemand errät. Zuneigung kommt kaum bei dir an, weil du sie für Dank hältst.',
    signs: [
      '„Ich mache das schon“, obwohl dich niemand gefragt hat.',
      'Fragt jemand, wie es dir geht, erzählst du von anderen.',
      'Sie bedanken sich, wirken dabei aber verlegen, als stünden sie in deiner Schuld.',
    ],
    direction: 'Vom Geben zum Bitten. Deine Wärme bleibt dir. Dazu kommt die Erfahrung, dass auch du etwas bekommen darfst.',
    step: 'Wenn ich ungefragt helfen will, dann bitte ich am selben Tag auch jemanden um etwas.',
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
    fixation: 'Du glaubst insgeheim, nur so viel wert zu sein wie dein letzter Erfolg. Also lieferst du ein Ergebnis nach dem anderen und zeigst dich so, wie es gut ankommt.',
    block: 'Für das, was du fühlst, ist nie der passende Moment. Begegnungen bleiben freundlich und flach, und dein eigenes Urteil zählt weniger als der Beifall.',
    signs: [
      '„Und was kommt als Nächstes?“, kaum dass etwas geschafft ist.',
      'Du erzählst von einem Vorhaben und lässt weg, was nicht geklappt hat.',
      'Sie wissen, was du tust, aber nicht, wie es dir dabei geht.',
    ],
    direction: 'Vom Vorzeigen zum Spüren. Dein Schwung bleibt dir. Dazu kommt ein eigenes Urteil, das ohne Beifall auskommt.',
    step: 'Wenn ich eine Aufgabe abschließe, dann warte ich fünf Minuten mit der nächsten und benenne, wie es mir geht.',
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
    fixation: 'Du glaubst insgeheim, dass dir etwas fehlt, was andere von Haus aus haben. Also hältst du an der Sehnsucht und am Besonderen fest, damit jemand dich wirklich sieht und bleibt.',
    block: 'Das Gewöhnliche und Erreichbare erscheint dir zu wenig. So liegt das Glück immer dort, wo du gerade nicht bist, und eine Stimmung hält dich länger fest als nötig.',
    signs: [
      '„So wie bei den anderen wird es bei mir nie sein.“',
      'Du gehst eine Kränkung in Gedanken immer wieder durch.',
      'Sie wollen dich aufmuntern und merken, dass es nicht ankommt.',
    ],
    direction: 'Von der Sehnsucht zum Vorhandenen. Deine Tiefe bleibt dir. Dazu kommt die Freude an dem, was gewöhnlich und erreichbar ist.',
    step: 'Wenn ich mich mit jemandem vergleiche, dann bringe ich erst eine alltägliche Sache zu Ende.',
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
    fixation: 'Du glaubst insgeheim, dass deine Kraft nicht reicht und die Welt zu viel davon will. Also hältst du Abstand, gibst wenig von dir preis und legst dir Wissen als Vorrat an.',
    block: 'Du bereitest dich vor, statt dich einzulassen. Gefühle verschiebst du, bis du allein bist, und dann ist der gemeinsame Moment vorbei.',
    signs: [
      '„Dazu müsste ich erst noch etwas nachlesen.“',
      'Du siehst zur Uhr oder zur Tür, sobald es persönlich wird.',
      'Sie erfahren erst Wochen später und nebenbei, was dich beschäftigt hat.',
    ],
    direction: 'Vom Vorbereiten zum Mitmachen. Deine Klarheit bleibt dir. Dazu kommt der gemeinsame Moment, in dem du noch nicht alles weißt.',
    step: 'Wenn ich vor dem Reden noch etwas nachlesen will, dann sage ich erst einen unfertigen Gedanken.',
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
    fixation: 'Du glaubst insgeheim, ohne Rückhalt nicht zu bestehen. Also rechnest du mit Gefahren, prüfst, wer zu dir hält, und machst dich nützlich, damit dich niemand fallen lässt.',
    block: 'Vor lauter Prüfen wird manches nicht fertig, und kein Beweis beruhigt dich lange. Deinem eigenen Urteil traust du zuletzt.',
    signs: [
      '„Und was, wenn doch?“, obwohl die Frage schon geklärt war.',
      'Du holst noch eine Meinung ein, obwohl du deine schon hast.',
      'Sie versichern dir mehrmals dasselbe und werden dabei ungeduldig.',
    ],
    direction: 'Vom Prüfen zum eigenen Urteil. Deine Voraussicht bleibt dir. Dazu kommt das Zutrauen, auch mit einem Irrtum fertigzuwerden.',
    step: 'Wenn ich zum dritten Mal nachfrage, dann entscheide ich mit dem, was ich weiß, und notiere später, wie es ausging.',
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
    fixation: 'Du glaubst insgeheim, im Schmerz stecken zu bleiben, sobald du innehältst. Also sorgst du für Nachschub an Plänen, Reizen und guter Laune und lässt dir jeden Ausgang offen.',
    block: 'Was wehtut, überspringst du, und es meldet sich wieder. Weil das Nächste schon lockt, kommst du bei dem, was gerade da ist, selten ganz an.',
    signs: [
      '„Dann machen wir eben etwas anderes.“',
      'Du machst einen Scherz, sobald ein Gespräch ernst wird.',
      'Sie wissen nicht, ob deine Zusage gilt oder nur ein Einfall war.',
    ],
    direction: 'Vom Weiterziehen zum Bleiben. Deine Zuversicht bleibt dir. Dazu kommt die Ruhe, etwas zu Ende zu erleben, auch wenn es wehtut.',
    step: 'Wenn mir mitten in etwas Unangenehmem ein neuer Plan einfällt, dann notiere ich ihn und bleibe noch zwei Minuten bei der Sache.',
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
    fixation: 'Du glaubst insgeheim, dass Schwäche zur Unterlegenheit führt oder gar ausgenutzt wird. Also zeigst du Stärke, behältst die Zügel fest in der Hand und verteidigst an anderen, was du bei dir selbst nicht zeigen magst.',
    block: 'Um Trost oder Hilfe zu bitten kommt für dich kaum infrage. Andere spüren deine Kraft, aber selten, was dich trifft oder verletzt, und halten deshalb vorsichtig Abstand.',
    signs: [
      '„Bloß nichts anmerken lassen.“ wegen Angst, dass etwas als Schwäche gedeutet werden könnte.',
      'Du wirst lauter oder schneller, obwohl niemand widersprochen hat. Du glaubst dich durchsetzen zu müssen, obwohl sich dir niemand in den Weg stellt.',
      'Sie sagen dir erst spät oder über Dritte, dass ihnen etwas zu viel war, wenn aus Führung Übergriffigkeit oder gar Kontrolle wurde.',
    ],
    direction: 'Vom Starksein zum Sichzeigen. Deine Kraft bleibt dir. Dazu kommt, dass andere merken, wann du selbst Beistand brauchst. Übergriffigkeit oder gar Kontrolle fallen weg. Führungsqualitäten bleiben.',
    step: 'Wenn mich etwas trifft und ich laut werde, dann sage ich später einer vertrauten Person, was mich getroffen oder gar verletzt hat oder was ich ungerecht fand.',
    strengths: 'Mut, Entschlossenheit, Direktheit, Klarheit,Schutz für Schwächere, aber auch Rache für Ungerechtigkeiten.',
    pressure: 'Du wirst härter, überfährst andere und hältst Nachgeben für eine Niederlage. Du benutzt Härte prophylaktisch und merkst nicht, dass du andere damit verletzt und Gegendruck erzeugst.',
    question: 'Wen kann ich fragen, ob aus Führung Übergriffigkeit, Kontrolle oder Härte wurde? Wem könnte ich heute zeigen, dass mich etwas getroffen hat?',
    contrast: 'Typ 1 kämpft ebenso für das Richtige, zügelt dabei aber den Ärger. Hier darf er heraus.',
  },
  {
    name: 'Ausgleichen',
    motive: 'Frieden und Verbundenheit bewahren',
    portrait: [
      'Bei dir kommen Menschen zur Ruhe. Du kannst die Sicht beider Seiten nachvollziehen und findest oft den Punkt, an dem man sich treffen kann. Aufregung um Nebensachen liegt dir nicht.',
      'Deine eigenen Wünsche gehen dabei leicht unter. Du machst mit, und erst später fällt dir auf, dass du etwas anderes wolltest. Offen widersprechen magst du nicht. Eher wirst du still, langsam oder unauffällig stur.',
    ],
    fixation: 'Du glaubst insgeheim, dass deine Wünsche die Verbindung gefährden. Also passt du dich an, glättest und nimmst dich zurück, damit alles friedlich bleibt.',
    block: 'Ärger und eigener Wille melden sich spät oder gar nicht. Wichtiges bleibt liegen, und andere erfahren nicht, wo du stehst.',
    signs: [
      '„Mir ist beides recht“, obwohl es nicht stimmt.',
      'Du räumst etwas auf oder schaust etwas nach, statt mit der wichtigen Sache anzufangen.',
      'Sie fragen noch einmal nach, weil sie nicht sicher sind, ob dein Ja ein Ja war.',
    ],
    direction: 'Vom Mitgehen zum Mitreden. Deine Ruhe bleibt dir. Dazu kommt eine Stimme, die auch bei Gegenwind zu hören ist.',
    step: 'Wenn mich jemand fragt, was ich möchte, dann nenne ich einen Wunsch, bevor ich zurückfrage.',
    strengths: 'Geduld, Unvoreingenommenheit, Vermittlung, eine beruhigende Art.',
    pressure: 'Du weichst aus, beschäftigst dich mit Kleinigkeiten und lässt Wichtiges liegen.',
    question: 'Was will ich eigentlich, bevor ich die anderen frage?',
    contrast: 'Typ 2 geht aktiv auf andere zu. Hier reicht es, wenn alle in Frieden sind.',
  },
];

// Same fields, in the current language.
export const TYPES = TYPES_DE.map((de, i) => Object.defineProperties({}, Object.fromEntries(
  Object.keys(de).map(key => [key, { enumerable: true, get: () => t(de[key], TYPES_EN[i][key]) }]))));
