// Post-run integrity supplement only. Read frozen library source, no observations.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import {permission} from '../E284-high-ratings/source.mjs';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

const revision='25349b4989cbf5119dd824910df36aedf05012c0';
const run=process.argv[2];
assert.match(run,/^[0-9a-f]{32}$/);
const base='research/runs/E326/'+run;
const {data}=await permission('inspect',false);
const files=execFileSync('git',['ls-tree','--full-tree','-r','--name-only',revision,'--','lib'],{encoding:'utf8'})
  .trim().split(/\r?\n/).filter(f=>f.endsWith('.js')||f.endsWith('.mjs'));
assert.equal(files.length,157);
const fresh=execFileSync('git',['archive','--format=tar',revision,'--','lib/*.js','lib/*.mjs'],{maxBuffer:20e6});
const listing=execFileSync('tar.exe',['-tf','-'],{input:fresh,encoding:'utf8'})
  .trim().split(/\r?\n/).filter(f=>!f.endsWith('/'));
assert.deepEqual(listing,files);
const contents=execFileSync('tar.exe',['-xOf','-'],{input:fresh,maxBuffer:20e6});
const normalized=bytes=>bytes.toString('utf8').replaceAll('\r\n','\n');
const code={};
for(const stage of ['main','replay']) {
  const root=base+'/'+stage+'/';
  const actual=(await readdir(root+'lib',{recursive:true,withFileTypes:true}))
    .filter(f=>f.isFile()).map(f=>(f.parentPath+'/'+f.name).replaceAll('\\','/').split('/lib/').at(-1));
  assert.deepEqual(actual.map(f=>'lib/'+f).sort(),[...files].sort());
  let offset=0;
  for(const name of files) {
    const bytes=await readFile(root+name);
    assert(bytes.equals(contents.subarray(offset,offset+bytes.length)),name+' archive mismatch');
    offset+=bytes.length;
    const digest=hash(normalized(bytes));
    if(stage==='main') {
      const git=execFileSync('git',['show',revision+':'+name],{maxBuffer:20e6});
      assert.equal(digest,hash(normalized(git)),name+' source mismatch');
      code[name]=digest;
    } else assert.equal(digest,code[name]);
  }
  assert.equal(offset,contents.length);
}
const manifest={revision,role:'post-run library provenance supplement',files:files.length,
  receipt:hash(json(data.receipt)),checks:['fresh archive bytes equal both exports','LF-normalized SHA-256 equal git blobs'],code};
const output=json(manifest),path=base+'/libraries.json';
const {writeFile}=await import('node:fs/promises');
try {await writeFile(path,output,{flag:'wx'});}
catch(error) {
  if(error.code!=='EEXIST') throw error;
  assert.equal(await readFile(path,'utf8'),output);
}
console.log(files.length,'library files matched both exports and pinned source',hash(output));
