import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.chrome ||= {};
const {findGameById}=await import('../chesscom.js');
const {setCachedMonth}=await import('../gamecache.js');
function setup(){
  const data={};chrome.storage={local:{async get(key){return {[key]:structuredClone(data[key])};},async set(values){Object.assign(data,structuredClone(values));},async remove(keys){for(const key of keys)delete data[key];}}};
  const now=new Date(),prefix='https://api.chess.com/pub/player/player/games/',current=prefix+now.getUTCFullYear()+'/'+String(now.getUTCMonth()+1).padStart(2,'0'),p=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1)),previous=prefix+p.getUTCFullYear()+'/'+String(p.getUTCMonth()+1).padStart(2,'0');
  return {data,current,previous,game:{url:'https://www.chess.com/game/live/12345678',pgn:'1. e4 e5'}};
}
test('a fresh game can cross the UTC month boundary',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.UTC(2027,0,1)});
  const {current,previous,game}=setup(), calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return Response.json({games:url===previous ? [game] : []});
  });
  assert.deepEqual(await findGameById('player','12345678',{justFinished:true}),game);
  assert.deepEqual(calls,[current,previous]);
});

test('switching from blitz back to bullet finds the exact ID before the final month check', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:Date.UTC(2026,11,23)});
  const {current,game}=setup(), calls=[];
  const older=['300','60','180'].map((time_control,i)=>({...game,time_control,url:game.url+(i+1)}));
  const live=control=>current.replace(/\d{4}\/\d{2}$/, 'live/'+control+'/0');
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return Response.json({games:url===live('60') ? [game] : older});
  });
  const lookup = findGameById('player','12345678',{justFinished:true,retryCurrent:true,liveFallback:true});
  await new Promise(setImmediate);
  assert.deepEqual(await lookup,game);
  assert.deepEqual(calls,[current,live('180'),live('60')]);
});

for (const previousControl of ['60', '180']) test('bullet can publish first in the opponent archive after ' + previousControl + ' seconds', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:Date.UTC(2026,11,23)});
  const {current,game}=setup(), calls=[];
  const other=current.replace('/player/player/','/player/other/');
  const ownControl=current.replace(/\d{4}\/\d{2}$/, 'live/'+previousControl+'/0');
  const opponentBullet=other.replace(/\d{4}\/\d{2}$/, 'live/60/0');
  const older={...game,url:game.url+'1',time_control:'60'};
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    if(url===opponentBullet) return Response.json({games:[older,game]});
    return Response.json({games:url===current ? [older,{...older,time_control:previousControl}] : [older]});
  });
  const lookup=findGameById(['player','other'],'12345678',{justFinished:true,retryCurrent:true,liveFallback:true});
  await new Promise(setImmediate);
  assert.deepEqual(await lookup,game);
  assert.deepEqual(calls,[current,other,ownControl,opponentBullet]);
});

test('a preview cache hit retains the original public source and skips the network',async t=>{
  const {game}=setup(), sources=[];
  const requests=t.mock.method(globalThis,'fetch',async()=>Response.json({games:[game]}));
  const opts={justFinished:true,onSource:name=>sources.push(name)};
  await findGameById('player','12345678',opts);
  await new Promise(setImmediate);
  await findGameById('player','12345678',opts);
  assert.equal(requests.mock.callCount(),1);
  assert.deepEqual(sources,['Public API (monthly)','Cache (public API)']);
});

test('a slow first control leaves the opponent lookup for after revalidation',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now:Date.UTC(2026,11,23)});
  const {current,game}=setup(), calls=[], sources=[];
  const other=current.replace('/player/player/','/player/other/');
  const own=current.replace(/\d{4}\/\d{2}$/, 'live/60/0');
  const opponent=other.replace(/\d{4}\/\d{2}$/, 'live/60/0');
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    if(url===own)return new Promise(()=>{});
    return Response.json({games:url===opponent ? [game] : [{...game,url:game.url+'1',time_control:'60'}]});
  });
  const lookup=findGameById(['player','other'],'12345678',
    {justFinished:true,retryCurrent:true,liveFallback:true,onSource:name=>sources.push(name)});
  await new Promise(setImmediate);
  t.mock.timers.tick(2000);
  assert.deepEqual(await lookup,game);
  assert.deepEqual(calls,[current,other,own,current,other,opponent]);
  assert.deepEqual(sources,['Public API (time control)']);
});

test('a stalled first player does not consume the fresh game budget', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:Date.UTC(2026,11,23)});
  const {current,game}=setup(), calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return url===current ? new Promise(()=>{}) : Response.json({games:[game]});
  });
  const lookup=findGameById(['player','other'],'12345678',{justFinished:true,retryCurrent:true,liveFallback:true});
  await new Promise(setImmediate);
  t.mock.timers.tick(2500);
  assert.deepEqual(await lookup,game);
  assert.deepEqual(calls,[current,current.replace('/player/player/','/player/other/')]);
});

test('a fresh game respects rate limiting across both players and all time controls', async t => {
  const {current}=setup(), calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return new Response(null,{status:429,headers:{'Retry-After':'5'}});
  });
  await assert.rejects(findGameById(['player','other'],'12345678',
    {justFinished:true,retryCurrent:true,liveFallback:true}),{status:429});
  assert.deepEqual(calls,[current]);
});
test('cached previous-month game is available with no network requests',async t=>{
  t.mock.timers.enable({apis:['Date'], now:Date.UTC(2026, 11, 12)});
  const {previous,game}=setup();await setCachedMonth(previous,[game]);t.mock.method(globalThis,'fetch',async()=>{throw Error('Unexpected network');});
  assert.deepEqual(await findGameById('player','12345678'),game);
});
test('a failed current month cannot hide a successful previous-month lookup',async t=>{
  const {current,previous,game}=setup(),requests=[];t.mock.method(globalThis,'fetch',async url=>{requests.push(url);if(url===current)throw Error('Offline current archive');assert.equal(url,previous);return {ok:true,json:async()=>({games:[game]})};});
  assert.deepEqual(await findGameById('player','12345678'),game);assert.deepEqual(requests,[current,previous]);
});
test('incomplete network search reports its cause instead of a confirmed absence',async t=>{
  const {current}=setup();t.mock.method(globalThis,'fetch',async url=>{if(url===current)throw Error('Offline archive');return {ok:true,json:async()=>({games:[],archives:[]})};});
  await assert.rejects(findGameById('player','12345678'),/Offline archive/);
});

test('a failed archive does not hide an older game in another player’s history', async t => {
  const {current, previous, game} = setup();
  const other = url => url.replace('/player/player/', '/player/other/');
  const older = other(current).replace(/\d{4}\/\d{2}$/, '2020/01');
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    if (url === current) throw Error('Offline current archive');
    const archives = url.includes('/other/') ? [older, other(previous), other(current)] : [];
    return {ok:true, json:async () => ({archives, games:url === older ? [game] : []})};
  });
  assert.deepEqual(await findGameById(['player','other'], '12345678'), game);
  assert.equal(calls.at(-1), older);
  assert.equal(new Set(calls).size, calls.length);
});

test('a failed historical request does not suppress the successful current-month recheck', async t => {
  const {current, previous, game} = setup();
  t.mock.timers.enable({apis:['setTimeout']});
  let checks = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === previous) throw Error('Offline old month');
    const games = url === current && ++checks === 2 ? [game] : [];
    return Response.json({games, archives:[]});
  });
  const result = findGameById('player', '12345678', {retryCurrent:true});
  const verified = result.then(value => assert.deepEqual(value, game), error => assert.fail(error.message));
  await new Promise(setImmediate);
  t.mock.timers.tick(5000);
  await verified;
  assert.equal(checks, 2);
});

test('exhausting a 429 stops the search, even after an unrelated archive failed', async t => {
  const {current, previous} = setup(), calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    if (url === current) throw Error('Offline');
    if (url === previous) return new Response(null, {status:429, headers:{'Retry-After':'0'}});
    return Response.json({archives:[]});
  });
  await assert.rejects(findGameById('player', '12345678', {liveFallback:true}), {status:429});
  assert.deepEqual(calls, [current, previous, previous, previous]);
});

test('a UUID with the same numeric prefix cannot open or cache a different game', async t => {
  const {game} = setup();
  const other = {...game, url:game.url + '-ab12-cd34', pgn:'1. d4 d5'};
  t.mock.method(globalThis, 'fetch', async () => Response.json({games:[other, game]}));
  assert.deepEqual(await findGameById('player', '12345678'), game);
});

test('a canceled time-control response never becomes a cache hit', async t => {
  const {game, data} = setup(), controller = new AbortController();
  let reached;
  const started = new Promise(resolve => { reached = resolve; });
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/games/live/180/0')) {
      reached();
      return {ok:true, json:() => new Promise(() => {})};
    }
    return Response.json({archives:[], games:[{...game, url:game.url+'1', time_control:'180'}]});
  });
  const result = findGameById('player', '12345678', {liveFallback:true, signal:controller.signal});
  await started;
  controller.abort();
  await assert.rejects(result, {name:'AbortError'});
  assert.equal(data['gamecache:chesscom:12345678'], undefined);
});

test('a stalled time-control archive cannot block a later monthly match', async t => {
  const {current,game} = setup();
  t.mock.timers.enable({apis:['setTimeout','Date'], now:Date.now()});
  let checks = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.includes('/games/live/')) return {ok:true, json:() => new Promise(() => {})};
    const older = {...game, url:game.url+'1', time_control:'180'};
    return Response.json({archives:[], games:url === current && ++checks === 3 ? [game] : [older]});
  });
  const result = findGameById('player', '12345678', {retryCurrent:true, liveFallback:true});
  await new Promise(setImmediate);
  t.mock.timers.tick(5000);
  await new Promise(setImmediate);
  t.mock.timers.tick(10000);
  assert.deepEqual(await result, game);
  assert.equal(checks, 3);
});

test('a long history search rechecks the current month as soon as the delay expires', async t => {
  t.mock.timers.enable({apis:['Date'], now:Date.UTC(2026, 11, 12)});
  const {current, previous, game} = setup(), calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    if (url.endsWith('/archives')) {
      t.mock.timers.tick(6000);
      return Response.json({archives:[current.replace('/12','/09'), previous, current]});
    }
    return Response.json({games:url === current && calls.length > 1 ? [game] : []});
  });
  assert.deepEqual(await findGameById('player', '12345678', {retryCurrent:true}), game);
  assert.equal(calls.length, 4);
  assert.equal(calls.at(-1), current);
});

test('a long Retry-After stops immediately instead of sending more requests before the deadline', async t => {
  const {current} = setup(), calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    return new Response(null, {status:429, headers:{'Retry-After':'60'}});
  });
  await assert.rejects(findGameById('player', '12345678'), {status:429});
  assert.deepEqual(calls, [current]);
});

test('an unfinished or invalid API game is never returned even if the numeric ID matches', async t => {
  const {game, data} = setup();
  data['gamecache:chesscom:12345678'] = {data:{...game, url:game.url+'9'}};
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    archives:[], games:['', '   ', '<html>error</html>', '[Result "*"]\n\n1. e4 *'].map(pgn => ({...game,pgn})),
  }));
  assert.equal(await findGameById('player', '12345678'), null);
});
