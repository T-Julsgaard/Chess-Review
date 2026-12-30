import assert from 'node:assert/strict';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';

export const bucket=x=>x>=.25?'large':x>=.05?'moderate':'small';
export function cross(out,a,b,event,same){
  for(const key of ['all',event.adverse?'capture':'other',
    ...['missedMate','offeredMate','mate'].filter(k=>event[k])]){
    const cell=out[key]??={n:0,sameBest:0,top18:0,top19:0,bothLarge:0,only18:0,only19:0,matrix:{}};
    cell.n++;cell.sameBest+=Number(same);cell.top18+=Number(a.top);cell.top19+=Number(b.top);
    const x=bucket(a.loss),y=bucket(b.loss),pair=x+'_'+y;
    cell.matrix[pair]=(cell.matrix[pair]??0)+1;
    if(x==='large'&&y==='large')cell.bothLarge++;
    else if(x==='large')cell.only18++;
    else if(y==='large')cell.only19++;
  }
}
export function compare(out,Chess,g,color,roots,moves,raw19,others,quality){
  const events=audit(Chess,g.moves,color).events;
  assert.equal(events.length,moves.length);
  for(const [name,source] of Object.entries(others)){
    const packed=source.get(g.id);
    assert.equal(!!packed,name==='nodes18'||!!g.depth);
    if(!packed)continue;
    const a=decisions(packed,roots,g.moves,quality);
    for(const [i,m] of moves.entries()){
      const j=roots[i].ply;
      cross(out[name],a[i],m,events[i],packed[j][0][0]===raw19[j][0][0]);
    }
  }
}
