// Engine explanations in Polish. See shared.js for the format.
// "Ty" is left out, as Polish does; verbs avoid the gendered past tense.
import {cap, form, joiner, pick, sentence} from './shared.js';

// Gender, then nominative, accusative, genitive, dative and instrumental.
const PIECE = {
  p:['m', 'pion', 'piona', 'piona', 'pionowi', 'pionem'],
  n:['m', 'skoczek', 'skoczka', 'skoczka', 'skoczkowi', 'skoczkiem'],
  b:['m', 'goniec', 'gońca', 'gońca', 'gońcowi', 'gońcem'],
  r:['f', 'wieża', 'wieżę', 'wieży', 'wieży', 'wieżą'],
  q:['m', 'hetman', 'hetmana', 'hetmana', 'hetmanowi', 'hetmanem'],
  k:['m', 'król', 'króla', 'króla', 'królowi', 'królem'],
};
const CASE = {nom:0, acc:1, gen:2, dat:3, ins:4};
const YOUR = {m:['twój', 'twojego', 'twojego', 'twojemu', 'twoim'], f:['twoja', 'twoją', 'twojej', 'twojej', 'twoją']};
const SELF = {m:['swój', 'swojego', 'swojego', 'swojemu', 'swoim'], f:['swoja', 'swoją', 'swojej', 'swojej', 'swoją']};
const PLURAL = {p:['piony', 'pionów'], n:['skoczki', 'skoczków'], b:['gońce', 'gońców'], r:['wieże', 'wież'], q:['hetmany', 'hetmanów']};
const SUBJECT = {you:'', they:'Przeciwnik', w:'Białe', b:'Czarne'};
const DATIVE = {you:'ci', they:'przeciwnikowi', w:'białym', b:'czarnym'};
const NAME = {p:'Pion', n:'Skoczek', b:'Goniec', r:'Wieża', q:'Hetman', k:'Król'};

const list = joiner(' i ');
const gender = type => PIECE[type][0];
const piece = (type, c = 'acc') => PIECE[type][CASE[c] + 1];
// "twojego skoczka na c6"; the opponent's pieces need no possessive.
function np(ref, c = 'acc', {self = false, adj = null} = {}) {
  const g = gender(ref.type), i = CASE[c];
  const owner = self ? SELF[g][i] : ref.poss === 'your' ? YOUR[g][i] : '';
  const color = ref.poss === 'color' ? (ref.color === 'w' ? ' białych' : ' czarnych') : '';
  return [owner, adj?.[g], piece(ref.type, c) + color, ref.square ? 'na ' + ref.square : ''].filter(Boolean).join(' ');
}
const behind = type => gender(type) === 'm' ? 'za nim' : 'za nią';
const UNDEFENDED = {m:'niebronionego', f:'niebronioną'};
function material(types) {
  return list([...new Set(types)].map(type => {
    const n = types.filter(t => t === type).length;
    if (n === 1) return piece(type);
    if (n > 4) return n + ' ' + PLURAL[type][1];
    return (gender(type) === 'f' ? ['', '', 'dwie', 'trzy', 'cztery'] : ['', '', 'dwa', 'trzy', 'cztery'])[n] + ' ' + PLURAL[type][0];
  }));
}
const gain = a => material(a.won) + (a.lost.length ? ' za ' + material(a.lost) : '');
const moves = n => n === 1 ? 'ruchu' : 'ruchach';
const wing = w => w === 'kingside' ? 'krótką' : 'długą';
const pawn = (poss, c = 'acc') => (poss === 'your' ? YOUR.m[CASE[c]] + ' ' : '') + piece('p', c);
// A fact: its clause after a move and its verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Możesz odpowiedzieć ruchem ${a.link}` : `To umożliwia ruch ${a.link}`;
const lead = a => a.theirs ? `Najlepszy ruch przeciwnika to ${a.link}` : `Lepiej było zagrać ${a.link}`;
const better = (to, winning) => to === 'you' ? (winning ? 'wygrywasz' : 'stoisz lepiej')
  : SUBJECT[to].toLowerCase() + ' ' + form(to, winning ? '|wygrywa|wygrywają' : '|stoi lepiej|stoją lepiej');
const whose = p => p === 'they' ? 'przeciwnika' : p === 'w' ? 'białych' : 'czarnych';

export default {
  label({piece:type, capture, to, promotion, castle}) {
    if (castle) return castle === 'kingside' ? 'Krótka roszada' : 'Długa roszada';
    return NAME[type] + (capture ? ' bije na ' : ' ') + to + (promotion ? ` (${piece(promotion, 'nom')})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' z szachem', double:' z podwójnym szachem', discovered:' z szachem z odsłony'})[kind],
  m:{
    // What a move does.
    win:fact(a => (a.back ? 'odzyskując ' : 'zdobywając ') + gain(a), a => a.back ? 'odzyskujesz|odzyskuje|odzyskują' : 'zdobywasz|zdobywa|zdobywają', gain),
    recapture:fact(a => 'odbijając ' + np(a.named) + (a.doubled ? ' i godząc się na zdublowane piony' : ''), 'odbijasz|odbija|odbijają',
      a => np(a.at) + (a.doubled ? ', godząc się na zdublowane piony' : '')),
    captureLoose:fact(a => 'zbijając ' + np(a.named, 'acc', {adj:UNDEFENDED}), 'zbijasz|zbija|zbijają', a => np(a.at, 'acc', {adj:UNDEFENDED})),
    captureWith:fact(a => `zbijając ${np(a.named)} ${piece(a.by, 'ins')}`, 'zbijasz|zbija|zbijają', a => `${np(a.at)} ${piece(a.by, 'ins')}`),
    captureDoubles:fact(a => `zbijając ${np(a.named)}: odbicie zdubluje ${a.pawns.poss === 'your' ? 'twoje ' : ''}piony`, 'zbijasz|zbija|zbijają',
      a => `${np(a.at)}: odbicie zdubluje ${a.pawns.poss === 'your' ? 'twoje ' : ''}piony`),
    capture:fact(a => 'zbijając ' + np(a.named), 'zbijasz|zbija|zbijają', a => np(a.at)),
    fork:fact(a => 'z widełkami na ' + list(a.targets.map(t => np(t))), 'robisz|robi|robią', a => 'widełki na ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `wiążąc ${np(a.front)}: ${behind(a.front.type)} ${np(a.back, 'nom')}`, 'wiążesz|wiąże|wiążą',
      a => `${np(a.front)}: ${behind(a.front.type)} ${np(a.back, 'nom')}`),
    skewer:fact(a => `atakując szpilą ${np(a.front)} i ${np(a.back)} ${behind(a.front.type)}`, 'atakujesz|atakuje|atakują',
      a => `szpilą ${np(a.front)} i ${np(a.back)} ${behind(a.front.type)}`),
    trap:fact(a => 'łapiąc ' + np(a.target), 'łapiesz|łapie|łapią', a => np(a.target)),
    discoverAlso:fact(a => `atakując ${np(a.also)} i z odsłony ${np(a.target)}`, 'atakujesz|atakuje|atakują',
      a => `${np(a.also)} i z odsłony ${np(a.target)}`),
    discover:fact(a => 'odsłaniając atak na ' + np(a.target), 'odsłaniasz|odsłania|odsłaniają', a => 'atak na ' + np(a.target)),
    mateThreat:fact(a => 'grożąc matem na ' + a.square, 'grozisz|grozi|grożą', a => 'matem na ' + a.square),
    kick:fact(a => 'przeganiając ' + np(a.target), 'przeganiasz|przegania|przeganiają', a => 'pionem ' + np(a.target)),
    attackTempo:fact(a => 'atakując ' + np(a.target), 'atakujesz|atakuje|atakują', a => `${np(a.target)} z tempem`),
    attack:fact(a => 'atakując ' + np(a.target), 'atakujesz|atakuje|atakują', a => np(a.target)),
    checkKing:fact(a => 'szachując ' + np(a.king), 'szachujesz|szachuje|szachują', a => np(a.king)),
    giveCheck:fact(a => a.kind === 'double' ? 'dając podwójnego szacha' : 'dając szacha z odsłony', 'dajesz|daje|dają',
      a => a.kind === 'double' ? 'podwójnego szacha' : 'szacha z odsłony'),
    checkmate:fact(() => 'dając mata', 'dajesz|daje|dają', () => 'mata'),
    // What a quiet move is for.
    castleSame:fact(a => `robiąc ${wing(a.wing)} roszadę`, 'robisz|robi|robią', a => `${wing(a.wing)} roszadę na to samo skrzydło co ${
      a.king.poss === 'your' ? 'ty' : a.king.poss === 'color' ? (a.king.color === 'w' ? 'białe' : 'czarne') : 'przeciwnik'}: solidny wybór`),
    castleOpposite:fact(a => `robiąc ${wing(a.wing)} roszadę`, 'robisz|robi|robią', a => `${wing(a.wing)} roszadę: królowie na różnych skrzydłach, obie strony mogą atakować`),
    castleSafety:fact(() => 'chowając króla w bezpiecznym miejscu', 'robisz|robi|robią', a => `${wing(a.wing)} roszadę, chowając króla w bezpiecznym miejscu`),
    challenge:fact(a => `atakując piona na ${a.square}`, 'atakujesz|atakuje|atakują', a => `${pawn(a.poss)} na ${a.square}`),
    save:fact(a => `wycofując ${piece(a.type)} spod ataku`, 'ratujesz|ratuje|ratują',
      a => `${SELF[gender(a.type)][1]} ${piece(a.type)} przed ${np(a.by, 'ins')}`),
    blockPassed:fact(a => `blokując wolnego piona na ${a.square}`, 'blokujesz|blokuje|blokują',
      a => `${a.poss === 'your' ? 'twojego ' : ''}wolnego piona na ${a.square}`),
    pushPassed:{ing:() => 'pchając wolnego piona', act:a => form(a.p, 'pchasz|pcha|pchają') + ` wolnego piona na ${a.square}, bliżej promocji`,
      line:a => a.p === 'you' ? (a.close ? 'Twój wolny pion jest o krok od promocji.' : 'Pchasz wolnego piona bliżej promocji.')
        : a.close ? 'Wolny pion przeciwnika jest o krok od promocji.' : 'Przeciwnik pcha wolnego piona: miej go na oku.'},
    createPassed:fact(a => `tworząc wolnego piona na ${a.square}`, 'tworzysz|tworzy|tworzą', a => `wolnego piona na ${a.square}`),
    doubleRooks:fact(a => `dublując wieże na linii ${a.file}`, 'dublujesz|dubluje|dublują', a => `wieże na linii ${a.file}`),
    seventh:fact(() => 'wchodząc wieżą na siódmą linię', 'stawiasz|stawia|stawiają', () => 'wieżę na siódmej linii, klasycznie mocnym miejscu'),
    openFile:fact(a => `zajmując otwartą linię ${a.file}`, 'stawiasz|stawia|stawiają', a => `wieżę na otwartej linii ${a.file}`),
    semiOpen:fact(a => `zajmując półotwartą linię ${a.file}`, 'stawiasz|stawia|stawiają', a => `wieżę na półotwartej linii ${a.file}, naprzeciw ${np(a.facing, 'gen')}`),
    outpost:fact(a => `zajmując ${a.square}, skąd pion skoczka nie przegoni`, 'stawiasz|stawia|stawiają', a => `skoczka na ${a.square}, skąd pion go nie przegoni`),
    luft:fact(() => 'robiąc królowi lufcik', 'robisz|robi|robią', a => `królowi lufcik na ${a.square}`),
    keepOff:fact(a => `nie wpuszczając ${np(a.piece, 'gen')} na ${a.square}`, 'nie wpuszczasz|nie wpuszcza|nie wpuszczają', a => `${np(a.piece, 'gen')} na ${a.square}`),
    connect:fact(() => 'łącząc wieże', 'łączysz|łączy|łączą', () => 'wieże, by broniły się nawzajem'),
    defend:{ing:a => `broniąc ${piece(a.type, 'gen')} na ${a.square}`,
      act:a => form(a.p, 'bronisz|broni|bronią') + ` ${gender(a.type) === 'f' ? 'wiszącej' : 'wiszącego'} ${piece(a.type, 'gen')} na ${a.square}`,
      line:a => pick([`Dobrze, że bronisz ${piece(a.type, 'gen')} na ${a.square}.`, `W porę bronisz ${piece(a.type, 'gen')} na ${a.square}.`], a.k)},
    centerChallenge:fact(a => `atakując piona na ${a.square}`, 'zdobywasz|zdobywa|zdobywają', a => `przestrzeń, atakując ${pawn(a.poss)} na ${a.square}`),
    centerBacked:fact(() => 'zdobywając przestrzeń w centrum', 'zdobywasz|zdobywa|zdobywają', a => `przestrzeń w centrum przy wsparciu piona ${a.square}`),
    centerBishop:fact(() => 'zajmując centrum', 'zajmujesz|zajmuje|zajmują', a => `centrum, uwalniając gońca na ${a.square}`),
    center:fact(() => 'zdobywając przestrzeń w centrum', 'zdobywasz|zdobywa|zdobywają', () => 'przestrzeń w centrum'),
    support:fact(a => `wspierając piona na ${a.square}`, 'wspierasz|wspiera|wspierają', a => `${pawn(a.own)} na ${a.square}`),
    chain:fact(() => 'budując łańcuch pionów', 'budujesz|buduje|budują', a => `łańcuch pionów z pionem na ${a.square}`),
    longDiagonal:fact(() => 'stawiając gońca na długiej przekątnej', 'stawiasz|stawia|stawiają', () => 'gońca na długiej przekątnej'),
    developPressure:fact(a => `naciskając na ${np(a.guard)}, obrońcę ${a.ward}`, 'rozwijasz|rozwija|rozwijają',
      a => `${piece(a.type)}, naciskając na ${np(a.guard)}, obrońcę ${a.ward}`),
    developAttack:fact(a => `rozwijając figurę z atakiem na ${np(a.target)}`, 'rozwijasz|rozwija|rozwijają',
      a => `${piece(a.type)} z atakiem na ${np(a.target)}`),
    developCastleCenter:fact(a => `rozwijając ${piece(a.type)}`, 'rozwijasz|rozwija|rozwijają',
      a => `${piece(a.type)} w stronę ${list(a.squares)}, szykując roszadę`),
    developCastle:fact(a => `rozwijając ${piece(a.type)} i szykując roszadę`, 'rozwijasz|rozwija|rozwijają',
      a => `${piece(a.type)}, szykując ${wing(a.wing)} roszadę`),
    developCenter:fact(a => `rozwijając ${piece(a.type)} w stronę ${list(a.squares)}`, 'rozwijasz|rozwija|rozwijają',
      a => pick([`${piece(a.type)}, kontrolując ${list(a.squares)}`, `${piece(a.type)} ku centrum, celując w ${list(a.squares)}`], a.k)),
    develop:fact(a => `rozwijając ${piece(a.type)}`, 'wprowadzasz|wprowadza|wprowadzają', a => `${piece(a.type)} do gry`),
    pressure:fact(a => `naciskając na ${np(a.guard)}, obrońcę ${a.ward}`, 'naciskasz|naciska|naciskają', a => `na ${np(a.guard)}, obrońcę ${a.ward}`),
    kingCenter:{ing:() => 'prowadząc króla do centrum', act:a => form(a.p, 'prowadzisz|prowadzi|prowadzą') + ' króla do centrum na końcówkę',
      line:a => a.p === 'you' ? 'Prowadzisz króla do centrum: w końcówce to figura bojowa.'
        : 'Przeciwnik aktywuje króla: w końcówce to figura bojowa.'},
    active:{ing:a => `aktywując ${piece(a.type)}`, act:a => form(a.p, 'przenosisz|przenosi|przenoszą') + ` ${piece(a.type)} na aktywniejsze pole`,
      line:a => a.p === 'you' ? `${cap(YOUR[gender(a.type)][0])} ${piece(a.type, 'nom')} stoi teraz aktywniej.`
        : `${cap(piece(a.type, 'nom'))} przeciwnika stoi teraz aktywniej.`},
    openDiagonal:fact(a => `otwierając przekątną gońcowi na ${a.square}`, 'otwierasz|otwiera|otwierają', a => `przekątną gońcowi na ${a.square}`),
    fight:fact(a => `walcząc o ${a.square}`, 'walczysz|walczy|walczą', a => `o pole ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'tracisz|traci|tracą', () => 'prawo do roszady'),
    loosen:fact(null, 'osłabiasz|osłabia|osłabiają', () => 'osłonę pionową króla'),
    undevelop:fact(null, 'cofasz|cofa|cofają', a => `${piece(a.type)} na ${a.square}, cofając rozwój`),
    blocksPawn:a => `${cap(piece(a.type, 'nom'))} na ${a.square} blokuje ${a.own === 'your' ? 'twojego ' : ''}piona na ${a.pawn}.`,
    slipMate:fact(null, 'wypuszczasz|wypuszcza|wypuszczają', () => 'wymuszonego mata'),
    hang:fact(null, 'podstawiasz|podstawia|podstawiają', a => `${np(a.piece, 'acc', {self:true})} pod ruch ${a.link}`),
    leaveHanging:fact(null, 'zostawiasz|zostawia|zostawiają', a => `${np(a.piece, 'acc', {self:true})} bez obrony przed ruchem ${a.link}`),
    giveUp:fact(null, 'oddajesz|oddaje|oddają', a => `${piece(a.type)} za ${piece(a.captured)}${a.check ? ' z szachem' : ''}`),
    offer:fact(null, 'poświęcasz|poświęca|poświęcają', a => `${piece(a.type)} na ${a.square}${a.check ? ' z szachem' : ''}`),
    promote:fact(null, 'promujesz|promuje|promują', a => `piona na ${piece(a.type)}`),
    mateNext:fact(null, 'dajesz|daje|dają', () => 'mata w następnym ruchu'),
    mateIn:fact(null, 'wymuszasz|wymusza|wymuszają', a => `mata w ${a.n} ${moves(a.n)}`),
    stepOut:fact(null, 'uciekasz|ucieka|uciekają', () => 'królem spod szacha'),
    blockCheck:fact(null, 'zasłaniasz się|zasłania się|zasłaniają się', () => 'przed szachem'),
    prepare:fact(null, 'przygotowujesz|przygotowuje|przygotowują', a => `ruch ${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Najpierw trzeba odpowiedzieć na szacha, a ${list(a.rest.map(t => np(t, 'nom')))} ${a.rest.length > 1 ? 'zostają' : 'zostaje'} pod atakiem.`,
    cFork:a => sentence(SUBJECT[a.p], `nie ${form(a.p, 'możesz|może|mogą')} uratować ${a.n === 2 ? 'obu figur' : 'wszystkich figur'} naraz`),
    cPinKing:a => `${gender(a.type) === 'm' ? 'Związany' : 'Związana'} ${piece(a.type, 'nom')} nie może odejść, nie odsłaniając króla.`,
    cPin:a => `Jeśli ${piece(a.type, 'nom')} odejdzie, ${np(a.back, 'nom')} ${behind(a.type)} zostanie ${gender(a.back.type) === 'f' ? 'odsłonięta' : 'odsłonięty'}.`,
    cSkewerKing:a => `Gdy król się odsunie, można zbić ${np(a.back)}.`,
    cSkewer:a => `Jeśli ${piece(a.type, 'nom')} odejdzie, można zbić ${np(a.back)} ${behind(a.type)}.`,
    cTrap:a => `${cap(piece(a.type, 'nom'))} nie ma już bezpiecznego pola.`,
    cDiscovered:a => `Ruch ${piece(a.type, 'ins')} otworzył linię dla ${np(a.by, 'gen')}.`,
    cLooseMoved:a => `Ruch ${a.link} postawił ${piece(a.type)} na niebronionym polu.`,
    cLooseLeft:a => `Ruch ${a.link} zostawił ${piece(a.type)} na ${a.square} bez obrony.`,
    cDouble:() => 'Szachują dwie figury naraz, więc ratunkiem jest tylko ruch królem.',
    cRevealed:a => `${cap(piece(a.type, 'nom'))} ${gender(a.type) === 'm' ? 'zszedł' : 'zeszła'} z linii, więc teraz szachuje ${np(a.by, 'nom')}.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'tracisz|traci|tracą') + ' przewagę; pozycja znów jest równa'),
    swingTurn:a => `Gra się odwraca: teraz ${better(a.to, a.winning)}.`,
    swingLevel:a => `Pozycja była równa; teraz ${better(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'nadal stoisz lepiej, ale już nie wygrywasz|nadal stoi lepiej, ale już nie wygrywa|nadal stoją lepiej, ale już nie wygrywają')),
    swingHarder:a => a.p === 'you' ? 'Twoja pozycja staje się jeszcze trudniejsza.' : `Pozycja ${whose(a.p)} staje się jeszcze trudniejsza.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'mat dla białych' : 'mat dla czarnych',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, co zapobiega matowi.`,
    loss:a => `To daje ${DATIVE[a.to]} ${a.much ? 'znacznie lepszą' : 'lepszą'} pozycję.`,
    bestReply:a => a.p === 'you' ? `Twoja najlepsza odpowiedź to ${a.link}.` : `Najlepsza odpowiedź ${whose(a.p)} to ${a.link}.`,
    mated:() => 'Mat. Król nie może uniknąć szacha.',
    stalemate:() => 'Pat: nie ma legalnych ruchów, a król nie jest szachowany.',
    allowsMate:a => `${allows(a)}, mat.`,
    facingMate:a => a.p === 'you' ? 'Nadal grozi ci wymuszony mat.' : `${cap(DATIVE[a.p])} nadal grozi wymuszony mat.`,
    haveMate:a => `Masz teraz wymuszonego mata w ${a.n} ${moves(a.n)}.`,
    allowsMateIn:a => `To pozwala ${DATIVE[a.to]} zamatować w ${a.n} ${moves(a.n)}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'przegapiasz|przegapia|przegapiają')} ruch ${a.link}, ${a.ing}`),
    misses:a => `To pomija ruch ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, z promocją na ${piece(a.type)}.`,
    allowsCheck:a => `${allows(a)}, z szachem ${a.king.poss === 'your' ? 'twojemu królowi' : 'królowi'}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Był dostępny silniejszy ruch.',
    onlyMove:() => 'Jedyny legalny ruch.',
    plainRecapture:a => `Zwykłe odbicie ${piece(a.type, 'gen')}.`,
    wasStronger:a => `Ruch ${a.link} był silniejszy, ${a.ing}.`,
    solid:a => `Solidnie, ale ruch ${a.link} był silniejszy, ${a.ing}.`,
    preferred:a => `Stockfish nieco wolał ${a.link}, ${a.ing}.`,
    explore:() => 'Przejrzyj dostępną kontynuację silnika.',
    waiting:() => 'Oczekiwanie na analizę tego ruchu.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Ofiara, którą Stockfish uznaje za poprawną.',
    great:a => a.p === 'you' ? 'Silna odpowiedź wykorzystująca błąd przeciwnika.' : a.p === 'they' ? 'Silna odpowiedź wykorzystująca twój błąd.' : 'Silna odpowiedź na poprzedni błąd.',
    best:a => a.p === 'you' ? ['Udało ci się znaleźć najlepszy ruch Stockfisha.', 'Dokładnie tak zagrałby Stockfish.', 'W punkt: pierwszy wybór silnika.', 'Pierwszy wybór Stockfisha w tej pozycji.']
      : a.p === 'they' ? ['Przeciwnik znalazł najlepszy ruch Stockfisha.', 'Dokładnie tak zagrałby Stockfish.', 'Pierwszy wybór silnika w tej pozycji.', 'Pierwszy wybór Stockfisha w tej pozycji.']
      : ['Pierwszy wybór Stockfisha w tej pozycji.', 'Dokładnie tak zagrałby Stockfish.', 'Najlepszy ruch silnika w tej pozycji.'],
    excellent:() => ['Precyzyjny ruch utrzymujący pozycję.', 'Niemal tak silny jak najlepszy ruch silnika.', 'Blisko pierwszego wyboru silnika.'],
    good:() => ['Ruch grywalny, ale była silniejsza opcja.', 'Da się zagrać, choć była silniejsza opcja.'],
    book:() => ['Znany ruch debiutowy.', 'Standardowa teoria debiutów.', 'Ruch z głównego wariantu debiutu.', 'Znana teoria debiutowa w tej pozycji.'],
  },
};
