import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {Chess as DemoBoard} from '../../../lib/chess.js';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

export function redact(Chess,moves,side){
  assert(['w','b'].includes(side));
  const b=new Chess(),board=()=>b.fen().split(' ')[0],frames=[[board(),'']];
  for(const u of moves){
    assert(/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u));
    b.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
    const position=board();
    assert(/^[pnbrqkPNBRQK1-8/]+$/.test(position));
    frames.push([position,u]);
  }
  return {side,frames};
}
export function html(template,packet){
  assert(template.includes('/*PAYLOAD*/null'));
  return template.replace('/*PAYLOAD*/null',JSON.stringify(packet).replaceAll('<','\\u003c'));
}
export function schedule(n){
  assert(n>0&&n%10===0);
  const blocks=[];
  for(let order=0;order<3;order++){
    const seed='E289:order:'+order+':';
    const rows=Array.from({length:n},(_,id)=>({id,sort:hash(seed+id),flip:parseInt(hash(seed+'flip:'+id)[0],16)<8}));
    rows.sort((a,b)=>a.sort<b.sort?-1:a.sort>b.sort?1:0);
    for(let i=0;i<n;i+=10){
      const block=hash(seed+'block:'+i).slice(0,12);
      blocks.push({order,block,assignments:rows.slice(i,i+10).map(({id,flip})=>({id,flip}))});
    }
  }
  assert.equal(new Set(blocks.map(b=>b.block)).size,blocks.length);
  return blocks;
}
// Called by the admitted study only. No engine output or labels enter a block.
// The coordinator key remains separate from the HTML files.
export async function blocks(Chess,games,out){
  const template=(await readFile(new URL('./review.html',import.meta.url),'utf8')).replaceAll('\r\n','\n');
  const deck=[];
  for(let i=0;i<games.length;i+=2){
    assert.equal(games[i].focal,games[i+1].focal);
    deck.push(games.slice(i,i+2).map(g=>redact(Chess,g.moves,g.players.find(p=>p.id===g.focal).color)));
  }
  const assignment=schedule(deck.length),inventory={};
  await mkdir(out+'/blocks',{recursive:true});
  for(const {block,assignments} of assignment){
    const pairs=assignments.map(({id,flip})=>flip?deck[id].slice().reverse():deck[id]);
    const file=html(template,{block,pairs});
    inventory[block]=hash(file);
    await writeFile(out+'/blocks/'+block+'.html',file,{flag:'wx'});
  }
  const key=json({assignment,inventory});
  await writeFile(out+'/coordinator.json',key,{flag:'wx'});
  return {pairs:deck.length,blocks:assignment.length,orders:3,checksum:hash(key)};
}
export function example(){
  // Authored short fragments for UI rehearsal only.
  const a=redact(DemoBoard,'d2d4 d7d5 g1f3 g8f6 c2c4 e7e6 b1c3 f8b4'.split(' '),'w');
  const b=redact(DemoBoard,'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6'.split(' '),'b');
  const c=redact(DemoBoard,'c2c4 e7e5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5'.split(' '),'w');
  const d=redact(DemoBoard,'g1f3 d7d5 g2g3 c7c6 f1g2 c8g4 e1g1 b8d7'.split(' '),'b');
  return {block:'SYNTHETIC-DEMO',pairs:[[a,b],[d,c]]};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv[2],'demo');
  const source=await readFile(new URL('./review.html',import.meta.url),'utf8');
  await writeFile(new URL('./demo.html',import.meta.url),html(source,example()),{flag:'wx'});
}
