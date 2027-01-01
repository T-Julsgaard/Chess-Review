import {Engine} from '../../../engine/uci.js';
import {analyseCalibratedPosition} from '../../../lib/calibrated-search.js';
import {Controller,host} from './controller.mjs';

const emit=event=>console.info('cancel-check:'+JSON.stringify(event));
const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
let trial,trigger,count=0,live=0;
class Audited extends Engine {
  _send(command) {
    (this.trace??=[]).push('>'+command);
    return super._send(command);
  }
  _onLine(line) {
    this.trace.push('<'+line);
    super._onLine(line);
    if(!trigger||!this.current||!line.startsWith('info ')||!line.includes(' score ')) return;
    if(Boolean(this.current.searchMove)!==Boolean(trigger.leg)) return;
    const nodes=Number(line.match(/\bnodes (\d+)/)?.[1]);
    if(nodes>=4096) {
      const job=trigger;
      trigger=null;
      job.cancel(nodes);
    }
  }
  terminate() {
    if(this.dead) throw Error('Unexpected shutdown');
    super.terminate();
    emit({type:'closed',worker:this.number,dead:this.dead,queued:this.queue.length,
      busy:!!this.current,cache:this.positionCommands.entries.size,calls:this.terminations});
    live--;
  }
}

async function open() {
  if(live) throw Error('Overlapping engine owners');
  const start=performance.now();
  const e=new Audited('engine/stockfish-19-lite-single.js');
  e.number=++count;
  live++;
  const terminate=e.worker.terminate.bind(e.worker);
  e.terminations=0;
  e.worker.terminate=()=>{e.terminations++;terminate()};
  await e.setOptions({Hash:32,'Skill Level':20,MultiPV:1});
  e.buildKey='sf19lite';
  emit({type:'ready',worker:e.number,handshakeMs:performance.now()-start,identity:e.identity,trace:e.trace});
  return e;
}

export async function runSession(schedule,calibration) {
  const view=document.querySelector('output');
  if(live||count) throw Error('Expected fresh page');
  async function run(engine,block,budget,current) {
    const item={id:block.id,budget,worker:engine.number};
    trial.passes.push(item);
    const start=performance.now();
    engine.trace=[];
    try {
      const {fen,history,played}=block;
      const input={fen,history,played,calibration,settings:{enginePath:'sf19lite',engineDepth:16}};
      const {bestmove,score,playedScore,exactRecovery=false}=
        await analyseCalibratedPosition(host(engine,budget,current),input);
      Object.assign(item,{bestmove,score,playedScore,exactRecovery});
      return {bestmove};
    } catch(error) {
      if(current()||error.message!=='Verification superseded') throw error;
      item.cancelled=true;
      throw error;
    } finally {
      item.elapsedMs=performance.now()-start;
      item.trace=engine.trace.slice();
    }
  }
  function render(block,budget,value) {
    view.textContent=[block.id,budget,value.bestmove].join('/');
    trial.renders.push(view.textContent);
  }
  const owner=new Controller({open,run,render});
  try {
    for(const [index,{block,next,leg,grace,kind}] of schedule.entries()) {
      trial={type:'trial',index,passes:[],renders:[]};
      const base=await owner.review(block);
      if(base.action!=='none') throw Error('Unexpected prior verification');
      await paint();
      if(document.visibilityState!=='visible'||!view.getBoundingClientRect().width) throw Error('Hidden review');
      trial.visible=view.textContent;
      let replacement;
      if(leg!==null) {
        trigger={leg,cancel(nodes) {
          trial.trigger={nodes,visible:view.textContent};
          replacement=owner.review(next,grace);
          replacement.catch(()=>{});
        }};
      }
      const hold=kind==='late'?async()=>{
        trial.trigger={nodes:null,visible:view.textContent};
        replacement=owner.review(next,grace);
        await replacement;
      }:null;
      trial.verdict=await owner.verify(hold);
      if(trigger) throw Error('Missing cancellation trigger');
      if(replacement) trial.replacement=await replacement;
      await paint();
      trial.final=view.textContent;
      if(owner.active||owner.loading||owner.engine.current||owner.engine.queue.length||
          owner.engine.dead||live!==1) throw Error('Unexpected worker state at trial end');
      emit(trial);
    }
  } finally { owner.close(); }
  emit({type:'done',workers:count,live});
}
