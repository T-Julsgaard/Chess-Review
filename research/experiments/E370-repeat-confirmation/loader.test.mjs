import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extras,plain,records,rotation} from './loader.mjs';
import {features} from '../E321-sf19-histories/model.mjs';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';

const names=['base','shipped','second','third','steady','repeatErrors','errorRate','longest','recoveries','after','other'];
const rich=n=>Object.fromEntries(names.map((k,i)=>[k,n+i]));
const triple=n=>[rich(n),rich(n+1),rich(n+2)];
function forbid(){throw Error('forbidden input');}

test('plain uses the E321 order, spans and no tactical values or ratings',()=>{
  const games=triple(70);
  const a=plain(games,names);
  assert.deepEqual(a,features(games.map((rich,i)=>({rich,tactics:{tactic_a:-3*i,tactic_b:9}}))).plain);
  assert.deepEqual(Object.keys(a),[...names,...names.slice(0,10).map(k=>'span_'+k)]);
  assert.equal(a.base,71);assert.equal(a.span_steady,2);
  assert.throws(()=>plain(games,names.toReversed()));
  for(const key of ['ratingTarget','direct','outcome','fold','clock']){
    assert.throws(()=>plain(games.map(g=>({...g,[key]:1})),[...names,key]));
  }
  games[2].other=NaN;
  assert.throws(()=>plain(games,names));
});

test('both triples select focal features only, preserving order and target one',()=>{
  const ratings=[701];Object.defineProperty(ratings,1,{get:forbid});
  const early=triple(20).map((rich,i)=>{
    const rows=[{get rich(){return forbid();}},{get rich(){return forbid();}}];
    rows[i%2]={rich,get ratingTarget(){return forbid();}};
    return {rows,focal:i%2};
  });
  assert.deepEqual(records([{ratings,early,late:triple(40),fold:3}],names),[
    {fold:3,y:701,first:plain(triple(20),names),last:plain(triple(40),names)}]);
});

function fixtures(){
  const source=[{role:'train',sample:'general'},...[700,704,707].map((rating,j)=>({
    role:'train',sample:'below',stratum:'below',timeControl:'300+0',sourceMonth:'2026-08',
    at:j,id:'g'+j,focal:'u',players:[{id:'p'+j,rating:750},{id:'u',rating}]
  }))];
  const fit=source.slice(1).map(g=>({...g,role:'fit',weight:1}));
  const row={role:'fit',extra:true,fold:null,weight:1,y:700,gameY:[700,704,707],
    single:triple(30).map(g=>Object.values(g)),plain:plain(triple(30),names),
    get direct(){return forbid();},get oof(){return forbid();}};
  return [source,fit,[row],new Set(['old']),new Set(['old-game']),names];
}

test('D022 supplements must reproduce D024 fit, match every rating and feature and avoid D017',()=>{
  assert.deepEqual(extras(...fixtures()),[{first:plain(triple(30),names),y:700}]);
  for(const change of [
    ([source])=>{source[1].role='calibration';},
    ([,fit])=>{fit[0].weight=2;},
    ([,fit])=>fit.reverse(),
    ([,,[r]])=>{r.extra=false;},
    ([,,[r]])=>{r.gameY[2]++;},
    ([,,[r]])=>{r.gameY[0]=r.y=650;},
    ([,,[r]])=>{r.single[0].reverse();},
    ([,,[r]])=>{r.plain.base++;},
    ([,,,people])=>people.add('p2'),
    ([,,,people])=>people.add('u'),
    ([,,,,games])=>games.add('g0')
  ]){
    const fixture=fixtures();change(fixture);
    assert.throws(()=>extras(...fixture),assert.AssertionError);
  }
});

test('H refit excludes held labels and training second triples, and uses the same tree on each block',()=>{
  const items=Array.from({length:125},(_,i)=>({
    fold:i%5,first:{x:i},get y(){return this.fold===4?forbid():600+i*5;},
    get last(){return this.fold===4?{x:124-i}:forbid();},
    get direct(){return forbid();}
  }));
  const extra=[{first:{x:124},y:1250}];
  const {tree,proof,values}=rotation(items,extra,4);
  const fit=[...items.filter(r=>r.fold!==4),...extra];
  const expected=fitMoves(fit.map(r=>({split:'train',rich:r.first,ratingTarget:r.y})),
    {kind:'boost',rounds:240,depth:4,clock:false});
  assert.deepEqual(tree,expected);
  assert.equal(proof.train,101);assert.equal(proof.held,25);
  assert.notEqual(values[0].h[0],values[0].h[1]);
  for(const [j,{i,h}] of values.entries()){
    assert.equal(i,j*5+4);
    assert.deepEqual(h,[items[i].first,items[i].last].map(rich=>estimate(expected,{rich})));
  }
});
