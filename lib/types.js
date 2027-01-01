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
// `path`: a question for people on a spiritual path, shown closed and with links
// (lib/near-misses.js). It asks whether the motive behind the type is at work
// and presupposes no tradition.
//
// `portrait`, `fixation` and `block` are also shown in the self-check, where
// neither number nor name may give the type away: keep both out of them
// (tests/text-rules.js checks this).
// After editing texts run `npm test`: it lists every broken rule.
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
    fixation: 'Du glaubst insgeheim, nur ohne Fehler in Ordnung zu sein und sonst zu Recht getadelt zu werden. Also prüfst und berichtigst du, dich zuerst und dann die anderen, damit niemand dir etwas vorwerfen kann.',
    block: 'Der Blick auf das, was noch nicht stimmt, verdeckt, was schon gelungen ist. Ärger und Lust erlaubst du dir kaum, und mit ihnen bleibt auch die Leichtigkeit weg.',
    signs: [
      '„Das hätte man besser machen können“, noch bevor du dich gefreut hast, aus Angst, dass ein Fehler auf dich zurückfällt.',
      'Du besserst etwas nach, das längst fertig war. Du glaubst dafür sorgen zu müssen, dass alles stimmt, obwohl niemand etwas beanstandet hat.',
      'Sie zeigen dir ihre Arbeit erst spät oder gar nicht, wenn aus Sorgfalt Nörgelei oder gar Bevormundung wurde.',
    ],
    direction: 'Vom Berichtigen zum Geltenlassen. Dein Blick für Fehler bleibt dir. Dazu kommt die Freiheit, einen stehen zu lassen.',
    step: 'Wenn ich etwas zum zweiten Mal nachbessere, dann höre ich auf, lege es für heute weg und nenne eine Sache, die daran schon gelungen ist.',
    strengths: 'Sorgfalt, Verlässlichkeit, Sinn für Gerechtigkeit, Ausdauer beim Verbessern, aber auch Strenge bei Nachlässigkeit.',
    pressure: 'Du wirst strenger mit dir und mit anderen, verlierst dich in Einzelheiten und gönnst dir keine Pause. Du berichtigst vorsorglich und merkst nicht, dass du andere damit entmutigst.',
    question: 'Wen kann ich fragen, ob aus Sorgfalt Strenge oder Rechthaberei wurde? Was wäre heute gut genug, auch wenn es noch besser ginge?',
    contrast: 'Typ 3 arbeitet ebenso hart, misst sich aber am Erfolg. Hier zählt, ob es richtig ist, auch wenn es niemand sieht.',
    path: 'Halte ich mich an Regeln, weil sie mir helfen, oder damit mir niemand etwas vorwerfen kann?',
  },
  {
    name: 'Zuwenden',
    motive: 'Gebraucht werden',
    portrait: [
      'Du nimmst schnell wahr, wie es anderen geht und was ihnen fehlt. Beziehungen sind für dich das Wichtigste, und du steckst viel Zeit und Wärme hinein. Es tut dir gut, wenn du jemandem den Tag leichter machen kannst.',
      'Schwerer fällt dir die andere Richtung: selbst um etwas zu bitten oder zuzugeben, dass du etwas brauchst. Bleibt der Dank aus, bist du verletzt und fragst dich, ob du ohne deine Hilfe genauso gemocht würdest.',
    ],
    fixation: 'Du glaubst insgeheim, für dich allein nicht zu genügen und nur gemocht zu werden, wenn du gibst. Also machst du dich unentbehrlich und hoffst, dass man dich nicht verlässt, solange man dir etwas zu verdanken hat.',
    block: 'Du sagst nicht, was du selbst brauchst, und bist gekränkt, wenn es niemand errät. Zuneigung kommt kaum bei dir an, weil du sie für Dank oder Höflichkeit hältst.',
    signs: [
      '„Ich mache das schon“, obwohl dich niemand gefragt hat, aus Angst, dass man dich sonst nicht braucht.',
      'Fragt jemand, wie es dir geht, erzählst du von anderen. Du glaubst dich kümmern zu müssen, obwohl gerade jemand für dich da sein möchte.',
      'Sie bedanken sich, wirken dabei aber verlegen, als stünden sie in deiner Schuld, wenn aus Fürsorge Einmischung oder gar Aufdringlichkeit wurde.',
    ],
    direction: 'Vom Geben zum Bitten. Deine Wärme bleibt dir. Dazu kommt die Erfahrung, dass auch du etwas bekommen darfst.',
    step: 'Wenn ich ungefragt helfen will, dann frage ich erst, ob Hilfe erwünscht ist, und bitte am selben Tag auch selbst jemanden um etwas.',
    strengths: 'Einfühlung, Großzügigkeit, Wärme, die Gabe, Menschen zu verbinden, aber auch die stille Erwartung von Dank.',
    pressure: 'Du drängst deine Hilfe auf, rechnest innerlich auf und übergehst deine eigene Erschöpfung. Du hilfst vorsorglich und merkst nicht, dass du andere damit einengst und beschämst.',
    question: 'Wen kann ich fragen, ob aus Fürsorge Einmischung oder Druck wurde? Was brauche ich gerade selbst, und wen könnte ich darum bitten?',
    contrast: 'Typ 9 richtet sich ebenfalls nach anderen, will dabei aber vor allem Ruhe. Hier geht es darum, dem anderen wichtig zu sein.',
    path: 'Tue ich Gutes, weil es dem anderen guttut, oder damit man mich braucht?',
  },
  {
    name: 'Erreichen',
    motive: 'Erfolg haben und anerkannt werden',
    portrait: [
      'Du setzt dir Ziele und kommst in Bewegung. Du merkst rasch, worauf es in einer Runde ankommt, und kannst dich darauf einstellen. Ergebnisse geben dir Schwung, Stillstand macht dich nervös.',
      'Weil so vieles gelingt, wird leicht übersehen, wie sehr dein Selbstwert an der Leistung hängt. Gefühle stellst du zurück, bis die Aufgabe erledigt ist, und dann wartet schon die nächste. Manchmal weißt du selbst nicht, was hinter dem guten Eindruck steckt.',
    ],
    fixation: 'Du glaubst insgeheim, nur so viel wert zu sein wie dein letzter Erfolg und ohne ihn übersehen zu werden. Also lieferst du ein Ergebnis nach dem anderen und zeigst dich so, wie es bei anderen gut ankommt.',
    block: 'Für das, was du fühlst, ist nie der passende Moment. Begegnungen bleiben freundlich und flach, und dein eigenes Urteil zählt weniger als der Beifall der anderen.',
    signs: [
      '„Und was kommt als Nächstes?“, kaum dass etwas geschafft ist, aus Angst, dass eine Pause als Versagen gedeutet werden könnte.',
      'Du erzählst von einem Vorhaben und lässt weg, was nicht geklappt hat. Du glaubst glänzen zu müssen, obwohl niemand einen Erfolg von dir verlangt.',
      'Sie wissen, was du tust, aber nicht, wie es dir dabei geht, wenn aus Ehrgeiz Selbstdarstellung oder gar ein Wettkampf wurde.',
    ],
    direction: 'Vom Vorzeigen zum Spüren. Dein Schwung bleibt dir. Dazu kommt ein eigenes Urteil, das ohne Beifall auskommt.',
    step: 'Wenn ich eine Aufgabe abschließe, dann warte ich fünf Minuten mit der nächsten und benenne, wie es mir geht, auch wenn es nichts zum Vorzeigen ist.',
    strengths: 'Tatkraft, Zuversicht, Anpassungsfähigkeit, die Gabe, andere mitzuziehen, aber auch Ungeduld mit Langsameren.',
    pressure: 'Du arbeitest noch mehr, beschönigst Rückschläge und verlierst den Kontakt zu dem, was du fühlst. Du glänzt vorsorglich und merkst nicht, dass du andere damit auf Abstand hältst.',
    question: 'Wen kann ich fragen, ob aus Ehrgeiz Selbstdarstellung oder Hetze wurde? Wer bin ich, wenn ich heute nichts leiste und niemand zusieht?',
    contrast: 'Typ 8 setzt sich ebenso durch, braucht dafür aber keinen Beifall. Hier zählt, wie das Ergebnis ankommt.',
    path: 'Übe ich, weil es mir ein Anliegen ist, oder damit ich etwas vorzuweisen habe?',
  },
  {
    name: 'Vertiefen',
    motive: 'Echt und unverwechselbar sein',
    portrait: [
      'Du erlebst Gefühle in vielen Schattierungen und willst ihnen auf den Grund gehen. Oberflächliches langweilt dich. Du suchst nach dem, was wirklich zu dir gehört, und möchtest ihm eine eigene Form geben.',
      'Oft begleitet dich der Eindruck, dass etwas Wesentliches fehlt und dass andere es haben. Was fern ist, leuchtet dann stärker als das, was da ist. Du willst verstanden werden und zweifelst zugleich, ob das jemandem gelingt.',
    ],
    fixation: 'Du glaubst insgeheim, dass dir etwas fehlt, was andere von Haus aus haben, und dass man dich deshalb übersieht. Also hältst du an der Sehnsucht und am Besonderen fest, damit jemand dich wirklich sieht und bleibt.',
    block: 'Das Gewöhnliche und Erreichbare erscheint dir zu wenig. So liegt das Glück immer dort, wo du gerade nicht bist, und eine Stimmung hält dich länger fest als nötig.',
    signs: [
      '„So wie bei den anderen wird es bei mir nie sein“, aus Angst, dass mit dir etwas nicht stimmt.',
      'Du gehst eine Kränkung in Gedanken immer wieder durch. Du glaubst ihr auf den Grund gehen zu müssen, obwohl du nichts Neues mehr findest.',
      'Sie wollen dich aufmuntern und merken, dass es nicht ankommt, wenn aus Tiefe Grübelei oder gar Unnahbarkeit wurde.',
    ],
    direction: 'Von der Sehnsucht zum Vorhandenen. Deine Tiefe bleibt dir. Dazu kommt die Freude an dem, was gewöhnlich und erreichbar ist.',
    step: 'Wenn ich mich mit jemandem vergleiche, dann bringe ich erst eine alltägliche Sache zu Ende und nenne etwas, das mir daran gefallen hat.',
    strengths: 'Tiefe, Ausdruckskraft, Ehrlichkeit im Gefühl, Beistand auch in schweren Stunden, aber auch Geringschätzung des Alltags.',
    pressure: 'Du ziehst dich in deine Stimmung zurück, vergleichst dich und wartest darauf, dass jemand dich findet. Du gehst vorsorglich auf Abstand und merkst nicht, dass du andere damit ratlos machst.',
    question: 'Wen kann ich fragen, ob aus Tiefe Grübelei oder Rückzug wurde? Was ist heute schon da, ohne dass etwas fehlt?',
    contrast: 'Typ 5 zieht sich auch zurück, geht dabei aber auf Abstand zu Gefühlen. Hier werden sie gerade aufgesucht.',
    path: 'Achte ich auf das, was heute da ist, oder sehne ich mich nach dem, was ich einmal erlebt habe?',
  },
  {
    name: 'Verstehen',
    motive: 'Durchblicken und unabhängig bleiben',
    portrait: [
      'Du willst wissen, wie etwas zusammenhängt, und beobachtest erst einmal in Ruhe. In deinem Gebiet kennst du dich gründlich aus. Du kommst mit wenig aus und schätzt es, wenn man dich in Ruhe lässt.',
      'Deine Kraft erscheint dir begrenzt, also teilst du sie ein. Viele Erwartungen auf einmal lassen dich zurückweichen. Was dich berührt, merkst du manchmal erst hinterher, wenn du allein bist, und andere erfahren davon kaum etwas.',
    ],
    fixation: 'Du glaubst insgeheim, dass deine Kraft nicht reicht und die Welt zu viel davon will oder dich gar vereinnahmt. Also hältst du Abstand, gibst wenig von dir preis und legst dir Wissen als Vorrat an.',
    block: 'Du bereitest dich vor, statt dich einzulassen. Gefühle verschiebst du, bis du allein bist, und dann ist der gemeinsame Moment vorbei, ohne dass jemand davon weiß.',
    signs: [
      '„Dazu müsste ich erst noch etwas nachlesen“, aus Angst, dass eine Wissenslücke auffallen könnte.',
      'Du siehst zur Uhr oder zur Tür, sobald es persönlich wird. Du glaubst deine Kräfte schonen zu müssen, obwohl niemand etwas von dir fordert.',
      'Sie erfahren erst Wochen später und nebenbei, was dich beschäftigt hat, wenn aus Zurückhaltung Verschlossenheit oder gar Kälte wurde.',
    ],
    direction: 'Vom Vorbereiten zum Mitmachen. Deine Klarheit bleibt dir. Dazu kommt der gemeinsame Moment, in dem du noch nicht alles weißt.',
    step: 'Wenn ich vor dem Reden noch etwas nachlesen will, dann sage ich erst einen unfertigen Gedanken und gebe zu, was ich noch nicht weiß.',
    strengths: 'Klarheit, Sachkenntnis, Gelassenheit, eigenständiges Denken, aber auch Rückzug, wenn Nähe gefragt ist.',
    pressure: 'Du schottest dich ab, sammelst noch mehr Wissen und schiebst das Handeln hinaus. Du ziehst dich vorsorglich zurück und merkst nicht, dass andere das als Ablehnung verstehen.',
    question: 'Wen kann ich fragen, ob aus Zurückhaltung Verschlossenheit oder Kälte wurde? Was könnte ich mitteilen oder tun, bevor ich alles weiß?',
    contrast: 'Typ 6 denkt ebenso viel nach, sucht dabei aber Halt bei anderen. Hier schafft Abstand die Sicherheit.',
    path: 'Beobachte ich, um genauer hinzusehen, oder um mich herauszuhalten?',
  },
  {
    name: 'Absichern',
    motive: 'Sicherheit und Verlässlichkeit finden',
    portrait: [
      'Du siehst früh, wo etwas schiefgehen kann, und denkst für alle mit. Wer dein Vertrauen gewonnen hat, kann auf dich zählen, auch wenn es unbequem wird. Klare Absprachen tun dir gut.',
      'Bis es so weit ist, prüfst du. Du fragst nach, wägst ab und bist dir nach einer Entscheidung oft trotzdem nicht sicher. Manche Menschen in dieser Lage werden vorsichtig, andere gehen der Angst entgegen und fordern sie heraus.',
    ],
    fixation: 'Du glaubst insgeheim, ohne Rückhalt nicht zu bestehen oder gar im Stich gelassen zu werden. Also rechnest du mit Gefahren, prüfst, wer zu dir hält, und machst dich nützlich, damit dich niemand fallen lässt.',
    block: 'Vor lauter Prüfen wird manches nicht fertig, und kein Beweis beruhigt dich lange. Deinem eigenen Urteil traust du zuletzt, auch wenn es sich schon bewährt hat.',
    signs: [
      '„Und was, wenn doch?“, obwohl die Frage schon geklärt war, aus Angst, dass du etwas Wichtiges übersehen hast.',
      'Du holst noch eine Meinung ein, obwohl du deine schon hast. Du glaubst auf alles gefasst sein zu müssen, obwohl gerade nichts droht.',
      'Sie versichern dir mehrmals dasselbe und werden dabei ungeduldig, wenn aus Vorsicht Misstrauen oder gar eine Prüfung wurde.',
    ],
    direction: 'Vom Prüfen zum eigenen Urteil. Deine Voraussicht bleibt dir. Dazu kommt das Zutrauen, auch mit einem Irrtum fertigzuwerden.',
    step: 'Wenn ich zum dritten Mal nachfrage, dann entscheide ich mit dem, was ich weiß, und notiere später, wie es ausging und was ich richtig eingeschätzt habe.',
    strengths: 'Treue, Voraussicht, Verantwortungsgefühl, ein gutes Auge für versteckte Haken, aber auch Argwohn gegenüber Neuem.',
    pressure: 'Du malst dir das Schlimmste aus, suchst nach Hintergedanken und kommst vor lauter Abwägen nicht los. Du zweifelst vorsorglich und merkst nicht, dass du andere damit kränkst.',
    question: 'Wen kann ich fragen, ob aus Vorsicht Misstrauen oder Schwarzmalerei wurde? Was spricht dafür, dass es gut geht?',
    contrast: 'Typ 1 achtet ebenso auf Regeln, weil sie richtig sind. Hier geben sie vor allem Halt.',
    path: 'Folge ich einem Lehrer, weil ich ihn geprüft habe, oder damit ich nicht selbst entscheiden muss?',
  },
  {
    name: 'Entdecken',
    motive: 'Frei sein und das Leben auskosten',
    portrait: [
      'Du siehst überall Möglichkeiten und bist im Kopf schon beim nächsten Vorhaben. Mit deiner Begeisterung steckst du andere an. Auch in verfahrenen Lagen findest du etwas, worüber man lachen oder worauf man sich freuen kann.',
      'Enge und Eintönigkeit machen dich unruhig. Wird es schmerzhaft, bist du schnell woanders, mit einem Plan, einem Scherz oder einer Ablenkung. So bleibt manches unfertig und manches Gefühl ungefühlt.',
    ],
    fixation: 'Du glaubst insgeheim, im Schmerz stecken zu bleiben oder das Beste zu versäumen, sobald du innehältst. Also sorgst du für Nachschub an Plänen, Reizen und guter Laune und lässt dir jeden Ausgang offen.',
    block: 'Was wehtut, überspringst du, und es meldet sich wieder. Weil das Nächste schon lockt, kommst du bei dem, was gerade da ist, selten ganz an, und andere spüren das.',
    signs: [
      '„Dann machen wir eben etwas anderes“, aus Angst, dass es eng oder schmerzhaft werden könnte.',
      'Du machst einen Scherz, sobald ein Gespräch ernst wird. Du glaubst die Stimmung retten zu müssen, obwohl niemand aufgeheitert werden möchte.',
      'Sie wissen nicht, ob deine Zusage gilt oder nur ein Einfall war, wenn aus Begeisterung Sprunghaftigkeit oder gar Unzuverlässigkeit wurde.',
    ],
    direction: 'Vom Weiterziehen zum Bleiben. Deine Zuversicht bleibt dir. Dazu kommt die Ruhe, etwas zu Ende zu erleben, auch wenn es wehtut.',
    step: 'Wenn mir mitten in etwas Unangenehmem ein neuer Plan einfällt, dann notiere ich ihn und bleibe noch zwei Minuten bei der Sache und bei dem, was ich spüre.',
    strengths: 'Einfallsreichtum, Zuversicht, Vielseitigkeit, Schwung, aber auch Ausweichen vor allem, was mühsam ist.',
    pressure: 'Du füllst jede Lücke, springst von einem zum anderen und redest Schwieriges klein. Du lenkst vorsorglich ab und merkst nicht, dass du andere mit ihrem Kummer allein lässt.',
    question: 'Wen kann ich fragen, ob aus Begeisterung Sprunghaftigkeit oder Flucht wurde? Was würde ich spüren, wenn ich jetzt einfach hierbliebe?',
    contrast: 'Typ 3 ist ebenso beschäftigt, will aber ankommen. Hier ist der Weg zum nächsten Erlebnis das Ziel.',
    path: 'Bin ich zuversichtlich, weil ich den Schmerz kenne, oder damit ich ihn nicht fühlen muss?',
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
      '„Bloß nichts anmerken lassen.“ aus Angst, dass etwas als Schwäche gedeutet werden könnte.',
      'Du wirst lauter oder schneller, obwohl niemand widersprochen hat. Du glaubst dich durchsetzen zu müssen, obwohl sich dir niemand in den Weg stellt.',
      'Sie sagen dir erst spät oder über Dritte, dass ihnen etwas zu viel war, wenn aus Führung Übergriffigkeit oder gar Kontrolle wurde.',
    ],
    direction: 'Vom Starksein zum Sichzeigen. Deine Kraft bleibt dir. Dazu kommt, dass andere merken, wann du selbst Beistand brauchst.',
    step: 'Wenn mich etwas trifft und ich laut werde, dann sage ich später einer vertrauten Person, was mich getroffen oder gar verletzt hat oder was ich ungerecht fand.',
    strengths: 'Mut, Entschlossenheit, Direktheit, Klarheit, Schutz für Schwächere, aber auch Rache für Ungerechtigkeiten.',
    pressure: 'Du wirst härter, überfährst andere und hältst Nachgeben für eine Niederlage. Du benutzt Härte prophylaktisch und merkst nicht, dass du andere damit verletzt und Gegendruck erzeugst.',
    question: 'Wen kann ich fragen, ob aus Führung Übergriffigkeit, Kontrolle oder Härte wurde? Wem könnte ich heute zeigen, dass mich etwas getroffen hat?',
    contrast: 'Typ 1 kämpft ebenso für das Richtige, zügelt dabei aber den Ärger. Hier darf er heraus.',
    path: 'Sage ich es so hart, weil es nötig ist, oder damit niemand merkt, was mich getroffen hat?',
  },
  {
    name: 'Ausgleichen',
    motive: 'Frieden und Verbundenheit bewahren',
    portrait: [
      'Bei dir kommen Menschen zur Ruhe. Du kannst die Sicht beider Seiten nachvollziehen und findest oft den Punkt, an dem man sich treffen kann. Aufregung um Nebensachen liegt dir nicht.',
      'Deine eigenen Wünsche gehen dabei leicht unter. Du machst mit, und erst später fällt dir auf, dass du etwas anderes wolltest. Offen widersprechen magst du nicht. Eher wirst du still, langsam oder unauffällig stur.',
    ],
    fixation: 'Du glaubst insgeheim, dass deine Wünsche die Verbindung gefährden oder gar zum Bruch führen. Also passt du dich an, glättest und nimmst dich zurück, damit alles friedlich bleibt und niemand sich abwendet.',
    block: 'Ärger und eigener Wille melden sich spät oder gar nicht. Wichtiges bleibt liegen, und andere erfahren nicht, wo du stehst, und entscheiden deshalb ohne dich.',
    signs: [
      '„Mir ist beides recht“, obwohl es nicht stimmt, aus Angst, dass dein Wunsch Unfrieden stiften könnte.',
      'Du räumst etwas auf, statt mit der wichtigen Sache anzufangen. Du glaubst noch warten zu müssen, obwohl dich niemand aufhält.',
      'Sie fragen noch einmal nach, ob dein Ja ein Ja war, wenn aus Nachgiebigkeit Unklarheit oder gar stiller Widerstand wurde.',
    ],
    direction: 'Vom Mitgehen zum Mitreden. Deine Ruhe bleibt dir. Dazu kommt eine Stimme, die auch bei Gegenwind zu hören ist.',
    step: 'Wenn mich jemand fragt, was ich möchte, dann nenne ich einen Wunsch, bevor ich zurückfrage, und lasse ihn stehen, ohne ihn gleich abzuschwächen.',
    strengths: 'Geduld, Unvoreingenommenheit, Vermittlung, eine beruhigende Art, aber auch Schweigen, wo ein Wort nötig wäre.',
    pressure: 'Du weichst aus, beschäftigst dich mit Kleinigkeiten und lässt Wichtiges liegen. Du gibst vorsorglich nach und merkst nicht, dass du andere damit im Ungewissen lässt.',
    question: 'Wen kann ich fragen, ob aus Nachgiebigkeit Unklarheit oder Sturheit wurde? Was will ich eigentlich, bevor ich die anderen frage?',
    contrast: 'Typ 2 geht aktiv auf andere zu. Hier reicht es, wenn alle in Frieden sind.',
    path: 'Sage ich Ja, weil es für mich stimmt, oder damit Ruhe ist?',
  },
];

// Same fields, in the current language.
export const TYPES = TYPES_DE.map((de, i) => Object.defineProperties({}, Object.fromEntries(
  Object.keys(de).map(key => [key, { enumerable: true, get: () => t(de[key], TYPES_EN[i][key]) }]))));
