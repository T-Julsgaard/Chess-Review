// Compare the pinned E321 control and proposal in the installed Windows Edge.
// Use a dedicated fresh profile and no debugging pipe or external endpoint.
import {execFileSync} from 'node:child_process';
import {mkdtemp, writeFile, readFile, realpath} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const evidence='f47add5a25e450376d46298d734d335cbf14f001';
const pinned=p=>execFileSync('git',['show',evidence+':'+p],{encoding:'utf8',windowsHide:true});
assert(process.platform==='win32');
const edge=await realpath('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
assert.equal(edge.toLowerCase(),resolve('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe').toLowerCase());
const variant=process.argv[2];
assert(['prior','proposal'].includes(variant)&&process.argv.length===3,'Supply prior or proposal');
process.argv.push('edge');
const scratch=await mkdtemp(resolve('scratch/recovery-boundary-edge-'));
const base='scripts/bench/engine-recovery-lifecycle';
for(const path of [base+'.mjs',base+'-client.js','docs/benchmarks/2026-12-30-engine-retirement/RECOVERY-LIFECYCLE.patch'])
  assert.equal((await readFile(path,'utf8')).replaceAll('\r\n','\n'),pinned(path));
const hooks=String.raw`
// Only change browser preparation and startup. Preserve the scenario and profile guards.
substitute("assert(['chrome','firefox'].includes(browser));","assert(browser==='edge');");
substitute("const launch=browser==='firefox'?", "const launch=browser==='edge'?");
substitute("browserAPI.tabs.create({url:browserAPI.runtime.getURL(\"restart.html\")})","openProbe()");
substitute("const bg=await readFile(app+'/background.js','utf8');",
  "const bg=(await readFile(app+'/background.js','utf8'))+'\\nlet openedProbe; function openProbe(){return openedProbe ??= browserAPI.tabs.create({url:browserAPI.runtime.getURL(\"restart.html\")});}\\nbrowserAPI.runtime.onStartup.addListener(openProbe);\\n';");
splice('  const exe=process.env.CHROME_PATH','async function stop(owned,profile){',[
  "  const proc=spawn("+JSON.stringify(edge)+",['--headless=new','--no-first-run','--no-default-browser-check',",
  "    '--disable-sync','--disable-background-networking','--disable-background-timer-throttling',",
  "    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--disable-session-crashed-bubble',",
  "    '--load-extension='+app,'--user-data-dir='+profile,'about:blank'],",
  "    {windowsHide:true,stdio:['ignore','ignore','pipe']});",
  "  let diagnostics='';",
  "  proc.stderr.on('data',data=>{if(diagnostics.length<4096)diagnostics+=data;});",
  "  proc.once('exit',(code,signal)=>console.log('Edge exit',code,signal,diagnostics.slice(0,4096)));",
  "  return {proc};",
  "}",
  ""
].join('\n'));
substitute("      const unexpected=()=>task.reject",
  "      const bootLimit=setTimeout(()=>{if(!task.claimed)task.reject(Error('Edge did not start the extension'));},30000);\n      const unexpected=()=>task.reject");
substitute('        clearTimeout(timer);','        clearTimeout(timer); clearTimeout(bootLimit);');
substitute("        if(!extensionId)extensionId=event.extension;",
  "        assert(/Edg\\//.test(event.ua),'Expected an actual Edge user agent');\n        if(!extensionId)extensionId=event.extension;");
`;
const text=pinned(base+'.mjs');
const marker="await writeFile(scratch+'/controller.mjs',src);";
assert.equal(text.split(marker).length,2);
const adapted=text.replace(marker,()=>'const edge='+JSON.stringify(edge)+';\n'+hooks+'\n'+marker);
await writeFile(scratch+'/edge-controller.mjs',adapted);
await import(pathToFileURL(scratch+'/edge-controller.mjs').href);
