import {sources as previous} from '../E339-peer-parity/sources.mjs';
import {study} from './bundle.mjs';
export const sources=[...previous,'package-lock.json','scripts/load-unpacked.mjs',
  ...['plan.md','binding.mjs','bundle.mjs','checks.mjs','client.mjs','flow.mjs','launch.mjs',
    'sources.mjs','run.mjs','controls.test.mjs','replay.ps1'].map(name=>study+'/'+name)];
