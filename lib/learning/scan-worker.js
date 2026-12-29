// One local worker per file. Terminating it frees the model and WASM heap and
// cancels any in-flight recognition when the user leaves the editor.
import * as ort from './scan/ort.wasm.min.mjs';
import {recognizeGray, CONFIDENCE_FLOOR} from './scan/recognize.js';
import {extractTiles, rgbaToGray} from './scan/tiles.js';
import {probsToPlacement, resolveOrientation} from './scan/fen.js';

async function scan(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1,1600/Math.max(img.width,img.height));
  const width = Math.round(img.width*scale), height = Math.round(img.height*scale);
  const ctx = new OffscreenCanvas(width,height).getContext('2d');
  ctx.drawImage(img,0,0,width,height);
  img.close();
  const gray = rgbaToGray(ctx.getImageData(0,0,width,height).data,width,height);
  const base = new URL('./scan/',import.meta.url).href;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = base;
  const session = await ort.InferenceSession.create(base+'chess-tiles-v2.onnx',{executionProviders:['wasm']});
  const result = await recognizeGray(gray,async corners=>{
    const tiles = new ort.Tensor('float32',extractTiles(gray,corners),[64,1024]);
    return probsToPlacement((await session.run({tiles})).probs.data);
  });
  if (!result || !/[kK]/.test(result.placement)) return null;
  const {orientation,placement} = resolveOrientation(result.placement);
  const uncertain = [];
  result.confidences.forEach((value,i)=>{
    if (value >= CONFIDENCE_FLOOR) return;
    const index = orientation==='black'?63-i:i;
    uncertain.push('abcdefgh'[index%8]+(1+Math.floor(index/8)));
  });
  return {placement,uncertain,flipped:orientation==='black',reliable:result.reliable && result.plausible};
}

self.onmessage = async ({data})=>{
  try { self.postMessage(await scan(data)); }
  catch (error) {
    console.warn('Board image recognition failed',error.message);
    self.postMessage({error:true});
  }
};
