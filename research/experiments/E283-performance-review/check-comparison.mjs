// Descriptive coverage only on E282 development. No D005 access.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {cohort,ledger,study as prior} from '../E282-rating-models/panel.mjs';
import {configs,queue,digest} from '../E282-rating-models/evidence.mjs';
import {features,evidence} from '../E282-rating-models/features.mjs';
import {committed,decode} from '../E282-rating-models/compact.mjs';
import {study} from './fresh.mjs';
import {inputs} from './candidate.mjs';
import {comparison} from './comparison.mjs';

const revision=head(),start=Date.now(),out='research/runs/E283/context-'+start;
const code=await fingerprints([study+'/comparison.mjs',study+'/check-comparison.mjs',study+'/performance.js',
  study+'/candidate.mjs',prior+'/train.json',ledger+'/observations.json']);
committed(code,revision);
const base=await cohort('train'),freeze=await read(prior+'/train.json');
assert.deepEqual(freeze.code,await fingerprints(Object.keys(freeze.code)));
committed(freeze.code,freeze.revision);
const inventory=await read(ledger+'/observations.json');
assert.equal(hash(json(inventory)),freeze.observations);
assert.deepEqual(inventory.protocols,await configs());
assert.equal(inventory.dataset,hash(json(base.d004)));
assert.equal(freeze.receipt,hash(json(base.receipt)));
const file=prior+'/models.json.gz';
const models=JSON.parse(base.verifyArtifact(await readFile(file),freeze.model,file));
const calibration=await read('data/calibration.json');
await mkdir(out,{recursive:true});
await writeFile(out+'/receipt.json',json(base.receipt));
const results={};
for(const [engine,name] of [['sf19','nodes19'],['sf18','depth18']]){
  const reference=[],counts={};
  let compare;
  for(const role of ['train','validation']){
    const games=queue(base.games,name).filter(g=>g.split===role);
    const path=ledger+'/'+name+'-'+role+'.json.gz';
    assert.equal(freeze.inputs[path],inventory.files[path].sha256);
    const raw=JSON.parse(base.verifyArtifact(await readFile(path),inventory.files[path],path));
    assert.equal(raw.length,games.length);
    if(role==='validation')compare=comparison(engine,reference,models[engine].peer);
    for(const [i,g] of games.entries()){
      assert.equal(digest(g),raw[i][0]);
      const pairs=raw[i][1].map(rows=>rows.map(decode));
      const sides=evidence(base.Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
      for(const {color,rating} of g.players){
        const moves=sides[color],game=features(moves,g.timeControl);
        const quality=engine==='sf18'?game.sf18Quality:game.sf19Quality;
        if(role==='train'){reference.push({context:game.context,rating,quality,split:role});continue}
        const matches=inputs(moves,pairs,g.timeControl,g.clock);
        const state=compare({game,scope:'lichess-blitz',rating,matches});
        assert(!('estimate' in state));
        const key=state.reason||state.type;
        counts[key]=(counts[key]||0)+1;
        assert.equal(compare({game,scope:'bot',rating,matches}).type,'evidence');
        assert.equal(compare({game,scope:'lichess-blitz',rating:null,matches}).type,'evidence');
      }
    }
  }
  results[engine]={trainingSides:reference.length,counts};
}
const record={revision,command:'node '+study+'/check-comparison.mjs',code,results,
  purpose:'development routing only',freeze:hash(json(freeze)),receipt:freeze.receipt,
  node:process.version,durationMs:Date.now()-start};
await writeFile(out+'/comparison.json',json(record),{flag:'wx'});
console.log(out,results);
