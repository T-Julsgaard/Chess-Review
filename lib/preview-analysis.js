import {Chess} from './chess.js';
import {Engine} from '../engine/uci.js';
import {publicMoveQuality, publicGameAccuracy} from './public-scoring.js';
import {BUTTON_PREVIEW_VERSION} from './button-preview.js';
import {gameInsights} from './button-insights.js';
import {clockStatistics} from './game-statistics.js';
import {createImportRequest, checkImport, waitImport} from './import-request.js';
import {gameVariant} from './variant.js';

// Standard games only, unless `setup` also admits games the engine can play from another start:
// a custom position, odds, or Chess960. Those return their initialFen.
export function finishedPreviewGame(pgn, {setup = false, details = false} = {}) {
  if (typeof pgn !== 'string' || pgn.length > 150000) throw Error('Game unavailable');
  const game = new Chess(); game.loadPgn(pgn, {strict:true});
  const headers = game.getHeaders();
  if (!/^(1-0|0-1|1\/2-1\/2)$/.test(headers.Result || '')) throw Error('Preview requires a completed game');
  const variant = gameVariant({pgn}), custom = !!headers.FEN || headers.SetUp === '1' || variant.key !== 'standard';
  if (!variant.supported || custom && !setup) throw Error('Unsupported preview position');
  const history = game.history({verbose:true}), moves = history.map(move => move.lan);
  if (!moves.length || moves.length > 1024) throw Error('Unsupported game length');
  const players = {w:headers.White || 'White',b:headers.Black || 'Black'};
  const parsed = custom ? {moves, players, initialFen:history[0].before} : {moves, players};
  if (details) {
    const comments = new Map(game.getComments().map(({fen,comment}) => [fen,comment]));
    parsed.headers = headers;
    parsed.clocks = [null,...history.map(m => comments.get(m.after)?.match(/\[%clk\s+([\d:.]+)\]/)?.[1])];
  }
  return parsed;
}

export class PreviewPositions {
  #commands = new WeakMap();
  constructor(moves, check = () => {}, startFen = undefined) {
    const game = new Chess(startFen), initialFen = game.fen(), prefix = [], roots = [];
    let bytes = 0;
    for (const played of moves) {
      check();
      const legal = game.moves({verbose:true});
      if (!legal.some(move => move.lan === played)) throw Error('Invalid preview move');
      const fen = game.fen(), history = Object.freeze({initialFen,moves:Object.freeze([...prefix])});
      const command = 'position fen ' + initialFen + (prefix.length ? ' moves ' + prefix.join(' ') : '');
      bytes += command.length * 4;
      if (bytes > 4 * 1024 * 1024) throw Error('Preview too large');
      this.#commands.set(history,{fen,command});
      const {color,after,san,captured,to} = game.move({from:played.slice(0,2),to:played.slice(2,4),promotion:played[4]});
      roots.push(Object.freeze({fen,history,played,color,forced:legal.length === 1,after,san,captured,to}));
      prefix.push(played);
    }
    this.roots = Object.freeze(roots); Object.freeze(this);
  }
  command(fen, history) {
    const entry = this.#commands.get(history);
    if (!entry || entry.fen !== fen) throw Error('Unvalidated preview history');
    return entry.command;
  }
}

class PreviewEngine extends Engine {
  constructor(prepared) {
    super('engine/stockfish-nnue.js');
    this.positionCommands = {get:(fen,history) => prepared.command(fen,history),clear() {}};
  }
  _send(command) {
    if (command === 'ucinewgame') {
      if (this.previewStarted) return;
      this.previewStarted = true;
    }
    super._send(command);
  }
}

// A one-line preview has no runner-up or sacrifice verification. Use the
// review's expected-points bands and default pawn thresholds for ordinary moves.
function previewDecision(best, played, top, drop, book, previous,
  {good = 2, inacc = 5, mistake = 10, blunder = 20} = {}) {
  if (book && drop < inacc && !(played.mate < 0)) return {category:'book'};
  if (top) return {category:'best'};
  if (best.mate > 0) {
    if (played.mate == null) return {category:'miss'};
    return {category:played.mate < 0 ? 'blunder' : played.mate > best.mate ? 'good' : 'excellent'};
  }
  if (played.mate < 0 && best.mate == null) return {category:best.cp <= -200 ? 'blunder' : 'mistake'};
  if (played.mate > 0 || best.mate < 0) return {category:'excellent'};
  const loss = best.cp - played.cp;
  const major = drop >= blunder;
  const changedAdvantage = (best.cp >= 200 && played.cp < 200) || (best.cp >= -200 && played.cp < -200);
  const missed = previous?.punishable && drop >= inacc && played.cp < 200 && loss <= previous.loss + 50;
  const slip = drop >= inacc && loss >= 120 && changedAdvantage;
  const punishable = !missed && (major || slip);
  const category = missed ? 'miss' : major ? 'blunder' : slip || drop >= mistake ? 'mistake'
    : drop >= inacc ? 'inacc' : drop >= good ? 'good' : 'excellent';
  return {category,punishable,loss};
}

async function loadOpeningBook() {
  try {return (await (await fetch(new URL('../data/book.json',import.meta.url))).json()).epd || {};}
  catch {return {};}
}

// Never persists roots or returns calibrated evidence. One worker, full move
// coverage, bounded lifetime; every result is explicitly an estimate.
export async function analyseButtonPreview(pgn, {signal, createEngine = prepared => new PreviewEngine(prepared), budgetMs = 6000, loadBook = loadOpeningBook,
  loadCalibration = async () => (await fetch(new URL('../data/calibration.json',import.meta.url))).json()} = {}) {
  const request = createImportRequest(signal,budgetMs), started = performance.now();
  const check = () => {checkImport(request.signal); if (performance.now() - started > budgetMs) throw Error('Preview timed out');};
  const wait = promise => waitImport(promise,request.signal);
  let engine;
  const stop = () => engine?.terminate();
  request.signal.addEventListener('abort',stop,{once:true});
  try {
    check(); const parsed = finishedPreviewGame(pgn,{setup:true,details:true}), prepared = new PreviewPositions(parsed.moves,check,parsed.initialFen);
    engine = createEngine(prepared); check();
    const [calibration,book] = await wait(Promise.all([loadCalibration(),loadBook()])); check();
    await wait(engine.setOptions({Hash:16,'Skill Level':20,UCI_LimitStrength:false,UCI_ShowWDL:true,UCI_Chess960:false}));
    const decisions = {w:[],b:[]}, rows = [];
    let previous;
    for (const root of prepared.roots) {
      check();
      const row = {ply:rows.length+1,fen:root.fen,color:root.color,san:root.san,to:root.to,captured:root.captured,forced:root.forced};
      rows.push(row);
      const theory = Object.hasOwn(book,root.after.split(' ',4).join(' '));
      if (root.forced) {
        row.category = theory ? 'book' : 'best';
        previous = null;
        continue;
      }
      const options = {requireExact:true,cold:false,budget:{kind:'depth',value:8}};
      let best;
      try {best = await wait(engine.analyse(root.fen,8,1,root.history,null,options));}
      catch (error) {
        check();
        if (!error.scoringMove) throw error;
        best = await wait(engine.analyse(root.fen,8,1,root.history,null,{...options,searchMove:error.scoringMove}));
      }
      const top = best.bestmove === root.played;
      const played = top ? best : await wait(engine.analyse(root.fen,8,1,root.history,null,{...options,searchMove:root.played}));
      const quality = publicMoveQuality(best.score,played.score,calibration.quality,{top});
      decisions[root.color].push(quality);
      const drop = quality.loss * 100;
      previous = previewDecision(best.score,played.score,top,drop,theory,previous,calibration.clsWp);
      Object.assign(row,{best:best.score,played:played.score,bestmove:best.bestmove,top,drop,category:previous.category});
    }
    check();
    const accuracy = {w:publicGameAccuracy(decisions.w),b:publicGameAccuracy(decisions.b)};
    const clocks = clockStatistics([{fen:rows[0].fen},...rows],parsed.clocks,parsed.headers);
    const stats = {w:{clock:clocks.w},b:{clock:clocks.b}};
    const insights = gameInsights(rows,{headers:parsed.headers,accuracy,stats});
    check();
    return {version:BUTTON_PREVIEW_VERSION,estimated:true,players:parsed.players,accuracy,insights};
  } finally {request.dispose(); request.signal.removeEventListener('abort',stop); engine?.terminate();}
}
