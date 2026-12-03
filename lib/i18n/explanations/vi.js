// Engine explanations in Vietnamese. See shared.js for the format.
// Vietnamese verbs do not change with the subject, so a fact reads the same
// after a move ("Tốt hơn là Mã f3, tấn công …") and after a subject.
import {cap, joiner, pick, sentence} from './shared.js';

const NOUN = {p:'tốt', n:'mã', b:'tượng', r:'xe', q:'hậu', k:'vua'};
const NAME = {p:'Tốt', n:'Mã', b:'Tượng', r:'Xe', q:'Hậu', k:'Vua'};
const SUBJECT = {you:'Bạn', they:'Đối thủ', w:'Trắng', b:'Đen'};
const TO = {you:'bạn', they:'đối thủ của bạn', w:'Trắng', b:'Đen'};
const OF = {you:'bạn', they:'đối thủ', w:'Trắng', b:'Đen'};
const NUMBER = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám'];

const list = joiner(' và ');
const the = type => NOUN[type];
// "xe của bạn ở a7", "xe ở a7" (the opponent's), "tượng của mình" (self, for a subject other than you).
function np(ref, {self = null, undefended = false} = {}) {
  const owner = self ? (self === 'you' ? ' của bạn' : ' của mình') : ref.poss === 'your' ? ' của bạn'
    : ref.poss === 'color' ? (ref.color === 'w' ? ' trắng' : ' đen') : '';
  return NOUN[ref.type] + owner + (ref.square ? ' ở ' + ref.square : '') + (undefended ? ' không được bảo vệ' : '');
}
const own = (a, type) => NOUN[type] + (a.p === 'you' ? ' của bạn' : ' của mình');
const pawn = poss => poss === 'your' ? 'tốt của bạn' : 'tốt';
const material = types => list([...new Set(types)].map(type => `${NUMBER[types.filter(t => t === type).length]} ${NOUN[type]}`));
const castle = wing => wing === 'kingside' ? 'ngắn' : 'dài';
// A fact reads the same after a move and after a subject.
const fact = (act, ing = act) => ({ing, act});
const allows = a => a.reply ? `Bạn có thể đáp bằng ${a.link}` : `Nước này cho phép ${a.link}`;
const lead = a => a.theirs ? `Nước tốt nhất của đối thủ là ${a.link}` : `Tốt hơn là ${a.link}`;
const stand = (who, winning) => `${TO[who]} ${winning ? 'đang thắng' : 'chiếm ưu thế'}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Nhập thành ngắn' : 'Nhập thành dài';
    return NAME[type] + (capture ? ' ăn ' : ' ') + to + (promotion ? ` (${NOUN[promotion]})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' kèm chiếu', double:' kèm chiếu đôi', discovered:' kèm chiếu mở'})[kind],
  m:{
    // What a move does.
    win:fact(a => a.back ? `lấy lại ${material(a.won)}` : a.lost.length ? `đổi ${material(a.lost)} lấy ${material(a.won)}` : `ăn được ${material(a.won)}`),
    recapture:fact(a => `ăn lại ${np(a.at)}${a.doubled ? ' và chấp nhận tốt chồng' : ''}`, a => `ăn lại ${np(a.named)}${a.doubled ? ' và chấp nhận tốt chồng' : ''}`),
    captureLoose:fact(a => 'ăn ' + np(a.at, {undefended:true}), a => 'ăn ' + np(a.named, {undefended:true})),
    captureWith:fact(a => `dùng ${NOUN[a.by]} ăn ${np(a.at)}`, a => `dùng ${NOUN[a.by]} ăn ${np(a.named)}`),
    captureDoubles:fact(a => `ăn ${np(a.at)}, khiến ${pawn(a.pawns.poss)} bị chồng khi ăn lại`, a => `ăn ${np(a.named)}, khiến ${pawn(a.pawns.poss)} bị chồng khi ăn lại`),
    capture:fact(a => 'ăn ' + np(a.at), a => 'ăn ' + np(a.named)),
    fork:fact(a => 'bắt đôi ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `ghim ${np(a.front)} vào ${np(a.back)}`),
    skewer:fact(a => `xiên ${np(a.front)} và ${np(a.back)} phía sau`),
    trap:fact(a => 'nhốt ' + np(a.target)),
    discoverAlso:fact(a => `tấn công ${np(a.also)} đồng thời mở đòn tấn công vào ${np(a.target)}`),
    discover:fact(a => 'mở đòn tấn công vào ' + np(a.target)),
    mateThreat:fact(a => 'đe dọa chiếu hết ở ' + a.square),
    kick:fact(a => `dùng tốt đuổi ${np(a.target)}`),
    attackTempo:fact(a => `tấn công ${np(a.target)} và giành tiên`),
    attack:fact(a => 'tấn công ' + np(a.target)),
    checkKing:fact(a => 'chiếu ' + np(a.king)),
    giveCheck:fact(a => a.kind === 'double' ? 'chiếu đôi' : 'chiếu mở'),
    checkmate:fact(() => 'chiếu hết'),
    // What a quiet move is for.
    castleSame:fact(a => `nhập thành ${castle(a.wing)} cùng cánh với ${np(a.king)}: lựa chọn chắc chắn`, a => `nhập thành ${castle(a.wing)}`),
    castleOpposite:fact(a => `nhập thành ${castle(a.wing)}, khác cánh với ${np(a.king)}, cả hai bên đều có thể tấn công`, a => `nhập thành ${castle(a.wing)}`),
    castleSafety:fact(a => `nhập thành ${castle(a.wing)} và đưa ${own(a, 'k')} về nơi an toàn`, () => 'đưa vua về nơi an toàn'),
    challenge:fact(a => `thách thức ${pawn(a.poss)} ở ${a.square}`, a => `thách thức tốt ở ${a.square}`),
    save:fact(a => `cứu ${own(a, a.type)} khỏi ${np(a.by)}`, a => `đưa ${the(a.type)} ra khỏi đòn tấn công`),
    blockPassed:fact(a => `chặn tốt thông${a.poss === 'your' ? ' của bạn' : ''} ở ${a.square}`, a => `chặn tốt thông ở ${a.square}`),
    pushPassed:{ing:() => 'đẩy tốt thông', act:a => `đẩy tốt thông lên ${a.square} để phong cấp`,
      line:a => a.p === 'you' ? (a.close ? 'Tốt thông của bạn chỉ còn một bước nữa là phong cấp.' : 'Bạn đưa tốt thông tiến gần phong cấp hơn.')
        : a.close ? 'Tốt thông của đối thủ chỉ còn một bước nữa là phong cấp.' : 'Đối thủ đẩy tốt thông: hãy để mắt đến nó.'},
    createPassed:fact(a => `tạo ra tốt thông ở ${a.square}`),
    doubleRooks:fact(a => `chồng hai xe trên cột ${a.file}`),
    seventh:fact(a => `đặt ${own(a, 'r')} lên hàng bảy, vị trí mạnh kinh điển`, () => 'chiếm hàng bảy'),
    openFile:fact(a => `đặt xe lên cột ${a.file} mở`, a => `chiếm cột ${a.file} mở`),
    semiOpen:fact(a => `đặt xe lên cột ${a.file} nửa mở, đối diện ${np(a.facing)}`, a => `chiếm cột ${a.file} nửa mở`),
    outpost:fact(a => `đặt mã ở ${a.square}, nơi không tốt nào đuổi được`),
    luft:fact(a => `tạo ô thoát ở ${a.square} cho ${own(a, 'k')}`, () => 'tạo ô thoát cho vua'),
    keepOff:fact(a => `ngăn ${np(a.piece)} tới ${a.square}`),
    connect:fact(() => 'nối hai xe để chúng bảo vệ nhau', () => 'nối hai xe'),
    defend:{ing:a => `bảo vệ ${the(a.type)} ở ${a.square}`, act:a => `bảo vệ ${own(a, a.type)} ở ${a.square} đang bị bỏ ngỏ`,
      line:a => pick([`Hay lắm: bạn bảo vệ ${NOUN[a.type]} của mình ở ${a.square}.`, `Bạn kịp bảo vệ ${NOUN[a.type]} của mình ở ${a.square}.`], a.k)},
    centerChallenge:fact(a => `giành không gian và thách thức ${pawn(a.poss)} ở ${a.square}`, a => `thách thức tốt ở ${a.square}`),
    centerBacked:fact(a => `giành không gian ở trung tâm, được tốt ở ${a.square} hỗ trợ`, () => 'giành không gian ở trung tâm'),
    centerBishop:fact(a => pick([`chiếm trung tâm và giải phóng ${own(a, 'b')} ở ${a.square}`, `giành trung tâm và mở đường cho ${own(a, 'b')} ở ${a.square}`], a.k), () => 'chiếm trung tâm'),
    center:fact(() => 'giành không gian ở trung tâm'),
    support:fact(a => `hỗ trợ ${own(a, 'p')} ở ${a.square}`, a => `hỗ trợ tốt ở ${a.square}`),
    chain:fact(a => `tạo chuỗi tốt với tốt ở ${a.square}`, () => 'tạo chuỗi tốt'),
    longDiagonal:fact(() => 'đặt tượng lên đường chéo dài'),
    developPressure:fact(a => `phát triển ${the(a.type)} và gây áp lực lên ${np(a.guard)}, quân đang giữ ${a.ward}`, a => `gây áp lực lên ${np(a.guard)}, quân đang giữ ${a.ward}`),
    developAttack:fact(a => `phát triển ${the(a.type)} và tấn công ${np(a.target)}`, a => `phát triển kèm tấn công ${np(a.target)}`),
    developCastleCenter:fact(a => `phát triển ${the(a.type)} về phía ${list(a.squares)} và chuẩn bị nhập thành`, a => `phát triển ${the(a.type)}`),
    developCastle:fact(a => `phát triển ${the(a.type)} và chuẩn bị nhập thành ${castle(a.wing)}`, a => `phát triển ${the(a.type)} để nhập thành`),
    developCenter:fact(a => pick([`phát triển ${the(a.type)} và kiểm soát ${list(a.squares)}`, `phát triển ${the(a.type)} vào trung tâm, nhắm tới ${list(a.squares)}`], a.k),
      a => `phát triển ${the(a.type)} về phía ${list(a.squares)}`),
    develop:fact(a => `đưa ${the(a.type)} vào cuộc`, a => `phát triển ${the(a.type)}`),
    pressure:fact(a => `gây áp lực lên ${np(a.guard)}, quân đang giữ ${a.ward}`),
    kingCenter:{ing:() => 'đưa vua vào trung tâm', act:() => 'đưa vua vào trung tâm cho tàn cuộc',
      line:a => a.p === 'you' ? 'Bạn đưa vua vào trung tâm: trong tàn cuộc, vua là quân chiến đấu.'
        : 'Đối thủ kích hoạt vua: trong tàn cuộc, vua là quân chiến đấu.'},
    active:{ing:a => `kích hoạt ${the(a.type)}`, act:a => `đưa ${the(a.type)} tới ô hoạt động hơn`,
      line:a => `${cap(NOUN[a.type])} của ${a.p === 'you' ? 'bạn' : 'đối thủ'} giờ linh hoạt hơn.`},
    openDiagonal:fact(a => `mở đường chéo cho ${own(a, 'b')} ở ${a.square}`, a => `mở đường chéo cho tượng ở ${a.square}`),
    fight:fact(a => `tranh giành ô ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(() => 'mất quyền nhập thành'),
    loosen:fact(a => `làm yếu các tốt trước ${own(a, 'k')}`),
    undevelop:fact(a => `rút ${the(a.type)} về ${a.square}, làm mất thế phát triển`),
    blocksPawn:a => `${cap(the(a.type))} ở ${a.square} chặn ${pawn(a.own)} ở ${a.pawn}.`,
    slipMate:fact(() => 'bỏ lỡ một đòn chiếu hết bắt buộc'),
    hang:fact(a => `để ${np(a.piece, {self:a.p})} bị ${a.link} ăn`),
    leaveHanging:fact(a => `bỏ ${np(a.piece, {self:a.p})} không được bảo vệ trước ${a.link}`),
    giveUp:fact(a => `bỏ ${the(a.type)} để lấy ${the(a.captured)}${a.check ? ' kèm chiếu' : ''}`),
    offer:fact(a => `thí ${the(a.type)} ở ${a.square}${a.check ? ' kèm chiếu' : ''}`),
    promote:fact(a => `phong cấp thành ${the(a.type)}`),
    mateNext:fact(() => 'chiếu hết ở nước tiếp theo'),
    mateIn:fact(a => `ép chiếu hết sau ${a.n} nước`),
    stepOut:fact(() => 'đưa vua thoát chiếu'),
    blockCheck:fact(() => 'chặn nước chiếu'),
    prepare:fact(a => `chuẩn bị ${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Phải đỡ chiếu trước, nên ${list(a.rest.map(t => np(t)))} bị bỏ ngỏ.`,
    cFork:a => sentence(SUBJECT[a.p], `không thể cứu ${a.n === 2 ? 'cả hai quân' : 'tất cả các quân'} cùng lúc`),
    cPinKing:a => `${cap(the(a.type))} bị ghim không thể đi mà không để lộ vua.`,
    cPin:a => `Nếu ${the(a.type)} đi, ${np(a.back)} phía sau sẽ bị lộ.`,
    cSkewerKing:a => `Khi vua tránh đi, ${np(a.back)} sẽ bị ăn.`,
    cSkewer:a => `Nếu ${the(a.type)} tránh đi, ${np(a.back)} phía sau sẽ bị ăn.`,
    cTrap:a => `${cap(the(a.type))} không còn ô an toàn nào.`,
    cDiscovered:a => `Nước đi của ${the(a.type)} mở đường cho ${np(a.by)}.`,
    cLooseMoved:a => `${a.link} đưa ${the(a.type)} tới ô không được bảo vệ.`,
    cLooseLeft:a => `${a.link} bỏ ${the(a.type)} ở ${a.square} không được bảo vệ.`,
    cDouble:() => 'Hai quân cùng chiếu, nên chỉ có thể đáp bằng nước đi vua.',
    cRevealed:a => `${cap(the(a.type))} tránh ra, nên giờ ${np(a.by)} đang chiếu.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], 'để tuột lợi thế; ván cờ lại cân bằng'),
    swingTurn:a => `Nước này xoay chuyển ván cờ: giờ ${stand(a.to, a.winning)}.`,
    swingLevel:a => `Ván cờ đang cân bằng; giờ ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], 'vẫn chiếm ưu thế, nhưng không còn thắng nữa'),
    swingHarder:a => `Thế cờ của ${OF[a.p]} càng khó khăn hơn.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'chiếu hết cho Trắng' : 'chiếu hết cho Đen',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, ngăn chiếu hết.`,
    loss:a => `Nước này giúp ${TO[a.to]} có thế cờ ${a.much ? 'tốt hơn hẳn' : 'tốt hơn'}.`,
    bestReply:a => `Nước đáp tốt nhất của ${OF[a.p]} là ${a.link}.`,
    mated:() => 'Chiếu hết. Vua không thể thoát chiếu.',
    stalemate:() => 'Hòa hết nước đi: không còn nước hợp lệ và vua không bị chiếu.',
    allowsMate:a => `${allows(a)}, chiếu hết.`,
    facingMate:a => sentence(SUBJECT[a.p], 'vẫn không thể tránh bị chiếu hết'),
    haveMate:a => `Bạn có thể ép chiếu hết sau ${a.n} nước.`,
    allowsMateIn:a => `Nước này cho phép ${TO[a.to]} chiếu hết sau ${a.n} nước.`,
    missed:a => sentence(SUBJECT[a.p], `đã bỏ lỡ ${a.link}, ${a.ing}`),
    misses:a => `Nước này bỏ lỡ ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, phong cấp thành ${the(a.type)}.`,
    allowsCheck:a => `${allows(a)}, chiếu ${np(a.king)}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Có một nước mạnh hơn.',
    onlyMove:() => 'Nước hợp lệ duy nhất.',
    plainRecapture:a => `Một nước ăn lại đơn giản bằng ${the(a.type)}.`,
    wasStronger:a => `${a.link} mạnh hơn, ${a.ing}.`,
    solid:a => `Chắc chắn, nhưng ${a.link} mạnh hơn, ${a.ing}.`,
    preferred:a => `Stockfish hơi thích ${a.link} hơn, ${a.ing}.`,
    explore:() => 'Xem các nước tiếp theo theo động cơ.',
    waiting:() => 'Đang chờ phân tích nước này.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Một nước thí quân được Stockfish đánh giá là đúng đắn.',
    great:a => a.p === 'you' ? 'Một nước đáp mạnh trừng phạt sai lầm của đối thủ.' : a.p === 'they' ? 'Một nước đáp mạnh trừng phạt sai lầm của bạn.' : 'Một nước đáp mạnh sau sai lầm trước đó.',
    best:a => a.p === 'you' ? ['Bạn đã tìm ra nước Stockfish chọn đầu tiên.', 'Đúng nước Stockfish sẽ đi.', 'Chính xác: lựa chọn hàng đầu của động cơ.', 'Lựa chọn hàng đầu của Stockfish ở thế này.']
      : a.p === 'they' ? ['Đối thủ đã tìm ra nước Stockfish chọn đầu tiên.', 'Đúng nước Stockfish sẽ đi.', 'Lựa chọn hàng đầu của động cơ ở đây.', 'Lựa chọn hàng đầu của Stockfish ở thế này.']
      : ['Lựa chọn hàng đầu của Stockfish ở thế này.', 'Đúng nước Stockfish sẽ đi.', 'Nước tốt nhất theo động cơ ở đây.'],
    excellent:() => ['Một nước chính xác giữ vững thế cờ.', 'Gần mạnh bằng nước tốt nhất của động cơ.', 'Gần với lựa chọn hàng đầu của động cơ.'],
    good:() => ['Nước đi chấp nhận được, nhưng có phương án mạnh hơn.', 'Có thể chơi được, dù có phương án mạnh hơn.'],
    book:() => ['Một nước khai cuộc quen thuộc.', 'Theo lý thuyết khai cuộc chuẩn.', 'Một nước trong biến chính của khai cuộc.', 'Theo lý thuyết khai cuộc ở thế này.'],
  },
};
