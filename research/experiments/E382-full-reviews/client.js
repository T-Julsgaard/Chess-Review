import {pgn,gameId,digest,settings,ids} from './fixture.js';
import {canonical,scores} from './policy.js';
const arm=location.hash.slice(1);
const emit=event=>console.info('review-check:'+JSON.stringify(event));
const store=chrome.storage.local;
const check=(ok,message)=>{if(!ok)throw Error(message);};
const game=async name=>{
  const id=gameId(name),key='analysis:'+id;
  const data=await store.get([key,'library','settings']);
  const rows=data.library.filter(r=>r.id===id),analysis=data[key],row=rows[0];
  check(rows.length===1&&row.pgn===pgn&&analysis.pgn===pgn,'Invalid saved record '+id);
  check(analysis.bests.length===21&&analysis.evals.length===21&&
    analysis.bests.slice(0,-1).every(b=>b.calibration?.build===analysis.engineBuild),'Mixed builds');
  return {id,evidence:await digest(scores(analysis)),raw:await digest(canonical(analysis)),
    row:await digest(canonical({...row,savedAt:0})),favorite:row.fav,
    key:JSON.parse(analysis.settingsKey).slice(3,7),build:analysis.engineBuild,
    annotations:analysis.bests.filter(root=>root?.annotationSearch).length,
    preferred:data.settings.enginePath,mode:data.settings.ratingMode};
};
let sequence=0;
const openDocs=new Set();
async function open(name,removed=false) {
  const ticket=crypto.randomUUID(),bus=new BroadcastChannel(ticket);
  const job='e382-'+(++sequence);
  await store.set({['job:'+job]:{pgn,meta:{gameId:gameId(name)},source:'pgn'}});
  let pending;
  function expect(type,command){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Timeout '+name+' '+type+' '+command)),65000);
      pending=data=>{
        clearTimeout(timer);
        if(data.type!==type||(type==='response'&&command!==data.command))
          return reject(Error(name+' '+command+': '+JSON.stringify(data)));
        resolve(data);
      };
    });
  }
  bus.onmessage=({data})=>pending(data);
  const ready=expect('ready','initial');
  const url=chrome.runtime.getURL('analysis.html?e382='+ticket+(removed?'&removed=1':'')+'#'+job);
  const tab=await chrome.tabs.create({url,active:true});
  openDocs.add(tab.id);
  const first=await ready;
  check(first.id===tab.id&&first.value.id===gameId(name),'Wrong tab on startup');
  return {id:tab.id,first:first.value,
    async do(command,fail=false){
      await chrome.tabs.update(tab.id,{active:true});
      const reload=['refresh','reload'].includes(command);
      const ack=expect(reload?'ready':'response',command);
      bus.postMessage({command,fail});
      const result=await ack;
      if(reload) check(result.id===tab.id&&result.value.id===gameId(name),'Wrong reload target');
      return result.value;
    },
    async close(){bus.close();await chrome.tabs.remove(tab.id);openDocs.delete(tab.id);}
  };
}
async function seed(name) {
  const id=gameId(name),old=gameId('seed');
  const data=await store.get(['library','analysis:'+old]);
  const source=data.library.find(rec=>rec.id===old);
  check(!data.library.some(rec=>rec.id===id),'Duplicate seed');
  const row={...source,id,meta:{...source.meta,libraryId:id,gameId:id},fav:true};
  await store.set({library:[row,...data.library],['analysis:'+id]:data['analysis:'+old]});
}
const switched=['mode','retry','lines'];
async function scenario(name) {
  const archive=['historical','removed'].includes(name);
  await store.set({settings:settings(archive?'sf19lite':'nnue')});
  if(name==='seed'){
    const a=await open(name),result={a:a.first,final:await game(name)};
    await a.close();
    return result;
  }
  if(name==='import'){
    // The local library predates the new review in storage. The import form
    // sees one unknown ID, while applyGame can restore its complete evidence.
    const a=await open('seed');
    await seed(name);
    const before=await game(name),after=await a.do('import');
    await a.close();
    return {a:a.first,before,after,final:await game(name)};
  }
  await seed(name);
  const before=await game(name),a=await open(name,name==='removed');
  const t={before,a:a.first};
  if(archive){
    t.firstSave=await game(name);
    t.reload=await a.do('reload');
  } else {
    const b=switched.includes(name)?await open(name):null;
    if(b) {
      check(b.id!==a.id,'Duplicate tab');
      t.b=b.first;
    }
    if(['retry','recover'].includes(name)) {
      t.denied=await a.do('mode',true);
      t.afterFailure=await game(name);
    }
    if(b) {
      t.reanalysis=await b.do('replace');
      t.replacement=await game(name);
    }
    t.after=await a.do(['retry','recover'].includes(name)?'retry':name);
    t.afterWrite=await game(name);
    if(name==='recover'){
      t.compatible=await a.do('lines');
      t.afterLines=await game(name);
    }
    if(name==='lines'||name==='recover')t.single=await a.do('single');
    if(b) {
      t.row=await a.do('row');
      t.afterRow=await game(name);
      await b.close();
      if(arm==='guarded') {
        t.refresh=await a.do('refresh');
        t.afterRefresh=await game(name);
      }
    }
    t.reload=await a.do('reload');
  }
  t.final=await game(name);
  await a.close();
  return t;
}

try {
  check(['stock','guarded'].includes(arm)&&navigator.locks,'Invalid launch');
  check(!Object.keys(await store.get(null)).length,'Profile not empty');
  await store.set({settingsResetFor040:true,tabStylesResetFor050:true,
    'introTour:seen':true,'learningAnnouncement:puzzles:disabled':true});
  for(const name of ids) {
    emit({type:'start',name,arm});
    const trace=await scenario(name);
    check(!openDocs.size,'Unclosed review tab');
    emit({type:'trial',name,arm,trace});
  }
  const storeData=await store.get(null);
  emit({type:'done',arm,keys:Object.keys(storeData).filter(key=>/^(analysis|job):/.test(key)).sort(),
    records:storeData.library.map(row=>row.id).sort()});
} catch(error){emit({type:'failed',error:String(error?.stack||error)});}
