import {mkdir,readFile,writeFile,realpath} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {permission,pinned,request} from '../E284-high-ratings/source.mjs';
import {hash,json,head,fingerprints,read} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {atomic} from '../E282-rating-models/evidence.mjs';
const {frameHeader,decodeFragment}=await import(pinned('research/d001-format.mjs'));
export const study='research/experiments/E299-independent-ranks',ledger='research/datasets/D018-independent-ranks';
const cache='research/runs/E299/frames',index=ledger+'/acquisition.json';
export const name=i=>cache+'/'+i+'.zst';
const count=132,month='2026-07';
const range=(s,start,bytes)=>({url:s.url,archiveBytes:s.frames[0].archiveBytes,start,end:start+bytes-1,bytes});
export function validate(s,f,last){
  assert.equal(s.month,month);
  assert(Number.isSafeInteger(f.start)&&Number.isSafeInteger(f.bytes)&&f.bytes>16&&f.bytes<=8*2**20);
  assert(f.start>=Math.floor(s.frames[0].archiveBytes*.77513)&&f.end<s.frames[0].archiveBytes);
  if(last)assert.equal(f.start,last.end+1);
  else assert(f.start<Math.floor(s.frames[0].archiveBytes*.77513)+8*2**20);
  assert(!f.skip&&s.frames.every(r=>f.end<r.start||f.start>r.end));
  for(const [k,v] of Object.entries(range(s,f.start,f.bytes)))assert.equal(f[k],v);
}
const earlier='research/datasets/D015-recovery/acquisition.json';
async function distinct(s){
  committed(await fingerprints([earlier]),head());
  const prev=await read(earlier);
  assert.equal(prev.source,hash(json(s)));
  assert(prev.frames.every(f=>f.end<Math.floor(s.frames[0].archiveBytes*.77513)));
}
export async function* frames(data){
  const inv=await read(index);
  committed(await fingerprints([index]),head());
  assert.equal(inv.frames.length,count);
  assert.equal(inv.frames.filter(f=>f.skip).length,0);
  assert.deepEqual(inv.code,await fingerprints(Object.keys(inv.code)));committed(inv.code,inv.revision);
  assert.deepEqual({...data.receipt,purpose:'collect'},inv.data);
  const s=(await data.readJson('tools/calibration/public/sources.json')).sources.find(x=>x.month===month);
  await distinct(s);
  assert.equal(inv.source,hash(json(s)));
  for(const [i,f] of inv.frames.entries()){
    validate(s,f,inv.frames[i-1]);
    const artifact=name(i),frame=decodeFragment(await readFile(artifact),f);
    assert.equal(hash(frame),f.uncompressedSha256);
    yield {month,artifact,frame};
  }
}
async function acquire(action){
  assert(['pilot','collect','restore'].includes(action));
  const revision=head(),code=await fingerprints([earlier,study+'/source.mjs',study+'/terms.md','research/experiments/E284-high-ratings/source.mjs']);
  committed(code,revision);
  const {data,sources,approve}=await permission('collect');
  const s=sources.find(x=>x.month===month);
  await distinct(s);
  const {receipt}=await approve(s.url);
  await mkdir(cache,{recursive:true});
  assert.equal((await realpath(cache)).toLowerCase(),resolve(cache).toLowerCase());
  const base={revision,code,data:data.receipt,receipt,source:hash(json(s)),command:'node '+study+'/source.mjs '+action};
  await writeFile(cache+'/receipt-'+Date.now()+'.json',json(base),{flag:'wx'});
  const old=existsSync(index)?await read(index):null;
  assert.equal(Boolean(old),action==='restore');
  if(old){committed(await fingerprints([index]),revision);assert.equal(base.source,old.source);assert.deepEqual(old.code,code)}
  const frames=[];
  for(let i=0;i<(action==='pilot'?1:count);i++){
    const path=name(i),meta=path+'.json',previous=frames.at(-1);
    let f=old?.frames[i]??(existsSync(meta)?await read(meta):null);
    if(!f){
      const start=i?previous.end+1:Math.floor(s.frames[0].archiveBytes*.77513);
      const window=range(s,start,i?32:8*2**20);
      const header=await request(window);assert.equal(header.length,window.bytes);
      const {offset,size}=frameHeader(header);
      f=range(s,start+offset,size);
    }
    validate(s,f,previous);
    const raw=existsSync(path)?await readFile(path):await request(f);
    f.sha256??=hash(raw);
    const decoded=decodeFragment(raw,f);
    f.uncompressedSha256??=hash(decoded);assert.equal(hash(decoded),f.uncompressedSha256);
    if(!existsSync(meta))await atomic(meta,json(f));
    if(!existsSync(path))await atomic(path,raw);
    frames.push(f);
    console.log('Verified contiguous frames',frames.length,'of',count);
  }
  if(action==='collect'){
    assert.equal(frames.filter(f=>f.skip).length,0);
    await mkdir(ledger,{recursive:true});
    await writeFile(index,json({...base,frames}),{flag:'wx'});
  }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await acquire(process.argv[2]);
