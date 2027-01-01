// Collection only. Never import in the analysis launcher. Reuse an
// observation only by exact UCI history, protocol and played restriction.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {recover} from '../E285-engine-performance/cache.mjs';
import {study as prior} from '../E285-engine-performance/lines.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {key} from '../E314-fresh-800/sparse.mjs';
import {insert} from './core.mjs';

const sources=['D007-decision-evidence','D008-performance-tails','D009-beginner-validation',
  'D011-beginner-peers','D012-peer-confirmation','D013-repeat-players','D014-beginner-triplets',
  'D015-recovery','D016-protected-history','D018-independent-ranks','D019-beginner-evidence',
  'D020-under-800','D021-fresh-800','D023-sf19-bands','D024-history-calibration',
  'D025-population-histories','D026-fresh-confirmation'];

export async function recoverQueries(base,selected,stopping,progress){
  const {binding:{protocols},data,verifyArtifact,last}=base;
  const n='nodes19';
  const {caches,parents,receipt}=await recover(protocols);
  assert.deepEqual(receipt,data.receipt);
  const known=new Map(),wanted=new Set();
  for(const [i,g] of last.entries()){
    const history=[];
    for(const u of g.moves){
      if(selected[i].has(history.length))for(const r of [null,u]){
        const k=key(history,r);
        if(!wanted.has(k)){
          const hit=caches[n](history,r);
          if(hit)insert(known,k,hit);
          wanted.add(k);
        }
      }
      history.push(u);
    }
  }
  for(const k of Object.keys(caches))delete caches[k];
  const files={},meta={};
  async function record(path){
    await locked(await fingerprints([path]),head());
    const inv=await read(path);
    meta[path]=hash(json(inv));
    return inv;
  }
  async function artifact(path,entry){
    files[path]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
  function retain(entries,source=null,from=0){
    if(source)assert.equal(entries.length,source.length);
    for(const [i,[id,rows]] of entries.entries()){
      const g=source?.[i],history=[];
      if(g){
        assert.equal(id,digest(g));
        assert.equal(rows.length,g.moves.length);
      }
      for(const [ply,pair] of rows.entries()){
        const played=g?g.moves[ply]:pair.at(-1)[0];
        if(pair!==null&&ply>=from){
          assert.equal(pair.at(-1)[0],played);
          assert.equal(pair.length,pair[0][0]===played?1:2);
          for(const [j,row] of pair.entries()){
            const k=key(history,j?played:null);
            if(wanted.has(k))insert(known,k,decode(row));
          }
        }
        history.push(played);
      }
    }
  }
  retain(base.firstScores,base.first);
  // E285.recover verifies these parents but caps each compact line at
  // sixty plies. Check the suffixes too, retaining only exact matches.
  const dense=['D004-rating-prefix','D005-performance-review','D006-high-ratings'];
  for(const [i,folder] of dense.entries()){
    const path='research/datasets/'+folder;
    const m=await record(path+(i?'/scores.json':'/observations.json'));
    assert.equal(hash(json(m)),parents[parents.length-3+i]);
    for(const suffix of i?['']:['-train','-validation','-test']){
      const archive=path+'/'+n+suffix+'.json.gz';
      retain(await artifact(archive,m.files[archive]),null,60);
    }
  }
  const earlier=await record(prior+'/observations.json');
  assert.equal(earlier.id,digest(earlier.binding));
  assert.deepEqual(earlier.binding.protocols,protocols);
  assert.deepEqual(earlier.binding.parents,parents);
  for(const line of await artifact(prior+'/lines.json.gz',earlier.artifact)){
    if(line.signature.n!==n)continue;
    assert.equal(line.signature.id,earlier.id);
    for(const [i,pair] of line.rows.entries())for(const [j,row] of pair.entries()){
      const k=key(line.moves.slice(0,i),j?line.moves[i]:null);
      if(wanted.has(k))insert(known,k,{bestmove:row.bestmove,score:row.score});
    }
  }
  for(const source of sources){
    if(stopping())return null;
    const dir='research/datasets/'+source,id=Number(source.slice(1,4));
    await progress('verifying '+source.slice(0,4)+' cache');
    const m=await record(dir+'/manifest.json');
    const prefixes=id===11?['reference-','test-']:id<=9||id>=23?['']:['test-'];
    for(const prefix of prefixes){
      const inv=await record(dir+'/'+prefix+'scores.json');
      assert.equal(inv.id,digest(inv.binding));
      await locked(inv.binding.code,inv.session.revision);
      assert.equal(inv.binding.dataset,hash(json(m)));
      assert.deepEqual(inv.binding.protocols,protocols);
      assert.equal(inv.binding.receipt,hash(json(receipt)));
      if(id<21){
        const path=dir+'/'+prefix+n+'.json.gz';
        retain(await artifact(path,inv.files[path]));
        continue;
      }
      const membership=[];
      for(const role of id===21||id===26?['test']:['fit','cal','test']){
        const path=dir+'/'+role+'-'+n+'.json.gz';
        const raw=await artifact(dir+'/'+role+'.json.gz',id===21?m.file:m.files[role]);
        if(id!==21)assert(raw.every(g=>g.role===role));
        for(const g of raw)membership.push(hash(json(g)));
        retain(await artifact(path,inv.files[path]),raw);
      }
      assert.equal(hash(json(membership)),inv.binding.membership);
    }
  }
  assert(known.size<=wanted.size);
  return {known,parents:{parents,meta,files,uniqueRequests:wanted.size,historical:known.size}};
}
