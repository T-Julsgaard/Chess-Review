import test from 'node:test';
import assert from 'node:assert/strict';
import {crossfit} from './folds.mjs';

test('reject prior test labels and mixed games before fitting',()=>{
  assert.throws(()=>crossfit([{role:'test',game:1,fold:0}]));
  assert.throws(()=>crossfit([{role:'train',game:1,fold:0},{role:'train',game:1,fold:1}]));
});
