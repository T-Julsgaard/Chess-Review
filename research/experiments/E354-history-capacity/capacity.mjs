import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const hash=s=>createHash('sha256').update(s).digest('hex');
const copy=x=>Buffer.from(x).toString();
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const steps=['appearances','later','sameControl','eligible','newGame','freshOpponent','unique','legal'];
const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[+(y>=800)+(y>=1000)+(y>=1400)+(y>=1800)+(y>=2000)];
const plus=(a,f)=>a.reduce((s,v)=>s+f(v),0);

export function cohort(games){
  const pool=new Map();
  assert(games.length%3===0);
  for(let i=0;i<games.length;i+=3){
    const group=games.slice(i,i+3),[a]=group;
    assert(['fit','cal'].includes(a.role)&&!pool.has(a.focal)&&a.weight>=1);
    assert(a.sample==='general'||a.role==='fit'&&['lower','below'].includes(a.sample));
    const opponents=new Set();
    for(const [j,g] of group.entries()){
      for(const field of ['role','focal','sample','weight','timeControl'])assert.equal(g[field],a[field]);
      assert(g.sourceMonth==='2026-06'&&(!j||g.at>group[j-1].at));
      assert(g.players.length===2&&g.players.some(p=>p.id===g.focal));
      opponents.add(g.players.find(p=>p.id!==g.focal).id);
    }
    assert.equal(opponents.size,3);
    const y=a.players.find(p=>p.id===a.focal).rating;
    assert(y>=400&&y<2500);
    pool.set(a.focal,{key:hash('E354:'+a.focal),role:a.role,sample:a.sample,weight:a.weight,
      control:a.timeControl,last:group[2].at,band:band(y),count:each(steps,()=>0),options:[]});
  }
  return pool;
}

// Metadata parser already enforces rated standard blitz, known identities,
// supported time control and result syntax. No outcome enters this function.
export function screen(pool,blocked,seen,g,tags,validate){
  for(const [i,p] of g.players.entries()){
    const item=pool.get(p.id);
    if(!item)continue;
    const c=item.count;
    c.appearances++;
    const time=tags.UTCTime;
    if(!/^\d{2}:\d{2}:\d{2}$/.test(time))continue;
    const at=g.date+' '+time;
    if(at<=item.last)continue;
    c.later++;
    if(g.timeControl!==item.control)continue;
    c.sameControl++;
    const other=g.players[1-i];
    if(tags.WhiteTitle==='BOT'||tags.BlackTitle==='BOT'||tags.Termination!=='Normal'||
      p.rating>=2500||other.rating>=2500||Math.abs(p.rating-other.rating)>200)continue;
    c.eligible++;
    if(blocked.blockedGame(g.id))continue;
    c.newGame++;
    if(blocked.blockedPlayer(other.id))continue;
    assert(!pool.has(other.id));
    c.freshOpponent++;
    if(seen.has(g.id))continue;
    const id=copy(g.id);
    seen.add(id);
    c.unique++;
    const legal=validate();
    if(!legal)continue;
    assert.equal(legal.id,id);
    assert.equal(legal.players[i].id,p.id);
    assert.equal(legal.players[1-i].id,other.id);
    const decisions=legal.decisionCounts[p.color];
    assert(Number.isInteger(decisions)&&decisions>=10&&decisions<=200);
    c.legal++;
    item.options.push({id,other:copy(other.id),at:copy(at),decisions,proof:legal.locator.sha256});
  }
}

// Bounded depth, exact single-history feasibility. All options for a player
// are sorted before the search. Only consult the global set, never mutate it.
export function earliest(options,n,reserved){
  assert(Number.isInteger(n)&&n>=1&&n<=3);
  const picked=[];
  function search(from){
    if(picked.length===n)return true;
    for(let i=from;i<=options.length-(n-picked.length);i++){
      const v=options[i];
      if(reserved.has(v.other)||picked.some(x=>x.other===v.other||x.at>=v.at))continue;
      picked.push(v);
      if(search(i+1))return true;
      picked.pop();
    }
    return false;
  }
  return search(0)?picked:[];
}

export function assign(pool){
  const rows=[...pool.values()].sort((a,b)=>cmp(a.key,b.key));
  const reserved=new Set(),games=new Set();
  for(const [i,r] of rows.entries()){
    assert(i===0||rows[i-1].key<r.key);
    r.options.sort((a,b)=>cmp(a.at,b.at)||cmp(a.id,b.id));
    assert.equal(r.options.length,r.count.legal);
    r.selected=[];
    r.independent=0;
    for(let n=3;n>=1;n--)if(earliest(r.options,n,reserved).length){
      r.independent=n;break;
    }
  }
  for(const n of [3,2,1])for(const r of rows){
    if(r.selected.length||r.independent<n)continue;
    r.selected=earliest(r.options,n,reserved);
    for(const x of r.selected){
      assert(!reserved.has(x.other)&&!games.has(x.id)&&!pool.has(x.other)&&x.at>r.last);
      reserved.add(x.other);games.add(x.id);
    }
  }
  assert.equal(plus(rows,r=>r.selected.length),reserved.size);
  return rows;
}

function report(rows){
  const sum=f=>plus(rows,f),weight=rows.every(r=>r.sample==='general')?sum(r=>r.weight):null;
  const opportunities=each(steps,k=>sum(r=>r.count[k]));
  const horizons=each([4,5,6],h=>{
    const n=h-3;
    const stages={...each(steps,k=>sum(r=>+(r.count[k]>=n))),
      distinct:sum(r=>+(r.independent>=n)),assigned:sum(r=>+(r.selected.length>=n))};
    const lost={};
    let previous=rows.length;
    for(const [k,v] of Object.entries(stages)){
      assert(v<=previous);lost[k]=previous-v;previous=v;
    }
    const selected=rows.filter(r=>r.selected.length>=n);
    return {stages,lost,rate:rows.length?stages.assigned/rows.length:null,
      weightedRate:weight?plus(selected,r=>r.weight)/weight:null,
      extraGames:n*stages.assigned,
      decisions:plus(selected,r=>plus(r.selected.slice(0,n),v=>v.decisions))};
  });
  return {players:rows.length,weight,opportunities,horizons};
}

export function capacity(pool){
  const rows=assign(pool);
  const groups={fit:rows.filter(r=>r.role==='fit'),cal:rows.filter(r=>r.role==='cal')};
  groups.fitGeneral=groups.fit.filter(r=>r.sample==='general');
  groups.fitSupplement=groups.fit.filter(r=>r.sample!=='general');
  const coverage=each(Object.keys(groups),k=>{
    const a=groups[k];
    return {all:report(a),...each(bands,b=>report(a.filter(r=>r.band===b))),
      beginner:report(a.filter(r=>bands.indexOf(r.band)<2)),
      intermediate:report(a.filter(r=>['midLow','midHigh'].includes(r.band)))};
  });
  const thresholds=each([4,5,6],h=>each(['distinct','assigned'],stage=>
    bands.slice(0,5).filter(b=>coverage.cal[b].horizons[h].stages[stage]<25)));
  const allocation=hash(JSON.stringify(rows.map(r=>[r.key,r.role,r.selected.map(x=>[x.id,x.proof])])));
  return {coverage,thresholds,allocation};
}
