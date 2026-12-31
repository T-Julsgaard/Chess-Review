// Source-only export list. The launcher never packages any fitted data.
export const study='research/experiments/E339-peer-parity';
export const sources=[
  'package.json','lib/calibrated-review.js','lib/chess.js','lib/public-scoring.js','lib/variant.js',
  'tools/calibration/core.mjs','tools/calibration/fit-huber.mjs','tools/calibration/fit-rating.mjs',
  ...['E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/features',
    'E282-rating-models/metrics','E282-rating-models/moves','E283-performance-review/candidate',
    'E284-high-ratings/source','E285-engine-performance/performance','E302-zero-opportunity/metrics',
    'E311-sf19-peers/model','E312-gradual-peers/model','E313-narrow-peers/model','E330-peer-quality/quality',
    'E337-peer-runtime/runtime','E337-peer-runtime/reference','E337-peer-runtime/synthetic',
    'E337-peer-runtime/parity.test','E337-peer-runtime/runtime.test']
    .map(name=>'research/experiments/'+name+'.mjs'),
  'research/experiments/E337-peer-runtime/plan.md',
  ...['plan.md','binding.mjs','checks.mjs','cost.mjs','sources.mjs','study.mjs','study.test.mjs','replay.ps1']
    .map(name=>study+'/'+name),
];
