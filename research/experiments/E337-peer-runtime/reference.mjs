// Research-only browser-compatible codec. No file paths or implicit downloads.
// Fixed little-endian fields following the four ASCII magic bytes.
import {contextPeers} from '../../../lib/public-scoring.js';

export const COUNT = 30_000;
const LIMIT = 5000, BW = 200, MIN_EFFECTIVE = 20;
const HEADER = 24, VALUES = HEADER + 2 * COUNT, SUPPORT = VALUES + 8 * COUNT;
export const BYTES = SUPPORT + LIMIT / 8;
const whole = value => Number.isInteger(value) && value > 0 && value <= LIMIT;
const valid = value => Number.isFinite(value) && value >= 0 && value <= 100;
function check(value) {
  if (!value) throw Error('Invalid peer reference');
}
function header(view, write) {
  const magic = 0x45333337; // E337
  if (write) view.setUint32(0,magic);
  else check(view.getUint32(0) === magic);
  for (const [offset,value] of [[4,1],[8,COUNT],[12,BW],[16,MIN_EFFECTIVE],[20,LIMIT]]) {
    if (write) view.setUint32(offset,value,true);
    else check(view.getUint32(offset,true) === value);
  }
}

// Offline packing only. The caller must supply eligible inputs. The earlier
// pool affects availability only. Keep one exact bit per integer query.
export function encodeReference(rows, five) {
  check(Array.isArray(rows) && rows.length === COUNT && five?.peers?.length);
  check(five.peers.every(p=>whole(p.rating) && Number.isFinite(p.weight) && p.weight>=0));
  const bytes = new Uint8Array(BYTES), view = new DataView(bytes.buffer);
  header(view,true);
  for (const [i,{rating,rms}] of rows.entries()) {
    check(whole(rating) && valid(rms));
    view.setUint16(HEADER + 2*i,rating,true);
    view.setFloat64(VALUES + 8*i,rms,true);
  }
  for (let n=0; n<LIMIT; n++) {
    if (contextPeers(n+1,five).supported) bytes[SUPPORT+(n>>3)] |= 1<<(n&7);
  }
  return bytes;
}

export async function sha256(bytes) {
  const hash = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes));
  return Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('');
}

function decode(bytes) {
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  header(view,false);
  const ratingAt = i=>view.getUint16(HEADER+2*i,true);
  const qualityAt = i=>view.getFloat64(VALUES+8*i,true);
  for (let i=0; i<COUNT; i++) check(whole(ratingAt(i)) && valid(qualityAt(i)));
  const prior = rating=>whole(rating) && !!(bytes[SUPPORT+((rating-1)>>3)] & (1<<((rating-1)&7)));

  // Source order matters for exact midpoint ties. One scratch area per
  // reference, no per-rating arrays or rank cache growing with game count.
  const scratch = new Float64Array(COUNT);
  function rank(rating,quality) {
    if (!prior(rating) || !valid(quality)) return null;
    let maximum = -Infinity;
    for (let i=0; i<COUNT; i++) {
      const value = 0 - .5 * ((ratingAt(i) - rating) / BW) ** 2;
      if (value>maximum) maximum=value;
      scratch[i]=value;
    }
    let sum=0;
    for (let i=0; i<COUNT; i++) {
      scratch[i] = Math.exp(scratch[i]-maximum);
      sum += scratch[i];
    }
    let squares=0, percentile=0;
    for (let i=0; i<COUNT; i++) {
      const weight = scratch[i]/sum, peer = qualityAt(i);
      squares += weight*weight;
      if (peer<=quality) percentile += weight * (peer===quality ? .5 : 1);
    }
    const effectiveSides = 1/squares;
    if (!(effectiveSides>=MIN_EFFECTIVE)) return null;
    percentile = (percentile*effectiveSides + .5)/(effectiveSides+1);
    const deviation = 400/Math.log(10) * (Math.log(percentile)-Math.log1p(-percentile));
    const raw = rating + deviation, delta = raw-rating;
    const softened = Math.abs(delta)<=50 ? raw : rating + Math.sign(delta)*(50+(Math.abs(delta)-50)/2);
    const estimate = 50*Math.round(Math.max(0,Math.min(5000,softened))/50);
    return Object.freeze({rating,quality,effectiveSides,percentile,raw,softened,estimate});
  }
  return Object.freeze({rank,prior});
}

// Read a bounded response. The expected digest comes from a distinct trusted
// manifest. Never use a digest supplied alongside an untrusted response.
export async function readReference(response,expected,signal) {
  check(response?.ok && response.body?.getReader && /^[a-f0-9]{64}$/.test(expected));
  const bytes = new Uint8Array(BYTES);
  const reader = response.body.getReader();
  const stop = ()=>reader.cancel().catch(()=>{});
  signal?.addEventListener('abort',stop,{once:true});
  let filled=0;
  try {
    for (;;) {
      check(!signal?.aborted);
      const {value,done} = await reader.read();
      if (done) break;
      check(value instanceof Uint8Array && filled + value.byteLength<=BYTES);
      bytes.set(value,filled);
      filled += value.byteLength;
    }
  } catch (error) {
    await reader.cancel().catch(()=>{});
    throw error;
  } finally {
    signal?.removeEventListener('abort',stop);
    reader.releaseLock();
  }
  check(filled===BYTES && await sha256(bytes)===expected && !signal?.aborted);
  return decode(bytes);
}
