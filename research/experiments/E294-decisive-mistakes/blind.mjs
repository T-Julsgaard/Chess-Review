import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {redact,html} from '../E289-beginner-validation/blind.mjs';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

export const order=[[0,1],[0,2],[1,2]];
export const side=g=>g.players.find(p=>p.id===g.focal).color;
export const result=g=>g.result==='1/2-1/2'?.5:Number(g.result===(side(g)==='w'?'1-0':'0-1'));
const keySort=(a,b)=>a.key<b.key?-1:a.key>b.key?1:0;
export function select(games){
  const pairs=[];
  assert.equal(games.length%3,0);
  for(let i=0;i<games.length;i+=3){
    const g=games.slice(i,i+3);
    assert(g.every(x=>x.focal===g[0].focal&&x.timeControl===g[0].timeControl));
    const same=order.find(([a,b])=>result(g[a])===result(g[b]));
    if(same)pairs.push({key:hash('E294:pair:'+i),indices:same.map(j=>i+j)});
  }
  pairs.sort(keySort);
  return {eligible:pairs.length,chosen:pairs.slice(0,10*Math.floor(pairs.length/10)).map(x=>x.indices)};
}
export function schedule(n){
  assert(n>0&&n%10===0);
  const blocks=[];
  for(let order=0;order<3;order++){
    const seed='E294:order:'+order+':';
    const rows=Array.from({length:n},(_,id)=>({id,key:hash(seed+id),flip:parseInt(hash(seed+'flip:'+id)[0],16)<8}));
    rows.sort(keySort);
    for(let i=0;i<n;i+=10){
      const block=hash(seed+'block:'+i).slice(0,12);
      blocks.push({order,block,assignments:rows.slice(i,i+10).map(({id,flip})=>({id,flip}))});
    }
  }
  assert.equal(new Set(blocks.map(b=>b.block)).size,blocks.length);
  return blocks;
}

export async function prepare(Chess,games,out){
  const source=await readFile(new URL('../E289-beginner-validation/review.html',import.meta.url),'utf8');
  const template=source.replaceAll('\r\n','\n');
  const {eligible,chosen}=select(games);
  const deck=chosen.map(pair=>pair.map(i=>redact(Chess,games[i].moves,side(games[i]))));
  const assignments=deck.length?schedule(deck.length):[],inventory={};
  await mkdir(out+'/blocks',{recursive:true});
  for(const block of assignments){
    const pairs=block.assignments.map(({id,flip})=>flip?deck[id].slice().reverse():deck[id]);
    const file=html(template,{block:block.block,pairs}),path=out+'/blocks/'+block.block+'.html';
    await writeFile(path,file,{flag:'wx'});
    inventory[block.block]=hash(file);assert.equal(hash(await readFile(path)),inventory[block.block]);
  }
  const key=json({chosen,assignments,inventory});
  await writeFile(out+'/coordinator.json',key,{flag:'wx'});
  return {eligible,pairs:chosen.length,blocks:assignments.length,checksum:hash(key)};
}
