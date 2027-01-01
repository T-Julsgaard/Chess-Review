import {adapter} from '../E342-browser-peers/flow.mjs';

// The host calls reset before replacing the review. E337 itself has no
// knowledge of the UI or review identity. Check the owner again on each
// side of both asynchronous operations, including the first module import.
export function projection({state,calibration,id,open,load,sha256}){
  let generation=0,lab,refreshes=0,aborts=0;
  const gate=adapter(open,load);
  function reset(){
    generation++;
    lab?.cancel();
  }
  const metrics=()=>({...gate.calls,generation,aborts,refreshes});
  function binding(){
    const s=state();
    return [generation,id(),s.pgn,s.batchGen,s.positions,s.bests,s.calibrated,s.activeEngineBuild,
      s.settings.ratingMode,s.players.w.rating,s.players.b.rating];
  }
  async function view(selected){
    const owner=binding(),matches=()=>binding().every((v,i)=>Object.is(v,owner[i]));
    const input=()=>({...state(),settings:{...state().settings,devRatingView:selected}});
    const module=await gate.activate(input());
    if(!module)return {status:'inactive'};
    if(!matches())return {status:'superseded'};
    lab??=module.createPeerLab({load:args=>{
      args.signal.addEventListener('abort',()=>{aborts++;},{once:true});
      return gate.fetchFile(args);
    },sha256,refresh:()=>{refreshes++;}});
    let current=lab.view(input(),calibration());
    if(current.retry)current=lab.retry(input(),calibration());
    if(current.status==='loading'){
      await lab.settled();
      if(!matches())return {status:'superseded'};
      current=lab.view(input(),calibration());
    }
    return current;
  }
  return {reset,metrics,view};
}
