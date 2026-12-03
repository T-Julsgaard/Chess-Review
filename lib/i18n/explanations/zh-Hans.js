// Engine explanations in Simplified Chinese. See shared.js for the format.
// Chinese verbs do not change with the subject, so a fact reads the same after
// a move ("更好的走法是 马 f3，吃掉 e5 兵") and after a subject. Squares and move
// links keep a space on each side; `wrap` drops the spaces next to Chinese
// punctuation. Characters are full width, so two lines hold about half as many.
import {pick} from './shared.js';

const NOUN = {p:'兵', n:'马', b:'象', r:'车', q:'后', k:'王'};
const SUBJECT = {you:'你', they:'对方', w:'白方', b:'黑方'};
const TO = {you:'你', they:'你的对手', w:'白方', b:'黑方'};
const OF = {you:'你', they:'对方', w:'白方', b:'黑方'};
const NUMBER = ['', '一', '两', '三', '四', '五', '六', '七', '八'];

// Facts are joined with "，并"; pieces and squares with "、" and "和".
const join = (and, comma) => items => items.length < 2 ? items.join('') : items.slice(0, -1).join(comma) + and + items.at(-1);
const list = join('，并', '，');
const nouns = join('和', '、');
const tidy = text => text.replace(/\s+/g, ' ').replace(/ ?([，。：；、（）]) ?/g, '$1').trim();
const the = type => NOUN[type];
// "你的 e4 马", " e4 马" (the opponent's), "自己的 e4 象" (self, for a subject other than you).
function np(ref, {self = null, undefended = false} = {}) {
  const owner = self ? (self === 'you' ? '你' : '自己') : ref.poss === 'your' ? '你'
    : ref.poss === 'color' ? (ref.color === 'w' ? '白方' : '黑方') : '';
  return `${owner}${owner || undefended ? (undefended ? '无保护的' : '的') : ''}${ref.square ? ` ${ref.square} ` : ''}${NOUN[ref.type]}`;
}
const who = a => a.p === 'you' ? '你' : '自己';
const own = (a, type) => `${who(a)}的${NOUN[type]}`;
const material = types => nouns([...new Set(types)].map(type => `${NUMBER[types.filter(t => t === type).length]}个${NOUN[type]}`));
const castle = wing => wing === 'kingside' ? '短易位' : '长易位';
// A fact reads the same after a move and after a subject.
const fact = (act, ing = act) => ({ing, act});
const allows = a => a.reply ? `你可以应以 ${a.link}` : `这允许 ${a.link}`;
const lead = a => a.theirs ? `对方的最佳走法是 ${a.link}` : `更好的走法是 ${a.link}`;
const stand = (to, winning) => TO[to] + (winning ? '胜势' : '占优');

export default {
  length:52,
  wrap:tidy,
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? '短易位' : '长易位';
    return NOUN[type] + (capture ? '吃 ' : ' ') + to + (promotion ? `（${NOUN[promotion]}）` : '');
  },
  say:(p, act) => SUBJECT[p] + act + '。',
  list,
  check:kind => ({direct:'，同时将军', double:'，同时双将', discovered:'，同时闪将'})[kind],
  m:{
    // What a move does.
    win:fact(a => a.back ? `夺回${material(a.won)}` : a.lost.length ? `用${material(a.lost)}换得${material(a.won)}` : `赢得${material(a.won)}`),
    recapture:fact(a => `${a.doubled ? '接受叠兵，' : ''}吃回${np(a.at)}`, a => `${a.doubled ? '接受叠兵，' : ''}吃回${np(a.named)}`),
    captureLoose:fact(a => '吃掉' + np(a.at, {undefended:true}), a => '吃掉' + np(a.named, {undefended:true})),
    captureWith:fact(a => `用${NOUN[a.by]}吃掉${np(a.at)}`, a => `用${NOUN[a.by]}吃掉${np(a.named)}`),
    captureDoubles:fact(a => `吃掉${np(a.at)}，回吃后形成叠兵`, a => `吃掉${np(a.named)}，回吃后形成叠兵`),
    capture:fact(a => '吃掉' + np(a.at), a => '吃掉' + np(a.named)),
    fork:fact(a => '捉双' + nouns(a.targets.map(t => np(t)))),
    pin:fact(a => `牵制${np(a.front)}，后面是${np(a.back)}`),
    skewer:fact(a => `串击${np(a.front)}和后面的${np(a.back)}`),
    trap:fact(a => '困住' + np(a.target)),
    discoverAlso:fact(a => `攻击${np(a.also)}，同时闪击${np(a.target)}`),
    discover:fact(a => '闪击' + np(a.target)),
    mateThreat:fact(a => `威胁在 ${a.square} 将杀`),
    kick:fact(a => `用兵驱赶${np(a.target)}`),
    attackTempo:fact(a => `攻击${np(a.target)}，抢得先手`),
    attack:fact(a => '攻击' + np(a.target)),
    checkKing:fact(a => `对${np(a.king)}将军`),
    giveCheck:fact(a => a.kind === 'double' ? '双将' : '闪将'),
    checkmate:fact(() => '将杀'),
    // What a quiet move is for.
    castleSame:fact(a => `${castle(a.wing)}，与${np(a.king)}同侧：稳健的选择`, a => castle(a.wing)),
    castleOpposite:fact(a => `${castle(a.wing)}，与${np(a.king)}异侧，双方都可进攻`, a => castle(a.wing)),
    castleSafety:fact(a => `${castle(a.wing)}，让${own(a, 'k')}转到安全处`, () => '让王转到安全处'),
    challenge:fact(a => '挑战' + np({type:'p', poss:a.poss, square:a.square}), a => `挑战 ${a.square} 兵`),
    save:fact(a => `让${own(a, a.type)}躲开${np(a.by)}的攻击`, a => `让${the(a.type)}躲开攻击`),
    blockPassed:fact(a => `封锁${a.poss === 'your' ? '你的' : ''} ${a.square} 通路兵`, a => `封锁 ${a.square} 通路兵`),
    pushPassed:{ing:() => '推进通路兵', act:a => `把通路兵推到 ${a.square}，奔向升变`,
      line:a => a.p === 'you' ? (a.close ? '你的通路兵离升变只差一步。' : '你把通路兵推向升变。')
        : a.close ? '对方的通路兵离升变只差一步。' : '对方推进通路兵：要盯紧它。'},
    createPassed:fact(a => `在 ${a.square} 制造通路兵`),
    doubleRooks:fact(a => `在 ${a.file} 线叠车`),
    seventh:fact(a => `把${own(a, 'r')}放到第七横线，经典的强势位置`, () => '占据第七横线'),
    openFile:fact(a => `把车放到开放的 ${a.file} 线`, a => `占据开放的 ${a.file} 线`),
    semiOpen:fact(a => `把车放到半开放的 ${a.file} 线，正对${np(a.facing)}`, a => `占据半开放的 ${a.file} 线`),
    outpost:fact(a => `把马放到 ${a.square}，兵无法驱赶它`),
    luft:fact(a => `在 ${a.square} 为${own(a, 'k')}留出透气格`, () => '为王留出透气格'),
    keepOff:fact(a => `阻止${np(a.piece)}到达 ${a.square}`),
    connect:fact(() => '连通双车，使其互相保护', () => '连通双车'),
    defend:{ing:a => `保护 ${a.square} ${the(a.type)}`, act:a => `保护${who(a)}悬着的 ${a.square} ${the(a.type)}`,
      line:a => pick([`好棋：你保护了 ${a.square} 的${the(a.type)}。`, `你及时保护了 ${a.square} 的${the(a.type)}。`], a.k)},
    centerChallenge:fact(a => '抢占空间，并挑战' + np({type:'p', poss:a.poss, square:a.square}), a => `挑战 ${a.square} 兵`),
    centerBacked:fact(a => `在中心抢占空间，有 ${a.square} 兵支持`, () => '在中心抢占空间'),
    centerBishop:fact(a => pick([`占据中心，放出${who(a)}的 ${a.square} 象`, `抢占中心，打开${who(a)}的 ${a.square} 象`], a.k), () => '占据中心'),
    center:fact(() => '在中心抢占空间'),
    support:fact(a => `支持${who(a)}的 ${a.square} 兵`, a => `支持 ${a.square} 兵`),
    chain:fact(a => `与 ${a.square} 兵组成兵链`, () => '组成兵链'),
    longDiagonal:fact(() => '把象放到长对角线'),
    developPressure:fact(a => `出动${the(a.type)}，向保护 ${a.ward} 的${np(a.guard)}施压`, a => `向保护 ${a.ward} 的${np(a.guard)}施压`),
    developAttack:fact(a => `出动${the(a.type)}并攻击${np(a.target)}`, a => `出子并攻击${np(a.target)}`),
    developCastleCenter:fact(a => `把${the(a.type)}出动到 ${nouns(a.squares)} 方向，准备易位`, a => `出动${the(a.type)}`),
    developCastle:fact(a => `出动${the(a.type)}，准备${castle(a.wing)}`, a => `出动${the(a.type)}准备易位`),
    developCenter:fact(a => pick([`出动${the(a.type)}，控制 ${nouns(a.squares)}`, `把${the(a.type)}出动到中心，瞄准 ${nouns(a.squares)}`], a.k),
      a => `把${the(a.type)}出动到 ${nouns(a.squares)} 方向`),
    develop:fact(a => `把${the(a.type)}投入战斗`, a => `出动${the(a.type)}`),
    pressure:fact(a => `向保护 ${a.ward} 的${np(a.guard)}施压`),
    kingCenter:{ing:() => '把王带向中心', act:() => '为残局把王带向中心',
      line:a => a.p === 'you' ? '你把王带向中心：残局中王也是作战子力。' : '对方激活了王：残局中王也是作战子力。'},
    active:{ing:a => `激活${the(a.type)}`, act:a => `把${the(a.type)}调到更活跃的格子`,
      line:a => `${a.p === 'you' ? '你' : '对方'}的${the(a.type)}现在更活跃了。`},
    openDiagonal:fact(a => `为${who(a)}的 ${a.square} 象打开斜线`, a => `为 ${a.square} 象打开斜线`),
    fight:fact(a => `争夺 ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(() => '失去易位权'),
    loosen:fact(a => `削弱${own(a, 'k')}前面的兵`),
    undevelop:fact(a => `把${the(a.type)}退回 ${a.square}，浪费了出子`),
    blocksPawn:a => tidy(`${a.square} ${the(a.type)}挡住了${a.own === 'your' ? '你的' : ''} ${a.pawn} 兵。`),
    slipMate:fact(() => '错失强制将杀'),
    hang:fact(a => `让${np(a.piece, {self:a.p})}被 ${a.link} 白吃`),
    leaveHanging:fact(a => `让${np(a.piece, {self:a.p})}在 ${a.link} 面前无人保护`),
    giveUp:fact(a => `用${the(a.type)}换${the(a.captured)}${a.check ? '，同时将军' : ''}`),
    offer:fact(a => `在 ${a.square} 弃${the(a.type)}${a.check ? '，同时将军' : ''}`),
    promote:fact(a => `升变为${the(a.type)}`),
    mateNext:fact(() => '下一步将杀'),
    mateIn:fact(a => `在 ${a.n} 步内强制将杀`),
    stepOut:fact(() => '让王躲开将军'),
    blockCheck:fact(() => '垫将'),
    prepare:fact(a => `准备 ${a.link}，${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `必须先应将，${nouns(a.rest.map(t => np(t)))}便无人保护。`,
    cFork:a => `${SUBJECT[a.p]}无法同时救${a.n === 2 ? '两个子' : '所有子'}。`,
    cPinKing:a => `被牵制的${the(a.type)}一动就会暴露王。`,
    cPin:a => `${the(a.type)}一离开，后面的${np(a.back)}就会暴露。`,
    cSkewerKing:a => `王让开后，${np(a.back)}就会被吃。`,
    cSkewer:a => `${the(a.type)}一让开，后面的${np(a.back)}就会被吃。`,
    cTrap:a => `${the(a.type)}已没有安全的格子。`,
    cDiscovered:a => `${the(a.type)}一走，就为${np(a.by)}打开了线路。`,
    cLooseMoved:a => `${a.link} 把${the(a.type)}走到了无人保护的格子。`,
    cLooseLeft:a => `${a.link} 让 ${a.square} ${the(a.type)}失去了保护。`,
    cDouble:() => '两个子同时将军，只能走王来应将。',
    cRevealed:a => `${the(a.type)}让开了路，现在${np(a.by)}在将军。`,
    // How the evaluation moved.
    swingSlip:a => `${SUBJECT[a.p]}丢掉了优势，局面重新均衡。`,
    swingTurn:a => `局势逆转：现在${stand(a.to, a.winning)}。`,
    swingLevel:a => `局面原本均衡，现在${stand(a.to, a.winning)}。`,
    swingStill:a => `${SUBJECT[a.p]}仍然占优，但已不再是胜势。`,
    swingHarder:a => `${OF[a.p]}的局面更加困难了。`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? '白方将杀' : '黑方将杀',
    better:a => lead(a) + '。',
    betterWhy:a => `${lead(a)}，${a.ing}。`,
    betterStopsMate:a => `${lead(a)}，从而阻止将杀。`,
    loss:a => `这让${TO[a.to]}的局面${a.much ? '好得多' : '更好'}。`,
    bestReply:a => `${OF[a.p]}的最佳应手是 ${a.link}。`,
    mated:() => '将杀。王无法合法脱困。',
    stalemate:() => '逼和：没有合法走法，但王未被将军。',
    allowsMate:a => `${allows(a)}，将杀。`,
    facingMate:a => `${SUBJECT[a.p]}仍然面临强制将杀。`,
    haveMate:a => `你现在可以在 ${a.n} 步内强制将杀。`,
    allowsMateIn:a => `这让${TO[a.to]}可以在 ${a.n} 步内将杀。`,
    missed:a => `${SUBJECT[a.p]}错过了 ${a.link}，${a.ing}。`,
    misses:a => `这错过了 ${a.link}，${a.ing}。`,
    allowsPromotion:a => `${allows(a)}，升变为${the(a.type)}。`,
    allowsCheck:a => `${allows(a)}，对${np(a.king)}将军。`,
    allows:a => `${allows(a)}，${a.ing}。`,
    stronger:() => '还有更强的走法。',
    onlyMove:() => '唯一合法走法。',
    plainRecapture:a => `用${the(a.type)}简单回吃。`,
    wasStronger:a => `${a.link} 更强，${a.ing}。`,
    solid:a => `稳健，但 ${a.link} 更强，${a.ing}。`,
    preferred:a => `Stockfish 稍微更喜欢 ${a.link}，${a.ing}。`,
    explore:() => '查看引擎给出的后续走法。',
    waiting:() => '正在等待这步走法的分析。',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Stockfish 认为这步弃子成立。',
    great:a => a.p === 'you' ? '有力的应手，抓住了对方的失误。' : a.p === 'they' ? '有力的应手，抓住了你的失误。' : '有力的应手，抓住了上一步的失误。',
    best:a => a.p === 'you' ? ['你找到了 Stockfish 的首选走法。', '正是 Stockfish 会选择的走法。', '完全正确：引擎的首选。', 'Stockfish 在此局面的首选。']
      : a.p === 'they' ? ['对方找到了 Stockfish 的首选走法。', '正是 Stockfish 会选择的走法。', '引擎在此的首选。', 'Stockfish 在此局面的首选。']
      : ['Stockfish 在此局面的首选。', '正是 Stockfish 会选择的走法。', '引擎在此的最佳走法。'],
    excellent:() => ['一步精准的走法，保持了当前局面。', '几乎和引擎的最佳走法一样强。', '接近引擎的首选。'],
    good:() => ['这步可以走，但还有更强的选项。', '这步可以走，不过有更强的选项。'],
    book:() => ['常见的开局走法。', '标准开局理论。', '开局主线走法。', '这里符合已知的开局理论。'],
  },
};
