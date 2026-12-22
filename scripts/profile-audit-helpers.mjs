import {rowsKey} from '../lib/profile/store.js';

// Keep fixture values separate from executable source, including quotes and markup.
export async function invokeInReview(review, call, fn, ...values) {
  const {result, exceptionDetails} = await call('Runtime.evaluate', {expression: 'globalThis'}, review.sessionId);
  if (exceptionDetails) throw Error(JSON.stringify(exceptionDetails));
  try {
    const response = await call('Runtime.callFunctionOn', {
      objectId: result.objectId, functionDeclaration: fn.toString(),
      arguments: values.map(value => ({value})), awaitPromise: true, returnByValue: true,
    }, review.sessionId);
    if (response.exceptionDetails) throw Error(JSON.stringify(response.exceptionDetails));
    return response.result.value;
  } finally { await call('Runtime.releaseObject', {objectId: result.objectId}, review.sessionId); }
}

export async function seedProfileRows(review, call, rows) {
  await invokeInReview(review, call, async function(items) {
    const {browserAPI} = await import('./browser-compat.js');
    await browserAPI.storage.local.set(items);
  }, {[rowsKey('chesscom', 'tester')]: {rows, months: [], since: 0, updatedAt: Date.now()}});
}
