// Engine explanations in Turkish. See shared.js for the format.
// "Siz" is left out, as Turkish does: the verb carries it ("alıyorsunuz").
// Every fact ends in a present-tense verb in -yor, so the second person only
// adds "sunuz". Move links never take a suffix: they stand after a colon or
// before "hamlesi" ("At f3 hamlesine"). Squares take theirs by how the digit is read.
import {cap, joiner, pick} from './shared.js';

// Forms: nominative, accusative, dative, genitive.
const BASE = {p:['piyon', 'piyonu', 'piyona', 'piyonun'], n:['at', 'atı', 'ata', 'atın'], b:['fil', 'fili', 'file', 'filin'],
  r:['kale', 'kaleyi', 'kaleye', 'kalenin'], q:['vezir', 'veziri', 'vezire', 'vezirin'], k:['şah', 'şahı', 'şaha', 'şahın']};
// "your knight"
const YOUR = {p:['piyonunuz', 'piyonunuzu', 'piyonunuza', 'piyonunuzun'], n:['atınız', 'atınızı', 'atınıza', 'atınızın'],
  b:['filiniz', 'filinizi', 'filinize', 'filinizin'], r:['kaleniz', 'kalenizi', 'kalenize', 'kalenizin'],
  q:['veziriniz', 'vezirinizi', 'vezirinize', 'vezirinizin'], k:['şahınız', 'şahınızı', 'şahınıza', 'şahınızın']};
// "its own knight", for a subject other than you
const OWN = {p:['piyonu', 'piyonunu', 'piyonuna', 'piyonunun'], n:['atı', 'atını', 'atına', 'atının'],
  b:['fili', 'filini', 'filine', 'filinin'], r:['kalesi', 'kalesini', 'kalesine', 'kalesinin'],
  q:['veziri', 'vezirini', 'vezirine', 'vezirinin'], k:['şahı', 'şahını', 'şahına', 'şahının']};
const CASE = {nom:0, acc:1, dat:2, gen:3};
const WITH = {p:'piyonla', n:'atla', b:'fille', r:'kaleyle', q:'vezirle', k:'şahla'};
const NAME = {p:'Piyon', n:'At', b:'Fil', r:'Kale', q:'Vezir', k:'Şah'};
const SUBJECT = {you:'', they:'Rakip', w:'Beyaz', b:'Siyah'};
const TO = {you:'size', they:'rakibinize', w:'beyaza', b:'siyaha'};
const OF = {you:'sizin', they:'rakibin', w:'beyazın', b:'siyahın'};
const NUMBER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz'];

// Suffixes on a square follow its digit as spoken: bir, iki, üç, dört, beş, altı, yedi, sekiz.
const LOC = ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de'];
const DAT = ['', 'e', 'ye', 'e', 'e', 'e', 'ya', 'ye', 'e'];
const ACC = ['', 'i', 'yi', 'ü', 'ü', 'i', 'yı', 'yi', 'i'];
const rank = square => +square[1];
const at = square => `${square}'${LOC[rank(square)]}`;
const on = square => at(square) + 'ki';
const to = square => `${square}'${DAT[rank(square)]}`;
const sq = square => `${square}'${ACC[rank(square)]}`;

const list = joiner(' ve ');
const capital = text => cap(text, 'tr');
// The verb for the subject: "alıyor", "alıyorsunuz".
const V = (a, verb) => verb + (a.p === 'you' ? 'sunuz' : '');
// "e4'teki korumasız atınızı", "e4'teki atı" (the opponent's), "atını" (self, for a subject other than you).
function np(ref, kase = 'nom', {self = null, undefended = false} = {}) {
  const table = self ? (self === 'you' ? YOUR : OWN) : ref.poss === 'your' ? YOUR : BASE;
  return [ref.square ? on(ref.square) : '', undefended ? 'korumasız' : '',
    ref.poss === 'color' ? (ref.color === 'w' ? 'beyaz' : 'siyah') : '', table[ref.type][CASE[kase]]].filter(Boolean).join(' ');
}
const the = (type, kase = 'nom') => BASE[type][CASE[kase]];
const own = (a, type, kase = 'nom') => (a.p === 'you' ? YOUR : OWN)[type][CASE[kase]];
const material = types => list([...new Set(types)].map(type => `${NUMBER[types.filter(t => t === type).length]} ${the(type)}`));
const gain = a => (a.lost.length ? material(a.lost) + ' karşılığında ' : '') + material(a.won);
const castle = wing => wing === 'kingside' ? 'kısa' : 'uzun';
const squares = items => list(items) + (items.length > 1 ? ' karelerini' : ' karesini');
// A fact: the same verb phrase after a move (third person) and after a subject.
const fact = (act, ing = act) => ({ing:a => ing({...a, p:null}), act});
const allows = a => a.reply ? `Yanıt olarak oynayabilirsiniz: ${a.link}` : `İzin verilen hamle: ${a.link}`;
const lead = a => a.theirs ? `Rakibin en iyi hamlesi: ${a.link}` : `Daha iyisi: ${a.link}`;
const stand = (who, winning) => who === 'you' ? (winning ? 'kazanıyorsunuz' : 'daha iyisiniz')
  : `${who === 'they' ? 'rakibiniz' : SUBJECT[who].toLocaleLowerCase('tr')} ${winning ? 'kazanıyor' : 'daha iyi'}`;
// A sentence for a person. One that would open on a square ("e4'teki …") names "Siz".
const say = (p, act) => (SUBJECT[p] ? `${SUBJECT[p]} ${act}` : /^[a-h][1-8]/.test(act) ? 'Siz ' + act : capital(act)) + '.';

export default {
  label({piece:type, capture, to:square, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Kısa rok' : 'Uzun rok';
    return NAME[type] + (capture ? ' x ' : ' ') + square + (promotion ? ` (${the(promotion)})` : '');
  },
  say,
  list,
  check:kind => ({direct:', şah çekerek', double:', çifte şah çekerek', discovered:', açarak şah çekerek'})[kind],
  m:{
    // What a move does.
    win:fact(a => `${gain(a)} ${a.back ? 'geri ' : ''}${V(a, 'kazanıyor')}`),
    recapture:fact(a => `${a.doubled ? 'çift piyonu kabul edip ' : ''}${np(a.at, 'acc')} geri ${V(a, 'alıyor')}`,
      a => `${a.doubled ? 'çift piyonu kabul edip ' : ''}${np(a.named, 'acc')} geri alıyor`),
    captureLoose:fact(a => `${np(a.at, 'acc', {undefended:true})} ${V(a, 'alıyor')}`, a => `${np(a.named, 'acc', {undefended:true})} alıyor`),
    captureWith:fact(a => `${np(a.at, 'acc')} ${WITH[a.by]} ${V(a, 'alıyor')}`, a => `${np(a.named, 'acc')} ${WITH[a.by]} alıyor`),
    captureDoubles:fact(a => `${np(a.at, 'acc')} alıp ${a.pawns.poss === 'your' ? 'piyonlarınızı' : 'piyonları'} çiftlemeye ${V(a, 'zorluyor')}`,
      a => `${np(a.named, 'acc')} alıp ${a.pawns.poss === 'your' ? 'piyonlarınızı' : 'piyonları'} çiftlemeye zorluyor`),
    capture:fact(a => `${np(a.at, 'acc')} ${V(a, 'alıyor')}`, a => `${np(a.named, 'acc')} alıyor`),
    fork:fact(a => `${list(a.targets.map(t => np(t, 'dat')))} çatal ${V(a, 'atıyor')}`),
    pin:fact(a => `${np(a.front, 'acc')} ${np(a.back, 'dat')} karşı açmaza ${V(a, 'alıyor')}`),
    skewer:fact(a => `${np(a.front, 'acc')} ve arkasındaki ${np(a.back, 'acc')} şişe ${V(a, 'alıyor')}`),
    trap:fact(a => `${np(a.target, 'acc')} ${V(a, 'hapsediyor')}`),
    discoverAlso:fact(a => `${np(a.also, 'acc')} tehdit edip ${np(a.target, 'dat')} açarak ${V(a, 'saldırıyor')}`),
    discover:fact(a => `${np(a.target, 'dat')} açarak ${V(a, 'saldırıyor')}`),
    mateThreat:fact(a => `${at(a.square)} mat tehdit ${V(a, 'ediyor')}`),
    kick:fact(a => `${np(a.target, 'acc')} piyonla ${V(a, 'kovalıyor')}`),
    attackTempo:fact(a => `${np(a.target, 'acc')} tempo kazanarak tehdit ${V(a, 'ediyor')}`),
    attack:fact(a => `${np(a.target, 'acc')} tehdit ${V(a, 'ediyor')}`),
    checkKing:fact(a => `şah ${V(a, 'çekiyor')}`),
    giveCheck:fact(a => `${a.kind === 'double' ? 'çifte' : 'açarak'} şah ${V(a, 'çekiyor')}`),
    checkmate:fact(a => `mat ${V(a, 'ediyor')}`),
    // What a quiet move is for.
    castleSame:fact(a => `${castle(a.wing)} rok ${V(a, 'yapıyor')}; şahlar aynı kanatta, sağlam bir seçim`, a => `${castle(a.wing)} rok yapıyor`),
    castleOpposite:fact(a => `${castle(a.wing)} rok ${V(a, 'yapıyor')}; şahlar zıt kanatlarda, iki taraf da saldırabilir`, a => `${castle(a.wing)} rok yapıyor`),
    castleSafety:fact(a => `${castle(a.wing)} rok yapıp ${own(a, 'k', 'acc')} güvenceye ${V(a, 'alıyor')}`, () => 'şahı güvenceye alıyor'),
    challenge:fact(a => `${np({type:'p', poss:a.poss, square:a.square}, 'acc')} ${V(a, 'zorluyor')}`, a => `${on(a.square)} piyonu zorluyor`),
    save:fact(a => `${own(a, a.type, 'acc')} saldırıdan ${V(a, 'kurtarıyor')}`, a => `${the(a.type, 'acc')} saldırıdan kurtarıyor`),
    blockPassed:fact(a => `${on(a.square)} geçer ${a.poss === 'your' ? 'piyonunuzu' : 'piyonu'} ${V(a, 'durduruyor')}`, a => `${on(a.square)} geçer piyonu durduruyor`),
    pushPassed:{ing:() => 'geçer piyonu ilerletiyor', act:a => `geçer piyonu terfiye doğru ${to(a.square)} ${V(a, 'ilerletiyor')}`,
      line:a => a.p === 'you' ? (a.close ? 'Geçer piyonunuz terfiye bir adım uzakta.' : 'Geçer piyonunuzu terfiye yaklaştırıyorsunuz.')
        : a.close ? 'Rakibin geçer piyonu terfiye bir adım uzakta.' : 'Rakip geçer piyonunu ilerletiyor: ona dikkat edin.'},
    createPassed:fact(a => `${at(a.square)} geçer piyon ${V(a, 'yaratıyor')}`),
    doubleRooks:fact(a => `kaleleri ${a.file} hattında ${V(a, 'ikiliyor')}`),
    seventh:fact(a => `${own(a, 'r', 'acc')} yedinci yataya, klasik güçlü bir yere ${V(a, 'yerleştiriyor')}`, () => 'yedinci yataya ulaşıyor'),
    openFile:fact(a => `kaleyi açık ${a.file} hattına ${V(a, 'yerleştiriyor')}`, a => `açık ${a.file} hattını alıyor`),
    semiOpen:fact(a => `kaleyi ${np(a.facing, 'gen')} karşısındaki yarı açık ${a.file} hattına ${V(a, 'yerleştiriyor')}`, a => `yarı açık ${a.file} hattını alıyor`),
    outpost:fact(a => `atı hiçbir piyonun kovalayamayacağı ${to(a.square)} ${V(a, 'yerleştiriyor')}`),
    luft:fact(a => `${own(a, 'k', 'dat')} ${a.square} karesinde kaçış yeri ${V(a, 'açıyor')}`, () => 'şaha kaçış yeri açıyor'),
    keepOff:fact(a => `${np(a.piece, 'acc')} ${a.square} karesinden uzak ${V(a, 'tutuyor')}`),
    connect:fact(a => `kaleleri birbirini koruyacak şekilde ${V(a, 'bağlıyor')}`, () => 'kaleleri bağlıyor'),
    defend:{ing:a => `${on(a.square)} ${the(a.type, 'acc')} koruyor`, act:a => `asılı kalan ${on(a.square)} ${own(a, a.type, 'acc')} ${V(a, 'koruyor')}`,
      line:a => pick([`Yerinde hamle: ${on(a.square)} ${YOUR[a.type][1]} koruyorsunuz.`, `Hemen yardıma geliyorsunuz: ${on(a.square)} ${YOUR[a.type][0]} artık güvende.`], a.k)},
    centerChallenge:fact(a => `alan kazanıp ${np({type:'p', poss:a.poss, square:a.square}, 'acc')} ${V(a, 'zorluyor')}`, a => `${on(a.square)} piyonu zorluyor`),
    centerBacked:fact(a => `${on(a.square)} piyonun desteğiyle merkezde alan ${V(a, 'kazanıyor')}`, () => 'merkezde alan kazanıyor'),
    centerBishop:fact(a => pick([`merkezi alıp ${on(a.square)} ${own(a, 'b', 'acc')} serbest ${V(a, 'bırakıyor')}`,
      `merkezi ele geçirip ${on(a.square)} ${own(a, 'b', 'acc')} serbest ${V(a, 'bırakıyor')}`], a.k), () => 'merkezi alıyor'),
    center:fact(a => `merkezde alan ${V(a, 'kazanıyor')}`),
    support:fact(a => `${on(a.square)} ${own(a, 'p', 'acc')} ${V(a, 'destekliyor')}`, a => `${on(a.square)} piyonu destekliyor`),
    chain:fact(a => `${on(a.square)} piyonla bir piyon zinciri ${V(a, 'kuruyor')}`, () => 'piyon zinciri kuruyor'),
    longDiagonal:fact(a => `fili uzun çapraza ${V(a, 'yerleştiriyor')}`),
    developPressure:fact(a => `${the(a.type, 'acc')} geliştirip ${sq(a.ward)} koruyan ${np(a.guard, 'acc')} baskı altına ${V(a, 'alıyor')}`,
      a => `${sq(a.ward)} koruyan ${np(a.guard, 'acc')} baskı altına alıyor`),
    developAttack:fact(a => `${the(a.type, 'acc')} geliştirip ${np(a.target, 'acc')} tehdit ${V(a, 'ediyor')}`, a => `gelişerek ${np(a.target, 'acc')} tehdit ediyor`),
    developCastleCenter:fact(a => `${the(a.type, 'acc')} ${list(a.squares)} yönüne geliştirip roka ${V(a, 'hazırlanıyor')}`, a => `${the(a.type, 'acc')} geliştiriyor`),
    developCastle:fact(a => `${the(a.type, 'acc')} geliştirip ${castle(a.wing)} roku ${V(a, 'hazırlıyor')}`, a => `${the(a.type, 'acc')} rok için geliştiriyor`),
    developCenter:fact(a => pick([`${the(a.type, 'acc')} geliştirip ${squares(a.squares)} kontrol ${V(a, 'ediyor')}`,
      `${the(a.type, 'acc')} merkeze doğru geliştirip ${squares(a.squares)} ${V(a, 'hedefliyor')}`], a.k), a => `${the(a.type, 'acc')} ${list(a.squares)} yönüne geliştiriyor`),
    develop:fact(a => `${the(a.type, 'acc')} oyuna ${V(a, 'sokuyor')}`, a => `${the(a.type, 'acc')} geliştiriyor`),
    pressure:fact(a => `${sq(a.ward)} koruyan ${np(a.guard, 'acc')} baskı altına ${V(a, 'alıyor')}`),
    kingCenter:{ing:() => 'şahı merkeze getiriyor', act:a => `oyun sonu için şahı merkeze ${V(a, 'getiriyor')}`,
      line:a => a.p === 'you' ? 'Şahınızı merkeze getiriyorsunuz: oyun sonunda şah da savaşır.'
        : 'Rakip şahını harekete geçiriyor: oyun sonunda şah da savaşır.'},
    active:{ing:a => `${the(a.type, 'acc')} etkinleştiriyor`, act:a => `${the(a.type, 'acc')} daha etkin bir kareye ${V(a, 'taşıyor')}`,
      line:a => a.p === 'you' ? `${capital(YOUR[a.type][0])} artık daha etkin.` : `Rakibin ${OWN[a.type][0]} artık daha etkin.`},
    openDiagonal:fact(a => `${on(a.square)} ${own(a, 'b', 'dat')} bir çapraz ${V(a, 'açıyor')}`, a => `${on(a.square)} file çapraz açıyor`),
    fight:fact(a => `${a.square} karesi için mücadele ${V(a, 'ediyor')}`),
    // What a weak move gave up.
    noCastle:fact(a => `rok hakkını ${V(a, 'kaybediyor')}`),
    loosen:fact(a => `${own(a, 'k', 'gen')} önündeki piyonları ${V(a, 'zayıflatıyor')}`),
    undevelop:fact(a => `${the(a.type, 'acc')} ${to(a.square)} geri çekip gelişimini ${V(a, 'bozuyor')}`),
    blocksPawn:a => `${capital(the(a.type))} ${at(a.square)} duruyor ve ${on(a.pawn)} ${a.own === 'your' ? 'piyonunuzun' : 'piyonun'} önünü kapatıyor.`,
    slipMate:fact(a => `zorunlu bir matı ${V(a, 'kaçırıyor')}`),
    hang:fact(a => `${np(a.piece, 'acc', {self:a.p})} ${a.link} hamlesine açık ${V(a, 'bırakıyor')}`),
    leaveHanging:fact(a => `${np(a.piece, 'acc', {self:a.p})} ${a.link} hamlesine karşı korumasız ${V(a, 'bırakıyor')}`),
    giveUp:fact(a => `bir ${the(a.captured)} karşılığında ${the(a.type, 'acc')} ${a.check ? 'şah çekerek ' : ''}${V(a, 'veriyor')}`),
    offer:fact(a => `${the(a.type, 'acc')} ${at(a.square)} ${a.check ? 'şah çekerek ' : ''}feda ${V(a, 'ediyor')}`),
    promote:fact(a => `${the(a.type, 'dat')} terfi ${V(a, 'ediyor')}`),
    mateNext:fact(a => `bir sonraki hamlede mat ${V(a, 'ediyor')}`),
    mateIn:fact(a => `${a.n} hamlede matı ${V(a, 'zorluyor')}`),
    stepOut:fact(a => `şahı tehditten ${V(a, 'kaçırıyor')}`),
    blockCheck:fact(a => `araya taş koyarak şahı ${V(a, 'engelliyor')}`),
    prepare:fact(a => `${a.link} hamlesini ${V(a, 'hazırlıyor')} (${a.ing})`),
    // Why the reply hurts.
    cForkCheck:a => `Önce şaha yanıt verilmeli, bu yüzden ${list(a.rest.map(t => np(t)))} korumasız kalıyor.`,
    cFork:a => {
      const what = a.n === 2 ? 'iki taşı' : 'tüm taşları';
      return a.p === 'you' ? `${capital(what)} birden kurtaramazsınız.` : `${SUBJECT[a.p]} ${what} birden kurtaramaz.`;
    },
    cPinKing:a => `Açmazdaki ${the(a.type)} şahı açığa çıkarmadan oynayamaz.`,
    cPin:a => `${capital(the(a.type))} oynarsa arkadaki ${np(a.back)} açıkta kalır.`,
    cSkewerKing:a => `Şah kenara çekilince ${np(a.back)} alınabilir.`,
    cSkewer:a => `${capital(the(a.type))} kaçarsa arkadaki ${np(a.back)} alınabilir.`,
    cTrap:a => `${capital(the(a.type))} için güvenli kare kalmadı.`,
    cDiscovered:a => `${capital(the(a.type))} yoldan çekildi ve ${np(a.by)} için hat açıldı.`,
    cLooseMoved:a => `${a.link} hamlesi ${the(a.type, 'acc')} korumasız bir kareye götürdü.`,
    cLooseLeft:a => `${a.link} hamlesi ${on(a.square)} ${the(a.type, 'acc')} korumasız bıraktı.`,
    cDouble:() => 'İki taş birden şah çekiyor; yalnızca bir şah hamlesi kurtarır.',
    cRevealed:a => `${capital(the(a.type))} yoldan çekildi, şimdi ${np(a.by)} şah çekiyor.`,
    // How the evaluation moved.
    swingSlip:a => a.p === 'you' ? 'Avantajı kaçırıyorsunuz; oyun yeniden dengede.' : `${SUBJECT[a.p]} avantajı kaçırıyor; oyun yeniden dengede.`,
    swingTurn:a => `Bu, oyunu çeviriyor: artık ${stand(a.to, a.winning)}.`,
    swingLevel:a => `Oyun dengedeydi; artık ${stand(a.to, a.winning)}.`,
    swingStill:a => a.p === 'you' ? 'Hâlâ daha iyisiniz, ama artık kazanmıyorsunuz.' : `${SUBJECT[a.p]} hâlâ daha iyi, ama artık kazanmıyor.`,
    swingHarder:a => a.p === 'you' ? 'Konumunuz daha da zorlaşıyor.' : `${capital(OF[a.p])} konumu daha da zorlaşıyor.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'beyaz için mat' : 'siyah için mat',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, matı önlüyor.`,
    loss:a => `Bu, ${TO[a.to]} ${a.much ? 'çok daha' : 'daha'} iyi bir konum veriyor.`,
    bestReply:a => a.p === 'you' ? `En iyi yanıtınız: ${a.link}.` : `${capital(OF[a.p])} en iyi yanıtı: ${a.link}.`,
    mated:() => 'Mat. Şahın kaçabileceği geçerli hamle yok.',
    stalemate:() => 'Pat: şah tehdit altında değil, ancak geçerli hamle yok.',
    allowsMate:a => `${allows(a)}, mat.`,
    facingMate:a => a.p === 'you' ? 'Hâlâ zorunlu mat tehdidi altındasınız.' : `${SUBJECT[a.p]} hâlâ zorunlu mat tehdidi altında.`,
    haveMate:a => `Artık ${a.n} hamlede zorunlu matınız var.`,
    allowsMateIn:a => `Bu, ${TO[a.to]} ${a.n} hamlede mat olanağı veriyor.`,
    missed:a => `${a.p === 'you' ? 'Kaçırdığınız' : capital(OF[a.p]) + ' kaçırdığı'} hamle: ${a.link}, ${a.ing}.`,
    misses:a => `Kaçan hamle: ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, ${the(a.type, 'dat')} terfi ediyor.`,
    allowsCheck:a => `${allows(a)}, şah çekiyor.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Daha güçlü bir hamle vardı.',
    onlyMove:() => 'Kurallara uygun tek hamle.',
    plainRecapture:a => `${capital(WITH[a.type])} basit bir geri alış.`,
    wasStronger:a => `Daha güçlüsü: ${a.link}, ${a.ing}.`,
    solid:a => `Sağlam, ancak daha güçlüsü vardı: ${a.link}, ${a.ing}.`,
    preferred:a => `Stockfish’in hafif tercihi: ${a.link}, ${a.ing}.`,
    explore:() => 'Motorun önerdiği devamı inceleyin.',
    waiting:() => 'Bu hamlenin analizi bekleniyor.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Stockfish’in doğru bulduğu bir feda.',
    great:a => a.p === 'you' ? 'Rakibin hatasını değerlendiren güçlü bir yanıt.' : a.p === 'they' ? 'Hatanızı değerlendiren güçlü bir yanıt.' : 'Önceki hataya güçlü bir yanıt.',
    best:a => a.p === 'you' ? ['Stockfish’in en iyi hamlesini buldunuz.', 'Stockfish tam da bunu oynardı.', 'Tam isabet: motorun ilk tercihi.', 'Stockfish’in bu konumdaki ilk tercihi.']
      : a.p === 'they' ? ['Rakip Stockfish’in en iyi hamlesini buldu.', 'Stockfish tam da bunu oynardı.', 'Motorun burada ilk tercihi.', 'Stockfish’in bu konumdaki ilk tercihi.']
      : ['Stockfish’in bu konumdaki ilk tercihi.', 'Stockfish tam da bunu oynardı.', 'Motorun burada en iyi hamlesi.'],
    excellent:() => ['Konumu koruyan isabetli bir hamle.', 'Motorun en iyi hamlesine çok yakın.', 'Motorun ilk tercihine yakın.'],
    good:() => ['Oynanabilir bir hamle, ama daha güçlüsü vardı.', 'Oynanabilir, ancak daha güçlü bir seçenek vardı.'],
    book:() => ['Bilinen bir açılış hamlesi.', 'Standart açılış teorisi.', 'Ana varyanttan bir açılış hamlesi.', 'Bu konum açılış teorisinde biliniyor.'],
  },
};
