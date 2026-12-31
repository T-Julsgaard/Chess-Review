// The controller supplies a pinned 20-ply synthetic game and the extension helpers.
const preferred='sf19lite';
const size=v=>new TextEncoder().encode(JSON.stringify(v)).length;
const mib=1024*1024;
const request=(x,method,value)=>x.api.request(method,value);
const disk=async()=>{
  const data=await store.get(null);
  const games=data.library;
  const keys=Object.keys(data).filter(k=>k.startsWith('analysis:'));
  check(keys.length===games.length,'analysis count');
  return Object.fromEntries(games.map(game=>{
    const analysis=data['analysis:'+game.id];
    check(analysis?.pgn===game.pgn,'library mismatch');
    return [game.id,canonical([analysis,game])];
  }));
};
const template=(id,bytes=0)=>{
  const item={id,created:1,kind:'import',schema:1,payload:{checkpointId:id,queue:[],padding:''}};
  if(bytes)item.payload.padding='a'.repeat(bytes-size(item));
  check(!bytes||size(item)===bytes,'sized fixture');
  return item;
};
async function seedOld(){
  return new Promise((resolve,reject)=>{
    const db=indexedDB.open('review-recovery-prototype',1);
    db.onerror=()=>reject(db.error);
    db.onupgradeneeded=()=>db.result.createObjectStore('work',{keyPath:'id'});
    db.onsuccess=()=>{
      const tx=db.result.transaction('work','readwrite',{durability:'strict'});
      tx.onabort=()=>reject(tx.error);
      tx.oncomplete=()=>{db.result.close();resolve();};
      for(let i=0;i<33;i++)tx.objectStore('work').put(template('v1-'+i));
    };
  });
}
async function restored(){
  const x=await open('reference','clean');
  await until(()=>x.s.restoredAnalysis,'reference restore');
  check(!x.trace.starts&&!x.s.analyzing,'unexpected search');
  return x;
}
async function rejected(action,reason){
  let refused=false;
  try{await action();}catch(e){refused=e.message.includes(reason);}
  check(refused,'expected refusal '+reason);
}
async function race(x,y,a,b){
  const pair=await Promise.allSettled([request(x,'put',a),request(y,'put',b)]);
  check(pair.filter(r=>r.status==='fulfilled').length===1&&
    pair.some(r=>r.reason?.message==='Recovery space full'),'concurrent cap');
  return pair.find(r=>r.status==='fulfilled').value;
}
async function rows(x,count,bytes){
  const list=await request(x,'list');
  check(list.length===count&&list.every(row=>!('payload' in row)&&!!row.version),'metadata count');
  if(bytes!==undefined)check(list.reduce((n,e)=>n+e.bytes,0)===bytes,'metadata byte total');
  return list;
}
const panel=x=>x.frame.contentDocument.querySelector('#reviewRecovery');
const row=(x,name)=>Array.from(panel(x).querySelectorAll('div > div')).find(
  n=>n.firstChild?.nodeType===3&&n.firstChild.textContent.startsWith(name+' · '));
const action=(x,name,label)=>Array.from(row(x,name).querySelectorAll('button')).find(b=>b.textContent===label);
async function click(x,button){
  check(button&&!button.disabled,'missing button');
  await button.onclick();
  await until(()=>!panel(x).dataset.busy,'busy panel');
}
async function show(x){await x.api.show();await until(()=>panel(x)&&!panel(x).dataset.busy,'notice');}

try{
  const {phase,token}=await (await fetch(endpoint,{cache:'no-store'})).json();
  await until(async()=>(await store.get('settingsResetFor040')).settingsResetFor040,'install reset');
  const initial=await store.get(null);
  await report({extension:browserAPI.runtime.id,ua:navigator.userAgent});
  if(phase==='limits'){
    check(!initial.library&&!initial.policyToken,'fresh profile');
    await store.set({policyToken:token});
    await seedOld();
    const x=await open('reference','clean');
    const analysis=await x.ready();
    check(analysis.engineBuild==='sf19lite','missing 19 reference');
    await until(()=>x.api.pending.size===0,'review save');
    const before=await rows(x,33);
    for(const entry of before){
      check(entry.bytes===size(template(entry.id)),'metadata migration size');
      check(canonical(await request(x,'get',entry.id))===canonical(template(entry.id)),'v1 payload changed');
    }
    await rejected(()=>request(x,'put',template('blocked')),'Recovery space full');
    let imported=false;
    await rejected(()=>x.api.checkpoint('import',{queue:[]},()=>{imported=true;}),'Recovery space full');
    check(!imported,'import began despite full journal');
    const pending={id:'fallback'};
    check(!await x.api.checkpoint('save',pending,()=>false)&&pending.noCheckpoint,'missing quota warning flag');
    await request(x,'delete','v1-0');await request(x,'delete','v1-1');
    const y=await restored();
    const winner=await race(x,y,template('first'),template('second'));
    await rows(x,32);
    await request(x,'put',template(winner,512));
    check(size(await request(x,'get',winner))===512,'replace at cap');
    for(const {id} of await rows(x,32))await request(x,'delete',id);
    await rows(y,0);
    await rejected(()=>request(x,'put',template('too-big',8*mib+1)),'Oversized recovery record');
    const unicode=template('unicode',8*mib);
    unicode.payload.padding=unicode.payload.padding.slice(1)+'ø';
    await rejected(()=>request(x,'put',unicode),'Oversized recovery record');
    const t=performance.now();
    await request(x,'put',template('a',8*mib));
    await request(x,'put',template('b',8*mib-512));
    const small=await race(x,y,template('c',512),template('d',512));
    const elapsedMs=Math.round(performance.now()-t);
    await rows(x,3,16*mib);
    await rejected(()=>request(y,'put',template(small,513)),'Recovery space full');
    check(size(await request(x,'get',small))===512,'failed replacement changed payload');
    const listTimes=[];
    for(let i=0;i<18;i++){
      const start=performance.now();
      await rows(x,3,16*mib);
      if(i>=3)listTimes.push(performance.now()-start);
    }
    listTimes.sort((a,b)=>a-b);
    await request(x,'delete',small);
    await request(x,'put',template('freed',512));
    await rows(y,3,16*mib);
    for(const id of ['a','b','freed'])await request(x,'delete',id);
    const rec=await library('reference');
    for(const id of ['reference','good','discard']){
      const payload={id,checkpointId:id,source:{id},analysis:structuredClone(analysis),
        rec:{...rec,id,meta:{gameId:id,libraryId:id}},pendingKey:'game:'+id};
      if(id==='reference'){
        payload.source.json='stale';
        payload.analysis.panelNeedsLive=!analysis.panelNeedsLive;
      }
      await request(x,'put',{id,created:id==='reference'?1:2,schema:1,kind:'save',payload});
    }
    const job=template('job');
    Object.assign(job.payload,{queue:[{pgn,meta:{gameId:'reference'},plies:20}],
      protocol:x.api.protocol(),account:'test',site:'lichess',depth:8});
    await request(x,'put',job);
    await rows(y,4);
    await report({checkpoint:phase,disk:await disk(),version1:true,rowCap:32,byteCap:16*mib,
      oversize:true,elapsedMs,listMedianMs:+listTimes[7].toFixed(2),listMaxMs:+listTimes.at(-1).toFixed(2)});
  }else if(phase==='actions'){
    check(initial.policyToken===token,'wrong profile');
    const x=await restored(),y=await restored();
    await show(x);await show(y);
    await rows(y,4);
    const label='Review discard',button=action(x,label,'Discard backup');
    let confirms=0;
    x.frame.contentWindow.confirm=()=>{confirms++;return false;};
    await click(x,button);
    check(confirms===1&&!!await request(x,'get','discard'),'cancel lost evidence');
    x.frame.contentWindow.confirm=()=>true;
    await navigator.locks.request('chess-review-checkpoint:discard',async()=>{
      await click(x,button);
      check(!!await request(y,'get','discard'),'busy item deleted');
    });
    const updated=await request(y,'get','discard');
    updated.payload.rec.savedAt++;
    await request(y,'put',updated);
    await click(x,button);
    check(canonical(updated)===canonical(await request(y,'get','discard')),'stale action deleted changed item');
    await show(x);
    await click(x,action(x,label,'Discard backup'));
    check(!await request(y,'get','discard')&&!await saved('discard'),'discard restored review');
    await click(y,action(y,label,'Recover'));
    check(!await saved('discard'),'stale recovery resurrected discard');
    await show(x);await show(y);
    const queued=await request(x,'get','good');
    check(row(x,'Review reference').nextElementSibling===row(x,'Review good'),'conflict must precede good review');
    await click(x,panel(x).querySelector('button'));
    check(!!await request(x,'get','reference')&&!!await request(x,'get','job'),'conflict or overlap lost');
    check(!await request(x,'get','good')&&canonical(await saved('good'))===canonical(queued.payload.analysis),
      'independent checkpoint blocked');
    await click(y,action(y,'Review good','Recover'));
    const writes=[x,y].flatMap(a=>a.frame.contentWindow.storageFault.writes);
    check(writes.length===1&&writes[0]==='analysis:good','duplicate or unexpected writes');
    await show(x);
    await click(x,action(x,'Import of 1 games','Discard backup'));
    await click(x,action(x,'Review reference','Discard backup'));
    await rows(x,0);
    check(!(await y.api.journal()).length&&panel(x).hidden,'orphaned backups');
    const searches=x.trace.starts+y.trace.starts;
    check(!searches,'rescored');
    await report({checkpoint:phase,disk:await disk(),writes:writes.length,searches,residual:0,
      confirmed:true,lockProtected:true,staleProtected:true,overlapProtected:true});
  }else{
    check(initial.policyToken===token,'wrong profile');
    const x=await restored();
    await show(x);await rows(x,0);
    check(panel(x).hidden&&!(await x.api.journal()).length&&!await saved('discard'),'backup resurrected');
    await report({checkpoint:phase,disk:await disk(),backups:0,persisted:true});
  }
}catch(error){
  await report({error:error.message,stage,stack:error.stack?.slice(0,350)});
}
