UI.saveStatus=saveStatus;
document.body.append(saveStatus);
let superseded=null,tracking=false,openedChecks=[],owner,terminated=0;
let attempted=0,denied=[];
const writes=[],searches=[];
const gates=[0,2].map(index=>({index,start:Promise.withResolvers(),reply:Promise.withResolvers()}));

function beforeWrite() {
  if(!tracking) return;
  attempted++;
  if(denied.includes(attempted)) throw Error('E379 rejected write '+attempted);
}

createEngine=async()=>({
  async analyse(fen,depth,count,history) {
    const gate=gates[searches.length];
    const index=panelWarmJob?.idx;
    if(index!==gate?.index || S.positions[index].fen!==fen || depth!==16 || count!==2 ||
        canonical(history)!==canonical(searchHistory(S.positions,index))) throw Error('Unexpected request');
    searches.push(index);
    gate.start.resolve();
    await gate.reply.promise;
    return pair(index,index===2);
  },
  terminate(){ terminated++; }
});

function status() {
  const box=UI.saveStatus,button=box.querySelector('button');
  return {
    message:box.firstChild?.textContent??null, button:button?.textContent??null,
    visible:!box.hidden&&box.getClientRects().length>0,
    clickable:!!button&&!box.hidden&&button.getClientRects().length>0&&button.getAttribute('aria-disabled')==='false',
    busy:button?.getAttribute('aria-disabled')==='true',
    pending:_pendingReviewSaves.size, warn:_reviewSaveWarning
  };
}
async function start(failedAttempts) {
  tracking=true;
  openedChecks=[...S.brilliantChecks];
  denied=failedAttempts;
  schedulePanelPrecalculation();
  owner=panelWarmJob;
  await gates[0].start.promise;
}
async function first() {
  gates[0].reply.resolve();
  await gates[1].start.promise;
  await Promise.all(writes);
  return status();
}
async function finish() {
  gates[1].reply.resolve();
  await owner.promise;
  await Promise.all(writes);
  return {state:status(),results:await Promise.all(writes),searches:[...searches],terminated,dirty:owner.dirty};
}
async function click() {
  if(!status().clickable) throw Error('Expected enabled Retry saving control');
  UI.saveStatus.querySelector('button').click();
  const during=status();
  if(!_reviewSaveRetry) throw Error('Missing retry handler');
  await _reviewSaveRetry;
  await Promise.resolve();
  return {during,after:status()};
}
globalThis.audit={
  initial,load,observe,start,first,finish,click,status,
  favorite:id=>updateLibrary(library=>library.map(r=>r.id===id?{...r,fav:true}:r)),
  stats:()=>({attempted,errors:[...failures]})
};
