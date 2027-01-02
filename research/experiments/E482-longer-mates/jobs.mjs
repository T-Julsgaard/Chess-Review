import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';
import {link,finishes} from '../E481-cost-of-material/panel.mjs';
import {move} from '../E474-alternative-mates/proof.mjs';
import {position,solve,checkResult} from './proof.mjs';

const modes=['peers','moves'];
const count=(a,f)=>a.filter(f).length;
export function reconstruct(rows,facts,proofs,masks){
  const pool=rows.flatMap(p=>p.games);
  assert.equal(pool.length,masks.length);
  for(const [i,g] of pool.entries())link(g,masks[i]);
  finishes(rows,facts,proofs);
}

export function select(rows,facts,proofs){
  const pool=rows.flatMap(p=>p.games);
  let i=0,j=0;
  const jobs=[];
  for(const [k,d] of facts.entries()){
    const p=rows[Math.floor(i/3)],g=d.yBand<4?pool[i++]:null;
    for(const e of d.incidents.filter(t=>t.missed)){
      const prev=proofs[j++];
      assert.equal(prev.i,k);assert.equal(prev.ply,e.ply);
      if(!g||prev.depth||g.events.some(w=>w.immediate))continue;
      const methods=modes.filter(m=>g.switches[m].combined.chrono);
      if(!methods.length)continue;
      const w=g.events[e.decision-1];
      assert(w.missed&&w.depth===0&&w.playedMate>0);
      assert.equal(p.sample,d.sample);
      jobs.push({i:k,ply:e.ply,decision:e.decision,methods,sample:p.sample,band:p.band,
        extra:g.type==='split',prior:prev.complete});
    }
  }
  assert.equal(i,pool.length);assert.equal(j,proofs.length);
  assert.equal(new Set(jobs.map(t=>t.i+'-'+t.ply)).size,jobs.length);
  return jobs;
}

async function prefixes(jobs,facts,parent,data,verifyArtifact){
  const root='research/datasets/D025-population-histories';
  const manifest=await read(root+'/manifest.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const keys=[],work=[];
  for(const role of ['fit','cal']){
    const path=root+'/'+role+'.json.gz',entry=manifest.files[role];
    assert.equal(parent.artifacts[path],entry.sha256);
    const games=JSON.parse(verifyArtifact(await readFile(path),entry,path));
    assert.equal(games.length,entry.games);
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3);
      validate(triple);
      for(const g of triple){
        const index=keys.length,d=facts[index];
        keys.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(d.yBand,band(rating(triple[0])));
        assert.equal(d.corrected.n,g.decisionCounts[side(g)]);
        while(jobs[work.length]?.i===index){
          const job=jobs[work.length];
          assert.equal(job.sample,role==='cal'?'cal':g.sample==='general'?'general':'supplement');
          assert.equal(side(g),job.ply%2?'b':'w');
          assert(job.ply<g.moves.length);
          work.push(g.moves.slice(0,job.ply+1));
        }
      }
    }
  }
  assert.equal(keys.length,facts.length);assert.equal(hash(json(keys)),parent.membership);
  assert.equal(work.length,jobs.length);
  return work;
}

export async function collect(jobs,facts,parent,data,verifyArtifact,root,stage,revision){
  const {Chess}=await import(pinned('lib/chess.js'));
  const work=await prefixes(jobs,facts,parent,data,verifyArtifact);
  const out=root+'/cases-'+stage;
  await mkdir(out,{recursive:true});
  const results=[],start=Date.now();
  for(const [i,job] of jobs.entries()){
    const prefix=work[i],b=position(Chess,prefix);
    const audit=new Chess(),side=job.ply%2?'b':'w';
    let index=0;
    for(const u of prefix){
      if(audit.turn()===side&&audit._moves().length>1)index++;
      audit.move(move(u));
    }
    assert.equal(index,job.decision);assert.equal(audit.fen(),b.fen());
    const key=hash(json({revision,job,prefix,source:parent.result})),path=out+'/'+key+'.gz';
    let result;
    try{
      const cached=JSON.parse(gunzipSync(await readFile(path)));
      assert.equal(cached.key,key);assert.equal(hash(json(cached.result)),cached.digest);
      result=cached.result;
    }catch(error){
      if(error.code!=='ENOENT')throw error;
      result=solve(b,job.prior);
      const content=gzipSync(JSON.stringify({key,result,digest:hash(json(result))}));
      const tmp=path+'.'+process.pid+'.tmp';
      await writeFile(tmp,content,{flag:'wx'});
      await rename(tmp,path);
    }
    const stats=checkResult(position(Chess,prefix),result,job.prior);
    results.push({i:job.i,ply:job.ply,...result,...stats});
    if(i===0||results.length%5===0||results.length===jobs.length)
      console.log('verified cases',results.length,jobs.length,Date.now()-start);
  }
  const plain=Buffer.from(JSON.stringify(results)),packed=gzipSync(plain);
  const saved=JSON.parse(gunzipSync(packed));
  assert.deepEqual(saved,results);
  for(const [i,r] of saved.entries()){
    const {longest,branches}=checkResult(position(Chess,work[i]),r,jobs[i].prior);
    assert.equal(longest,r.longest);assert.equal(branches,r.branches);
  }
  return {plain,packed,results:saved};
}

export function tally(list){
  const games=new Map();
  for(const entry of list){
    if(!games.has(entry.i))games.set(entry.i,[]);
    games.get(entry.i).push(entry);
  }
  const groups=[...games.values()],wins=list.filter(e=>e.longest>0);
  const a={games:groups.length,events:list.length,verified:wins.length,
    every:count(groups,g=>g.every(v=>v.longest)),any:count(groups,g=>g.some(v=>v.longest)),
    checksOnly:count(wins,v=>v.passes.at(-1).checks),
    depth:each([1,2,3,4,5],k=>count(wins,v=>v.longest===k)),
    exhausted:count(list,v=>!v.longest&&v.complete===5),
    limited:count(list,v=>!v.longest&&v.complete<5),
    branches:wins.reduce((s,v)=>s+v.branches,0),
    trials:list.reduce((s,v)=>s+v.passes.reduce((t,y)=>t+y.trials,0),0)};
  assert.equal(a.events,a.verified+a.limited+a.exhausted);
  return a;
}
export function report(jobs,results,baseline){
  assert.equal(jobs.length,results.length);
  const entries=jobs.map((j,i)=>{
    const r=results[i];
    assert.equal(j.i,r.i);assert.equal(j.ply,r.ply);
    return {...j,...r};
  });
  const group=a=>({unique:tally(a),shared:tally(a.filter(v=>v.methods.length===2)),
    ...each(modes,m=>tally(a.filter(v=>v.methods.includes(m))))});
  const cells=each(Object.keys(baseline.cells),k=>{
    const ref=baseline.cells[k],subset=entries.filter(t=>t.band===ref.band&&t.sample===ref.sample);
    const all=group(subset),extra=group(subset.filter(t=>t.extra));
    for(const m of modes)for(const [a,field] of [[all,'flagged'],[extra,'subset']]){
      const old=ref.methods[m][field].unresolved;
      assert.equal(a[m].games,old.games);assert.equal(a[m].events,old.events);
    }
    return {all,extra};
  });
  const main=entries.filter(v=>v.sample!=='supplement');
  return {total:group(entries),main:group(main),mainExtra:group(main.filter(v=>v.extra)),
    supplement:group(entries.filter(v=>v.sample==='supplement')),cells};
}
