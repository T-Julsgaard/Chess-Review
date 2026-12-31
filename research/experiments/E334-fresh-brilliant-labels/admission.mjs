import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {read,fingerprints,hash,json} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {screened} from '../E332-fresh-brilliant-offers/admission.mjs';
import {select,bindTarget} from './selection.mjs';

const parent='15820c16cc787d541f9012a014bc7456eabdf3a5';
const bookBlob='115b43483947fced8677f973cf9b2c4da3a11f5e';
const bookFile='data/book.json';

async function approvedBook(revision) {
  const source='https://github.com/lichess-org/chess-openings';
  assert.equal(execFileSync('git',['rev-parse',revision+':'+bookFile],{encoding:'utf8'}).trim(),bookBlob);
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

export async function admit(revision) {
  // E332 is the sole game-data entry point. Its prerequisites are the E325
  // holdout and E330 training locks, never either study's test outcomes.
  const {games,entries,records,receipt,provenance}=await screened(revision);
  assert.equal(receipt.purpose,'test');
  assert(games.length>0&&games.length%3===0&&entries.length===games.length);
  const selected=select(records);
  const items=selected.map(target=>{
    const i=target.record.index;
    assert(i<games.length);
    assert.equal(entries[i][0],digest(games[i]));
    return bindTarget(target,games[i],entries[i][1],games[i-i%3]);
  });
  const application=await approvedBook(revision);
  const selection=hash(json(selected.map(({record:r,kind})=>[r.index,r.ply,kind])));
  return {items,book:application.epd,receipt,provenance:{screen:provenance,book:application.book,
    games:games.length,records:records.length,selection}};
}
