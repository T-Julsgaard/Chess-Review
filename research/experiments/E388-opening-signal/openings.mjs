import assert from 'node:assert/strict';
import {fold} from '../E380-tail-information/tails.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {hash} from '../E281-paired-accuracy/panel.mjs';

const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const sides=['own','opposite'];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const band=y=>['below','lower','midLow','midHigh','upper','high'][[800,1000,1400,1800,2000].filter(c=>y>=c).length];

export function prefixes(moves,color){
  assert(['w','b'].includes(color)&&moves.length>=8);
  const own=[],opposite=[];
  let key='';
  for(let i=0;i<8;i++){
    const played=moves[i];
    assert(/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(played));
    (i%2===Number(color==='b')?own:opposite).push([key,played]);
    key+=played+' ';
  }
  return {own,opposite};
}

export function adjustment(parent,n,sum){
  assert(n>=1&&parent.n>=n&&Number.isFinite(sum)&&Number.isFinite(parent.sum));
  if(parent.n<100||n<20||parent.n-n<20)return null;
  return n/(n+50)*(sum/n-parent.sum/parent.n);
}

export function fit(rows,side){
  assert(sides.includes(side));
  const table=new Map();
  for(const {y,B,slots} of rows){
    const value=y-B;
    assert(Number.isFinite(value));
    for(const [key,move] of slots[side]){
      if(!table.has(key))table.set(key,{n:0,sum:0,children:new Map()});
      const p=table.get(key);
      if(!p.children.has(move))p.children.set(move,{n:0,sum:0});
      const c=p.children.get(move);
      p.n++;p.sum+=value;c.n++;c.sum+=value;
    }
  }
  const retained=new Map();
  for(const [key,p] of table)for(const [move,{n,sum}] of p.children){
    const amount=adjustment(p,n,sum);
    if(amount!==null)retained.set(key+move,amount);
  }
  const proof={groups:retained.size,digest:hash(JSON.stringify([...retained]))};
  function score(slots){
    assert.equal(slots.length,4);
    const values=slots.map(([key,move])=>retained.get(key+move));
    const delta=mean(values.map(v=>v??0));
    return {delta,hits:values.filter(v=>v!==undefined).length};
  }
  return {score,proof};
}

export function crossfit(rows){
  const general=rows.filter(r=>r.sample==='general'),all=[],proof=[];
  const observed=new Set();
  for(let f=0;f<=5;f++){
    const training=general.filter((r,i)=>fold(i)!==f);
    const held=f===5?rows.filter(r=>r.sample!=='general'):general.filter((r,i)=>fold(i)===f);
    const group=new Set(training);
    assert.equal(training.length,group.size);
    const models=each(sides,k=>fit(training,k));
    proof.push({fold:f,train:training.length,held:held.length,...each(sides,k=>models[k].proof)});
    for(const row of held){
      assert(!group.has(row)&&!observed.has(row));
      observed.add(row);
      const scores=each(sides,k=>models[k].score(row.slots[k]));
      const {y,B,current,sample,color}=row;
      all.push({y,B,current,sample,color,band:band(y),hits:each(sides,k=>scores[k].hits),
        ...each(sides,k=>B+scores[k].delta)});
    }
  }
  assert.equal(observed.size,rows.length);
  return {all,proof};
}

function support(rows){
  const groups=['general','below','lower','midLow','midHigh','upper','high'];
  return each(groups,g=>{
    const part=rows.filter(r=>g==='general'||r.band===g);
    const details=each(sides,k=>{
      const bins=[0,0,0,0,0];
      for(const row of part)bins[row.hits[k]]++;
      return {bins,active:part.length-bins[0],movement:part.length?mean(part.map(r=>Math.abs(r[k]-r.B))):null};
    });
    return {n:part.length,...details};
  });
}
const pair=(rows,a,b,reps)=>audit(rows.map(r=>({weight:1,y:r.y,base:r[b],next:r[a]})),reps);
function report(rows,reps){
  return {support:support(rows),vsB:pair(rows,'own','B',reps),
    vsCurrent:pair(rows,'own','current',reps),vsOpponent:pair(rows,'own','opposite',reps),
    opponentVsB:pair(rows,'opposite','B',reps)};
}
export function screen(general,color,transfer){
  const info=[],point=[];
  for(const k of ['below','lower','midLow','midHigh','upper']){
    const s=general.support[k];
    if(s.n<50||s.own.active*2<s.n)info.push(k+' support');
  }
  if(general.vsB.under2000.gain.gain<2)info.push('minimum two points');
  for(const k of ['vsB','vsOpponent'])if(!(general[k].under2000.gain.lower>0))info.push(k+' lower limit');
  for(const k of ['w','b'])if(!(color[k].under2000.gain.gain>0))info.push(k+' gain');
  for(const g of ['below','lower']){
    const a=general.vsB[g].gain;
    if(a.gain<10||!(a.lower>0))point.push(g+' target');
  }
  for(const k of ['vsB','vsCurrent']){
    for(const g of ['below','lower','midLow','midHigh']){
      const a=general[k][g];
      if(a.gain.gain<0||a.next.shownMae>a.base.shownMae)point.push(k+' '+g+' regression');
    }
    for(const scale of ['raw','shown'])for(const [name,q] of Object.entries({general,...transfer})){
      if(q[k].general[scale].sampled.further)point.push(k+' '+scale+' '+name+' further');
    }
  }
  return {info,point,worthStudying:!info.length,passesPoint:!info.length&&!point.length};
}
export function evaluate(all,reps=5000){
  const rows=all.filter(r=>r.sample==='general'),general=report(rows,reps);
  const transfer=each(['below','lower'],k=>report(all.filter(r=>r.sample===k),reps));
  const color=each(['w','b'],k=>pair(rows.filter(r=>r.color===k),'own','B',reps));
  return {general,color,transfer,screen:screen(general,color,transfer)};
}
