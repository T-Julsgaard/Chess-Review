import test from 'node:test';
import assert from 'node:assert/strict';
import {fit,features,infer,correct,targets} from './direction.mjs';
import {balance} from './balance.mjs';
import {lookup} from '../E290-beginner-peers/peers.mjs';

test('fixed-action learners recover opposite error directions on synthetic inputs',()=>{
  const rows=Array.from({length:200},(_,i)=>{
    const novice=i%2===0;
    return {role:'train',board:novice?800:1450,risk:novice?.8:.1,y:novice?800:1250,
      style:{value:novice?900:1350},habits:{},sf19:{plain:1050,base:1100,
        prior:1020,stats:new Proxy({},{get:()=>.1})}};
  });
  for(const kind of ['tree','smooth']){
    const model=fit(rows,'sf19',kind);
    for(const r of rows.slice(0,2)){
      const v=infer(model,features(r,'sf19'));
      assert(v.every((x,j)=>Math.sign(x)===Math.sign(targets(1050-r.y)[j])));
      const {hidden,value}=correct(r.sf19,v,{threshold:0,scale:1,raise:1,limit:1500});
      assert(Math.abs(hidden-r.y)<Math.abs(1050-r.y)&&value-hidden===50);
    }
  }
});
test('unweighted benchmark reproduces old peer mix with support ties and transition',()=>{
  const peers=Array.from({length:500},(_,i)=>({old:i<300,quality:-(i%6)/10,
    rating:i<300?700+2*i:500+i,gap:i%50-25}));
  const control=lookup({original:300,rows:peers.map(p=>({rating:p.rating,sf18:p.quality}))},'sf18');
  for(const y of [500,800,900,930,999,1000,1800]){
    const a=balance(peers,y)(-.3),b=control(y,-.3).expanded;
    for(const k of ['rank','crps','effective'])assert(Math.abs(a[0][k]-b[k])<1e-8);
    if(y>=1000)assert(a.every(x=>x.crps===b.crps&&x.rank===b.rank));
  }
});
