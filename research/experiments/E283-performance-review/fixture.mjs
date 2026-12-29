import {Chess} from '../../../lib/chess.js';
import {writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
// Authored opening and continuation to illustrate controls, never scored.
const board=new Chess();
board.loadPgn('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O O-O 7. Re1 a6 8. Bb3 Ba7 9. Nbd2 h6 10. Nf1 Re8 11. Ng3 Be6 12. Bc2 d5 13. exd5 Bxd5 14. Nh4 Qd7 15. Nhf5 Rad8 16. c4 Be6 17. Qf3 Nd4 18. Nxd4 Bxd4');
const line=board.history({verbose:true}).map(m=>[m.san,m.from,m.to,m.after.split(' ')[0]]);
assert.equal(line.length,36);
const script='// Authored example. Rebuild with fixture.mjs.\nconst moves = '+JSON.stringify(line,null,1)+';\n';
const file=new URL('line.js',import.meta.url);
if(process.argv.includes('--check'))assert.equal((await readFile(file,'utf8')).replaceAll('\r\n','\n'),script);
else await writeFile(file,script,{flag:'wx'});
