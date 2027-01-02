import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,atomic} from '../E282-rating-models/evidence.mjs';
import {budget,unpack} from '../E483-deeper-material/deeper.mjs';

// Call only after validateProofs has checked both builds and every key.
export function applicable(queries,earlier,name,config){
  const wanted=new Set(),out=new Map();
  for(const {history,played} of queries)for(const restriction of [null,played])
    wanted.add(digest([config.majorVersion,history,restriction,budget]));
  for(const old of earlier)for(const record of old[name]){
    if(!wanted.has(record.key))continue;
    if(out.has(record.key))assert.deepEqual(out.get(record.key),record);
    out.set(record.key,record);
  }
  return out;
}

export async function seedExact(queries,earlier,configs,binding,root,stage){
  const builds={sf19:'engine/stockfish-19-lite-single.js',sf18:'engine/stockfish-nnue.js'};
  const output={};
  for(const [name,path] of Object.entries(builds)){
    const config=configs[name],tag=digest([binding,stage,path,config]);
    const dir=root+'/'+stage+'/'+tag;
    await mkdir(dir,{recursive:true});
    const rows=applicable(queries,earlier,name,config);
    for(const [key,record] of rows){
      const file=dir+'/'+key+'.json';
      if(existsSync(file))assert.deepEqual(unpack(await read(file),key,null,tag),record);
      else await atomic(file,json({record,digest:digest([tag,record])}));
    }
    output[name]=rows.size;
  }
  return output;
}
