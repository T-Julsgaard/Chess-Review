import assert from 'node:assert/strict';
import {writeFile,readFile,appendFile,copyFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';

export async function stagePreview(root,app,study){
  assert.equal(dirname(app),resolve(root));
  assert.equal(app,resolve(root,'app'));
  assert.match(root,/^research\/runs\/E307\/(?:test|replay|pilot)-\d+$/);
  await copyFile('research/experiments/E305-rating-preview/summary.mjs',app+'/summary.js');
  await copyFile(study+'/dialog.mjs',app+'/dialog.js');
  await appendFile(app+'/styles.css','\n'+await readFile(study+'/preview.css','utf8'));
  const entry=app+'/analysis.js';
  const base=(await readFile(entry,'utf8')).replaceAll('\r\n','\n');
  const marker='function ratingValue(side, busy, {original = false, category} = {}) {';
  assert.equal(base.split(marker).length,2);
  assert.equal(base.split("'Estimated rating'").length,4);
  const replacement=`import {fromReview} from './summary.js';
import {createButton} from './dialog.js';
import {contextPeers} from './lib/public-scoring.js';
function matchDetails(color){
  const build=S.bests[0]?.calibration?.build;
  const model=build==='sf19lite'?CALIB.context.sf19.model:CALIB.context.model;
  const method=S.calibrated?.[color]?.ratingMethod;
  const peers=method==='context'||(method==='moves'&&S.settings.ratingMode==='context'&&
    contextPeers(Number(S.players[color]?.rating),model)?.supported===true);
  return fromReview(S,color,peers);
}
function ratingValue(side,busy,options={}){
  if(busy||S.blank||!S.calibrated)return originalRating(side,busy,options);
  return createButton(document,matchDetails(side),{...options,color:side});
}
function originalRating(side, busy, {original = false, category} = {}) {`;
  const source=base.replace(marker,replacement).replaceAll("'Estimated rating'","'Game estimate'")
    .replaceAll("'Estimated Elo'","'Game estimate'");
  await writeFile(entry,source);
}
