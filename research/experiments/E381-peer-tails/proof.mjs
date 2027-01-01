import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

export const study='research/experiments/E381-peer-tails';
export const command=(task,stage,revision)=>'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage+' '+revision;

export function verifyPeers(a,b,entry) {
  assert(a.equals(b),'Peer reference mismatch');
  assert.equal(a.length,entry.bytes);
  assert.equal(hash(a),entry.sha256);
  const bytes=gunzipSync(a);
  assert.equal(hash(bytes),entry.uncompressedSha256);
  const rows=JSON.parse(bytes);
  assert.equal(rows.length,30000);
  return rows;
}
export function paired(a,b,revision,task) {
  assert(['train','test'].includes(task));
  assert.match(revision,/^[0-9a-f]{40}$/);
  function checked(row,stage){
    const r=JSON.parse(row.run);
    assert.equal(r.task,task);
    assert.equal(r.command,command(task,stage,revision));
    assert.equal(r.stage,stage);
    assert.equal(r.revision,revision);
    assert.equal(r.receipt,hash(row.receipt));
    assert.equal(JSON.parse(row.receipt).purpose,task);
    assert.equal(r.result,hash(row.results));
    delete r.durationMs;delete r.command;delete r.stage;
    return r;
  }
  const main=checked(a,'main');
  assert.deepEqual(main,checked(b,'replay'));
  assert(a.receipt.equals(b.receipt)&&a.results.equals(b.results));
  return {record:main,proof:hash(json(main)),prior:JSON.parse(a.results)};
}
export async function verifyRuns(dirA,dirB,revision,task) {
  async function load(dir) {
    const row={};
    for(const k of ['run','receipt','results'])row[k]=await readFile(dir+'/'+k+'.json');
    return row;
  }
  const runs=paired(await load(dirA),await load(dirB),revision,task);
  if(task==='train'){
    const [main,replay]=await Promise.all([dirA,dirB].map(d=>readFile(d+'/peers.json.gz')));
    const {entry}=runs.record.peerProof;
    assert.deepEqual(entry,runs.prior.peerProof.entry);
    runs.rows=verifyPeers(main,replay,entry);
  }
  return runs;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {record,proof,prior}=await verifyRuns(...process.argv.slice(2));
  console.log(record.task,record.result,'verified pair',proof,'screens',prior.screen);
}
