// Engine explanations in Arabic. See shared.js for the format.
// Every fact opens on a present-tense verb: "تأخذ" for you, "يأخذ" for anyone
// else (the opponent, White and Black are all masculine), so the verb is one
// stem with its prefix. A sentence puts the subject after that verb ("يأخذ
// الخصم …"); after a move the fact follows "ف" ("، فيأخذ …"). Each sentence is
// wrapped in a right-to-left isolate inside the left-to-right panel.
import {pick} from './shared.js';

const NOUN = {p:'بيدق', n:'حصان', b:'فيل', r:'رخ', q:'وزير', k:'ملك'};
const THE = {p:'البيدق', n:'الحصان', b:'الفيل', r:'الرخ', q:'الوزير', k:'الملك'};
const YOUR = {p:'بيدقك', n:'حصانك', b:'فيلك', r:'رخك', q:'وزيرك', k:'ملكك'};
const HIS = {p:'بيدقه', n:'حصانه', b:'فيله', r:'رخه', q:'وزيره', k:'ملكه'};
// One piece as an object ("حصانًا"), two, and more.
const ONE = {p:'بيدقًا', n:'حصانًا', b:'فيلًا', r:'رخًا', q:'وزيرًا'};
const TWO = {p:'بيدقين', n:'حصانين', b:'فيلين', r:'رخين', q:'وزيرين'};
const MANY = {p:'بيادق', n:'أحصنة', b:'أفيال', r:'رخاخ', q:'وزراء'};
const SUBJECT = {you:'', they:'الخصم', w:'الأبيض', b:'الأسود'};
const WHO = {you:'أنت', they:'خصمك', w:'الأبيض', b:'الأسود'};
const FOR = {you:'لك', they:'للخصم', w:'للأبيض', b:'للأسود'};
const FOR_TO = {you:'لك', they:'لخصمك', w:'للأبيض', b:'للأسود'};
const GIVE = {you:'يمنحك', they:'يمنح خصمك', w:'يمنح الأبيض', b:'يمنح الأسود'};

const join = items => items.length < 2 ? items.join('') : items.slice(0, -1).join('، ') + ' و' + items.at(-1);
// "فيأخذ الحصان ويهاجم الرخ": one "ف" for the whole list.
const list = items => join(items.map((item, i) => i ? item.replace(/^ف/, '') : item));
// The verb for the subject: "أخذ" → "تأخذ" (you), "يأخذ".
const V = (a, stem) => (a.p === 'you' ? 'ت' : 'ي') + stem;
// "حصانك غير المحمي على e4", "الحصان على e4" (the opponent's), "فيله" (self, for a subject other than you).
function np(ref, {self = null, undefended = false} = {}) {
  const base = self ? (self === 'you' ? YOUR : HIS)[ref.type] : ref.poss === 'your' ? YOUR[ref.type]
    : THE[ref.type] + (ref.poss === 'color' ? (ref.color === 'w' ? ' الأبيض' : ' الأسود') : '');
  return base + (undefended ? ' غير المحمي' : '') + (ref.square ? ' على ' + ref.square : '');
}
const own = (a, type) => (a.p === 'you' ? YOUR : HIS)[type];
const pawn = poss => poss === 'your' ? 'بيدقك' : 'البيدق';
const material = (types, object = true) => join([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  return n === 1 ? (object ? ONE : NOUN)[type] : n === 2 ? TWO[type] : `${n} ${MANY[type]}`;
}));
const castle = wing => wing === 'kingside' ? 'تبييتًا قصيرًا' : 'تبييتًا طويلًا';
// A fact: the verb phrase after a subject, and after a move the same after "ف".
const fact = (act, ing = act) => ({ing:a => 'ف' + ing({...a, p:null}), act});
const allows = a => a.reply ? `يمكنك الردّ بنقلة ${a.link}` : `هذا يتيح ${a.link}`;
const lead = a => a.theirs ? `أفضل نقلة للخصم كانت ${a.link}` : `كان الأفضل لعب ${a.link}`;
const stand = (who, winning) => who === 'you' ? (winning ? 'أنت تفوز' : 'أنت أفضل') : `${WHO[who]} ${winning ? 'يفوز' : 'أفضل'}`;
// The subject follows the verb that opens the fact.
const say = (p, act) => (SUBJECT[p] ? act.replace(/^(\S+)/, `$1 ${SUBJECT[p]}`) : act) + '.';

export default {
  wrap:text => '⁧' + text + '⁩',
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'تبييت قصير' : 'تبييت طويل';
    return NOUN[type] + (capture ? ' يأخذ ' : ' ') + to + (promotion ? ` (${NOUN[promotion]})` : '');
  },
  say,
  list,
  check:kind => ({direct:' مع كش', double:' مع كش مزدوج', discovered:' مع كش مكشوف'})[kind],
  m:{
    // What a move does.
    win:fact(a => a.back ? `${V(a, 'ستعيد')} ${material(a.won)}` : `${V(a, 'كسب')} ${material(a.won)}${a.lost.length ? ' مقابل ' + material(a.lost, false) : ''}`),
    recapture:fact(a => `${V(a, 'ستعيد')} ${np(a.at)}${a.doubled ? ` و${V(a, 'قبل')} البيادق المضاعفة` : ''}`,
      a => `${V(a, 'ستعيد')} ${np(a.named)}${a.doubled ? ` و${V(a, 'قبل')} البيادق المضاعفة` : ''}`),
    captureLoose:fact(a => `${V(a, 'أخذ')} ${np(a.at, {undefended:true})}`, a => `${V(a, 'أخذ')} ${np(a.named, {undefended:true})}`),
    captureWith:fact(a => `${V(a, 'أخذ')} ${np(a.at)} ب${THE[a.by]}`, a => `${V(a, 'أخذ')} ${np(a.named)} ب${THE[a.by]}`),
    captureDoubles:fact(a => `${V(a, 'أخذ')} ${np(a.at)}، والاسترداد يضاعف ${a.pawns.poss === 'your' ? 'بيادقك' : 'البيادق'}`,
      a => `${V(a, 'أخذ')} ${np(a.named)}، والاسترداد يضاعف ${a.pawns.poss === 'your' ? 'بيادقك' : 'البيادق'}`),
    capture:fact(a => `${V(a, 'أخذ')} ${np(a.at)}`, a => `${V(a, 'أخذ')} ${np(a.named)}`),
    fork:fact(a => `${V(a, 'هاجم')} ${join(a.targets.map(t => np(t)))} معًا`),
    pin:fact(a => `${V(a, 'ثبّت')} ${np(a.front)} أمام ${np(a.back)}`),
    skewer:fact(a => `${V(a, 'هاجم')} ${np(a.front)} و${np(a.back)} خلفه`),
    trap:fact(a => `${V(a, 'حاصر')} ${np(a.target)}`),
    discoverAlso:fact(a => `${V(a, 'هاجم')} ${np(a.also)} و${V(a, 'كشف')} هجومًا على ${np(a.target)}`),
    discover:fact(a => `${V(a, 'كشف')} هجومًا على ${np(a.target)}`),
    mateThreat:fact(a => `${V(a, 'هدد')} بكش مات على ${a.square}`),
    kick:fact(a => `${V(a, 'طرد')} ${np(a.target)} ببيدق`),
    attackTempo:fact(a => `${V(a, 'هاجم')} ${np(a.target)} مع كسب الوقت`),
    attack:fact(a => `${V(a, 'هاجم')} ${np(a.target)}`),
    checkKing:fact(a => `${V(a, 'عطي')} كش ملك`),
    giveCheck:fact(a => `${V(a, 'عطي')} ${a.kind === 'double' ? 'كشًا مزدوجًا' : 'كشًا مكشوفًا'}`),
    checkmate:fact(a => `${V(a, 'عطي')} كش مات`),
    // What a quiet move is for.
    castleSame:fact(a => `${V(a, 'بيّت')} ${castle(a.wing)} في جهة ${np(a.king)} نفسها: خيار متين`, a => `${V(a, 'بيّت')} ${castle(a.wing)}`),
    castleOpposite:fact(a => `${V(a, 'بيّت')} ${castle(a.wing)} عكس ${np(a.king)}، فيمكن للطرفين الهجوم`, a => `${V(a, 'بيّت')} ${castle(a.wing)}`),
    castleSafety:fact(a => `${V(a, 'بيّت')} ${castle(a.wing)} و${V(a, 'ؤمّن')} ${own(a, 'k')}`, a => `${V(a, 'ؤمّن')} الملك`),
    challenge:fact(a => `${V(a, 'تحدى')} ${pawn(a.poss)} على ${a.square}`, a => `${V(a, 'تحدى')} البيدق على ${a.square}`),
    save:fact(a => `${V(a, 'نقذ')} ${own(a, a.type)} من ${np(a.by)}`, a => `${V(a, 'بعد')} ${THE[a.type]} عن الهجوم`),
    blockPassed:fact(a => `${V(a, 'وقف')} ${pawn(a.poss)} الحر على ${a.square}`, a => `${V(a, 'وقف')} البيدق الحر على ${a.square}`),
    pushPassed:{ing:() => 'فيدفع البيدق الحر', act:a => `${V(a, 'دفع')} البيدق الحر إلى ${a.square} نحو الترقية`,
      line:a => a.p === 'you' ? (a.close ? 'بيدقك الحر على بعد خطوة من الترقية.' : 'تقرّب بيدقك الحر من الترقية.')
        : a.close ? 'بيدق الخصم الحر على بعد خطوة من الترقية.' : 'يدفع الخصم بيدقه الحر: راقبه.'},
    createPassed:fact(a => `${V(a, 'صنع')} بيدقًا حرًا على ${a.square}`),
    doubleRooks:fact(a => `${V(a, 'ضاعف')} الرخين على العمود ${a.file}`),
    seventh:fact(a => `${V(a, 'ضع')} ${own(a, 'r')} على الصف السابع، موقع قوي كلاسيكي`, a => `${V(a, 'صل')} إلى الصف السابع`),
    openFile:fact(a => `${V(a, 'ضع')} الرخ على العمود ${a.file} المفتوح`, a => `${V(a, 'حتل')} العمود ${a.file} المفتوح`),
    semiOpen:fact(a => `${V(a, 'ضع')} الرخ على العمود ${a.file} شبه المفتوح مقابل ${np(a.facing)}`, a => `${V(a, 'حتل')} العمود ${a.file} شبه المفتوح`),
    outpost:fact(a => `${V(a, 'ضع')} الحصان على ${a.square} حيث لا يطرده أي بيدق`),
    luft:fact(a => `${V(a, 'فتح')} مربع هروب على ${a.square} ل${own(a, 'k')}`, a => `${V(a, 'فتح')} مربع هروب للملك`),
    keepOff:fact(a => `${V(a, 'بعد')} ${np(a.piece)} عن ${a.square}`),
    connect:fact(a => `${V(a, 'ربط')} الرخين ليحمي أحدهما الآخر`, a => `${V(a, 'ربط')} الرخين`),
    defend:{ing:a => `فيحمي ${THE[a.type]} على ${a.square}`, act:a => `${V(a, 'حمي')} ${own(a, a.type)} المعلّق على ${a.square}`,
      line:a => pick([`أحسنت: تحمي ${YOUR[a.type]} على ${a.square}.`, `تسارع لحماية ${YOUR[a.type]} على ${a.square}.`], a.k)},
    centerChallenge:fact(a => `${V(a, 'كسب')} مساحة و${V(a, 'تحدى')} ${pawn(a.poss)} على ${a.square}`, a => `${V(a, 'تحدى')} البيدق على ${a.square}`),
    centerBacked:fact(a => `${V(a, 'كسب')} مساحة في الوسط بدعم البيدق على ${a.square}`, a => `${V(a, 'كسب')} مساحة في الوسط`),
    centerBishop:fact(a => pick([`${V(a, 'سيطر')} على الوسط و${V(a, 'فتح')} الطريق ل${own(a, 'b')} على ${a.square}`,
      `${V(a, 'حتل')} الوسط و${V(a, 'حرّر')} ${own(a, 'b')} على ${a.square}`], a.k), a => `${V(a, 'سيطر')} على الوسط`),
    center:fact(a => `${V(a, 'كسب')} مساحة في الوسط`),
    support:fact(a => `${V(a, 'دعم')} ${own(a, 'p')} على ${a.square}`, a => `${V(a, 'دعم')} البيدق على ${a.square}`),
    chain:fact(a => `${V(a, 'بني')} سلسلة بيادق مع البيدق على ${a.square}`, a => `${V(a, 'بني')} سلسلة بيادق`),
    longDiagonal:fact(a => `${V(a, 'ضع')} الفيل على القطر الطويل`),
    developPressure:fact(a => `${V(a, 'طوّر')} ${THE[a.type]} و${V(a, 'ضغط')} على ${np(a.guard)} الذي يحمي ${a.ward}`,
      a => `${V(a, 'ضغط')} على ${np(a.guard)} الذي يحمي ${a.ward}`),
    developAttack:fact(a => `${V(a, 'طوّر')} ${THE[a.type]} و${V(a, 'هاجم')} ${np(a.target)}`, a => `${V(a, 'طوّر')} مع مهاجمة ${np(a.target)}`),
    developCastleCenter:fact(a => `${V(a, 'طوّر')} ${THE[a.type]} نحو ${join(a.squares)} و${V(a, 'ستعد')} للتبييت`, a => `${V(a, 'طوّر')} ${THE[a.type]}`),
    developCastle:fact(a => `${V(a, 'طوّر')} ${THE[a.type]} و${V(a, 'حضّر')} للتبييت ${a.wing === 'kingside' ? 'القصير' : 'الطويل'}`,
      a => `${V(a, 'طوّر')} ${THE[a.type]} استعدادًا للتبييت`),
    developCenter:fact(a => pick([`${V(a, 'طوّر')} ${THE[a.type]} و${V(a, 'سيطر')} على ${join(a.squares)}`, `${V(a, 'طوّر')} ${THE[a.type]} نحو الوسط مستهدفًا ${join(a.squares)}`], a.k),
      a => `${V(a, 'طوّر')} ${THE[a.type]} نحو ${join(a.squares)}`),
    develop:fact(a => `${V(a, 'دخل')} ${THE[a.type]} إلى اللعب`, a => `${V(a, 'طوّر')} ${THE[a.type]}`),
    pressure:fact(a => `${V(a, 'ضغط')} على ${np(a.guard)} الذي يحمي ${a.ward}`),
    kingCenter:{ing:() => 'فيقود الملك نحو الوسط', act:a => `${V(a, 'قود')} الملك نحو الوسط استعدادًا للنهاية`,
      line:a => a.p === 'you' ? 'تقود ملكك نحو الوسط: في النهاية الملك قطعة مقاتلة.' : 'ينشّط الخصم ملكه: في النهاية الملك قطعة مقاتلة.'},
    active:{ing:a => `فينشّط ${THE[a.type]}`, act:a => `${V(a, 'نقل')} ${THE[a.type]} إلى مربع أكثر نشاطًا`,
      line:a => `${a.p === 'you' ? YOUR[a.type] : NOUN[a.type] + ' الخصم'} الآن أكثر نشاطًا.`},
    openDiagonal:fact(a => `${V(a, 'فتح')} قطرًا ل${own(a, 'b')} على ${a.square}`, a => `${V(a, 'فتح')} قطرًا للفيل على ${a.square}`),
    fight:fact(a => `${V(a, 'نافس')} على ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(a => `${V(a, 'خسر')} حق التبييت`),
    loosen:fact(a => `${V(a, 'ضعف')} البيادق أمام ${own(a, 'k')}`),
    undevelop:fact(a => `${V(a, 'عيد')} ${THE[a.type]} إلى ${a.square} متراجعًا عن تطويره`),
    blocksPawn:a => `${THE[a.type]} على ${a.square} يسدّ طريق ${pawn(a.own)} على ${a.pawn}.`,
    slipMate:fact(a => `${V(a, 'فوّت')} كش مات إجباريًا`),
    hang:fact(a => `${V(a, 'ترك')} ${np(a.piece, {self:a.p})} عرضة للنقلة ${a.link}`),
    leaveHanging:fact(a => `${V(a, 'ترك')} ${np(a.piece, {self:a.p})} بلا حماية أمام ${a.link}`),
    giveUp:fact(a => `${V(a, 'تخلى')} عن ${THE[a.type]} مقابل ${NOUN[a.captured]}${a.check ? ' مع كش' : ''}`),
    offer:fact(a => `${V(a, 'ضحّي')} ب${THE[a.type]} على ${a.square}${a.check ? ' مع كش' : ''}`),
    promote:fact(a => `${V(a, 'رقّي')} البيدق إلى ${NOUN[a.type]}`),
    mateNext:fact(a => `${V(a, 'عطي')} كش مات في النقلة التالية`),
    mateIn:fact(a => `${V(a, 'فرض')} كش مات في ${a.n} نقلات`),
    stepOut:fact(a => `${V(a, 'خرج')} الملك من الكش`),
    blockCheck:fact(a => `${V(a, 'صدّ')} الكش`),
    prepare:fact(a => `${V(a, 'حضّر')} ${a.link}، ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `يجب التعامل مع الكش أولًا، فيبقى ${join(a.rest.map(t => np(t)))} بلا حماية.`,
    cFork:a => `${a.p === 'you' ? 'لا يمكنك' : 'لا يمكن ' + FOR[a.p]} إنقاذ ${a.n === 2 ? 'القطعتين' : 'كل القطع'} معًا.`,
    cPinKing:a => `${THE[a.type]} المثبّت لا يستطيع التحرك دون كشف الملك.`,
    cPin:a => `إذا تحرك ${THE[a.type]} انكشف ${np(a.back)} خلفه.`,
    cSkewerKing:a => `حين يتنحى الملك يمكن أخذ ${np(a.back)}.`,
    cSkewer:a => `إذا تنحّى ${THE[a.type]} يمكن أخذ ${np(a.back)} خلفه.`,
    cTrap:a => `لم يعد لدى ${THE[a.type]} مربع آمن.`,
    cDiscovered:a => `تحرّك ${THE[a.type]} فتح الخط أمام ${np(a.by)}.`,
    cLooseMoved:a => `${a.link} نقل ${THE[a.type]} إلى مربع بلا حماية.`,
    cLooseLeft:a => `${a.link} ترك ${THE[a.type]} على ${a.square} بلا حماية.`,
    cDouble:() => 'قطعتان تعطيان كش معًا، فلا ردّ إلا بنقلة الملك.',
    cRevealed:a => `تنحّى ${THE[a.type]}، فصار ${np(a.by)} يعطي كش.`,
    // How the evaluation moved.
    swingSlip:a => say(a.p, `${V(a, 'فرّط')} في الأفضلية؛ عادت المباراة متعادلة`),
    swingTurn:a => `هذا يقلب المباراة: الآن ${stand(a.to, a.winning)}.`,
    swingLevel:a => `كانت المباراة متعادلة؛ الآن ${stand(a.to, a.winning)}.`,
    swingStill:a => a.p === 'you' ? 'ما زلت أفضل، لكنك لم تعد تفوز.' : `ما زال ${SUBJECT[a.p]} أفضل، لكنه لم يعد يفوز.`,
    swingHarder:a => a.p === 'you' ? 'وضعيتك تزداد صعوبة.' : `وضعية ${SUBJECT[a.p]} تزداد صعوبة.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'كش مات للأبيض' : 'كش مات للأسود',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}، ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}، فيمنع كش مات.`,
    loss:a => `هذا ${GIVE[a.to]} وضعية ${a.much ? 'أفضل بكثير' : 'أفضل'}.`,
    bestReply:a => `أفضل ردّ ${FOR[a.p]} هو ${a.link}.`,
    mated:() => 'كش مات. لا مهرب قانونيًا للملك.',
    stalemate:() => 'ردب: لا نقلات قانونية، لكن الملك ليس في كش.',
    allowsMate:a => `${allows(a)}، كش مات.`,
    facingMate:a => `لا يزال كش مات إجباري يهدّد${a.p === 'you' ? 'ك' : ' ' + SUBJECT[a.p]}.`,
    haveMate:a => `لديك الآن كش مات إجباري في ${a.n} نقلات.`,
    allowsMateIn:a => `يتيح هذا ${FOR_TO[a.to]} كش مات في ${a.n} نقلات.`,
    missed:a => `${a.p === 'you' ? 'فاتتك' : 'فاتت ' + SUBJECT[a.p]} ${a.link}، ${a.ing}.`,
    misses:a => `هذا يفوّت ${a.link}، ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}، فيرقّي البيدق إلى ${NOUN[a.type]}.`,
    allowsCheck:a => `${allows(a)}، فيعطي كش ملك.`,
    allows:a => `${allows(a)}، ${a.ing}.`,
    stronger:() => 'كانت هناك نقلة أقوى.',
    onlyMove:() => 'النقلة القانونية الوحيدة.',
    plainRecapture:a => `استرداد بسيط ب${THE[a.type]}.`,
    wasStronger:a => `كانت نقلة ${a.link} أقوى، ${a.ing}.`,
    solid:a => `نقلة متينة، لكن نقلة ${a.link} كانت أقوى، ${a.ing}.`,
    preferred:a => `فضّل Stockfish قليلًا ${a.link}، ${a.ing}.`,
    explore:() => 'استكشف متابعة المحرك المتاحة.',
    waiting:() => 'في انتظار تحليل هذه النقلة.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'تضحية يقيّمها Stockfish على أنها سليمة.',
    great:a => a.p === 'you' ? 'ردّ قوي يعاقب خطأ الخصم.' : a.p === 'they' ? 'ردّ قوي يعاقب خطأك.' : 'ردّ قوي على الخطأ السابق.',
    best:a => a.p === 'you' ? ['وجدت أفضل نقلة لدى Stockfish.', 'هذه بالضبط نقلة Stockfish.', 'بالضبط: الخيار الأول للمحرك.', 'الخيار الأول لدى Stockfish في هذه الوضعية.']
      : a.p === 'they' ? ['وجد خصمك أفضل نقلة لدى Stockfish.', 'هذه بالضبط نقلة Stockfish.', 'الخيار الأول للمحرك هنا.', 'الخيار الأول لدى Stockfish في هذه الوضعية.']
      : ['الخيار الأول لدى Stockfish في هذه الوضعية.', 'هذه بالضبط نقلة Stockfish.', 'أفضل نقلة للمحرك هنا.'],
    excellent:() => ['نقلة دقيقة تحفظ سلامة الوضعية.', 'تكاد تضاهي أفضل نقلة للمحرك.', 'قريبة من الخيار الأول للمحرك.'],
    good:() => ['نقلة قابلة للعب مع توفّر خيار أقوى.', 'قابلة للعب رغم وجود خيار أقوى.'],
    book:() => ['نقلة افتتاحية معروفة.', 'من نظرية الافتتاح المعتادة.', 'نقلة من التفريع الرئيسي للافتتاحية.', 'نظرية الافتتاح معروفة هنا.'],
  },
};
