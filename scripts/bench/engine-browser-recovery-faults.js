// Loaded only inside the disposable analysis frame. Never installed in a real profile.
(() => {
  const mode = new URLSearchParams(location.search).get('fault');
  const log = window.recoveryTrace = {mode, fired:false, starts:0, go:0, delayed:0, deadlines:0};
  const realWorker = window.Worker;
  const timer = window.setTimeout.bind(window);
  if (mode === 'slow') {
    Object.defineProperty(navigator,'hardwareConcurrency',{value:1});
    Object.defineProperty(navigator,'deviceMemory',{value:2});
  }
  // Fire the real deadline callback early only on the synthetic stalled job.
  let deadline;
  if (mode === 'timeout') window.setTimeout = (fn,ms,...args) => {
    const id = timer(fn,ms,...args);
    if (ms === 600000) deadline = () => { clearTimeout(id); log.deadlines++; fn(...args); };
    return id;
  };
  window.Worker = class extends realWorker {
    constructor(url,...params) {
      super(url,...params);
      this.engine = String(url).includes('stockfish-');
      if (this.engine) log.starts++;
    }
    terminate() {
      this.closed = true;
      return super.terminate();
    }
    postMessage(text,...args) {
      if (!this.engine || typeof text !== 'string') return super.postMessage(text,...args);
      const send = () => { if (!this.closed) super.postMessage(text,...args); };
      const crash = () => this.dispatchEvent(new ErrorEvent('error',{message:'SYNTHETIC_FAULT_TOKEN'}));
      if (!log.fired && mode === 'fallback' && text === 'uci') {
        log.fired = true;
        timer(crash,10);
        return;
      }
      if (!text.startsWith('go nodes 20000')) return send();
      log.go++;
      if (mode === 'slow') { log.delayed++; timer(send,40); return; }
      if (log.fired || log.go !== 6 || mode === 'clean') return send();
      log.fired = true;
      if (mode === 'crash') timer(crash,10);
      else if (mode === 'critical') timer(() => this.dispatchEvent(new MessageEvent('message',
        {data:'info string CRITICAL ERROR: Command SYNTHETIC_FAULT_TOKEN failed'})),10);
      else if (mode === 'timeout') {
        const chatter = setInterval(()=>{
          if (this.closed) return clearInterval(chatter);
          this.dispatchEvent(new MessageEvent('message',{data:'info string busy'}));
        },40);
        const expire = deadline;
        timer(()=>{clearInterval(chatter);expire();},240);
      } else if (mode !== 'hold') send();
    }
  };
})();
