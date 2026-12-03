// Engine explanations in German. See shared.js for the format.
// A move's effect after a move name is a noun phrase: "Besser war Springer f3: Gabel gegen …".
import {cap, form, joiner, pick, sentence} from './shared.js';

// Gender, then nominative, accusative, dative and genitive.
const PIECE = {
  p:['m', 'Bauer', 'Bauern', 'Bauern', 'Bauern'],
  n:['m', 'Springer', 'Springer', 'Springer', 'Springers'],
  b:['m', 'Läufer', 'Läufer', 'Läufer', 'Läufers'],
  r:['m', 'Turm', 'Turm', 'Turm', 'Turms'],
  q:['f', 'Dame', 'Dame', 'Dame', 'Dame'],
  k:['m', 'König', 'König', 'König', 'Königs'],
};
const PLURAL = {p:'Bauern', n:'Springer', b:'Läufer', r:'Türme', q:'Damen'};
const CASE = {nom:0, acc:1, dat:2, gen:3};
const THE = {m:['der', 'den', 'dem', 'des'], f:['die', 'die', 'der', 'der']};
const A = {m:['ein', 'einen', 'einem', 'eines'], f:['eine', 'eine', 'einer', 'einer']};
const YOUR = {m:['dein', 'deinen', 'deinem', 'deines'], f:['deine', 'deine', 'deiner', 'deiner']};
const HIS = {m:['sein', 'seinen', 'seinem', 'seines'], f:['seine', 'seine', 'seiner', 'seiner']};
const SUBJECT = {you:'Du', they:'Dein Gegner', w:'Weiß', b:'Schwarz'};
const DATIVE = {you:'dir', they:'deinem Gegner', w:'Weiß', b:'Schwarz'};
const NAME = {p:'Bauer', n:'Springer', b:'Läufer', r:'Turm', q:'Dame', k:'König'};

const list = joiner(' und ');
const gender = type => PIECE[type][0];
const noun = (type, c) => PIECE[type][CASE[c] + 1];
// Adjective ending after an article (weak) or a possessive (mixed).
const ending = (c, g, mixed) => c === 'nom' ? (g === 'm' && mixed ? 'er' : 'e') : c === 'acc' && g === 'f' ? 'e' : 'en';
// "deinen Springer auf c6", "den Springer" (the opponent's), "seinen Turm" (self, for a subject other than you).
function np(ref, c = 'acc', {self = null, adj = null} = {}) {
  const g = gender(ref.type), i = CASE[c];
  const owned = self ? (self === 'you' ? YOUR : HIS) : ref.poss === 'your' ? YOUR : null;
  const describe = adj || (ref.poss === 'color' ? (ref.color === 'w' ? 'weiß' : 'schwarz') : null);
  const words = [owned ? owned[g][i] : THE[g][i], describe && describe + ending(c, g, Boolean(owned)), noun(ref.type, c)];
  return words.filter(Boolean).join(' ') + (ref.square ? ' auf ' + ref.square : '');
}
const the = (type, c = 'acc') => `${THE[gender(type)][CASE[c]]} ${noun(type, c)}`;
const a1 = (type, c = 'acc') => `${A[gender(type)][CASE[c]]} ${noun(type, c)}`;
const which = type => gender(type) === 'f' ? 'die' : 'der';
const NUMBER = ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];
const material = (types, c) => list([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  if (n === 1) return a1(type, c);
  return c === 'gen' ? (n <= 3 ? `${n === 2 ? 'zweier' : 'dreier'} ${PLURAL[type]}` : `von ${n} ${PLURAL[type]}`) : `${NUMBER[n] || n} ${PLURAL[type]}`;
}));
const moves = n => n === 1 ? 'Zug' : 'Zügen';
const castle = w => w === 'kingside' ? 'kurz' : 'lang';
const pawn = poss => (poss === 'your' ? 'deinen' : 'den') + ' Bauern';
const stand = (to, winning) => {
  if (to === 'you') return winning ? 'gewinnst du' : 'stehst du besser';
  const who = to === 'they' ? 'dein Gegner' : SUBJECT[to];
  return winning ? `gewinnt ${who}` : `steht ${who} besser`;
};
// A fact: a noun phrase after a move, a verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Du kannst mit ${a.link} antworten` : `Das erlaubt ${a.link}`;
const lead = a => a.theirs ? `Besser für deinen Gegner war ${a.link}` : `Besser war ${a.link}`;
const own = (a, type, c = 'acc') => `${(a.p === 'you' ? YOUR : HIS)[gender(type)][CASE[c]]} ${noun(type, c)}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Kurze Rochade' : 'Lange Rochade';
    return NAME[type] + (capture ? ' schlägt auf ' : ' ') + to + (promotion ? ` (${NAME[promotion]})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:', mit Schach', double:', mit Doppelschach', discovered:', mit Abzugsschach'})[kind],
  m:{
    // What a move does.
    win:fact(a => `${a.back ? 'Rückgewinn' : 'Gewinn'} ${material(a.won, 'gen')}${a.lost.length ? ' für ' + material(a.lost, 'acc') : ''}`, 'gewinnst|gewinnt',
      a => `${material(a.won, 'acc')}${a.lost.length ? ' für ' + material(a.lost, 'acc') : ''}${a.back ? ' zurück' : ''}`),
    recapture:fact(a => `Zurückschlagen auf ${a.at.square}${a.doubled ? ', mit Doppelbauern' : ''}`, 'schlägst|schlägt',
      a => `${np(a.at)} zurück${a.doubled ? ' und ' + form(a.p, 'nimmst|nimmt') + ' Doppelbauern in Kauf' : ''}`),
    captureLoose:fact(a => 'Schlagen ' + np(a.named, 'gen', {adj:'ungedeckt'}), 'schlägst|schlägt', a => np(a.at, 'acc', {adj:'ungedeckt'})),
    captureWith:fact(a => `Schlagen ${np(a.named, 'gen')} mit ${a1(a.by, 'dat')}`, 'schlägst|schlägt', a => `${np(a.at)} mit ${a1(a.by, 'dat')}`),
    captureDoubles:fact(a => `Schlagen ${np(a.named, 'gen')}; Zurückschlagen ergibt Doppelbauern`, 'schlägst|schlägt',
      a => `${np(a.at)}; Zurückschlagen ergibt Doppelbauern`),
    capture:fact(a => 'Schlagen ' + np(a.named, 'gen'), 'schlägst|schlägt', a => np(a.at)),
    fork:fact(a => 'Gabel gegen ' + list(a.targets.map(t => np(t))), 'gabelst|gabelt', a => list(a.targets.map(t => np(t)))),
    pin:fact(a => `Fesselung ${np(a.front, 'gen')} an ${np(a.back)}`, 'fesselst|fesselt', a => `${np(a.front)} an ${np(a.back)}`),
    skewer:fact(a => `Spieß gegen ${np(a.front)} und ${np(a.back)} dahinter`, 'spießt|spießt', a => `${np(a.front)} und ${np(a.back)} dahinter auf`),
    trap:fact(a => 'Fang ' + np(a.target, 'gen'), 'fängst|fängt', a => np(a.target) + ' ein'),
    discoverAlso:fact(a => `Angriff auf ${np(a.also)} und Abzugsangriff auf ${np(a.target)}`, 'greifst|greift',
      a => `${np(a.also)} an, mit Abzugsangriff auf ${np(a.target)}`),
    discover:fact(a => 'Abzugsangriff auf ' + np(a.target), 'öffnest|öffnet', a => 'einen Abzugsangriff auf ' + np(a.target)),
    mateThreat:fact(a => 'Mattdrohung auf ' + a.square, 'drohst|droht', a => 'Matt auf ' + a.square),
    kick:fact(a => 'Vertreibung ' + np(a.target, 'gen'), 'vertreibst|vertreibt', a => np(a.target) + ' mit einem Bauern'),
    attackTempo:fact(a => 'Angriff auf ' + np(a.target), 'greifst|greift', a => np(a.target) + ' mit Tempo an'),
    attack:fact(a => 'Angriff auf ' + np(a.target), 'greifst|greift', a => np(a.target) + ' an'),
    checkKing:fact(a => 'Schach ' + np(a.king, 'dat'), 'gibst|gibt', a => np(a.king, 'dat') + ' Schach'),
    giveCheck:fact(a => a.kind === 'double' ? 'Doppelschach' : 'Abzugsschach', 'gibst|gibt', a => a.kind === 'double' ? 'Doppelschach' : 'Abzugsschach'),
    checkmate:fact(() => 'Schachmatt', 'setzt|setzt', () => 'matt'),
    // What a quiet move is for.
    castleSame:fact(a => `${castle(a.wing)}e Rochade`, 'rochierst|rochiert', a => `${castle(a.wing)}, auf dieselbe Seite wie ${np(a.king, 'nom')}: eine solide Wahl`),
    castleOpposite:fact(a => `${castle(a.wing)}e Rochade`, 'rochierst|rochiert', a => `${castle(a.wing)}, entgegengesetzt zu ${np(a.king, 'dat')}: Beide Seiten können angreifen`),
    castleSafety:fact(() => 'König in Sicherheit', 'rochierst|rochiert', a => `${castle(a.wing)} und ${form(a.p, 'bringst|bringt')} ${own(a, 'k')} in Sicherheit`),
    challenge:fact(a => `Hebel gegen den Bauern auf ${a.square}`, 'greifst|greift', a => `${pawn(a.poss)} auf ${a.square} an`),
    save:fact(a => `Rettung ${the(a.type, 'gen')}`, 'rettest|rettet', a => `${own(a, a.type)} vor ${np(a.by, 'dat')}`),
    blockPassed:fact(a => `Blockade des Freibauern auf ${a.square}`, 'blockierst|blockiert', a => `${a.poss === 'your' ? 'deinen' : 'den'} Freibauern auf ${a.square}`),
    pushPassed:{ing:() => 'Vormarsch des Freibauern', act:a => form(a.p, 'schiebst|schiebt') + ` den Freibauern nach ${a.square} vor, Richtung Umwandlung`,
      line:a => a.p === 'you' ? (a.close ? 'Dein Freibauer steht einen Schritt vor der Umwandlung.' : 'Du schiebst deinen Freibauern näher an die Umwandlung.')
        : a.close ? 'Der gegnerische Freibauer steht einen Schritt vor der Umwandlung.' : 'Dein Gegner schiebt seinen Freibauern vor: Behalte ihn im Auge.'},
    createPassed:fact(a => `ein Freibauer auf ${a.square}`, 'schaffst|schafft', a => `einen Freibauern auf ${a.square}`),
    doubleRooks:fact(a => `Verdopplung der Türme auf der ${a.file}-Linie`, 'verdoppelst|verdoppelt', a => `die Türme auf der ${a.file}-Linie`),
    seventh:fact(() => 'Turm auf der siebten Reihe', 'stellst|stellt', a => `${own(a, 'r')} auf die siebte Reihe, ein klassisch starker Platz`),
    openFile:fact(a => `Besetzung der offenen ${a.file}-Linie`, 'stellst|stellt', a => `den Turm auf die offene ${a.file}-Linie`),
    semiOpen:fact(a => `Besetzung der halboffenen ${a.file}-Linie`, 'stellst|stellt', a => `den Turm auf die halboffene ${a.file}-Linie, gegen ${np(a.facing)}`),
    outpost:fact(a => `Springer auf ${a.square}, wo ihn kein Bauer vertreiben kann`, 'stellst|stellt', a => `den Springer nach ${a.square}, wo ihn kein Bauer vertreiben kann`),
    luft:fact(() => 'Luftloch für den König', 'schaffst|schafft', a => `${own(a, 'k', 'dat')} ein Luftloch auf ${a.square}`),
    keepOff:fact(a => `${np(a.piece, 'nom')} kommt nicht nach ${a.square}`, 'hältst|hält', a => `${np(a.piece)} von ${a.square} fern`),
    connect:fact(() => 'Verbindung der Türme', 'verbindest|verbindet', () => 'die Türme, damit sie sich gegenseitig decken'),
    defend:{ing:a => `Deckung ${the(a.type, 'gen')} auf ${a.square}`,
      act:a => form(a.p, 'deckst|deckt') + ` ${(a.p === 'you' ? YOUR : HIS)[gender(a.type)][1]} hängende${gender(a.type) === 'f' ? '' : 'n'} ${noun(a.type, 'acc')} auf ${a.square}`,
      line:a => pick([`Gut, dass du ${own(a, a.type)} auf ${a.square} deckst.`, `Du deckst rechtzeitig ${own(a, a.type)} auf ${a.square}.`], a.k)},
    centerChallenge:fact(a => `Hebel gegen den Bauern auf ${a.square}`, 'gewinnst|gewinnt', a => `Raum und ${form(a.p, 'greifst|greift')} ${pawn(a.poss)} auf ${a.square} an`),
    centerBacked:fact(() => 'Raumgewinn im Zentrum', 'gewinnst|gewinnt', a => `Raum im Zentrum, gestützt vom Bauern auf ${a.square}`),
    centerBishop:fact(() => 'Besetzung des Zentrums', 'besetzt|besetzt', a => `das Zentrum und ${form(a.p, 'befreist|befreit')} ${own(a, 'b')} auf ${a.square}`),
    center:fact(() => 'Raumgewinn im Zentrum', 'gewinnst|gewinnt', () => 'Raum im Zentrum'),
    support:fact(a => `Stütze für den Bauern auf ${a.square}`, 'stützt|stützt', a => `${own(a, 'p')} auf ${a.square}`),
    chain:fact(() => 'Aufbau einer Bauernkette', 'baust|baut', a => `mit dem Bauern auf ${a.square} eine Bauernkette`),
    longDiagonal:fact(() => 'Läufer auf der langen Diagonale', 'stellst|stellt', () => 'den Läufer auf die lange Diagonale'),
    developPressure:fact(a => `Druck auf ${np(a.guard)}, ${which(a.guard.type)} ${a.ward} deckt`, 'entwickelst|entwickelt',
      a => `${the(a.type)} mit Druck auf ${np(a.guard)}, ${which(a.guard.type)} ${a.ward} deckt`),
    developAttack:fact(a => `Entwicklung mit Angriff auf ${np(a.target)}`, 'entwickelst|entwickelt', a => `${the(a.type)} mit Angriff auf ${np(a.target)}`),
    developCastleCenter:fact(a => `Entwicklung ${the(a.type, 'gen')}`, 'entwickelst|entwickelt',
      a => `${the(a.type)} Richtung ${list(a.squares)} und ${form(a.p, 'bereitest|bereitet')} die Rochade vor`),
    developCastle:fact(a => `Entwicklung ${the(a.type, 'gen')} für die Rochade`, 'entwickelst|entwickelt',
      a => `${the(a.type)} und ${form(a.p, 'bereitest|bereitet')} die ${castle(a.wing)}e Rochade vor`),
    developCenter:fact(a => `Entwicklung ${the(a.type, 'gen')} Richtung ${list(a.squares)}`, 'entwickelst|entwickelt',
      a => pick([`${the(a.type)} und ${form(a.p, 'kontrollierst|kontrolliert')} ${list(a.squares)}`,
        `${the(a.type)} zum Zentrum und ${form(a.p, 'nimmst|nimmt')} ${list(a.squares)} ins Visier`], a.k)),
    develop:fact(a => `Entwicklung ${the(a.type, 'gen')}`, 'bringst|bringt', a => `${the(a.type)} ins Spiel`),
    pressure:fact(a => `Druck auf ${np(a.guard)}, ${which(a.guard.type)} ${a.ward} deckt`, 'setzt|setzt',
      a => `${np(a.guard)} unter Druck, ${which(a.guard.type)} ${a.ward} deckt`),
    kingCenter:{ing:() => 'König Richtung Zentrum', act:a => form(a.p, 'bringst|bringt') + ' den König fürs Endspiel ins Zentrum',
      line:a => a.p === 'you' ? 'Du bringst deinen König ins Zentrum: Im Endspiel ist er eine Kampffigur.'
        : 'Dein Gegner aktiviert seinen König: Im Endspiel ist er eine Kampffigur.'},
    active:{ing:a => `Aktivierung ${the(a.type, 'gen')}`, act:a => form(a.p, 'stellst|stellt') + ` ${the(a.type)} auf ein aktiveres Feld`,
      line:a => a.p === 'you' ? `${cap(YOUR[gender(a.type)][0])} ${noun(a.type, 'nom')} steht jetzt aktiver.`
        : `${cap(np({type:a.type, poss:'their'}, 'nom', {adj:'gegnerisch'}))} steht jetzt aktiver.`},
    openDiagonal:fact(a => `freie Diagonale für den Läufer auf ${a.square}`, 'öffnest|öffnet', a => `${own(a, 'b', 'dat')} auf ${a.square} eine Diagonale`),
    fight:fact(a => `Kampf um ${a.square}`, 'kämpfst|kämpft', a => `um ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'gibst|gibt', () => 'das Rochaderecht auf'),
    loosen:fact(null, 'schwächst|schwächt', a => `die Bauern vor ${own(a, 'k', 'dat')}`),
    undevelop:fact(null, 'ziehst|zieht', a => `${the(a.type)} nach ${a.square} zurück und ${form(a.p, 'machst|macht')} die Entwicklung rückgängig`),
    blocksPawn:a => `${cap(the(a.type, 'nom'))} auf ${a.square} blockiert ${a.own === 'your' ? 'deinen' : 'den'} Bauern auf ${a.pawn}.`,
    slipMate:fact(null, 'lässt|lässt', () => 'ein erzwungenes Matt aus'),
    hang:fact(null, 'lässt|lässt', a => `${np(a.piece, 'acc', {self:a.p})} gegen ${a.link} hängen`),
    leaveHanging:fact(null, 'lässt|lässt', a => `${np(a.piece, 'acc', {self:a.p})} ungedeckt gegen ${a.link} stehen`),
    giveUp:fact(null, 'gibst|gibt', a => `${the(a.type)} für ${a1(a.captured)}${a.check ? ' mit Schach' : ''} her`),
    offer:fact(null, 'opferst|opfert', a => `${the(a.type)} auf ${a.square}${a.check ? ' mit Schach' : ''}`),
    promote:fact(null, 'wandelst|wandelt', a => `in ${a1(a.type)} um`),
    mateNext:fact(null, 'setzt|setzt', () => 'im nächsten Zug matt'),
    mateIn:fact(null, 'erzwingst|erzwingt', a => `Matt in ${a.n} ${moves(a.n)}`),
    stepOut:fact(null, 'ziehst|zieht', () => 'den König aus dem Schach'),
    blockCheck:fact(null, 'deckst|deckt', () => 'das Schach ab'),
    prepare:fact(null, 'bereitest|bereitet', a => `${a.link} vor: ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Erst muss das Schach pariert werden, und ${list(a.rest.map(t => np(t, 'nom')))} ${a.rest.length > 1 ? 'bleiben' : 'bleibt'} angegriffen.`,
    cFork:a => sentence(SUBJECT[a.p], `${form(a.p, 'kannst|kann')} nicht ${a.n === 2 ? 'beide Figuren' : 'alle Figuren'} zugleich retten`),
    cPinKing:a => `${cap(THE[gender(a.type)][0])} gefesselte ${noun(a.type, 'nom')} kann nicht ziehen, ohne den König preiszugeben.`,
    cPin:a => `Zieht ${the(a.type, 'nom')}, steht ${np(a.back, 'nom')} dahinter ungeschützt.`,
    cSkewerKing:a => `Sobald der König ausweicht, fällt ${np(a.back, 'nom')}.`,
    cSkewer:a => `Zieht ${the(a.type, 'nom')} weg, fällt ${np(a.back, 'nom')} dahinter.`,
    cTrap:a => `${cap(the(a.type, 'nom'))} hat kein sicheres Feld mehr.`,
    cDiscovered:a => `Der Zug ${the(a.type, 'gen')} öffnete die Linie für ${np(a.by)}.`,
    cLooseMoved:a => `${a.link} stellte ${the(a.type)} auf ein ungedecktes Feld.`,
    cLooseLeft:a => `${a.link} ließ ${the(a.type)} auf ${a.square} ungedeckt.`,
    cDouble:() => 'Zwei Figuren geben zugleich Schach, also hilft nur ein Königszug.',
    cRevealed:a => `${cap(the(a.type, 'nom'))} ist aus dem Weg gezogen, nun gibt ${np(a.by, 'nom')} Schach.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'verspielst|verspielt') + ' den Vorteil; die Partie ist wieder ausgeglichen'),
    swingTurn:a => `Das dreht die Partie: Jetzt ${stand(a.to, a.winning)}.`,
    swingLevel:a => `Die Partie war ausgeglichen; jetzt ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'stehst noch besser, gewinnst aber nicht mehr|steht noch besser, gewinnt aber nicht mehr')),
    swingHarder:a => a.p === 'you' ? 'Deine Stellung wird noch schwieriger.' : a.p === 'they' ? 'Die Stellung deines Gegners wird noch schwieriger.'
      : `Die Stellung von ${SUBJECT[a.p]} wird noch schwieriger.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'Matt für Weiß' : 'Matt für Schwarz',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}: ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, was das Matt abwendet.`,
    loss:a => `Das gibt ${DATIVE[a.to]} eine ${a.much ? 'viel bessere' : 'bessere'} Stellung.`,
    bestReply:a => a.p === 'you' ? `Deine beste Antwort ist ${a.link}.` : a.p === 'they' ? `Die beste Antwort deines Gegners ist ${a.link}.`
      : `Die beste Antwort für ${SUBJECT[a.p]} ist ${a.link}.`,
    mated:() => 'Schachmatt. Der König kann dem Schach nicht entkommen.',
    stalemate:() => 'Patt: Es gibt keinen legalen Zug, aber der König steht nicht im Schach.',
    allowsMate:a => a.reply ? `Du kannst mit ${a.link} mattsetzen.` : `Das erlaubt ${a.link}, Schachmatt.`,
    facingMate:a => a.p === 'you' ? 'Dir droht weiterhin ein erzwungenes Matt.' : a.p === 'they' ? 'Deinem Gegner droht weiterhin ein erzwungenes Matt.'
      : `${SUBJECT[a.p]} steht weiterhin vor einem erzwungenen Matt.`,
    haveMate:a => `Du hast jetzt ein erzwungenes Matt in ${a.n} ${moves(a.n)}.`,
    allowsMateIn:a => `Das erlaubt ${DATIVE[a.to]} ein Matt in ${a.n} ${moves(a.n)}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'verpasst|verpasst')} ${a.link}: ${a.ing}`),
    misses:a => `Das verpasst ${a.link}: ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}: Umwandlung in ${a1(a.type)}.`,
    allowsCheck:a => `${allows(a)}: Schach ${np(a.king, 'dat')}.`,
    allows:a => `${allows(a)}: ${a.ing}.`,
    stronger:() => 'Ein stärkerer Zug war möglich.',
    onlyMove:() => 'Der einzige legale Zug.',
    plainRecapture:a => `Ein einfaches Zurückschlagen ${the(a.type, 'gen')}.`,
    wasStronger:a => `${a.link} war stärker: ${a.ing}.`,
    solid:a => `Solide, aber ${a.link} war stärker: ${a.ing}.`,
    preferred:a => `Stockfish bevorzugte knapp ${a.link}: ${a.ing}.`,
    explore:() => 'Erkunde die verfügbare Engine-Fortsetzung.',
    waiting:() => 'Warte auf die Analyse dieses Zugs.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Ein Opfer, das Stockfish als korrekt bewertet.',
    great:a => a.p === 'you' ? 'Eine starke Antwort, die den gegnerischen Fehler bestraft.' : a.p === 'they' ? 'Eine starke Antwort, die deinen Fehler bestraft.'
      : 'Eine starke Antwort auf den vorherigen Fehler.',
    best:a => a.p === 'you' ? ['Du hast den besten Zug von Stockfish gefunden.', 'Genau der Zug, den Stockfish spielen würde.', 'Genau richtig: die erste Wahl der Engine.', 'Stockfishs erste Wahl in dieser Stellung.']
      : a.p === 'they' ? ['Dein Gegner hat den besten Zug von Stockfish gefunden.', 'Genau der Zug, den Stockfish spielen würde.', 'Die erste Wahl der Engine hier.', 'Stockfishs erste Wahl in dieser Stellung.']
      : ['Stockfishs erste Wahl in dieser Stellung.', 'Genau der Zug, den Stockfish spielen würde.', 'Der beste Zug der Engine hier.'],
    excellent:() => ['Ein präziser Zug, der die Stellung im Lot hält.', 'Fast so stark wie der beste Zug der Engine.', 'Nahe an der ersten Wahl der Engine.'],
    good:() => ['Ein spielbarer Zug, doch es gab eine stärkere Option.', 'Spielbar, obwohl es eine stärkere Option gab.'],
    book:() => ['Ein bekannter Eröffnungszug.', 'Gängige Eröffnungstheorie.', 'Ein Eröffnungszug der Hauptvariante.', 'Bekannte Eröffnungstheorie in dieser Stellung.'],
  },
};
