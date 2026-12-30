// No engine, storage, network or fitting. Consume a completed per-side review.
export function describe({side,recorded,requested,build,depth,primaryTop,peerSupported}){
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
export function fromReview(state,color,peerSupported){
  const s=state.calibrated?.[color];
  const primaryTop=s?.moves.filter(m=>{
    if(!m.eligible)return false;
    const p=state.positions[m.ply];
    return state.bests[m.ply-1]?.bestmove===p.from+p.to+(p.promotion||'');
  }).length;
  return describe({side:s,recorded:Number(state.players[color]?.rating),requested:state.settings.ratingMode,
    build:state.bests[0]?.calibration?.build,depth:state.reviewDepth??state.settings.engineDepth,
    primaryTop,peerSupported});
}
