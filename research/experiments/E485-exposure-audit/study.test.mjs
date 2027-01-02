import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {digest} from '../E282-rating-models/evidence.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {budget} from '../E483-deeper-material/deeper.mjs';
import {addCase} from './panel.mjs';
import {applicable} from './cache.mjs';
import {decision,change} from './combined.mjs';
import {verdict,summarize} from './measure.mjs';

const line=['e2e4','e7e5','d1h5','b8c6','h5e5'];
const game=(realized,reply,mask=[2])=>{
  const win=warning({mate:1},{mate:1}),loss=warning({mate:1},{mate:-2});
  const rec={mate:false,events:[{...win,top:true},{...win,top:true},{...loss,realized,top:false}]};
  const packed=[[['e2e4',null,1]],null,[['d1h5',null,1]],null,[['h5f3',null,1],['h5e5',null,-2]]];
  const queries=[];
  const [a]=addCase(Chess,{moves:reply?line.concat(reply):line},'w',packed,rec,queries,mask);
  return {...a,queries};
};
test('absence, declined capture and realized capture share the same warning',()=>{
  const a=game(false),b=game(false,'g8e7'),c=game(true,'c6e5');
  for(const x of [a,b,c]){
    assert(x.warning&&x.veto);
    assert.deepEqual(x.queries[x.root],a.queries[a.root]);
    assert(x.captures.some(i=>x.queries[i].played==='c6e5'));
  }
  assert.equal(a.type,'absent');assert.equal(a.actual,null);
  assert.equal(b.type,'declined');assert(!b.captures.includes(b.actual));
  assert.equal(c.type,'realized');assert(c.captures.includes(c.actual));
  assert.throws(()=>game(true,'g8e7'));assert.throws(()=>game(false,null,[]));
});
test('cache reuse requires full history, budget and restriction match',()=>{
  const query={history:line,played:'g8e7'};
  const key=(h,u,b=budget)=>({key:digest([19,h,u,b])});
  const saved=[{sf19:[key(line,null),key(line,'g8e7'),key(line,'c6e5'),key([],null),key(line,null,10)]}];
  const used=applicable([query],saved,'sf19',{majorVersion:19});
  assert.equal(used.size,2);
  assert.equal(applicable([query],saved,'sf19',{majorVersion:18}).size,0);
});
test('same clean reply must beat actual on both scales and both builds',()=>{
  const a={packed:['a1b1',null,1]},b={packed:['a1c1',null,-3]};
  const d={packed:['a1d1',0,null,0,1000,0]};
  const root={sf18:[a,b],sf19:[a,b]},actual={sf18:[a,d],sf19:[a,d]};
  const c={type:'declined',root:0,actual:1,captures:[2,3],gameId:1};
  const proof=[root,actual,{sf18:[a],sf19:[a,b]},{sf18:[a,b],sf19:[a]}];
  const x=verdict(c,proof);
  assert(x.confirmed&&x.severe&&x.cleanTop&&!x.resource);
  proof[2].sf19=[a];
  const y=verdict(c,proof);
  assert(y.resource);
  const out=summarize([x,y]);
  assert.equal(out.survivingGames,1);assert.equal(out.surviving,2);
  assert.equal(out.confirmedResource,1);
});
const fixture=(immediate,both)=>({old:0,switches:{peers:{combined:{chrono:1}}},
  events:[{immediate,prediction:{both}}]});
test('each policy uses its own warning and never adds an old high',()=>{
  const a=fixture(true,false),b=fixture(false,true);
  const choices=g=>['start','mate','material','both'].map(k=>decision(g,'peers',k));
  assert.deepEqual(choices(a),[1,0,1,0]);assert.deepEqual(choices(b),[1,1,0,0]);
  a.old=1;assert.throws(()=>choices(a));a.switches.peers.combined.chrono=0;
  assert.deepEqual(choices(a),[0,0,0,0]);
});
test('losing both flags for the same player leaves the pair tied',()=>{
  const a=fixture(true,false),b=fixture(false,true),c=fixture(false,false);
  const pairs=[[a,b],[a,c],[c,b]].map(pair=>({pair,weight:1,stratum:'one'}));
  const result=change(pairs,g=>decision(g,'peers','both'),()=>1,485);
  assert.equal(result.net,0);assert.equal(result.improved,1);assert.equal(result.worsened,1);
});
