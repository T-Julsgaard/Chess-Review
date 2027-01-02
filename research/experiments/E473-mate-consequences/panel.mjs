import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {decisions,measures} from '../E311-sf19-peers/model.mjs';
import {predict} from '../E471-prior-performance/history.mjs';
import {choice} from '../E472-additional-highs/highs.mjs';
import {replayGame} from './mate.mjs';

export const band=y=>y<800?0:y<1000?1:y<1400?2:y<1800?3:y<2000?4:5;
export function marker(q){
  return q.added?'added':q.initial===1?'initial':q.initial===-1?'low':null;
}
export async function collect(rows,edits,refs,raw,parent,data,verifyArtifact){
  const marks=rows.map(p=>marker(choice(predict(p,refs))));
  const root='research/datasets/D025-population-histories';
  const manifest=await read(root+'/manifest.json'),inventory=await read(root+'/scores.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.equal(inventory.stage,'collection');
  assert.equal(inventory.binding.dataset,parent.dataset);
  assert.equal(inventory.id,digest(inventory.binding));assert.equal(inventory.id,parent.collection);
  assert.deepEqual(inventory.binding.protocols,await configs());
  assert.equal(parent.protocols,hash(json(inventory.binding.protocols)));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const calibration=await read('data/calibration.json');
  const get=async(path,entry)=>{
    assert.equal(parent.artifacts[path],entry.sha256);
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  };
  const keys=[],diagnostics=[];
  let pos=0,offset=0;
  for(const role of ['fit','cal']){
    const prefix=root+'/'+role,sf=prefix+'-nodes19.json.gz';
    const games=await get(prefix+'.json.gz',manifest.files[role]);
    const scores=await get(sf,inventory.files[sf]);
    assert.equal(games.length,scores.length);
    assert.equal(games.length,manifest.files[role].games);
    const before=Date.now();
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3),r=raw.rows[offset++];
      validate(triple);
      assert.equal(r.role,role);assert.equal(r.sample,triple[0].sample);
      const sample=role==='cal'?'cal':r.sample==='general'?'general':'supplement';
      const y=rating(triple[0]),yBand=band(y),p=y<1800?rows[pos]:null;
      if(p){
        assert.equal(p.sample,sample);
        assert.equal(p.pool,sample==='general'?parseInt(hash('E443:'+triple[0].focal).slice(0,8),16)%5:5);
      }
      for(const [j,g] of triple.entries()){
        const color=side(g),[key,packed]=scores[i+j],record=p?.games[j];
        keys.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(key,digest(g));assert.equal(r.gameY[j],rating(g));
        const {roots,flag,corrected,end,incidents}=replayGame(Chess,g.moves,color,packed,record?.tactics);
        assert.equal(roots.length,g.decisionCounts[color]);
        const moves=decisions(packed,roots,g.moves,calibration.quality);
        assert.deepEqual(measures(moves),r.q[j]);
        if(p){
          assert.equal(record.y,rating(g));assert.equal(record.start,y);
          assert.equal(flag,edits[pos*3+j]);
          assert.deepEqual(moves.map(m=>[m.bestExpected,m.quality]),record.quality);
        }
        const value=result(g);
        assert(['1-0','0-1','1/2-1/2'].includes(g.result));
        diagnostics.push({sample,yBand,marker:p&&j===2?marks[pos]:null,
          flag,corrected,end,incidents,result:value});
      }
      if(p)pos++;
      if(i===57){
        const seconds=(Date.now()-before)*38286/60000;
        console.log('pilot',role,Math.round(seconds));assert(seconds<3300);
      }
      if((i+3)%3000===0)console.log('verified June games',diagnostics.length);
    }
  }
  assert.equal(offset,raw.rows.length);assert.equal(pos,rows.length);
  assert.equal(hash(json(keys)),parent.membership);assert.equal(diagnostics.length,38286);
  return diagnostics;
}
