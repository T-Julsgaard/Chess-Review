'use strict';
const byId=id=>document.getElementById(id);
const labels={first:'First choice',tie:'Score tie',small:'Small loss',uncertain:'Check separately',other:'Larger loss'};
let game=examples[0],reviewer=18,cursor=0,flipped=false;
const side=g=>g.color==='w'?'White':'Black';
const number=ply=>Math.ceil(ply/2)+(ply%2?'.':'…');
const piecePath=c=>'../../../pieces-img/cburnett/'+(c===c.toUpperCase()?'w':'b')+c.toUpperCase()+'.svg';
const files='abcdefgh';
function square(s){
  const x=files.indexOf(s[0]),y=8-Number(s[1]);
  return (flipped?7-y:y)*8+(flipped?7-x:x);
}
function arrow(u,color){
  const from=square(u),to=square(u.slice(2)),x=(from%8+.5)*100,y=(Math.floor(from/8)+.5)*100,
    dx=(to%8-from%8)*100,dy=(Math.floor(to/8)-Math.floor(from/8))*100;
  const angle=Math.atan2(dy,dx)*180/Math.PI,end=Math.hypot(dx,dy)-19;
  return `<path transform="translate(${x} ${y}) rotate(${angle})" d="M18 -8 H${end-35} V-22 L${end} 0 l-35 22 V8 H18 Z" fill="${color}" stroke="#142d39" stroke-width="2" opacity=".91"/>`;
}
function draw(fen,played,best){
  const cells=fen.replaceAll('/','').replace(/[1-8]/g,x=>'.'.repeat(Number(x))).split('');
  if(flipped)cells.reverse();
  const grid=cells.map((c,i)=>{
    const x=i%8,y=Math.floor(i/8),rank=flipped?y+1:8-y,file=files[flipped?7-x:x];
    return `<div class="square ${(x+y)%2?'dark':''}">${x===0?'<i>'+rank+'</i>':''}${y===7?'<i class="file">'+file+'</i>':''}${c==='.'?'':'<img alt="" src="'+piecePath(c)+'">'}</div>`;
  }).join('');
  byId('board').innerHTML=grid+'<svg viewBox="0 0 800 800">'+
    (played===best?'':arrow(best,'#568dff'))+arrow(played,'#ffc347')+'</svg>';
  byId('board').setAttribute('aria-label',side(game)+' to move. Played '+played+'. First choice '+best+'.');
}
function selectDecision(i){
  if(i<0||i>=game.positions.length)return;
  cursor=i;
  const [ply,fen,u,san]=game.positions[i];
  const [best,preferred,group,loss,mate]=game[reviewer].details[i];
  const name=number(ply)+' '+san;
  draw(fen,u,best);
  byId('current').textContent=name+' · '+(i+1)+' of '+game.positions.length;
  byId('turn').textContent=side(game)+' to move';
  byId('decision').textContent=name;
  byId('category').className=group;
  byId('category').textContent=labels[group];
  byId('comparison').textContent=u===best?'Stockfish '+reviewer+' also chose '+san+'.':
    'Played '+san+' (gold). Stockfish '+reviewer+' preferred '+preferred+' (blue).';
  byId('loss').textContent=mate?'The mate scores differ. A single loss number can hide this change.':
    group==='uncertain'?'The centipawn scores differ by more than 100. Check this position separately.':
    group==='tie'?'The two moves received identical scores in this search.':
    group==='first'?'This move matched the first choice at this search budget.':
    !loss?'The two searches show no positive loss. This does not establish a tie.':
    'Estimated loss of '+(loss<.001?'less than 0.001':loss.toFixed(3))+' expected points.';
  byId('back').disabled=i===0;byId('next').disabled=i+1===game.positions.length;
  [...byId('moves').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
function render(reset){
  const review=game[reviewer],c=review.counts,n=game.positions.length;
  byId('heading').textContent=side(game)+' followed Stockfish '+game.source;
  byId('premise').textContent='Synthetic game · Change the reviewing engine to compare the same moves.';
  for(const s of [18,19])byId('s'+s).setAttribute('aria-pressed',String(s===reviewer));
  byId('count').textContent=c.first+' of '+n+' matched the first choice';
  byId('summary').textContent=c.first===n?
    'Every nonforced move matched this analysis. That alone cannot establish a human rating.':
    'Stockfish '+reviewer+' preferred another move on '+(n-c.first)+' turns. '+(c.tie+c.small)+' of the played moves tied or showed little loss.';
  byId('legend').innerHTML=Object.entries(c).filter(([,v])=>v).map(([k,v])=>
    `<span class="${k}"><i></i>${labels[k]}<b>${v}</b></span>`).join('');
  byId('moves').replaceChildren();
  game.positions.forEach(([ply,,,san],i)=>{
    const type=review.details[i][2],btn=document.createElement('button');
    btn.className=type;btn.textContent=Math.ceil(ply/2);
    btn.title=number(ply)+' '+san+' · '+labels[type];btn.setAttribute('aria-label',btn.title);
    btn.onclick=()=>selectDecision(i);
    byId('moves').append(btn);
  });
  byId('jump').disabled=review.worst<0;
  byId('jump').textContent=review.worst<0?'No positive loss':'Largest loss ↗';
  byId('rating').textContent=review.display;
  byId('explain').textContent='With a hypothetical 3200 header there are too few peers. The current review falls back to a rounded Lichess blitz estimate from the moves. This line has no known human rating.';
  selectDecision(reset?Math.max(0,review.worst):cursor);
}
examples.forEach((g,i)=>byId('example').add(new Option(
  String(i+1).padStart(2,'0')+' · SF'+g.source+' · '+side(g)+' · '+g.move.slice(0,2)+'–'+g.move.slice(2),i)));
byId('example').onchange=e=>{game=examples[Number(e.target.value)];flipped=false;render(true)};
byId('back').onclick=()=>selectDecision(cursor-1);
byId('next').onclick=()=>selectDecision(cursor+1);
byId('jump').onclick=()=>selectDecision(game[reviewer].worst);
byId('flip').onclick=()=>{flipped=!flipped;selectDecision(cursor)};
for(const n of [18,19])byId('s'+n).onclick=()=>{reviewer=n;render(false)};
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();selectDecision(cursor+(e.key==='ArrowRight'?1:-1));
  }
});
render(true);
