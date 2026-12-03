// Engine explanations in French. See shared.js for the format.
import {cap, form, joiner, pick, sentence} from './shared.js';

const PIECE = {p:['m', 'pion'], n:['m', 'cavalier'], b:['m', 'fou'], r:['f', 'tour'], q:['f', 'dame'], k:['m', 'roi']};
const PLURAL = {p:'pions', n:'cavaliers', b:'fous', r:'tours', q:'dames'};
const SUBJECT = {you:'Vous', they:'Votre adversaire', w:'Les Blancs', b:'Les Noirs'};
const TO = {you:'vous', they:'votre adversaire', w:'les Blancs', b:'les Noirs'};
const NAME = {p:'Pion', n:'Cavalier', b:'Fou', r:'Tour', q:'Dame', k:'Roi'};

const list = joiner(' et ');
const gender = type => PIECE[type][0];
const noun = type => PIECE[type][1];
// The article with "de" or "à" folded in: "du", "au", "de la", "à la".
const ARTICLE = {'':{m:'le', f:'la'}, de:{m:'du', f:'de la'}, à:{m:'au', f:'à la'}};
// The subject's own piece: "votre", "son"/"sa" (your opponent), "leur" (les Blancs).
const POSSESSIVE = {you:'votre', other:{m:'son', f:'sa'}};
const mine = (p, g) => p === 'you' ? POSSESSIVE.you : p === 'they' ? POSSESSIVE.other[g] : 'leur';
// "votre cavalier en c6", "le cavalier en c6" (the opponent's), "son fou" (self, for a subject other than you).
function np(ref, prep = '', {self = null, undefended = false} = {}) {
  const g = gender(ref.type);
  const owner = self ? mine(self, g) : ref.poss === 'your' ? POSSESSIVE.you : null;
  const head = owner ? (prep ? prep + ' ' : '') + owner : ARTICLE[prep][g];
  const color = ref.poss === 'color' ? (ref.color === 'w' ? ' blanc' : ' noir') : '';
  return `${head} ${noun(ref.type)}${color}${undefended ? (g === 'f' ? ' non défendue' : ' non défendu') : ''}${ref.square ? ' en ' + ref.square : ''}`;
}
const the = (type, prep = '') => `${ARTICLE[prep][gender(type)]} ${noun(type)}`;
const a1 = type => `${gender(type) === 'f' ? 'une' : 'un'} ${noun(type)}`;
const NUMBER = ['', '', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit'];
const material = types => list([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  return n === 1 ? a1(type) : `${NUMBER[n] || n} ${PLURAL[type]}`;
}));
const gain = a => material(a.won) + (a.lost.length ? ' contre ' + material(a.lost) : '');
const castle = w => w === 'kingside' ? 'petit' : 'grand';
const own = (a, type, prep = '') => `${prep ? prep + ' ' : ''}${mine(a.p, gender(type))} ${noun(type)}`;
const pawn = poss => poss === 'your' ? 'votre pion' : 'le pion';
// A fact: its clause after a move and its verb phrase after a subject.
const fact = (ing, verbs, rest) => ({ing, act:a => form(a.p, typeof verbs === 'function' ? verbs(a) : verbs) + (rest ? ' ' + rest(a) : '')});
const allows = a => a.reply ? `Vous pouvez répondre ${a.link}` : `Cela permet ${a.link}`;
const lead = a => a.theirs ? `Le meilleur coup adverse était ${a.link}` : `Il valait mieux jouer ${a.link}`;
const stand = (to, winning) => to === 'you' ? (winning ? 'vous gagnez' : 'vous êtes mieux')
  : `${TO[to]} ${form(to, winning ? '|gagne|gagnent' : '|est mieux|sont mieux')}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Petit roque' : 'Grand roque';
    return NAME[type] + (capture ? ' prend ' : ' ') + to + (promotion ? ` (${noun(promotion)})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:', avec échec', double:', avec échec double', discovered:', avec échec à la découverte'})[kind],
  m:{
    // What a move does.
    win:fact(a => `en ${a.back ? 'regagnant' : 'gagnant'} ${gain(a)}`, a => a.back ? 'regagnez|regagne|regagnent' : 'gagnez|gagne|gagnent', gain),
    recapture:fact(a => `en reprenant ${np(a.named)}${a.doubled ? ' et en acceptant des pions doublés' : ''}`, 'reprenez|reprend|reprennent',
      a => `${np(a.at)}${a.doubled ? ', en acceptant des pions doublés' : ''}`),
    captureLoose:fact(a => 'en prenant ' + np(a.named, '', {undefended:true}), 'prenez|prend|prennent', a => np(a.at, '', {undefended:true})),
    captureWith:fact(a => `en prenant ${np(a.named)} avec ${a1(a.by)}`, 'prenez|prend|prennent', a => `${np(a.at)} avec ${a1(a.by)}`),
    captureDoubles:fact(a => `en prenant ${np(a.named)} : la reprise double ${a.pawns.poss === 'your' ? 'vos' : 'les'} pions`, 'prenez|prend|prennent',
      a => `${np(a.at)} : la reprise double ${a.pawns.poss === 'your' ? 'vos' : 'les'} pions`),
    capture:fact(a => 'en prenant ' + np(a.named), 'prenez|prend|prennent', a => np(a.at)),
    fork:fact(a => 'en fourchettant ' + list(a.targets.map(t => np(t))), 'fourchettez|fourchette|fourchettent', a => list(a.targets.map(t => np(t)))),
    pin:fact(a => `en clouant ${np(a.front)} sur ${np(a.back)}`, 'clouez|cloue|clouent', a => `${np(a.front)} sur ${np(a.back)}`),
    skewer:fact(a => `en enfilant ${np(a.front)} et ${np(a.back)} derrière`, 'enfilez|enfile|enfilent', a => `${np(a.front)} et ${np(a.back)} derrière`),
    trap:fact(a => 'en piégeant ' + np(a.target), 'piégez|piège|piègent', a => np(a.target)),
    discoverAlso:fact(a => `en attaquant ${np(a.also)}, avec une attaque à la découverte sur ${np(a.target)}`, 'attaquez|attaque|attaquent',
      a => `${np(a.also)}, avec une attaque à la découverte sur ${np(a.target)}`),
    discover:fact(a => 'en démasquant une attaque sur ' + np(a.target), 'démasquez|démasque|démasquent', a => 'une attaque sur ' + np(a.target)),
    mateThreat:fact(a => 'en menaçant de mat en ' + a.square, 'menacez|menace|menacent', a => 'de mat en ' + a.square),
    kick:fact(a => 'en chassant ' + np(a.target), 'chassez|chasse|chassent', a => np(a.target) + ' avec un pion'),
    attackTempo:fact(a => 'en attaquant ' + np(a.target), 'attaquez|attaque|attaquent', a => np(a.target) + ' en gagnant un temps'),
    attack:fact(a => 'en attaquant ' + np(a.target), 'attaquez|attaque|attaquent', a => np(a.target)),
    checkKing:fact(a => 'en mettant ' + np(a.king) + ' en échec', 'mettez|met|mettent', a => np(a.king) + ' en échec'),
    giveCheck:fact(a => a.kind === 'double' ? 'en donnant échec double' : 'en donnant échec à la découverte', 'donnez|donne|donnent',
      a => a.kind === 'double' ? 'échec double' : 'échec à la découverte'),
    checkmate:fact(() => 'en donnant mat', 'donnez|donne|donnent', () => 'mat'),
    // What a quiet move is for.
    castleSame:fact(a => `en faisant le ${castle(a.wing)} roque`, 'faites|fait|font', a => `le ${castle(a.wing)} roque, du même côté que ${np(a.king)} : un choix solide`),
    castleOpposite:fact(a => `en faisant le ${castle(a.wing)} roque`, 'faites|fait|font', a => `le ${castle(a.wing)} roque, à l’opposé ${np(a.king, 'de')} : les deux camps peuvent attaquer`),
    castleSafety:fact(() => 'en mettant le roi à l’abri', 'faites|fait|font', a => `le ${castle(a.wing)} roque et ${form(a.p, 'mettez|met|mettent')} ${own(a, 'k')} à l’abri`),
    challenge:fact(a => `en attaquant le pion ${a.square}`, 'attaquez|attaque|attaquent', a => `${pawn(a.poss)} ${a.square}`),
    save:fact(a => `en mettant ${the(a.type)} hors de prise`, 'sauvez|sauve|sauvent', a => `${own(a, a.type)} de l’attaque ${np(a.by, 'de')}`),
    blockPassed:fact(a => `en bloquant le pion passé en ${a.square}`, 'bloquez|bloque|bloquent', a => `${a.poss === 'your' ? 'votre' : 'le'} pion passé en ${a.square}`),
    pushPassed:{ing:() => 'en poussant le pion passé', act:a => form(a.p, 'poussez|pousse|poussent') + ` le pion passé en ${a.square}, vers la promotion`,
      line:a => a.p === 'you' ? (a.close ? 'Votre pion passé est à un pas de la promotion.' : 'Vous rapprochez votre pion passé de la promotion.')
        : a.close ? 'Le pion passé adverse est à un pas de la promotion.' : 'Votre adversaire pousse son pion passé : surveillez-le.'},
    createPassed:fact(a => `en créant un pion passé en ${a.square}`, 'créez|crée|créent', a => `un pion passé en ${a.square}`),
    doubleRooks:fact(a => `en doublant les tours sur la colonne ${a.file}`, 'doublez|double|doublent', a => `les tours sur la colonne ${a.file}`),
    seventh:fact(() => 'en gagnant la septième rangée', 'placez|place|placent', a => `${own(a, 'r')} en septième rangée, un poste fort classique`),
    openFile:fact(a => `en prenant la colonne ${a.file} ouverte`, 'placez|place|placent', a => `la tour sur la colonne ${a.file} ouverte`),
    semiOpen:fact(a => `en prenant la colonne ${a.file} semi-ouverte`, 'placez|place|placent', a => `la tour sur la colonne ${a.file} semi-ouverte, face ${np(a.facing, 'à')}`),
    outpost:fact(a => `en s’installant en ${a.square}, hors de portée des pions`, 'installez|installe|installent', a => `le cavalier en ${a.square}, où aucun pion ne peut le chasser`),
    luft:fact(() => 'en donnant de l’air au roi', 'ouvrez|ouvre|ouvrent', a => `une case de fuite en ${a.square} pour ${own(a, 'k')}`),
    keepOff:fact(a => `en interdisant ${a.square} ${np(a.piece, 'à')}`, 'interdisez|interdit|interdisent', a => `${a.square} ${np(a.piece, 'à')}`),
    connect:fact(() => 'en reliant les tours', 'reliez|relie|relient', () => 'les tours pour qu’elles se protègent'),
    defend:{ing:a => `en protégeant ${the(a.type)} en ${a.square}`,
      act:a => form(a.p, 'protégez|protège|protègent') + ` ${own(a, a.type)} en prise en ${a.square}`,
      line:a => pick([`Bien vu, vous protégez votre ${noun(a.type)} en ${a.square}.`, `Vous venez protéger votre ${noun(a.type)} en ${a.square}.`], a.k)},
    centerChallenge:fact(a => `en attaquant le pion ${a.square}`, 'gagnez|gagne|gagnent', a => `de l’espace en attaquant ${pawn(a.poss)} ${a.square}`),
    centerBacked:fact(() => 'en gagnant de l’espace au centre', 'gagnez|gagne|gagnent', a => `de l’espace au centre, soutenu par le pion ${a.square}`),
    centerBishop:fact(() => 'en occupant le centre', 'occupez|occupe|occupent', a => `le centre et ${form(a.p, 'libérez|libère|libèrent')} ${own(a, 'b')} en ${a.square}`),
    center:fact(() => 'en gagnant de l’espace au centre', 'gagnez|gagne|gagnent', () => 'de l’espace au centre'),
    support:fact(a => `en soutenant le pion ${a.square}`, 'soutenez|soutient|soutiennent', a => `${own(a, 'p')} ${a.square}`),
    chain:fact(() => 'en formant une chaîne de pions', 'formez|forme|forment', a => `une chaîne de pions avec le pion ${a.square}`),
    longDiagonal:fact(() => 'en plaçant le fou sur la grande diagonale', 'placez|place|placent', () => 'le fou sur la grande diagonale'),
    developPressure:fact(a => `en pressant ${np(a.guard)}, qui défend ${a.ward}`, 'développez|développe|développent',
      a => `${the(a.type)} en pressant ${np(a.guard)}, qui défend ${a.ward}`),
    developAttack:fact(a => `en développant avec attaque sur ${np(a.target)}`, 'développez|développe|développent', a => `${the(a.type)} en attaquant ${np(a.target)}`),
    developCastleCenter:fact(a => `en développant ${the(a.type)}`, 'développez|développe|développent',
      a => `${the(a.type)} vers ${list(a.squares)}, en préparant le roque`),
    developCastle:fact(a => `en développant ${the(a.type)} pour préparer le roque`, 'développez|développe|développent',
      a => `${the(a.type)} et ${form(a.p, 'préparez|prépare|préparent')} le ${castle(a.wing)} roque`),
    developCenter:fact(a => `en développant ${the(a.type)} vers ${list(a.squares)}`, 'développez|développe|développent',
      a => pick([`${the(a.type)} et ${form(a.p, 'contrôlez|contrôle|contrôlent')} ${list(a.squares)}`, `${the(a.type)} vers le centre en visant ${list(a.squares)}`], a.k)),
    develop:fact(a => `en développant ${the(a.type)}`, 'mettez|met|mettent', a => `${the(a.type)} en jeu`),
    pressure:fact(a => `en pressant ${np(a.guard)}, qui défend ${a.ward}`, 'pressez|presse|pressent', a => `${np(a.guard)}, qui défend ${a.ward}`),
    kingCenter:{ing:() => 'en centralisant le roi', act:a => form(a.p, 'centralisez|centralise|centralisent') + ' le roi pour la finale',
      line:a => a.p === 'you' ? 'Vous centralisez votre roi : en finale, c’est une pièce de combat.'
        : 'Votre adversaire active son roi : en finale, c’est une pièce de combat.'},
    active:{ing:a => `en activant ${the(a.type)}`, act:a => form(a.p, 'placez|place|placent') + ` ${the(a.type)} sur une case plus active`,
      line:a => a.p === 'you' ? `Votre ${noun(a.type)} est maintenant plus ${gender(a.type) === 'f' ? 'active' : 'actif'}.`
        : `${cap(the(a.type))} adverse est maintenant plus ${gender(a.type) === 'f' ? 'active' : 'actif'}.`},
    openDiagonal:fact(a => `en ouvrant une diagonale au fou ${a.square}`, 'ouvrez|ouvre|ouvrent', a => `une diagonale ${own(a, 'b', 'à')} en ${a.square}`),
    fight:fact(a => `en luttant pour ${a.square}`, 'luttez|lutte|luttent', a => `pour le contrôle de ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(null, 'perdez|perd|perdent', () => 'le droit de roquer'),
    loosen:fact(null, 'affaiblissez|affaiblit|affaiblissent', a => `les pions devant ${own(a, 'k')}`),
    undevelop:fact(null, 'ramenez|ramène|ramènent', a => `${the(a.type)} en ${a.square}, ce qui défait son développement`),
    blocksPawn:a => `${cap(the(a.type))} en ${a.square} bloque ${a.own === 'your' ? 'votre' : 'le'} pion ${a.pawn}.`,
    slipMate:fact(null, 'laissez|laisse|laissent', () => 'échapper un mat forcé'),
    hang:fact(null, 'laissez|laisse|laissent', a => `${np(a.piece, '', {self:a.p})} en prise face à ${a.link}`),
    leaveHanging:fact(null, 'laissez|laisse|laissent', a => `${np(a.piece, '', {self:a.p})} sans défense face à ${a.link}`),
    giveUp:fact(null, 'donnez|donne|donnent', a => `${the(a.type)} contre ${a1(a.captured)}${a.check ? ', avec échec' : ''}`),
    offer:fact(null, 'sacrifiez|sacrifie|sacrifient', a => `${the(a.type)} en ${a.square}${a.check ? ', avec échec' : ''}`),
    promote:fact(null, 'promouvez|promeut|promeuvent', a => `en ${noun(a.type)}`),
    mateNext:fact(null, 'matez|mate|matent', () => 'au coup suivant'),
    mateIn:fact(null, 'forcez|force|forcent', a => `le mat en ${a.n}`),
    stepOut:fact(null, 'sortez|sort|sortent', () => 'le roi de l’échec'),
    blockCheck:fact(null, 'parez|pare|parent', () => 'l’échec par une interposition'),
    prepare:fact(null, 'préparez|prépare|préparent', a => `${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Il faut d’abord parer l’échec, et ${list(a.rest.map(t => np(t)))} ${a.rest.length > 1 ? 'restent' : 'reste'} en prise.`,
    cFork:a => sentence(SUBJECT[a.p], `ne ${form(a.p, 'pouvez|peut|peuvent')} pas sauver ${a.n === 2 ? 'les deux pièces' : 'toutes les pièces'} à la fois`),
    cPinKing:a => `${cap(the(a.type))} ${gender(a.type) === 'f' ? 'clouée' : 'cloué'} ne peut pas bouger sans exposer le roi.`,
    cPin:a => `Si ${the(a.type)} bouge, ${np(a.back)} derrière est ${gender(a.back.type) === 'f' ? 'exposée' : 'exposé'}.`,
    cSkewerKing:a => `Une fois le roi écarté, ${np(a.back)} tombe.`,
    cSkewer:a => `Si ${the(a.type)} s’écarte, ${np(a.back)} derrière tombe.`,
    cTrap:a => `${cap(the(a.type))} n’a plus de case sûre.`,
    cDiscovered:a => `Le coup ${the(a.type, 'de')} a ouvert la ligne ${np(a.by, 'à')}.`,
    cLooseMoved:a => `${a.link} a placé ${the(a.type)} sur une case non défendue.`,
    cLooseLeft:a => `${a.link} a laissé ${the(a.type)} en ${a.square} sans défenseur.`,
    cDouble:() => 'Deux pièces donnent échec à la fois : seul un coup de roi peut y répondre.',
    cRevealed:a => `${cap(the(a.type))} s’est écarté${gender(a.type) === 'f' ? 'e' : ''}, et ${np(a.by)} donne maintenant échec.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], form(a.p, 'laissez|laisse|laissent') + ' filer l’avantage ; la partie est de nouveau égale'),
    swingTurn:a => `La partie bascule : maintenant, ${stand(a.to, a.winning)}.`,
    swingLevel:a => `La partie était égale ; maintenant, ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], form(a.p, 'êtes toujours mieux, mais ne gagnez plus|est toujours mieux, mais ne gagne plus|sont toujours mieux, mais ne gagnent plus')),
    swingHarder:a => a.p === 'you' ? 'Votre position devient encore plus difficile.' : a.p === 'they' ? 'La position adverse devient encore plus difficile.'
      : `La position des ${a.p === 'w' ? 'Blancs' : 'Noirs'} devient encore plus difficile.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'mat pour les Blancs' : 'mat pour les Noirs',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, qui empêche le mat.`,
    loss:a => a.to === 'you' ? `Cela vous donne une position ${a.much ? 'bien meilleure' : 'meilleure'}.`
      : `Cela donne à ${TO[a.to]} une position ${a.much ? 'bien meilleure' : 'meilleure'}.`,
    bestReply:a => a.p === 'you' ? `Votre meilleure réponse est ${a.link}.` : a.p === 'they' ? `La meilleure réponse adverse est ${a.link}.`
      : `La meilleure réponse des ${a.p === 'w' ? 'Blancs' : 'Noirs'} est ${a.link}.`,
    mated:() => 'Échec et mat. Le roi n’a aucun moyen légal de s’échapper.',
    stalemate:() => 'Pat : aucun coup légal, mais le roi n’est pas en échec.',
    allowsMate:a => `${allows(a)}, échec et mat.`,
    facingMate:a => sentence(SUBJECT[a.p], form(a.p, 'faites|fait|font') + ' toujours face à un mat forcé'),
    haveMate:a => `Vous avez maintenant un mat forcé en ${a.n}.`,
    allowsMateIn:a => `Cela permet à ${TO[a.to]} de mater en ${a.n}.`,
    missed:a => sentence(SUBJECT[a.p], `${form(a.p, 'avez manqué|a manqué|ont manqué')} ${a.link}, ${a.ing}`),
    misses:a => `Ce coup manque ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, avec promotion en ${noun(a.type)}.`,
    allowsCheck:a => `${allows(a)}, qui met ${np(a.king)} en échec.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Un meilleur coup était possible.',
    onlyMove:() => 'Seul coup légal.',
    plainRecapture:a => `Une simple reprise ${the(a.type, 'de')}.`,
    wasStronger:a => `${a.link} était plus fort, ${a.ing}.`,
    solid:a => `Solide, mais ${a.link} était plus fort, ${a.ing}.`,
    preferred:a => `Stockfish préférait de peu ${a.link}, ${a.ing}.`,
    explore:() => 'Explorer la suite proposée par le moteur.',
    waiting:() => 'En attente de l’analyse de ce coup.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Un sacrifice jugé correct par Stockfish.',
    great:a => a.p === 'you' ? 'Une réponse forte qui exploite l’erreur adverse.' : a.p === 'they' ? 'Une réponse forte qui exploite votre erreur.' : 'Une réponse forte à l’erreur précédente.',
    best:a => a.p === 'you' ? ['Vous avez trouvé le meilleur coup de Stockfish.', 'Exactement ce que Stockfish jouerait.', 'En plein dans le mille : le premier choix du moteur.', 'Premier choix de Stockfish dans cette position.']
      : a.p === 'they' ? ['Votre adversaire a trouvé le meilleur coup de Stockfish.', 'Exactement ce que Stockfish jouerait.', 'Premier choix du moteur ici.', 'Premier choix de Stockfish dans cette position.']
      : ['Premier choix de Stockfish dans cette position.', 'Exactement ce que Stockfish jouerait.', 'Meilleur coup du moteur ici.'],
    excellent:() => ['Un coup précis qui préserve la position.', 'Presque aussi fort que le meilleur coup du moteur.', 'Proche du premier choix du moteur.'],
    good:() => ['Un coup jouable, avec une meilleure option disponible.', 'Jouable, même si une meilleure option existait.'],
    book:() => ['Un coup d’ouverture bien connu.', 'Théorie d’ouverture classique.', 'Un coup de la variante principale de l’ouverture.', 'Position connue de la théorie des ouvertures.'],
  },
};
