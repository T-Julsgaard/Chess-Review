// Research-only single-owner coordinator. Never interrupt a shared engine.
// A completed 20k review remains visible throughout any optional follow-up.
const obsolete=()=>new Error('Verification superseded');
const idle=e=>!e.dead&&!e.current&&!e.queue.length;

// Engine.stop() requests a bestmove. It neither discards queued searches nor
// prevents exactSearch from retrying a stopped root. Guard every continuation.
export function host(engine,budget,current) {
  if(![20000,200000].includes(budget)) throw Error('Unsupported budget');
  const check=()=>{if(!current()) throw obsolete()};
  async function guarded(fn) {
    check();
    let result;
    try { result=await fn(); }
    catch(error) { check();throw error; }
    check();
    return result;
  }
  return {
    buildKey:engine.buildKey,identity:engine.identity,
    setOptions:opts=>guarded(()=>engine.setOptions(opts)),
    analyse(fen,depth,count,history,progress,options) {
      return guarded(()=>{
        if(options.budget.kind!=='nodes'||options.budget.value!==20000||
          !options.cold||!options.requireExact||count!==1) throw Error('Unexpected base protocol');
        return engine.analyse(fen,depth,count,history,progress,
          {...options,budget:{kind:'nodes',value:budget}});
      });
    }
  };
}

async function settledWithin(done,ms) {
  if(ms===0) return false;
  let timer;
  try {
    return await Promise.race([done.then(()=>true),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(false),ms)})]);
  } finally { clearTimeout(timer); }
}

export class Controller {
  constructor({open,run,render,within=settledWithin,clock=()=>performance.now()}) {
    Object.assign(this,{open,run,render,within,clock});
    this.generation=0;
    this.engine=null;
    this.active=null;
    this.loading=false;
    this.closed=false;
  }

  async review(block,grace=50) {
    if(this.closed||this.loading) throw Error('Review owner busy or closed');
    if(![0,50,1000].includes(grace)) throw Error('Unexpected stop grace');
    const start=this.clock(),generation=++this.generation;
    this.loading=true;
    const active=this.active;
    this.active=null;
    this.base=null;
    let action='none';
    try {
      if(active) {
        action='stale';
        if(!active.settled) {
          action='stop';
          this.engine.stop();
          if(!await this.within(active.done,grace)) {
            action='terminate';
            this.engine.terminate();
            this.engine=null;
            if(!await this.within(active.done,2000)) throw Error('Termination did not settle');
          }
        }
        await active.done;
      }
      const drainMs=this.clock()-start;
      if(!this.engine) {
        const fresh=await this.open();
        if(this.closed) {
          fresh.terminate();
          throw Error('Review owner closed');
        }
        this.engine=fresh;
      }
      if(!idle(this.engine)||this.closed) throw Error('Worker not idle before review');
      const value=await this.run(this.engine,block,20000,()=>generation===this.generation);
      if(!idle(this.engine)||this.closed||generation!==this.generation) throw Error('Obsolete review');
      this.base=block;
      this.render(block,20000,value);
      return {action,drainMs,publishMs:this.clock()-start};
    } finally { this.loading=false; }
  }

  async verify(beforePublish=null) {
    if(this.closed||this.loading||this.active||!this.base||!idle(this.engine)) throw Error('Review not ready');
    const block=this.base,generation=this.generation,engine=this.engine;
    const request={settled:false};
    this.active=request;
    const current=()=>this.active===request&&this.generation===generation;
    request.done=Promise.resolve().then(()=>this.run(engine,block,200000,current))
      .then(value=>({value}),error=>({error})).finally(()=>{request.settled=true});
    try {
      const result=await request.done;
      if(!current()) return 'cancelled';
      if(result.error) throw result.error;
      if(beforePublish) await beforePublish();
      if(!current()) return 'cancelled';
      if(!idle(this.engine)) throw Error('Worker busy at publication');
      this.render(block,200000,result.value);
      return 'published';
    } finally { if(current()) this.active=null; }
  }

  close() {
    this.closed=true;
    this.generation++;
    this.active=null;
    this.base=null;
    this.engine?.terminate();
    this.engine=null;
  }
}
