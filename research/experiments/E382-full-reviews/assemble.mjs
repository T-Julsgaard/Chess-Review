import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export const dir='research/experiments/E382-full-reviews';
export const baseline='8d078eb12dc798e7bda7364b9acf5f5246e2b3c5';
export const own=['plan.md','assemble.mjs','source.mjs','run.mjs','check.mjs','client.js','probe.js',
  'policy.js','actions.js','fixture.js','idle.js','oracle.mjs','study.test.mjs'];
export const read=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n');
function once(text,from,to) {
  assert.equal(text.split(from).length,2,from);
  return text.replace(from,()=>to);
}

export function assembled(text,arm) {
  assert(['stock','guarded'].includes(arm));
  let s=text;
  const swap=(from,to)=>{s=once(s,from,to);};
  swap('local:screenPreview.storage}} : platformAPI;', 'local:screenPreview.storage}} : probeStorage(platformAPI);');
  const registry='const ENGINE_BUILDS = { nnue: "engine/stockfish-nnue.js", sf19lite: "engine/stockfish-19-lite-single.js" };';
  swap(registry,registry+"\nif(probe.removed) delete ENGINE_BUILDS.nnue;");
  swap('  const restored = canRestoreAnalysis(saved);',
    `  let restored = canRestoreAnalysis(saved);
  probe.mounts++;
  probe.archive=false;
  probe.changed=false;
  probe.confirmed=null;
  /* archive */
  probe.base=opened(currentGameId(),saved,probe.archive);`);
  swap('  if (!restored) startAnalysis();','  if (!restored) startAnalysis();\n  renderReviewSaveStatus();');
  swap('  if(S.blank)return;\n  stopPanelPrecalculation();',
    `  if(S.blank)return;
  /* archived primary */
  const approval=probe.confirmed;
  probe.confirmed=null;
  probe.primary++;
  stopPanelPrecalculation();`);
  swap('  const previous = {pgn:S.pgn, settingsKey:analysisSettingsKey(), bests:S.bests, evals:S.evals,',
    `  if(key==='enginePath'&&value==='sf19lite')probe.confirmed={base:probe.base,build:value};
  const previous = {pgn:S.pgn, settingsKey:analysisSettingsKey(), bests:S.bests, evals:S.evals,`);
  swap('      saveToLibrary();\n      return true;', "      saveToLibrary('annotation');\n      return true;");
  swap('if (job.dirty && !job.cancelled && S.positions === positions) saveToLibrary();',
    "if (job.dirty && !job.cancelled && S.positions === positions) saveToLibrary('flush');");
  swap('      if (!S.analyzing) saveToLibrary();\n    }\n    schedulePanelPrecalculation();',
    "      if (!S.analyzing) saveToLibrary('lines');\n    }\n    schedulePanelPrecalculation();");
  swap('    if (!S.analyzing) saveToLibrary();\n  } else if (!lineKey)',
    "    if (!S.analyzing) saveToLibrary('mode');\n  } else if (!lineKey)");
  swap('save: () => Promise.resolve(saveToLibrary()).then(Boolean),',
    "save: () => Promise.resolve(saveToLibrary('import')).then(Boolean),");
  swap('const saved = saveToLibrary();   // the game', "const saved = saveToLibrary('primary',approval);   // the game");
  swap('function saveToLibrary() {','function saveToLibrary(kind,approval) {\n  /* archived save */');
  assert(!s.includes('saveToLibrary()'));
  swap('    _pendingReviewSaves.set(pendingKey, snapshot);',
    `    snapshot.origin=probe.base;
    snapshot.confirmed=!!approval&&approval.base===probe.base&&approval.build===snapshot.analysis.engineBuild;
    snapshot.kind=kind;
    _pendingReviewSaves.set(pendingKey, snapshot);`);
  swap('    snapshot.failed = !saved;',`    probe.results.push({kind:snapshot.kind,build:snapshot.analysis.engineBuild,
      confirmed:snapshot.confirmed,result:saved?'saved':snapshot.changed?'changed':'failed'});
    /* conflict */
    snapshot.failed = !saved;`);
  swap('  _savingReviewSnapshots.set(snapshot, pending);',
    '  probe.activeWrites++;\n  _savingReviewSnapshots.set(snapshot, pending);');
  swap('  pending.finally(() => { _savingReviewSnapshots.delete(snapshot);',
    '  pending.finally(() => { probe.activeWrites--; _savingReviewSnapshots.delete(snapshot);');
  if(arm==='guarded') {
    // Limit this archive branch to verified, complete SF18 controls with
    // exactly the same calibration and settings apart from the selection.
    swap('  /* archive */',`  if(!restored && saved?.engineBuild==='nnue' && saved.pgn===S.pgn &&
    S.settings.enginePath==='sf19lite' && completeAnalysis(saved,S.total+1) &&
    saved.bests.slice(0,-1).every(root=>root.calibration?.build==='nnue') &&
    scoringEvidenceComplete(saved.bests,S.total,CALIB) &&
    ratingEvidenceComplete(S.positions,saved.bests,S.players,S.settings.ratingMode,CALIB)){
    const key=JSON.parse(analysisSettingsKey());
    key[4]='nnue';
    if(saved.settingsKey===JSON.stringify(key)) restored=probe.archive=true;
  }`);
    swap('  /* archived primary */','  if(probe.archive) return;');
    swap('  /* archived save */','  if(probe.archive) return Promise.resolve(false);');
    for(const sig of ['async function requestPanelLines() {','function schedulePanelPrecalculation() {'])
      swap(sig,sig+'\n  if(probe.archive)return;');
    swap('  const preferred = ENGINE_BUILDS[build] ? build : DEFAULT_SETTINGS.enginePath;',
      "  if(probe.archive)throw Error('Archived engine is read-only');\n  const preferred = ENGINE_BUILDS[build] ? build : DEFAULT_SETTINGS.enginePath;");
    swap('    const change = update(current);','    const change = await update(current);');
    swap('    await browserAPI.storage.local.set({ ...writes, library });',
      '    await browserAPI.storage.local.set({ ...writes, library });\n    change.committed?.();');
    swap('    const saved = await updateLibrary(library => {','    const saved = await updateLibrary(async library => {');
    swap('      const prev = library.find(game => game.id === resolvedId);',
      `      const prev = library.find(game => game.id === resolvedId);
      const key='analysis:'+resolvedId;
      const row=(await browserAPI.storage.local.get(key))[key];
      if(decide(snapshot.origin,row,prev,resolvedId,snapshot.analysis,snapshot.kind,snapshot.confirmed)!=='allow'){
        snapshot.changed=true;
        throw Error('E382 saved review changed');
      }`);
    swap('analysisWrites:{["analysis:" + resolvedId]:snapshot.analysis}};',
      'analysisWrites:{["analysis:" + resolvedId]:snapshot.analysis},committed:()=>advance(snapshot.origin,snapshot.analysis)};');
    swap('    /* conflict */\n    snapshot.failed = !saved;',
      `    if(snapshot.changed && _pendingReviewSaves.get(snapshot.pendingKey)===snapshot) {
      _pendingReviewSaves.delete(snapshot.pendingKey);
      if(probe.base===snapshot.origin)probe.changed=true;
    }
    snapshot.failed = !saved && !snapshot.changed;`);
    swap('  UI.saveStatus.hidden = failures.length === 0;',
      `  if(!_pendingReviewSaves.size && (probe.changed||probe.archive)) {
    const box=UI.saveStatus;
    box.hidden=false;
    if(probe.archive) box.replaceChildren(el('span',{},'Saved Stockfish 18 review · read-only'));
    else box.replaceChildren(el('span',{},'This review changed elsewhere.'),
      el('button',{type:'button',onclick:()=>{
        if(!_pendingReviewSaves.size && rememberReviewJob())location.reload();
      }},'Load saved review'));
    return;
  }
  UI.saveStatus.hidden = failures.length === 0;`);
    swap('  if (!UI.saveStatus.firstChild) UI.saveStatus.append(',
      '  if (!UI.saveStatus.querySelector("button") || probe.changed) UI.saveStatus.replaceChildren(');
  }
  return "import {probe,probeStorage} from './probe.js';\nimport {decide,opened,advance,scores} from './policy.js';\n"+
    s+'\n'+read(dir+'/actions.js')+'\n';
}
