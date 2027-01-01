// No external inputs, engine launch, storage or browser. The full synthetic
// trace is reproducible on demand, so only its digest needs to be retained.
import assert from 'node:assert/strict';
import {diagnostic} from './study.mjs';
assert.equal(process.argv.length,2,'This synthetic diagnostic has no external inputs');
process.stdout.write(JSON.stringify(await diagnostic(),null,2)+'\n');
