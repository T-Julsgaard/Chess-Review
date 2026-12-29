// Board and timing evidence only. No account, rating or outcome parameters.
import assert from 'node:assert/strict';
const value={p:1,n:3,b:3,r:5,q:9,k:100};
const sq=i=>'abcdefgh'[i%16]+(8-(i>>4));
const avg=(a,f=x=>x)=>a.reduce((s,x)=>s+Number(f(x)),0)/(a.length||1);
const cap=x=>Math.min(x,9);
const pieces='pnbrqk';
function risk(b,color,enemy){
  // Rough exchange exposure. This intentionally does not analyze pins or
  // follow-up tactics. Checking moves are handled separately.
  let worst=0,loose=0;
  for(let j=0;j<120;j++){
    if(j&8){j+=7;continue}
    const p=b._board[j];
    if(p?.color!==color||p.type==='k')continue;
    const defended=b._attacked(color,j);
    if(!defended&&p.type!=='p')loose++;
    const v=value[p.type];
    if(defended&&v<=1)continue;
    if(!b._attacked(enemy,j))continue;
    const cost=defended?Math.min(...b._attacked(enemy,j,true).map(s=>value[b.get(s).type])):0;
    worst=Math.max(worst,v-cost);
  }
  return {worst,loose};
}
export function position(Chess,moves,timeControl,clock){
  const b=new Chess(),rows={w:[],b:[]};
  const [base,inc]=timeControl.split('+').map(Number);
  const known=Array.isArray(clock)&&clock.length===moves.length;
  for(const [i,u] of moves.entries()){
    const color=b.turn(),other=color==='w'?'b':'w',a=rows[color],opts=b._moves();
    const m=opts.find(x=>sq(x.from)+sq(x.to)+(x.promotion||'')===u);
    assert(m,'Invalid move');
    const {piece:p,from,to}=m,castle=p==='k'&&Math.abs(from-to)===2;
    const prior=b._attacked(other,from),inCheck=b.isCheck(),take=value[m.captured]||0;
    const best=Math.max(0,...opts.filter(x=>x.captured).map(x=>value[x.captured]-
      (b._attacked(other,x.to)?value[x.piece]:0)));
    b._makeMove(m);
    const check=b.isCheck(),safe=!b._attacked(other,to),protectedBy=b._attacked(color,to);
    const {worst,loose}=risk(b,color,other);
    const exposed=check?0:Math.max(0,worst-take);
    const start=clock?.[i-2],after=clock?.[i];
    const valid=known&&Number.isFinite(after)&&after>=0&&
      (i<2||Number.isFinite(start)&&start>=0&&start+inc>=after);
    const elapsed=i>=2&&valid?start+inc-after:null;
    a.push({p,u,castle,inCheck,take,check,safe,protectedBy,loose,exposed,prior,valid,elapsed,
      moves:opts.length,remaining:start/(base||inc),miss:best>take&&!check,
      gain:take>0&&(safe||take>value[p]),repeat:a.at(-1)?.u.slice(2,4)===u.slice(0,2),
      recapture:take>0&&moves[i-1]?.slice(2,4)===u.slice(2,4),
      advance:(color==='w'?1:-1)*((from>>4)-(to>>4)),file:to%16,
      develop:'bn'.includes(p)&&[0,7].includes(from>>4),
      distance:Math.max(Math.abs(from%16-to%16),Math.abs((from>>4)-(to>>4)))});
  }
  function side(color){
    const a=rows[color],early=a.slice(0,10),all=a.filter(r=>r.moves>1);
    const rich={length:Math.log(a.length),initial:Math.log1p(base),increment:Math.log1p(inc),
      mobility:avg(all,r=>Math.log(r.moves)),castle:Math.max(0,20-(a.findIndex(r=>r.castle)+1||20)),
      central:avg(early.slice(0,4),r=>r.p==='p'&&[3,4].includes(r.file)),
      earlyQueen:avg(early,r=>r.p==='q'),development:avg(early,r=>r.develop),
      earlyRepeat:avg(early,r=>r.repeat),edge:avg(early,r=>r.p==='p'&&[0,7].includes(r.file)),
      earlyPawns:avg(early,r=>r.p==='p'),earlyTakes:avg(early,r=>r.take>0),
      fileCenter:avg(all,r=>Math.abs(r.file-3.5)),progress:avg(all,r=>r.advance),
      range:avg(all,r=>r.distance),captures:avg(all,r=>r.take>0),trade:avg(all,r=>r.recapture),
      exchange:avg(all,r=>r.take===value[r.p]),profit:avg(all,r=>r.gain),miss:avg(all,r=>r.miss),
      undefended:avg(all,r=>r.loose),unsafe:avg(all,r=>!r.safe),support:avg(all,r=>r.protectedBy),
      withdraw:avg(all,r=>r.prior&&r.safe),repeat:avg(all,r=>r.repeat),inCheck:avg(all,r=>r.inCheck),
      givesCheck:avg(all,r=>r.check),loss:avg(all,r=>cap(r.exposed)),minorLoss:avg(all,r=>r.exposed>=3),
      pawnLoss:avg(all,r=>r.exposed===1),worst:Math.max(0,...all.map(r=>r.exposed))};
    for(const p of pieces)rich['piece_'+p]=avg(all,r=>r.p===p);
    const timed=all.filter(r=>r.elapsed!=null),open=timed.slice(0,8),log=r=>Math.log1p(r.elapsed);
    const typical=avg(timed,log);
    const time={typical,early:avg(open,log),earlyZero:avg(open,r=>r.elapsed===0),
      earlyQuick:avg(open,r=>r.elapsed<=1),instant:avg(timed,r=>r.elapsed===0),
      quick:avg(timed,r=>r.elapsed<=1),long:avg(timed,r=>r.elapsed>=10),
      spread:Math.sqrt(avg(timed,r=>(log(r)-typical)**2)),pressure:avg(timed,r=>r.remaining<.1),
      remaining:avg(timed,r=>r.remaining),recaptureTime:avg(timed.filter(r=>r.recapture),log),
      quietTime:avg(timed.filter(r=>!r.take&&!r.inCheck),log)};
    const keys={line:[],single:[],sequence:[],local:[]};
    for(let i=0;i<Math.min(12,a.length);i++){
      const j=2*i+Number(color==='b'),u=a[i].u;
      keys.line.push(moves.slice(0,j+1).join(''));
      keys.single.push(color+i+u);
      if(i)keys.sequence.push(color+a[i-1].u+u);
      if(j)keys.local.push(color+moves[j-1]+u);
    }
    for(const k of Object.keys(keys))keys[k]=[...new Set(keys[k])];
    return {rich,clock:time,complete:a.every(r=>r.valid)&&timed.length>0,keys};
  }
  return {w:side('w'),b:side('b')};
}

// Only training labels contribute. Keys are unique within a side and
// color-specific (line keys distinguish color by the ply count).
export function book(rows){
  const index={};
  for(const row of rows){
    assert(row.split==='train'&&Number.isFinite(row.ratingTarget));
    for(const [kind,keys] of Object.entries(row.keys)){
      const map=index[kind]??={};
      for(const k of keys){
        const x=map[k]??=[0,0];x[0]++;x[1]+=row.ratingTarget;
      }
    }
  }
  for(const map of Object.values(index))for(const k of Object.keys(map))if(map[k][0]<2)delete map[k];
  return index;
}
export function enrich(index,row,training=false){
  const rich={...row.rich};
  if(training)assert(row.split==='train');
  for(const [kind,keys] of Object.entries(row.keys)){
    let mass=0,signal=0,frequency=0;
    for(const key of keys){
      const x=index[kind][key];if(!x)continue;
      const n=x[0]-Number(training),sum=x[1]-(training?row.ratingTarget:0);
      if(n<2)continue;
      frequency+=Math.log1p(n);
      mass+=n/(n+12);
      signal+=(sum-1650*n)/(n+12);
    }
    rich[kind+'Support']=mass;
    rich[kind+'Frequency']=frequency;
    rich[kind+'Strength']=signal/(1+mass);
  }
  return {...row,rich};
}
