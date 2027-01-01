import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import yauzl from 'yauzl';
import {hash} from '../E281-paired-accuracy/panel.mjs';

export const study='research/experiments/E342-browser-peers';
export const runtime='research/experiments/E337-peer-runtime';
export const baseFiles=['lib/chess.js','lib/calibrated-review.js','lib/public-scoring.js',
  'lib/variant.js',study+'/client.mjs',study+'/flow.mjs'];
export const peerFiles=[runtime+'/runtime.mjs',runtime+'/reference.mjs'];

export function resources(browser,inputs,read) {
  assert.ok(['chrome','firefox'].includes(browser));
  assert.equal(hash(inputs.payload),inputs.content);
  const manifest={manifest_version:3,name:'Local RMS delivery audit',version:'1.0',
    host_permissions:['http://127.0.0.1/*']};
  const base=Object.fromEntries(baseFiles.map(file=>[file,read(file)]));
  if(browser==='firefox') {
    manifest.browser_specific_settings={gecko:{id:'e342@audit.invalid',strict_min_version:'140.0',
      data_collection_permissions:{required:['none']}}};
    manifest.background={scripts:['launch.js']};
    base['launch.js']=Buffer.from('browser.runtime.onInstalled.addListener(()=>browser.tabs.create({url:browser.runtime.getURL("audit.html")}));');
  }
  base['manifest.json']=Buffer.from(JSON.stringify(manifest));
  base['audit.html']=Buffer.from('<!doctype html><meta charset="utf-8"><title>Local RMS test</title><script src="start.js"></script>');
  // Report module-loader failures even if client.mjs cannot start.
  base['start.js']=Buffer.from([
    'import("./'+study+'/client.mjs").catch(async error=>{',
    '  const {endpoint}=await (await fetch("./callback.json")).json();',
    '  await fetch(endpoint,{method:"POST",credentials:"omit",redirect:"error",',
    '    body:JSON.stringify({failure:"Module load: "+String(error.message).slice(0,160)})});',
    '});',
  ].join('\n'));
  base['controls.json']=Buffer.from(JSON.stringify(inputs.states));
  base['calibration.json']=Buffer.from(JSON.stringify(inputs.calibration));
  const added=Object.fromEntries(peerFiles.map(file=>[file,read(file)]));
  added['reference.bin']=Buffer.from(inputs.payload);
  added['digest.js']=Buffer.from('export const sha256='+JSON.stringify(inputs.content)+';\n');
  return {base,added};
}

// Verify every entry against in-memory inputs, including the unmodified
// scoring sources and the E339-bound reference. No filesystem extraction.
export async function inspectZip(bytes,expected) {
  const zip=await yauzl.fromBufferPromise(bytes);
  const pending=new Set(Object.keys(expected));
  let unpacked=0;
  try {
    for await(const entry of zip.eachEntry()) {
      const file=entry.fileName;
      if(file.endsWith('/')) {
        assert.ok(!entry.uncompressedSize && Object.keys(expected).some(p=>p.startsWith(file)));
        continue;
      }
      assert.ok(pending.delete(file),'Unexpected or duplicated '+file);
      assert.equal(entry.uncompressedSize,expected[file].length,file);
      const stream=await zip.openReadStreamPromise(entry);
      const data=[];
      for await(const part of stream) data.push(part);
      assert.equal(hash(Buffer.concat(data)),hash(expected[file]),file);
      unpacked+=entry.uncompressedSize;
    }
  } finally { zip.close(); }
  assert.equal(pending.size,0,'Missing files '+[...pending].join(', '));
  return {unpacked,zip:bytes.length,sha256:hash(bytes)};
}

export async function packagePair({app,out,base,added,build}) {
  async function add(files) {
    for(const [file,bytes] of Object.entries(files)) {
      const path=join(app,file);
      await mkdir(dirname(path),{recursive:true});
      await writeFile(path,bytes,{flag:'wx'});
    }
  }
  async function pack(filename,expected) {
    await build({sourceDir:app,artifactsDir:out,filename,overwriteDest:false});
    return inspectZip(await readFile(join(out,filename)),expected);
  }
  await add(base);
  const ordinary=await pack('ordinary.zip',base);
  await add(added);
  const candidate=await pack('candidate.zip',{...base,...added});
  const delta={zip:candidate.zip-ordinary.zip,unpacked:candidate.unpacked-ordinary.unpacked};
  assert.equal(delta.unpacked,Object.values(added).reduce((sum,b)=>sum+b.length,0));
  assert.ok(delta.zip>0);
  return {ordinary,candidate,delta};
}
