// Engine explanations in Italian. See shared.js for the format.
// "Tu" is left out, as Italian does.
import {cap, form, joiner, pick, sentence} from './shared.js';

const PIECE = {p:['m', 'pedone'], n:['m', 'cavallo'], b:['v', 'alfiere'], r:['f', 'torre'], q:['f', 'donna'], k:['m', 're']};
const PLURAL = {p:'pedoni', n:'cavalli', b:'alfieri', r:'torri', q:'donne'};
const SUBJECT = {you:'', they:'L’avversario', w:'Il Bianco', b:'Il Nero'};
const NAME = {p:'Pedone', n:'Cavallo', b:'Alfiere', r:'Torre', q:'Donna', k:'Re'};

const list = joiner(' e ');
// 'v' is a masculine noun that starts with a vowel ("l’alfiere").
const gender = type => PIECE[type][0] === 'f' ? 'f' : 'm';
const noun = type => PIECE[type][1];
// Articles with a preposition folded in: "del", "all’", "dalla", "sul".
const ARTICLE = {
  '':{m:'il ', v:'l’', f:'la '}, di:{m:'del ', v:'dell’', f:'della '}, a:{m:'al ', v:'all’', f:'alla '},
  da:{m:'dal ', v:'dall’', f:'dalla '}, su:{m:'sul ', v:'sull’', f:'sulla '},
};
const article = (type, prep = '') => ARTICLE[prep][PIECE[type][0]];
const the = (type, prep = '') => article(type, prep) + noun(type);
// "il tuo cavallo in c6", "il cavallo in c6" (the opponent's), "il suo alfiere" (self, for a subject other than you).
function np(ref, prep = '', {self = null, undefended = false} = {}) {
  const g = gender(ref.type);
  const owner = self ? (self === 'you' ? 'tu' : 'su') : ref.poss === 'your' ? 'tu' : null;
  const head = owner ? ARTICLE[prep][g] + owner + (g === 'f' ? 'a ' : 'o ') : article(ref.type, prep);
  const color = ref.poss === 'color' ? (ref.color === 'w' ? ' bianco' : ' nero') : '';
  return `${head}${noun(ref.type)}${color}${undefended ? (g === 'f' ? ' indifesa' : ' indifeso') : ''}${ref.square ? ' in ' + ref.square : ''}`;
}
const own = (a, type, prep = '') => np({type, poss:'your'}, prep, {self:a.p});
const a1 = type => `${gender(type) === 'f' ? 'una' : PIECE[type][0] === 'v' ? 'un' : 'un'} ${noun(type)}`;
const NUMBER = ['', '', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'];
const material = types => list([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  return n === 1 ? a1(type) : `${NUMBER[n] || n} ${PLURAL[type]}`;
}));
const gain = a => material(a.won) + (a.lost.length ? ' in cambio di ' + material(a.lost) : '');
const castle = w => w === 'kingside' ? 'corto' : 'lungo';
const pawn = poss => poss === 'your' ? 'il tuo pedone' : 'il pedone';
// A fact: its clause after a move and its verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Puoi rispondere con ${a.link}` : `Questo permette ${a.link}`;
const lead = a => a.theirs ? `La mossa migliore dell’avversario era ${a.link}` : `Era meglio giocare ${a.link}`;
const stand = (to, winning) => to === 'you' ? (winning ? 'stai vincendo' : 'stai meglio')
  : `${SUBJECT[to].replace(/^\S/, c => c.toLowerCase())} ${winning ? 'sta vincendo' : 'sta meglio'}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Arrocco corto' : 'Arrocco lungo';
    return NAME[type] + (capture ? ' prende ' : ' ') + to + (promotion ? ` (${noun(promotion)})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' con scacco', double:' con scacco doppio', discovered:' con scacco di scoperta'})[kind],
  m:{
    // What a move does.
    win:fact(a => `${a.back ? 'recuperando' : 'vincendo'} ${gain(a)}`, a => a.back ? 'recuperi|recupera' : 'vinci|vince', gain),
    recapture:fact(a => `riprendendo ${np(a.named)}${a.doubled ? ' e accettando pedoni doppiati' : ''}`, 'riprendi|riprende',
      a => `${np(a.at)}${a.doubled ? ', accettando pedoni doppiati' : ''}`),
    captureLoose:fact(a => 'catturando ' + np(a.named, '', {undefended:true}), 'catturi|cattura', a => np(a.at, '', {undefended:true})),
    captureWith:fact(a => `catturando ${np(a.named)} con ${a1(a.by)}`, 'catturi|cattura', a => `${np(a.at)} con ${a1(a.by)}`),
    captureDoubles:fact(a => `catturando ${np(a.named)}: riprendere doppia ${a.pawns.poss === 'your' ? 'i tuoi' : 'i'} pedoni`, 'catturi|cattura',
      a => `${np(a.at)}: riprendere doppia ${a.pawns.poss === 'your' ? 'i tuoi' : 'i'} pedoni`),
    capture:fact(a => 'catturando ' + np(a.named), 'catturi|cattura', a => np(a.at)),
    fork:fact(a => 'con una forchetta su ' + list(a.targets.map(t => np(t))), 'fai|fa', a => 'una forchetta su ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `inchiodando ${np(a.front)} ${np(a.back, 'a')}`, 'inchiodi|inchioda', a => `${np(a.front)} ${np(a.back, 'a')}`),
    skewer:fact(a => `infilando ${np(a.front)} e ${np(a.back)} dietro`, 'infili|infila', a => `${np(a.front)} e ${np(a.back)} dietro`),
    trap:fact(a => 'intrappolando ' + np(a.target), 'intrappoli|intrappola', a => np(a.target)),
    discoverAlso:fact(a => `attaccando ${np(a.also)} con un attacco di scoperta ${np(a.target, 'a')}`, 'attacchi|attacca',
      a => `${np(a.also)} con un attacco di scoperta ${np(a.target, 'a')}`),
    discover:fact(a => 'scoprendo un attacco ' + np(a.target, 'a'), 'scopri|scopre', a => 'un attacco ' + np(a.target, 'a')),
    mateThreat:fact(a => 'minacciando matto in ' + a.square, 'minacci|minaccia', a => 'matto in ' + a.square),
    kick:fact(a => 'scacciando ' + np(a.target), 'scacci|scaccia', a => np(a.target) + ' con un pedone'),
    attackTempo:fact(a => 'attaccando ' + np(a.target), 'attacchi|attacca', a => np(a.target) + ', guadagnando un tempo'),
    attack:fact(a => 'attaccando ' + np(a.target), 'attacchi|attacca', a => np(a.target)),
    checkKing:fact(a => 'dando scacco ' + np(a.king, 'a'), 'dai|dà', a => 'scacco ' + np(a.king, 'a')),
    giveCheck:fact(a => a.kind === 'double' ? 'dando scacco doppio' : 'dando scacco di scoperta', 'dai|dà', a => a.kind === 'double' ? 'scacco doppio' : 'scacco di scoperta'),
    checkmate:fact(() => 'dando scacco matto', 'dai|dà', () => 'scacco matto'),
    // What a quiet move is for.
    castleSame:fact(a => `arroccando ${castle(a.wing)}`, 'arrocchi|arrocca', a => `${castle(a.wing)}, sullo stesso lato ${np(a.king, 'di')}: una scelta solida`),
    castleOpposite:fact(a => `arroccando ${castle(a.wing)}`, 'arrocchi|arrocca', a => `${castle(a.wing)}, sul lato opposto ${np(a.king, 'a')}: entrambi possono attaccare`),
    castleSafety:fact(() => 'mettendo il re al sicuro', 'arrocchi|arrocca', a => `${castle(a.wing)}, mettendo ${own(a, 'k')} al sicuro`),
    challenge:fact(a => `attaccando il pedone in ${a.square}`, 'attacchi|attacca', a => `${pawn(a.poss)} in ${a.square}`),
    save:fact(a => `togliendo ${the(a.type)} dalla presa`, 'salvi|salva', a => `${own(a, a.type)} dall’attacco ${np(a.by, 'di')}`),
    blockPassed:fact(a => `bloccando il pedone passato in ${a.square}`, 'blocchi|blocca', a => `${a.poss === 'your' ? 'il tuo' : 'il'} pedone passato in ${a.square}`),
    pushPassed:{ing:() => 'spingendo il pedone passato', act:a => form(a.p, 'spingi|spinge') + ` il pedone passato in ${a.square}, verso la promozione`,
      line:a => a.p === 'you' ? (a.close ? 'Il tuo pedone passato è a un passo dalla promozione.' : 'Avvicini il tuo pedone passato alla promozione.')
        : a.close ? 'Il pedone passato avversario è a un passo dalla promozione.' : 'L’avversario spinge il pedone passato: tienilo d’occhio.'},
    createPassed:fact(a => `creando un pedone passato in ${a.square}`, 'crei|crea', a => `un pedone passato in ${a.square}`),
    doubleRooks:fact(a => `raddoppiando le torri sulla colonna ${a.file}`, 'raddoppi|raddoppia', a => `le torri sulla colonna ${a.file}`),
    seventh:fact(() => 'arrivando in settima traversa', 'porti|porta', a => `${own(a, 'r')} in settima traversa, un classico punto forte`),
    openFile:fact(a => `prendendo la colonna ${a.file} aperta`, 'metti|mette', a => `la torre sulla colonna ${a.file} aperta`),
    semiOpen:fact(a => `prendendo la colonna ${a.file} semiaperta`, 'metti|mette', a => `la torre sulla colonna ${a.file} semiaperta, di fronte ${np(a.facing, 'a')}`),
    outpost:fact(a => `piazzandosi in ${a.square}, dove nessun pedone può scacciarlo`, 'piazzi|piazza', a => `il cavallo in ${a.square}, dove nessun pedone può scacciarlo`),
    luft:fact(() => 'dando aria al re', 'apri|apre', a => `una casa di fuga in ${a.square} per ${own(a, 'k')}`),
    keepOff:fact(a => `tenendo ${np(a.piece)} lontano da ${a.square}`, 'tieni|tiene', a => `${np(a.piece)} lontano da ${a.square}`),
    connect:fact(() => 'collegando le torri', 'colleghi|collega', () => 'le torri perché si difendano a vicenda'),
    defend:{ing:a => `difendendo ${the(a.type)} in ${a.square}`,
      act:a => form(a.p, 'difendi|difende') + ` ${own(a, a.type)} in presa in ${a.square}`,
      line:a => pick([`Bene: difendi ${own(a, a.type)} in ${a.square}.`, `Intervieni a difendere ${own(a, a.type)} in ${a.square}.`], a.k)},
    centerChallenge:fact(a => `attaccando il pedone in ${a.square}`, 'guadagni|guadagna', a => `spazio, attaccando ${pawn(a.poss)} in ${a.square}`),
    centerBacked:fact(() => 'guadagnando spazio al centro', 'guadagni|guadagna', a => `spazio al centro, sostenuto dal pedone in ${a.square}`),
    centerBishop:fact(() => 'occupando il centro', 'occupi|occupa', a => `il centro e ${form(a.p, 'liberi|libera')} ${own(a, 'b')} in ${a.square}`),
    center:fact(() => 'guadagnando spazio al centro', 'guadagni|guadagna', () => 'spazio al centro'),
    support:fact(a => `sostenendo il pedone in ${a.square}`, 'sostieni|sostiene', a => `${own(a, 'p')} in ${a.square}`),
    chain:fact(() => 'formando una catena di pedoni', 'formi|forma', a => `una catena di pedoni con il pedone in ${a.square}`),
    longDiagonal:fact(() => 'mettendo l’alfiere sulla grande diagonale', 'metti|mette', () => 'l’alfiere sulla grande diagonale'),
    developPressure:fact(a => `premendo su ${np(a.guard)}, che difende ${a.ward}`, 'sviluppi|sviluppa',
      a => `${the(a.type)} premendo su ${np(a.guard)}, che difende ${a.ward}`),
    developAttack:fact(a => `sviluppando con attacco ${np(a.target, 'a')}`, 'sviluppi|sviluppa', a => `${the(a.type)} attaccando ${np(a.target)}`),
    developCastleCenter:fact(a => `sviluppando ${the(a.type)}`, 'sviluppi|sviluppa', a => `${the(a.type)} verso ${list(a.squares)}, preparando l’arrocco`),
    developCastle:fact(a => `sviluppando ${the(a.type)} per preparare l’arrocco`, 'sviluppi|sviluppa', a => `${the(a.type)}, preparando l’arrocco ${castle(a.wing)}`),
    developCenter:fact(a => `sviluppando ${the(a.type)} verso ${list(a.squares)}`, 'sviluppi|sviluppa',
      a => pick([`${the(a.type)} e ${form(a.p, 'controlli|controlla')} ${list(a.squares)}`, `${the(a.type)} verso il centro, puntando a ${list(a.squares)}`], a.k)),
    develop:fact(a => `sviluppando ${the(a.type)}`, 'porti|porta', a => `${the(a.type)} in gioco`),
    pressure:fact(a => `premendo su ${np(a.guard)}, che difende ${a.ward}`, 'premi|preme', a => `su ${np(a.guard)}, che difende ${a.ward}`),
    kingCenter:{ing:() => 'portando il re al centro', act:a => form(a.p, 'porti|porta') + ' il re al centro per il finale',
      line:a => a.p === 'you' ? 'Porti il re al centro: nel finale è un pezzo da combattimento.'
        : 'L’avversario attiva il re: nel finale è un pezzo da combattimento.'},
    active:{ing:a => `attivando ${the(a.type)}`, act:a => form(a.p, 'porti|porta') + ` ${the(a.type)} su una casa più attiva`,
      line:a => a.p === 'you' ? `${cap(np({type:a.type, poss:'your'}))} ora è più ${gender(a.type) === 'f' ? 'attiva' : 'attivo'}.`
        : `${cap(the(a.type))} avversari${gender(a.type) === 'f' ? 'a' : 'o'} ora è più ${gender(a.type) === 'f' ? 'attiva' : 'attivo'}.`},
    openDiagonal:fact(a => `aprendo una diagonale all’alfiere in ${a.square}`, 'apri|apre', a => `una diagonale ${own(a, 'b', 'a')} in ${a.square}`),
    fight:fact(a => `lottando per ${a.square}`, 'lotti|lotta', a => `per il controllo di ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'perdi|perde', () => 'il diritto di arroccare'),
    loosen:fact(null, 'indebolisci|indebolisce', a => `i pedoni davanti ${own(a, 'k', 'a')}`),
    undevelop:fact(null, 'riporti|riporta', a => `${the(a.type)} in ${a.square}, annullandone lo sviluppo`),
    blocksPawn:a => `${cap(the(a.type))} in ${a.square} blocca ${a.own === 'your' ? 'il tuo' : 'il'} pedone in ${a.pawn}.`,
    slipMate:fact(null, 'lasci|lascia', () => 'sfuggire un matto forzato'),
    hang:fact(null, 'lasci|lascia', a => `${np(a.piece, '', {self:a.p})} in presa a ${a.link}`),
    leaveHanging:fact(null, 'lasci|lascia', a => `${np(a.piece, '', {self:a.p})} indifes${gender(a.piece.type) === 'f' ? 'a' : 'o'} contro ${a.link}`),
    giveUp:fact(null, 'cedi|cede', a => `${the(a.type)} per ${a1(a.captured)}${a.check ? ', con scacco' : ''}`),
    offer:fact(null, 'sacrifichi|sacrifica', a => `${the(a.type)} in ${a.square}${a.check ? ', con scacco' : ''}`),
    promote:fact(null, 'promuovi|promuove', a => `a ${noun(a.type)}`),
    mateNext:fact(null, 'dai|dà', () => 'matto alla mossa successiva'),
    mateIn:fact(null, 'forzi|forza', a => `il matto in ${a.n}`),
    stepOut:fact(null, 'sposti|sposta', () => 'il re fuori dallo scacco'),
    blockCheck:fact(null, 'pari|para', () => 'lo scacco interponendo un pezzo'),
    prepare:fact(null, 'prepari|prepara', a => `${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Prima bisogna parare lo scacco, e ${list(a.rest.map(t => np(t)))} ${a.rest.length > 1 ? 'restano' : 'resta'} in presa.`,
    cFork:a => sentence(SUBJECT[a.p], `non ${form(a.p, 'puoi|può')} salvare ${a.n === 2 ? 'entrambi i pezzi' : 'tutti i pezzi'} insieme`),
    cPinKing:a => `${cap(the(a.type))} ${gender(a.type) === 'f' ? 'inchiodata' : 'inchiodato'} non può muoversi senza esporre il re.`,
    cPin:a => `Se ${the(a.type)} si sposta, ${np(a.back)} dietro resta ${gender(a.back.type) === 'f' ? 'esposta' : 'esposto'}.`,
    cSkewerKing:a => `Quando il re si sposta, ${np(a.back)} cade.`,
    cSkewer:a => `Se ${the(a.type)} si sposta, ${np(a.back)} dietro cade.`,
    cTrap:a => `${cap(the(a.type))} non ha più case sicure.`,
    cDiscovered:a => `La mossa ${the(a.type, 'di')} ha aperto la linea ${np(a.by, 'a')}.`,
    cLooseMoved:a => `${a.link} ha messo ${the(a.type)} su una casa indifesa.`,
    cLooseLeft:a => `${a.link} ha lasciato ${the(a.type)} in ${a.square} senza difesa.`,
    cDouble:() => 'Due pezzi danno scacco insieme: solo una mossa di re può pararlo.',
    cRevealed:a => `${cap(the(a.type))} si è spostat${gender(a.type) === 'f' ? 'a' : 'o'}, e ora ${np(a.by)} dà scacco.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'lasci|lascia') + ' sfuggire il vantaggio; la partita torna pari'),
    swingTurn:a => `La partita si capovolge: ora ${stand(a.to, a.winning)}.`,
    swingLevel:a => `La partita era pari; ora ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'stai ancora meglio, ma non vinci più|sta ancora meglio, ma non vince più')),
    swingHarder:a => a.p === 'you' ? 'La tua posizione diventa ancora più difficile.' : a.p === 'they' ? 'La posizione avversaria diventa ancora più difficile.'
      : `La posizione del ${a.p === 'w' ? 'Bianco' : 'Nero'} diventa ancora più difficile.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'matto per il Bianco' : 'matto per il Nero',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, che evita il matto.`,
    loss:a => a.to === 'you' ? `Questo ti dà una posizione ${a.much ? 'molto migliore' : 'migliore'}.`
      : `Questo dà ${a.to === 'they' ? 'all’avversario' : a.to === 'w' ? 'al Bianco' : 'al Nero'} una posizione ${a.much ? 'molto migliore' : 'migliore'}.`,
    bestReply:a => a.p === 'you' ? `La tua risposta migliore è ${a.link}.` : `La migliore risposta ${a.p === 'they' ? 'dell’avversario' : a.p === 'w' ? 'del Bianco' : 'del Nero'} è ${a.link}.`,
    mated:() => 'Scacco matto. Il re non ha vie di fuga legali.',
    stalemate:() => 'Stallo: non ci sono mosse legali, ma il re non è sotto scacco.',
    allowsMate:a => `${allows(a)}, scacco matto.`,
    facingMate:a => a.p === 'you' ? 'Hai ancora un matto forzato contro.' : sentence(SUBJECT[a.p], 'subisce ancora un matto forzato'),
    haveMate:a => `Ora hai un matto forzato in ${a.n}.`,
    allowsMateIn:a => `Questo concede ${a.to === 'they' ? 'all’avversario' : a.to === 'w' ? 'al Bianco' : 'al Nero'} un matto in ${a.n}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'hai mancato|ha mancato')} ${a.link}, ${a.ing}`),
    misses:a => `Questo manca ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, promuovendo a ${noun(a.type)}.`,
    allowsCheck:a => `${allows(a)}, con scacco ${np(a.king, 'a')}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'C’era una mossa più forte.',
    onlyMove:() => 'L’unica mossa legale.',
    plainRecapture:a => `Una semplice ripresa ${the(a.type, 'di')}.`,
    wasStronger:a => `${a.link} era più forte, ${a.ing}.`,
    solid:a => `Solida, ma ${a.link} era più forte, ${a.ing}.`,
    preferred:a => `Stockfish preferiva di poco ${a.link}, ${a.ing}.`,
    explore:() => 'Esplora la continuazione suggerita dal motore.',
    waiting:() => 'In attesa dell’analisi di questa mossa.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Un sacrificio che Stockfish giudica corretto.',
    great:a => a.p === 'you' ? 'Una risposta forte che sfrutta l’errore avversario.' : a.p === 'they' ? 'Una risposta forte che sfrutta il tuo errore.' : 'Una risposta forte all’errore precedente.',
    best:a => a.p === 'you' ? ['Hai trovato la prima scelta di Stockfish.', 'È proprio la mossa che giocherebbe Stockfish.', 'Precisissimo: la prima scelta del motore.', 'La prima scelta di Stockfish in questa posizione.']
      : a.p === 'they' ? ['L’avversario ha trovato la prima scelta di Stockfish.', 'È proprio la mossa che giocherebbe Stockfish.', 'La prima scelta del motore qui.', 'La prima scelta di Stockfish in questa posizione.']
      : ['La prima scelta di Stockfish in questa posizione.', 'È proprio la mossa che giocherebbe Stockfish.', 'La mossa migliore del motore qui.'],
    excellent:() => ['Una mossa precisa che mantiene la posizione.', 'Quasi forte quanto la mossa migliore del motore.', 'Vicino alla prima scelta del motore.'],
    good:() => ['Mossa giocabile, ma c’era un’opzione più forte.', 'Giocabile, anche se c’era una scelta più forte.'],
    book:() => ['Una mossa di apertura ben nota.', 'Teoria di apertura standard.', 'Una mossa della variante principale.', 'Posizione nota nella teoria delle aperture.'],
  },
};
