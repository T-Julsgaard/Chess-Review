import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fresh,ledger as D5} from '../E283-performance-review/fresh.mjs';
import {ledger as D4} from '../E282-rating-models/panel.mjs';
import {ledger as D6} from '../E284-high-ratings/source.mjs';
import {openPanel} from '../E284-high-ratings/panel.mjs';
import {digest,queue,imports} from '../E282-rating-models/evidence.mjs';
import {decode,committed} from '../E282-rating-models/compact.mjs';
import {hash,json,read,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {names} from './lines.mjs';

export async function recover(protocols){
  const {base,games,manifest}=await fresh('collect');
  const panel=await openPanel('collect',['test'],base);
  const files=[D4+'/observations.json',D5+'/scores.json',D6+'/scores.json'];
  committed(await fingerprints(files),head());
  const [book,old,current]=await Promise.all(files.map(read));
  assert.equal(book.dataset,hash(json(base.d004)));
  assert.deepEqual(book.protocols,protocols);
  for(const [inv,data] of [[old,manifest],[current,panel.manifest]]){
    assert.equal(inv.id,digest(inv.binding));
    assert.deepEqual(inv.binding.protocols,protocols);
    assert.equal(inv.binding.dataset,hash(json(data)));
    assert.equal(inv.binding.receipt,hash(json(base.receipt)));
  }
  const {caches,parents}=await imports(base,protocols);
  for(const n of names){
    const paths=new Map();
    function add(history,restriction,score){
      let branch=paths;
      for(const move of history){
        if(!branch.has(move))branch.set(move,new Map());
        branch=branch.get(move);
      }
      branch.set('|'+(restriction||''),score);
    }
    for(const [key,row] of caches[n]){
      const [prefix,restriction]=key.split('|');
      add(prefix?prefix.split(' '):[],restriction,{score:row.score,bestmove:row.bestmove});
    }
    caches[n].clear();
    const matches=queue(base.games,n);
    for(const [list,path,inventory] of [
      ...['train','validation','test'].map(s=>[matches.filter(g=>g.split===s),D4+'/'+n+'-'+s+'.json.gz',book]),
      [games,D5+'/'+n+'.json.gz',old],[panel.roster.test,D6+'/'+n+'.json.gz',current]]){
      const pairs=JSON.parse(base.verifyArtifact(await readFile(path),inventory.files[path],path));
      assert.equal(pairs.length,list.length);
      for(const [i,g] of list.entries()){
        const [id,packed]=pairs[i];
        assert.equal(id,digest(g));assert.equal(packed.length,g.moves.length);
        const history=[];
        for(const [j,line] of packed.slice(0,60).entries()){
          for(const [k,row] of line.entries())add(history,k?g.moves[j]:null,decode(row));
          history.push(g.moves[j]);
        }
      }
    }
    caches[n]=(history,r)=>{
      let branch=paths;
      for(const move of history){
        branch=branch.get(move);
        if(!branch)return;
      }
      return branch.get('|'+(r||''));
    };
  }
  return {caches,parents:[...parents,...[book,old,current].map(x=>hash(json(x)))],Chess:base.Chess,receipt:base.receipt};
}
