import assert from 'node:assert/strict';
import {contextPeers} from '../../../lib/public-scoring.js';
import {readFileSync} from 'node:fs';

const calibration=JSON.parse(readFileSync('data/calibration.json','utf8'));
export function display(raw){
  return raw==null?null:50*Math.round(Math.max(0,Math.min(5000,raw))/50);
}
export function displayed(s){
  if(s.text==='—')return null;
  const parsed=/^≈\s*(\d+)(?: elo)?$/i.exec(s.text);
  return parsed?Number(parsed[1]):NaN;
}
export function inspect(rows,stage){
  const failures=[],matches=[];
  for(const build of ['sf19lite','nnue']){
    const group=rows.filter(x=>x.build===build);
    assert.equal(group.length,stage==='pilot'?5:17);
    const cases=Object.fromEntries(group.map(x=>[x.name,x.t[x.side]]));
    assert.equal(Object.keys(cases).length,group.length);
    const require=(ok,label)=>{if(!ok)failures.push(build+' '+label)};
    const model=(build==='nnue'?calibration.context:calibration.context.sf19).model;
    for(const {t,side,header,name,mode} of group){
      for(const color of ['w','b']){
        const label=name+' '+color+' ',s=t[color],expected=header==='sheet'?null:color===side?header:3200;
        require(s.recorded===expected,label+'input');
        require(s.raw===null||Number.isFinite(s.raw),label+'finite');
        require(display(s.raw)===displayed(s),label+'display');
        require(s.method===s.tag&&(!s.method||s.described),label+'method label');
        const context=mode==='context'&&contextPeers(expected,model)?.supported&&s.decisions>0;
        if(context)require(s.method==='context'&&s.raw!==null,label+'context');
        else if(s.decisions>=10)require(s.method==='moves'&&s.raw!==null,label+'fallback or moves');
        else require(s.raw===null,label+'short');
        if(s.raw!==null&&s.recorded===displayed(s))matches.push(build+' '+name+' '+color);
      }
    }
    function same(a,b){
      const x=cases[a],y=cases[b];
      require(x.method===y.method&&displayed(x)===displayed(y),a+' vs '+b);
    }
    same('rated','reload');same('rated','switch-context');
    if(stage==='pilot')continue;
    for(const name of ['sheet','missing','independentHigh','switch-moves']){
      same('independent',name);
      require(Math.abs(cases.independent.raw-cases[name].raw)<1e-8,name+' raw invariance');
    }
    for(const [a,b] of [['rated','loss-context'],['independent','loss-moves']]){
      require(Number.isFinite(displayed(cases[b]))&&displayed(cases[a])>displayed(cases[b]),a+' vs loss');
    }
  }
  return {failures,matches};
}
