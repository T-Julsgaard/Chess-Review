export function createButton(doc,detail,{original=false,category}={}){
  const button=doc.createElement('button');
  button.type='button';
  button.className=(original?'est-rating':'acc-elo')+' match-count';
  if(category)button.dataset.phaseCategory=category;
  button.textContent=detail.summary;
  if(detail.method)button.dataset.ratingMethod=detail.method;
  button.setAttribute('aria-haspopup','dialog');
  const label=detail.first===null?detail.label:detail.first+' of '+detail.total+' first choices';
  button.setAttribute('aria-label',label+'. View performance details');
  button.setAttribute('aria-description',[detail.fallback,detail.source,detail.note].filter(Boolean).join(' '));
  button.onclick=()=>openReview(doc,button,detail);
  return button;
}

function openReview(doc,button,d){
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
  add(header,'span','match-eyebrow','Game performance');
  const close=add(header,'button','match-close','×');
  close.type='button';
  close.setAttribute('aria-label','Close performance details');
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{dialog.remove();button.focus({preventScroll:true})},{once:true});
  const title=d.state==='short'?'Too short to rate':d.first==null?'No estimate':
    d.first+' of '+d.total+' matched the engine';
  add(dialog,'h2','',title).id='match-title';
  if(d.source)add(dialog,'p','match-source',d.source);
  add(dialog,'p','match-note',d.note);
  const table=add(dialog,'dl');
  function line(label,value,cls){
    const row=add(table,'div');
    add(row,'dt','',label);
    add(row,'dd',cls,value);
  }
  line('Recorded rating',d.account??'Missing','match-account');
  if(d.method){
    line('Method',d.label,'match-method');
    if(d.fallback)add(dialog,'p','match-fallback',d.fallback+' Using Moves only.');
    if(d.estimate!==null){
      line(d.method==='moves'?'Lichess blitz estimate':'This game vs peers','≈ '+d.estimate,'match-estimate');
      add(dialog,'p','match-explanation',d.method==='moves'?
        'Estimated from these moves alone. A game against a bot or another rating pool can give a different result.':
        'Compares this game with games by similarly rated players. Rounding to 50 can give the same number as the recorded rating.');
    }
  }
  add(dialog,'footer','', 'One game gives limited evidence about long-term strength. Your account rating stays unchanged.');
  doc.body.append(dialog);
  dialog.showModal();
  close.focus({preventScroll:true});
}
