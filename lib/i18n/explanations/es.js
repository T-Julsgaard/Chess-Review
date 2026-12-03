// Engine explanations in Spanish. See shared.js for the format.
// "Tú" is left out, as Spanish does.
import {cap, form, joiner, pick, sentence} from './shared.js';

const PIECE = {p:['m', 'peón'], n:['m', 'caballo'], b:['m', 'alfil'], r:['f', 'torre'], q:['f', 'dama'], k:['m', 'rey']};
const PLURAL = {p:'peones', n:'caballos', b:'alfiles', r:'torres', q:'damas'};
const SUBJECT = {you:'', they:'El rival', w:'Las blancas', b:'Las negras'};
const TO = {you:'ti', they:'tu rival', w:'las blancas', b:'las negras'};
const NAME = {p:'Peón', n:'Caballo', b:'Alfil', r:'Torre', q:'Dama', k:'Rey'};

const list = joiner(' y ');
const gender = type => PIECE[type][0];
const noun = type => PIECE[type][1];
// The article with "de" or "a" folded in: "del", "al", "de la", "a la".
const ARTICLE = {'':{m:'el', f:'la'}, de:{m:'del', f:'de la'}, a:{m:'al', f:'a la'}};
// "tu caballo en c6", "el caballo en c6" (the rival's), "su alfil" (self, for a subject other than you).
function np(ref, prep = '', {self = null, undefended = false} = {}) {
  const g = gender(ref.type);
  const owner = self ? (self === 'you' ? 'tu' : 'su') : ref.poss === 'your' ? 'tu' : null;
  const head = owner ? (prep ? prep + ' ' : '') + owner : ARTICLE[prep][g];
  const color = ref.poss === 'color' ? (ref.color === 'w' ? ' blanco' : ' negro') : '';
  return `${head} ${noun(ref.type)}${color}${undefended ? (g === 'f' ? ' indefensa' : ' indefenso') : ''}${ref.square ? ' en ' + ref.square : ''}`;
}
const the = (type, prep = '') => `${ARTICLE[prep][gender(type)]} ${noun(type)}`;
const a1 = type => `${gender(type) === 'f' ? 'una' : 'un'} ${noun(type)}`;
const NUMBER = ['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
const material = types => list([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  return n === 1 ? a1(type) : `${NUMBER[n] || n} ${PLURAL[type]}`;
}));
const gain = a => material(a.won) + (a.lost.length ? ' por ' + material(a.lost) : '');
const castle = w => w === 'kingside' ? 'corto' : 'largo';
const own = (a, type) => `${a.p === 'you' ? 'tu' : 'su'} ${noun(type)}`;
const pawn = poss => poss === 'your' ? 'tu peón' : 'el peón';
// A fact: its clause after a move and its verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Puedes responder con ${a.link}` : `Esto permite ${a.link}`;
const lead = a => a.theirs ? `Lo mejor para el rival era ${a.link}` : `Mejor era ${a.link}`;
const stand = (to, winning) => to === 'you' ? (winning ? 'ganas tú' : 'estás mejor tú')
  : form(to, winning ? '|gana|ganan' : '|está mejor|están mejor') + ' ' + TO[to];

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Enroque corto' : 'Enroque largo';
    return NAME[type] + (capture ? ' toma ' : ' ') + to + (promotion ? ` (${noun(promotion)})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' con jaque', double:' con jaque doble', discovered:' con jaque a la descubierta'})[kind],
  m:{
    // What a move does.
    win:fact(a => `${a.back ? 'recuperando' : 'ganando'} ${gain(a)}`, a => a.back ? 'recuperas|recupera|recuperan' : 'ganas|gana|ganan', gain),
    recapture:fact(a => `recapturando ${np(a.named)}${a.doubled ? ' y aceptando peones doblados' : ''}`, 'recapturas|recaptura|recapturan',
      a => `${np(a.at)}${a.doubled ? ', aceptando peones doblados' : ''}`),
    captureLoose:fact(a => 'capturando ' + np(a.named, '', {undefended:true}), 'capturas|captura|capturan', a => np(a.at, '', {undefended:true})),
    captureWith:fact(a => `capturando ${np(a.named)} con ${a1(a.by)}`, 'capturas|captura|capturan', a => `${np(a.at)} con ${a1(a.by)}`),
    captureDoubles:fact(a => `capturando ${np(a.named)}: retomar dobla ${a.pawns.poss === 'your' ? 'tus' : 'los'} peones`, 'capturas|captura|capturan',
      a => `${np(a.at)}: retomar dobla ${a.pawns.poss === 'your' ? 'tus' : 'los'} peones`),
    capture:fact(a => 'capturando ' + np(a.named), 'capturas|captura|capturan', a => np(a.at)),
    fork:fact(a => 'con un doble ataque a ' + list(a.targets.map(t => np(t))), 'atacas a la vez|ataca a la vez|atacan a la vez', a => list(a.targets.map(t => np(t)))),
    pin:fact(a => `clavando ${np(a.front)} contra ${np(a.back)}`, 'clavas|clava|clavan', a => `${np(a.front)} contra ${np(a.back)}`),
    skewer:fact(a => `ensartando ${np(a.front)} y ${np(a.back)} detrás`, 'ensartas|ensarta|ensartan', a => `${np(a.front)} y ${np(a.back)} detrás`),
    trap:fact(a => 'atrapando ' + np(a.target), 'atrapas|atrapa|atrapan', a => np(a.target)),
    discoverAlso:fact(a => `atacando ${np(a.also)} con un ataque a la descubierta sobre ${np(a.target)}`, 'atacas|ataca|atacan',
      a => `${np(a.also)} con un ataque a la descubierta sobre ${np(a.target)}`),
    discover:fact(a => 'descubriendo un ataque sobre ' + np(a.target), 'descubres|descubre|descubren', a => 'un ataque sobre ' + np(a.target)),
    mateThreat:fact(a => 'amenazando mate en ' + a.square, 'amenazas|amenaza|amenazan', a => 'mate en ' + a.square),
    kick:fact(a => 'expulsando ' + np(a.target), 'expulsas|expulsa|expulsan', a => np(a.target) + ' con un peón'),
    attackTempo:fact(a => 'atacando ' + np(a.target), 'atacas|ataca|atacan', a => np(a.target) + ', ganando tiempo'),
    attack:fact(a => 'atacando ' + np(a.target), 'atacas|ataca|atacan', a => np(a.target)),
    checkKing:fact(a => 'dando jaque ' + np(a.king, 'a'), 'das|da|dan', a => 'jaque ' + np(a.king, 'a')),
    giveCheck:fact(a => a.kind === 'double' ? 'dando jaque doble' : 'dando jaque a la descubierta', 'das|da|dan',
      a => a.kind === 'double' ? 'jaque doble' : 'jaque a la descubierta'),
    checkmate:fact(() => 'dando jaque mate', 'das|da|dan', () => 'jaque mate'),
    // What a quiet move is for.
    castleSame:fact(a => `enrocando ${castle(a.wing)}`, 'enrocas|enroca|enrocan', a => `${castle(a.wing)}, en el mismo flanco que ${np(a.king)}: una opción sólida`),
    castleOpposite:fact(a => `enrocando ${castle(a.wing)}`, 'enrocas|enroca|enrocan', a => `${castle(a.wing)}, en el flanco opuesto ${np(a.king, 'a')}: ambos bandos pueden atacar`),
    castleSafety:fact(() => 'poniendo el rey a salvo', 'enrocas|enroca|enrocan', a => `${castle(a.wing)}, poniendo ${own(a, 'k')} a salvo`),
    challenge:fact(a => `atacando el peón de ${a.square}`, 'atacas|ataca|atacan', a => `${pawn(a.poss)} de ${a.square}`),
    save:fact(a => `poniendo ${the(a.type)} a salvo`, 'salvas|salva|salvan', a => `${own(a, a.type)} del ataque ${np(a.by, 'de')}`),
    blockPassed:fact(a => `bloqueando el peón pasado de ${a.square}`, 'bloqueas|bloquea|bloquean', a => `${a.poss === 'your' ? 'tu' : 'el'} peón pasado de ${a.square}`),
    pushPassed:{ing:() => 'avanzando el peón pasado', act:a => form(a.p, 'avanzas|avanza|avanzan') + ` el peón pasado a ${a.square}, hacia la coronación`,
      line:a => a.p === 'you' ? (a.close ? 'Tu peón pasado está a un paso de coronar.' : 'Acercas tu peón pasado a la coronación.')
        : a.close ? 'El peón pasado del rival está a un paso de coronar.' : 'El rival avanza su peón pasado: vigílalo.'},
    createPassed:fact(a => `creando un peón pasado en ${a.square}`, 'creas|crea|crean', a => `un peón pasado en ${a.square}`),
    doubleRooks:fact(a => `doblando las torres en la columna ${a.file}`, 'doblas|dobla|doblan', a => `las torres en la columna ${a.file}`),
    seventh:fact(() => 'llegando a la séptima fila', 'colocas|coloca|colocan', a => `${own(a, 'r')} en la séptima fila, un clásico puesto fuerte`),
    openFile:fact(a => `tomando la columna ${a.file} abierta`, 'colocas|coloca|colocan', a => `la torre en la columna ${a.file} abierta`),
    semiOpen:fact(a => `tomando la columna ${a.file} semiabierta`, 'colocas|coloca|colocan', a => `la torre en la columna ${a.file} semiabierta, frente ${np(a.facing, 'a')}`),
    outpost:fact(a => `instalándose en ${a.square}, donde ningún peón puede echarlo`, 'instalas|instala|instalan', a => `el caballo en ${a.square}, donde ningún peón puede echarlo`),
    luft:fact(() => 'dando aire al rey', 'abres|abre|abren', a => `una casilla de escape en ${a.square} para ${own(a, 'k')}`),
    keepOff:fact(a => `impidiendo que ${np(a.piece)} llegue a ${a.square}`, 'impides|impide|impiden', a => `que ${np(a.piece)} llegue a ${a.square}`),
    connect:fact(() => 'conectando las torres', 'conectas|conecta|conectan', () => 'las torres para que se protejan entre sí'),
    defend:{ing:a => `defendiendo ${the(a.type)} de ${a.square}`,
      act:a => form(a.p, 'defiendes|defiende|defienden') + ` ${own(a, a.type)} ${gender(a.type) === 'f' ? 'colgada' : 'colgado'} de ${a.square}`,
      line:a => pick([`Bien hecho: defiendes tu ${noun(a.type)} de ${a.square}.`, `Acudes a defender tu ${noun(a.type)} de ${a.square}.`], a.k)},
    centerChallenge:fact(a => `atacando el peón de ${a.square}`, 'ganas|gana|ganan', a => `espacio, atacando ${pawn(a.poss)} de ${a.square}`),
    centerBacked:fact(() => 'ganando espacio en el centro', 'ganas|gana|ganan', a => `espacio en el centro, apoyado por el peón de ${a.square}`),
    centerBishop:fact(() => 'ocupando el centro', 'ocupas|ocupa|ocupan', a => `el centro y ${form(a.p, 'liberas|libera|liberan')} ${own(a, 'b')} de ${a.square}`),
    center:fact(() => 'ganando espacio en el centro', 'ganas|gana|ganan', () => 'espacio en el centro'),
    support:fact(a => `apoyando el peón de ${a.square}`, 'apoyas|apoya|apoyan', a => `${own(a, 'p')} de ${a.square}`),
    chain:fact(() => 'formando una cadena de peones', 'formas|forma|forman', a => `una cadena de peones con el peón de ${a.square}`),
    longDiagonal:fact(() => 'colocando el alfil en la gran diagonal', 'colocas|coloca|colocan', () => 'el alfil en la gran diagonal'),
    developPressure:fact(a => `presionando ${np(a.guard)}, que defiende ${a.ward}`, 'desarrollas|desarrolla|desarrollan',
      a => `${the(a.type)} presionando ${np(a.guard)}, que defiende ${a.ward}`),
    developAttack:fact(a => `desarrollando con ataque ${np(a.target, 'a')}`, 'desarrollas|desarrolla|desarrollan', a => `${the(a.type)} atacando ${np(a.target)}`),
    developCastleCenter:fact(a => `desarrollando ${the(a.type)}`, 'desarrollas|desarrolla|desarrollan',
      a => `${the(a.type)} hacia ${list(a.squares)}, preparando el enroque`),
    developCastle:fact(a => `desarrollando ${the(a.type)} para preparar el enroque`, 'desarrollas|desarrolla|desarrollan',
      a => `${the(a.type)}, preparando el enroque ${castle(a.wing)}`),
    developCenter:fact(a => `desarrollando ${the(a.type)} hacia ${list(a.squares)}`, 'desarrollas|desarrolla|desarrollan',
      a => pick([`${the(a.type)} y ${form(a.p, 'controlas|controla|controlan')} ${list(a.squares)}`, `${the(a.type)} hacia el centro, con la vista en ${list(a.squares)}`], a.k)),
    develop:fact(a => `desarrollando ${the(a.type)}`, 'pones|pone|ponen', a => `${the(a.type)} en juego`),
    pressure:fact(a => `presionando ${np(a.guard)}, que defiende ${a.ward}`, 'presionas|presiona|presionan', a => `${np(a.guard)}, que defiende ${a.ward}`),
    kingCenter:{ing:() => 'llevando el rey al centro', act:a => form(a.p, 'llevas|lleva|llevan') + ' el rey al centro para el final',
      line:a => a.p === 'you' ? 'Llevas tu rey al centro: en el final es una pieza de combate.'
        : 'El rival activa su rey: en el final es una pieza de combate.'},
    active:{ing:a => `activando ${the(a.type)}`, act:a => form(a.p, 'llevas|lleva|llevan') + ` ${the(a.type)} a una casilla más activa`,
      line:a => a.p === 'you' ? `Tu ${noun(a.type)} está ahora más ${gender(a.type) === 'f' ? 'activa' : 'activo'}.`
        : `${cap(the(a.type))} del rival está ahora más ${gender(a.type) === 'f' ? 'activa' : 'activo'}.`},
    openDiagonal:fact(a => `abriendo una diagonal al alfil de ${a.square}`, 'abres|abre|abren', a => `una diagonal a ${own(a, 'b')} de ${a.square}`),
    fight:fact(a => `luchando por ${a.square}`, 'luchas|lucha|luchan', a => `por el control de ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'pierdes|pierde|pierden', () => 'el derecho a enrocar'),
    loosen:fact(null, 'debilitas|debilita|debilitan', a => `los peones delante de ${own(a, 'k')}`),
    undevelop:fact(null, 'devuelves|devuelve|devuelven', a => `${the(a.type)} a ${a.square}, deshaciendo su desarrollo`),
    blocksPawn:a => `${cap(the(a.type))} de ${a.square} bloquea ${a.own === 'your' ? 'tu' : 'el'} peón de ${a.pawn}.`,
    slipMate:fact(null, 'dejas|deja|dejan', () => 'escapar un mate forzado'),
    hang:fact(null, 'dejas|deja|dejan', a => `${np(a.piece, '', {self:a.p})} colgando ante ${a.link}`),
    leaveHanging:fact(null, 'dejas|deja|dejan', a => `${np(a.piece, '', {self:a.p})} sin defensa ante ${a.link}`),
    giveUp:fact(null, 'entregas|entrega|entregan', a => `${the(a.type)} por ${a1(a.captured)}${a.check ? ', con jaque' : ''}`),
    offer:fact(null, 'sacrificas|sacrifica|sacrifican', a => `${the(a.type)} en ${a.square}${a.check ? ', con jaque' : ''}`),
    promote:fact(null, 'coronas|corona|coronan', a => `${a1(a.type)}`),
    mateNext:fact(null, 'das|da|dan', () => 'mate en la siguiente jugada'),
    mateIn:fact(null, 'fuerzas|fuerza|fuerzan', a => `mate en ${a.n}`),
    stepOut:fact(null, 'sacas|saca|sacan', () => 'el rey del jaque'),
    blockCheck:fact(null, 'tapas|tapa|tapan', () => 'el jaque'),
    prepare:fact(null, 'preparas|prepara|preparan', a => `${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Primero hay que atender el jaque, y ${list(a.rest.map(t => np(t)))} ${a.rest.length > 1 ? 'quedan' : 'queda'} expuest${a.rest.length > 1 ? 'os' : gender(a.rest[0].type) === 'f' ? 'a' : 'o'}.`,
    cFork:a => sentence(SUBJECT[a.p], `no ${form(a.p, 'puedes|puede|pueden')} salvar ${a.n === 2 ? 'ambas piezas' : 'todas las piezas'} a la vez`),
    cPinKing:a => `${cap(the(a.type))} ${gender(a.type) === 'f' ? 'clavada' : 'clavado'} no puede moverse sin exponer al rey.`,
    cPin:a => `Si ${the(a.type)} se mueve, ${np(a.back)} de detrás queda ${gender(a.back.type) === 'f' ? 'expuesta' : 'expuesto'}.`,
    cSkewerKing:a => `Cuando el rey se aparte, cae ${np(a.back)}.`,
    cSkewer:a => `Si ${the(a.type)} se aparta, cae ${np(a.back)} de detrás.`,
    cTrap:a => `${cap(the(a.type))} ya no tiene casillas seguras.`,
    cDiscovered:a => `Mover ${the(a.type)} abrió la línea ${np(a.by, 'a')}.`,
    cLooseMoved:a => `${a.link} dejó ${the(a.type)} en una casilla sin defensa.`,
    cLooseLeft:a => `${a.link} dejó ${the(a.type)} de ${a.square} sin defensor.`,
    cDouble:() => 'Dos piezas dan jaque a la vez, así que solo una jugada de rey puede responder.',
    cRevealed:a => `${cap(the(a.type))} se apartó, y ahora ${np(a.by)} da jaque.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'dejas|deja|dejan') + ' escapar la ventaja; la partida vuelve a estar igualada'),
    swingTurn:a => `La partida da un vuelco: ahora ${stand(a.to, a.winning)}.`,
    swingLevel:a => `La partida estaba igualada; ahora ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'sigues mejor, pero ya no ganas|sigue mejor, pero ya no gana|siguen mejor, pero ya no ganan')),
    swingHarder:a => a.p === 'you' ? 'Tu posición se complica aún más.' : a.p === 'they' ? 'La posición del rival se complica aún más.'
      : `La posición de ${TO[a.p]} se complica aún más.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'mate de las blancas' : 'mate de las negras',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, evitando el mate.`,
    loss:a => a.to === 'you' ? `Esto te da una posición ${a.much ? 'mucho mejor' : 'mejor'}.`
      : `Esto da a ${TO[a.to]} una posición ${a.much ? 'mucho mejor' : 'mejor'}.`,
    bestReply:a => a.p === 'you' ? `Tu mejor respuesta es ${a.link}.` : `La mejor respuesta ${a.p === 'they' ? 'del rival' : 'de ' + TO[a.p]} es ${a.link}.`,
    mated:() => 'Jaque mate. El rey no tiene escapatoria.',
    stalemate:() => 'Ahogado: no hay jugadas legales y el rey no está en jaque.',
    allowsMate:a => `${allows(a)}, con mate.`,
    facingMate:a => sentence(SUBJECT[a.p], form(a.p, 'sigues ante un mate forzado|sigue ante un mate forzado|siguen ante un mate forzado')),
    haveMate:a => `Tienes mate forzado en ${a.n}.`,
    allowsMateIn:a => `Esto permite mate en ${a.n} a ${TO[a.to]}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'dejaste escapar|dejó escapar|dejaron escapar')} ${a.link}, ${a.ing}`),
    misses:a => `Esto deja escapar ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, coronando ${a1(a.type)}.`,
    allowsCheck:a => `${allows(a)}, con jaque ${np(a.king, 'a')}.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Había una jugada más fuerte.',
    onlyMove:() => 'La única jugada legal.',
    plainRecapture:a => `Una simple recaptura ${the(a.type, 'de')}.`,
    wasStronger:a => `${a.link} era más fuerte, ${a.ing}.`,
    solid:a => `Sólida, pero ${a.link} era más fuerte, ${a.ing}.`,
    preferred:a => `Stockfish prefería por poco ${a.link}, ${a.ing}.`,
    explore:() => 'Explora la continuación del motor.',
    waiting:() => 'Esperando el análisis de esta jugada.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Un sacrificio que Stockfish considera correcto.',
    great:a => a.p === 'you' ? 'Una respuesta fuerte que castiga el error del rival.' : a.p === 'they' ? 'Una respuesta fuerte que castiga tu error.' : 'Una respuesta fuerte al error anterior.',
    best:a => a.p === 'you' ? ['Encontraste la mejor jugada de Stockfish.', 'Es la jugada que haría Stockfish.', 'Justo la primera opción del motor.', 'Primera opción de Stockfish en esta posición.']
      : a.p === 'they' ? ['El rival encontró la mejor jugada de Stockfish.', 'Es la jugada que haría Stockfish.', 'Primera opción del motor en esta posición.', 'Primera opción de Stockfish en esta posición.']
      : ['Primera opción de Stockfish en esta posición.', 'Es la jugada que haría Stockfish.', 'Mejor jugada del motor en esta posición.'],
    excellent:() => ['Una jugada precisa que mantiene la posición.', 'Casi tan fuerte como la mejor jugada del motor.', 'Cerca de la primera opción del motor.'],
    good:() => ['Una jugada viable, aunque había una opción más fuerte.', 'Viable, aunque había una opción más fuerte.'],
    book:() => ['Una jugada de apertura conocida.', 'Teoría de apertura habitual.', 'Una jugada de la línea principal.', 'Posición conocida de la teoría.'],
  },
};
