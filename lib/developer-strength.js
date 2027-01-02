// The SF19 strength model uses these frozen E283 and E284 predictors as inputs.
// The board features and score transforms follow the archived experiments.
// Never feed in names, results, account ratings, or the opponent's rating.
import {Chess} from './chess.js';

export async function loadStrengthModels(){
  const load=async id=>{
    const response=await fetch(new URL('../data/developer/'+id+'.json.gz',import.meta.url));
    if(!response.ok)throw Error('Missing local rating model');
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  };
  const [scores,style]=await Promise.all([load('e283'),load('e284')]);
  return {scores,style};
}

function estimate(model,row){
  const values={...row.rich};
  for(const [name,mu] of Object.entries(model.impute))values[name]=row.clock[name]??mu;
  if(!model.names.every(k=>Number.isFinite(values[k])))throw Error('Invalid rating features');
  if(model.linear){
    const {coefficients,featureNames,center,scale}=model.linear;
    return coefficients[0]+featureNames.reduce((s,f,j)=>
      s+coefficients[j+1]*(values[f]-center[j])/scale[j],0);
  }
  return model.trees.reduce((sum,node)=>{
    while(node.name)node=values[node.name]<=node.cut?node.left:node.right;
    return sum+node.value;
  },model.initial);
}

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
function position(moves,timeControl,clock){
  const b=new Chess(),rows={w:[],b:[]};
  const [base,inc]=timeControl.split('+').map(Number);
  const known=Array.isArray(clock)&&clock.length===moves.length;
  for(const [i,u] of moves.entries()){
    const color=b.turn(),other=color==='w'?'b':'w',a=rows[color],opts=b._moves();
    const m=opts.find(x=>sq(x.from)+sq(x.to)+(x.promotion||'')===u);
    if(!m)throw Error('Invalid move');
    const {piece:p,from,to}=m,castle=p==='k'&&Math.abs(from-to)===2;
    const prior=b._attacked(other,from),inCheck=b.isCheck(),take=value[m.captured]||0;
    const best=Math.max(0,...opts.filter(x=>x.captured).map(x=>value[x.captured]-
      (b._attacked(other,x.to)?value[x.piece]:0)));
    const material=b.board().flat().filter(Boolean).length;
    b._makeMove(m);
    const check=b.isCheck(),safe=!b._attacked(other,to),protectedBy=b._attacked(color,to);
    const {worst,loose}=risk(b,color,other);
    const exposed=check?0:Math.max(0,worst-take);
    const start=clock?.[i-2],after=clock?.[i];
    const valid=known&&Number.isFinite(after)&&after>=0&&
      (i<2||Number.isFinite(start)&&start>=0&&start+inc>=after);
    const elapsed=i>=2&&valid?start+inc-after:null;
    a.push({ply:i+1,material,p,u,castle,inCheck,take,check,safe,protectedBy,loose,exposed,prior,valid,elapsed,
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
    return {decisions:all,rich,clock:time,complete:a.every(r=>r.valid)&&timed.length>0,keys};
  }
  return {w:side('w'),b:side('b')};
}

function enrich(index,row){
  const rich={...row.rich};
  for(const [kind,keys] of Object.entries(row.keys)){
    let mass=0,signal=0,frequency=0;
    for(const key of keys){
      const x=index[kind][key];if(!x)continue;
      const [n,sum]=x;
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

const cp=s=>s.mate!=null?Math.sign(s.mate)*1500:Math.min(1500,Math.max(-1500,s.cp));
const quantile=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*q)];
const fraction=(rows,fn)=>avg(rows.map(r=>Number(fn(r))));
function features(rows,timeControl){
  const [base,increment]=timeControl.split('+').map(Number);
  const n=rows.length,loss=rows.map(r=>r.loss),cpLoss=rows.map(r=>Math.log1p(r.cpLoss));
  // These covariates use only the mix of roots, length and clock rules.
  // Never condition the peer distribution on a played move's score.
  const context={length:Math.log1p(n),initial:Math.log1p(base),increment:Math.log1p(increment),
    legal:avg(rows.map(r=>Math.log(r.legalChoices))),check:avg(rows.map(r=>r.inCheck)),
    pieces:avg(rows.map(r=>r.material)),balanced:avg(rows.map(r=>r.balanced)),
    draw:avg(rows.map(r=>r.draw)),winning:fraction(rows,r=>r.bestExpected>.95),
    losing:fraction(rows,r=>r.bestExpected<.05)};
  const rich={...context,top:fraction(rows,r=>r.top),near10:fraction(rows,r=>r.cpLoss<=10),
    near30:fraction(rows,r=>r.cpLoss<=30),cpMean:avg(cpLoss),cp90:quantile(cpLoss,.9),
    cpLarge:fraction(rows,r=>r.cpLoss>=100),wdlMean:avg(loss),wdl90:quantile(loss,.9),
    wdlLarge:fraction(rows,r=>r.loss>=.1),wdlWorst:Math.max(...loss)};
  for(const [name,subset] of Object.entries({
    opening:rows.filter(r=>r.ply<=20),middle:rows.filter(r=>r.ply>20&&r.ply<=80),
    late:rows.filter(r=>r.ply>80),balanced:rows.filter(r=>r.balanced),
    complex:rows.filter(r=>r.legalChoices>=30)
  })){
    // Shrink tiny samples toward the side's own game average. An absent
    // phase inherits the overall rate and gets a separate support count.
    rich[name+'Support']=Math.log1p(subset.length);
    for(const [metric,prior,fn] of [['Top',rich.top,r=>Number(r.top)],['Cp',rich.cpMean,r=>Math.log1p(r.cpLoss)],
      ['Loss',rich.wdlMean,r=>r.loss]]){
      rich[name+metric]=(subset.reduce((s,r)=>s+fn(r),0)+5*prior)/(subset.length+5);
    }
  }
  const timed=rows.filter(r=>Number.isFinite(r.seconds));
  const logs=timed.map(r=>Math.log1p(r.seconds));
  const clock={clockCoverage:timed.length/n,clockMean:null,clock90:null,clockSpread:null,
    fast:null,pressure:null,remaining:null};
  if(timed.length){
    clock.clockMean=avg(logs);
    clock.clock90=quantile(logs,.9);
    clock.clockSpread=Math.sqrt(avg(logs.map(v=>(v-clock.clockMean)**2)));
    clock.fast=fraction(timed,r=>r.seconds<=1);
    clock.pressure=fraction(timed,r=>r.remaining<.1);
    clock.remaining=avg(timed.map(r=>r.remaining));
  }
  return {rich,clock};
}

// Compare exact score representations. A saturated WDL or a clipped CP
// loss alone cannot establish equal move value.
function equivalent(a,b){
  if(a.mate!=null||b.mate!=null)return Number.isInteger(a.mate)&&a.mate!==0&&a.mate===b.mate;
  return Number.isFinite(a.cp)&&a.cp===b.cp&&a.wdl?.length===3&&a.wdl.every((x,i)=>x===b.wdl?.[i]);
}

function predict(model,row){
  const plain=estimate(model.plain,row);
  const use=row.complete===true&&Object.keys(model.timed.impute).every(k=>Number.isFinite(row.clock?.[k]));
  const correction=use?100*Math.tanh((estimate(model.timed,row)-plain)/100):0;
  if(!Number.isFinite(plain+correction))throw Error('Non-finite prediction');
  return {value:plain+correction,plain,used:use,correction};
}

function adjust(base,style,center){
  const delta=.68*(style-center)-.40*(base-center);
  return base+450*Math.tanh(delta/450);
}
function combine(prior,plain,timed){
  const base=adjust(prior.plain,plain.value,plain.center);
  if(!prior.used||!timed)return {candidate:base,independent:plain.value,used:false,change:0};
  const proposed=adjust(prior.value,timed.value,timed.center);
  const change=Math.max(-100,Math.min(100,proposed-base));
  return {candidate:base+change,independent:timed.value,used:true,change};
}
function apply(model,row,prior){
  const input=enrich(model.index,row);
  const route=({model,offset,center})=>({value:estimate(model,input)-offset,center});
  return combine(prior,route(model.plain),row.complete&&prior.used?route(model.timed):null);
}

function seconds(value){
  if(typeof value!=='string'||!/^\d+(?::\d{1,2}){1,2}(?:\.\d+)?$/.test(value))return null;
  const a=value.split(':').map(Number);
  return a.slice(1).some(x=>x>=60)?null:a.reduce((n,x)=>n*60+x,0);
}

// Shared feature transforms for the opt-in SF19 direct comparison.
export {position,features,estimate,predict,apply,equivalent};

export function estimateStrength({positions,bests,calibrated,clocks,headers},models){
  const result={};
  if(positions[0]?.fen!==new Chess().fen())return result;
  const tc=/^(\d+)(?:\+(\d+))?$/.exec(String(headers?.TimeControl||''));
  const known=tc&&(+tc[1]>0||+tc[2]>0);
  // A fixed comparison scenario for unrated bot sheets without a time control.
  const control=known?tc[1]+'+'+(tc[2]||0):'180+0';
  const moves=positions.slice(1).map(p=>p.from+p.to+(p.promotion||''));
  const clock=known&&clocks?.length===positions.length?clocks.slice(1).map(seconds):null;
  const styles=position(moves,control,clock);
  for(const color of ['w','b']){
    const side=calibrated[color],style=styles[color],decisions=style.decisions;
    if(!side?.complete||!side.ratingMethod||decisions.length<10)continue;
    const rows=side.ratingMoves.filter(r=>r.eligible);
    if(rows.length!==decisions.length||rows.length!==side.decisions)continue;
    const engine=rows[0].engine;
    if(!models.scores[engine]||!rows.every((r,i)=>r.engine===engine&&r.ply===decisions[i].ply))continue;
    const evidence=rows.map((r,i)=>{
      const d=decisions[i],{best,played}=bests[r.ply-1].ratingEvidence;
      return {...r,top:r.top||equivalent(best,played),cpLoss:Math.max(0,cp(best)-cp(played)),
        inCheck:Number(d.inCheck),material:d.material,balanced:Number(Math.abs(cp(best))<=100),
        draw:best.mate!=null?0:best.wdl[1]/1000,seconds:d.elapsed,remaining:d.remaining};
    });
    const data=features(evidence,control);
    const complete=!!clock&&clock.every(v=>Number.isFinite(v)&&v>=0)
      &&evidence.every(r=>r.ply===(color==='w'?1:2)||Number.isFinite(r.seconds))&&data.clock.clockCoverage>0;
    const prior=predict(models.scores[engine],{...data,complete});
    const {candidate,used}=apply(models.style,style,prior);
    if(Number.isFinite(candidate))result[color]={value:candidate,used,assumed:!known};
  }
  return result;
}
