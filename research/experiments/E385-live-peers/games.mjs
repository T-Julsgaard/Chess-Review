export const names=['sf18','short','second','first'];
const first='1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 *';
const second='1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd3 d5 6. Nf3 c5 7. O-O Nc6 8. a3 Bxc3 9. bxc3 dxc4 10. Bxc4 Qc7 *';
export function game(name){
  if(!names.includes(name))throw Error('Unknown fixture');
  const [white,black]=name==='second'?[1200,1750]:[1500,1500];
  const moves=name==='short'?'1. d4 d5 2. c4 e6 3. Nc3 Nf6 *':name==='second'?second:first;
  return {id:'e385-'+name,build:name==='sf18'?'nnue':'sf19lite',total:name==='short'?6:20,white,black,
    pgn:'[WhiteElo "'+white+'"]\n[BlackElo "'+black+'"]\n\n'+moves};
}
