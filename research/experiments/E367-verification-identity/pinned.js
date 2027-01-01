// Prototype only for the one-line automatic verifier. Never alter the active
// display build to conceal failure, and never fall back to another binary.
function verificationBuild() {
  const build=S.bests[0]?.calibration?.build;
  if (!['nnue','sf19lite'].includes(build)) return null;
  if ((S.engineFallbackBuild || S.activeEngineBuild || S.settings.enginePath)!==build) return null;
  if (S.activeEngineBuild && S.activeEngineBuild!==build) return null;
  for(let i=0;i<S.total;i++) if(S.bests[i]?.calibration?.build!==build) return null;
  return build;
}

class CheckedEngine extends Engine {
  _onLine(line) {
    if (line.startsWith('id name ')) this.names=(this.names||0)+1;
    super._onLine(line);
  }
  agrees(build) {
    const pattern=build==='sf19lite'?/^Stockfish 19\b/:/^Stockfish 18\b/;
    return !this.dead && this.buildKey===build && this.names===1 && pattern.test(this.identity);
  }
}

function currentVerification(job,build) {
  return !job.cancelled && panelWarmJob===job && job.generation===S.batchGen &&
    job.positions===S.positions && !S.analyzing && verificationBuild()===build;
}

async function verifiedWorker(job,build,options) {
  while (job.starts<3 && currentVerification(job,build)) {
    const engine=job.engine=new CheckedEngine(ENGINE_BUILDS[build]);
    engine.buildKey=build;
    job.starts++;
    try {
      await engine.setOptions(options);
    } catch (error) {
      engine.terminate(); job.engine=null;
      // Do not wait through successive minute-long handshake timeouts.
      if(job.cancelled || /timed out/.test(error.message) || job.bootRetry || job.starts>=3) return null;
      job.bootRetry=true;
      if(!await waitForBackgroundAnalysis(job,500)) return null;
      continue;
    }
    if (!engine.agrees(build) || !currentVerification(job,build)) {
      engine.terminate(); job.engine=null;
      return null;
    }
    return engine;
  }
  return null;
}
