import assert from 'node:assert/strict';

const clip=(x,l=0,h=1)=>Math.max(l,Math.min(x,h));
export const control={weight:0,shrink:0,offset:0,gate:0,cut:0};
export function grid(){
  const options=[];
  for(const weight of [0,.25,.5,.75])
    for(const shrink of [0,.1,.2])
      for(const offset of [0,40,80,120])
        for(const [gate,cut] of [[0,0],[.1,150],[.1,300],[.25,200],[.25,350]])
          options.push({weight,shrink,offset,gate,cut});
  return options;
}

// Only move-derived quantities cross this boundary. Apply the same gate with
// clocks hidden. Preserve the high end of E284 and cap the total clock effect.
export function blend({plain, strength, board, risk},setting){
  const {weight,shrink,offset,gate,cut}=setting;
  assert([plain,strength,board.plain,board.timed,risk].every(Number.isFinite));
  assert(Math.abs(strength-plain)<=100+1e-8&&risk>=0&&risk<=1);
  if(!weight&&!shrink&&!offset&&!cut)return {plain,timed:strength};
  const taper=clip((1900-plain)/350);
  const delta=weight*clip(board.plain-plain,-450,450);
  const low=clip((1450-plain)/350)*clip((1300-board.plain)/300)*clip((risk-gate)/.25);
  const change=taper*(delta+offset+shrink*(1450-plain-delta)-cut*low);
  const clock=clip((1-taper*weight)*(strength-plain)+taper*weight*(board.timed-board.plain),-100,100);
  return {plain:Math.max(400,plain+change),timed:Math.max(400,plain+change+clock)};
}
export function signals(r,e){
  return {plain:r[e].plain,strength:r[e].strength,board:r.board,risk:r.risk};
}
function evaluate(rows,e,setting){
  const stats={};
  for(const k of ['beginner','lower','middle','midLow','midHigh','upper','ordinary'])
    stats[k]={n:0,abs:0,hidden:0,bias:0,falseLow:0};
  for(const r of rows){
    const y=r.rating,{plain,timed}=blend(signals(r,e),setting);
    function add(k){
      const x=stats[k];x.n++;x.abs+=Math.abs(timed-y);x.bias+=timed-y;
      x.hidden+=Math.abs(plain-y);x.falseLow+=Number(timed<800);
    }
    if(y<800)add('beginner');
    else if(y<1000)add('lower');
    if(r.source==='validation'){
      add('ordinary');
      if(y>=1000&&y<1800){add('middle');add(y<1400?'midLow':'midHigh')}
      if(y>=1800)add('upper');
    }
  }
  for(const x of Object.values(stats)){
    assert(x.n);
    for(const k of ['abs','bias','hidden','falseLow'])x[k]/=x.n;
  }
  return stats;
}
export function select(rows,e){
  assert(rows.every(r=>['validation','reference'].includes(r.source)));
  const base=evaluate(rows,e,control);
  const alternatives=grid().map(setting=>{
    const v=evaluate(rows,e,setting),gain=k=>base[k].abs-v[k].abs;
    const safe=gain('middle')>=4&&gain('ordinary')>=0&&gain('lower')>=0&&
      ['midLow','midHigh','upper'].every(k=>gain(k)>=-3)&&
      v.middle.falseLow<=base.middle.falseLow+.005&&v.middle.hidden<=base.middle.hidden+2&&
      Math.abs(v.beginner.bias)<Math.abs(base.beginner.bias)&&v.beginner.hidden<base.beginner.hidden;
    return {setting,stats:v,safe,gain:gain('beginner')};
  });
  const eligible=alternatives.filter(x=>x.safe&&x.gain>0).sort((a,b)=>b.gain-a.gain);
  return {chosen:eligible[0]?.setting??control,eligible:eligible.length,base,alternatives};
}
