import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

export const dir='research/experiments/E366-browser-queue';
export const baseline='31582f73a3c858dc8b78103d635e07ec19ccad78';
export const hash=data=>createHash('sha256').update(data).digest('hex');
export const head=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
export const read=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n');
function cut(text,start,end) {
  const a=text.indexOf(start), b=text.indexOf(end,a+1);
  assert(a>=0&&b>a,start);
  return text.slice(a,b);
}
function change(text,from,to) {
  assert.equal(text.split(from).length,2,from);
  return text.replace(from,to);
}

// Isolate only the targeted verification transport rejection. Preserve the
// existing throttling and admission logic, including interrupted requests.
// Exhaustion retains a terminal owner so navigation cannot loop retries.
export function bounded(text) {
  const pending=`        job.pending = job.engine.analyse(positions[i].fen, reviewDepth(), count, searchHistory(positions, i));
        const result = await job.pending;`;
  const start='      const indices = [...order];';
  const guard=`        let result;
        try {
          job.pending = job.engine.analyse(positions[i].fen, reviewDepth(), count, searchHistory(positions, i));
          result = await job.pending;
        } catch (error) {
          if (!targeted || !verify || !job.engine?.dead) throw error;
          job.idx = null; job.pending = null;
          job.engine.terminate(); job.engine = null;
          if (job.cancelled || panelWarmJob !== job || S.positions !== positions || S.analyzing
            || panelContextKey(i) !== key || job.context !== JSON.stringify([
              S.batchGen, S.pgn, panelContextKey(0), panelCount, S.settings.classifyLines])) return;
          if (!retries.has(i) && retries.size < 2) {
            retries.add(i);
            indices.push(i);
          }
          if (!await waitForBackgroundAnalysis(job, Math.max(250, (Date.now() - started) * 3))) return;
          continue;
        }`;
  return change(change(text,start,start+'\n      const retries = new Set();'),pending,guard);
}

export function assembled(text,driver,repair) {
  const segment=(a,b)=>cut(text,a,b);
  const line=start=>segment(start,'\n');
  const code=[
    'import {Chess} from "./lib/chess.js";',
    'import {Engine} from "./engine/uci.js";',
    'import {expectedPoints,SF19_OUTCOME} from "./lib/public-scoring.js";',
    'import {calibratedReview} from "./lib/calibrated-review.js";',
    'import {moveGrade} from "./move-grades.js";',
    'import {gameStatistics,criticalReply,CLEAR_WIN_CP} from "./lib/game-statistics.js";',
    line('const QUALITY_ORDER ='),line('const ENGINE_BUILDS ='),line('const ENGINE_FALLBACK_ORDER ='),
    segment('const ENGINE_MAX_LINES =','// Best-move arrow color'),
    segment('function buildPositions(pgn)','function variationSearchHistory('),
    segment('function scoreToCp(s)','// Estimated ratings are reported'),
    segment('function classifyLine(state)','/* ---------------- Formatting'),
    line('function profileOwnsBoard()'),line('function reviewDepth()'),
    segment('let _engineFellBack = false;','// The build name to display'),
    segment('function enginePanelLineLimit()','// Focus and Minimal'),
    segment('const panelLineCache = new Map();','const ENGINE_NAME ='),
    driver
  ].join('\n');
  return repair ? bounded(code) : code;
}

export const modules=['engine/uci.js','engine/progress.js','lib/chess.js','lib/game-statistics.js',
  'lib/public-scoring.js','lib/calibrated-review.js','lib/variant.js','lib/category-badges.js',
  'lib/badge-enamel.js','move-grades.js','browser-compat.js'];
export function sources(ref) {
  assert.match(ref,/^[0-9a-f]{40}$/);
  const files={},hashes={};
  const get=(commit,file)=>execFileSync('git',['show',commit+':'+file],{encoding:'utf8',maxBuffer:4*1024*1024});
  const locked=(file,runtime=false)=>{
    const text=get(ref,file);
    assert.equal(hash(read(file)),hash(text),file);
    if(runtime) assert.equal(hash(get(baseline,file)),hash(text),file);
    hashes[file]=hash(text);
    return text;
  };
  for (const file of modules) files[file]=locked(file,true);
  locked('scripts/load-unpacked.mjs',true);
  const source=locked('analysis.js',true);
  const driver=locked(dir+'/driver.js');
  for(const name of ['plan.md','source.mjs','oracle.mjs','run.mjs','study.test.mjs','check.mjs']) locked(dir+'/'+name);
  for(const name of ['worker.js','client.js','protocol.mjs']) files[name]=locked(dir+'/'+name);
  for (const arm of ['stock','bounded']) files[arm+'.js']=assembled(source,driver,arm==='bounded');
  files['audit.html']='<!doctype html><meta charset="utf-8"><title>E366 isolated queue</title><output></output><script type="module" src="client.js"></script>';
  files['manifest.json']=JSON.stringify({name:'E366 isolated queue',version:'1.0',manifest_version:3,
    content_security_policy:{extension_pages:"default-src 'self'; connect-src 'none'; object-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'"}});
  return {files,hashes,packageHashes:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]))};
}
