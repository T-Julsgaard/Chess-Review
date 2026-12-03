// Engine explanations in Indonesian. See shared.js for the format.
// Indonesian verbs do not change with the subject, so a fact reads the same
// after a move ("Yang lebih baik adalah Kuda f3, menyerang …") and after a subject.
import {cap, joiner, pick, sentence} from './shared.js';

const NOUN = {p:'pion', n:'kuda', b:'gajah', r:'benteng', q:'menteri', k:'raja'};
const NAME = {p:'Pion', n:'Kuda', b:'Gajah', r:'Benteng', q:'Menteri', k:'Raja'};
const SUBJECT = {you:'Anda', they:'Lawan', w:'Putih', b:'Hitam'};
const TO = {you:'Anda', they:'lawan Anda', w:'Putih', b:'Hitam'};
const OF = {you:'Anda', they:'lawan', w:'Putih', b:'Hitam'};
const NUMBER = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan'];

const list = joiner(' dan ');
const the = type => NOUN[type];
// "benteng Anda di a7", "benteng di a7" (the opponent's), "gajahnya" (self, for a subject other than you).
function np(ref, {self = null, undefended = false} = {}) {
  const owner = self ? (self === 'you' ? ' Anda' : 'nya') : ref.poss === 'your' ? ' Anda'
    : ref.poss === 'color' ? (ref.color === 'w' ? ' putih' : ' hitam') : '';
  return NOUN[ref.type] + owner + (ref.square ? ' di ' + ref.square : '') + (undefended ? ' yang tak terlindungi' : '');
}
const own = (a, type) => NOUN[type] + (a.p === 'you' ? ' Anda' : 'nya');
const pawn = poss => poss === 'your' ? 'pion Anda' : 'pion';
const material = types => list([...new Set(types)].map(type => `${NUMBER[types.filter(t => t === type).length]} ${NOUN[type]}`));
const castle = wing => wing === 'kingside' ? 'pendek' : 'panjang';
// A fact reads the same after a move and after a subject.
const fact = (act, ing = act) => ({ing, act});
const allows = a => a.reply ? `Anda bisa membalas dengan ${a.link}` : `Ini memungkinkan ${a.link}`;
const lead = a => a.theirs ? `Langkah terbaik lawan adalah ${a.link}` : `Yang lebih baik adalah ${a.link}`;
const stand = (who, winning) => `${TO[who]} ${winning ? 'menang' : 'lebih unggul'}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Rokade pendek' : 'Rokade panjang';
    return NAME[type] + (capture ? ' makan ' : ' ') + to + (promotion ? ` (${NOUN[promotion]})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' sambil memberi skak', double:' sambil memberi skak ganda', discovered:' sambil memberi skak terbuka'})[kind],
  m:{
    // What a move does.
    win:fact(a => a.back ? `merebut kembali ${material(a.won)}` : a.lost.length ? `menukar ${material(a.lost)} dengan ${material(a.won)}` : `memenangkan ${material(a.won)}`),
    recapture:fact(a => `memakan balik ${np(a.at)}${a.doubled ? ' dan menerima pion ganda' : ''}`, a => `memakan balik ${np(a.named)}${a.doubled ? ' dan menerima pion ganda' : ''}`),
    captureLoose:fact(a => 'memakan ' + np(a.at, {undefended:true}), a => 'memakan ' + np(a.named, {undefended:true})),
    captureWith:fact(a => `memakan ${np(a.at)} dengan ${NOUN[a.by]}`, a => `memakan ${np(a.named)} dengan ${NOUN[a.by]}`),
    captureDoubles:fact(a => `memakan ${np(a.at)} dan membuat ${pawn(a.pawns.poss)} ganda`, a => `memakan ${np(a.named)} dan membuat ${pawn(a.pawns.poss)} ganda`),
    capture:fact(a => 'memakan ' + np(a.at), a => 'memakan ' + np(a.named)),
    fork:fact(a => 'menyerang sekaligus ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `mengunci ${np(a.front)} terhadap ${np(a.back)}`),
    skewer:fact(a => `menusuk ${np(a.front)} dan ${np(a.back)} di belakangnya`),
    trap:fact(a => 'menjebak ' + np(a.target)),
    discoverAlso:fact(a => `menyerang ${np(a.also)} sambil membuka serangan ke ${np(a.target)}`),
    discover:fact(a => 'membuka serangan ke ' + np(a.target)),
    mateThreat:fact(a => 'mengancam mat di ' + a.square),
    kick:fact(a => `mengusir ${np(a.target)} dengan pion`),
    attackTempo:fact(a => `menyerang ${np(a.target)} sambil merebut tempo`),
    attack:fact(a => 'menyerang ' + np(a.target)),
    checkKing:fact(a => 'memberi skak kepada ' + np(a.king)),
    giveCheck:fact(a => a.kind === 'double' ? 'memberi skak ganda' : 'memberi skak terbuka'),
    checkmate:fact(() => 'memberi skakmat'),
    // What a quiet move is for.
    castleSame:fact(a => `melakukan rokade ${castle(a.wing)} di sisi yang sama dengan ${np(a.king)}: pilihan yang solid`, a => `melakukan rokade ${castle(a.wing)}`),
    castleOpposite:fact(a => `melakukan rokade ${castle(a.wing)}, berlawanan dengan ${np(a.king)}, sehingga kedua pihak bisa menyerang`, a => `melakukan rokade ${castle(a.wing)}`),
    castleSafety:fact(a => `melakukan rokade ${castle(a.wing)} dan mengamankan ${own(a, 'k')}`, () => 'mengamankan raja'),
    challenge:fact(a => `menantang ${pawn(a.poss)} di ${a.square}`, a => `menantang pion di ${a.square}`),
    save:fact(a => `menyelamatkan ${own(a, a.type)} dari ${np(a.by)}`, a => `memindahkan ${the(a.type)} dari serangan`),
    blockPassed:fact(a => `memblokade pion bebas${a.poss === 'your' ? ' Anda' : ''} di ${a.square}`, a => `memblokade pion bebas di ${a.square}`),
    pushPassed:{ing:() => 'memajukan pion bebas', act:a => `memajukan pion bebas ke ${a.square} menuju promosi`,
      line:a => a.p === 'you' ? (a.close ? 'Pion bebas Anda tinggal selangkah lagi dari promosi.' : 'Anda mendorong pion bebas lebih dekat ke promosi.')
        : a.close ? 'Pion bebas lawan tinggal selangkah lagi dari promosi.' : 'Lawan memajukan pion bebasnya: awasi pion itu.'},
    createPassed:fact(a => `menciptakan pion bebas di ${a.square}`),
    doubleRooks:fact(a => `menggandakan benteng di lajur ${a.file}`),
    seventh:fact(a => `menempatkan ${own(a, 'r')} di baris ketujuh, posisi kuat yang klasik`, () => 'mencapai baris ketujuh'),
    openFile:fact(a => `menempatkan benteng di lajur ${a.file} yang terbuka`, a => `menguasai lajur ${a.file} yang terbuka`),
    semiOpen:fact(a => `menempatkan benteng di lajur ${a.file} setengah terbuka, berhadapan dengan ${np(a.facing)}`, a => `menguasai lajur ${a.file} setengah terbuka`),
    outpost:fact(a => `menempatkan kuda di ${a.square}, yang tak bisa diusir oleh pion`),
    luft:fact(a => `membuat petak pelarian di ${a.square} untuk ${own(a, 'k')}`, () => 'membuat petak pelarian untuk raja'),
    keepOff:fact(a => `menjauhkan ${np(a.piece)} dari ${a.square}`),
    connect:fact(() => 'menghubungkan kedua benteng agar saling melindungi', () => 'menghubungkan benteng'),
    defend:{ing:a => `melindungi ${the(a.type)} di ${a.square}`, act:a => `melindungi ${own(a, a.type)} di ${a.square} yang tak terlindungi`,
      line:a => pick([`Bagus, Anda melindungi ${NOUN[a.type]} Anda di ${a.square}.`, `Anda sigap melindungi ${NOUN[a.type]} Anda di ${a.square}.`], a.k)},
    centerChallenge:fact(a => `merebut ruang sambil menantang ${pawn(a.poss)} di ${a.square}`, a => `menantang pion di ${a.square}`),
    centerBacked:fact(a => `merebut ruang di pusat, didukung pion di ${a.square}`, () => 'merebut ruang di pusat'),
    centerBishop:fact(a => pick([`menguasai pusat dan membebaskan ${own(a, 'b')} di ${a.square}`, `merebut pusat dan membebaskan ${own(a, 'b')} di ${a.square}`], a.k), () => 'menguasai pusat'),
    center:fact(() => 'merebut ruang di pusat'),
    support:fact(a => `mendukung ${own(a, 'p')} di ${a.square}`, a => `mendukung pion di ${a.square}`),
    chain:fact(a => `membangun rantai pion dengan pion di ${a.square}`, () => 'membangun rantai pion'),
    longDiagonal:fact(() => 'menempatkan gajah di diagonal panjang'),
    developPressure:fact(a => `mengembangkan ${the(a.type)} sambil menekan ${np(a.guard)} yang menjaga ${a.ward}`, a => `menekan ${np(a.guard)} yang menjaga ${a.ward}`),
    developAttack:fact(a => `mengembangkan ${the(a.type)} sambil menyerang ${np(a.target)}`, a => `berkembang sambil menyerang ${np(a.target)}`),
    developCastleCenter:fact(a => `mengembangkan ${the(a.type)} ke arah ${list(a.squares)} dan bersiap rokade`, a => `mengembangkan ${the(a.type)}`),
    developCastle:fact(a => `mengembangkan ${the(a.type)} dan menyiapkan rokade ${castle(a.wing)}`, a => `mengembangkan ${the(a.type)} untuk rokade`),
    developCenter:fact(a => pick([`mengembangkan ${the(a.type)} dan menguasai ${list(a.squares)}`, `mengembangkan ${the(a.type)} ke pusat dengan mengincar ${list(a.squares)}`], a.k),
      a => `mengembangkan ${the(a.type)} ke arah ${list(a.squares)}`),
    develop:fact(a => `memasukkan ${the(a.type)} ke dalam permainan`, a => `mengembangkan ${the(a.type)}`),
    pressure:fact(a => `menekan ${np(a.guard)} yang menjaga ${a.ward}`),
    kingCenter:{ing:() => 'membawa raja ke pusat', act:() => 'membawa raja ke pusat untuk babak akhir',
      line:a => a.p === 'you' ? 'Anda membawa raja ke pusat: di babak akhir, raja ikut bertarung.'
        : 'Lawan mengaktifkan rajanya: di babak akhir, raja ikut bertarung.'},
    active:{ing:a => `mengaktifkan ${the(a.type)}`, act:a => `memindahkan ${the(a.type)} ke petak yang lebih aktif`,
      line:a => `${cap(NOUN[a.type])} ${a.p === 'you' ? 'Anda' : 'lawan'} kini lebih aktif.`},
    openDiagonal:fact(a => `membuka diagonal untuk ${own(a, 'b')} di ${a.square}`, a => `membuka diagonal untuk gajah di ${a.square}`),
    fight:fact(a => `memperebutkan ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(() => 'kehilangan hak rokade'),
    loosen:fact(a => `melemahkan pion di depan ${own(a, 'k')}`),
    undevelop:fact(a => `menarik ${the(a.type)} kembali ke ${a.square} dan membatalkan perkembangannya`),
    blocksPawn:a => `${cap(the(a.type))} di ${a.square} menghalangi ${pawn(a.own)} di ${a.pawn}.`,
    slipMate:fact(() => 'melewatkan mat paksa'),
    hang:fact(a => `membiarkan ${np(a.piece, {self:a.p})} bisa dimakan dengan ${a.link}`),
    leaveHanging:fact(a => `meninggalkan ${np(a.piece, {self:a.p})} tanpa perlindungan dari ${a.link}`),
    giveUp:fact(a => `menyerahkan ${the(a.type)} demi ${the(a.captured)}${a.check ? ' sambil memberi skak' : ''}`),
    offer:fact(a => `mengorbankan ${the(a.type)} di ${a.square}${a.check ? ' sambil memberi skak' : ''}`),
    promote:fact(a => `berpromosi menjadi ${the(a.type)}`),
    mateNext:fact(() => 'memberi mat di langkah berikutnya'),
    mateIn:fact(a => `memaksakan mat dalam ${a.n} langkah`),
    stepOut:fact(() => 'menghindar dari skak'),
    blockCheck:fact(() => 'menutup skak'),
    prepare:fact(a => `menyiapkan ${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Skak harus ditangani dulu, jadi ${list(a.rest.map(t => np(t)))} tak terlindungi.`,
    cFork:a => sentence(SUBJECT[a.p], `tidak bisa menyelamatkan ${a.n === 2 ? 'kedua buah' : 'semua buah'} sekaligus`),
    cPinKing:a => `${cap(the(a.type))} yang terkunci tidak bisa bergerak tanpa membuka raja.`,
    cPin:a => `Jika ${the(a.type)} bergerak, ${np(a.back)} di belakangnya terbuka.`,
    cSkewerKing:a => `Setelah raja menyingkir, ${np(a.back)} bisa dimakan.`,
    cSkewer:a => `Jika ${the(a.type)} menyingkir, ${np(a.back)} di belakangnya bisa dimakan.`,
    cTrap:a => `${cap(the(a.type))} tidak punya petak aman lagi.`,
    cDiscovered:a => `Langkah ${the(a.type)} membuka jalur untuk ${np(a.by)}.`,
    cLooseMoved:a => `${a.link} memindahkan ${the(a.type)} ke petak yang tak terlindungi.`,
    cLooseLeft:a => `${a.link} membiarkan ${the(a.type)} di ${a.square} tanpa perlindungan.`,
    cDouble:() => 'Dua buah memberi skak sekaligus, jadi hanya langkah raja yang bisa menjawab.',
    cRevealed:a => `${cap(the(a.type))} menyingkir, sehingga ${np(a.by)} kini memberi skak.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], 'melepas keunggulan; permainan kembali seimbang'),
    swingTurn:a => `Ini membalikkan keadaan: kini ${stand(a.to, a.winning)}.`,
    swingLevel:a => `Permainan tadinya seimbang; kini ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], 'masih lebih unggul, tetapi tidak lagi menang'),
    swingHarder:a => `Posisi ${OF[a.p]} makin sulit.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'mat untuk Putih' : 'mat untuk Hitam',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, mencegah mat.`,
    loss:a => `Ini memberi ${TO[a.to]} posisi yang ${a.much ? 'jauh ' : ''}lebih baik.`,
    bestReply:a => `Balasan terbaik ${OF[a.p]} adalah ${a.link}.`,
    mated:() => 'Skakmat. Raja tidak punya cara sah untuk lolos.',
    stalemate:() => 'Pat: tidak ada langkah sah, tetapi raja tidak diskak.',
    allowsMate:a => `${allows(a)}, skakmat.`,
    facingMate:a => sentence(SUBJECT[a.p], 'masih menghadapi mat paksa'),
    haveMate:a => `Anda sekarang punya mat paksa dalam ${a.n} langkah.`,
    allowsMateIn:a => `Ini memberi ${TO[a.to]} mat dalam ${a.n} langkah.`,
    missed:a => sentence(SUBJECT[a.p], `melewatkan ${a.link}, ${a.ing}`),
    misses:a => `Ini melewatkan ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, berpromosi menjadi ${the(a.type)}.`,
    allowsCheck:a => `${allows(a)}, memberi skak kepada ${np(a.king)}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Ada langkah yang lebih kuat.',
    onlyMove:() => 'Satu-satunya langkah sah.',
    plainRecapture:a => `Pengambilan balik biasa dengan ${the(a.type)}.`,
    wasStronger:a => `${a.link} lebih kuat, ${a.ing}.`,
    solid:a => `Solid, tetapi ${a.link} lebih kuat, ${a.ing}.`,
    preferred:a => `Stockfish sedikit lebih memilih ${a.link}, ${a.ing}.`,
    explore:() => 'Jelajahi kelanjutan yang disarankan mesin.',
    waiting:() => 'Menunggu analisis langkah ini.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Pengorbanan yang dinilai tepat oleh Stockfish.',
    great:a => a.p === 'you' ? 'Balasan kuat yang memanfaatkan kesalahan lawan.' : a.p === 'they' ? 'Balasan kuat yang memanfaatkan kesalahan Anda.' : 'Tanggapan kuat terhadap kesalahan sebelumnya.',
    best:a => a.p === 'you' ? ['Anda menemukan langkah terbaik Stockfish.', 'Persis langkah yang akan dimainkan Stockfish.', 'Tepat sekali: pilihan pertama mesin.', 'Pilihan pertama Stockfish di posisi ini.']
      : a.p === 'they' ? ['Lawan menemukan langkah terbaik Stockfish.', 'Persis langkah yang akan dimainkan Stockfish.', 'Pilihan pertama mesin di sini.', 'Pilihan pertama Stockfish di posisi ini.']
      : ['Pilihan pertama Stockfish di posisi ini.', 'Persis langkah yang akan dimainkan Stockfish.', 'Langkah terbaik mesin di sini.'],
    excellent:() => ['Langkah akurat yang menjaga posisi.', 'Hampir sekuat langkah terbaik mesin.', 'Mendekati pilihan pertama mesin.'],
    good:() => ['Langkah yang layak, tetapi ada pilihan yang lebih kuat.', 'Layak dimainkan, meski ada pilihan yang lebih kuat.'],
    book:() => ['Langkah pembukaan yang dikenal.', 'Teori pembukaan standar.', 'Langkah dari varian utama pembukaan.', 'Posisi ini dikenal dalam teori pembukaan.'],
  },
};
