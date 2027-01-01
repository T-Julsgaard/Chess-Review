import assert from 'node:assert/strict';
import {ids,gameId} from './fixture.js';

export const changed={text:'This review changed elsewhere.',button:'Load saved review'};
const archive={text:'Saved Stockfish 18 review · read-only',button:null};
const retry={text:'1 review has not been saved.',button:'Retry saving'};
const has=(view,kind,result)=>view.results.some(item=>item.kind===kind&&item.result===result);
function shown(view,row,build,count=0){
  assert.equal(view.id,row.id);
  assert.equal(row.build,build);
  assert.equal(view.build,build);
  assert.equal(view.label,build==='nnue'?'Stockfish 18 NNUE':'Stockfish 19 Lite');
  assert.equal(view.evidence,row.evidence);
  assert.equal(view.primary,count);
  assert.equal(view.pending,0);
  if(count) {
    assert(view.workers>0&&view.go>0);
    assert(has(view,'primary','saved'));
  }
}
function fresh(view,row,build,count=0){
  shown(view,row,build,count);
  assert.equal(view.mounts,1);
  assert.equal(view.restored,!count);
}
function untouched(row,prior){
  for(const key of ['raw','evidence','row','favorite','id','build','annotations'])
    assert.equal(row[key],prior[key],key);
}
function annotations(view,expected) {
  assert.equal(view.primary,0);
  assert.equal(view.lines,2);
  assert(view.go>0);
  assert(has(view,'lines',expected));
  // The actual engine decides whether a category changes immediately.
  for(const outcome of view.results.filter(x=>['annotation','flush'].includes(x.kind)))
    assert.equal(outcome.result,expected);
}
export function verify(events,lifecycle,arm){
  const guarded=arm==='guarded';
  assert(['stock','guarded'].includes(arm));
  assert.deepEqual(lifecycle,{attached:[],detached:[],remaining:0,reviews:0});
  assert.equal(events.length,ids.length*2+1);
  const rows=[],coverage=new Set(),outcomes=new Set();
  let original;
  for(const [i,name] of ids.entries()) {
    assert.deepEqual(events[2*i],{type:'start',name,arm});
    const {trace:t,...tag}=events[2*i+1];
    assert.deepEqual(tag,{type:'trial',name,arm});
    const id=gameId(name);
    for(const row of Object.values(t)){
      assert.equal(row.id,name==='import'&&row===t.a?gameId('seed'):id);
      assert.match(row.evidence,/^[a-f0-9]{64}$/);
      if(row.results) {
        assert.equal(row.external,0);
        assert.deepEqual(row.errors,[]);
        assert.equal(row.attempts,row.results.filter(x=>x.result!=='changed').length);
        assert.equal(row.failed,row.results.filter(x=>x.result==='failed').length);
        for(const entry of row.results) {
          coverage.add(entry.kind);
          outcomes.add(entry.kind+'-'+entry.result);
          assert.equal(entry.build,row.build);
          assert.equal(entry.confirmed,row===t.reanalysis&&entry.kind==='primary');
        }
      } else {
        for(const key of ['raw','row'])assert.match(row[key],/^[a-f0-9]{64}$/);
        assert.equal(row.favorite,name!=='seed');
      }
    }
    const last=t.final;
    if(name==='seed'){
      original=last;
      fresh(t.a,last,'nnue',1);
      assert.equal(t.a.mode,'moves');
    } else {
      assert.equal(t.before.raw,original.raw);
      assert.equal(t.before.evidence,original.evidence);
    }
    if(['historical','removed'].includes(name)) {
      for(const [view,row] of [[t.a,t.firstSave],[t.reload,last]]){
        assert.equal(view.registered,name!=='removed');
        assert.equal(view.engine,'sf19lite');
        assert.equal(row.preferred,'sf19lite');
        if(guarded){
          fresh(view,row,'nnue');
          assert(view.archive);
          assert.deepEqual(view.notice,archive);
          assert.equal(view.go+view.workers+view.attempts,0);
          untouched(row,t.before);
        } else {
          fresh(view,row,'sf19lite',view===t.a?1:0);
          assert.notEqual(row.raw,t.before.raw);
        }
      }
    } else if(name==='import') {
      fresh(t.a,original,'nnue');
      shown(t.after,last,'nnue');
      assert(t.after.restored&&has(t.after,'import','saved'));
      assert.equal(t.after.mounts,2);
      assert.equal(last.evidence,t.before.evidence);
    } else if(name!=='seed'){
      fresh(t.a,t.before,'nnue');
      assert.equal(t.a.mode,'moves');
      if(['retry','recover'].includes(name)){
        untouched(t.afterFailure,t.before);
        assert.equal(t.denied.failed,1);
        assert.equal(t.denied.primary,0);
        assert.equal(t.denied.pending,1);
        assert.deepEqual(t.denied.notice,retry);
        assert(has(t.denied,'mode','failed'));
      }
      shown(t.after,t.before,'nnue');
      assert.equal(t.after.mode,name==='lines'?'moves':'context');
      if(name==='recover'){
        assert(has(t.after,'mode','saved'));
        assert.equal(t.after.notice,null);
        assert.equal(t.afterWrite.evidence,t.before.evidence);
        assert.equal(t.afterWrite.key[0],'context');
        annotations(t.compatible,'saved');
        assert.equal(t.single.lines,1);
        assert.equal(t.single.notice,null);
        assert.equal(t.afterLines.evidence,t.before.evidence);
        assert.equal(last.evidence,t.before.evidence);
        assert.equal(last.annotations,t.afterLines.annotations);
        fresh(t.reload,last,'nnue');
      }else{
        fresh(t.b,t.before,'nnue');
        shown(t.reanalysis,t.replacement,'sf19lite',1);
        assert.notEqual(t.replacement.evidence,t.before.evidence);
        const expected=guarded?'changed':'saved';
        if(name==='lines'){
          annotations(t.after,expected);
          assert.equal(t.single.lines,1);
          assert.equal(t.single.primary,0);
        }else assert(has(t.after,'mode',expected));
        assert.deepEqual(t.after.notice,guarded?changed:null);
        assert.deepEqual(t.row.notice,t.after.notice);
        const prior=t.single||t.after;
        for(const key of ['mounts','primary','reads','evidence','build','results'])
          assert.deepEqual(t.row[key],prior[key],key);
        for(const row of [t.afterWrite,t.afterRow]){
          assert.equal(row.preferred,'sf19lite');
          if(guarded)untouched(row,t.replacement);
          else assert.equal(row.evidence,t.before.evidence);
        }
        if(guarded){
          for(const [view,row] of [[t.refresh,t.afterRefresh],[t.reload,last]]){
            fresh(view,row,'sf19lite');
            assert.equal(view.notice,null);
            untouched(row,t.replacement);
          }
        } else fresh(t.reload,last,'sf19lite',1);
      }
    }
    rows.push({name,olderBuild:t.a.build,writer:t.after?.results??t.a.results,
      afterWriter:t.afterWrite?.build??t.firstSave?.build??null,
      replacementRetained:t.replacement?t.afterRow.raw===t.replacement.raw:null,
      sameRowReads:t.row?t.row.reads-(t.single||t.after).reads:null,
      refreshed:t.refresh?.build??null,final:last.build,reloadSearch:t.reload?.primary??null,
      archive:t.a.archive,annotations:t.afterLines?.annotations??last.annotations});
  }
  const names=ids.map(gameId).sort();
  assert.deepEqual(events.at(-1),{type:'done',arm,records:names,keys:names.map(id=>'analysis:'+id)});
  for(const kind of ['primary','mode','lines','import'])assert(coverage.has(kind),kind);
  return {rows,coverage:[...coverage].sort(),outcomes:[...outcomes].sort(),
    unobserved:['annotation','flush'].filter(k=>!coverage.has(k))};
}
