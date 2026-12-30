export function headline(d){
  const value=d.state==='short'?'Too short':d.state==='limited'?'Limited':
    d.estimate===null?'Unavailable':'≈ '+d.estimate;
  const method=d.method==='moves'?'Moves only':d.method==='context'?'Peers':'';
  return {value,method};
}

export function createButton(doc,detail,{original=false,category,color}={}){
  const button=doc.createElement('button');
  button.type='button';
  button.className=(original?'est-rating':'acc-elo')+' match-count';
  if(category)button.dataset.phaseCategory=category;
  const {value,method}=headline(detail);
  const number=doc.createElement('span'),mode=doc.createElement('span');
  number.textContent=value;
  mode.textContent=method;
  button.append(number,mode);
  if(detail.method)button.dataset.ratingMethod=detail.method;
  button.setAttribute('aria-haspopup','dialog');
  const side=color==='w'?'White':'Black';
  button.setAttribute('aria-label',side+'. '+detail.label+'. '+value+'. View estimate details');
  button.setAttribute('aria-description',[detail.fallback,detail.source,detail.note].filter(Boolean).join(' '));
  button.onclick=()=>openReview(doc,button,detail,side);
  return button;
}

function openReview(doc,button,d,side){
  if(doc.querySelector('dialog.match-review'))return;
  const dialog=doc.createElement('dialog');
  dialog.className='match-review';
  dialog.setAttribute('aria-labelledby','match-title');
  function add(parent,tag,cls,text){
    const el=doc.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=text;
    parent.append(el);
    return el;
  }
  const header=add(dialog,'header');
  add(header,'span','match-eyebrow',side+' · Rating details');
  const close=add(header,'button','match-close','×');
  close.type='button';
  close.setAttribute('aria-label','Close performance details');
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{dialog.remove();button.focus({preventScroll:true})},{once:true});
  const title=d.state==='short'?'Too short to rate':d.state==='limited'?'Limited evidence':
    d.first==null?'No estimate':d.method==='context'?'How this game compares':'A one-game estimate';
  add(dialog,'h2','',title).id='match-title';
  if(d.fallback)add(dialog,'p','match-fallback',d.fallback+' Using Moves only.');
  const table=add(dialog,'dl');
  function line(label,value,cls){
    const row=add(table,'div');
    add(row,'dt','',label);
    add(row,'dd',cls,value);
  }
  line('Recorded rating',d.account??'Missing','match-account');
  if(d.method){
    line('Method',d.label,'match-method');
    if(d.estimate!==null){
      line(d.method==='moves'?'Lichess blitz estimate':'This game vs peers','≈ '+d.estimate,'match-estimate');
      add(dialog,'p','match-explanation',d.method==='moves'?
        'Estimated from these moves alone. A game against a bot or another rating pool can give a different result.':
        'Compares this game with games by similarly rated players. Rounding to 50 can give the same number as the recorded rating.');
    }
  }
  add(dialog,'p','match-note',d.note);
  if(d.first!==null){
    const matches=add(dialog,'p','match-counts',d.first+' of '+d.total+' matched the engine’s first choice.');
    add(matches,'span','match-source',d.source+' · Forced moves excluded');
    add(dialog,'p','match-caution','A different move can be just as good. Agreement alone cannot establish whether a player used assistance.');
  }
  add(dialog,'footer','', 'One game cannot establish long-term strength. This review never changes your account rating.');
  doc.body.append(dialog);
  dialog.showModal();
  close.focus({preventScroll:true});
}
