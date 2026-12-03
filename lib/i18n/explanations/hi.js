// Engine explanations in Hindi. See shared.js for the format.
// Verbs end in the present habitual: "लेते हैं" for आप, "लेता है" for anyone
// else (every piece name is masculine). After a move a fact becomes a relative
// clause: "बेहतर चाल थी घोड़ा f3, जो … लेता है". Sentences end in "।".
import {joiner, pick} from './shared.js';

// Direct and oblique forms; the oblique also serves as the plural.
const NOM = {p:'प्यादा', n:'घोड़ा', b:'ऊँट', r:'हाथी', q:'वज़ीर', k:'राजा'};
const OBL = {p:'प्यादे', n:'घोड़े', b:'ऊँट', r:'हाथी', q:'वज़ीर', k:'राजा'};
const SUBJECT = {you:'आप', they:'प्रतिद्वंद्वी', w:'सफ़ेद', b:'काला'};
const WHO = {you:'आप', they:'आपका प्रतिद्वंद्वी', w:'सफ़ेद', b:'काला'};
const TO = {you:'आपको', they:'आपके प्रतिद्वंद्वी को', w:'सफ़ेद को', b:'काले को'};
const OF = {you:'आपका', they:'प्रतिद्वंद्वी का', w:'सफ़ेद का', b:'काले का'};
const OF_F = {you:'आपकी', they:'प्रतिद्वंद्वी की', w:'सफ़ेद की', b:'काले की'};
const ON = {you:'आप पर', they:'प्रतिद्वंद्वी पर', w:'सफ़ेद पर', b:'काले पर'};
const NUMBER = ['', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ'];

const join = joiner(' और ');
// "जो X लेता है और Y पर हमला करता है": one "जो" for the whole list.
const list = items => join(items.map((item, i) => i ? item.replace(/^जो /, '') : item));
// The verb for the subject: "ले" → "लेते हैं" (आप), "लेता है".
const V = (a, stem) => stem + (a.p === 'you' ? 'ते हैं' : 'ता है');
// "e4 पर आपके घोड़े", "e4 पर घोड़े" (the opponent's), "अपने ऊँट" (self, for a subject other than you).
// Oblique by default, for a following postposition.
function np(ref, {nom = false, self = null, undefended = false} = {}) {
  const owner = self ? (self === 'you' ? (nom ? 'आपका ' : 'आपके ') : (nom ? 'अपना ' : 'अपने '))
    : ref.poss === 'your' ? (nom ? 'आपका ' : 'आपके ')
    : ref.poss === 'color' ? (ref.color === 'w' ? 'सफ़ेद ' : nom ? 'काला ' : 'काले ') : '';
  return `${ref.square ? ref.square + ' पर ' : ''}${owner}${undefended ? 'असुरक्षित ' : ''}${(nom ? NOM : OBL)[ref.type]}`;
}
const own = (a, type) => (a.p === 'you' ? 'आपके ' : 'अपने ') + OBL[type];
const pawn = (poss, square) => `${square} पर ${poss === 'your' ? 'आपके ' : ''}प्यादे`;
const material = types => join([...new Set(types)].map(type => {
  const n = types.filter(t => t === type).length;
  return `${NUMBER[n]} ${n === 1 ? NOM[type] : OBL[type]}`;
}));
const castle = wing => wing === 'kingside' ? 'छोटी' : 'बड़ी';
// A fact: the verb phrase after a subject, and after a move the same as a "जो" clause.
const fact = (act, ing = act) => ({ing:a => 'जो ' + ing({...a, p:null}), act});
const allows = a => a.reply ? `आप जवाब में ${a.link} खेल सकते हैं` : `इससे ${a.link} संभव होता है`;
const lead = a => a.theirs ? `प्रतिद्वंद्वी की सबसे अच्छी चाल थी ${a.link}` : `बेहतर चाल थी ${a.link}`;
const stand = (who, winning) => who === 'you' ? (winning ? 'आप जीत रहे हैं' : 'आप बेहतर हैं') : `${WHO[who]} ${winning ? 'जीत रहा है' : 'बेहतर है'}`;

export default {
  label({piece:type, capture, to, promotion, castle:wing}) {
    if (wing) return wing === 'kingside' ? 'छोटी कैसलिंग' : 'बड़ी कैसलिंग';
    return NOM[type] + (capture ? ' x ' : ' ') + to + (promotion ? ` (${NOM[promotion]})` : '');
  },
  say:(p, act) => `${SUBJECT[p]} ${act}।`,
  list,
  check:kind => ({direct:', शह के साथ', double:', दोहरी शह के साथ', discovered:', खुली शह के साथ'})[kind],
  m:{
    // What a move does.
    win:fact(a => a.back ? `${material(a.won)} वापस ${V(a, 'जीत')}` : `${a.lost.length ? material(a.lost) + ' देकर ' : ''}${material(a.won)} ${V(a, 'जीत')}`),
    recapture:fact(a => `${a.doubled ? 'दोहरे प्यादे स्वीकार कर ' : ''}${np(a.at)} को वापस ${V(a, 'ले')}`, a => `${a.doubled ? 'दोहरे प्यादे स्वीकार कर ' : ''}${np(a.named)} को वापस ${V(a, 'ले')}`),
    captureLoose:fact(a => `${np(a.at, {undefended:true})} को ${V(a, 'ले')}`, a => `${np(a.named, {undefended:true})} को ${V(a, 'ले')}`),
    captureWith:fact(a => `${OBL[a.by]} से ${np(a.at)} को ${V(a, 'ले')}`, a => `${OBL[a.by]} से ${np(a.named)} को ${V(a, 'ले')}`),
    captureDoubles:fact(a => `${np(a.at)} को ${V(a, 'ले')}, जिससे वापसी में प्यादे दोहरे होंगे`, a => `${np(a.named)} को ${V(a, 'ले')}, जिससे वापसी में प्यादे दोहरे होंगे`),
    capture:fact(a => `${np(a.at)} को ${V(a, 'ले')}`, a => `${np(a.named)} को ${V(a, 'ले')}`),
    fork:fact(a => `${join(a.targets.map(t => np(t)))} पर एक साथ हमला ${V(a, 'कर')}`),
    pin:fact(a => `${np(a.front)} को ${np(a.back)} के आगे ${V(a, 'बाँध')}`),
    skewer:fact(a => `${np(a.front)} पर हमला ${V(a, 'कर')}, जिसके पीछे ${np(a.back, {nom:true})} है`),
    trap:fact(a => `${np(a.target)} को ${V(a, 'फँसा')}`),
    discoverAlso:fact(a => `${np(a.also)} पर हमला करते हुए ${np(a.target)} पर खुला हमला ${V(a, 'खोल')}`),
    discover:fact(a => `${np(a.target)} पर खुला हमला ${V(a, 'खोल')}`),
    mateThreat:fact(a => `${a.square} पर मात की धमकी ${V(a, 'दे')}`),
    kick:fact(a => `प्यादे से ${np(a.target)} को ${V(a, 'भगा')}`),
    attackTempo:fact(a => `टेम्पो के साथ ${np(a.target)} पर हमला ${V(a, 'कर')}`),
    attack:fact(a => `${np(a.target)} पर हमला ${V(a, 'कर')}`),
    checkKing:fact(a => `${np(a.king)} को शह ${V(a, 'दे')}`),
    giveCheck:fact(a => `${a.kind === 'double' ? 'दोहरी' : 'खुली'} शह ${V(a, 'दे')}`),
    checkmate:fact(a => `मात ${V(a, 'दे')}`),
    // What a quiet move is for.
    castleSame:fact(a => `${np(a.king)} की ओर ही ${castle(a.wing)} कैसलिंग ${V(a, 'कर')}: एक ठोस फ़ैसला`, a => `${castle(a.wing)} कैसलिंग ${V(a, 'कर')}`),
    castleOpposite:fact(a => `${np(a.king)} की उलटी ओर ${castle(a.wing)} कैसलिंग ${V(a, 'कर')}, दोनों ओर हमले की गुंजाइश`, a => `${castle(a.wing)} कैसलिंग ${V(a, 'कर')}`),
    castleSafety:fact(a => `${castle(a.wing)} कैसलिंग कर ${own(a, 'k')} को सुरक्षित ${V(a, 'कर')}`, a => `राजा को सुरक्षित ${V(a, 'कर')}`),
    challenge:fact(a => `${pawn(a.poss, a.square)} को चुनौती ${V(a, 'दे')}`, a => `${pawn('the', a.square)} को चुनौती ${V(a, 'दे')}`),
    save:fact(a => `${own(a, a.type)} को ${np(a.by)} से ${V(a, 'बचा')}`, a => `${OBL[a.type]} को हमले से ${V(a, 'बचा')}`),
    blockPassed:fact(a => `${a.square} पर ${a.poss === 'your' ? 'आपके ' : ''}पास्ड प्यादे को ${V(a, 'रोक')}`, a => `${a.square} पर पास्ड प्यादे को ${V(a, 'रोक')}`),
    pushPassed:{ing:() => 'जो पास्ड प्यादा आगे बढ़ाता है', act:a => `पास्ड प्यादे को प्रमोशन की ओर ${a.square} तक ${V(a, 'बढ़ा')}`,
      line:a => a.p === 'you' ? (a.close ? 'आपका पास्ड प्यादा प्रमोशन से बस एक कदम दूर है।' : 'आप अपने पास्ड प्यादे को प्रमोशन के क़रीब ले जाते हैं।')
        : a.close ? 'प्रतिद्वंद्वी का पास्ड प्यादा प्रमोशन से बस एक कदम दूर है।' : 'प्रतिद्वंद्वी अपना पास्ड प्यादा आगे बढ़ाता है: इस पर नज़र रखें।'},
    createPassed:fact(a => `${a.square} पर पास्ड प्यादा ${V(a, 'बना')}`),
    doubleRooks:fact(a => `${a.file}-फ़ाइल पर दोनों हाथी ${V(a, 'जमा')}`),
    seventh:fact(a => `${own(a, 'r')} को सातवीं पंक्ति पर, एक क्लासिक मज़बूत जगह, ${V(a, 'रख')}`, a => `सातवीं पंक्ति पर ${V(a, 'पहुँच')}`),
    openFile:fact(a => `हाथी को खुली ${a.file}-फ़ाइल पर ${V(a, 'रख')}`, a => `खुली ${a.file}-फ़ाइल पर कब्ज़ा ${V(a, 'कर')}`),
    semiOpen:fact(a => `हाथी को अर्ध-खुली ${a.file}-फ़ाइल पर ${np(a.facing)} के सामने ${V(a, 'रख')}`, a => `अर्ध-खुली ${a.file}-फ़ाइल पर कब्ज़ा ${V(a, 'कर')}`),
    outpost:fact(a => `घोड़े को ${a.square} पर ${V(a, 'जमा')}, जहाँ कोई प्यादा उसे नहीं भगा सकता`),
    luft:fact(a => `${own(a, 'k')} के लिए ${a.square} पर बचाव का खाना ${V(a, 'बना')}`, a => `राजा के लिए बचाव का खाना ${V(a, 'बना')}`),
    keepOff:fact(a => `${np(a.piece)} को ${a.square} से दूर ${V(a, 'रख')}`),
    connect:fact(a => `हाथियों को ${V(a, 'जोड़')} ताकि वे एक-दूसरे की रक्षा करें`, a => `हाथियों को ${V(a, 'जोड़')}`),
    defend:{ing:a => `जो ${a.square} पर ${OBL[a.type]} की रक्षा करता है`, act:a => `${a.square} पर बिना सुरक्षा के ${own(a, a.type)} की रक्षा ${V(a, 'कर')}`,
      line:a => pick([`बढ़िया: आप ${a.square} पर अपने ${OBL[a.type]} की रक्षा करते हैं।`, `आप तुरंत ${a.square} पर अपने ${OBL[a.type]} को बचाते हैं।`], a.k)},
    centerChallenge:fact(a => `जगह बनाते हुए ${pawn(a.poss, a.square)} को चुनौती ${V(a, 'दे')}`, a => `${pawn('the', a.square)} को चुनौती ${V(a, 'दे')}`),
    centerBacked:fact(a => `${a.square} के प्यादे के सहारे केंद्र में जगह ${V(a, 'बना')}`, a => `केंद्र में जगह ${V(a, 'बना')}`),
    centerBishop:fact(a => pick([`केंद्र लेकर ${a.square} पर ${own(a, 'b')} का रास्ता ${V(a, 'खोल')}`, `केंद्र पर कब्ज़ा कर ${a.square} पर ${own(a, 'b')} को आज़ाद ${V(a, 'कर')}`], a.k),
      a => `केंद्र ${V(a, 'ले')}`),
    center:fact(a => `केंद्र में जगह ${V(a, 'बना')}`),
    support:fact(a => `${a.square} पर ${own(a, 'p')} को सहारा ${V(a, 'दे')}`, a => `${a.square} के प्यादे को सहारा ${V(a, 'दे')}`),
    chain:fact(a => `${a.square} के प्यादे के साथ प्यादों की कड़ी ${V(a, 'बना')}`, a => `प्यादों की कड़ी ${V(a, 'बना')}`),
    longDiagonal:fact(a => `ऊँट को लंबे विकर्ण पर ${V(a, 'रख')}`),
    developPressure:fact(a => `${OBL[a.type]} को विकसित कर ${a.ward} की रक्षा करने वाले ${np(a.guard)} पर दबाव ${V(a, 'डाल')}`,
      a => `${a.ward} की रक्षा करने वाले ${np(a.guard)} पर दबाव ${V(a, 'डाल')}`),
    developAttack:fact(a => `${OBL[a.type]} को विकसित कर ${np(a.target)} पर हमला ${V(a, 'कर')}`, a => `विकास के साथ ${np(a.target)} पर हमला ${V(a, 'कर')}`),
    developCastleCenter:fact(a => `${OBL[a.type]} को ${join(a.squares)} की ओर विकसित कर कैसलिंग की तैयारी ${V(a, 'कर')}`, a => `${OBL[a.type]} को विकसित ${V(a, 'कर')}`),
    developCastle:fact(a => `${OBL[a.type]} को विकसित कर ${castle(a.wing)} कैसलिंग की तैयारी ${V(a, 'कर')}`, a => `कैसलिंग के लिए ${OBL[a.type]} को विकसित ${V(a, 'कर')}`),
    developCenter:fact(a => pick([`${OBL[a.type]} को विकसित कर ${join(a.squares)} पर नियंत्रण ${V(a, 'कर')}`,
      `${OBL[a.type]} को केंद्र की ओर विकसित कर ${join(a.squares)} पर नज़र ${V(a, 'रख')}`], a.k), a => `${OBL[a.type]} को ${join(a.squares)} की ओर विकसित ${V(a, 'कर')}`),
    develop:fact(a => `${OBL[a.type]} को खेल में ${V(a, 'ला')}`, a => `${OBL[a.type]} को विकसित ${V(a, 'कर')}`),
    pressure:fact(a => `${a.ward} की रक्षा करने वाले ${np(a.guard)} पर दबाव ${V(a, 'डाल')}`),
    kingCenter:{ing:() => 'जो राजा को केंद्र की ओर लाता है', act:a => `एंडगेम के लिए राजा को केंद्र की ओर ${V(a, 'ला')}`,
      line:a => a.p === 'you' ? 'आप राजा को केंद्र की ओर लाते हैं: एंडगेम में राजा भी लड़ता है।'
        : 'प्रतिद्वंद्वी अपने राजा को सक्रिय करता है: एंडगेम में राजा भी लड़ता है।'},
    active:{ing:a => `जो ${OBL[a.type]} को सक्रिय करता है`, act:a => `${OBL[a.type]} को ज़्यादा सक्रिय खाने पर ले ${a.p === 'you' ? 'जाते हैं' : 'जाता है'}`,
      line:a => `${a.p === 'you' ? 'आपका' : 'प्रतिद्वंद्वी का'} ${NOM[a.type]} अब ज़्यादा सक्रिय है।`},
    openDiagonal:fact(a => `${a.square} पर ${own(a, 'b')} के लिए विकर्ण ${V(a, 'खोल')}`, a => `${a.square} के ऊँट के लिए विकर्ण ${V(a, 'खोल')}`),
    fight:fact(a => `${a.square} के लिए ${V(a, 'लड़')}`),
    // What a weak move gave up.
    noCastle:fact(a => `कैसलिंग का अधिकार ${V(a, 'गँवा')}`),
    loosen:fact(a => `${own(a, 'k')} के आगे के प्यादों को कमज़ोर ${V(a, 'कर')}`),
    undevelop:fact(a => `विकास उलटते हुए ${OBL[a.type]} को ${a.square} पर वापस ले ${a.p === 'you' ? 'जाते हैं' : 'जाता है'}`),
    blocksPawn:a => `${a.square} पर ${NOM[a.type]} ${pawn(a.own, a.pawn)} को रोकता है।`,
    slipMate:fact(a => `मजबूर मात ${V(a, 'गँवा')}`),
    hang:fact(a => `${np(a.piece, {self:a.p})} को ${a.link} के लिए खुला ${V(a, 'छोड़')}`),
    leaveHanging:fact(a => `${np(a.piece, {self:a.p})} को ${a.link} के सामने बिना सुरक्षा के ${V(a, 'छोड़')}`),
    giveUp:fact(a => `${OBL[a.captured]} के बदले ${NOM[a.type]} ${a.check ? 'शह के साथ ' : ''}${V(a, 'दे')}`),
    offer:fact(a => `${a.square} पर ${OBL[a.type]} की बलि ${a.check ? 'शह के साथ ' : ''}${V(a, 'दे')}`),
    promote:fact(a => `प्यादे को ${NOM[a.type]} ${V(a, 'बना')}`),
    mateNext:fact(a => `अगली चाल में मात ${V(a, 'दे')}`),
    mateIn:fact(a => `${a.n} चाल में मात पक्की ${V(a, 'कर')}`),
    stepOut:fact(a => `राजा को शह से ${V(a, 'हटा')}`),
    blockCheck:fact(a => `बीच में मोहरा रखकर शह ${V(a, 'रोक')}`),
    prepare:fact(a => `${a.link} की तैयारी ${V(a, 'कर')}, ${a.ing}`),
    // Why the reply hurts.
    cForkCheck:a => `पहले शह से बचना होगा, इसलिए ${join(a.rest.map(t => np(t, {nom:true})))} असुरक्षित रह जाते हैं।`,
    cFork:a => `${SUBJECT[a.p]} ${a.n === 2 ? 'दोनों मोहरे' : 'सारे मोहरे'} एक साथ नहीं बचा ${a.p === 'you' ? 'सकते' : 'सकता'}।`,
    cPinKing:a => `बँधा हुआ ${NOM[a.type]} राजा को खुला छोड़े बिना हिल नहीं सकता।`,
    cPin:a => `अगर ${NOM[a.type]} हटता है, तो पीछे ${np(a.back, {nom:true})} खुला रह जाता है।`,
    cSkewerKing:a => `राजा के हटते ही ${np(a.back, {nom:true})} पिट सकता है।`,
    cSkewer:a => `अगर ${NOM[a.type]} हटता है, तो पीछे ${np(a.back, {nom:true})} पिट सकता है।`,
    cTrap:a => `${OBL[a.type]} के पास कोई सुरक्षित खाना नहीं बचा।`,
    cDiscovered:a => `${OBL[a.type]} के हटने से ${np(a.by)} के लिए रास्ता खुल गया।`,
    cLooseMoved:a => `${a.link} ने ${OBL[a.type]} को असुरक्षित खाने पर पहुँचा दिया।`,
    cLooseLeft:a => `${a.link} ने ${a.square} पर ${OBL[a.type]} को असुरक्षित छोड़ दिया।`,
    cDouble:() => 'दो मोहरे एक साथ शह देते हैं, इसलिए सिर्फ़ राजा की चाल ही बचाव है।',
    cRevealed:a => `${NOM[a.type]} रास्ते से हटा, अब ${np(a.by, {nom:true})} शह दे रहा है।`,
    // How the evaluation moved.
    swingSlip:a => `${SUBJECT[a.p]} बढ़त गँवा ${a.p === 'you' ? 'देते हैं' : 'देता है'}; खेल फिर बराबर है।`,
    swingTurn:a => `इससे बाज़ी पलट जाती है: अब ${stand(a.to, a.winning)}।`,
    swingLevel:a => `खेल बराबर था; अब ${stand(a.to, a.winning)}।`,
    swingStill:a => a.p === 'you' ? 'आप अब भी बेहतर हैं, पर जीत की स्थिति में नहीं।' : `${SUBJECT[a.p]} अब भी बेहतर है, पर जीत की स्थिति में नहीं।`,
    swingHarder:a => `${OF_F[a.p]} स्थिति और कठिन हो जाती है।`,
    // Whole sentences.
    mateFor:a => a.color === 'w' ? 'सफ़ेद के लिए मात' : 'काले के लिए मात',
    better:a => lead(a) + '।',
    betterWhy:a => `${lead(a)}, ${a.ing}।`,
    betterStopsMate:a => `${lead(a)}, जो मात रोकती है।`,
    loss:a => `इससे ${TO[a.to]} ${a.much ? 'कहीं ' : ''}बेहतर स्थिति मिलती है।`,
    bestReply:a => `${OF[a.p]} सबसे अच्छा जवाब है ${a.link}।`,
    mated:() => 'मात। राजा के बचने की कोई वैध चाल नहीं है।',
    stalemate:() => 'पैट: कोई वैध चाल नहीं है, लेकिन राजा शह में नहीं है।',
    allowsMate:a => `${allows(a)}, मात।`,
    facingMate:a => `${ON[a.p]} अब भी मजबूर मात का ख़तरा है।`,
    haveMate:a => `अब आपके पास ${a.n} चाल में मजबूर मात है।`,
    allowsMateIn:a => `इससे ${TO[a.to]} ${a.n} चाल में मात मिलती है।`,
    missed:a => `${SUBJECT[a.p]} ${a.link} चूक ${a.p === 'you' ? 'गए' : 'गया'}, ${a.ing}।`,
    misses:a => `इसमें ${a.link} छूट गया, ${a.ing}।`,
    allowsPromotion:a => `${allows(a)}, जो प्यादे को ${NOM[a.type]} बनाता है।`,
    allowsCheck:a => `${allows(a)}, जो ${np(a.king)} को शह देता है।`,
    allows:a => `${allows(a)}, ${a.ing}।`,
    stronger:() => 'एक ज़्यादा मज़बूत चाल उपलब्ध थी।',
    onlyMove:() => 'एकमात्र वैध चाल।',
    plainRecapture:a => `${OBL[a.type]} से सीधी वापसी।`,
    wasStronger:a => `${a.link} ज़्यादा मज़बूत था, ${a.ing}।`,
    solid:a => `ठोस, लेकिन ${a.link} ज़्यादा मज़बूत था, ${a.ing}।`,
    preferred:a => `Stockfish को ${a.link} थोड़ा ज़्यादा पसंद था, ${a.ing}।`,
    explore:() => 'इंजन की उपलब्ध अगली चालें देखें।',
    waiting:() => 'इस चाल के विश्लेषण का इंतज़ार है।',
    // Lines for moves that need no comment beyond their quality.
    brilliant:() => 'ऐसा बलिदान जिसे Stockfish सही मानता है।',
    great:a => a.p === 'you' ? 'प्रतिद्वंद्वी की गलती का फ़ायदा उठाने वाली मज़बूत चाल।' : a.p === 'they' ? 'आपकी गलती का फ़ायदा उठाने वाली मज़बूत चाल।' : 'पिछली गलती के जवाब में मज़बूत चाल।',
    best:a => a.p === 'you' ? ['आपने Stockfish की सबसे अच्छी चाल ढूँढ़ ली।', 'Stockfish भी यही चाल चलता।', 'बिल्कुल सही: इंजन की पहली पसंद।', 'इस स्थिति में Stockfish की पहली पसंद।']
      : a.p === 'they' ? ['प्रतिद्वंद्वी ने Stockfish की सबसे अच्छी चाल ढूँढ़ ली।', 'Stockfish भी यही चाल चलता।', 'यहाँ इंजन की पहली पसंद।', 'इस स्थिति में Stockfish की पहली पसंद।']
      : ['इस स्थिति में Stockfish की पहली पसंद।', 'Stockfish भी यही चाल चलता।', 'यहाँ इंजन की सबसे अच्छी चाल।'],
    excellent:() => ['सटीक चाल जो स्थिति संभाले रखती है।', 'इंजन की सबसे अच्छी चाल के लगभग बराबर।', 'इंजन की पहली पसंद के क़रीब।'],
    good:() => ['यह चाल खेलने लायक है, लेकिन बेहतर विकल्प था।', 'खेलने लायक है, हालाँकि बेहतर विकल्प था।'],
    book:() => ['ओपनिंग की जानी-मानी चाल।', 'ओपनिंग का प्रचलित सिद्धांत।', 'ओपनिंग की मुख्य लाइन की चाल।', 'यहाँ ओपनिंग का सिद्धांत जाना-पहचाना है।'],
  },
};
