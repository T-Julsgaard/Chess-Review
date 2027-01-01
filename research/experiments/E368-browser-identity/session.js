const wait=()=>new Promise(resolve=>setTimeout(resolve,0));
const check=(condition,message)=>{if(!condition)throw Error(message);};
const names={nnue:'Stockfish 18 synthetic',sf19lite:'Stockfish 19 synthetic'};
const paths={'engine/stockfish-19-lite-single.js':'sf19lite','engine/stockfish-nnue.js':'nnue'};
const opposite=key=>key==='nnue'?'sf19lite':'nnue';

export async function session(record,scenario,api) {
  check(!document.hidden,'audit page hidden');
  const {boot,identity,crash,interrupt,preferred=scenario.primary||'sf19lite'}=scenario;
  const NativeWorker=globalThis.Worker;
  const signals=[];
  class Peer extends NativeWorker {
    constructor(url) {
      check(!record.workers.some(w=>!w.closed),'multiple live workers');
      const index=record.workers.length;
      const build=paths[url.split('#')[0]];
      check(build,'unexpected build');
      super('peer.js');
      this.index=index;
      const failure=boot==='all' || boot==='once' && index===0 ||
        boot==='preferred' && build===preferred || boot==='later' && index>0 && build===preferred;
      const row=this.row={build,boot:failure?'error':'ready',closed:false,commands:[],names:[]};
      record.workers.push(row);
      const signal={errors:[],lines:[],actions:[]};
      signals.push(signal);
      this.addEventListener('error',event=>{
        if(!event.message.includes('E368 scripted ')) throw Error('unexpected worker error');
        event.preventDefault();
        signal.errors.push(event.message.includes('startup')?'boot':'search');
      });
      this.addEventListener('message',event=>{
        const {data}=event;
        if(typeof data==='string') {
          if(data.startsWith('id name ')) row.names.push(data.slice(8));
          if(data.startsWith('info ') || data.startsWith('bestmove ')) signal.lines.push(data);
          return;
        }
        // Keep script control signals out of the UCI wrapper. Worker ordering
        // places both real interim messages before a mid-search fault or stop.
        event.stopImmediatePropagation();
        signal.actions.push(data.signal);
        if(data.signal==='stop') {
          api.stop();
          if(!row.closed) super.postMessage('resume');
        } else if(data.signal==='cancel') api.stop();
        else if(data.signal==='crash') super.postMessage('fail');
        else throw Error('unexpected signal');
      });
      super.postMessage({boot:true,failure,cancel:interrupt==='startup'&&index===0,
        name:identity==='missing'?null:names[identity==='wrong'?opposite(build):build]});
    }
    postMessage(command) {
      const row=this.row;
      row.commands.push(command);
      if(command.startsWith('go ')) {
        const i=api.root(),n=record.searches.length;
        check([0,2,4,6].includes(i) && command==='go depth 16','unexpected synthetic search');
        const fault=crash==='every' || crash==='once' && n===0 || crash==='twice' && [0,2].includes(n) ||
          crash==='second' && n===1;
        const changes=[];
        if(n===1 && ['late','repeat'].includes(identity)) {
          changes.push(names[opposite(row.build)]);
          if(identity==='repeat') changes.push(names[row.build]);
        }
        record.searches.push({i,worker:this.index,fault});
        const letter='acfh'[i/2];
        super.postMessage({top:letter+'1'+letter+'5',other:letter+'1'+letter+'2',
          changes,fault,cancel:n===1&&interrupt==='search'});
      }
      super.postMessage(command);
    }
    terminate(){ this.row.closed=true; super.terminate(); }
  }

  async function settle(owner) {
    for(let n=0;n<5;n++) {
      if(!owner) return;
      await wait();
      check(owner.promise,'deferred job did not start');
      await owner.promise;
      check(!owner.engine && !owner.pending,'worker still pending');
      const current=api.inspect().owner;
      if(current===owner) return;
      owner=current;
    }
    throw Error('repeated scheduler re-entry');
  }

  globalThis.Worker=Peer;
  try {
    await api.begin();
    const original=api.inspect().owner;
    check(original,'initial job missing');
    await settle(original);
    const {state,owner}=api.inspect();
    record.cancelled=original.cancelled;
    record.once=state;
    const starts=record.workers.length;
    if(!scenario.interrupt) {
      api.navigate();
      await settle(api.inspect().owner);
    }
    record.nav=api.inspect().state;
    record.sameOwner=api.inspect().owner===owner;
    record.navigationStarts=record.workers.length-starts;
    check(record.workers.every(w=>w.closed),'scripted worker still open');
    return {trace:record,signals};
  } finally {
    api.stop();
    globalThis.Worker=NativeWorker;
  }
}
