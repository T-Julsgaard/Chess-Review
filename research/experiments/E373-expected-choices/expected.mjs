import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {choices,names} from '../E346-choice-habits/choices.mjs';
import {order,evidence} from '../E346-choice-habits/logit.mjs';

export const tolerance=1e-12;
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
const probability=p=>Number.isFinite(p)&&p>=0&&p<=1;

// This boundary takes only the policy, legal board features, legal UCIs
// in the same order and the unrestricted recommendation.
export function expected(w,options,legal,best){
  assert(w.length===names.length&&w.every(Number.isFinite));
  assert(legal.length>1&&legal.length===options.length);
  const target=legal.indexOf(best);
  assert(target>=0);
  let largest=-Infinity;
  const scores=new Float64Array(legal.length);
  for(let i=0;i<legal.length;i++){
    const x=options[i];
    assert.equal(x.length,w.length);
    let dot=0;
    for(let j=0;j<w.length;j++){
      assert(typeof x[j]==='number'&&Math.abs(x[j])<=1);
      dot+=w[j]*x[j];
    }
    scores[i]=dot;
    if(dot>largest)largest=dot;
  }
  let sum=0;
  for(let i=0;i<scores.length;i++)sum+=Math.exp(scores[i]-largest);
  const p=Math.exp(scores[target]-largest)/sum;
  assert(probability(p));
  return p;
}

export const recommendations=packed=>packed.map(pair=>pair===null?null:pair[0][0]);

export function opportunities(Chess,line,color,bests,weights,index){
  assert.equal(line.length,bests.length);
  const policy=weights[1-(order(index)&1)];
  assert.equal(policy.length,3);
  const decisions=choices(Chess,line,color),roots=[];
  // Replay independently to map each recommendation into the option
  // order. No scored-move index goes into expected().
  const board=new Chess();
  for(let ply=0;ply<line.length;ply++){
    const moves=board._moves(),legal=moves.map(uci);
    if(board.turn()===color&&legal.length>1){
      const d=decisions[roots.length];
      assert.equal(d.ply,ply);
      const p=expected(policy[1],d.options,legal,bests[ply]);
      roots.push({p,ply,n:legal.length});
      assert.equal(legal[d.played],line[ply]);
    }else assert.equal(bests[ply],null);
    const played=legal.indexOf(line[ply]);
    assert(played>=0);
    board._makeMove(moves[played]);
  }
  assert.equal(roots.length,decisions.length);
  // Separate check against the archived E346 summaries of actual choices.
  return {roots,check:evidence(policy,decisions)};
}

export function cell(rows){
  const n=rows.length;
  assert(rows.every(({p,e})=>probability(p)&&(e===0||e===1)));
  const avg=mean(rows.map(r=>r.p)),errors=rows.reduce((s,r)=>s+r.e,0);
  const variance=mean(rows.map(r=>(r.p-avg)**2));
  let pairs=0,upper=0,lower=0,product=0;
  for(let i=0;i<n;i++){
    const a=rows[i];
    product+=(a.p-avg)*(a.e-errors/n);
    for(let j=0;j<i;j++){
      const b=rows[j];
      if(Math.abs(a.p-b.p)<=tolerance)continue;
      pairs++;
      upper+=a.p>b.p?a.e:b.e;
      lower+=a.p>b.p?b.e:a.e;
    }
  }
  return {margins:{n,avg,variance,errors,pairs},ties:n*(n-1)/2-pairs,
    signal:pairs?{association:product/(n+5),upper:upper/pairs,lower:lower/pairs}:null};
}

export function phases(roots,moves){
  assert(roots.length>0&&roots.length===moves.length);
  const groups=[[],[]];
  for(const [i,{ply,n,p}] of roots.entries()){
    const m=moves[i];
    assert(Number.isInteger(ply)&&ply>=0&&(!i||ply>roots[i-1].ply));
    assert(probability(p)&&Number.isInteger(n)&&n>=2);
    assert(m.eligible===true&&m.ply===ply+1&&n===m.legalChoices);
    assert(probability(m.bestExpected)&&probability(m.loss)&&m.loss<=m.bestExpected+tolerance);
    if(m.bestExpected>.05&&m.bestExpected<.95){
      groups[Number(ply>=20)].push({p,e:Number(m.loss>=.10-tolerance)});
    }
  }
  return groups.map(cell);
}

const fields=['association','upper','lower'];
const average=a=>Object.fromEntries(fields.map(k=>[k,mean(a.map(r=>r[k]))]));

export function history(games){
  assert(games.length===3&&games.every(g=>g.length===2));
  const margins={},valid=[];
  let roots=0,ties=0,pairs=0;
  for(const [j,g] of games.entries()){
    const sample=[];
    for(const [k,c] of g.entries()){
      for(const [key,value] of Object.entries(c.margins))margins['opp'+j+k+'_'+key]=value;
      roots+=c.margins.n;ties+=c.ties;pairs+=c.margins.pairs;
      if(c.signal)sample.push(c.signal);
    }
    if(sample.length)valid.push(average(sample));
  }
  const {association,upper,lower}=average(valid);
  assert(Object.keys(margins).length===30&&Object.values(margins).every(Number.isFinite));
  assert([association,upper,lower].every(Number.isFinite));
  return {margins,association,upper,lower,games:valid.length,roots,ties,pairs};
}
