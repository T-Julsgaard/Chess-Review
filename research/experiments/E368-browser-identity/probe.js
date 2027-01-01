// Assembled after the exact E367 CheckedEngine class in a standalone package.
const emit=event=>console.info('identity-check:'+JSON.stringify(event));
const scripts={nnue:'engine/stockfish-nnue.js',sf19lite:'engine/stockfish-19-lite-single.js'};
const build=location.search.slice(1);
const commands=[],received=[];
class Probe extends CheckedEngine {
  _send(command) {
    if(command!==['uci','isready','quit'][commands.length]) throw Error('Forbidden probe command');
    commands.push(command);
    super._send(command);
  }
  _onLine(line) {
    if(line.startsWith('id name ') || line==='uciok' || line==='readyok') received.push(line);
    super._onLine(line);
  }
}
try {
  if(!Object.hasOwn(scripts,build)) throw Error('Unexpected handshake build');
  const start=performance.now();
  const engine=new Probe(scripts[build]);
  engine.buildKey=build;
  let accepted=false;
  try {
    await engine._ready;
    accepted=engine.agrees(build);
  } finally { engine.terminate(); }
  emit({type:'probe',build,elapsed:performance.now()-start,commands,received,accepted,identity:engine.identity,
    ended:engine.dead && !engine.current && !engine.queue.length});
} catch(error) {
  emit({type:'failed',error:String(error?.stack||error)});
}
