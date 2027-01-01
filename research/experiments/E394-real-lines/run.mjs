import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {existsSync,mkdirSync,mkdtempSync,renameSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {baseline,dir,fixtures,hash,read,lock,trials,validate} from './source.mjs';
import {binaryLock,blocks,collect,interrupt} from './engine.mjs';
import {review} from './review.mjs';
import {summarize,decode,project} from './compare.mjs';

const [ref,a,b,...extra]=process.argv.slice(2);
assert.equal(extra.length,0);
assert.equal(availableParallelism(),1);
validate();
const inputs=lock(ref);
const binaries=await binaryLock();
const resources={book:JSON.parse(read('data/book.json')).epd,calibration:JSON.parse(read('data/calibration.json'))};
const prefix='research/runs/E394';
const environment={ref,baseline,inputs,binaries,synthetic:true,seed:null,node:process.version,
  cpu:cpus()[0].model,logical:availableParallelism(),games:hash(JSON.stringify(fixtures)),trials};
const digest=x=>hash(JSON.stringify(x));
const binding=digest(environment);
const command='node '+dir+'/run.mjs '+ref;
const now=()=>new Date().toISOString();
const load=file=>JSON.parse(read(file));
function save(file,row){
  const tmp=file+'.partial-'+randomUUID();
  writeFileSync(tmp,JSON.stringify(row,null,2)+'\n',{flag:'wx'});
  assert(!existsSync(file));
  renameSync(tmp,file);
}
function directory(name){
  const path=name.replaceAll('\\','/');
  assert.match(path,/^research\/runs\/E394\/run-[A-Za-z0-9_-]+$/);
  const plan=load(path+'/plan.json');
  assert.equal(plan.path,path);
  assert.equal(plan.binding,binding);
  assert.deepEqual(plan.environment,environment);
  return path;
}
let halted=false;
const start=performance.now();
process.once('SIGINT',()=>{halted=true;interrupt();});
function pause(path){
  console.error('Paused. Resume on the pinned revision with',command,path);
  process.exitCode=2;
}
async function replay(path,readOnly){
  const manifest={},comparisons=[];
  for(const spec of trials){
    const app=review(spec,resources);
    const data={};
    let order=app.requests.map((_,i)=>i);
    for(const stage of blocks(spec.name)){
      const name=spec.id+'-'+stage,file=path+'/'+name+'.json';
      if(!existsSync(file)){
        assert(!readOnly,'Missing evidence '+name);
        if(halted||performance.now()-start>270000)return pause(path);
        console.error('Starting',name);
        const block={stage,...await collect(spec,stage,app.requests,order)};
        decode(spec,app,stage,order,block);
        save(file,{binding,name,hash:digest(block),block});
      }
      const row=load(file);
      assert.equal(row.binding,binding);
      assert.equal(row.name,name);
      assert.equal(digest(row.block),row.hash);
      const positions=decode(spec,app,stage,order,row.block);
      if(stage==='primary')order=app.apply(positions).order;
      data[stage]=row.block;
      manifest[name]=row.hash;
    }
    comparisons.push(...project(spec,app,data));
  }
  assert.equal(comparisons.length,28);
  assert.equal(Object.keys(manifest).length,46);
  const result={path,binding,manifest,digest:digest(comparisons),comparisons,summary:summarize(comparisons)};
  const file=path+'/result.json';
  if(!readOnly&&!existsSync(file))save(file,{...result,finished:now()});
  const {finished,...saved}=load(file);
  assert.deepEqual(saved,result);
  return {result,session:{path,started:load(path+'/plan.json').started,finished,manifest:digest(manifest)}};
}
if(b){
  const path=directory(a),other=directory(b);
  assert.notEqual(path.toLowerCase(),other.toLowerCase());
  const x=await replay(path,true),y=await replay(other,true);
  assert.deepEqual(x.result.manifest,y.result.manifest);
  assert.deepEqual(x.result.comparisons,y.result.comparisons);
  assert(Date.parse(x.session.finished)<=Date.parse(y.session.started));
  assert.deepEqual(lock(ref),inputs);
  console.log(JSON.stringify({...environment,sessions:[x.session,y.session],digest:x.result.digest,
    summary:x.result.summary},null,2));
}else{
  mkdirSync(prefix,{recursive:true});
  const path=a?directory(a):mkdtempSync(prefix+'/run-').replaceAll('\\','/');
  if(!a)save(path+'/plan.json',{environment,binding,path,command,started:now()});
  console.error('Run directory',path);
  const timer=setTimeout(()=>{halted=true;interrupt();},330000);
  try{
    const x=await replay(path,false);
    if(x){
      assert.deepEqual(lock(ref),inputs);
      console.log(path,x.result.digest,'completed',x.session.finished);
    }
  }catch(error){
    if(halted)pause(path);
    else throw error;
  }finally{clearTimeout(timer);}
}
