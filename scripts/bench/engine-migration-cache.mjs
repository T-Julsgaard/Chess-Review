import assert from 'node:assert/strict';
import {app, loadGame} from '../../tests/helpers/app.mjs';
// Current behaviour can be measured without modifying an installed extension.
// --strict turns the migration requirements into a regression check.
const failures=[];
const game='[WhiteElo "1500"]\n[BlackElo "1500"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7';
for (const [preferred, failN] of [['sf19lite',1],['nnue',1],['sf19lite',2],['nnue',2]]) {
  const cleanup=[];
  const a=app({after:f=>cleanup.push(f)});
  try {
    const S=loadGame(a, game);
    S.players=a.call('derivePlayers',a.call('parseHeaders',game),{},'').players;
    S.meta={gameId:'test'};
    Object.assign(S.settings,{enginePath:preferred,engineDepth:16,engineHash:16,engineSkill:20,classifyLines:1,engineWorkers:1,accuracyDesign:'phases-band'});
    a.call('computeDerived'); a.call('buildUI');
    for (const name of ['schedulePanelPrecalculation','renderEngineCurrent','renderLibrary']) a.replace(name,()=>{});
    let ctor=0;
    a.context.Engine=class {
      constructor(path){this.path=path;this.number=++ctor;}
      async setOptions(){if(this.number===failN)throw Error('synthetic startup failure');}
      async analyse(fen,depth,lines,history){const p=S.positions[history.moves.length+1],bestmove=p?p.from+p.to:'b1d2',score={cp:0,wdl:[300,400,300]};return {score,bestmove,lines:[{pv:bestmove,score,depth,multipv:1,bound:'exact'}]};}
      terminate(){this.dead=true;}
    };
    await a.call('startAnalysis'); assert.equal(S.analysisError,null);
    await a.call('saveToLibrary');
    const key='analysis:'+a.call('currentGameId'), before=a.store[key];
    assert(before);
    const actual=before.bests[0].calibration.build;
    assert(before.bests.slice(0,-1).every(b=>b.calibration.build===actual));
    const accepts=Object.fromEntries(['sf19lite','nnue',undefined,'wasm'].map(engineBuild=>[String(engineBuild),a.call('canRestoreAnalysis',{...before,engineBuild})]));
    const helper=await a.call('getHelperEngine');
    await a.call('saveToLibrary');
    const after=a.store[key];
    assert.notEqual(actual,helper.buildKey);
    assert.equal(before.engineBuild,actual);
    assert.equal(after.bests[0].calibration.build,actual);
    const opposite=actual==='nnue'?'sf19lite':'nnue';
    const problems=[];
    if(accepts[opposite])problems.push('conflicting metadata accepted');
    if(!accepts[actual]||accepts.wasm)problems.push('build validation');
    if(after.engineBuild!==actual)problems.push('helper changed saved build');
    a.replace('startAnalysis',()=>{});
    for (const [kind,payload] of [['resaved',after],['legacy',{...before,engineBuild:undefined}],['original',before]]) {
      a.call('mountReviewGame',{pgn:game,meta:{gameId:'test'}},S.positions,payload,false);
      const label=a.call('activeEngineName');
      if(!S.restoredAnalysis||S.bests[0]?.calibration?.build!==actual)problems.push(kind+' restore failed');
      if(!label.includes(actual==='nnue'?'Stockfish 18':'Stockfish 19'))problems.push(kind+' wrong label');
      if(label.includes('(fallback)')!==(actual!==preferred))problems.push(kind+' wrong fallback indicator');
    }
    const result={preferred,failure:failN===1?'review':'helper',actual,problems};
    if(problems.length)failures.push(result);
    console.log(JSON.stringify(result));
  }finally{for(const f of cleanup)f();}
}
if(process.argv.includes('--strict'))assert.equal(failures.length,0,'Review build provenance failed');
