import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {Chess} from '../../../lib/chess.js';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {decode,verifyLegal,committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {panel,ledger,rating,side} from '../E321-sf19-histories/panel.mjs';
import {quality,category} from '../E327-brilliant-offers/metrics.mjs';

export const screen='research/experiments/E327-brilliant-offers';
const parent='15820c16cc787d541f9012a014bc7456eabdf3a5';
const evidence='e2edd5c0ef726060aa031aee1065a2774a091474';
const bookBlob='115b43483947fced8677f973cf9b2c4da3a11f5e';
const bookFile='data/book.json';

export function removals(records) {
  const dropped=records.filter(row=>row.offer&&!row.other);
  assert.equal(dropped.length,22);
  assert.equal(dropped.filter(r=>r.key==='ordinary').length,1);
  assert.equal(dropped.filter(r=>r.key==='decisive').length,1);
  assert.equal(new Set(dropped.map(r=>r.index+'/'+r.ply)).size,dropped.length);
  assert(dropped.every(r=>r.check&&r.comparison===null&&Number.isSafeInteger(r.index)&&r.index>=0
    &&Number.isSafeInteger(r.ply)&&r.ply>1));
  return dropped;
}

// The book is a CC0 offline application dependency. Refuse an unpinned
// substitution, a missing attribution, or the app's empty-book fallback.
async function approvedBook(revision) {
  const source='https://github.com/lichess-org/chess-openings';
  assert.equal(execFileSync('git',['rev-parse',parent+':'+bookFile],{encoding:'utf8'}).trim(),bookBlob);
  const binding=await fingerprints([bookFile,'ATTRIBUTIONS.md','data/calibration.json']);
  committed(binding,parent);
  committed(binding,revision);
  assert.equal(binding['data/calibration.json'],'22366593977f4f910c060050ec2c6757b74c002924f8bc33cb8ee78792b55781');
  const notice=(await readFile('ATTRIBUTIONS.md','utf8')).split('## Opening book')[1].split('## ')[0];
  assert(notice.includes(bookFile)&&notice.includes('CC0 (public domain)')&&notice.includes(source));
  const {epd}=await read(bookFile);
  assert(epd&&typeof epd==='object'&&!Array.isArray(epd)&&Object.keys(epd).length>0);
  return {epd,book:{source,license:'CC0',bookBlob,dependency:binding[bookFile],attribution:binding['ATTRIBUTIONS.md']}};
}

function target(r,g,packed,startRating) {
  assert(r.ply<=g.moves.length&&packed.length===g.moves.length);
  const moves=g.moves.slice(0,r.ply),chess=new Chess();
  for(const move of moves.slice(0,-1)) chess.move(move);
  assert.equal(chess.turn(),side(g));
  assert(chess.isCheck()&&chess.moves().length>1);
  const before=chess.fen(),played=moves.at(-1),pair=packed[r.ply-1].map(decode);
  verifyLegal(chess,pair,played);
  const actual=pair.at(-1).score,{bestmove,score}=pair[0],top=bestmove===played;
  assert.equal(r.top,top);
  const q=quality(score,actual,2);
  assert.equal(category(q,top,score,actual,r.offer),r.key);
  return {record:r,initial:new Chess().fen(),moves,before,after:chess.fen(),played,
    under2000:startRating<2000,compact:{bestmove,score,playedScore:actual,lines:[],calibration:{build:'sf19lite'}}};
}

export async function screened(revision) {
  assert.match(revision,/^[0-9a-f]{40}$/);
  const {data,verifyArtifact,games,manifest,membership}=await panel('test');
  const receipt=hash(json(data.receipt));
  const retained=await fingerprints(['main.json','replay.json','results.json'].map(f=>screen+'/'+f));
  committed(retained,evidence);
  committed(retained,revision);
  const main=await read(screen+'/main.json'),repeat=await read(screen+'/replay.json');
  assert.equal(main.stage,'main');
  assert.equal(repeat.stage,'replay');
  for(const k of ['revision','role','code','dataset','collection','scores','membership','receipt','proof','result'])
    assert.deepEqual(main[k],repeat[k],k);
  assert.equal(main.revision,parent);
  assert.equal(main.role,'exposed test board screen');
  assert.equal(main.receipt,receipt);
  assert.equal(main.membership,membership);
  assert.equal(main.dataset,hash(json(manifest)));
  await locked(main.code,main.revision);
  assert.equal(main.result,hash(json(await read(screen+'/results.json'))));
  const inventory=await read(ledger+'/scores.json');
  await locked(inventory.binding.code,inventory.session.revision);
  assert.equal(inventory.stage,'collection');
  assert.equal(inventory.id,digest(inventory.binding));
  assert.equal(main.collection,inventory.id);
  assert.equal(inventory.binding.dataset,main.dataset);
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.deepEqual(inventory.binding.protocols,await configs());
  const file=ledger+'/test-nodes19.json.gz',cases=screen+'/cases.json.gz';
  assert.equal(inventory.files[file].sha256,main.scores);
  const entries=JSON.parse(verifyArtifact(await readFile(file),inventory.files[file],file));
  assert.equal(games.length,877*3);
  assert.equal(entries.length,games.length);
  for(const [i,g] of games.entries()) assert.equal(entries[i][0],digest(g));
  const raw=await readFile(cases);
  for(const ref of [evidence,revision]) {
    const frozen=execFileSync('git',['show',ref+':'+cases],{maxBuffer:256*2**20});
    assert.equal(hash(frozen),main.proof.sha256);
  }
  const records=JSON.parse(verifyArtifact(raw,main.proof,cases));
  const provenance={revision:parent,evidence,screen:retained,proof:main.proof,dataset:main.dataset,
    membership,collection:main.collection,scores:main.scores,receipt};
  return {games,entries,records,receipt:data.receipt,provenance};
}

export async function admit(revision) {
  const {games,entries,records,receipt,provenance}=await screened(revision);
  const application=await approvedBook(revision);
  const selected=removals(records);
  const items=selected.map(r=>{
    assert(r.index<games.length);
    return target(r,games[r.index],entries[r.index][1],rating(games[r.index-r.index%3]));
  });
  return {items,book:application.epd,receipt,provenance:{...provenance,book:application.book}};
}
