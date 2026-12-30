import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {redact,html,example} from '../E289-beginner-validation/blind.mjs';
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
    if(same)pairs.push({key:hash('E296:pair:'+i),indices:same.map(j=>i+j)});
  }
  pairs.sort(keySort);
  return {eligible:pairs.length,chosen:pairs.slice(0,10*Math.min(20,Math.floor(pairs.length/10))).map(x=>x.indices)};
}
export function schedule(n){
  assert(n>0&&n%10===0);
  const blocks=[];
  for(let order=0;order<3;order++){
    const seed='E296:order:'+order+':';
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
  // Only the focal color, board placements and moves can enter a packet.
  for(const game of deck.flat()){
    assert.deepEqual(Object.keys(game).sort(),['frames','side']);
    assert(['w','b'].includes(game.side));
    assert(game.frames.every(([board,u,...rest],i)=>!rest.length&&
      /^[pnbrqkPNBRQK1-8/]+$/.test(board)&&(i?/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u):u==='')));
  }
  const assignments=deck.length?schedule(deck.length):[],inventory={};
  const dir=out+'/review-kit';
  await mkdir(dir+'/blocks',{recursive:true});
  for(const block of assignments){
    const pairs=block.assignments.map(({id,flip})=>flip?deck[id].slice().reverse():deck[id]);
    const file=html(template,{block:block.block,pairs}),path=dir+'/blocks/'+block.block+'.html';
    await writeFile(path,file,{flag:'wx'});
    inventory[block.block]=hash(file);assert.equal(hash(await readFile(path)),inventory[block.block]);
  }
  const catalog=assignments.map(({order,block})=>({order,block}));
  const index=(await readFile(new URL('./index.html',import.meta.url),'utf8')).replaceAll('\r\n','\n');
  assert(index.includes('/*CATALOG*/[]')&&index.includes('/*VALIDATOR*/'));
  assert(template.includes("default-src 'none'")&&index.includes("default-src 'none'"));
  const home=index.replace('/*CATALOG*/[]',JSON.stringify(catalog))
    .replace('/*VALIDATOR*/',()=>validate.toString().replaceAll('\r\n','\n'));
  const practice=html(template,example());
  for(const [name,content] of [['index',home],['practice',practice]]){
    const path=dir+'/'+name+'.html';
    await writeFile(path,content,{flag:'wx'});
    inventory[name]=hash(content);assert.equal(hash(await readFile(path)),inventory[name]);
  }
  const key=json({chosen,assignments,inventory});
  await writeFile(out+'/coordinator.json',key,{flag:'wx'});
  return {eligible,pairs:chosen.length,blocks:assignments.length,checksum:hash(key)};
}

// Also embedded in the offline organizer. Never echo file contents.
// All identifiers must be in the local schedule and unique in the batch.
export function validate(data,ids,seen){
  const shape=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).sort().join('|')===keys&&Object.keys(obj).every(k=>!k.includes('|'));
  if(!shape(data,'answers|block')||!ids.has(data.block))return 'Unknown or practice block';
  if(seen.has(data.block))return 'Duplicate block';
  const grades=['Exceptional','Ordinary','Poor','Unclear'];
  if(!Array.isArray(data.answers)||data.answers.length!==10||
    !data.answers.every(a=>shape(a,'A|B|prefer')&&grades.includes(a.A)&&grades.includes(a.B)&&
      ['A','B','Tie','Unclear'].includes(a.prefer)))return 'Incomplete or invalid response';
  seen.add(data.block);
  return null;
}
