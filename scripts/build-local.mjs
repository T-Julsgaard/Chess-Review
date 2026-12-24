// Unpacked Chrome build with lookup diagnostics. Store packaging does not use this script.
import fs from 'node:fs/promises';
import path from 'node:path';
import {files, directories, privatePackagePath} from './package-inputs.mjs';
import {packagePuzzles} from './package-puzzles.mjs';

async function enableDiagnostics(directory) {
  await fs.mkdir(path.join(directory, 'scratch'), {recursive:true});
  await fs.writeFile(path.join(directory, 'scratch/direct-review.txt'), 'local-test\n');
}
if (process.argv.includes('--enable-here')) {
  await enableDiagnostics('.');
  console.log('Lookup diagnostics enabled for this checkout. Reload the unpacked extension.');
  process.exit(0);
}
const manifest = JSON.parse(await fs.readFile('manifest.json', 'utf8'));
delete manifest.background.scripts;
delete manifest.browser_specific_settings;
manifest.version_name = manifest.version + ' (lookup diagnostics)';
await fs.mkdir('scratch', {recursive:true});
const destination = await fs.mkdtemp('scratch/Chess-Review-local-');
for (const name of [...files, ...directories]) {
  await fs.cp(name, path.join(destination, name), {recursive:true, filter:file => !privatePackagePath(file)});
}
await enableDiagnostics(destination);
await fs.writeFile(path.join(destination, 'manifest.json'), JSON.stringify(manifest, null, 2));
await packagePuzzles(destination);
console.log(path.resolve(destination));
