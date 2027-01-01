import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {features} from '../E321-sf19-histories/model.mjs';

// E321's features() also constructs a separate tactical vector. Verify
// invariance to a changed sentinel value and name on every plain input.
export function plain(triple,names){
  assert.equal(triple.length,3);
  for(const x of triple){
    assert.deepEqual(Object.keys(x),names);
    assert(Object.values(x).every(Number.isFinite));
    assert(!names.some(k=>/direct|rating|target|label|opponent|player|fold|result|outcome|weight|clock/i.test(k)));
  }
  const a=features(triple.map(rich=>({rich,tactics:{tactic_placeholder:0}}))).plain;
  const b=features(triple.map((rich,i)=>({rich,tactics:{tactic_changed:i+1}}))).plain;
  assert.deepEqual(a,b);
  assert.equal(Object.keys(a).length,names.length+10);
  assert(Object.values(a).every(Number.isFinite));
  return a;
}

export function records(histories,names){
  return histories.map(({early,late,ratings,fold})=>({
    fold,y:ratings[0],
    first:plain(early.map(g=>g.rows[g.focal].rich),names),
    last:plain(late,names)
  }));
}

// Recreate the E321 extras() transformation and check every account
// against the full D017 roster, including later opponents.
export function extras(source,fit,features,people,ids,names){
  assert(source.every(g=>g.role==='train'));
  const selected=source.filter(g=>['below','lower'].includes(g.sample)).map(g=>({...g,role:'fit',weight:1}));
  assert.equal(digest(selected),digest(fit));
  assert.equal(selected.length,features.length*3);
  const added=[],accounts=new Set(),games=new Set();
  for(const [i,r] of features.entries()){
    const abc=selected.slice(i*3,i*3+3),[a]=abc;
    assert(r.role==='fit'&&r.extra===true&&r.weight===1&&r.fold===null);
    // E322 does not store a sampling field. The signed games carry it.
    assert.equal(r.gameY.length,3);
    const group=new Set();
    for(const [j,g] of abc.entries()){
      assert.equal(g.sourceMonth,'2026-08');
      assert(g.focal===a.focal&&g.timeControl===a.timeControl&&g.sample===a.sample);
      assert(g.sample===g.stratum&&(!j||g.at>abc[j-1].at));
      assert(!ids.has(g.id)&&!games.has(g.id));
      games.add(g.id);
      for(const p of g.players)group.add(p.id);
      assert.equal(g.players.find(p=>p.id===g.focal).rating,r.gameY[j]);
    }
    assert.equal(group.size,4);
    for(const id of group){
      assert(!people.has(id)&&!accounts.has(id));
      accounts.add(id);
    }
    assert(Number.isInteger(r.y)&&r.y===r.gameY[0]&&r.y>0&&r.y<1000);
    assert.equal(a.sample,r.y<800?'below':'lower');
    assert(r.single.every(v=>v.length===names.length));
    const first=plain(r.single.map(v=>Object.fromEntries(names.map((k,j)=>[k,v[j]]))),names);
    assert.deepEqual(first,r.plain);
    added.push({first,y:r.y});
  }
  return added;
}

const settings={kind:'boost',rounds:240,depth:4,clock:false};
export function rotation(items,added,f){
  assert([0,1,2,3,4].includes(f));
  const training=[...items.filter(r=>r.fold!==f),...added].map(r=>({
    rich:r.first,ratingTarget:r.y,split:'train'
  }));
  const tree=fitMoves(training,settings),values=[];
  for(const [i,r] of items.entries())if(r.fold===f){
    const h=[r.first,r.last].map(rich=>{
      assert.deepEqual(Object.keys(rich),tree.names);
      return estimate(tree,{rich});
    });
    assert(h.every(Number.isFinite));
    values.push({i,h});
  }
  return {tree,values,proof:{fold:f,train:training.length,held:values.length,
    inputs:digest(training),model:digest(tree),outputs:digest(values)}};
}

export function refitH(items,added,frozen,done){
  assert.equal(items.length,2215);assert.equal(added.length,412);
  const results=new Array(items.length),proof=[];
  for(const f of [4,0,1,2,3]){
    const part=rotation(items,added,f);
    assert.equal(part.proof.train,2184);assert.equal(part.proof.held,443);
    assert.deepEqual(part.tree.names,frozen.names);
    if(f===4)assert.equal(part.proof.model,digest(frozen),'E321 plain model differs');
    for(const {i,h} of part.values){
      assert.equal(results[i],undefined);
      assert.equal(items[i].fold,f);
      results[i]=h;
    }
    proof.push(part.proof);done(part.proof);
  }
  assert(!results.includes(undefined));
  return {results,proof};
}
