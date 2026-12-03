// Engine explanations in Russian. See shared.js for the format.
import {cap, form, joiner, pick, sentence} from './shared.js';

// Gender, then nominative, accusative, genitive, dative and instrumental.
const PIECE = {
  p:['f', 'пешка', 'пешку', 'пешки', 'пешке', 'пешкой'],
  n:['m', 'конь', 'коня', 'коня', 'коню', 'конём'],
  b:['m', 'слон', 'слона', 'слона', 'слону', 'слоном'],
  r:['f', 'ладья', 'ладью', 'ладьи', 'ладье', 'ладьёй'],
  q:['m', 'ферзь', 'ферзя', 'ферзя', 'ферзю', 'ферзём'],
  k:['m', 'король', 'короля', 'короля', 'королю', 'королём'],
};
const CASE = {nom:0, acc:1, gen:2, dat:3, ins:4};
const YOUR = {m:['ваш', 'вашего', 'вашего', 'вашему', 'вашим'], f:['ваша', 'вашу', 'вашей', 'вашей', 'вашей']};
const SELF = {m:['свой', 'своего', 'своего', 'своему', 'своим'], f:['своя', 'свою', 'своей', 'своей', 'своей']};
const GEN_PLURAL = {p:'пешек', n:'коней', b:'слонов', r:'ладей', q:'ферзей'};
const SUBJECT = {you:'Вы', they:'Соперник', w:'Белые', b:'Чёрные'};
const DATIVE = {you:'вам', they:'сопернику', w:'белым', b:'чёрным'};
const NAME = {p:'Пешка', n:'Конь', b:'Слон', r:'Ладья', q:'Ферзь', k:'Король'};

const list = joiner(' и ');
const gender = type => PIECE[type][0];
const piece = (type, c = 'acc') => PIECE[type][CASE[c] + 1];
// "вашего коня на c6"; the opponent's pieces need no possessive.
function np(ref, c = 'acc', {self = false, adj = null} = {}) {
  const g = gender(ref.type), i = CASE[c];
  const owner = self ? SELF[g][i] : ref.poss === 'your' ? YOUR[g][i] : '';
  const color = ref.poss === 'color' ? (ref.color === 'w' ? ' белых' : ' чёрных') : '';
  return [owner, adj?.[g], piece(ref.type, c) + color, ref.square ? 'на ' + ref.square : ''].filter(Boolean).join(' ');
}
const behind = ref => gender(ref.type) === 'm' ? 'за ним' : 'за ней';
const UNDEFENDED = {m:'незащищённого', f:'незащищённую'};
const HANGING = {m:'висящего', f:'висящую'};
function material(types) {
  return list([...new Set(types)].map(type => {
    const n = types.filter(t => t === type).length;
    if (n === 1) return piece(type);
    if (n > 4) return n + ' ' + GEN_PLURAL[type];
    return gender(type) === 'f' ? ['', '', 'две', 'три', 'четыре'][n] + ' ' + piece(type, 'gen')
      : ['', '', 'двух', 'трёх', 'четырёх'][n] + ' ' + GEN_PLURAL[type];
  }));
}
const gain = a => material(a.won) + (a.lost.length ? ' за ' + material(a.lost) : '');
const moves = n => n % 10 === 1 && n % 100 !== 11 ? 'ход' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'хода' : 'ходов';
const wing = w => w === 'kingside' ? 'короткую' : 'длинную';
const pawn = (poss, c = 'acc') => (poss === 'your' ? YOUR.f[CASE[c]] + ' ' : '') + piece('p', c);
// A fact: its clause after a move and its verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Вы можете ответить ходом ${a.link}` : `Это допускает ход ${a.link}`;
const lead = a => a.theirs ? `У соперника лучше был ход ${a.link}` : `Лучше был ход ${a.link}`;
const better = (to, winning) => SUBJECT[to].toLowerCase() + ' ' + form(to, winning ? 'выигрываете|выигрывает|выигрывают' : 'стоите лучше|стоит лучше|стоят лучше');

export default {
  label({piece:type, capture, to, promotion, castle}) {
    if (castle) return castle === 'kingside' ? 'Короткая рокировка' : 'Длинная рокировка';
    return NAME[type] + (capture ? ' берёт на ' : ' ') + to + (promotion ? ` (${piece(promotion, 'nom')})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' с шахом', double:' с двойным шахом', discovered:' со вскрытым шахом'})[kind],
  m:{
    // What a move does.
    win:fact(a => (a.back ? 'отыгрывая ' : 'выигрывая ') + gain(a), a => a.back ? 'отыгрываете|отыгрывает|отыгрывают' : 'выигрываете|выигрывает|выигрывают', gain),
    recapture:fact(a => 'забирая обратно ' + np(a.named) + (a.doubled ? ' и получая сдвоенные пешки' : ''), 'забираете|забирает|забирают',
      a => 'обратно ' + np(a.at) + (a.doubled ? ', получая сдвоенные пешки' : '')),
    captureLoose:fact(a => 'забирая ' + np(a.named, 'acc', {adj:UNDEFENDED}), 'забираете|забирает|забирают', a => np(a.at, 'acc', {adj:UNDEFENDED})),
    captureWith:fact(a => `забирая ${np(a.named)} ${piece(a.by, 'ins')}`, 'забираете|забирает|забирают', a => `${np(a.at)} ${piece(a.by, 'ins')}`),
    captureDoubles:fact(a => `забирая ${np(a.named)}: взятие обратно сдвоит ${a.pawns.poss === 'your' ? 'ваши ' : ''}пешки`, 'забираете|забирает|забирают',
      a => `${np(a.at)}: взятие обратно сдвоит ${a.pawns.poss === 'your' ? 'ваши ' : ''}пешки`),
    capture:fact(a => 'забирая ' + np(a.named), 'забираете|забирает|забирают', a => np(a.at)),
    fork:fact(a => 'с вилкой на ' + list(a.targets.map(t => np(t))), 'ставите|ставит|ставят', a => 'вилку на ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `связывая ${np(a.front)}: ${behind(a.front)} ${np(a.back, 'nom')}`, 'связываете|связывает|связывают',
      a => `${np(a.front)}: ${behind(a.front)} ${np(a.back, 'nom')}`),
    skewer:fact(a => `со сквозным ударом по ${np(a.front, 'dat')} и ${np(a.back, 'dat')} ${behind(a.front)}`, 'наносите|наносит|наносят',
      a => `сквозной удар по ${np(a.front, 'dat')} и ${np(a.back, 'dat')} ${behind(a.front)}`),
    trap:fact(a => 'ловя ' + np(a.target), 'ловите|ловит|ловят', a => np(a.target)),
    discoverAlso:fact(a => `нападая на ${np(a.also)} и вскрытым нападением на ${np(a.target)}`, 'нападаете|нападает|нападают',
      a => `на ${np(a.also)} и вскрытым нападением на ${np(a.target)}`),
    discover:fact(a => 'со вскрытым нападением на ' + np(a.target), 'открываете|открывает|открывают', a => 'вскрытое нападение на ' + np(a.target)),
    mateThreat:fact(a => 'угрожая матом на ' + a.square, 'угрожаете|угрожает|угрожают', a => 'матом на ' + a.square),
    kick:fact(a => 'прогоняя ' + np(a.target), 'прогоняете|прогоняет|прогоняют', a => 'пешкой ' + np(a.target)),
    attackTempo:fact(a => 'нападая на ' + np(a.target), 'нападаете|нападает|нападают', a => `на ${np(a.target)} с темпом`),
    attack:fact(a => 'нападая на ' + np(a.target), 'нападаете|нападает|нападают', a => 'на ' + np(a.target)),
    checkKing:fact(a => 'объявляя шах ' + np(a.king, 'dat'), 'объявляете|объявляет|объявляют', a => 'шах ' + np(a.king, 'dat')),
    giveCheck:fact(a => a.kind === 'double' ? 'объявляя двойной шах' : 'объявляя вскрытый шах', 'объявляете|объявляет|объявляют',
      a => a.kind === 'double' ? 'двойной шах' : 'вскрытый шах'),
    checkmate:fact(() => 'ставя мат', 'ставите|ставит|ставят', () => 'мат'),
    // What a quiet move is for.
    castleSame:fact(a => `делая ${wing(a.wing)} рокировку`, 'делаете|делает|делают', a => `${wing(a.wing)} рокировку на тот же фланг, что и ${
      a.king.poss === 'your' ? 'вы' : a.king.poss === 'color' ? (a.king.color === 'w' ? 'белые' : 'чёрные') : 'соперник'}: надёжный выбор`),
    castleOpposite:fact(a => `делая ${wing(a.wing)} рокировку`, 'делаете|делает|делают', a => `${wing(a.wing)} рокировку: короли на разных флангах, атаковать могут оба`),
    castleSafety:fact(() => 'уводя короля в безопасность', 'делаете|делает|делают', a => `${wing(a.wing)} рокировку, уводя короля в безопасность`),
    challenge:fact(a => `подрывая пешку на ${a.square}`, 'подрываете|подрывает|подрывают', a => `${pawn(a.poss)} на ${a.square}`),
    save:fact(a => `уводя ${piece(a.type)} из-под удара`, 'уводите|уводит|уводят',
      a => `${SELF[gender(a.type)][1]} ${piece(a.type)} из-под удара ${np(a.by, 'gen')}`),
    blockPassed:fact(a => `блокируя проходную пешку на ${a.square}`, 'блокируете|блокирует|блокируют',
      a => `${a.poss === 'your' ? 'вашу ' : ''}проходную пешку на ${a.square}`),
    pushPassed:{ing:() => 'продвигая проходную пешку', act:a => form(a.p, 'продвигаете|продвигает|продвигают') + ` проходную пешку на ${a.square}, ближе к превращению`,
      line:a => a.p === 'you' ? (a.close ? 'Ваша проходная пешка в шаге от превращения.' : 'Вы продвигаете проходную пешку ближе к превращению.')
        : a.close ? 'Проходная пешка соперника в шаге от превращения.' : 'Соперник продвигает проходную пешку: следите за ней.'},
    createPassed:fact(a => `создавая проходную пешку на ${a.square}`, 'создаёте|создаёт|создают', a => `проходную пешку на ${a.square}`),
    doubleRooks:fact(a => `сдваивая ладьи по линии ${a.file}`, 'сдваиваете|сдваивает|сдваивают', a => `ладьи по линии ${a.file}`),
    seventh:fact(() => 'выводя ладью на седьмую горизонталь', 'ставите|ставит|ставят', () => 'ладью на седьмую горизонталь, классическую сильную позицию'),
    openFile:fact(a => `занимая открытую линию ${a.file}`, 'ставите|ставит|ставят', a => `ладью на открытую линию ${a.file}`),
    semiOpen:fact(a => `занимая полуоткрытую линию ${a.file}`, 'ставите|ставит|ставят', a => `ладью на полуоткрытую линию ${a.file}, напротив ${np(a.facing, 'gen')}`),
    outpost:fact(a => `занимая ${a.square}, откуда коня не прогнать пешкой`, 'ставите|ставит|ставят', a => `коня на ${a.square}, откуда его не прогнать пешкой`),
    luft:fact(() => 'делая королю форточку', 'делаете|делает|делают', a => `королю форточку на ${a.square}`),
    keepOff:fact(a => `не пуская ${np(a.piece)} на ${a.square}`, 'не пускаете|не пускает|не пускают', a => `${np(a.piece)} на ${a.square}`),
    connect:fact(() => 'соединяя ладьи', 'соединяете|соединяет|соединяют', () => 'ладьи, чтобы они защищали друг друга'),
    defend:{ing:a => `защищая ${piece(a.type)} на ${a.square}`,
      act:a => form(a.p, 'защищаете|защищает|защищают') + ` ${HANGING[gender(a.type)]} ${piece(a.type)} на ${a.square}`,
      line:a => pick([`Хорошо, что вы защитили ${piece(a.type)} на ${a.square}.`, `Вы вовремя защищаете ${piece(a.type)} на ${a.square}.`], a.k)},
    centerChallenge:fact(a => `подрывая пешку на ${a.square}`, 'занимаете|занимает|занимают', a => `пространство, подрывая ${pawn(a.poss)} на ${a.square}`),
    centerBacked:fact(() => 'занимая пространство в центре', 'занимаете|занимает|занимают', a => `пространство в центре при поддержке пешки ${a.square}`),
    centerBishop:fact(() => 'занимая центр', 'занимаете|занимает|занимают', a => `центр, освобождая слона на ${a.square}`),
    center:fact(() => 'занимая пространство в центре', 'занимаете|занимает|занимают', () => 'пространство в центре'),
    support:fact(a => `поддерживая пешку на ${a.square}`, 'поддерживаете|поддерживает|поддерживают', a => `${pawn(a.own)} на ${a.square}`),
    chain:fact(() => 'строя пешечную цепь', 'строите|строит|строят', a => `пешечную цепь с пешкой на ${a.square}`),
    longDiagonal:fact(() => 'выводя слона на длинную диагональ', 'ставите|ставит|ставят', () => 'слона на длинную диагональ'),
    developPressure:fact(a => `давя на ${np(a.guard)}, защитника ${a.ward}`, 'развиваете|развивает|развивают',
      a => `${piece(a.type)}, давя на ${np(a.guard)}, защитника ${a.ward}`),
    developAttack:fact(a => `развивая фигуру с нападением на ${np(a.target)}`, 'развиваете|развивает|развивают',
      a => `${piece(a.type)} с нападением на ${np(a.target)}`),
    developCastleCenter:fact(a => `развивая ${piece(a.type)}`, 'развиваете|развивает|развивают',
      a => `${piece(a.type)} с прицелом на ${list(a.squares)}, готовясь к рокировке`),
    developCastle:fact(a => `развивая ${piece(a.type)} и готовя рокировку`, 'развиваете|развивает|развивают',
      a => `${piece(a.type)}, готовя ${wing(a.wing)} рокировку`),
    developCenter:fact(a => `развивая ${piece(a.type)} с прицелом на ${list(a.squares)}`, 'развиваете|развивает|развивают',
      a => pick([`${piece(a.type)}, контролируя ${list(a.squares)}`, `${piece(a.type)} к центру с прицелом на ${list(a.squares)}`], a.k)),
    develop:fact(a => `развивая ${piece(a.type)}`, 'вводите|вводит|вводят', a => `${piece(a.type)} в игру`),
    pressure:fact(a => `давя на ${np(a.guard)}, защитника ${a.ward}`, 'давите|давит|давят', a => `на ${np(a.guard)}, защитника ${a.ward}`),
    kingCenter:{ing:() => 'ведя короля к центру', act:a => form(a.p, 'ведёте|ведёт|ведут') + ' короля к центру перед эндшпилем',
      line:a => a.p === 'you' ? 'Вы ведёте короля к центру: в эндшпиле король — боевая фигура.'
        : 'Соперник активизирует короля: в эндшпиле это боевая фигура.'},
    active:{ing:a => `активизируя ${piece(a.type)}`, act:a => form(a.p, 'переводите|переводит|переводят') + ` ${piece(a.type)} на более активное поле`,
      line:a => a.p === 'you' ? `${cap(YOUR[gender(a.type)][0])} ${piece(a.type, 'nom')} теперь стоит активнее.`
        : `${cap(piece(a.type, 'nom'))} соперника теперь стоит активнее.`},
    openDiagonal:fact(a => `открывая диагональ слону на ${a.square}`, 'открываете|открывает|открывают', a => `диагональ слону на ${a.square}`),
    fight:fact(a => `борясь за ${a.square}`, 'боретесь|борется|борются', a => `за поле ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'теряете|теряет|теряют', () => 'право на рокировку'),
    loosen:fact(null, 'ослабляете|ослабляет|ослабляют', () => 'пешечное прикрытие короля'),
    undevelop:fact(null, 'возвращаете|возвращает|возвращают', a => `${piece(a.type)} на ${a.square}, отменяя развитие`),
    blocksPawn:a => `${cap(piece(a.type, 'nom'))} на ${a.square} мешает ${a.own === 'your' ? 'вашей ' : ''}пешке на ${a.pawn}.`,
    slipMate:fact(null, 'упускаете|упускает|упускают', () => 'форсированный мат'),
    hang:fact(null, 'подставляете|подставляет|подставляют', a => `${np(a.piece, 'acc', {self:true})} под ход ${a.link}`),
    leaveHanging:fact(null, 'оставляете|оставляет|оставляют', a => `${np(a.piece, 'acc', {self:true})} без защиты против хода ${a.link}`),
    giveUp:fact(null, 'отдаёте|отдаёт|отдают', a => `${piece(a.type)} за ${piece(a.captured)}${a.check ? ' с шахом' : ''}`),
    offer:fact(null, 'жертвуете|жертвует|жертвуют', a => `${piece(a.type, 'ins')} на ${a.square}${a.check ? ' с шахом' : ''}`),
    promote:fact(null, 'превращаете|превращает|превращают', a => `пешку в ${piece(a.type)}`),
    mateNext:fact(null, 'ставите|ставит|ставят', () => 'мат следующим ходом'),
    mateIn:fact(null, 'форсируете|форсирует|форсируют', a => `мат в ${a.n} ${moves(a.n)}`),
    stepOut:fact(null, 'уходите|уходит|уходят', () => 'от шаха королём'),
    blockCheck:fact(null, 'закрываетесь|закрывается|закрываются', () => 'от шаха'),
    prepare:fact(null, 'готовите|готовит|готовят', a => `ход ${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Сначала нужно ответить на шах, и ${list(a.rest.map(t => np(t, 'nom')))} ${a.rest.length > 1 ? 'остаются' : 'остаётся'} под ударом.`,
    cFork:a => sentence(SUBJECT[a.p], `не ${form(a.p, 'можете|может|могут')} увести ${a.n === 2 ? 'обе фигуры' : 'все фигуры'} сразу`),
    cPinKing:a => `${gender(a.type) === 'm' ? 'Связанный' : 'Связанная'} ${piece(a.type, 'nom')} не может уйти, не подставив короля.`,
    cPin:a => `Если ${piece(a.type, 'nom')} уйдёт, ${np(a.back, 'nom')} ${gender(a.type) === 'm' ? 'за ним' : 'за ней'} окажется под ударом.`,
    cSkewerKing:a => `Когда король отойдёт, можно будет забрать ${np(a.back)}.`,
    cSkewer:a => `Если ${piece(a.type, 'nom')} уйдёт, можно будет забрать ${np(a.back)} ${gender(a.type) === 'm' ? 'за ним' : 'за ней'}.`,
    cTrap:a => `${cap(piece(a.type, 'dat'))} некуда безопасно уйти.`,
    cDiscovered:a => `Ход ${piece(a.type, 'ins')} открыл линию для ${np(a.by, 'gen')}.`,
    cLooseMoved:a => `Ход ${a.link} поставил ${piece(a.type)} на поле без защиты.`,
    cLooseLeft:a => `Ход ${a.link} оставил ${piece(a.type)} на ${a.square} без защиты.`,
    cDouble:() => 'Шах дают две фигуры сразу, поэтому спастись можно только ходом короля.',
    cRevealed:a => `${cap(piece(a.type, 'nom'))} ${gender(a.type) === 'm' ? 'ушёл' : 'ушла'} с линии, и теперь шах даёт ${np(a.by, 'nom')}.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'упускаете|упускает|упускают') + ' преимущество; позиция снова равна'),
    swingTurn:a => `Игра переворачивается: теперь ${better(a.to, a.winning)}.`,
    swingLevel:a => `Позиция была равной; теперь ${better(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'всё ещё стоите лучше, но уже не выигрываете|всё ещё стоит лучше, но уже не выигрывает|всё ещё стоят лучше, но уже не выигрывают')),
    swingHarder:a => a.p === 'you' ? 'Ваша позиция становится ещё тяжелее.' : `Позиция ${a.p === 'they' ? 'соперника' : a.p === 'w' ? 'белых' : 'чёрных'} становится ещё тяжелее.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'мат за белых' : 'мат за чёрных',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, предотвращая мат.`,
    loss:a => `Это даёт ${DATIVE[a.to]} ${a.much ? 'гораздо лучшую' : 'лучшую'} позицию.`,
    bestReply:a => a.p === 'you' ? `Ваш лучший ответ — ход ${a.link}.` : `Лучший ответ ${a.p === 'they' ? 'соперника' : a.p === 'w' ? 'белых' : 'чёрных'} — ход ${a.link}.`,
    mated:() => 'Мат. Королю некуда уйти.',
    stalemate:() => 'Пат: допустимых ходов нет, а король не под шахом.',
    allowsMate:a => `${allows(a)} с матом.`,
    facingMate:a => `${cap(DATIVE[a.p])} по-прежнему грозит форсированный мат.`,
    haveMate:a => `У вас форсированный мат в ${a.n} ${moves(a.n)}.`,
    allowsMateIn:a => `Это даёт ${DATIVE[a.to]} мат в ${a.n} ${moves(a.n)}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'упустили|упустил|упустили')} ход ${a.link}, ${a.ing}`),
    misses:a => `Упущен ход ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, с превращением в ${piece(a.type)}.`,
    allowsCheck:a => `${allows(a)} с шахом ${np(a.king, 'dat')}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Был ход сильнее.',
    onlyMove:() => 'Единственный допустимый ход.',
    plainRecapture:a => `Простое взятие ${piece(a.type, 'gen')} в ответ.`,
    wasStronger:a => `Ход ${a.link} был сильнее, ${a.ing}.`,
    solid:a => `Надёжно, но ход ${a.link} был сильнее, ${a.ing}.`,
    preferred:a => `Stockfish чуть выше оценил ход ${a.link}, ${a.ing}.`,
    explore:() => 'Посмотрите продолжение движка.',
    waiting:() => 'Ожидание анализа этого хода.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Корректная жертва по оценке Stockfish.',
    great:a => a.p === 'you' ? 'Сильный ответ на ошибку соперника.' : a.p === 'they' ? 'Сильный ответ на вашу ошибку.' : 'Сильный ответ на предыдущую ошибку.',
    best:a => a.p === 'you' ? ['Вы нашли лучший ход Stockfish.', 'Именно так сыграл бы Stockfish.', 'В точку: первый выбор движка.', 'Первый выбор Stockfish в этой позиции.']
      : a.p === 'they' ? ['Соперник нашёл лучший ход Stockfish.', 'Именно так сыграл бы Stockfish.', 'Первый выбор движка в этой позиции.', 'Первый выбор Stockfish в этой позиции.']
      : ['Первый выбор Stockfish в этой позиции.', 'Именно так сыграл бы Stockfish.', 'Лучший ход движка в этой позиции.'],
    excellent:() => ['Точный ход, сохраняющий позицию.', 'Почти как лучший ход движка.', 'Близко к первому выбору движка.'],
    good:() => ['Играбельный ход, но был вариант сильнее.', 'Играбельно, хотя был ход сильнее.'],
    book:() => ['Известный дебютный ход.', 'Стандартная теория дебютов.', 'Ход основного дебютного варианта.', 'Известная теоретическая позиция.'],
  },
};
