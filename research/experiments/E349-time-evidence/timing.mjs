import assert from 'node:assert/strict';

const epsilon=1e-8;
const failed=reason=>({reason});
const first=color=>color==='w'?0:1;
const mean=(rows,f)=>rows.length?rows.reduce((s,x)=>s+f(x),0)/rows.length:0;
const near=(x,y)=>Math.abs(x-y)<=epsilon;

// Check the count-only D025 tag extraction against actual positions in
// the same verified export. Only parse clock values for the focal mover.
export function alignment(text,clock,n,color) {
  assert(color==='w'||color==='b');
  if(!Array.isArray(clock)||clock.length!==n) return 'missing';
  const start=text.search(/^\s*1\.(?!\.)/m);
  if(start<0) return 'mainline';
  const body=text.slice(start);
  if(/[{}]/.test(body.replace(/\{[^{}]*\}/g,''))) return 'mainline';
  let ply=-1,tagged=false;
  for(const [token] of body.matchAll(/\{[^{}]*\}|[^\s{}]+/g)) {
    if(token[0]==='{') {
      const tags=token.match(/\[%clk\b/g);
      if(!tags) continue;
      if(tags.length!==1||ply<0||tagged) return 'alignment';
      tagged=true;
      if(ply%2!==first(color)) continue;
      const parts=token.match(/\[%clk (\d+):([0-5]\d):([0-5]\d(?:\.\d+)?)\]/);
      if(!parts) return 'format';
      const seconds=Number(parts[1])*3600+Number(parts[2])*60+Number(parts[3]);
      if(!Number.isFinite(clock[ply])||!near(seconds,clock[ply])) return 'clock';
    } else {
      const word=token.replace(/^\d+\.{1,3}/,'');
      if(!word||/^(?:\$\d+|[!?]+|1-0|0-1|1\/2-1\/2|\*)$/.test(word)) continue;
      if(/[();]/.test(word)) return 'mainline';
      if(ply>=0&&!tagged) return 'alignment';
      ply++;
      tagged=false;
    }
  }
  return ply===n-1&&tagged?null:'alignment';
}

// A bad legal observation is a study error. An absent, corrupt or
// unsupported clock disables timing for the entire three-game history.
export function timed(clock,n,color,control,decisions,invalid=null) {
  assert((color==='w'||color==='b')&&Number.isInteger(n)&&n>0);
  assert(Array.isArray(decisions)&&decisions.length);
  if(invalid) return failed(invalid);
  if(!Array.isArray(clock)||clock.length!==n) return failed('missing');
  if(typeof control!=='string'||!/^\d+\+\d+$/.test(control)) return failed('control');
  const [base,inc]=control.split('+').map(Number);
  if(!Number.isSafeInteger(base)||!Number.isSafeInteger(inc)||base<=0||
    !Number.isSafeInteger(base+n*inc)) return failed('control');
  const rows=[];
  let prev=null,k=0;
  for(let i=first(color);i<n;i+=2) {
    const after=clock[i];
    if(!Number.isFinite(after)||after<0) return failed('clock');
    if(prev===null&&(after<=0||after>base+inc+epsilon)) return failed('initial');
    const duration=prev===null?null:prev+inc-after;
    if(duration!==null&&duration< -epsilon) return failed('gain');
    const d=decisions[k];
    if(d&&d.ply===i+1) {
      assert(d.eligible&&Number.isFinite(d.loss)&&d.loss>=0&&d.loss<=1);
      k++;
      if(duration!==null) {
        const t=near(duration,Math.round(duration))?Math.max(0,Math.round(duration)):duration;
        rows.push({log:Math.log1p(t),zero:+(t===0),quick:+(t<=1),snap:+(t<5),long:+(t>=10),
          pressure:+(prev<Math.max(10,base/10)),reserve:Math.min(2,prev/base),early:i<20,
          error:+(d.loss>=.10-1e-12),loss:d.loss});
      }
    }
    prev=after;
  }
  assert.equal(k,decisions.length);
  if(!rows.some(r=>r.log>0)) return failed('noElapsed');
  const centered={};
  for(const feature of ['log','zero','quick','long','pressure']) {
    const mu=mean(rows,r=>r[feature]);
    centered['error_'+feature]=mean(rows,r=>r.error*(r[feature]-mu));
    if(feature==='log'||feature==='pressure') {
      centered['loss_'+feature]=mean(rows,r=>r.loss*(r[feature]-mu));
    }
  }
  return {control,rows,centered};
}

export function history(games) {
  assert.equal(games.length,3);
  const invalid=games.find(g=>g.reason);
  if(invalid) return failed(invalid.reason);
  if(!games.every(g=>g.control===games[0].control)) return failed('mixedControl');
  const rows=games.flatMap(g=>g.rows);
  const log=r=>r.log,average=mean(rows,log),pace=games.map(g=>mean(g.rows,log));
  const general={timeMean:average,timeSpread:Math.sqrt(mean(rows,r=>(r.log-average)**2)),
    timeOpen:mean(rows.filter(r=>r.early),log),timeLate:mean(rows.filter(r=>!r.early),log),
    timeZero:mean(rows,r=>r.zero),timeQuick:mean(rows,r=>r.quick),timeSnap:mean(rows,r=>r.snap),
    timeLong:mean(rows,r=>r.long),timePressure:mean(rows,r=>r.pressure),timeReserve:mean(rows,r=>r.reserve),
    timeTroubleGames:mean(games,g=>Number(g.rows.some(r=>r.pressure))),
    timeRange:Math.max(...pace)-Math.min(...pace)};
  const link={};
  for(const name of Object.keys(games[0].centered)) {
    link['time_'+name]=games.reduce((s,g)=>s+g.rows.length*g.centered[name],0)/rows.length;
  }
  assert(Object.keys(general).length===12&&Object.keys(link).length===7);
  assert(Object.values({...general,...link}).every(Number.isFinite));
  const count=f=>rows.filter(f).length;
  return {general,link,n:rows.length,errors:count(r=>r.error),pressure:count(r=>r.pressure),
    pressureErrors:count(r=>r.pressure&&r.error),quickErrors:count(r=>r.quick&&r.error)};
}
