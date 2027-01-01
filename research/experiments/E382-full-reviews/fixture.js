export const pgn='[WhiteElo "1500"]\n[BlackElo "1500"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 *';
export const ids=['seed','recover','mode','retry','lines','historical','removed','import'];
export const settings=enginePath=>({enginePath,ratingMode:'moves',engineDepth:8,engineHash:16,engineSkill:20,
  engineWorkers:1,classifyLines:1,engineLines:1,depthBumped:true,sound:false,uiAnim:false,moveAnim:false});
export const gameId=name=>'e382-'+name;
export async function digest(text){
  if(typeof text!=='string') throw Error('Missing evidence');
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
