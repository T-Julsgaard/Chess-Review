import {settings} from './fixture.js';
import {names,game} from './games.mjs';
const store=chrome.storage.local;
const emit=event=>console.info('review-check:'+JSON.stringify(event));
const check=(ok,message)=>{if(!ok)throw Error(message);};
const gameId=name=>game(name).id;
/* E382 controller */
try {
  check(navigator.locks&&!Object.keys(await store.get(null)).length,'Require fresh isolated profile');
  await store.set({settingsResetFor040:true,tabStylesResetFor050:true,
    'introTour:seen':true,'learningAnnouncement:puzzles:disabled':true});
  for(const name of names){
    await store.set({settings:settings(game(name).build)});
    emit({type:'start',name});
    const doc=await open(name);
    const trace={ready:doc.first,live:await doc.do('view')};
    if(name==='first'){
      trace.repeat=await doc.do('view');
      trace.mode=await doc.do('mode');
      trace.reopened=await doc.do('reload');
      trace.restored=await doc.do('view');
      trace.cold=await doc.do('reload');
      trace.race=await doc.do('race');
    }
    await doc.close();
    check(!openDocs.size,'Review left open');
    emit({type:'trial',name,trace});
  }
  const data=await store.get(null);
  emit({type:'done',keys:Object.keys(data).filter(key=>/^(analysis|job):/.test(key)).sort(),
    records:data.library.map(row=>row.id).sort()});
} catch(error){emit({type:'failed',error:String(error?.stack||error)});}
