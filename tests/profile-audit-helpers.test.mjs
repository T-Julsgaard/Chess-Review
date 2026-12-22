import assert from 'node:assert/strict';
import test from 'node:test';
import {rowsKey} from '../lib/profile/store.js';
import {seedProfileRows} from '../scripts/profile-audit-helpers.mjs';

test('profile audits send rows as data and release the browser handle on failure', async () => {
  const rows = [{name: "O'Brien <tester> `quoted`\nsecond line"}];
  const calls = [];
  const call = async (method, params, sessionId) => {
    assert.equal(sessionId, 'review');
    calls.push({method, params});
    if (method === 'Runtime.evaluate') return {result: {objectId: 'page'}};
    if (method === 'Runtime.callFunctionOn') return {exceptionDetails: {text: 'storage unavailable'}};
  };
  await assert.rejects(seedProfileRows({sessionId: 'review'}, call, rows), /storage unavailable/);
  assert.deepEqual(calls.map(c => c.method), [
    'Runtime.evaluate', 'Runtime.callFunctionOn', 'Runtime.releaseObject',
  ]);
  assert.equal(calls[0].params.expression, 'globalThis');
  const invocation = calls[1].params;
  assert.equal(invocation.functionDeclaration.includes("O'Brien"), false);
  assert.deepEqual(invocation.arguments[0].value[rowsKey('chesscom', 'tester')].rows, rows);
  assert.equal(calls[2].params.objectId, 'page');
});
