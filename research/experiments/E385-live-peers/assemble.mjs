import assert from 'node:assert/strict';
import {assembled,read,dir as app} from '../E382-full-reviews/assemble.mjs';
import {hash} from '../E382-full-reviews/source.mjs';
import {encodeReference} from '../E337-peer-runtime/reference.mjs';
import {pools} from './reference.mjs';

export const dir='research/experiments/E385-live-peers';
export const baseline='42175aab308a0f1b3081d053a723e958d4d1659c';
export const own=['plan.md','assemble.mjs','source.mjs','client.js','actions.js','gate.mjs','games.mjs','reference.mjs',
  'independent.mjs','oracle.mjs','lifecycle.mjs','run.mjs','check.mjs','study.test.mjs'];
const old='research/experiments/E337-peer-runtime',browser='research/experiments/E342-browser-peers/flow.mjs';
export const prior=[old+'/runtime.mjs',old+'/reference.mjs',browser];
const get=name=>read(dir+'/'+name);
function between(text,a,b){
  const i=text.indexOf(a),j=text.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return text.slice(i,j);
}
function change(text,from,to){
  assert.equal(text.split(from).length,2,from);
  return text.replace(from,()=>to);
}
const local=text=>text.replaceAll('../../../lib/','./lib/');
export function build(stock=assembled(read('analysis.js'),'stock')){
  const {rows,prior:earlier}=pools();
  const bytes=encodeReference(rows,earlier);
  const oldActions=read(app+'/actions.js'),controller=read(app+'/client.js');
  const imports=between(oldActions,'import {pgn as trialGame','{\n  const bus=');
  const helpers=between(oldActions,'  const bus=','  function status()')+
    between(oldActions,'  async function settings(){','  // An offline archive provider');
  let actions=change(get('actions.js'),'  /* E382 helpers */',helpers);
  actions=change(actions,'__SHA256__',hash(bytes));
  const body=change(stock,oldActions,imports+'\n'+actions);
  const analysis=change(body,'function resetReviewGame() {','function resetReviewGame() {\n  probe.peers?.reset();');
  const tabs=change(between(controller,'let sequence=0;','async function seed('),
    '  const ticket=crypto.randomUUID()', '  const {pgn}=game(name);\n  const ticket=crypto.randomUUID()');
  const instrumented=change(change(read(app+'/probe.js'),'workers:0,go:0','workers:0,terminated:0,go:0'),
    '  postMessage(message,...args) {',`  terminate(){
    if(this.stockfish&&!this.probeClosed){this.probeClosed=true;probe.terminated++;}
    return super.terminate();
  }
  postMessage(message,...args) {`);
  return {'analysis.js':analysis,'client.js':change(get('client.js'),'/* E382 controller */',tabs),'probe.js':instrumented,
    'games.mjs':get('games.mjs'),'gate.mjs':change(get('gate.mjs'),'../E342-browser-peers/flow.mjs','./flow.mjs'),
    'flow.mjs':read(browser),'synthetic.bin':bytes,
    'reference.mjs':get('reference.mjs'),'independent.mjs':local(get('independent.mjs')),
    'peer-runtime.mjs':change(local(read(prior[0])),'./reference.mjs','./codec.mjs'),
    'codec.mjs':local(read(prior[1]))};
}
