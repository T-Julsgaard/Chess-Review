// Engine explanations in Brazilian Portuguese. See shared.js for the format.
import {cap, form, joiner, pick, sentence} from './shared.js';

const PIECE = {p:['m', 'peão'], n:['m', 'cavalo'], b:['m', 'bispo'], r:['f', 'torre'], q:['f', 'dama'], k:['m', 'rei']};
const PLURAL = {p:'peões', n:'cavalos', b:'bispos', r:'torres', q:'damas'};
const SUBJECT = {you:'Você', they:'O adversário', w:'As brancas', b:'As pretas'};
const TO = {you:'você', they:'o adversário', w:'as brancas', b:'as pretas'};
const NAME = {p:'Peão', n:'Cavalo', b:'Bispo', r:'Torre', q:'Dama', k:'Rei'};

const list = joiner(' e ');
const gender = type => PIECE[type][0];
const noun = type => PIECE[type][1];
// The article with a preposition folded in: "do", "ao", "da", "à".
const ARTICLE = {'':{m:'o', f:'a'}, de:{m:'do', f:'da'}, a:{m:'ao', f:'à'}, em:{m:'no', f:'na'}};
const POSSESSIVE = {m:'seu', f:'sua'};
// "seu cavalo em c6", "o cavalo em c6" (the opponent's).
function np(ref, prep = '', {self = false, undefended = false} = {}) {
  const g = gender(ref.type);
  const owned = self || ref.poss === 'your';
  const head = owned ? (prep ? ARTICLE[prep][g] + ' ' : '') + POSSESSIVE[g] : ARTICLE[prep][g];
  const color = ref.poss === 'color' ? (ref.color === 'w' ? ' branco' : ' preto') : '';
  return `${head} ${noun(ref.type)}${color}${undefended ? (g === 'f' ? ' indefesa' : ' indefeso') : ''}${ref.square ? ' em ' + ref.square : ''}`;
}
const the = (type, prep = '') => `${ARTICLE[prep][gender(type)]} ${noun(type)}`;
const own = type => `${POSSESSIVE[gender(type)]} ${noun(type)}`;
const a1 = type => `${gender(type) === 'f' ? 'uma' : 'um'} ${noun(type)}`;
const NUMBER = ['', '', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito'];
const material = types => list([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  return n === 1 ? a1(type) : `${gender(type) === 'f' && n === 2 ? 'duas' : NUMBER[n] || n} ${PLURAL[type]}`;
}));
const gain = a => material(a.won) + (a.lost.length ? ' por ' + material(a.lost) : '');
const castle = w => w === 'kingside' ? 'curto' : 'longo';
const pawn = poss => poss === 'your' ? 'seu peão' : 'o peão';
// A fact: its clause after a move and its verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Você pode responder com ${a.link}` : `Isso permite ${a.link}`;
const lead = a => a.theirs ? `O melhor do adversário era ${a.link}` : `Melhor era ${a.link}`;
const stand = (to, winning) => `${TO[to]} ${form(to, winning ? 'está ganhando|está ganhando|estão ganhando' : 'está melhor|está melhor|estão melhor')}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Roque curto' : 'Roque longo';
    return NAME[type] + (capture ? ' toma ' : ' ') + to + (promotion ? ` (${noun(promotion)})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' com xeque', double:' com xeque duplo', discovered:' com xeque descoberto'})[kind],
  m:{
    // What a move does.
    win:fact(a => `${a.back ? 'recuperando' : 'ganhando'} ${gain(a)}`, a => a.back ? 'recupera|recupera|recuperam' : 'ganha|ganha|ganham', gain),
    recapture:fact(a => `recapturando ${np(a.named)}${a.doubled ? ' e aceitando peões dobrados' : ''}`, 'recaptura|recaptura|recapturam',
      a => `${np(a.at)}${a.doubled ? ', aceitando peões dobrados' : ''}`),
    captureLoose:fact(a => 'capturando ' + np(a.named, '', {undefended:true}), 'captura|captura|capturam', a => np(a.at, '', {undefended:true})),
    captureWith:fact(a => `capturando ${np(a.named)} com ${a1(a.by)}`, 'captura|captura|capturam', a => `${np(a.at)} com ${a1(a.by)}`),
    captureDoubles:fact(a => `capturando ${np(a.named)}: retomar dobra ${a.pawns.poss === 'your' ? 'seus' : 'os'} peões`, 'captura|captura|capturam',
      a => `${np(a.at)}: retomar dobra ${a.pawns.poss === 'your' ? 'seus' : 'os'} peões`),
    capture:fact(a => 'capturando ' + np(a.named), 'captura|captura|capturam', a => np(a.at)),
    fork:fact(a => 'com um garfo em ' + list(a.targets.map(t => np(t))), 'dá|dá|dão', a => 'um garfo em ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `cravando ${np(a.front)} contra ${np(a.back)}`, 'crava|crava|cravam', a => `${np(a.front)} contra ${np(a.back)}`),
    skewer:fact(a => `espetando ${np(a.front)} e ${np(a.back)} atrás`, 'espeta|espeta|espetam', a => `${np(a.front)} e ${np(a.back)} atrás`),
    trap:fact(a => 'prendendo ' + np(a.target), 'prende|prende|prendem', a => np(a.target)),
    discoverAlso:fact(a => `atacando ${np(a.also)} com um ataque descoberto ${np(a.target, 'a')}`, 'ataca|ataca|atacam',
      a => `${np(a.also)} com um ataque descoberto ${np(a.target, 'a')}`),
    discover:fact(a => 'descobrindo um ataque ' + np(a.target, 'a'), 'descobre|descobre|descobrem', a => 'um ataque ' + np(a.target, 'a')),
    mateThreat:fact(a => 'ameaçando mate em ' + a.square, 'ameaça|ameaça|ameaçam', a => 'mate em ' + a.square),
    kick:fact(a => 'expulsando ' + np(a.target), 'expulsa|expulsa|expulsam', a => np(a.target) + ' com um peão'),
    attackTempo:fact(a => 'atacando ' + np(a.target), 'ataca|ataca|atacam', a => np(a.target) + ', ganhando tempo'),
    attack:fact(a => 'atacando ' + np(a.target), 'ataca|ataca|atacam', a => np(a.target)),
    checkKing:fact(a => 'dando xeque ' + np(a.king, 'a'), 'dá|dá|dão', a => 'xeque ' + np(a.king, 'a')),
    giveCheck:fact(a => a.kind === 'double' ? 'dando xeque duplo' : 'dando xeque descoberto', 'dá|dá|dão', a => a.kind === 'double' ? 'xeque duplo' : 'xeque descoberto'),
    checkmate:fact(() => 'dando xeque-mate', 'dá|dá|dão', () => 'xeque-mate'),
    // What a quiet move is for.
    castleSame:fact(a => `fazendo o roque ${castle(a.wing)}`, 'faz|faz|fazem', a => `o roque ${castle(a.wing)}, no mesmo lado ${np(a.king, 'de')}: uma escolha sólida`),
    castleOpposite:fact(a => `fazendo o roque ${castle(a.wing)}`, 'faz|faz|fazem', a => `o roque ${castle(a.wing)}, no lado oposto ${np(a.king, 'a')}: os dois lados podem atacar`),
    castleSafety:fact(() => 'pondo o rei em segurança', 'faz|faz|fazem', a => `o roque ${castle(a.wing)}, pondo o rei em segurança`),
    challenge:fact(a => `atacando o peão de ${a.square}`, 'ataca|ataca|atacam', a => `${pawn(a.poss)} de ${a.square}`),
    save:fact(a => `tirando ${the(a.type)} do ataque`, 'salva|salva|salvam', a => `${own(a.type)} do ataque ${np(a.by, 'de')}`),
    blockPassed:fact(a => `bloqueando o peão passado de ${a.square}`, 'bloqueia|bloqueia|bloqueiam', a => `${a.poss === 'your' ? 'seu' : 'o'} peão passado de ${a.square}`),
    pushPassed:{ing:() => 'avançando o peão passado', act:a => form(a.p, 'avança|avança|avançam') + ` o peão passado para ${a.square}, rumo à promoção`,
      line:a => a.p === 'you' ? (a.close ? 'Seu peão passado está a um passo da promoção.' : 'Você aproxima seu peão passado da promoção.')
        : a.close ? 'O peão passado do adversário está a um passo da promoção.' : 'O adversário avança o peão passado: fique de olho.'},
    createPassed:fact(a => `criando um peão passado em ${a.square}`, 'cria|cria|criam', a => `um peão passado em ${a.square}`),
    doubleRooks:fact(a => `dobrando as torres na coluna ${a.file}`, 'dobra|dobra|dobram', a => `as torres na coluna ${a.file}`),
    seventh:fact(() => 'chegando à sétima fileira', 'coloca|coloca|colocam', () => 'a torre na sétima fileira, um posto forte clássico'),
    openFile:fact(a => `tomando a coluna ${a.file} aberta`, 'coloca|coloca|colocam', a => `a torre na coluna ${a.file} aberta`),
    semiOpen:fact(a => `tomando a coluna ${a.file} semiaberta`, 'coloca|coloca|colocam', a => `a torre na coluna ${a.file} semiaberta, diante ${np(a.facing, 'de')}`),
    outpost:fact(a => `instalando-se em ${a.square}, onde nenhum peão o expulsa`, 'instala|instala|instalam', a => `o cavalo em ${a.square}, onde nenhum peão pode expulsá-lo`),
    luft:fact(() => 'dando uma casa de fuga ao rei', 'abre|abre|abrem', a => `uma casa de fuga em ${a.square} para o rei`),
    keepOff:fact(a => `impedindo ${np(a.piece)} de ir a ${a.square}`, 'impede|impede|impedem', a => `${np(a.piece)} de ir a ${a.square}`),
    connect:fact(() => 'conectando as torres', 'conecta|conecta|conectam', () => 'as torres para que se protejam'),
    defend:{ing:a => `defendendo ${the(a.type)} de ${a.square}`,
      act:a => form(a.p, 'defende|defende|defendem') + ` ${own(a.type)} ${gender(a.type) === 'f' ? 'pendurada' : 'pendurado'} em ${a.square}`,
      line:a => pick([`Boa: você defendeu ${own(a.type)} de ${a.square}.`, `Você vem defender ${own(a.type)} de ${a.square}.`], a.k)},
    centerChallenge:fact(a => `atacando o peão de ${a.square}`, 'ganha|ganha|ganham', a => `espaço, atacando ${pawn(a.poss)} de ${a.square}`),
    centerBacked:fact(() => 'ganhando espaço no centro', 'ganha|ganha|ganham', a => `espaço no centro, apoiado pelo peão de ${a.square}`),
    centerBishop:fact(() => 'ocupando o centro', 'ocupa|ocupa|ocupam', a => `o centro e ${form(a.p, 'libera|libera|liberam')} o bispo em ${a.square}`),
    center:fact(() => 'ganhando espaço no centro', 'ganha|ganha|ganham', () => 'espaço no centro'),
    support:fact(a => `apoiando o peão de ${a.square}`, 'apoia|apoia|apoiam', a => `${own('p')} de ${a.square}`),
    chain:fact(() => 'formando uma cadeia de peões', 'forma|forma|formam', a => `uma cadeia de peões com o peão de ${a.square}`),
    longDiagonal:fact(() => 'pondo o bispo na grande diagonal', 'coloca|coloca|colocam', () => 'o bispo na grande diagonal'),
    developPressure:fact(a => `pressionando ${np(a.guard)}, que defende ${a.ward}`, 'desenvolve|desenvolve|desenvolvem',
      a => `${the(a.type)} pressionando ${np(a.guard)}, que defende ${a.ward}`),
    developAttack:fact(a => `desenvolvendo com ataque ${np(a.target, 'a')}`, 'desenvolve|desenvolve|desenvolvem', a => `${the(a.type)} atacando ${np(a.target)}`),
    developCastleCenter:fact(a => `desenvolvendo ${the(a.type)}`, 'desenvolve|desenvolve|desenvolvem',
      a => `${the(a.type)} para ${list(a.squares)}, preparando o roque`),
    developCastle:fact(a => `desenvolvendo ${the(a.type)} para preparar o roque`, 'desenvolve|desenvolve|desenvolvem',
      a => `${the(a.type)}, preparando o roque ${castle(a.wing)}`),
    developCenter:fact(a => `desenvolvendo ${the(a.type)} para ${list(a.squares)}`, 'desenvolve|desenvolve|desenvolvem',
      a => pick([`${the(a.type)} e ${form(a.p, 'controla|controla|controlam')} ${list(a.squares)}`, `${the(a.type)} para o centro, mirando ${list(a.squares)}`], a.k)),
    develop:fact(a => `desenvolvendo ${the(a.type)}`, 'põe|põe|põem', a => `${the(a.type)} em jogo`),
    pressure:fact(a => `pressionando ${np(a.guard)}, que defende ${a.ward}`, 'pressiona|pressiona|pressionam', a => `${np(a.guard)}, que defende ${a.ward}`),
    kingCenter:{ing:() => 'levando o rei ao centro', act:a => form(a.p, 'leva|leva|levam') + ' o rei ao centro para o final',
      line:a => a.p === 'you' ? 'Você leva o rei ao centro: no final, ele é uma peça de combate.'
        : 'O adversário ativa o rei: no final, ele é uma peça de combate.'},
    active:{ing:a => `ativando ${the(a.type)}`, act:a => form(a.p, 'leva|leva|levam') + ` ${the(a.type)} a uma casa mais ativa`,
      line:a => a.p === 'you' ? `${cap(own(a.type))} agora está mais ${gender(a.type) === 'f' ? 'ativa' : 'ativo'}.`
        : `${cap(the(a.type))} do adversário agora está mais ${gender(a.type) === 'f' ? 'ativa' : 'ativo'}.`},
    openDiagonal:fact(a => `abrindo uma diagonal para o bispo de ${a.square}`, 'abre|abre|abrem', a => `uma diagonal para o bispo de ${a.square}`),
    fight:fact(a => `disputando ${a.square}`, 'disputa|disputa|disputam', a => `o controle de ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'perde|perde|perdem', () => 'o direito de rocar'),
    loosen:fact(null, 'enfraquece|enfraquece|enfraquecem', () => 'os peões na frente do rei'),
    undevelop:fact(null, 'volta|volta|voltam', a => `${the(a.type)} para ${a.square}, desfazendo o desenvolvimento`),
    blocksPawn:a => `${cap(the(a.type))} em ${a.square} bloqueia ${a.own === 'your' ? 'seu' : 'o'} peão de ${a.pawn}.`,
    slipMate:fact(null, 'deixa|deixa|deixam', () => 'escapar um mate forçado'),
    hang:fact(null, 'deixa|deixa|deixam', a => `${np(a.piece, '', {self:true})} pendurad${gender(a.piece.type) === 'f' ? 'a' : 'o'} diante de ${a.link}`),
    leaveHanging:fact(null, 'deixa|deixa|deixam', a => `${np(a.piece, '', {self:true})} sem defesa diante de ${a.link}`),
    giveUp:fact(null, 'entrega|entrega|entregam', a => `${the(a.type)} por ${a1(a.captured)}${a.check ? ', com xeque' : ''}`),
    offer:fact(null, 'sacrifica|sacrifica|sacrificam', a => `${the(a.type)} em ${a.square}${a.check ? ', com xeque' : ''}`),
    promote:fact(null, 'promove|promove|promovem', a => `a ${noun(a.type)}`),
    mateNext:fact(null, 'dá|dá|dão', () => 'mate no próximo lance'),
    mateIn:fact(null, 'força|força|forçam', a => `mate em ${a.n}`),
    stepOut:fact(null, 'tira|tira|tiram', () => 'o rei do xeque'),
    blockCheck:fact(null, 'bloqueia|bloqueia|bloqueiam', () => 'o xeque'),
    prepare:fact(null, 'prepara|prepara|preparam', a => `${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Primeiro é preciso sair do xeque, e ${list(a.rest.map(t => np(t)))} ${a.rest.length > 1 ? 'ficam expostos' : gender(a.rest[0].type) === 'f' ? 'fica exposta' : 'fica exposto'}.`,
    cFork:a => sentence(SUBJECT[a.p], `não ${form(a.p, 'consegue|consegue|conseguem')} salvar ${a.n === 2 ? 'as duas peças' : 'todas as peças'} de uma vez`),
    cPinKing:a => `${cap(the(a.type))} ${gender(a.type) === 'f' ? 'cravada' : 'cravado'} não pode sair sem expor o rei.`,
    cPin:a => `Se ${the(a.type)} sair, ${np(a.back)} atrás fica ${gender(a.back.type) === 'f' ? 'exposta' : 'exposto'}.`,
    cSkewerKing:a => `Quando o rei sair, ${np(a.back)} pode ser capturad${gender(a.back.type) === 'f' ? 'a' : 'o'}.`,
    cSkewer:a => `Se ${the(a.type)} sair, ${np(a.back)} atrás pode ser capturad${gender(a.back.type) === 'f' ? 'a' : 'o'}.`,
    cTrap:a => `${cap(the(a.type))} não tem mais casa segura.`,
    cDiscovered:a => `Mover ${the(a.type)} abriu a linha para ${np(a.by)}.`,
    cLooseMoved:a => `${a.link} pôs ${the(a.type)} numa casa sem defesa.`,
    cLooseLeft:a => `${a.link} deixou ${the(a.type)} de ${a.square} sem defensor.`,
    cDouble:() => 'Duas peças dão xeque ao mesmo tempo, então só um lance de rei responde.',
    cRevealed:a => `${cap(the(a.type))} saiu do caminho, e agora ${np(a.by)} dá xeque.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'deixa|deixa|deixam') + ' a vantagem escapar; o jogo volta a ficar igual'),
    swingTurn:a => `O jogo vira: agora ${stand(a.to, a.winning)}.`,
    swingLevel:a => `O jogo estava igual; agora ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'continua melhor, mas não está mais ganhando|continua melhor, mas não está mais ganhando|continuam melhor, mas não estão mais ganhando')),
    swingHarder:a => a.p === 'you' ? 'Sua posição fica ainda mais difícil.' : `A posição ${a.p === 'they' ? 'do adversário' : a.p === 'w' ? 'das brancas' : 'das pretas'} fica ainda mais difícil.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'mate das brancas' : 'mate das pretas',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, evitando o mate.`,
    loss:a => a.to === 'you' ? `Isso dá a você uma posição ${a.much ? 'muito melhor' : 'melhor'}.`
      : `Isso dá ${a.to === 'they' ? 'ao adversário' : a.to === 'w' ? 'às brancas' : 'às pretas'} uma posição ${a.much ? 'muito melhor' : 'melhor'}.`,
    bestReply:a => a.p === 'you' ? `Sua melhor resposta é ${a.link}.` : `A melhor resposta ${a.p === 'they' ? 'do adversário' : a.p === 'w' ? 'das brancas' : 'das pretas'} é ${a.link}.`,
    mated:() => 'Xeque-mate. O rei não tem saída.',
    stalemate:() => 'Afogamento: não há lances legais e o rei não está em xeque.',
    allowsMate:a => `${allows(a)}, com mate.`,
    facingMate:a => sentence(SUBJECT[a.p], form(a.p, 'ainda está diante de um mate forçado|ainda está diante de um mate forçado|ainda estão diante de um mate forçado')),
    haveMate:a => `Você tem mate forçado em ${a.n}.`,
    allowsMateIn:a => `Isso permite mate em ${a.n} para ${TO[a.to]}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'deixou escapar|deixou escapar|deixaram escapar')} ${a.link}, ${a.ing}`),
    misses:a => `Isso deixa escapar ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, promovendo a ${noun(a.type)}.`,
    allowsCheck:a => `${allows(a)}, com xeque ${np(a.king, 'a')}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Havia um lance mais forte.',
    onlyMove:() => 'O único lance legal.',
    plainRecapture:a => `Uma simples recaptura ${the(a.type, 'de')}.`,
    wasStronger:a => `${a.link} era mais forte, ${a.ing}.`,
    solid:a => `Sólido, mas ${a.link} era mais forte, ${a.ing}.`,
    preferred:a => `O Stockfish preferia por pouco ${a.link}, ${a.ing}.`,
    explore:() => 'Explore a continuação do motor.',
    waiting:() => 'Aguardando a análise deste lance.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Um sacrifício que o Stockfish considera correto.',
    great:a => a.p === 'you' ? 'Uma resposta forte que pune o erro do adversário.' : a.p === 'they' ? 'Uma resposta forte que pune o seu erro.' : 'Uma resposta forte ao erro anterior.',
    best:a => a.p === 'you' ? ['Você encontrou o melhor lance do Stockfish.', 'É o lance que o Stockfish faria.', 'Na mosca: a primeira escolha do motor.', 'Primeira escolha do Stockfish nesta posição.']
      : a.p === 'they' ? ['O adversário encontrou o melhor lance do Stockfish.', 'É o lance que o Stockfish faria.', 'Primeira escolha do motor nesta posição.', 'Primeira escolha do Stockfish nesta posição.']
      : ['Primeira escolha do Stockfish nesta posição.', 'É o lance que o Stockfish faria.', 'Melhor lance do motor nesta posição.'],
    excellent:() => ['Um lance preciso que conserva a posição.', 'Quase tão forte quanto o melhor lance do motor.', 'Perto da primeira escolha do motor.'],
    good:() => ['Um lance jogável, mas havia uma opção mais forte.', 'Jogável, embora houvesse uma opção mais forte.'],
    book:() => ['Um lance de abertura conhecido.', 'Teoria de abertura padrão.', 'Um lance da linha principal.', 'Posição conhecida da teoria.'],
  },
};
