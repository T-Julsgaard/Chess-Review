// Research only. Compare the pending job path before and after the handoff guard.
// Run from the repository root with installed test dependencies. Uses no browser, network or engine.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { webcrypto, createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const revision = 'c34c99ecb42ecc025e3ec87a83357573bea74971';
const docs = 'docs/benchmarks/2026-12-30-engine-retirement/';
const layers = ['review-build', 'uci-reliability', 'preservation', 'preservation-stress',
  'DURABLE', 'RECOVERY-POLICY', 'RECOVERY-LIFECYCLE', 'RECOVERY-BOUNDARY', 'RECOVERY-BOUNDARY-RELOAD'];
const git = (...args) => execFileSync('git', args, {windowsHide:true, encoding:'utf8'});
mkdirSync('scratch', {recursive:true});
const proposal = readFileSync(docs+'RECOVERY-HANDOFF.patch','utf8').replace(/\r\n/g,'\n');
const patchSha256 = createHash('sha256').update(proposal).digest('hex');
const root = mkdtempSync('scratch/recovery-handoff-').replaceAll('\\','/');
const control = root + '/control', guard = root + '/guard';
console.log('Retained isolated files:', root);
const patch = (dir, file) => {
  const args = ['--directory=' + dir, '--exclude=*/tests/engine.test.mjs', '--whitespace=error-all', file];
  for (const row of git('apply', '--numstat', ...args).trim().split('\n')) {
    const target = row.split('\t').at(-1);
    assert.ok(['analysis.js', 'analyze-flow.js', 'engine/uci.js', 'lib/library-import.js']
      .some(path => target === dir + '/' + path), 'Unexpected patch target ' + target);
  }
  git('apply', '--check', ...args);
  git('apply', ...args);
};
mkdirSync(control);
git('archive', '--format=tar', '--output=' + root + '/source.tar', revision, '--',
  'package.json', ...git('ls-tree','--name-only',revision).split('\n').filter(file=>file.endsWith('.js')),
  'engine/uci.js', 'engine/progress.js', 'tests/helpers/app.mjs', 'analysis.html', 'styles.css',
  'tests/review-session.test.mjs', 'tests/startup.test.mjs', 'tests/analyze-flow.test.mjs',
  'data/calibration.json', 'lib', ':(exclude)lib/learning/scan/*.wasm');
execFileSync('tar', ['-xf', root + '/source.tar', '-C', control], {windowsHide:true});
// Verify the control actually uses the shipped producer and the same storage fallback.
function fallback() {
  const app = readFileSync(control + '/analysis.js','utf8');
  const begin = app.indexOf('  if (!hash) return {source:"blank",analysis:null};',app.indexOf('async function loadJob()'));
  const end = app.indexOf('function rememberReviewJob()',begin);
  assert.ok(begin > 0 && end > begin);
  return app.slice(begin,end);
}
const original = fallback(), producer = readFileSync(control + '/analyze-flow.js','utf8');
for (const name of layers) {
  const file = root + '/' + name + '.patch';
  writeFileSync(file, git('show', revision + ':' + docs + name + '.patch'));
  patch(control, file);
}
assert.equal(fallback(),original);
assert.equal(readFileSync(control + '/analyze-flow.js','utf8'),producer);
cpSync(control, guard, {recursive:true});

writeFileSync(root + '/RECOVERY-HANDOFF.patch',proposal);
patch(guard, root + '/RECOVERY-HANDOFF.patch');

const sample = {source:'pgn', pgn:'[White "Fixture A"]\n[Black "Fixture B"]\n\n1. e4 e5 2. Nf3 Nc6 *', meta:{}};
const profile = {source:'profile', profile:{fixture:true}};
const turn = () => new Promise(resolve => setImmediate(resolve));
const ledgerKey = 'reviewRecoveryLifecycle';
const clearKey = 'reviewRecoveryClearV1';
const libraryLock = 'chess-review-library';
const lifecycleLock = 'chess-review-lifecycle';
const results = [];
const api = globalThis.browser = {};
Object.defineProperty(globalThis, 'navigator', {value:{}, configurable:true});
globalThis.indexedDB = {};
globalThis.fetch = () => { throw Error('Unexpected network request'); };

// Arm a single pause before the selected mutation or after taking a read snapshot.
function gates(trace) {
  const waiting = new Map();
  return {
    arm(point) {
      const entered = Promise.withResolvers(), resume = Promise.withResolvers();
      assert.equal(waiting.has(point),false);
      waiting.set(point, {entered,resume});
      return {ready:entered.promise, release:resume.resolve};
    },
    async hit(point) {
      trace.push(point);
      const gate = waiting.get(point);
      if (!gate) return;
      waiting.delete(point);
      gate.entered.resolve();
      await gate.resume.promise;
      trace.push('resume:' + point);
    },
  };
}

// A FIFO queue per exclusive lock. Queued cancellation is checked at grant time.
function exclusiveLocks(trace) {
  const tails = new Map(), held = new Set();
  return {
    held,
    request(name, options, fn) {
      if (!fn) { fn = options; options = {}; }
      const label = name.startsWith('chess-review-checkpoint:') ? 'checkpoint' : name;
      trace.push('request:' + label);
      const result = (tails.get(name) || Promise.resolve()).then(async () => {
        options.signal?.throwIfAborted();
        assert.equal(held.has(name), false);
        held.add(name);
        trace.push('grant:' + label);
        try { return await fn({name}); }
        finally { held.delete(name); trace.push('release:' + label); }
      });
      tails.set(name, result.catch(() => {}));
      return result;
    },
  };
}

async function fixture(modules, {cold=false, enumerate=true, startup=false}={}) {
  const cleanup = [], trace = [], locks = exclusiveLocks(trace), gate = gates(trace);
  let reads = 0, writes = 0;
  const cost = () => ({reads,writes,locks:trace.filter(point=>point.startsWith('grant:')).length});
  const store = {library:[], settings:{sentinel:'keep'}, 'job:other':{other:true}};
  const journal = new Map(), launches = [], starts = [], failures = {};
  const local = {
    async get(keys) {
      reads++;
      const list = keys == null ? Object.keys(store) : [keys].flat();
      const snapshot = structuredClone(Object.fromEntries(list.filter(k => k in store).map(k => [k,store[k]])));
      if (typeof keys === 'string' && keys.startsWith('job:')) await gate.hit('job-read');
      if (keys === ledgerKey) await gate.hit('ledger-read');
      if (Array.isArray(keys) && keys.includes(clearKey)) await gate.hit('admission-read');
      if (Array.isArray(keys) && keys.some(k => k.startsWith('job:')) && failures.inventory)
        throw Error('fixture inventory error');
      return snapshot;
    },
    async set(items) {
      writes++;
      const copy = structuredClone(items);
      if (Object.keys(copy).some(k => k.startsWith('job:'))) {
        await gate.hit('job-write');
        if (failures.write) throw Error('fixture write error');
      }
      if (items[clearKey]) await gate.hit('mark-clear');
      Object.assign(store,copy);
    },
    async remove(keys) {
      const list = [keys].flat();
      if (list.includes('library')) {
        await gate.hit('clear-records');
        if (failures.remove) throw Error('fixture remove error');
      }
      for (const key of list) delete store[key];
    },
  };
  if (enumerate) local.getKeys = async () => Object.keys(store);
  const journalRequest = async (method, value) => {
    if (method === 'clear') return journal.clear();
    if (method === 'put') return journal.set(value.id,structuredClone(value));
    if (method === 'delete') return journal.delete(value);
    throw Error('Unexpected journal operation ' + method);
  };
  navigator.locks = locks;
  Object.assign(api, {
    runtime:{getURL:file => 'https://extension.test/' + file}, extension:{},
    storage:{local},
    tabs:{
      async query() { await gate.hit('before-tab'); return []; },
      async create({url}) {
        if (failures.tab) throw Error('fixture tab error');
        const tab = {url,id:launches.length+1};
        launches.push(tab);
        return tab;
      },
      async remove(id) { launches.splice(launches.findIndex(t => t.id === id),1); },
    },
  });
  const sections = [];
  const document = () => {
    const a = modules.app({after:f => cleanup.push(f)}, {html:'<!doctype html><div id="root"></div><div hidden id="error"></div>'});
    Object.assign(a.context, {crypto:webcrypto,indexedDB:globalThis.indexedDB});
    a.context.navigator.locks = locks;
    a.context.browserAPI.storage.local = local;
    a.context.browserAPI.extension = api.extension;
    a.replace('journalRequest',journalRequest);
    a.replace('rememberAnalyzedGame',async () => { await gate.hit('identity'); return null; });
    if (startup) {
      for (const name of ['resetSettingsForRelease','loadBook','loadCalibration','showRecovery']) a.replace(name,async()=>{});
      a.replace('selectSection',(name,opts) => sections.push({name,opts}));
      a.context.requestAnimationFrame = fn => { queueMicrotask(fn); return 0; };
      store.settings.uiAnim = false;
    } else for (const name of ['resetReviewGame','renderReviewSaveStatus','applySettings','computeDerived',
      'renderAll','renderLibrary','reflowAccuracy','showBlankWorkspace']) a.replace(name,()=>{});
    a.replace('startAnalysis', () => starts.push(a.state.reviewStorageSource));
    a.state.blank = false;
    return a;
  };
  const writer = document(), reader = document();
  if (!cold) await writer.call('captureLifecycle');
  const keyOf = tab => 'job:' + new URL(tab.url).hash.slice(1);
  const read = async tab => {
    reader.dom.window.location.hash = new URL(tab.url).hash;
    return reader.call('loadJob');
  };
  const start = async tab => {
    reader.dom.window.location.hash = new URL(tab.url).hash;
    await reader.start();
    const error = reader.dom.window.document.getElementById('error');
    assert.equal(error.hidden,true,error.textContent);
  };
  const mount = async payload => {
    if (payload.source === 'blank') { assert.equal(payload.pausedSession,true); return; }
    assert.notEqual(payload.source,'profile');
    await reader.call('applyGame', payload);
  };
  const save = async () => {
    if (!starts.length) return false;
    const source = starts.at(-1), id = source.id;
    return reader.call('persistReviewSnapshot', {
      source, id, pendingKey:id, rec:{id,pgn:reader.state.pgn,meta:reader.state.meta},
      analysis:{fixture:true,pgn:reader.state.pgn},
    });
  };
  return {
    store,trace,journal,locks,gate,start,sections,cost,failures,launches,starts,writer,reader,local,keyOf,read,mount,save,
    open:(payload=sample,options) => modules.openAnalysisTab(structuredClone(payload),options),
    clear:(confirmed=true) => writer.call('clearReviewData',{confirmed}),
    close() { for (const fn of cleanup) fn(); },
  };
}

async function scenario(arm, modules, name, run, options) {
  const f = await fixture(modules,options);
  const guard = arm === 'guard';
  try {
    await run(f,guard);
    await turn();
    assert.equal(f.store.settings.sentinel,'keep');
    assert.equal(f.store['job:other'].other,true);
    assert.equal(f.locks.held.size,0);
    assert.equal(f.journal.size,0);
    const jobs = Object.entries(f.store).filter(([k,v]) => k.startsWith('job:') && typeof v?.pgn === 'string').length;
    const analyses = Object.keys(f.store).filter(k => k.startsWith('analysis:')).length;
    assert.equal(analyses, f.store.library.length);
    results.push({arm, name, jobs, starts:f.starts.length, rows:f.store.library.length,
      analyses, tabs:f.launches.length, warmCost:f.warmCost, trace:f.trace});
  } catch (error) {
    console.error(arm,name,f.trace);
    throw error;
  } finally { f.close(); }
}

function expectedReview(f, expected) {
  assert.equal(f.starts.length, Number(expected));
  assert.equal(f.store.library.length, Number(expected));
  if (expected) {
    assert.equal(f.store.library[0].pgn, sample.pgn);
    assert.equal(f.store['analysis:' + f.starts[0].id].fixture,true);
    assert.equal(f.starts[0].base.origin,f.store[ledgerKey].origin);
  }
}

async function paired(test) {
  await test('warm launch cost through analysis request',async (f,guard) => {
    const before = f.cost(), tab = await f.open();
    await f.mount(await f.read(tab));
    assert.equal(f.starts.length,1);
    const cost = f.cost();
    for (const key of Object.keys(cost)) cost[key] -= before[key];
    assert.deepEqual(cost,guard ? {reads:5,writes:1,locks:3} : {reads:3,writes:1,locks:0});
    const bytes = Buffer.byteLength(JSON.stringify(f.store[f.keyOf(tab)])) - Buffer.byteLength(JSON.stringify(sample));
    f.warmCost = {...cost,bytes};
  });

  await test('profile snapshot held during clear',async f => {
    const tab = await f.open(profile), gate = f.gate.arm('job-read'), reading = f.read(tab);
    await gate.ready;
    assert.equal(await f.clear(),true);
    gate.release();
    assert.deepEqual(await reading,profile);
    assert.deepEqual(f.store[f.keyOf(tab)],profile);
  });

  for (const point of ['before-start','identity','fresh','shared-profile']) {
    await test('startup ' + point,async (f,guard) => {
      const shared = point === 'shared-profile';
      if (point === 'fresh') assert.equal(await f.clear(),true);
      const tab = await f.open(shared ? profile : sample);
      if (point === 'identity') {
        const gate = f.gate.arm('identity'), starting = f.start(tab);
        await gate.ready;
        assert.equal(await f.clear(),true);
        gate.release();
        await starting;
      } else {
        if (point !== 'fresh') assert.equal(await f.clear(),true);
        await f.start(tab);
      }
      const accepted = !shared && (!guard || point === 'fresh');
      assert.equal(f.reader.state.blank,!accepted);
      assert.equal(f.reader.state.pgn,accepted ? sample.pgn : '');
      assert.equal(f.starts.length,Number(accepted));
      assert.equal(f.keyOf(tab) in f.store,false);
      assert.equal(!!f.reader.dom.window.sessionStorage.getItem(f.keyOf(tab)),accepted);
      if (shared) {
        assert.equal(f.sections.at(-1).name,'playstyle');
        assert.deepEqual(f.sections.at(-1).opts.shared,profile.profile);
      }
    },{startup:true});
  }

  for (const point of ['job-write','before-tab','job-read','after-read','identity','after-mount']) {
    await test('clear at ' + point,async (f,guard) => {
      const first = f.store[ledgerKey].origin;
      let tab, payload;
      if (point === 'job-write' || point === 'before-tab') {
        const gate = f.gate.arm(point), pending = f.open();
        await gate.ready;
        const clearing = f.clear();
        await turn();
        const blocked = guard && point === 'job-write';
        assert.equal(f.store[ledgerKey].origin === first,blocked);
        if (blocked) {
          assert.equal(f.locks.held.has(libraryLock),true);
          assert.equal(f.locks.held.has(lifecycleLock),true);
        }
        gate.release();
        assert.equal(await clearing,true);
        tab = await pending;
        payload = await f.read(tab);
      } else {
        tab = await f.open();
        if (point === 'job-read') {
          const gate = f.gate.arm(point), reading = f.read(tab);
          await gate.ready;
          assert.equal(await f.clear(),true);
          gate.release();
          payload = await reading;
        } else {
          payload = await f.read(tab);
          if (point === 'after-read') assert.equal(await f.clear(),true);
          if (point === 'identity') {
            const gate = f.gate.arm(point), mounting = f.mount(payload);
            await gate.ready;
            assert.equal(await f.clear(),true);
            gate.release();
            await mounting;
          }
          if (point === 'after-mount') {
            await f.mount(payload);
            assert.equal(await f.clear(),true);
          }
        }
      }
      if (!['identity','after-mount'].includes(point)) await f.mount(payload);
      assert.notEqual(f.store[ledgerKey].origin,first);
      assert.equal(f.keyOf(tab) in f.store,!guard);
      const shouldSave = !guard && point !== 'after-mount';
      assert.equal(await f.save(),shouldSave);
      if (point === 'after-mount') {
        assert.equal(f.starts.length,1);
        assert.equal(f.store.library.length,0);
        assert.equal((await f.read(tab)).pausedSession,true);
      } else expectedReview(f,shouldSave);
    });
  }

  for (const enumerate of [true,false]) {
    await test('review and profile, ' + (enumerate ? 'getKeys' : 'full read'),async (f,guard) => {
      const old = await f.open(), profileTab = await f.open(profile);
      assert.equal(await f.clear(),true);
      assert.equal(f.keyOf(old) in f.store,!guard);
      assert.deepEqual(await f.read(profileTab),profile);
      const fresh = await f.open();
      assert.notEqual(f.keyOf(old),f.keyOf(fresh));
      await f.mount(await f.read(fresh));
      assert.equal(await f.save(),true);
      expectedReview(f,true);
    },{enumerate});
  }

  await test('fresh request queued behind clear',async (f,guard) => {
    const gate = f.gate.arm('clear-records'), clearing = f.clear();
    await gate.ready;
    const review = f.open(), profileTab = await f.open(profile);
    await turn();
    assert.equal(f.launches.length,guard ? 1 : 2);
    gate.release();
    assert.equal(await clearing,true);
    assert.deepEqual(await f.read(profileTab),profile);
    await f.mount(await f.read(await review));
    assert.equal(await f.save(),true);
    expectedReview(f,true);
  });

  await test('first write without prior ledger',async (f,guard) => {
    const gate = f.gate.arm('job-write'), launching = f.open();
    await gate.ready;
    const clearing = f.clear();
    await turn();
    gate.release();
    assert.equal(await clearing,guard);
    const tab = await launching;
    await f.mount(await f.read(tab));
    assert.equal(await f.save(),!guard);
    expectedReview(f,!guard);
  },{cold:true});

  await test('abort while writing',async f => {
    const gate = f.gate.arm('job-write'), controller = new AbortController();
    const launching = f.open(sample,{signal:controller.signal});
    await gate.ready;
    controller.abort();
    await assert.rejects(launching,{name:'AbortError'});
    gate.release();
    await turn();
    assert.equal(f.launches.length,0);
    assert.deepEqual(Object.keys(f.store).filter(k=>k.startsWith('job:')),['job:other']);
  });

  for (const failure of ['write','tab']) {
    await test(failure + ' failure cleans up',async f => {
      f.failures[failure] = true;
      await assert.rejects(f.open(),new RegExp('fixture ' + failure + ' error'));
      assert.equal(f.launches.length,0);
      assert.deepEqual(Object.keys(f.store).filter(k=>k.startsWith('job:')),['job:other']);
    });
  }

  await test('unconfirmed clear, cold launch and session reload',async f => {
    const tab = await f.open();
    assert.equal(await f.clear(false),false);
    await f.mount(await f.read(tab));
    assert.equal(await f.save(),true);
    expectedReview(f,true);
    assert.equal(f.reader.call('rememberReviewJob'),true);
    await f.local.remove(f.keyOf(tab));
    assert.equal((await f.read(tab)).pgn,sample.pgn);
  },{cold:true});

  await test('profile launch during profile write and clear',async f => {
    const gate = f.gate.arm('job-write'), launching = f.open(profile);
    await gate.ready;
    assert.equal(await f.clear(),true);
    gate.release();
    assert.deepEqual(await f.read(await launching),profile);
    assert.equal(f.starts.length,0);
  });

  await test('unstamped legacy write arrives after clear',async (f,guard) => {
    const tab = {url:'https://extension.test/analysis.html#legacy'};
    const gate = f.gate.arm('job-write'), old = f.local.set({[f.keyOf(tab)]:sample});
    await gate.ready;
    assert.equal(await f.clear(),true);
    gate.release();
    await old;
    await f.mount(await f.read(tab));
    assert.equal(await f.save(),!guard);
    expectedReview(f,!guard);
    assert.equal(f.keyOf(tab) in f.store,true);
  });

  await test('legacy before any clear',async f => {
    const tab = {url:'https://extension.test/analysis.html#legacy'};
    await f.local.set({[f.keyOf(tab)]:sample});
    await f.mount(await f.read(tab));
    assert.equal(await f.save(),true);
    expectedReview(f,true);
  },{cold:true});
}

async function extra(test) {
  await test('clear during launch ledger read',async f => {
    const gate = f.gate.arm('admission-read'), launching = f.open();
    await gate.ready;
    const clearing = f.clear();
    await turn();
    assert.equal(f.locks.held.has(libraryLock),true);
    assert.equal(f.locks.held.has(lifecycleLock),true);
    gate.release();
    const tab = await launching;
    assert.equal(await clearing,true);
    assert.equal((await f.read(tab)).pausedSession,true);
    assert.equal(f.keyOf(tab) in f.store,false);
  });

  await test('clear during consumer ledger read',async f => {
    const tab = await f.open(), gate = f.gate.arm('ledger-read'), reading = f.read(tab);
    await gate.ready;
    assert.equal(await f.clear(),true);
    gate.release();
    const payload = await reading;
    assert.equal(payload.pgn,sample.pgn);
    await f.mount(payload);
    expectedReview(f,false);
  });

  await test('mount wins lock but later save loses',async f => {
    const tab = await f.open(), payload = await f.read(tab);
    const gate = f.gate.arm('ledger-read'), mounting = f.mount(payload);
    await gate.ready;
    assert.equal(f.locks.held.has(libraryLock),true);
    const clearing = f.clear();
    await turn();
    assert.equal(f.keyOf(tab) in f.store,true);
    gate.release();
    await mounting;
    assert.equal(await clearing,true);
    assert.equal(f.starts.length,1);
    assert.equal(await f.save(),false);
    assert.equal(f.store.library.length,0);
    assert.equal((await f.read(tab)).pausedSession,true);
  });

  await test('old delayed tab and fresh identical PGN',async f => {
    const gate = f.gate.arm('before-tab'), old = f.open();
    await gate.ready;
    assert.equal(await f.clear(),true);
    const fresh = await f.open(), copy = structuredClone(f.store[f.keyOf(fresh)]);
    gate.release();
    assert.equal((await f.read(await old)).pausedSession,true);
    assert.deepEqual(f.store[f.keyOf(fresh)],copy);
    await f.mount(await f.read(fresh));
    assert.equal(await f.save(),true);
    expectedReview(f,true);
  });

  for (const failure of ['inventory','remove']) {
    await test('interrupted ' + failure + ', resume and relaunch',async f => {
      const old = await f.open(), shared = await f.open(profile);
      f.failures[failure] = true;
      await assert.rejects(f.clear(),new RegExp('fixture ' + failure + ' error'));
      assert.ok(f.store[clearKey]);
      assert.equal((await f.read(old)).pausedSession,true);
      assert.deepEqual(await f.read(shared),profile);
      await assert.rejects(f.open(),/storage is not ready/);
      f.failures[failure] = false;
      assert.equal(await f.clear(false),true);
      assert.equal(f.store[clearKey],null);
      assert.equal(f.keyOf(old) in f.store,false);
      assert.deepEqual(await f.read(shared),profile);
      const fresh = await f.open();
      await f.mount(await f.read(fresh));
      assert.equal(await f.save(),true);
      expectedReview(f,true);
    });
  }

  await test('queued cancellation during clear',async f => {
    const gate = f.gate.arm('clear-records'), clearing = f.clear();
    await gate.ready;
    const controller = new AbortController(), launching = f.open(sample,{signal:controller.signal});
    controller.abort();
    await assert.rejects(launching,{name:'AbortError'});
    gate.release();
    assert.equal(await clearing,true);
    await turn();
    assert.equal(f.launches.length,0);
    assert.deepEqual(Object.keys(f.store).filter(k=>k.startsWith('job:')),['job:other']);
  });

  await test('failed session copy leaves a clearable review job',async f => {
    const tab = await f.open();
    f.reader.dom.window.Storage.prototype.setItem = () => { throw Error('fixture session quota'); };
    await f.start(tab);
    assert.equal(f.starts.length,1);
    assert.equal(f.keyOf(tab) in f.store,true);
    assert.equal(await f.clear(),true);
    assert.equal(f.keyOf(tab) in f.store,false);
    assert.equal((await f.read(tab)).pausedSession,true);
    assert.equal(await f.save(),false);
  },{startup:true});

  for (const same of [true,false]) {
    await test('recorded removal of ' + (same?'same':'different') + ' id',async f => {
      const tab = await f.open(), id = same ? f.reader.call('currentGameId',sample) : 'other-id';
      f.store.library = [{id,pgn:sample.pgn,meta:{}}];
      assert.equal(await f.writer.call('updateLibrary',() => []),true);
      assert.equal(f.store[ledgerKey].head,1);
      await f.mount(await f.read(tab));
      assert.equal(await f.save(),!same);
      expectedReview(f,!same);
    });
  }

  for (const change of ['missing','future','different']) {
    await test('invalid stamp ' + change,async f => {
      const tab = await f.open(), value = f.store[f.keyOf(tab)];
      if (change === 'missing') delete value.reviewHandoff;
      if (change === 'future') value.reviewHandoff.head++;
      if (change === 'different') value.reviewHandoff.origin = webcrypto.randomUUID();
      assert.equal((await f.read(tab)).pausedSession,true);
      expectedReview(f,false);
    });
  }

  await test('parallel first launches share one origin',async f => {
    const [a,b] = await Promise.all([f.open(),f.open({...sample,meta:{gameId:'other-id'}})]);
    assert.notEqual(f.keyOf(a),f.keyOf(b));
    for (const tab of [a,b]) {
      const payload = await f.read(tab);
      assert.equal(payload.reviewHandoff.origin,f.store[ledgerKey].origin);
    }
    assert.equal((await f.read(b)).meta.gameId,'other-id');
  },{cold:true});

  for (const mode of ['incognito','no-locks']) {
    await test('unchanged launch without recovery in ' + mode,async f => {
      if (mode === 'incognito') api.extension.inIncognitoContext = true;
      else navigator.locks = f.reader.context.navigator.locks = undefined;
      const tab = await f.open();
      assert.deepEqual(await f.read(tab),sample);
      assert.equal(ledgerKey in f.store,false);
      assert.deepEqual(await f.read(await f.open(profile)),profile);
    },{cold:true});
  }
}

const timer = setTimeout(() => { console.error('Scenario timeout'); process.exit(1); },30000);
for (const [arm,dir] of Object.entries({control,guard})) {
  const modules = {...await import(pathToFileURL(dir+'/analyze-flow.js')),
    ...await import(pathToFileURL(dir+'/tests/helpers/app.mjs'))};
  const test = (name,run,options) => scenario(arm,modules,name,run,options);
  await paired(test);
  if (arm === 'guard') await extra(test);
}
clearTimeout(timer);
writeFileSync(root+'/results.json',JSON.stringify({revision,layers,node:process.version,patchSha256,results},null,2)+'\n');
if (process.argv.includes('--verbose')) console.table(results.map(({trace,warmCost,...row}) => row));
console.log('Warm launch',results.filter(row=>row.warmCost).map(({arm,warmCost})=>({arm,...warmCost})));
console.log(results.length + ' passed. Retained ' + root + '/results.json');
