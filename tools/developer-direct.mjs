// Local opt-in model export. First run:
// npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose train
// node tools/developer-direct.mjs [--write]
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {gzipSync, gunzipSync} from 'node:zlib';
import {permission} from '../research/experiments/E284-high-ratings/source.mjs';
import {hash,json,read,fingerprints} from '../research/experiments/E281-paired-accuracy/panel.mjs';
import {committed} from '../research/experiments/E282-rating-models/compact.mjs';

const source='research/experiments/E315-moves-recognition';
const revision='72e491ffd1715a45de7c2f4f9c1acb8e58fa2ee5';
const {data,verifyArtifact}=await permission('train');
const files=['train.json','train-replay.json'].map(f=>source+'/'+f);
committed(await fingerprints(files),revision);
const [a,b]=await Promise.all(files.map(read));
for(const key of ['code','receipt','model','artifacts','result','dataset','membership','collection'])
  assert.deepEqual(a[key],b[key]);
assert.equal(a.receipt,hash(json(data.receipt)));
assert.equal(a.task,'train');
committed(a.code,a.revision);
const modelPath=source+'/models.json.gz';
const {tree}=JSON.parse(verifyArtifact(await readFile(modelPath),a.model,modelPath));
assert.equal(tree.trees.length,240);
for(const [folder,id] of [['E283-performance-review','e283'],['E284-high-ratings','e284']]){
  const file='research/experiments/'+folder+'/models.json.gz';
  const archive=await readFile(file);
  assert.equal(hash(archive),a.artifacts[file]);
  const asset=await readFile('data/developer/'+id+'.json.gz');
  assert.equal(hash(json(JSON.parse(gunzipSync(asset)))),hash(json(JSON.parse(gunzipSync(archive)))),id);
}
const calibration='data/calibration.json';
assert.equal((await fingerprints([calibration]))[calibration],a.code[calibration]);
const target='data/developer/e315.json.gz';
const bytes=gzipSync(JSON.stringify(tree),{level:9});
if(process.argv[2]==='--write')await writeFile(target,bytes);
else assert.equal(hash(json(JSON.parse(gunzipSync(await readFile(target))))),hash(json(tree)));
console.log({revision,receipt:a.receipt,model:a.model.sha256,bytes:bytes.length,sha256:hash(bytes)});
