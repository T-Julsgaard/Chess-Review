import assert from 'node:assert/strict';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {configs,queue,digest} from '../E282-rating-models/evidence.mjs';
import {ledger as D4,cohort} from '../E282-rating-models/panel.mjs';
import {reviewer,builds,dependencies as old,locked} from '../E289-beginner-validation/scores.mjs';
import {study as original} from '../E288-performance-tails/panel.mjs';
import {study,ledger,panel} from './panel.mjs';
import {board,predict} from './board.mjs';

export const dependencies=[...old,ledger+'/manifest.json',ledger+'/reference-scores.json',
  'research/experiments/E282-rating-models/panel.mjs',D4+'/manifest.json',D4+'/observations.json',
  ...['train.json','plan.md','panel.mjs','source.mjs','candidate.mjs','board.mjs','peers.mjs'].map(k=>study+'/'+k)];
const names=Object.values(builds);
export async function source(stage){
  assert(['reference','test'].includes(stage));
  const training=stage==='reference';
  const base=await panel(training?'train':'test');
  const {manifest,data,Chess}=base;
  if(training)assert(!base.test.length);
  const {score,artifact,artifacts}=await reviewer(base);
  const train=await read(study+'/train.json');
  await locked(train.code,train.revision);
  assert.equal(train.dataset,hash(json(manifest)));
  assert.equal(hash(json({...data.receipt,purpose:'train'})),train.receipt);
  const model=await artifact(study+'/model.json.gz',train.model);
  const protocols=await configs();
  async function load(games,book,source,path){
    const scores={},rows=[];
    for(const n of names){
      const f=path(n);
      scores[n]=await artifact(f,book.files[f]);
      assert.equal(scores[n].length,games.length);
    }
    for(const [i,g] of games.entries()){
      assert.equal(g.split,source==='reference'?'train':source);
      const styles=board(Chess,g.moves,g.timeControl,g.clock);
      const obs=score(g,Object.fromEntries(names.map(n=>[n,scores[n][i]])),null);
      const players=g.players.filter(p=>p.rating<2500);
      assert.equal(obs.length,players.length);
      obs.forEach((row,j)=>{
        const p=players[j],x=styles[p.color];
        assert.equal(row.rating,p.rating);
        rows.push({...row,game:i,source,stratum:g.stratum,complete:x.complete,board:predict(model,x)});
      });
      if((i+1)%200===0)console.log(source,'checked',i+1);
    }
    return rows;
  }
  const inv=await read(ledger+'/'+stage+'-scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.stage,stage);
  assert.equal(inv.id,digest(inv.binding));
  assert.deepEqual(inv.binding.protocols,protocols);
  assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.admission);
  const rows=await load(base[stage],inv,stage,n=>ledger+'/'+stage+'-'+n+'.json.gz');
  assert.equal(rows.length,2*base[stage].length);
  const result={rows,artifact,artifacts,receipt:data.receipt,dataset:hash(json(manifest)),collection:inv.id};
  if(!training)return result;
  const prior=await read(original+'/train.json');
  const reference=await artifact(original+'/reference.json.gz',prior.reference);
  const validation=await cohort('train'),book=await read(D4+'/observations.json');
  assert.deepEqual(validation.receipt,data.receipt);
  assert.deepEqual(book.protocols,protocols);
  assert.equal(book.dataset,hash(json(validation.d004)));
  assert.equal(book.admission,manifest.admission);
  const games=queue(validation.games.filter(g=>g.split==='validation'),names[0]);
  assert.equal(games.length,900);
  const seen=new Set([...base.roster.train,...base.reference,...base.fit].flatMap(g=>g.players.map(p=>p.id)));
  for(const g of games)assert(g.players.every(p=>!seen.has(p.id)));
  const extra=await load(games,book,'validation',n=>D4+'/'+n+'-validation.json.gz');
  return {...result,reference,validation:extra};
}
