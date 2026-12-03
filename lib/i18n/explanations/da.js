// Engine explanations in Danish. See shared.js for the format.
// Danish verbs do not change with the subject, so most facts have one wording;
// after a move name they become a relative clause: "Bedre var Springer f3, som …".
import {cap, joiner, pick, sentence} from './shared.js';

// Gender (c common, n neuter), the bare noun and its definite form.
const PIECE = {p:['c', 'bonde', 'bonden'], n:['c', 'springer', 'springeren'], b:['c', 'løber', 'løberen'],
  r:['n', 'tårn', 'tårnet'], q:['c', 'dronning', 'dronningen'], k:['c', 'konge', 'kongen']};
const PLURAL = {p:'bønder', n:'springere', b:'løbere', r:'tårne', q:'dronninger'};
const SUBJECT = {you:'Du', they:'Modstanderen', w:'Hvid', b:'Sort'};
const TO = {you:'dig', they:'din modstander', w:'hvid', b:'sort'};
const NAME = {p:'Bonde', n:'Springer', b:'Løber', r:'Tårn', q:'Dronning', k:'Konge'};

const join = joiner(' og ');
// "som slår tårnet og angriber springeren": one "som" for the whole list.
const list = items => join(items.map((item, i) => i ? item.replace(/^som /, '') : item));
const neuter = type => PIECE[type][0] === 'n';
const noun = type => PIECE[type][1];
const the = type => PIECE[type][2];
// "din springer på c6", "springeren på c6" (the opponent's), "sin løber" (self, for a subject other than you).
function np(ref, {self = null, undefended = false} = {}) {
  const n = neuter(ref.type);
  const owner = self ? (self === 'you' ? (n ? 'dit' : 'din') : (n ? 'sit' : 'sin')) : ref.poss === 'your' ? (n ? 'dit' : 'din') : null;
  const color = ref.poss === 'color' ? (ref.color === 'w' ? 'hvide' : 'sorte') : null;
  let text;
  if (owner) text = `${owner}${undefended ? ' udækkede' : ''} ${noun(ref.type)}`;
  else if (undefended || color) text = `${n ? 'det' : 'den'} ${undefended ? 'udækkede' : color} ${noun(ref.type)}`;
  else text = the(ref.type);
  return text + (ref.square ? ' på ' + ref.square : '');
}
const own = (a, type) => np({type, poss:'your'}, {self:a.p});
const a1 = type => `${neuter(type) ? 'et' : 'en'} ${noun(type)}`;
const NUMBER = ['', '', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte'];
const material = types => list([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  return n === 1 ? a1(type) : `${NUMBER[n] || n} ${PLURAL[type]}`;
}));
const gain = a => material(a.won) + (a.lost.length ? ' for ' + material(a.lost) : '');
const castle = w => w === 'kingside' ? 'kort' : 'langt';
const pawn = poss => poss === 'your' ? 'din bonde' : 'bonden';
// A fact: after a move it is a relative clause, after a subject the same verb phrase.
const fact = (act, ing) => ({ing:a => 'som ' + (ing || act)(a), act});
const allows = a => a.reply ? `Du kan svare ${a.link}` : `Det tillader ${a.link}`;
const lead = a => a.theirs ? `Modstanderens bedste træk var ${a.link}` : `Bedre var ${a.link}`;
// Danish puts the verb second: "Nu vinder du", "Nu står hvid bedst".
const stand = (to, winning) => `${winning ? 'vinder' : 'står'} ${to === 'you' ? 'du' : TO[to]}${winning ? '' : ' bedst'}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'Kort rokade' : 'Lang rokade';
    return NAME[type] + (capture ? ' slår ' : ' ') + to + (promotion ? ` (${noun(promotion)})` : '');
  },
  say:(p, act) => sentence(SUBJECT[p], act),
  list,
  check:kind => ({direct:' med skak', double:' med dobbeltskak', discovered:' med afdækkerskak'})[kind],
  m:{
    // What a move does.
    win:fact(a => `vinder ${gain(a)}${a.back ? ' tilbage' : ''}`),
    recapture:fact(a => `slår ${np(a.at)} tilbage${a.doubled ? ' og accepterer dobbeltbønder' : ''}`, a => `slår ${np(a.named)} tilbage${a.doubled ? ' og accepterer dobbeltbønder' : ''}`),
    captureLoose:fact(a => 'slår ' + np(a.at, {undefended:true}), a => 'slår ' + np(a.named, {undefended:true})),
    captureWith:fact(a => `slår ${np(a.at)} med ${a1(a.by)}`, a => `slår ${np(a.named)} med ${a1(a.by)}`),
    captureDoubles:fact(a => `slår ${np(a.at)}, så tilbageslaget giver dobbeltbønder`, a => `slår ${np(a.named)}, så tilbageslaget giver dobbeltbønder`),
    capture:fact(a => 'slår ' + np(a.at), a => 'slår ' + np(a.named)),
    fork:fact(a => 'gafler ' + list(a.targets.map(t => np(t)))),
    pin:fact(a => `binder ${np(a.front)} til ${np(a.back)}`),
    skewer:fact(a => `spidder ${np(a.front)} og ${np(a.back)} bagved`),
    trap:fact(a => 'fanger ' + np(a.target)),
    discoverAlso:fact(a => `angriber ${np(a.also)} med et afdækkerangreb på ${np(a.target)}`),
    discover:fact(a => 'åbner et afdækkerangreb på ' + np(a.target)),
    mateThreat:fact(a => 'truer mat på ' + a.square),
    kick:fact(a => `jager ${np(a.target)} væk med en bonde`),
    attackTempo:fact(a => `angriber ${np(a.target)} med tempo`),
    attack:fact(a => 'angriber ' + np(a.target)),
    checkKing:fact(a => `sætter ${np(a.king)} i skak`),
    giveCheck:fact(a => a.kind === 'double' ? 'giver dobbeltskak' : 'giver afdækkerskak'),
    checkmate:fact(() => 'sætter mat'),
    // What a quiet move is for.
    castleSame:fact(a => `rokerer ${castle(a.wing)} til samme side som ${np(a.king)}: et solidt valg`, a => `rokerer ${castle(a.wing)}`),
    castleOpposite:fact(a => `rokerer ${castle(a.wing)}, modsat ${np(a.king)}, så begge kan angribe`, a => `rokerer ${castle(a.wing)}`),
    castleSafety:fact(a => `rokerer ${castle(a.wing)} og bringer ${own(a, 'k')} i sikkerhed`, () => 'bringer kongen i sikkerhed'),
    challenge:fact(a => `udfordrer ${pawn(a.poss)} på ${a.square}`, a => `udfordrer bonden på ${a.square}`),
    save:fact(a => `redder ${own(a, a.type)} fra ${np(a.by)}`, a => `flytter ${the(a.type)} ud af angrebet`),
    blockPassed:fact(a => `blokerer ${a.poss === 'your' ? 'din' : 'den'} fribonde på ${a.square}`, a => `blokerer fribonden på ${a.square}`),
    pushPassed:{ing:() => 'som skubber fribonden frem', act:a => `skubber fribonden mod forvandling på ${a.square}`,
      line:a => a.p === 'you' ? (a.close ? 'Din fribonde er ét skridt fra forvandling.' : 'Du skubber din fribonde tættere på forvandling.')
        : a.close ? 'Modstanderens fribonde er ét skridt fra forvandling.' : 'Modstanderen skubber sin fribonde frem: hold øje med den.'},
    createPassed:fact(a => `skaber en fribonde på ${a.square}`),
    doubleRooks:fact(a => `fordobler tårnene på ${a.file}-linjen`),
    seventh:fact(a => `sætter ${own(a, 'r')} på syvende række, et klassisk stærkt felt`, () => 'når syvende række'),
    openFile:fact(a => `sætter tårnet på den åbne ${a.file}-linje`, a => `tager den åbne ${a.file}-linje`),
    semiOpen:fact(a => `sætter tårnet på den halvåbne ${a.file}-linje over for ${np(a.facing)}`, a => `tager den halvåbne ${a.file}-linje`),
    outpost:fact(a => `placerer springeren på ${a.square}, hvor ingen bonde kan jage den`),
    luft:fact(a => `giver ${own(a, 'k')} et flugtfelt på ${a.square}`, () => 'laver et flugtfelt til kongen'),
    keepOff:fact(a => `holder ${np(a.piece)} væk fra ${a.square}`),
    connect:fact(() => 'forbinder tårnene, så de dækker hinanden'),
    defend:{ing:a => `som dækker ${the(a.type)} på ${a.square}`, act:a => `dækker ${own(a, a.type)} på ${a.square}, som hang`,
      line:a => {const mine = `${neuter(a.type) ? 'dit' : 'din'} ${noun(a.type)} på ${a.square}`;
        return pick([`Godt, at du dækker ${mine}.`, `Du træder til og dækker ${mine}.`], a.k);}},
    centerChallenge:fact(a => `tager plads og udfordrer ${pawn(a.poss)} på ${a.square}`, a => `udfordrer bonden på ${a.square}`),
    centerBacked:fact(a => `tager plads i centrum, støttet af bonden på ${a.square}`, () => 'tager plads i centrum'),
    centerBishop:fact(a => pick([`tager centrum og frigør ${own(a, 'b')} på ${a.square}`, `griber centrum og frigør ${own(a, 'b')} på ${a.square}`], a.k), () => 'tager centrum'),
    center:fact(() => 'tager plads i centrum'),
    support:fact(a => `støtter ${own(a, 'p')} på ${a.square}`, a => `støtter bonden på ${a.square}`),
    chain:fact(a => `bygger en bondekæde med bonden på ${a.square}`, () => 'bygger en bondekæde'),
    longDiagonal:fact(() => 'sætter løberen på den lange diagonal'),
    developPressure:fact(a => `udvikler ${the(a.type)} og presser ${np(a.guard)}, som dækker ${a.ward}`, a => `presser ${np(a.guard)}, som dækker ${a.ward}`),
    developAttack:fact(a => `udvikler ${the(a.type)} og angriber ${np(a.target)}`, a => `udvikler med angreb på ${np(a.target)}`),
    developCastleCenter:fact(a => `udvikler ${the(a.type)} mod ${list(a.squares)} og gør klar til rokade`, a => `udvikler ${the(a.type)}`),
    developCastle:fact(a => `udvikler ${the(a.type)} og forbereder ${a.wing === 'kingside' ? 'kort' : 'lang'} rokade`, a => `udvikler ${the(a.type)} til rokaden`),
    developCenter:fact(a => pick([`udvikler ${the(a.type)} og kontrollerer ${list(a.squares)}`, `udvikler ${the(a.type)} mod centrum og sigter på ${list(a.squares)}`], a.k),
      a => `udvikler ${the(a.type)} mod ${list(a.squares)}`),
    develop:fact(a => `bringer ${the(a.type)} i spil`, a => `udvikler ${the(a.type)}`),
    pressure:fact(a => `presser ${np(a.guard)}, som dækker ${a.ward}`),
    kingCenter:{ing:() => 'som fører kongen mod centrum', act:() => 'fører kongen mod centrum til slutspillet',
      line:a => a.p === 'you' ? 'Du fører kongen mod centrum: I slutspillet er den en kampbrik.'
        : 'Modstanderen aktiverer sin konge: I slutspillet er den en kampbrik.'},
    active:{ing:a => `som aktiverer ${the(a.type)}`, act:a => `sætter ${the(a.type)} på et mere aktivt felt`,
      line:a => a.p === 'you' ? `${cap(np({type:a.type, poss:'your'}))} står nu mere aktivt.` : `Modstanderens ${noun(a.type)} står nu mere aktivt.`},
    openDiagonal:fact(a => `åbner en diagonal for ${own(a, 'b')} på ${a.square}`, a => `åbner en diagonal for løberen på ${a.square}`),
    fight:fact(a => `kæmper om ${a.square}`),
    // What a weak move gave up.
    noCastle:fact(() => 'opgiver retten til at rokere'),
    loosen:fact(a => `svækker bønderne foran ${own(a, 'k')}`),
    undevelop:fact(a => `trækker ${the(a.type)} tilbage til ${a.square} og ophæver udviklingen`),
    blocksPawn:a => `${cap(the(a.type))} på ${a.square} blokerer ${pawn(a.own)} på ${a.pawn}.`,
    slipMate:fact(() => 'lader en tvungen mat slippe'),
    hang:fact(a => `lader ${np(a.piece, {self:a.p})} hænge til ${a.link}`),
    leaveHanging:fact(a => `efterlader ${np(a.piece, {self:a.p})} udækket mod ${a.link}`),
    giveUp:fact(a => `giver ${the(a.type)} for ${a1(a.captured)}${a.check ? ' med skak' : ''}`),
    offer:fact(a => `ofrer ${the(a.type)} på ${a.square}${a.check ? ' med skak' : ''}`),
    promote:fact(a => `forvandler til ${a1(a.type)}`),
    mateNext:fact(() => 'sætter mat i næste træk'),
    mateIn:fact(a => `tvinger mat i ${a.n}`),
    stepOut:fact(() => 'går ud af skakken med kongen'),
    blockCheck:fact(() => 'dækker skakken'),
    prepare:fact(a => `forbereder ${a.link}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `Skakken skal pareres først, så ${list(a.rest.map(t => np(t)))} står uden dækning.`,
    cFork:a => sentence(SUBJECT[a.p], `kan ikke redde ${a.n === 2 ? 'begge brikker' : 'alle brikkerne'} på én gang`),
    cPinKing:a => `${cap(neuter(a.type) ? 'det' : 'den')} bundne ${noun(a.type)} kan ikke flytte uden at blotte kongen.`,
    cPin:a => `Flytter ${the(a.type)}, står ${np(a.back)} bagved blottet.`,
    cSkewerKing:a => `Når kongen træder til side, kan ${np(a.back)} slås.`,
    cSkewer:a => `Flytter ${the(a.type)} væk, kan ${np(a.back)} bagved slås.`,
    cTrap:a => `${cap(the(a.type))} har intet sikkert felt tilbage.`,
    cDiscovered:a => `Trækket med ${the(a.type)} åbnede linjen for ${np(a.by)}.`,
    cLooseMoved:a => `${a.link} flyttede ${the(a.type)} til et felt, hvor intet dækkede.`,
    cLooseLeft:a => `${a.link} efterlod ${the(a.type)} på ${a.square} uden dækning.`,
    cDouble:() => 'To brikker giver skak på én gang, så kun et kongetræk kan svare.',
    cRevealed:a => `${cap(the(a.type))} flyttede af vejen, så nu giver ${np(a.by)} skak.`,
    // How the evaluation moved.
    swingSlip:a => sentence(SUBJECT[a.p], 'lader fordelen glide; partiet er lige igen'),
    swingTurn:a => `Det vender partiet: Nu ${stand(a.to, a.winning)}.`,
    swingLevel:a => `Partiet var lige; nu ${stand(a.to, a.winning)}.`,
    swingStill:a => sentence(SUBJECT[a.p], 'står stadig bedst, men vinder ikke længere'),
    swingHarder:a => a.p === 'you' ? 'Din stilling bliver endnu sværere.' : a.p === 'they' ? 'Modstanderens stilling bliver endnu sværere.'
      : `${a.p === 'w' ? 'Hvids' : 'Sorts'} stilling bliver endnu sværere.`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'mat til hvid' : 'mat til sort',
    better:a => lead(a) + '.',
    betterWhy:a => `${lead(a)}, ${a.ing}.`,
    betterStopsMate:a => `${lead(a)}, som afværger mat.`,
    loss:a => `Det giver ${TO[a.to]} en ${a.much ? 'meget bedre' : 'bedre'} stilling.`,
    bestReply:a => a.p === 'you' ? `Dit bedste svar er ${a.link}.` : `${a.p === 'they' ? 'Modstanderens' : a.p === 'w' ? 'Hvids' : 'Sorts'} bedste svar er ${a.link}.`,
    mated:() => 'Skakmat. Kongen kan ikke slippe væk med et lovligt træk.',
    stalemate:() => 'Pat: Der er ingen lovlige træk, og kongen står ikke i skak.',
    allowsMate:a => `${allows(a)}, skakmat.`,
    facingMate:a => sentence(SUBJECT[a.p], 'står stadig over for tvungen mat'),
    haveMate:a => `Du har nu tvungen mat i ${a.n}.`,
    allowsMateIn:a => `Det giver ${TO[a.to]} mat i ${a.n}.`,
    missed:a => sentence(SUBJECT[a.p], `overså ${a.link}, ${a.ing}`),
    misses:a => `Det overser ${a.link}, ${a.ing}.`,
    allowsPromotion:a => `${allows(a)}, som forvandler til ${a1(a.type)}.`,
    allowsCheck:a => `${allows(a)}, som sætter ${np(a.king)} i skak.`,
    allows:a => `${allows(a)}, ${a.ing}.`,
    stronger:() => 'Der fandtes et stærkere træk.',
    onlyMove:() => 'Det eneste lovlige træk.',
    plainRecapture:a => `Et enkelt tilbageslag af ${the(a.type)}.`,
    wasStronger:a => `Stærkere var ${a.link}, ${a.ing}.`,
    solid:a => `Solidt, men stærkere var ${a.link}, ${a.ing}.`,
    preferred:a => `Stockfish foretrak en anelse ${a.link}, ${a.ing}.`,
    explore:() => 'Udforsk motorens fortsættelse.',
    waiting:() => 'Venter på analyse af trækket.',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'Et offer, som Stockfish vurderer som korrekt.',
    great:a => a.p === 'you' ? 'Et stærkt svar, der udnytter modstanderens fejl.' : a.p === 'they' ? 'Et stærkt svar, der udnytter din fejl.' : 'Et stærkt svar på den foregående fejl.',
    best:a => a.p === 'you' ? ['Du fandt Stockfishs bedste træk.', 'Præcis det træk, Stockfish ville spille.', 'Lige i øjet: motorens førstevalg.', 'Stockfishs førstevalg i stillingen.']
      : a.p === 'they' ? ['Modstanderen fandt Stockfishs bedste træk.', 'Præcis det træk, Stockfish ville spille.', 'Motorens førstevalg her.', 'Stockfishs førstevalg i stillingen.']
      : ['Stockfishs førstevalg i stillingen.', 'Præcis det træk, Stockfish ville spille.', 'Motorens bedste træk her.'],
    excellent:() => ['Et præcist træk, der holder stillingen på rette spor.', 'Næsten lige så stærkt som motorens bedste træk.', 'Tæt på motorens førstevalg.'],
    good:() => ['Spilbart, selv om der findes et stærkere træk.', 'Spilbart, selv om der var et stærkere træk.'],
    book:() => ['Et velkendt åbningstræk.', 'Standard åbningsteori.', 'Et træk fra åbningens hovedvariant.', 'Kendt åbningsteori i denne stilling.'],
  },
};
