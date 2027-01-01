const cases=[
  {name:'transient',reject:[1]},
  {name:'recover',reject:[1,2],click:true},
  {name:'stale-retry',reject:[1,2],replace:'retry',old:'nnue',click:true},
  {name:'stale-final',reject:[2],replace:'retry',click:true},
  {name:'late-flush',reject:[],replace:'flush',old:'nnue'},
  {name:'late-both',reject:[],replace:'both'}
];
export const trials=cases.flatMap(({name},i)=>(i%2?['guarded','stock']:['stock','guarded']).map(arm=>({name,arm})));

export async function exercise({name,arm},host) {
  const spec=cases.find(t=>t.name===name);
  const old=spec.old||'sf19lite',id='e379-'+name+'-'+arm;
  const docs=[];
  const open=async()=>{
    const doc=await host.open(arm);
    docs.push(doc);
    return doc;
  };
  try {
    const seed=await open();
    if(!await seed.api.initial(id,old,650,[4,6]) || !await seed.api.favorite(id))
      throw Error('Failed to seed review');
    const trace={id,initial:await seed.api.observe(id)};
    seed.close();
    const a=await open(),b=await open();
    trace.a=await a.api.load(id,old);
    trace.b=await b.api.load(id,old);
    const replace=async()=>{
      if(!await b.api.initial(id,'sf19lite',810)) throw Error('Primary replacement failed');
      trace.replacement=await b.api.observe(id);
    };
    await a.api.start(spec.reject);
    if(spec.replace==='both') await replace();
    trace.first=await a.api.first();
    trace.afterFirst=await a.api.observe(id);
    if(spec.replace==='flush') await replace();
    trace.finish=await a.api.finish();
    trace.afterFlush=await a.api.observe(id);
    if(spec.replace==='retry') await replace();
    if(spec.click) trace.click=await a.api.click();
    trace.status=a.api.status();
    trace.stats=a.api.stats();
    a.close(); b.close();
    await host.barrier();
    const fresh=await open();
    trace.final=await fresh.api.observe(id);
    trace.reopen=await fresh.api.load(id,'sf19lite');
    trace.afterReopen=await fresh.api.observe(id);
    return trace;
  } finally {for(const doc of docs) doc.close();}
}
