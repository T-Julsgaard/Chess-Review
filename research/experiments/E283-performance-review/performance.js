// Shared by the offline research preview and the evaluation.
// A known peer distribution can qualify a game. It never writes an Elo.
(function(root){
  function review({mode,scope,decisions,equal,first,contested,rating,rank,effective,value,timed}){
    if(!['moves','context'].includes(mode))throw Error('Unknown mode');
    if(![first,equal,contested,decisions].every(n=>Number.isSafeInteger(n)&&n>=0)||
       first>equal||equal>decisions||contested>decisions)throw Error('Invalid decision counts');
    const base={mode,decisions,equal,first,contested};
    const evidence=reason=>({...base,type:'evidence',reason});
    if(!decisions)return evidence('forced');
    if(decisions<10)return evidence('short');
    if(scope!=='lichess-blitz')return evidence(scope==='bot'?'bot':'pool');
    if(contested<5)return evidence('easy');
    if(equal===decisions)return evidence('perfect');
    if(mode==='context'){
      if(!Number.isFinite(rating)||rating<=0)return evidence('unknown');
      if(!Number.isFinite(effective)||effective<20||!Number.isFinite(rank)||rank<0||rank>1)
        return evidence('support');
      const percentile=Math.round(100*rank);
      return {...base,type:'comparison',percentile,label:rank>=.9?'Exceptional game':
        rank>=.7?'Above typical':rank>=.3?'Typical game':rank>=.1?'Below typical':'Difficult game'};
    }
    if(!Number.isFinite(value)||value<600||value>2700)return evidence('range');
    return {...base,type:'strength',estimate:50*Math.round(value/50),timed:timed===true};
  }
  root.E283=Object.freeze({review});
})(globalThis);
