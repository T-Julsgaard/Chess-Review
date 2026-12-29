import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir,readFile,writeFile,realpath} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {revision,hash,json,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';

export const study='research/experiments/E284-high-ratings',ledger='research/datasets/D006-high-ratings';
export const root=resolve(process.env.E281_SOURCE||'scratch/verify-d001-qJi4j5');
export const cache='research/runs/E284/frames',sourceFile='tools/calibration/public/sources.json';
export const pinned=file=>pathToFileURL(resolve(root,file)).href;
export const name=(m,i)=>cache+'/'+m+'-'+i+'.zst';
export async function permission(purpose,full=true){
  for(const file of ['research/data-policy.mjs','research/fresh-format.mjs','research/d001-format.mjs',
    'research/datasets/D001-public-baseline/reconstruct.mjs','research/datasets/approved-sources.json',
    'research/datasets/D001-public-baseline/manifest.json','research/datasets/D002-fresh-prefix/manifest.json',
    'lib/chess.js','tools/calibration/core.mjs']){
    const ref=execFileSync('git',['show',revision+':'+file],{encoding:'utf8',maxBuffer:8000000});
    assert.equal(hash((await readFile(resolve(root,file),'utf8')).replaceAll('\r\n','\n')),hash(ref.replaceAll('\r\n','\n')),file);
  }
  const {openResearchData,openResearchSource,verifyArtifact}=await import(pinned('research/data-policy.mjs'));
  const data=await openResearchData(full?['D001','D002']:['D001'],{purpose,root});
  const {sources}=await data.readJson(sourceFile);
  return {data,verifyArtifact,sources,approve:url=>openResearchSource(url,{purpose,root})};
}
export async function request(f){
  const res=await fetch(f.url,{redirect:'error',headers:{Range:'bytes='+f.start+'-'+f.end,'Accept-Encoding':'identity'},signal:AbortSignal.timeout(60000)});
  if(res.status!==206||res.url!==f.url||res.headers.get('content-range')!=='bytes '+f.start+'-'+f.end+'/'+f.archiveBytes){
    await res.body?.cancel();throw Error('Incorrect range '+res.status+' '+res.headers.get('content-range'));
  }
  let n=0;const chunks=[];
  for await(const b of res.body){n+=b.length;assert(n<=f.bytes);chunks.push(b)}
  return Buffer.concat(chunks);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {data,sources,approve}=await permission('collect',false);
  await mkdir(cache,{recursive:true});
  assert.equal((await realpath(cache)).toLowerCase(),resolve(cache).toLowerCase());
  const out=cache+'/receipt-'+Date.now()+'.json';
  const receipts=[];
  for(const s of sources)receipts.push((await approve(s.url)).receipt);
  await writeFile(out,json({revision:head(),code:await fingerprints([study+'/source.mjs']),data:data.receipt,receipts}));
  const frames=sources.flatMap(s=>s.frames);
  console.log('Registered frames',frames.length,'MiB',Math.round(frames.reduce((t,f)=>t+f.bytes,0)/2**20));
  const limit=Number(process.argv[2]||20);
  assert(Number.isInteger(limit)&&limit>0&&limit<=20);
  for(let i=0;i<limit;i++)for(const s of sources){
    const f=s.frames[i],path=name(s.month,i);
    assert.equal(f.url,s.url);assert.equal(f.bytes,f.end-f.start+1);
    const exists=existsSync(path);
    const bytes=exists?await readFile(path):await request(f);
    assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);
    if(!exists)await writeFile(path,bytes,{flag:'wx'});
    console.log(s.month,i,exists?'verified cache':'verified download');
  }
}
