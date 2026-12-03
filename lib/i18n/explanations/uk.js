// Engine explanations in Ukrainian. See shared.js for the format.
import {cap, form, joiner, pick, sentence} from './shared.js';

// Gender, then nominative, accusative, genitive, dative and instrumental.
const PIECE = {
  p:['m', 'пішак', 'пішака', 'пішака', 'пішаку', 'пішаком'],
  n:['m', 'кінь', 'коня', 'коня', 'коню', 'конем'],
  b:['m', 'слон', 'слона', 'слона', 'слону', 'слоном'],
  r:['f', 'тура', 'туру', 'тури', 'турі', 'турою'],
  q:['m', 'ферзь', 'ферзя', 'ферзя', 'ферзю', 'ферзем'],
  k:['m', 'король', 'короля', 'короля', 'королю', 'королем'],
};
const CASE = {nom:0, acc:1, gen:2, dat:3, ins:4};
const YOUR = {m:['ваш', 'вашого', 'вашого', 'вашому', 'вашим'], f:['ваша', 'вашу', 'вашої', 'вашій', 'вашою']};
const SELF = {m:['свій', 'свого', 'свого', 'своєму', 'своїм'], f:['своя', 'свою', 'своєї', 'своїй', 'своєю']};
const PLURAL = {p:['пішаки', 'пішаків'], n:['коні', 'коней'], b:['слони', 'слонів'], r:['тури', 'тур'], q:['ферзі', 'ферзів']};
const SUBJECT = {you:'Ви', they:'Суперник', w:'Білі', b:'Чорні'};
const DATIVE = {you:'вам', they:'супернику', w:'білим', b:'чорним'};
const NAME = {p:'Пішак', n:'Кінь', b:'Слон', r:'Тура', q:'Ферзь', k:'Король'};

const list = joiner(' і ');
const gender = type => PIECE[type][0];
const piece = (type, c = 'acc') => PIECE[type][CASE[c] + 1];
// "вашого коня на c6"; the opponent's pieces need no possessive.
function np(ref, c = 'acc', {self = false, adj = null} = {}) {
  const g = gender(ref.type), i = CASE[c];
  const owner = self ? SELF[g][i] : ref.poss === 'your' ? YOUR[g][i] : '';
  const color = ref.poss === 'color' ? (ref.color === 'w' ? ' білих' : ' чорних') : '';
  return [owner, adj?.[g], piece(ref.type, c) + color, ref.square ? 'на ' + ref.square : ''].filter(Boolean).join(' ');
}
const behind = type => gender(type) === 'm' ? 'за ним' : 'за нею';
const UNDEFENDED = {m:'незахищеного', f:'незахищену'};
const HANGING = {m:'беззахисного', f:'беззахисну'};
function material(types) {
  return list([...new Set(types)].map(type => {
    const n = types.filter(t => t === type).length;
    if (n === 1) return piece(type);
    if (n > 4) return n + ' ' + PLURAL[type][1];
    return (gender(type) === 'f' ? ['', '', 'дві', 'три', 'чотири'] : ['', '', 'два', 'три', 'чотири'])[n] + ' ' + PLURAL[type][0];
  }));
}
const gain = a => material(a.won) + (a.lost.length ? ' за ' + material(a.lost) : '');
const moves = n => n % 10 === 1 && n % 100 !== 11 ? 'хід' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'ходи' : 'ходів';
const wing = w => w === 'kingside' ? 'коротку' : 'довгу';
const pawn = (poss, c = 'acc') => (poss === 'your' ? YOUR.m[CASE[c]] + ' ' : '') + piece('p', c);
// A fact: its clause after a move and its verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Ви можете відповісти ходом ${a.link}` : `Це дозволяє хід ${a.link}`;
const lead = a => a.theirs ? `У суперника кращим був хід ${a.link}` : `Кращим був хід ${a.link}`;
const better = (to, winning) => SUBJECT[to].toLowerCase() + ' ' + form(to, winning ? 'виграєте|виграє|виграють' : 'стоїте краще|стоїть краще|стоять краще');
const whose = p => p === 'they' ? 'суперника' : p === 'w' ? 'білих' : 'чорних';

export default {
  label({piece:type, capture, to, promotion, castle}) {
    if (castle) return castle === 'kingside' ? 'Коротка рокіровка' : 'Довга рокіровка';
    return NAME[type] + (capture ? ' бере на ' : ' ') + to + (promotion ? ` (${piece(promotion, 'nom')})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' із шахом', double:' з подвійним шахом', discovered:' з розкритим шахом'})[kind],
  m:{
    // What a move does.
    win:fact(a => (a.back ? 'відіграючи ' : 'виграючи ') + gain(a), a => a.back ? 'відіграєте|відіграє|відіграють' : 'виграєте|виграє|виграють', gain),
    recapture:fact(a => 'забираючи назад ' + np(a.named) + (a.doubled ? ' і погоджуючись на здвоєних пішаків' : ''), 'забираєте|забирає|забирають',
      a => 'назад ' + np(a.at) + (a.doubled ? ', отримуючи здвоєних пішаків' : '')),
    captureLoose:fact(a => 'забираючи ' + np(a.named, 'acc', {adj:UNDEFENDED}), 'забираєте|забирає|забирають', a => np(a.at, 'acc', {adj:UNDEFENDED})),
    captureWith:fact(a => `забираючи ${np(a.named)} ${piece(a.by, 'ins')}`, 'забираєте|забирає|забирають', a => `${np(a.at)} ${piece(a.by, 'ins')}`),
    captureDoubles:fact(a => `забираючи ${np(a.named)}: взяття у відповідь здвоїть ${a.pawns.poss === 'your' ? 'ваших ' : ''}пішаків`, 'забираєте|забирає|забирають',
      a => `${np(a.at)}: взяття у відповідь здвоїть ${a.pawns.poss === 'your' ? 'ваших ' : ''}пішаків`),
    capture:fact(a => 'забираючи ' + np(a.named), 'забираєте|забирає|забирають', a => np(a.at)),
    fork:fact(a => 'з виделкою на ' + list(a.targets.map(t => np(t))), 'ставите|ставить|ставлять', a => 'виделку на ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `зв’язуючи ${np(a.front)}: ${behind(a.front.type)} ${np(a.back, 'nom')}`, 'зв’язуєте|зв’язує|зв’язують',
      a => `${np(a.front)}: ${behind(a.front.type)} ${np(a.back, 'nom')}`),
    skewer:fact(a => `наскрізним ударом по ${np(a.front, 'dat')} і ${np(a.back, 'dat')} ${behind(a.front.type)}`, 'завдаєте|завдає|завдають',
      a => `наскрізного удару по ${np(a.front, 'dat')} і ${np(a.back, 'dat')} ${behind(a.front.type)}`),
    trap:fact(a => 'ловлячи ' + np(a.target), 'ловите|ловить|ловлять', a => np(a.target)),
    discoverAlso:fact(a => `нападаючи на ${np(a.also)} і розкритим нападом на ${np(a.target)}`, 'нападаєте|нападає|нападають',
      a => `на ${np(a.also)} і розкритим нападом на ${np(a.target)}`),
    discover:fact(a => 'з розкритим нападом на ' + np(a.target), 'відкриваєте|відкриває|відкривають', a => 'розкритий напад на ' + np(a.target)),
    mateThreat:fact(a => 'загрожуючи матом на ' + a.square, 'загрожуєте|загрожує|загрожують', a => 'матом на ' + a.square),
    kick:fact(a => 'проганяючи ' + np(a.target), 'проганяєте|проганяє|проганяють', a => 'пішаком ' + np(a.target)),
    attackTempo:fact(a => 'нападаючи на ' + np(a.target), 'нападаєте|нападає|нападають', a => `на ${np(a.target)} з темпом`),
    attack:fact(a => 'нападаючи на ' + np(a.target), 'нападаєте|нападає|нападають', a => 'на ' + np(a.target)),
    checkKing:fact(a => 'оголошуючи шах ' + np(a.king, 'dat'), 'оголошуєте|оголошує|оголошують', a => 'шах ' + np(a.king, 'dat')),
    giveCheck:fact(a => a.kind === 'double' ? 'оголошуючи подвійний шах' : 'оголошуючи розкритий шах', 'оголошуєте|оголошує|оголошують',
      a => a.kind === 'double' ? 'подвійний шах' : 'розкритий шах'),
    checkmate:fact(() => 'ставлячи мат', 'ставите|ставить|ставлять', () => 'мат'),
    // What a quiet move is for.
    castleSame:fact(a => `роблячи ${wing(a.wing)} рокіровку`, 'робите|робить|роблять', a => `${wing(a.wing)} рокіровку на той самий фланг, що й ${
      a.king.poss === 'your' ? 'ви' : a.king.poss === 'color' ? (a.king.color === 'w' ? 'білі' : 'чорні') : 'суперник'}: надійний вибір`),
    castleOpposite:fact(a => `роблячи ${wing(a.wing)} рокіровку`, 'робите|робить|роблять', a => `${wing(a.wing)} рокіровку: королі на різних флангах, атакувати можуть обидва`),
    castleSafety:fact(() => 'ховаючи короля в безпеку', 'робите|робить|роблять', a => `${wing(a.wing)} рокіровку, ховаючи короля в безпеку`),
    challenge:fact(a => `підриваючи пішака на ${a.square}`, 'підриваєте|підриває|підривають', a => `${pawn(a.poss)} на ${a.square}`),
    save:fact(a => `виводячи ${piece(a.type)} з-під удару`, 'виводите|виводить|виводять',
      a => `${SELF[gender(a.type)][1]} ${piece(a.type)} з-під удару ${np(a.by, 'gen')}`),
    blockPassed:fact(a => `блокуючи прохідного пішака на ${a.square}`, 'блокуєте|блокує|блокують',
      a => `${a.poss === 'your' ? 'вашого ' : ''}прохідного пішака на ${a.square}`),
    pushPassed:{ing:() => 'просуваючи прохідного пішака', act:a => form(a.p, 'просуваєте|просуває|просувають') + ` прохідного пішака на ${a.square}, ближче до перетворення`,
      line:a => a.p === 'you' ? (a.close ? 'Ваш прохідний пішак за крок від перетворення.' : 'Ви просуваєте прохідного пішака ближче до перетворення.')
        : a.close ? 'Прохідний пішак суперника за крок від перетворення.' : 'Суперник просуває прохідного пішака: стежте за ним.'},
    createPassed:fact(a => `створюючи прохідного пішака на ${a.square}`, 'створюєте|створює|створюють', a => `прохідного пішака на ${a.square}`),
    doubleRooks:fact(a => `здвоюючи тури на вертикалі ${a.file}`, 'здвоюєте|здвоює|здвоюють', a => `тури на вертикалі ${a.file}`),
    seventh:fact(() => 'виводячи туру на сьому горизонталь', 'ставите|ставить|ставлять', () => 'туру на сьому горизонталь, класичну сильну позицію'),
    openFile:fact(a => `займаючи відкриту вертикаль ${a.file}`, 'ставите|ставить|ставлять', a => `туру на відкриту вертикаль ${a.file}`),
    semiOpen:fact(a => `займаючи напіввідкриту вертикаль ${a.file}`, 'ставите|ставить|ставлять', a => `туру на напіввідкриту вертикаль ${a.file}, навпроти ${np(a.facing, 'gen')}`),
    outpost:fact(a => `займаючи ${a.square}, звідки коня не прогнати пішаком`, 'ставите|ставить|ставлять', a => `коня на ${a.square}, звідки його не прогнати пішаком`),
    luft:fact(() => 'роблячи королю кватирку', 'робите|робить|роблять', a => `королю кватирку на ${a.square}`),
    keepOff:fact(a => `не пускаючи ${np(a.piece)} на ${a.square}`, 'не пускаєте|не пускає|не пускають', a => `${np(a.piece)} на ${a.square}`),
    connect:fact(() => 'з’єднуючи тури', 'з’єднуєте|з’єднує|з’єднують', () => 'тури, щоб вони захищали одна одну'),
    defend:{ing:a => `захищаючи ${piece(a.type)} на ${a.square}`,
      act:a => form(a.p, 'захищаєте|захищає|захищають') + ` ${HANGING[gender(a.type)]} ${piece(a.type)} на ${a.square}`,
      line:a => pick([`Добре, що ви захистили ${piece(a.type)} на ${a.square}.`, `Ви вчасно захищаєте ${piece(a.type)} на ${a.square}.`], a.k)},
    centerChallenge:fact(a => `підриваючи пішака на ${a.square}`, 'здобуваєте|здобуває|здобувають', a => `простір, підриваючи ${pawn(a.poss)} на ${a.square}`),
    centerBacked:fact(() => 'здобуваючи простір у центрі', 'здобуваєте|здобуває|здобувають', a => `простір у центрі за підтримки пішака ${a.square}`),
    centerBishop:fact(() => 'займаючи центр', 'займаєте|займає|займають', a => `центр і ${form(a.p, 'звільняєте|звільняє|звільняють')} слона на ${a.square}`),
    center:fact(() => 'здобуваючи простір у центрі', 'здобуваєте|здобуває|здобувають', () => 'простір у центрі'),
    support:fact(a => `підтримуючи пішака на ${a.square}`, 'підтримуєте|підтримує|підтримують', a => `${pawn(a.own)} на ${a.square}`),
    chain:fact(() => 'будуючи пішаковий ланцюг', 'будуєте|будує|будують', a => `пішаковий ланцюг із пішаком на ${a.square}`),
    longDiagonal:fact(() => 'виводячи слона на довгу діагональ', 'ставите|ставить|ставлять', () => 'слона на довгу діагональ'),
    developPressure:fact(a => `тиснучи на ${np(a.guard)}, захисника ${a.ward}`, 'розвиваєте|розвиває|розвивають',
      a => `${piece(a.type)}, тиснучи на ${np(a.guard)}, захисника ${a.ward}`),
    developAttack:fact(a => `розвиваючи фігуру з нападом на ${np(a.target)}`, 'розвиваєте|розвиває|розвивають',
      a => `${piece(a.type)} з нападом на ${np(a.target)}`),
    developCastleCenter:fact(a => `розвиваючи ${piece(a.type)}`, 'розвиваєте|розвиває|розвивають',
      a => `${piece(a.type)} з прицілом на ${list(a.squares)}, готуючись до рокіровки`),
    developCastle:fact(a => `розвиваючи ${piece(a.type)} і готуючи рокіровку`, 'розвиваєте|розвиває|розвивають',
      a => `${piece(a.type)}, готуючи ${wing(a.wing)} рокіровку`),
    developCenter:fact(a => `розвиваючи ${piece(a.type)} з прицілом на ${list(a.squares)}`, 'розвиваєте|розвиває|розвивають',
      a => pick([`${piece(a.type)}, контролюючи ${list(a.squares)}`, `${piece(a.type)} до центру з прицілом на ${list(a.squares)}`], a.k)),
    develop:fact(a => `розвиваючи ${piece(a.type)}`, 'вводите|вводить|вводять', a => `${piece(a.type)} у гру`),
    pressure:fact(a => `тиснучи на ${np(a.guard)}, захисника ${a.ward}`, 'тиснете|тисне|тиснуть', a => `на ${np(a.guard)}, захисника ${a.ward}`),
    kingCenter:{ing:() => 'ведучи короля до центру', act:a => form(a.p, 'ведете|веде|ведуть') + ' короля до центру перед ендшпілем',
      line:a => a.p === 'you' ? 'Ви ведете короля до центру: в ендшпілі король — бойова фігура.'
        : 'Суперник активізує короля: в ендшпілі це бойова фігура.'},
    active:{ing:a => `активізуючи ${piece(a.type)}`, act:a => form(a.p, 'переводите|переводить|переводять') + ` ${piece(a.type)} на активніше поле`,
      line:a => a.p === 'you' ? `${cap(YOUR[gender(a.type)][0])} ${piece(a.type, 'nom')} тепер стоїть активніше.`
        : `${cap(piece(a.type, 'nom'))} суперника тепер стоїть активніше.`},
    openDiagonal:fact(a => `відкриваючи діагональ слону на ${a.square}`, 'відкриваєте|відкриває|відкривають', a => `діагональ слону на ${a.square}`),
    fight:fact(a => `борючись за ${a.square}`, 'боретеся|бореться|борються', a => `за поле ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'втрачаєте|втрачає|втрачають', () => 'право на рокіровку'),
    loosen:fact(null, 'послаблюєте|послаблює|послаблюють', () => 'пішакове прикриття короля'),
    undevelop:fact(null, 'повертаєте|повертає|повертають', a => `${piece(a.type)} на ${a.square}, скасовуючи розвиток`),
    blocksPawn:a => `${cap(piece(a.type, 'nom'))} на ${a.square} заважає ${a.own === 'your' ? 'вашому ' : ''}пішаку на ${a.pawn}.`,
    slipMate:fact(null, 'упускаєте|упускає|упускають', () => 'форсований мат'),
    hang:fact(null, 'підставляєте|підставляє|підставляють', a => `${np(a.piece, 'acc', {self:true})} під хід ${a.link}`),
    leaveHanging:fact(null, 'залишаєте|залишає|залишають', a => `${np(a.piece, 'acc', {self:true})} без захисту проти ходу ${a.link}`),
    giveUp:fact(null, 'віддаєте|віддає|віддають', a => `${piece(a.type)} за ${piece(a.captured)}${a.check ? ' із шахом' : ''}`),
    offer:fact(null, 'жертвуєте|жертвує|жертвують', a => `${piece(a.type, 'ins')} на ${a.square}${a.check ? ' із шахом' : ''}`),
    promote:fact(null, 'перетворюєте|перетворює|перетворюють', a => `пішака на ${piece(a.type)}`),
    mateNext:fact(null, 'ставите|ставить|ставлять', () => 'мат наступним ходом'),
    mateIn:fact(null, 'форсуєте|форсує|форсують', a => `мат за ${a.n} ${moves(a.n)}`),
    stepOut:fact(null, 'відходите|відходить|відходять', () => 'королем від шаху'),
    blockCheck:fact(null, 'закриваєтеся|закривається|закриваються', () => 'від шаху'),
    prepare:fact(null, 'готуєте|готує|готують', a => `хід ${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Спершу треба відповісти на шах, і ${list(a.rest.map(t => np(t, 'nom')))} ${a.rest.length > 1 ? 'залишаються' : 'залишається'} під ударом.`,
    cFork:a => sentence(SUBJECT[a.p], `не ${form(a.p, 'можете|може|можуть')} забрати ${a.n === 2 ? 'обидві фігури' : 'всі фігури'} одразу`),
    cPinKing:a => `${gender(a.type) === 'm' ? 'Зв’язаний' : 'Зв’язана'} ${piece(a.type, 'nom')} не може піти, не підставивши короля.`,
    cPin:a => `Якщо ${piece(a.type, 'nom')} піде, ${np(a.back, 'nom')} ${behind(a.type)} опиниться під ударом.`,
    cSkewerKing:a => `Коли король відійде, можна буде забрати ${np(a.back)}.`,
    cSkewer:a => `Якщо ${piece(a.type, 'nom')} піде, можна буде забрати ${np(a.back)} ${behind(a.type)}.`,
    cTrap:a => `${cap(piece(a.type, 'dat'))} нікуди безпечно відступити.`,
    cDiscovered:a => `Хід ${piece(a.type, 'ins')} відкрив лінію для ${np(a.by, 'gen')}.`,
    cLooseMoved:a => `Хід ${a.link} поставив ${piece(a.type)} на поле без захисту.`,
    cLooseLeft:a => `Хід ${a.link} залишив ${piece(a.type)} на ${a.square} без захисту.`,
    cDouble:() => 'Шах дають дві фігури одразу, тож урятуватися можна лише ходом короля.',
    cRevealed:a => `${cap(piece(a.type, 'nom'))} ${gender(a.type) === 'm' ? 'пішов' : 'пішла'} з лінії, і тепер шах дає ${np(a.by, 'nom')}.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'упускаєте|упускає|упускають') + ' перевагу; позиція знову рівна'),
    swingTurn:a => `Гра перевертається: тепер ${better(a.to, a.winning)}.`,
    swingLevel:a => `Позиція була рівною; тепер ${better(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'досі стоїте краще, але вже не виграєте|досі стоїть краще, але вже не виграє|досі стоять краще, але вже не виграють')),
    swingHarder:a => a.p === 'you' ? 'Ваша позиція стає ще важчою.' : `Позиція ${whose(a.p)} стає ще важчою.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'мат за білих' : 'мат за чорних',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, що зупиняє мат.`,
    loss:a => `Це дає ${DATIVE[a.to]} ${a.much ? 'набагато кращу' : 'кращу'} позицію.`,
    bestReply:a => a.p === 'you' ? `Ваша найкраща відповідь — хід ${a.link}.` : `Найкраща відповідь ${whose(a.p)} — хід ${a.link}.`,
    mated:() => 'Мат. Король не може вийти з-під шаху.',
    stalemate:() => 'Пат: дозволених ходів немає, але король не під шахом.',
    allowsMate:a => `${allows(a)} з матом.`,
    facingMate:a => `${cap(DATIVE[a.p])} досі загрожує неминучий мат.`,
    haveMate:a => `Тепер ви можете форсувати мат за ${a.n} ${moves(a.n)}.`,
    allowsMateIn:a => `Це дає ${DATIVE[a.to]} мат за ${a.n} ${moves(a.n)}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'пропустили|пропустив|пропустили')} хід ${a.link}, ${a.ing}`),
    misses:a => `Пропущено хід ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, з перетворенням на ${piece(a.type)}.`,
    allowsCheck:a => `${allows(a)} із шахом ${np(a.king, 'dat')}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Був сильніший хід.',
    onlyMove:() => 'Єдиний дозволений хід.',
    plainRecapture:a => `Просте взяття ${piece(a.type, 'gen')} у відповідь.`,
    wasStronger:a => `Хід ${a.link} був сильнішим, ${a.ing}.`,
    solid:a => `Надійно, але хід ${a.link} був сильнішим, ${a.ing}.`,
    preferred:a => `Stockfish трохи вище оцінив хід ${a.link}, ${a.ing}.`,
    explore:() => 'Перегляньте доступне продовження рушія.',
    waiting:() => 'Очікуємо на аналіз цього ходу.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Жертва, яку Stockfish вважає коректною.',
    great:a => a.p === 'you' ? 'Сильна відповідь, що використовує помилку суперника.' : a.p === 'they' ? 'Сильна відповідь, що використовує вашу помилку.' : 'Сильна відповідь на попередню помилку.',
    best:a => a.p === 'you' ? ['Ви знайшли найкращий хід Stockfish.', 'Саме так зіграв би Stockfish.', 'Точно: перший вибір рушія.', 'Перший вибір Stockfish у цій позиції.']
      : a.p === 'they' ? ['Суперник знайшов найкращий хід Stockfish.', 'Саме так зіграв би Stockfish.', 'Тут це перший вибір рушія.', 'Перший вибір Stockfish у цій позиції.']
      : ['Перший вибір Stockfish у цій позиції.', 'Саме так зіграв би Stockfish.', 'Тут це найкращий хід рушія.'],
    excellent:() => ['Точний хід, який зберігає позицію.', 'Майже так само сильний, як найкращий хід рушія.', 'Близький до першого вибору рушія.'],
    good:() => ['Прийнятний хід, але був сильніший варіант.', 'Це можна грати, хоча був сильніший варіант.'],
    book:() => ['Відомий дебютний хід.', 'Стандартна теорія дебюту.', 'Хід з основного варіанта дебюту.', 'Тут діє відома теорія дебюту.'],
  },
};
