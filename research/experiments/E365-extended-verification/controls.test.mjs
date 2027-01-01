import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advance,checkCommands,timed} from './verify.mjs';

const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n').trimEnd();
test('same reviewer and application loop including pilot and all guard checks',()=>{
  const inherited=read('../E351-july-awards/search.mjs');
  const current=read('./awards.mjs');
  const expected=inherited.slice(inherited.indexOf('export async function awards'))
    .replace("  const {reviewer}=await import('../E343-deeper-awards/review.mjs');\n",'');
  assert.equal(current.slice(current.indexOf('export async function awards')),expected);
  const review=read('../E343-deeper-awards/review.mjs');
  assert(current.includes(review.slice(review.indexOf('export function reviewer'))));
  assert(current.includes(review.match(/^const bookAt=.*$/m)[0]));
  assert(current.includes(inherited.slice(inherited.indexOf('const now='),inherited.indexOf('export async function search'))));
});
test('exact position and depth command only',()=>{
  const p='position startpos moves e2e4';
  checkCommands([p,'go depth 16'],p,['go depth 16']);
  for(const cmd of ['go depth 15','go nodes 20000','go depth 16 searchmoves e7e5']){
    assert.throws(()=>checkCommands([p,cmd],p,['go depth 16']));
  }
  assert.throws(()=>checkCommands([p,'go depth 16','go depth 16'],p,['go depth 16']));
  assert.throws(()=>checkCommands([p,'go depth 16'],'position startpos',['go depth 16']));
});
test('progress never alters a command or counts stale lines as advances',()=>{
  const p={depth:0,nodes:0,last:0};
  for(const [i,s] of ['info depth 3 nodes 150','info depth 3 nodes 400','info depth 2 nodes 300',
    'info depth 3 nodes 400','info string nodes 5000','bestmove e2e4'].entries())advance(p,s,100+i);
  assert.deepEqual(p,{depth:3,nodes:400,last:101});
});
test('successful delayed search preserves exact object, old timer rejects',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let abort,terminated=0;
  const engine={terminate(){terminated++;abort(Error('terminated'));}};
  const response={bestmove:'e2e4'};
  const fn=()=>new Promise((resolve,reject)=>{abort=reject;setTimeout(()=>resolve(response),20000);});
  const old=assert.rejects(timed(engine,fn),/15000/);
  t.mock.timers.tick(20000);
  await old;
  const extended=timed(engine,fn,60000);
  t.mock.timers.tick(20000);
  assert.equal(await extended,response);
  t.mock.timers.tick(60000);
  assert.equal(terminated,1);
});
test('hard timeout and non-timeout errors both stop',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let abort;
  const engine={terminate(){abort(Error('terminated'));}};
  const wait=()=>new Promise((_,reject)=>{abort=reject;});
  const failed=assert.rejects(timed(engine,wait,60000),/60000/);
  t.mock.timers.tick(60000);
  await failed;
  await assert.rejects(timed(engine,()=>Promise.reject(Error('invalid')),60000),/invalid/);
});
