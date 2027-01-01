// Entirely scripted UCI peer. It never loads an engine or external resource.
// The only commands beyond UCI are an audited scenario and permission to fail
// AFTER the owner confirms receipt of both interim lines.
let script;
self.onmessage = ({data}) => {
  if (typeof data === 'object') { script = data; return; }
  if (data === 'uci') {
    self.postMessage('id name E366 synthetic');
    self.postMessage('uciok');
  } else if (data === 'isready') self.postMessage('readyok');
  else if (data === 'go depth 16') {
    const {mode, first, second} = script;
    self.postMessage('info depth 16 multipv 1 score cp 650 nodes 8000 pv ' + first);
    self.postMessage('info depth ' + (mode === 'mixed' ? 15 : 16) +
      ' multipv 2 score cp ' + (mode === 'alternative' ? 550 : 0) + ' nodes 16000 pv ' + second);
    if (!['crash','cancel'].includes(mode)) self.postMessage('bestmove ' + first);
  } else if (data === 'audit:fail' && script.mode === 'crash') {
    throw Error('E366 scripted worker failure');
  }
};
