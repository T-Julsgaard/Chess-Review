import {contextPeers, MIN_RATING_DECISIONS} from './public-scoring.js';
import {fixedRatingEvidence} from './calibrated-search.js';
import {createEngineScorer} from './engine-comparison.js';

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
  const label=method==='context'?'Performance':'Strength';
  const fallback=requested==='context'&&method==='moves'?
    (!valid?'No valid rating came with this game.':!peerSupported?'Too few comparable players at this rating.':
      'Peer comparison unavailable for this review.'):'';
  if(n<MIN_RATING_DECISIONS)return {...unavailable,method,summary:'Too short',state:'short',label,
    total:n,source:'',fallback,note:'Only '+n+' nonforced '+(n===1?'decision':'decisions')+
      '. A comparison needs at least '+MIN_RATING_DECISIONS+'.'};
  if(!supported||!Number.isInteger(first)||first<0||first>n||!Number.isFinite(side.rating))return unavailable;
  let tail=0;
  if(fixed){
    for(let i=n-1;i>=0&&rows[i].bestExpected===0;i--)tail++;
    const prev=rows[n-tail-1];
    if(tail<3||tail*4<n||!(prev?.bestExpected>=.35&&prev.bestExpected-prev.loss<=.10+1e-12))tail=0;
  }
  const exact=first===n;
  const estimate=50*Math.round(Math.max(0,Math.min(5000,side.rating))/50);
  const note=tail?'For the last '+tail+' decisions, even the best move scored zero expected points in this search. '+
    'This search could not measure further loss on those turns.':
    exact?'Every nonforced move matched this search. Another engine or depth can choose differently.':
    'Several moves can be equally good. Only the engine’s first choice counts as a match.';
  return {account,method,summary:first+' / '+n,first,total:n,estimate,source,label,fallback,tail,note,
    state:exact?'exact':'measured'};
}
function baselineDetail(state,color,calibration){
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

// Ratings are a projection of this review's evidence. Never persist model
// outputs as engine scores or use a requested build to identify a fallback.
export function createRatingEstimates(refresh, load) {
  let revision = 0, worker;
  const scorer = createEngineScorer(() => { revision++; refresh(); }, load);
  function cancelStrength() {
    const active = worker;
    worker = null;
    active?.terminate();
  }
  function reset() {
    cancelStrength();
    scorer.clear();
  }
  function detail(state, calibration, color) {
    return scorer.detail(state, calibration, color, baselineDetail(state, color, calibration));
  }
  function retry() {
    scorer.retry();
    revision++;
    refresh();
  }

  // An SF18 peer review can lack fixed-node evidence for one or both
  // players. Collect only those sides, on demand, in one disposable worker.
  async function strengthEvidence(state, calibration, colors, createEngine, onProgress) {
    if (worker || !colors.length) return null;
    const {positions, batchGen} = state, bests = state.bests.slice();
    const moves = positions.slice(1).map(p => p.from + p.to + (p.promotion || ''));
    const total = positions.slice(1).filter(p => colors.includes(p.color)).length;
    let engine, done = 0;
    const current = () => worker === engine && state.positions === positions && state.batchGen === batchGen;
    try {
      engine = worker = createEngine();
      onProgress(0, total);
      for (let i = 0; i < moves.length; i++) {
        if (!colors.includes(positions[i + 1].color)) continue;
        if (!current()) return null;
        const history = {initialFen:positions[0].fen, moves:moves.slice(0, i)};
        const ratingEvidence = await fixedRatingEvidence(engine, {fen:positions[i].fen, history, played:moves[i], calibration});
        if (!current()) return null;
        bests[i] = {...bests[i], ratingEvidence};
        onProgress(++done, total);
      }
      return bests;
    } catch {
      return null;
    } finally {
      if (worker === engine) cancelStrength();
    }
  }
  return {detail, reset, retry, strengthEvidence, cancelStrength, get revision() { return revision; }};
}

export function createButton(doc,detail,{original=false,category,color,onRetry}={}){
  const button=doc.createElement('button');
  button.lang='en';
  button.translate=false;
  button.type='button';
  button.className=(original?'est-rating':'acc-elo')+' match-count';
  if(category)button.dataset.phaseCategory=category;
  const value = detail.state === 'short' ? 'Too short' : detail.state === 'limited' ? 'Limited' :
    detail.pending ? '…' : detail.retry ? 'Retry' : detail.estimate == null ? '—' : '≈ ' + detail.estimate;
  button.textContent = value + (detail.lowerConfidence ? '*' : '');
  if (detail.lowerConfidence) button.title = 'Lower confidence. ' + detail.note;
  if (detail.estimate == null) button.classList.add('rating-status');
  if(detail.method)button.dataset.ratingMethod=detail.method;
  const side=color==='w'?'White':'Black';
  if(detail.pending){
    button.disabled=true;
    button.setAttribute('aria-label',side+'. '+detail.note);
    return button;
  }
  if(detail.retry&&onRetry){
    button.title=detail.note;
    button.setAttribute('aria-label',side+'. '+detail.note);
    button.onclick=onRetry;
    return button;
  }
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-label',side+'. '+detail.label+'. '+value+
    (detail.lowerConfidence ? '. Lower confidence' : '')+'. View estimate details');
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
  close.setAttribute('aria-label','Close rating details');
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
    d.first==null?'No estimate':d.method==='context'?'How this game compares':'A one-game estimate';
  add(dialog,'h2','',title).id='match-title';
  if(d.lowerConfidence)add(dialog,'p','match-fallback','* Lower confidence. '+d.note);
  if(d.fallback)add(dialog,'p','match-fallback',d.fallback+(d.estimate == null ? '' : ' Showing strength instead.'));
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
      if (d.account != null) {
        const difference = d.estimate - d.account;
        line('Difference', (difference > 0 ? '+' : '') + difference);
      }
      if(Number.isFinite(d.percentile))line('Peer percentile',(100*d.percentile).toFixed(1)+'%');
      add(dialog,'p','match-explanation',d.explanation||(
        d.method==='moves'?
        'Estimated from these moves alone. A game against a bot or another rating pool can give a different result.':
        'Compares this game with games by similarly rated players. Rounding to 50 can give the same number as the recorded rating.'));
    }
  }
  if(d.inputs)line('Time data',d.inputs);
  if(!d.lowerConfidence)add(dialog,'p','match-note',d.note);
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
