import {existsSync} from 'node:fs';
import {read} from '../E281-paired-accuracy/panel.mjs';
import {ledger,study} from './source.mjs';

const root='research/runs/E284/search';
const state=existsSync(root+'/status.json')?await read(root+'/status.json'):{phase:'waiting',done:0};
// Named pipes can be isolated across sandbox sessions. Report checkpoint
// age instead of assuming that an invisible controller has stopped.
const age=state.time?Math.floor((Date.now()-Date.parse(state.time))/1000):null;
const total=state.total||1120;
const output={split:existsSync(ledger+'/manifest.json'),checkpointAgeSeconds:age,
  pauseRequested:existsSync(root+'/pause'),phase:state.phase,workersAtCheckpoint:state.workers,
  done:state.done,total,percent:+(100*state.done/total).toFixed(1),lastUpdate:state.time,
  estimatedMinutesAtCheckpoint:state.remainingMin,error:state.error,
  frozen:existsSync(study+'/train.json'),observations:existsSync(ledger+'/scores.json'),
  evaluated:existsSync(study+'/test.json'),reproduced:existsSync(study+'/replay.json')};
console.log(output);
