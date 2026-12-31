import {contrast} from '../E293-strength-performance/performance.mjs';
import {exceptional} from './metrics.mjs';

// Added after the primary comparison. Explain direction without changing any rule.
export function disagreements(groups){
  const pairs=groups.map(contrast).filter(Boolean);
  const strict=p=>p.some(r=>r.q.trim);
  const recovery=p=>p.some(r=>r.recovery);
  const other=p=>p.some(r=>r.long&&!r.q.trim);
  const classify=p=>strict(p)?'strict':other(p)?'otherEnding':recovery(p)?'recovered':'remaining';
  const credit=([a,b],k)=>Math.sign(a[k].shown-b[k].shown);
  const compare=(selected,ctrl)=>{
    const cells=[[0,0,0],[0,0,0],[0,0,0]];
    let up=0,down=0;
    for(const p of selected){
      const x=credit(p,ctrl),y=credit(p,'fiveSoft');
      cells[x+1][y+1]++;
      if(y>x)up++;
      if(y<x)down++;
    }
    const gain=cells[0][2]-cells[2][0]+.5*(cells[0][1]+cells[1][2]-cells[1][0]-cells[2][1]);
    return {n:selected.length,up,down,gain,cells};
  };
  const slices={all:pairs,exceptional:pairs.filter(exceptional),anyRecovery:pairs.filter(recovery)};
  for(const k of ['strict','otherEnding','recovered','remaining'])slices[k]=pairs.filter(p=>classify(p)===k);
  return Object.fromEntries(Object.entries(slices).map(([k,s])=>[k,{
    hard:compare(s,'ending'),uncompressed:compare(s,'five'),current:compare(s,'shipped')
  }]));
}
