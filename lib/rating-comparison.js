import {contextPeers, movesOnlyRating} from './public-scoring.js';
import {calibratedReview} from './calibrated-review.js';
import {fixedRatingEvidence} from './calibrated-search.js';

import {createEngineComparison} from './engine-comparison.js';

export const ratingViews={current:'Current',linked:'Follow engine',preview:'Preview',model:'Model test'};

// No engine, storage, network or fitting. Consume a completed per-side review.
function describe({side,recorded,requested,build,depth,primaryTop,peerSupported}){
  const valid=Number.isFinite(recorded)&&recorded>0&&recorded<=5000;
  const account=valid?recorded:null;
  const method=side?.ratingMethod;
  const rated=method==='moves'||method==='context';
  const unavailable={account,method:null,estimate:null,summary:'—',state:'unavailable',
    label:'No estimate',note:'A complete standard game with compatible engine evidence is required.',
    source:'',first:null,total:null,fallback:'',tail:0};
  if(!rated||!side.complete||!['sf19lite','nnue'].includes(build))return unavailable;
  if(method==='context'&&(!valid||!peerSupported))return unavailable;
  const n=side.decisions;
  if(!Number.isInteger(n)||n<=0)return unavailable;
  const fixed=method==='moves'||build==='sf19lite';
  const rows=side.ratingMoves.filter(x=>x.eligible);
  const supported=fixed?rows.length===n&&rows.every(r=>r.engine===(build==='nnue'?'sf18':'sf19')):true;
  const first=fixed?(supported?rows.filter(x=>x.top).length:null):primaryTop;
  const engine=build==='nnue'?'Stockfish 18 NNUE':'Stockfish 19 Lite';
  const source=engine+' · '+(fixed?'20,000 nodes per position':'Depth '+depth);
  const label=method==='context'?'Compared with peers':'Moves only';
  const fallback=requested==='context'&&method==='moves'?
    (!valid?'No valid rating came with this game.':!peerSupported?'Too few comparable players at this rating.':
      'Peer comparison unavailable for this review.'):'';
  if(n<10)return {...unavailable,method,summary:'Too short',state:'short',label,
    total:n,source:'',fallback,note:'Only '+n+' nonforced '+(n===1?'decision':'decisions')+
      '. A comparison needs at least 10.'};
  if(!supported||!Number.isInteger(first)||first<0||first>n||!Number.isFinite(side.rating))return unavailable;
  let tail=0;
  if(fixed){
    for(let i=n-1;i>=0&&rows[i].bestExpected===0;i--)tail++;
    const prev=rows[n-tail-1];
    if(tail<3||tail*4<n||!(prev?.bestExpected>=.35&&prev.bestExpected-prev.loss<=.10+1e-12))tail=0;
  }
  const limited=method==='context'&&tail>0;
  const exact=first===n;
  const estimate=limited?null:50*Math.round(Math.max(0,Math.min(5000,side.rating))/50);
  const note=tail?'For the last '+tail+' decisions, even the best move scored zero expected points in this search. '+
    (limited?'Those turns can inflate the peer comparison.':'This search could not measure further loss on those turns.'):
    exact?'Every nonforced move matched this search. Another engine or depth can choose differently.':
    'Several moves can be equally good. Only the engine’s first choice counts as a match.';
  return {account,method,summary:first+' / '+n,first,total:n,estimate,source,label,fallback,tail,note,
    state:limited?'limited':exact?'exact':'measured'};
}
function preview(state,color,calibration){
  const s=state.calibrated?.[color];
  const build=state.bests[0]?.calibration?.build;
  const model=build==='sf19lite'?calibration.context.sf19.model:calibration.context.model;
  const peerSupported=s?.ratingMethod==='context'||(s?.ratingMethod==='moves'&&state.settings.ratingMode==='context'&&
    contextPeers(Number(state.players[color]?.rating),model)?.supported===true);
  const primaryTop=s?.moves.filter(m=>{
    if(!m.eligible)return false;
    const p=state.positions[m.ply];
    return state.bests[m.ply-1]?.bestmove===p.from+p.to+(p.promotion||'');
  }).length;
  return describe({side:s,recorded:Number(state.players[color]?.rating),requested:state.settings.ratingMode,
    build,depth:state.reviewDepth??state.settings.engineDepth,
    primaryTop,peerSupported});
}

// This is an isolated display projection. Never write estimates back into
// calibrated results, saved reviews, the engine settings, or player history.
async function loadPredictor(){
  const {loadStrengthModels,estimateStrength}=await import('./developer-strength.js');
  const models=await loadStrengthModels();
  return state=>estimateStrength(state,models);
}

export function createRatingComparison(refresh,load=loadPredictor,loadLinked){
  let status='idle',predict,previous,results,extra,revision=0;
  const linked=createEngineComparison(()=>{revision++;refresh()},loadLinked);
  // Keep the separate SF18 search private to this review. A cancelled or
  // failed job stays associated with the game until the user chooses retry.
  function reset(){
    linked.clear();
    const job=extra;
    if(job)revision++;
    extra=null;
    job?.engine?.terminate();
    job?.finish?.();
    previous=results=null;
  }

  function needsScores(side){
    return side?.complete && side.ratingMethod==='context' && side.decisions>=10 &&
      side.ratingMoves.length!==side.moves.length;
  }

  // This also runs after restoring a saved review, even with Settings closed.
  // Only Model test may start a supplemental search automatically.
  function prepare(state,calibration,createEngine,onProgress){
    if(state.settings.devRatingView==='linked' && linked.remember(state,calibration)==='sf19lite'){
      // Keep the result when switching via the regular Engine settings with the comparison closed.
      linked.snapshot(['w','b'].map(c=>detail(state,calibration,c,'linked')));
    }
    if(state.settings.devRatingView!=='model'){
      if(extra&&!extra.review&&!extra.overview&&(extra.automatic||!extra.engine))reset();
      return;
    }
    if(!calibration||state.blank||state.analyzing||state.analysisError||!state.calibrated||
       state.bests[0]?.calibration?.build!=='nnue')return;
    projection(state);
    if(extra){
      if(extra.engine)extra.onProgress=onProgress;
      return;
    }
    const colors=['w','b'].filter(c=>needsScores(state.calibrated[c]));
    if(colors.length)collect(state,calibration,colors,createEngine,true,onProgress);
  }

  function cancel(){
    if(!extra?.engine)return;
    const job=extra;
    reset();
    extra={positions:job.positions,batchGen:job.batchGen,cancelled:true};
    refresh();
  }

  function retry(){
    linked.retry();
    revision++;
    if(extra?.cancelled||extra?.failed)reset();
    if(status==='error')status='idle';
    refresh();
  }

  // Share an in-flight or completed SF18 comparison. The caller adopts only
  // the missing rating evidence, never the developer model's predictions.
  async function strengthEvidence(state,calibration,colors,createEngine,onProgress){
    projection(state);
    if(extra?.engine){
      const job=extra;
      job.overview=true;
      job.onProgress=onProgress;
      onProgress(job.done,job.total);
      await job.finished;
      if(extra!==job||!job.review)return null;
    }
    // Model test skips sides with fewer than ten nonforced decisions. The
    // saved-review planner counts all plies, so it may require one more side.
    const missing=colors.filter(c=>!extra?.review?.calibrated[c].ratingMethod);
    if(!missing.length)return extra?.review?.bests;
    collect(state,calibration,missing,createEngine,false,onProgress,true);
    const job=extra;
    onProgress(job.done,job.total);
    await job.finished;
    return extra===job ? job?.review?.bests : null;
  }
  function cancelStrength(){
    if(extra?.overview&&extra.engine){
      if(extra.automatic)extra.overview=false;
      else reset();
    }
  }

  async function collect(state,calibration,colors,createEngine,automatic=false,onProgress,overview=false){
    if(extra?.engine||!colors.length)return;
    const {positions,batchGen}=state,bests=(extra?.review?.bests??state.bests).slice();
    const missing=positions.slice(1).map((p,i)=>colors.includes(p.color)?i:null).filter(i=>i!==null);
    const job=extra={positions,batchGen,automatic,overview,onProgress,done:0,total:missing.length};
    job.finished=new Promise(resolve=>{job.finish=resolve});
    const current=()=>extra===job&&state.positions===positions&&state.batchGen===batchGen;
    try{
      const engine=job.engine=createEngine();
      revision++;
      if(!automatic&&!overview)refresh();
      const moves=positions.slice(1).map(p=>p.from+p.to+(p.promotion||''));
      for(const i of missing){
        if(!current())return;
        const history={initialFen:positions[0].fen,moves:moves.slice(0,i)};
        const ratingEvidence=await fixedRatingEvidence(engine,{fen:positions[i].fen,history,played:moves[i],calibration});
        if(!current())return;
        bests[i]={...bests[i],ratingEvidence};
        job.done++;
        job.progress?.();
        job.onProgress?.(job.done,job.total);
      }
      const calibrated=calibratedReview(positions,bests,calibration,state.players,'moves');
      if(colors.some(c=>!calibrated[c].ratingMethod))throw Error('Incomplete comparison');
      job.review={bests,calibrated};
    }catch{
      job.failed=true;
    }finally{
      if(extra===job){
        job.engine?.terminate();
        job.engine=null;
        job.finish();
        revision++;
        job.progress=job.onProgress=null;
        if(current())Promise.resolve().then(refresh);
        else reset();
      }
    }
  }

  function projection(state){
    if(extra&&(extra.positions!==state.positions||extra.batchGen!==state.batchGen))reset();
    return extra?.review?{...state,...extra.review}:state;
  }

  function predictions(state){
    if(status==='idle'){
      status='loading';
      load().then(fn=>{predict=fn;status='ready'},()=>{status='error'}).then(refresh);
    }
    if(!predict)return {};
    if(previous!==state.calibrated){
      previous=state.calibrated;
      try{results=predict(state)}catch{results={}}
    }
    return results;
  }

  function detail(state,calibration,color,view){
    const base=preview(state,color,calibration);
    if(view==='preview')return base;
    if(view==='linked')return linked.detail(state,calibration,color,base);
    state=projection(state);
    const side=state.calibrated[color],build=state.bests[0]?.calibration?.build;
    const model={...base,experimental:true,label:'Model test',fallback:'',method:null,
      first:null,source:'',estimate:null,state:'unavailable'};
    if(base.state==='short')return {...model,state:'short'};
    if(!base.method)return model;
    if(build==='nnue'&&needsScores(side)){
      const pending=!!extra?.engine;
      const note=pending?'Calculating additional Stockfish 18 scores…':
        extra?.failed?'Stockfish 18 could not finish the comparison. Click to retry.':
        extra?.cancelled?'Comparison cancelled. Click to retry.':'Calculate the missing Stockfish 18 scores for this review.';
      return {...model,needsMoves:true,pending,note,retry:!!(extra?.failed||extra?.cancelled),
        done:extra?.done,total:extra?.total};
    }
    const prediction=predictions(state)[color];
    if(!prediction){
      const pending=status==='loading';
      return {...model,pending,retry:status==='error',note:pending?'Loading the local model…':status==='error'?
        'Could not load the local model. Click the estimate to retry.':'This review lacks compatible fixed-node scores.'};
    }
    const measured=describe({side:{...side,rating:prediction.value,ratingMethod:'moves'},
      recorded:base.account,requested:'moves',build});
    const inputs=prediction.assumed?'Assumed 3+0, no clocks':prediction.used?'Move clocks':'No move clocks';
    return {...measured,experimental:true,label:'Model test · E284',inputs};
  }

  function fill(container,state,calibration,createEngine){
    const doc=container.ownerDocument;
    function add(parent,tag,text){
      const node=doc.createElement(tag);
      node.textContent=text;
      parent.append(node);
      return node;
    }
    container.replaceChildren();
    if(state.blank||state.analyzing||state.analysisError||!state.calibrated||!calibration){
      add(container,'p',state.analyzing?'Waiting for analysis…':'Open a game to compare both players.');
      return;
    }
    const colors=['w','b'],view=state.settings.devRatingView;
    const active=linked.remember(state,calibration);
    const table=add(container,'table','');
    table.setAttribute('aria-label','Rating comparison');
    const header=add(table,'tr','');
    for(const text of [view==='linked'?'Review':'Rating','White','Black'])add(header,'th',text).scope='col';
    function row(name,values,labels=[],key){
      const tr=add(table,'tr','');
      if(key&&view===key)tr.className='selected';
      add(tr,'th',name).scope='row';
      values.forEach((value,i)=>{
        const cell=add(tr,'td',value??'—');
        if(labels[i])add(cell,'small',labels[i]);
      });
    }
    if(view==='linked'){
      const details=colors.map(c=>detail(state,calibration,c,view));
      linked.fill(row,text=>add(container,'p',text),state,details,active);
      if(details.some(d=>d.retry)){
        const button=add(container,'button','Retry comparison');
        button.type='button';
        button.className='set-reset';
        button.onclick=retry;
      }
      return;
    }
    const previews=colors.map(c=>detail(state,calibration,c,'preview'));
    const models=colors.map(c=>detail(state,calibration,c,'model'));
    const sides=colors.map(c=>state.calibrated[c]);
    const round=n=>Number.isFinite(n)?50*Math.round(Math.max(0,Math.min(5000,n))/50):null;
    row('Recorded',previews.map(d=>d.account));
    row('Current',sides.map(s=>round(s.rating)),previews.map(d=>headline(d).method),'current');
    const display=d=>d.estimate??(d.pending?'…':d.state==='unavailable'?'—':headline(d).value);
    row('Preview',previews.map(display),[],'preview');
    if(sides.some(s=>s.ratingMethod==='context')){
      const comparison=projection(state);
      row('Moves only',colors.map(c=>{
        const s=comparison.calibrated[c];
        if(!s.ratingMethod||!s.ratingMoves.length||s.ratingMoves.length!==s.moves.length)return null;
        return movesOnlyRating(s.ratingMoves,calibration.movesOnly[s.ratingMoves[0].engine].model);
      }).map(round));
    }
    row('Model test',models.map(display),[],'model');
    const delta=models.map((d,i)=>{
      const current=round(sides[i].rating);
      if(d.estimate===null||current===null)return null;
      const change=d.estimate-current;
      return (change>0?'+':'')+change;
    });
    if(delta.some(d=>d!==null))row('Test Δ vs current',delta);
    const build=state.bests[0]?.calibration?.build;
    const engine=build==='sf19lite'?'Stockfish 19 Lite':build==='nnue'?'Stockfish 18 NNUE':'';
    const inputs=[...new Set(models.map(d=>d.inputs).filter(Boolean))];
    add(container,'p',[engine,...inputs].filter(Boolean).join(' · '));
    if(models.some(d=>d.needsMoves)){
      const message=add(container,'p',extra?.failed?'Comparison failed. You can try again.':
        extra?.cancelled?'Comparison cancelled. Click Calculate comparison to try again.':
        'Stockfish 18 needs extra scores. Calculate them once for this review without changing the saved analysis.');
      const button=add(container,'button','Calculate comparison');
      button.type='button';
      button.className='set-reset';
      function progress(){
        if(!extra?.engine)return;
        message.textContent='Calculating comparison · '+extra.done+' / '+extra.total;
        button.textContent='Cancel comparison';
      }
      if(extra?.engine){extra.progress=progress;progress()}
      button.onclick=()=>{
        if(extra?.engine){cancel();return}
        collect(state,calibration,colors.filter((c,i)=>models[i].needsMoves),createEngine);
      };
    }else if(models.some(d=>d.state==='unavailable'&&!d.pending)){
      add(container,'p',models.find(d=>d.state==='unavailable'&&!d.pending).note);
    }
  }
  return {detail,fill,prepare,reset,retry,strengthEvidence,cancelStrength,get revision(){return revision},get status(){return extra?.engine?'calculating':status}};
}

export function headline(d){
  const value=d.state==='short'?'Too short':d.state==='limited'?'Limited':
    d.pending?(d.needsMoves?'Calculating…':'Loading…'):d.retry?'Retry':d.needsMoves?'Calculate':d.estimate===null?'Unavailable':'≈ '+d.estimate;
  const method=d.variant==='peers'?'RMS Peers':d.variant==='direct'?'E315':d.experimental?'Model test':d.method==='moves'?'Moves only':d.method==='context'?'Peers':'';
  return {value,method};
}

export function createButton(doc,detail,{original=false,category,color,onRetry}={}){
  const button=doc.createElement('button');
  button.lang='en';
  button.translate=false;
  button.type='button';
  button.className=(original?'est-rating':'acc-elo')+' match-count';
  if(category)button.dataset.phaseCategory=category;
  const {value,method}=headline(detail);
  const number=doc.createElement('span'),mode=doc.createElement('span');
  number.textContent=value;
  mode.textContent=method;
  button.append(number,mode);
  if(detail.method)button.dataset.ratingMethod=detail.method;
  const side=color==='w'?'White':'Black';
  if(detail.pending){
    button.disabled=true;
    button.setAttribute('aria-label',side+'. '+detail.note);
    if(detail.needsMoves){
      const bar=doc.createElement('progress');
      bar.className='rating-progress';
      bar.max=detail.total;
      bar.value=detail.done;
      number.replaceChildren(bar);
      button.title=detail.note;
    }
    return button;
  }
  if((detail.retry||detail.needsMoves)&&onRetry){
    button.title=detail.note;
    button.setAttribute('aria-label',side+'. '+detail.note);
    button.onclick=onRetry;
    return button;
  }
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-label',side+'. '+detail.label+'. '+value+'. View estimate details');
  button.setAttribute('aria-description',[detail.fallback,detail.source,detail.note].filter(Boolean).join(' '));
  button.onclick=()=>openReview(doc,button,detail,side);
  return button;
}

function openReview(doc,button,d,side){
  if(doc.querySelector('dialog.match-review'))return;
  const dialog=doc.createElement('dialog');
  dialog.lang='en';
  dialog.translate=false;
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.className='match-review';
  dialog.setAttribute('aria-labelledby','match-title');
  function add(parent,tag,cls,text){
    const el=doc.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=text;
    parent.append(el);
    return el;
  }
  const header=add(dialog,'header');
  add(header,'span','match-eyebrow',side+' · Rating details');
  const close=add(header,'button','match-close','×');
  close.type='button';
  close.setAttribute('aria-label','Close performance details');
  // The native close event can be deferred until a later paint. Restore
  // focus immediately so another estimate can be opened in the same frame.
  function dismiss(){
    if(!dialog.isConnected)return;
    if(dialog.open)dialog.close();
    dialog.remove();
    button.focus({preventScroll:true});
  }
  close.onclick=dismiss;
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss()});
  dialog.addEventListener('close',dismiss,{once:true});
  const title=d.state==='short'?'Too short to rate':d.state==='limited'?'Limited evidence':
    d.first==null?'No estimate':d.experimental?'Experimental strength estimate':d.method==='context'?'How this game compares':'A one-game estimate';
  add(dialog,'h2','',title).id='match-title';
  if(d.fallback)add(dialog,'p','match-fallback',d.fallback+' Using Moves only.');
  const table=add(dialog,'dl');
  function line(label,value,cls){
    const row=add(table,'div');
    add(row,'dt','',label);
    add(row,'dd',cls,value);
  }
  line('Recorded rating',d.account??'Missing','match-account');
  if(d.method){
    line('Method',d.label,'match-method');
    if(d.estimate!==null){
      line(d.method==='moves'?'Lichess blitz estimate':'This game vs peers','≈ '+d.estimate,'match-estimate');
      if(Number.isFinite(d.percentile))line('Peer percentile',(100*d.percentile).toFixed(1)+'%');
      add(dialog,'p','match-explanation',d.explanation||(d.experimental?
        'E284 uses the engine scores and patterns in the moves. It ignores both account ratings. It can miss unusually good or bad performances.':
        d.method==='moves'?
        'Estimated from these moves alone. A game against a bot or another rating pool can give a different result.':
        'Compares this game with games by similarly rated players. Rounding to 50 can give the same number as the recorded rating.'));
    }
  }
  if(d.inputs)line('Time data',d.inputs);
  add(dialog,'p','match-note',d.note);
  if(d.first!==null){
    const matches=add(dialog,'p','match-counts',d.first+' of '+d.total+' matched the engine’s first choice.');
    add(matches,'span','match-source',d.source+' · Forced moves excluded');
    add(dialog,'p','match-caution','A different move can be just as good. Agreement alone cannot establish whether a player used assistance.');
  }
  add(dialog,'footer','', 'One game cannot establish long-term strength. This review never changes your account rating.');
  doc.body.append(dialog);
  dialog.showModal();
  close.focus({preventScroll:true});
}
