import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
export const command=(stage,rev)=>'node research/experiments/E391-terminal-choice/study.mjs '+stage+' '+rev;

export function paired(a,b,revision){
  assert.match(revision,/^[0-9a-f]{40}$/);
  function checked(row,stage){
    const r=JSON.parse(row.run);
    assert.equal(r.command,command(stage,revision));
    assert.equal(r.stage,stage);
    assert.equal(r.revision,revision);
    assert.equal(r.binding.revision,revision);
    assert.equal(r.receipt,hash(row.receipt));
    assert.equal(JSON.parse(row.receipt).purpose,'train');
    assert.equal(r.result,hash(row.results));
    for(const k of ['selection','inventory','evidence'])assert.match(r[k],/^[0-9a-f]{64}$/);
    delete r.durationMs;delete r.command;delete r.stage;
    return r;
  }
  const main=checked(a,'main');
  assert.deepEqual(main,checked(b,'replay'));
  assert(a.receipt.equals(b.receipt)&&a.results.equals(b.results));
  return {result:main.result,proof:hash(json(main)),evidence:main.evidence};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  async function load(dir) {
    const row={};
    for(const k of ['run','receipt','results'])row[k]=await readFile(dir+'/'+k+'.json');
    return row;
  }
  const [a,b,revision]=process.argv.slice(2);
  console.log('Verified pair',paired(await load(a),await load(b),revision));
}
