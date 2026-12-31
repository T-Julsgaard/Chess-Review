import assert from 'node:assert/strict';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {exceptional} from '../E314-fresh-800/metrics.mjs';
import {first} from '../E315-moves-recognition/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {soften, series} from '../E313-narrow-peers/model.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';
import {contextualRating} from '../../../lib/public-scoring.js';

const ratings = ['shipped','ending','five','fiveSoft'];
const methods = ['account',...ratings,'wdlPercent','exact','percent'];
const modes = ['actual','fixed'];
const each = (keys, fn) => Object.fromEntries(keys.map(k => [k,fn(k)]));
const sum = (rows,fn) => rows.reduce((a,r) => a + fn(r),0);
const mass = rows => sum(rows,r => r.w);
const avg = (rows,fn) => rows.length ? sum(rows,r => r.w * fn(r)) / mass(rows) : null;
const size = a => ({n:a.length, weighted:mass(a), effective:a.length ? mass(a)**2 / sum(a,r => r.w**2) : 0});
const count = (rows,fn) => rows.filter(fn).length;
const pct = p => Math.max(1,Math.min(99,Math.round(p * 100)));

// Each condition uses exactly the same decisions. Only the rating used to
// identify comparable games changes. No fallback to a different method.
export function score(moves, rating, models, calibration) {
  assert(moves.length >= 10);
  const q = measures(moves), narrow = series(moves).at(-1).five;
  const shipped = contextualRating(rating,q.wdl,q.n,calibration.context.sf19.model);
  const ending = contextualRating(rating,q.ending,q.trim ? q.cut : q.n,models.ending);
  const five = contextualRating(rating,narrow,q.n,models.five);
  const peers = [shipped,ending,five];
  if (!peers.every(p => p?.adjusted)) return null;
  assert(peers.every(p => p.effectiveSides >= 20 && p.percentile > 0 && p.percentile < 1));
  return {account:display(rating), shipped:display(shipped.rating), ending:display(ending.rating),
    five:display(five.rating), fiveSoft:display(soften(rating,five.rating)),
    wdlPercent:pct(shipped.percentile), exact:five.percentile, percent:pct(five.percentile),
    minimum:Math.min(...peers.map(p => p.effectiveSides))};
}

// Pair selection has no access to the rating comparisons or sampling weights.
export function pairIndices(triple) {
  assert.equal(triple.length,3);
  const rows = triple.map(({tactics,result},i) => ({tactics,result,i}));
  const all = contrast(rows);
  const negative = r => r.tactics.missed || r.tactics.offered;
  const positive = r => r.tactics.mate && !negative(r);
  const selected = {
    all, same:all && all[0].result === all[1].result ? all : null,
    exceptional:all && exceptional(all) ? all : null,
    mate:first(rows,positive,negative),
    material:first(rows,r => !r.tactics.adverse,r => r.tactics.realized,true)
  };
  return each(Object.keys(selected),k => selected[k]?.map(r => r.i) ?? null);
}

const stratum = y => y < 800 ? 'below' : y < 1000 ? 'lower' : y < 1400 ? 'midLow' :
  y < 1800 ? 'midHigh' : y < 2000 ? 'upper' : 'high';
const available = game => modes.every(mode => game[mode] !== null);
const order = (r,mode,key) => Math.sign(r.a[mode][key] - r.b[mode][key]);
const credit = (r,mode,key) => .5 + .5 * order(r,mode,key);
const tied = (rows,mode,key) => rows.filter(r => order(r,mode,key) === 0);
function flag(scores,key) {
  if (key === 'exact') return scores.exact >= .9 ? 1 : scores.exact <= .1 ? -1 : 0;
  if (key === 'percent' || key === 'wdlPercent') return scores[key] >= 90 ? 1 : scores[key] <= 10 ? -1 : 0;
  const d = scores[key] - scores.account;
  return d >= 300 ? 1 : d <= -300 ? -1 : 0;
}
function rank(rows,mode,key) {
  const better = r => order(r,mode,key) === 1;
  const same = r => order(r,mode,key) === 0;
  const worse = r => order(r,mode,key) === -1;
  const opposite = r => flag(r.a[mode],key) === -1 || flag(r.b[mode],key) === 1;
  return {
    wins:count(rows,better), ties:count(rows,same), reversals:count(rows,worse),
    higher:avg(rows,better), tied:avg(rows,same), reversed:avg(rows,worse),
    agreement:avg(rows,r => credit(r,mode,key)), opposite:avg(rows,opposite)
  };
}
function view(rows,mode) {
  const split = key => {
    const ties = tied(rows,mode,key);
    return {...size(ties), ...rank(ties,mode,'percent')};
  };
  // Rows and columns both use [cleaner lower, tied, cleaner higher].
  // Keep the entire joint table to expose reversals in either direction.
  const matrix = Array.from({length:3},() => Array.from({length:3},() => ({n:0,weighted:0})));
  for (const r of rows) {
    const cell = matrix[1 + order(r,mode,'fiveSoft')][1 + order(r,mode,'percent')];
    cell.n++;
    cell.weighted += r.w;
  }
  return {ranks:each(methods,k => rank(rows,mode,k)), onShippedTies:split('shipped'),
    onSoftTies:split('fiveSoft'), matrix};
}

function pairs(players,key) {
  const eligible = players.filter(p => p.chosen[key]).map(p => {
    const [i,j] = p.chosen[key];
    return {w:p.w, band:p.band, a:p.games[i], b:p.games[j]};
  });
  const rows = eligible.filter(r => available(r.a) && available(r.b));
  return {rows, report:{eligible:size(eligible),supported:size(rows),
    support:avg(eligible,r => available(r.a) && available(r.b)),
    ...each(modes,mode => view(rows,mode)),
    changed:each(methods,k => avg(rows,r => order(r,'actual',k) !== order(r,'fixed',k)))}};
}

export function interval(rows,fn) {
  const strata = new Map(), point = avg(rows,fn);
  for (const r of rows) {
    if (!strata.has(r.band)) strata.set(r.band,[]);
    const a = strata.get(r.band);
    assert(!a.length || a[0].w === r.w);
    a.push(r);
  }
  if (!rows.length || [...strata.values()].some(a => a.length < 2)) return {point,lower:null,upper:null};
  const draws = new Float64Array(5000);
  let seed = 324;
  for (const a of strata.values()) {
    const values = a.map(r => r.w * fn(r));
    for (let b = 0; b < draws.length; b++) {
      let total = 0;
      for (let j = 0; j < values.length; j++) {
        seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
        total += values[Math.floor(seed / 4294967296 * values.length)];
      }
      draws[b] += total;
    }
  }
  draws.sort();
  const weight = mass(rows);
  return {point,lower:draws[125]/weight,upper:draws[4874]/weight};
}

function primary({rows,report}) {
  const ties = tied(rows,'actual','fiveSoft');
  const net = interval(ties,r => order(r,'actual','percent'));
  // Keep the very same actual ties even if fixing the account unties the display.
  const fixed = avg(ties,r => order(r,'fixed','percent'));
  const gain = interval(rows,r => credit(r,'actual','percent') - credit(r,'actual','fiveSoft'));
  const n = report.supported, t = size(ties);
  const supported = n.n >= 250 && n.effective >= 150 && t.n >= 50 && t.effective >= 30 &&
    report.support >= .95 && net.lower !== null && gain.lower !== null;
  const decision = !supported ? 'unresolved' :
    net.lower > 0 && fixed > 0 && gain.lower > -.02 ? 'follow up' : 'failed screen';
  return {decision, supported, net, fixed, gain, pairs:n, ties:t};
}

function describe(players) {
  const games = players.flatMap(p => p.games.map(game => ({game,w:p.w})));
  const scored = games.filter(r => available(r.game));
  const complete = players.filter(p => p.games.every(available));
  const sameAsAccount = mode => each(ratings,k => avg(scored,r => r.game[mode][k] === r.game[mode].account));
  const identical = mode => each([...ratings,'percent','wdlPercent'],k =>
    avg(complete,p => new Set(p.games.map(g => g[mode][k])).size === 1));
  const all = pairs(players,'all');
  const stats = {players:size(players),complete:size(complete),
    games:games.length,supportedGames:scored.length,supportedRate:avg(games,r => available(r.game)),
    ...each(modes,mode => ({
      unsupported:count(games,r => r.game[mode] === null),
      minEffective:scored.length ? Math.min(...scored.map(r => r.game[mode].minimum)) : null,
      sameAsAccount:sameAsAccount(mode), identical:identical(mode)
    })),
    all:all.report, ...each(['same','exceptional','mate','material'],k => pairs(players,k).report)};
  return {stats,all};
}

export function report(histories) {
  const players = histories.map(({y,weight,games}) => {
    assert(y > 0 && y < 2500 && Number.isFinite(weight));
    assert(weight === 0 ? y < 800 : weight >= 1 && (y >= 1000 || weight === 1));
    for (const game of games) {
      for (const mode of modes) {
        const s = game[mode];
        assert(s === null || (methods.every(k => Number.isFinite(s[k])) && s.minimum >= 20));
      }
    }
    return {w:weight || 1,band:weight ? stratum(y) : 'supplement',games,chosen:pairIndices(games)};
  });
  const general = players.filter(p => p.band !== 'supplement');
  assert(general.length);
  const slices = {under2000:general.filter(p => p.band !== 'high'),general,
    below:players.filter(p => ['below','supplement'].includes(p.band)),
    generalBelow:general.filter(p => p.band === 'below'),
    ...each(['lower','midLow','midHigh','upper','high'],k => general.filter(p => p.band === k))};
  const groups = each(Object.keys(slices),k => describe(slices[k]));
  return {primary:primary(groups.under2000.all), groups:each(Object.keys(groups),k => groups[k].stats)};
}
