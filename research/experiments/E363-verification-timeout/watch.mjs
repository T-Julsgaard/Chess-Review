import {CoherentProgress} from '../../../engine/progress.js';

const marker=15000,idle=15000,absolute=60000,exitLimit=2000;
const transient=new Set(['idle','deadline','failure']);
const statusError=code=>Object.assign(Error('Verification '+code),{code});

// Exclusive, finite depth-16 MultiPV2 observation only. The operation must
// settle naturally on bestmove. Progress is never used as scoring evidence.
export function observe({job,fen,clock,current,signal,onSlow=()=>{}}) {
  const started=clock.now(),progress=new CoherentProgress(fen,2);
  let last=started,nodes=0,depth=0,slow=false,closed=false,timer;
  const outcome=Promise.withResolvers();
  function finish(code,value) {
    if(closed) return;
    closed=true;
    clock.clearTimeout(timer);
    signal?.removeEventListener('abort',cancel);
    if(code!=='completed') {
      // Mark closed first, even if termination synchronously produces a reply.
      try {job.terminate();} catch {code='shutdown';}
    }
    const stats={code,ms:clock.now()-started,nodes,depth,slow};
    outcome.resolve(code==='completed'?{...stats,value}:stats);
  }
  function cancel() {finish('cancelled');}
  function valid() {
    if(closed) return false;
    const now=clock.now();
    if(signal?.aborted) cancel();
    else if(!current()) finish('stale');
    else if(now>=started+absolute) finish('deadline');
    else if(now>=last+idle) finish('idle');
    else if(!slow&&now>=started+marker) {
      slow=true;
      try {onSlow({nodes,depth,ms:now-started});}
      catch { /* Logging must not extend or short-circuit a search. */ }
    }
    return !closed;
  }
  function arm() {
    if(closed) return;
    clock.clearTimeout(timer);
    const at=Math.min(started+absolute,last+idle,slow?Infinity:started+marker);
    timer=clock.setTimeout(()=>{if(valid()) arm();},Math.max(0,at-clock.now()));
  }
  function message(line) {
    if(!valid()||typeof line!=='string') return;
    if(/^info string CRITICAL ERROR:/i.test(line)) {finish('failure');return;}
    if(!line.startsWith('info ')||line.startsWith('info string ')) return;
    const field=key=>Number(line.match(new RegExp('\\b'+key+' (\\S+)'))?.[1]);
    const d=field('depth'),rank=field('multipv'),n=field('nodes');
    const score=line.match(/\bscore (cp|mate) (-?\d+)(?: |$)/);
    if(!Number.isInteger(d)||d<1||d>16||![1,2].includes(rank)||
       !score||!Number.isSafeInteger(+score[2])||(score[1]==='mate'&&!Number(score[2]))||
       !progress.legal.has(line.split(' pv ')[1]?.split(' ')[0])) {
      progress.lines.clear();
      return;
    }
    const complete=progress.observe(line);
    const advancing=Number.isSafeInteger(n)&&n>nodes;
    const deeper=complete?.lines.length===2&&d>depth;
    if(!advancing&&!deeper) return;
    if(advancing) nodes=n;
    if(deeper) depth=d;
    last=clock.now();
    arm();
  }
  signal?.addEventListener('abort',cancel,{once:true});
  if(valid()) {
    arm();
    try {
      Promise.resolve(job.start(message)).then(value=>{
        if(valid()) finish('completed',value);
      },()=>{if(valid()) finish('failure');});
    } catch {if(valid()) finish('failure');}
  }
  return outcome.promise;
}

// A rejected search promise is not proof of process exit. Do not start a
// replacement until the owner acknowledges complete shutdown.
async function release(job,clock) {
  let timer;
  try {
    const timeout=new Promise((_,reject)=>{
      timer=clock.setTimeout(()=>reject(statusError('shutdown')),exitLimit);
    });
    await Promise.race([job.release(),timeout]);
  } catch {throw statusError('shutdown');}
  finally {clock.clearTimeout(timer);}
}

// Illustrative scheduling for the mock owner only. Browser persistence and
// manual foreground retries are deliberately not part of this scheduler.
export async function sweep({requests,open,deliver,current,clock,signal}) {
  const queue=requests.map(r=>({...r,attempt:1})),history=[],withheld=[],unresolved=new Set(requests.map(r=>r.id));
  if(unresolved.size!==requests.length) throw Error('Duplicate request');
  for(const request of queue) {
    if(signal?.aborted||!current()) break;
    // Allocate an inert handle synchronously. All asynchronous work must
    // run inside start(), under the active watchdog.
    const job=open(request);
    if(!job||!['start','terminate','release'].every(k=>typeof job[k]==='function')) throw Error('Invalid owner');
    let response;
    try {response=await observe({job,fen:request.fen,clock,current,signal});}
    finally {await release(job,clock);}
    const {value,...status}=response;
    const row={...status,id:request.id,attempt:request.attempt};
    history.push(row);
    if(signal?.aborted||!current()||['stale','cancelled'].includes(row.code)) break;
    if(row.code==='shutdown') throw statusError('shutdown');
    if(row.code==='completed') {
      row.received=deliver(request,value);
      if(!row.received) withheld.push(request.id);
      unresolved.delete(request.id);
    } else if(request.attempt===1&&transient.has(row.code)) {
      queue.push({...request,attempt:2});
    }
  }
  return {history,withheld,unresolved:[...unresolved]};
}
