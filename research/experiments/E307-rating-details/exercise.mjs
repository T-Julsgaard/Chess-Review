export async function exercise(frame,color){
  const win=frame.contentWindow,doc=frame.contentDocument;
  const d=win.__details(color),i=win.__order().indexOf(color);
  const button=[...doc.querySelectorAll('#statsMount .match-count')].filter(el=>el.checkVisibility({visibilityProperty:true}))[i];
  const initial=win.__batch();
  if(!button||button.scrollWidth>button.clientWidth+1||!button.getAttribute('aria-label')?.startsWith(color==='w'?'White.':'Black.')||button.getAttribute('aria-haspopup')!=='dialog')
    throw Error('Missing accessible trigger');
  button.focus({preventScroll:true});button.click();
  const dialog=doc.querySelector('dialog.match-review[open]');
  if(!dialog||dialog.clientWidth<1||dialog.scrollWidth>dialog.clientWidth+1)throw Error('Dialog layout');
  const value=q=>dialog.querySelector(q)?.textContent??null;
  if(doc.activeElement!==dialog.querySelector('.match-close')||!value('#match-title'))throw Error('Dialog focus');
  if(!value('.match-eyebrow')?.startsWith(color==='w'?'White':'Black')||
     (d.first!==null&&!value('.match-counts')?.startsWith(d.first+' of '+d.total+' matched'))||
     value('.match-account')!==String(d.account??'Missing')||
     value('.match-estimate')!==(d.estimate===null?null:'≈ '+d.estimate)||
     value('.match-note')!==d.note||Boolean(value('.match-fallback'))!==Boolean(d.fallback))
    throw Error('Inconsistent explanation');
  dialog.querySelector('.match-close').click();
  await new Promise(ok=>dialog.addEventListener('close',ok,{once:true}));
  if(doc.activeElement!==button||win.__batch()!==initial)throw Error('Focus or batch changed');
  return d;
}
