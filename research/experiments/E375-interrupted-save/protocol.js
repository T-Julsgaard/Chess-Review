export const cases=['archive','stale-build','stale-score','simultaneous','same-index','interrupt'];
export const trials=cases.flatMap((name,i)=>(i%2?['guarded','stock']:['stock','guarded']).map(arm=>({name,arm})));
function requireOk(value) { if(value!==true) throw Error('E375 expected successful save'); }

export async function exercise({name,arm},host) {
  const id='e375-'+arm+'-'+name;
  const start=name==='archive'||name==='stale-build'?'nnue':'sf19lite';
  const docs=[];
  const open=async()=>{
    const doc=await host.open(arm);
    docs.push(doc);
    return doc;
  };
  try {
    const seed=await open();
    requireOk(await seed.api.initial(id,start,650,name==='archive'?[0,2]:[]));
    requireOk(await seed.api.favorite(id));
    const initial=await seed.api.observe(id);
    seed.close();
    const a=await open();
    const first=await a.api.load(id,name==='archive'?'sf19lite':start,name==='archive');
    if(name==='archive') {
      const action=first.state==='read-only'?await a.api.annotate(4):'declined';
      const current=await open(),removed=await open(),switched=await open();
      const controls={
        available:await current.api.load(id,'nnue'),
        removed:await removed.api.load(id,'nnue',true),
        switched:await switched.api.load(id,'sf19lite')
      };
      return {id,initial,first,action,controls,final:await a.api.observe(id)};
    }
    const b=await open();
    const second=await b.api.load(id,start);
    const record={id,initial,first,second};
    if(name.startsWith('stale-')) {
      record.ack=await a.api.annotate(0,'reject');
      record.queued=a.api.pending();
      requireOk(await b.api.initial(id,'sf19lite',810));
      record.replacement=await b.api.observe(id);
      await a.api.retry();
      record.retained=a.api.pending();
      record.errors=a.api.failures();
    } else if(name==='simultaneous') {
      record.ack=await Promise.all([a.api.annotate(0),b.api.annotate(2)]);
      record.errors=[...a.api.failures(),...b.api.failures()];
    } else if(name==='same-index') {
      requireOk(await a.api.annotate(0,null,true));
      record.negative=await a.api.observe(id);
      record.ack=await b.api.annotate(0);
      record.retained=b.api.pending();
      record.errors=b.api.failures();
    } else if(name==='interrupt') {
      requireOk(await a.api.annotate(0));
      record.before=await a.api.observe(id);
      // Simulate closing immediately before the storage.set call, after
      // the second verification has been classified and snapshotted.
      const writing=a.api.annotate(2,'before');
      writing.catch(()=>{});
      await host.waitUntilBlocked(a);
      a.close();
      await host.barrier();
      record.interrupted=await b.api.observe(id);
      const resume=await open();
      record.resume=await resume.api.load(id,start);
      requireOk(await resume.api.annotate(2));
      resume.close(); // now interrupt only after acknowledgement
      await host.barrier();
    } else throw Error('Unknown E375 trial');
    a.close();b.close();
    await host.barrier();
    const fresh=await open();
    record.final=await fresh.api.observe(id);
    record.reopen=await fresh.api.load(id,record.final.build);
    return record;
  } finally {for(const doc of docs) doc.close();}
}
