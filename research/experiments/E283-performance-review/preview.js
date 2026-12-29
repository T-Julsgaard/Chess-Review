'use strict';
// Deliberately separate synthetic UI examples from real-game evidence.
const $=id=>document.getElementById(id);
const text=(id,value)=>{$(id).textContent=value};
const examples={
  strong:{line:'ggggbggegggbgggegg',focus:12},
  top:{line:'gggggggggggggggggg',rating:3200,rank:1,effective:2,focus:15},
  gap:{line:'ggggbggegggbgggegg',timed:false,value:1700,focus:12},
  elite:{line:'gggggbgggggegggggg',rating:3022,effective:3,focus:15},
  bot:{line:'gggggggggggggggggg',scope:'bot',rating:1275,focus:15},
  short:{line:'ggggbgg',focus:6},
  tough:{line:'ggbebgbygygbbgyggb',value:1350,rank:.12,focus:14}
};
const notes=[
  'The king pawn opens a diagonal for the bishop and queen.',
  'Your knight develops with an attack on e5.',
  'The bishop looks down the diagonal toward f7.',
  'This pawn supports a later push to d4.',
  'The pawn protects e4 and opens a path for the bishop on c1.',
  'Castling moves the king off the central files.',
  'The rook adds a defender to e4.',
  'The bishop steps back and keeps f7 in view.',
  'The knight develops and can head toward the kingside.',
  'From f1 the knight has a route to g3.',
  'The knight on g3 helps defend e4.',
  'The bishop retreats to c2 and protects the pawn on d3.',
  'The pawn takes on d5 and clears the line from your rook toward e5.',
  'The knight heads for f5 and clears the diagonal from d1.',
  'Two knights could reach f5. The knight from h4 takes the square.',
  'The pawn attacks the bishop on d5.',
  'The queen joins the kingside pieces on f3.',
  'The knight from f5 captures the knight on d4.'
];
const kinds={
  g:['First choice','var(--green)','✓'],e:['Equal score','var(--blue)','='],
  b:['Other move','#b3bab5','·'],y:['Large loss','var(--gold)','!']
};
let mode='context',current=0,x;
function position(index){
  current=Math.max(0,Math.min(x.line.length-1,index));
  const [san,from,to,fen]=moves[2*current];
  const board=$('board');
  board.replaceChildren();
  board.setAttribute('aria-label','Position after '+(current+1)+'. '+san+', from '+from+' to '+to);
  const squares=fen.replaceAll('/','').replace(/[1-8]/g,d=>' '.repeat(Number(d)));
  for(const [i,piece] of Array.from(squares).entries()){
    const s=document.createElement('div'),rank=8-Math.floor(i/8),file='abcdefgh'[i%8];
    const highlighted=[from,to].includes(file+rank);
    s.className='square'+((i%8+8-rank)%2?' dark':'')+(highlighted?' mark':'');
    if(piece!==' '){
      const img=document.createElement('img');img.alt='';
      img.src='../../../pieces-img/cburnett/'+(piece===piece.toUpperCase()?'w':'b')+piece.toUpperCase()+'.svg';
      s.append(img);
    }
    if(i%8===0){const t=document.createElement('b');t.textContent=rank;s.append(t)}
    if(rank===1){const t=document.createElement('em');t.textContent=file;s.append(t)}
    board.append(s);
  }
  const [label,color,symbol]=kinds[x.line[current]];
  const title=(current+1)+'. '+san;
  text('move',title);text('focus',title+' · '+label);text('note',notes[current]);
  $('glyph').style.setProperty('--grade',color);text('glyph',symbol);
  for(const id of ['first','back'])$(id).disabled=current===0;
  for(const id of ['last','next'])$(id).disabled=current===x.line.length-1;
  Array.from($('strip').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===current)));
}
function render(){
  const n=x.line.length,first=x.line.split('g').length-1,equal=first+x.line.split('e').length-1;
  const r=E283.review({...x,decisions:n,first,equal,contested:Math.min(n,14),mode});
  text('count',n+' moves');
  text('headerRating',x.rating);
  text('opponent',x.scope==='bot'?'Practice bot':'Opponent');
  text('opRating',x.scope==='bot'?'Bot game':x.rating+23);
  for(const id of ['context','moves'])$(id).setAttribute('aria-pressed',String(id===mode));
  $('meter').hidden=r.type!=='comparison';
  const timing=x.timed?'Move timing included.':'Incomplete clocks. Only the moves and time control are used.';
  if(r.type==='comparison'){
    text('eyebrow','Game quality  /  Lichess blitz');
    text('title',r.label);
    text('subtitle','Around the '+r.percentile+'th percentile for similar games at your rating. '+equal+' of '+n+' decisions matched the engine’s first choice or its score.');
    $('pin').style.left=$('fill').style.width=r.percentile+'%';
    text('why','This comparison uses the rating, time control, game length and positions faced. A higher percentile means fewer comparable games scored as well. It describes this performance and leaves your account rating alone.');
  }else if(r.type==='strength'){
    text('eyebrow','Estimated strength  /  Lichess blitz');
    text('title','≈ '+r.estimate.toLocaleString('en-US'));
    text('subtitle','A rough estimate from '+n+' decisions. '+timing+' A single game can be off by hundreds of points.');
    text('why','This estimate ignores your account rating. Timing can shift the estimate by at most 100 points. Without reliable timestamps the separate clock-free model takes over.');
  }else{
    const reasons={
      perfect:'Every decision matched the engine. A perfect line alone can’t establish a human rating.',
      support:'Too few comparable games at this rating. Your move evidence is still available.',
      bot:'Bot games fall outside the human comparison group. Here’s what the engine found in your moves.',
      short:'Fewer than 10 decisions. A longer game gives a more useful rating estimate.',
      easy:'Too few competitive positions to estimate strength.',
      range:'This estimate falls outside the range we can support.',
      pool:'This game is outside the tested rating pool.',forced:'No choices to compare.',unknown:'A recorded rating is needed to compare peers.'
    };
    text('eyebrow',r.reason==='perfect'?'Perfect choices  /  No Elo estimate':'Move evidence  /  No Elo estimate');
    text('title',equal+' of '+n+' matched');
    text('subtitle',reasons[r.reason]);
    text('why','First choice counts the engine’s top move. Equal score counts a different move with the same evaluation. Forced moves are excluded. We keep the explanation visible instead of switching rating methods.');
  }
}
function select(){
  x={scope:'lichess-blitz',rating:1640,effective:128,rank:.94,timed:true,value:1800,...examples[$('example').value]};
  const strip=$('strip'),key=$('key');
  strip.replaceChildren();key.replaceChildren();
  strip.style.setProperty('--n',x.line.length);
  strip.style.setProperty('--compact',Math.min(9,x.line.length));
  strip.style.setProperty('--narrow',x.line.length===7?7:6);
  Array.from(x.line).forEach((type,i)=>{
    const b=document.createElement('button'),[label,color,symbol]=kinds[type];
    b.title=(i+1)+'. '+moves[2*i][0]+' · '+label;
    b.setAttribute('aria-label',b.title);b.dataset.symbol=symbol;
    b.style.setProperty('--grade',color);b.onclick=()=>position(i);strip.append(b);
  });
  for(const [type,[label,color]] of Object.entries(kinds)){
    const count=x.line.split(type).length-1;
    if(!count)continue;
    const item=document.createElement('span');item.style.setProperty('--grade',color);
    item.textContent=label+' '+count;key.append(item);
  }
  render();position(x.focus);
}
$('example').onchange=select;
for(const id of ['context','moves'])$(id).onclick=()=>{mode=id;render()};
$('first').onclick=()=>position(0);$('last').onclick=()=>position(x.line.length-1);
$('next').onclick=()=>position(current+1);$('back').onclick=()=>position(current-1);
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT'||e.metaKey||e.altKey||e.ctrlKey)return;
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();position(current+(e.key==='ArrowRight'?1:-1));
    if($('strip').contains(document.activeElement))$('strip').children[current].focus();
  }
});
select();
