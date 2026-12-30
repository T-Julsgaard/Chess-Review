// Standalone engine migration smoke. Synthetic boards only, one worker at a time.
import { Engine, engineConfig } from '../../tools/calibration/engine.mjs';
import { Chess } from '../../lib/chess.js';
import { positionCommand,commandNeedsChess960 } from '../../engine/uci.js';
import assert from 'node:assert/strict';
import { once } from 'node:events';
const cases=[
 ['standard',new Chess().fen(),'a2a3'],
 ['promotion','7k/P7/8/8/8/8/8/6K1 w - - 0 1','a7a8n'],
 ['mate','7k/8/5KQ1/8/8/8/8/8 w - - 0 1','g6g7'],
 ['Chess960','4k3/8/8/8/8/8/8/RK5R w HA - 0 1','b1h1'],
];
const budget={kind:'nodes',value:20000};
for (const file of ['engine/stockfish-nnue.js','engine/stockfish-19-lite-single.js']){
 const cfg=await engineConfig(file,budget);
 const engine=new Engine(file);
 const exit=once(engine.child,'exit');
 const timer=setTimeout(()=>engine.close(),10000);
 const rows=[];
 try{
   const {identity,uci}=await engine.init(cfg);
   const elo=uci.find(l=>l.startsWith('option name UCI_Elo '));
   const range=elo?.match(/min (\d+) max (\d+)/);
   assert(range && Number(range[1])<=1320 && Number(range[2])>=3190, 'Coach Elo bounds changed');
   const send=s=>engine.send(s);
   const until=pred=>engine.until(pred,10000);
   async function ready(){
     send('isready');
     const lines=await until(l=>l==='readyok');
     assert(!lines.some(l=>/unknown|error|invalid/i.test(l)));
   }
   async function run([label,fen],restricted=null,allowRecovery=true){
     const legal=new Chess(fen).moves({verbose:true}).map(m=>m.lan);
     if(restricted) assert(legal.includes(restricted));
     const command=positionCommand(fen,{initialFen:fen,moves:[]});
     const is960=commandNeedsChess960(command);
     assert.equal(is960,label==='Chess960');
     send('setoption name UCI_Chess960 value '+is960);
     send('ucinewgame'); send('setoption name Clear Hash'); await ready();
     send(command); send('go nodes 20000'+(restricted?' searchmoves '+restricted:''));
     const lines=await until(l=>l.startsWith('bestmove '));
     assert(!lines.some(l=>/unknown|error|invalid/i.test(l)));
     const best=lines.at(-1).split(' ')[1];
     assert(legal.includes(best));
     if(restricted) assert.equal(best,restricted);
     const info=lines.filter(l=>/^info .* score /.test(l)&&!/(upperbound|lowerbound)/.test(l)&&/ pv /.test(l)).at(-1);
     assert(info);
     if(info.split(' pv ')[1].split(' ')[0]!==best){
       assert(allowRecovery&&!restricted);
       return {...await run([label,fen],best,false),recovered:true};
     }
     const score=info.match(/ score (mate|cp) (-?\d+)/);
     const wdl=info.match(/ wdl (\d+) (\d+) (\d+)/)?.slice(1).map(Number);
     assert(score&&wdl&&wdl.reduce((a,b)=>a+b)===1000);
     if(label==='mate')assert.equal(score[0],' score mate 1');
     return {label,best,restricted,score:score[0].trim(),wdl};
   }
   for(const c of cases){ rows.push(await run(c),await run(c,c[2])); }
   send('setoption name UCI_Chess960 value false'); send('ucinewgame'); await ready();
   send('position startpos'); send('go infinite');
   await until(l=>l.startsWith('info depth 6 '));
   const started=performance.now();
   send('stop');
   const stopped=await until(l=>l.startsWith('bestmove '));
   const stopMs=performance.now()-started;
   assert(new Chess().moves({verbose:true}).some(m=>m.lan===stopped.at(-1).split(' ')[1]));
   await ready();
   const recovery=await run(cases[0]); assert.deepEqual(recovery,rows[0]);
   console.log(JSON.stringify({identity,network:cfg.network,elo,checks:rows.length,stopMs,recoveredAfterStop:true}));
 }finally{clearTimeout(timer);engine.close();await exit;}
}
