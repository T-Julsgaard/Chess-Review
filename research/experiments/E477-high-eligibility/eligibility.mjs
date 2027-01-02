import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {attach,views} from '../E475-king-safety/safety.mjs';
import {audit,contrast,screen} from '../E476-single-game-consensus/consensus.mjs';

const modes=['moves','peers'];
const types=['unsupported','high','low','mate','repeat','single','split','free'];
const count=(rows,pick)=>rows.filter(pick).length;
const rms=(g,m)=>g.signal[m].p!==null&&g.signal[m].p>=.90-1e-12;
const top=v=>v!==null&&v>=.90-1e-12;
export function classify(raw,{lostMate,severe,all}){
  assert([1,0,-1,null].includes(raw));
  const joint=count(all,v=>v>=.30-1e-12);
  assert(!joint||severe);
  if(raw!==0)return raw===null?'unsupported':raw===1?'high':'low';
  if(lostMate)return 'mate';
  return joint>=2?'repeat':joint?'single':severe?'split':'free';
}

export function enrich(rows,k,players,details,profiles){
  assert.equal(profiles.length,details.length);
  for(const [j,p] of players.entries()){
    if(p.y>=1800)continue;
    const r=rows[k++];
    for(const [t,g] of r.games.entries()){
      const i=3*j+t;
      const v=profiles[i],l=p.games[t].legacy;
      assert.equal(v.severe,l.severe);assert.equal(v.lostMate,l.lostMate);
      assert.equal(v.all.length,g.n);assert.equal(g.old,l.raw);
      g.type=classify(g.old,v);
      g.both=details[i].base.every(top);
      assert.equal(g.eligible,g.type==='free');
      assert(!g.both||g.vote);
    }
  }
  return k;
}

export const safe=g=>!g.risk.realized&&!g.unproved&&g.status!=='offer';
const allow={
  original:g=>g.type==='free',
  joint:g=>['free','split'].includes(g.type),
  relaxed:g=>['free','split','single','repeat'].includes(g.type)
};

export function describe(pool){
  const tally=rows=>({n:rows.length,safe:count(rows,safe),both:count(rows,g=>g.both),
    vote:count(rows,g=>g.vote),moves:count(rows,g=>rms(g,'moves')),peers:count(rows,g=>rms(g,'peers')),
    overlap:count(rows,g=>modes.every(m=>rms(g,m))),
    movesVote:count(rows,g=>g.vote&&rms(g,'moves')),peersVote:count(rows,g=>g.vote&&rms(g,'peers')),
    safeMoves:count(rows,g=>safe(g)&&rms(g,'moves')),safePeers:count(rows,g=>safe(g)&&rms(g,'peers')),
    safeVote:count(rows,g=>safe(g)&&g.vote),
    ...audit(rows,()=>1)});
  const bins=each(types,key=>tally(pool.filter(g=>g.type===key)));
  assert.equal(Object.values(bins).reduce((s,t)=>s+t.n,0),pool.length);
  return bins;
}

export function choose(g,m,solo,increment){
  const ok=increment?g.type==='split':allow.joint(g);
  return Number(ok&&rms(g,m)&&(solo||g.vote));
}

// Only the audit uses pair identity and future outcomes. Never call this
// predictor at inference time. The second side always receives zero.
export function ceiling(pairs,gate,pick,seed){
  const winners=new Set(pairs.map(p=>p.pair[0]));
  return contrast(pairs,g=>Number(winners.has(g)&&gate(g)&&safe(g)&&pick(g)),seed);
}

export function evaluate(rows,games,proofs,check){
  let seed=477;
  const players=attach(rows,games,proofs).map((p,i)=>({...p,
    games:rows[i].games,weight:rows[i].weight,stratum:rows[i].stratum}));
  const cells=each(Object.keys(check.cells),key=>{
    const ref=check.cells[key],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    assert.equal(set.length,ref.players);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair);
    const all=describe(pool),cleaner=describe(pairs.map(p=>p.pair[0])),worse=describe(pairs.map(p=>p.pair[1]));
    assert.equal(all.free.n,ref.eligible);
    assert.equal(all.unsupported.n,ref.unsupported);assert.equal(all.low.n,ref.low);
    assert.equal(all.high.n,ref.original.games.n);
    const exceptional=pairs.filter(p=>p.exceptional);
    const tests={all:()=>true,moves:g=>rms(g,'moves'),peers:g=>rms(g,'peers'),
      movesVote:g=>g.vote&&rms(g,'moves'),peersVote:g=>g.vote&&rms(g,'peers')};
    const upper=each(Object.keys(allow),policy=>each(Object.keys(tests),test=>{
      const best=a=>ceiling(a,allow[policy],tests[test],seed++);
      return {all:best(pairs),exceptional:best(exceptional)};
    }));
    const methods=each(modes,m=>each(['vote','solo'],rule=>{
      const solo=rule==='solo';
      return each(['extra','combined'],stage=>{
        const pick=g=>choose(g,m,solo,stage==='extra');
        const additions=audit(pool,pick);
        const old=ref[m][solo?'solo':'add'];
        if(stage==='combined')assert.equal(additions.n,old.games.n+count(pool,g=>choose(g,m,solo,true)));
        else assert.equal(additions.n,count(pool,g=>g.type==='split'&&pick(g)));
        return {games:additions,alreadyBoth:count(pool,g=>g.both&&pick(g)),
          all:contrast(pairs,pick,seed++),exceptional:contrast(exceptional,pick,seed++),
          incomplete:contrast(pairs.filter(p=>p.pair.some(g=>g.unsupported)),pick),
          symmetric:contrast(pairs.filter(p=>views.symmetric(p.pair)),pick)};
      });
    }));
    return {sample,band,all,cleaner,worse,upper,methods};
  });
  assert.equal(Object.values(cells).reduce((s,c)=>s+check.cells[c.sample+'-'+c.band].players,0),rows.length);
  const gates=each(modes,m=>each(['vote','solo'],rule=>each(['extra','combined'],stage=>
    screen(Object.values(cells).map(c=>({sample:c.sample,band:c.band,...c.methods[m][rule][stage]}))))));
  return {cells,gates};
}
