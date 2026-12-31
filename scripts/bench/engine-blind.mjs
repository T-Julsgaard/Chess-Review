// Standalone offline research helper. Only the coordinator receives the key.
import {randomBytes, randomInt} from 'node:crypto';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {Chess} from '../../lib/chess.js';

const template = new URL('./engine-blind.template.html',import.meta.url);
const idOK = id=>typeof id==='string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id);
const tokenOK = token=>typeof token==='string' && /^[0-9a-f]{32}$/.test(token);
function check(ok,message) {
  if (!ok) throw Error(message);
}
function exact(obj,keys) {
  return obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===keys.split(' ').length && keys.split(' ').every(k=>Object.hasOwn(obj,k));
}
function line(game) {
  check(exact(game,'side moves') && ['w','b'].includes(game.side),'Invalid side or extra metadata');
  const {side,moves} = game;
  check(Array.isArray(moves) && moves.length>=1 && moves.length<=512,'Invalid line length');
  const board = new Chess();
  const frames = [[board.fen().split(' ')[0],'','','']];
  const eligible = [];
  for (const move of moves) {
    check(typeof move==='string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move),'Invalid UCI move');
    if (board.turn()===side && board.moves().length>1) eligible.push(frames.length);
    let played;
    try { played = board.move(move); } catch { throw Error('Illegal move in packet'); }
    check(played.lan===move,'Noncanonical UCI');
    check(!board.isGameOver(),'Cut the line before mate, stalemate or a detectable draw');
    frames.push([board.fen().split(' ')[0],played.san,played.from,played.to]);
  }
  check(eligible.length,'Include at least one nonforced focal decision');
  return {side,frames,eligible};
}

function shuffle(items) {
  const out = items.slice();
  for (let i=out.length-1;i>0;i--) {
    const j = randomInt(i+1);
    [out[i],out[j]] = [out[j],out[i]];
  }
  return out;
}

// Also embedded verbatim in the offline reviewer page for checkpoint validation.
function validateResponse(data, assignment, partial=false) {
  const exact = (obj,keys)=>obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===keys.split(' ').length && keys.split(' ').every(k=>Object.hasOwn(obj,k));
  const require = ok=>{ if (!ok) throw Error('Invalid or incomplete response, or wrong assignment'); };
  require(exact(data,'version token level independent answers') && data.version===1 &&
    data.token===assignment.token && ['experienced','practice'].includes(data.level) &&
    typeof data.independent==='boolean' && Array.isArray(data.answers) &&
    data.answers.length<=assignment.pairs.length && (partial || data.answers.length===assignment.pairs.length));
  for (const [i,vote] of data.answers.entries()) {
    require(exact(vote,'cleaner a b aPly bPly recognized') && typeof vote.recognized==='boolean');
    require(['a','b','tie','insufficient'].includes(vote.cleaner));
    for (const key of ['a','b']) {
      require(['good','ordinary','bad','insufficient'].includes(vote[key]));
      const ply = vote[key+'Ply'];
      if (['good','bad'].includes(vote[key])) require(assignment.pairs[i][key].eligible.includes(ply));
      else require(ply===null);
    }
    if (vote.recognized) require([vote.a,vote.b,vote.cleaner].every(x=>x==='insufficient'));
  }
}

export function prepare(packet,directory,count) {
  check(Number.isInteger(count) && count>=2 && count<=24,'Use 2 to 24 reviewer slots');
  check(exact(packet,'version batch pairs') && packet.version===1 && idOK(packet.batch) &&
    Array.isArray(packet.pairs) && packet.pairs.length>=1 && packet.pairs.length<=500,'Invalid packet');
  const seen = new Set();
  const rows = packet.pairs.map(pair=>{
    check(exact(pair,'id a b') && idOK(pair.id) && !seen.has(pair.id),'Invalid or duplicate pair ID');
    seen.add(pair.id);
    const a = line(pair.a), b = line(pair.b);
    check(a.eligible.length===b.eligible.length,'Unequal nonforced focal decisions');
    check(a.side!==b.side || pair.a.moves.join(' ')!==pair.b.moves.join(' '),'Duplicate pair members');
    return {id:pair.id,a,b};
  });

  // Independent random order per reviewer. Complementary blocks give each
  // reviewer and each pair a left/right imbalance of at most one.
  const indexes = Array.from({length:count},(_,i)=>i);
  const plans = indexes.map(()=>[]);
  let left;
  for (const [index,row] of shuffle(rows).entries()) {
    if (index%2===0) left = new Set(shuffle(indexes).slice(0,Math.floor(count/2)+(count%2)*randomInt(2)));
    for (const slot of indexes) {
      const swap = left.has(slot)!==(index%2===0);
      plans[slot].push({id:row.id,swap,a:swap?row.b:row.a,b:swap?row.a:row.b});
    }
  }
  const html = readFileSync(template,'utf8');
  const assignments = plans.map(plan=>({token:randomBytes(16).toString('hex'),pairs:shuffle(plan)}));
  const key = {version:1,batch:packet.batch,ids:rows.map(r=>r.id),
    reviewers:assignments.map(({token,pairs})=>({token,pairs:pairs.map(({id,swap,a,b})=>
      ({id,swap,a:{eligible:a.eligible},b:{eligible:b.eligible}}))}))};
  mkdirSync(directory,{mode:0o700});
  const save = (name,content)=>writeFileSync(join(directory,name),content,{flag:'wx',mode:0o600});
  save('private-key.json',JSON.stringify(key));
  for (const [i,{token,pairs}] of assignments.entries()) {
    const publicData = {token,pairs:pairs.map(({a,b})=>({a,b}))};
    const output = html.replace('/*VALIDATE*/',()=>validateResponse.toString())
      .replace('/*ASSIGNMENT*/null',()=>JSON.stringify(publicData).replaceAll('<','\\u003c'));
    save('reviewer-'+String(i+1).padStart(2,'0')+'.html',output);
  }
}

function validateKey(key) {
  check(exact(key,'version batch ids reviewers') && key.version===1 && idOK(key.batch) &&
    Array.isArray(key.ids) && key.ids.length>=1 && key.ids.length<=500 && key.ids.every(idOK) &&
    new Set(key.ids).size===key.ids.length && Array.isArray(key.reviewers) &&
    key.reviewers.length>=2 && key.reviewers.length<=24,'Invalid key');
  const tokens = new Set(), ids = new Set(key.ids);
  const consistency = new Map(), swaps = new Map(key.ids.map(id=>[id,0]));
  for (const reviewer of key.reviewers) {
    check(exact(reviewer,'token pairs') && tokenOK(reviewer.token) && !tokens.has(reviewer.token) &&
      Array.isArray(reviewer.pairs) && reviewer.pairs.length===ids.size,'Invalid assignment');
    tokens.add(reviewer.token);
    check(Math.abs(reviewer.pairs.filter(row=>row?.swap).length*2-ids.size)<=1,'Unbalanced reviewer order');
    const seen = new Set();
    for (const row of reviewer.pairs) {
      check(exact(row,'id swap a b') && ids.has(row.id) && !seen.has(row.id) &&
        typeof row.swap==='boolean','Invalid order key');
      seen.add(row.id);
      for (const choice of [row.a,row.b]) {
        check(exact(choice,'eligible') && Array.isArray(choice.eligible) && choice.eligible.length>0 &&
          choice.eligible.every(n=>Number.isInteger(n) && n>=1 && n<=512),'Invalid decision list');
      }
      const signature = JSON.stringify(row.swap?[row.b.eligible,row.a.eligible]:[row.a.eligible,row.b.eligible]);
      check(!consistency.has(row.id) || consistency.get(row.id)===signature,'Inconsistent assignment key');
      consistency.set(row.id,signature);
      swaps.set(row.id,swaps.get(row.id)+Number(row.swap));
    }
  }
  check([...swaps.values()].every(n=>Math.abs(n*2-key.reviewers.length)<=1),'Unbalanced pair order');
}

function canonical(row,vote,reviewer) {
  const a = row.swap?'b':'a', b = row.swap?'a':'b';
  return {reviewer,shownFirst:a,
    cleaner:vote.cleaner==='a'?a:vote.cleaner==='b'?b:vote.cleaner,
    a:vote[a],b:vote[b],aPly:vote[a+'Ply'],bPly:vote[b+'Ply']};
}

function consensus(ratings,field) {
  const labels = ratings.map(r=>r[field]);
  for (const label of new Set(labels)) {
    const supporting = ratings.filter(r=>r[field]===label);
    if (supporting.length>labels.length/2 && new Set(supporting.map(r=>r.shownFirst)).size===2) return label;
  }
  return 'unresolved';
}

const ratio = (a,b)=>b?a/b:null;
function agreement(comparisons) {
  const n = comparisons.length;
  const count = test=>comparisons.filter(test).length;
  const matches = count(([a,b])=>a===b);
  const retained = comparisons.filter(([a,b])=>a!=='insufficient' && b!=='insufficient');
  const atLevel = label=>{
    const yes = retained.filter(([a,b])=>a===label && b===label).length;
    const mixed = retained.filter(([a,b])=>(a===label)!==(b===label)).length;
    return {both:yes,one:mixed,positiveAgreement:ratio(2*yes,2*yes+mixed)};
  };
  return {comparisons:n,matches,exact:ratio(matches,n),bothJudged:retained.length,
    judgedExact:ratio(retained.filter(([a,b])=>a===b).length,retained.length),
    ...(!comparisons.some(([,,field])=>field==='cleaner') && n?{good:atLevel('good'),bad:atLevel('bad')}:{})};
}

// Unweighted nominal Cohen kappa per dyad, including insufficient as a category.
function dyad(items) {
  const categories = new Set(items.flatMap(([a,b])=>[a,b]));
  const n = items.length, observed = agreement(items);
  let expected = 0;
  for (const label of categories) {
    expected += items.filter(([a])=>a===label).length * items.filter(([,b])=>b===label).length;
  }
  return {...observed,kappa:ratio(observed.matches*n-expected,n*n-expected)};
}

function reliability(pairs) {
  const cleaner = [], exceptional = [], dyads = new Map();
  for (const {ratings} of pairs) {
    for (const [i,r] of ratings.entries()) {
      for (const s of ratings.slice(i+1)) {
        const ids = [r.reviewer,s.reviewer];
        const key = ids.join(',');
        if (!dyads.has(key)) dyads.set(key,{ids,cleaner:[],exceptional:[]});
        for (const field of ['cleaner','a','b']) {
          const item = [r[field],s[field],field,r.shownFirst===s.shownFirst];
          (field==='cleaner'?cleaner:exceptional).push(item);
          dyads.get(key)[field==='cleaner'?'cleaner':'exceptional'].push(item);
        }
      }
    }
  }
  const summary = rows=>({...agreement(rows),sameOrder:agreement(rows.filter(x=>x[3])),
    oppositeOrder:agreement(rows.filter(x=>!x[3]))});
  return {cleaner:summary(cleaner),exceptional:summary(exceptional),
    dyads:[...dyads.values()].map(d=>({reviewers:d.ids,cleaner:dyad(d.cleaner),exceptional:dyad(d.exceptional)}))};
}

function overview(pairs) {
  const tally = (labels,names)=>Object.fromEntries(names.map(name=>[name,labels.filter(l=>l===name).length]));
  return {
    pairs:pairs.length,
    noEligibleVotes:pairs.filter(p=>p.ratings.length===0).length,
    bothOrders:pairs.filter(p=>new Set(p.ratings.map(r=>r.shownFirst)).size===2).length,
    cleaner:tally(pairs.map(p=>p.consensus.cleaner),['a','b','tie','insufficient','unresolved']),
    exceptional:tally(pairs.flatMap(p=>[p.consensus.a,p.consensus.b]),
      ['good','ordinary','bad','insufficient','unresolved'])
  };
}

export function score(key,responses) {
  validateKey(key);
  check(Array.isArray(responses) && responses.length>0,'Supply completed responses');
  const received = new Map();
  for (const data of responses) {
    const slot = key.reviewers.findIndex(x=>x.token===data?.token);
    check(slot>=0 && !received.has(slot),'Unknown or duplicate assignment');
    validateResponse(data,key.reviewers[slot]);
    received.set(slot,data);
  }
  const votes = new Map(key.ids.map(id=>[id,[]]));
  const reviewers = [];
  for (const [slot,assignment] of key.reviewers.entries()) {
    if (!received.has(slot)) continue;
    const data = received.get(slot);
    const eligible = data.level==='experienced' && data.independent;
    const usable = data.answers.filter(v=>!v.recognized);
    const picked = side=>usable.filter(v=>v.cleaner===side).length;
    reviewers.push({reviewer:slot+1,eligible,recognized:data.answers.length-usable.length,
      pickedLeft:picked('a'),pickedRight:picked('b'),insufficient: picked('insufficient'),ties:picked('tie')});
    if (eligible) {
      for (const [i,row] of assignment.pairs.entries()) {
        const vote = data.answers[i];
        if (!vote.recognized) votes.get(row.id).push(canonical(row,vote,slot+1));
      }
    }
  }
  const pairs = [...votes].map(([id,ratings])=>({id,ratings,
    consensus:Object.fromEntries(['cleaner','a','b'].map(k=>[k,consensus(ratings,k)]))}));
  const qualified = reviewers.filter(r=>r.eligible).length;
  return {version:1,batch:key.batch,invited:key.reviewers.length,received:received.size,qualified,
    practice:received.size-qualified,overview:overview(pairs),reviewers,agreement:reliability(pairs),pairs};
}

if (import.meta.main) {
  try {
    const [mode,source,...args] = process.argv.slice(2);
    const read = file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
    if (mode==='prepare' && args.length===2) {
      prepare(read(source),args[0],Number(args[1]));
      console.log('Prepared local pages. Keep the key and input packet private.');
    } else if (mode==='score' && args.length) console.log(JSON.stringify(score(read(source),args.map(read)),null,2));
    else throw Error('Usage: prepare packet.json new-directory reviewer-count | score private-key.json response.json [...]');
  } catch (error) {
    console.error(error instanceof SyntaxError?'Invalid JSON':error.code || error.message);
    process.exitCode = 1;
  }
}
