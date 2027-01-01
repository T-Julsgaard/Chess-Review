// Cross-session status. A Windows named pipe may be private to the
// controller's sandbox. Its absence is never evidence of a safe stop.
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export function describe(s,pause){
  const complete=['verified','sealed, use verify','pilot complete'].includes(s.phase);
  const acknowledged=s.phase==='paused'&&pause&&s.workers===0;
  let state='unconfirmed';
  if(acknowledged)state='pause acknowledged';
  else if(complete&&s.workers===0)state='phase complete';
  else if(s.phase==='failed')state='failed';
  else if(pause)state='pause requested';
  return {state,phase:s.phase,updated:s.time,workersAtUpdate:s.workers,
    checkpointed:s.done,total:s.total,checked:s.verified,decisions:s.stats?.plies,
    totalDecisions:s.stats?.totalPlies,searchMinutesAtUpdate:s.remainingSearchMinutes};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const root='research/runs/E361/search/';
  const s=JSON.parse(await readFile(root+'status.json','utf8'));
  console.log(describe(s,existsSync(root+'pause')));
}
