// Scripted peer only. The fault package contains no Stockfish files.
let plan,job;
function start() {
  if(plan.failure) throw Error('E368 scripted startup error');
  if(plan.name) self.postMessage('id name '+plan.name);
  self.postMessage('uciok');
}
self.onmessage=({data})=>{
  if(typeof data==='object') {
    if(data.boot) plan=data;
    else job=data;
    return;
  }
  if(data==='uci') {
    if(plan.cancel) self.postMessage({signal:'stop'});
    else start();
  } else if(data==='resume') start();
  else if(data==='isready') self.postMessage('readyok');
  else if(data==='go depth 16') {
    self.postMessage('info depth 16 multipv 1 score cp 650 nodes 8000 pv '+job.top);
    for(const name of job.changes) self.postMessage('id name '+name);
    self.postMessage('info depth 16 multipv 2 score cp 0 nodes 16000 pv '+job.other);
    if(job.fault) self.postMessage({signal:'crash'});
    else if(job.cancel) self.postMessage({signal:'cancel'});
    else self.postMessage('bestmove '+job.top);
  } else if(data==='fail') throw Error('E368 scripted search error');
};
