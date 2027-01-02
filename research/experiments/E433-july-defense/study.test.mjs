import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {join,passes,details} from './sample.mjs';
import '../E432-material-defense/study.test.mjs';

test('July changes only the ledger, subset path and relative import of June extraction',()=>{
  const text=p=>readFileSync(new URL(p,import.meta.url),'utf8').replaceAll('\r','');
  const june=text('../E432-material-defense/extract.mjs');
  assert.equal(text('./extract.mjs'),june.replace('D025-population-histories','D026-fresh-confirmation')
    .replace('/fit-nodes19.json.gz','/test-nodes19.json.gz')
    .replace("from './defense.mjs'","from '../E432-material-defense/defense.mjs'"));
});

test('both strict lower limits, sample sizes and reach are necessary',()=>{
  const ok={full:{n:100,material:{lower:.51}},opposite:{n:50,material:{lower:.501}},reach:true};
  assert(passes(ok));
  assert(!passes({...ok,reach:false}));
  for(const key of ['full','opposite']){
    assert(!passes({...ok,[key]:{...ok[key],material:{lower:.5}}}));
    assert(!passes({...ok,[key]:{...ok[key],n:ok[key].n-1}}));
  }
});

test('join handles sparse input ordinals but rejects wrong games and decisions',()=>{
  const base={B:1120,H:840,y:900,fold:2,plain:1120,pace:1200};
  const rows=[{...base,i:1},{...base,i:3,H:1200}];
  const decisions=[{},{}];
  const expected=digest([{...base,decision:{}},{...base,H:1200,decision:{}}]);
  const game={other:0,newly:0,attacked:0,costly:1,n:20,loss:1,
    defense:{tested:20,threats:3,opportunities:2,effective:1,material:2,low:1,afterCapture:1}};
  const triple=[game,game,game];
  const sample=join(rows,decisions,[[1,triple]],expected);
  assert.equal(sample[0].def.opportunities,6);
  assert.equal(sample[1].def,null);
  assert.throws(()=>join(rows,decisions,[[3,triple]],expected));
  assert.throws(()=>join(rows,decisions,[[1,triple],[1,triple]],expected));
  assert.throws(()=>join(rows,[{},null],[[1,triple]],expected));
});

test('material counts include ties and isolate opposite cases',()=>{
  const rows=Array.from({length:6},(_,j)=>({j,pace:1150,H:850,B:1200,y:j%2?1300:900,
    stats:{other:0,strict:0,n:100,costly:10,loss:4},
    def:{opportunities:4,games:3,effective:1,material:[2,4,3,3,4,1][j],low:1}}));
  const stats={n:3,material:{mean:.5}};
  const counts=details(rows,{full:stats,opposite:stats,hash:digest([[0,1],[2,3],[4,5]])});
  assert.deepEqual(counts,{full:[1,1,1],opposite:[1,1,1]});
});
