import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {calibratedReview,ratingSearchPlan,scoringEvidenceComplete,ratingEvidenceComplete} from '../../../lib/calibrated-review.js';
import {moveGrade} from '../../../move-grades.js';
import {gameStatistics,criticalReply,CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {assembled} from '../E366-browser-queue/source.mjs';
import {canonical} from '../E382-full-reviews/policy.js';
import {read,fixtures} from './source.mjs';

const text=read('analysis.js');
const slice=(a,b)=>{
  const i=text.indexOf(a),j=text.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return text.slice(i,j);
};
const code=assembled(text,[
  slice('function epdOf(fen)','async function loadBook()'),
  slice('function scoringSettingsSnapshot()','function reusableSf19Analysis('),
  `const profileWorkspace=null,learningWorkspace=null;
   const S={...initialState,positions:buildPositions(initialState.pgn)};
   const inputs=S.positions.map(({fen},i)=>({
     fen,history:searchHistory(S.positions,i),
     played:i<S.total?S.positions[i+1].from+S.positions[i+1].to+(S.positions[i+1].promotion||''):null
   }));
   let writes=0;
   function saveToLibrary(){writes++;}
   function paintBoard(){}
   function renderReview(){}
   function renderBestArrow(){}
   function renderStats(){}
   function renderGraph(){}
   function renderMoves(){}
   ({inputs,positions:S.positions,settings:scoringSettingsSnapshot(),settingsKey:analysisSettingsKey(),
     apply(primary,width,rows,order){
       S.settings.classifyLines=S.settings.engineLines=width;
       S.bests=structuredClone(primary);
       S.evals=S.bests.map((r,i)=>whiteRel(r.score,S.positions[i].fen));
       computeDerived();
       const opportunities=[...S.brilliantChecks];
       if(rows){
         for(const i of order){
           rememberAnnotationSearch(i,panelContextKey(i),width,rows[i]);
         }
         computeDerived();
       }
       return {bests:S.bests,evals:S.evals,classes:S.classif.slice(1),grades:S.moveGrades.slice(1),
         numerical:JSON.stringify({acc:S.acc,calibrated:S.calibrated}),
         opportunities,writes,context:inputs.slice(0,-1).map(({fen},i)=>({
           fen,depth:reviewDepth(),key:panelContextKey(i),build:S.activeEngineBuild
         }))};
     }})`
].join('\n'),false).replace(/^import .+;$/gm,'');

export function review(spec,resources){
  const {name,depth,build}=spec,pgn=fixtures[name],board=new Chess();
  board.loadPgn(pgn);
  const total=board.history().length;
  const players={w:{rating:pgn.match(/\[WhiteElo "(\d+)"\]/)?.[1]},
    b:{rating:pgn.match(/\[BlackElo "(\d+)"\]/)?.[1]}};
  const initialState={pgn,total,players,idx:0,meSide:'w',headers:{},clocks:[],acc:{},accElo:{},
    searchPreviews:[],counts:{},activeEngineBuild:build,settings:{classifyLines:1,engineLines:1,
      enginePath:build,engineDepth:depth,engineHash:16,engineSkill:20,ratingMode:'context',
      clsClearAdv:2,clsMistakeLoss:1.2,clsMissTol:0.5}};
  const make=()=>runInNewContext(code,{initialState:structuredClone(initialState),structuredClone,
    Chess,expectedPoints,SF19_OUTCOME,calibratedReview,moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP,
    BOOK:resources.book,CALIB:resources.calibration},{timeout:2000});
  const first=make(),inputs=structuredClone(first.inputs);
  const plan=ratingSearchPlan(first.positions,players,first.settings.ratingMode,resources.calibration,build);
  const requests=inputs.map((input,i)=>({...input,settings:first.settings,calibration:resources.calibration,
    needMovesOnly:i<total&&plan[first.positions[i+1].color]}));
  return {requests,total,
    checkPrimary(roots){
      assert.equal(roots.length,requests.length);
      assert(scoringEvidenceComplete(roots,total,resources.calibration));
      assert(ratingEvidenceComplete(first.positions,roots,players,first.settings.ratingMode,resources.calibration));
      for(const [i,root] of roots.entries()){
        assert.equal(root.lines[0].bound,'exact');
        assert.equal(root.bestmove,root.lines[0].pv.split(' ')[0]);
        assert(new Chess(inputs[i].fen).moves({verbose:true}).some(m=>m.lan===root.bestmove));
        if(i<total)assert.equal(root.calibration.build,build);
      }
    },
    apply(roots,width=1,rows,order){
      const x=structuredClone(make().apply(roots,width,rows,order));
      const {bests,evals,context,...rest}=x;
      const record={pgn,engineBuild:build,settingsKey:first.settingsKey,bests,evals};
      const clean=structuredClone(bests);
      for(const root of clean)delete root.annotationSearch;
      assert.equal(canonical(clean),canonical(roots));
      return {...rest,context,record,order:[...new Set([...x.opportunities,...Array.from({length:total},(_,i)=>i)])]};
    }};
}
