import test from 'node:test';
import assert from 'node:assert/strict';
import {migration,report,bands} from './metrics.mjs';
import {display,summary} from '../E310-engine-switch/metrics.mjs';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {check,command} from './proof.mjs';

function row(a,b,c,rating=1000,id=1) {
  return {id,rating,role:'validation',c18:display(a),c19:display(b),rms:display(c),
    a18:80,a19:86,bridge:display(b),p18:true,p19:true,
    m18:display(a),m19:display(b),direct:display(c),m18Raw:a,m19Raw:b,directRaw:c};
}
test('count amplified, reversed, introduced and removed large differences by side',()=>{
  const rows=[row(1000,1300,1450),row(1000,1300,700),row(1000,1100,1300),
    row(1000,700,1100),row(1000,1150,1150)];
  const m=migration(rows,true);
  assert.deepEqual(m.large,{both:2,newOnly:1,resolved:1,neither:1,reversed:1});
  assert.equal(m.games,1);
  assert.deepEqual([m.closer,m.equalDistance,m.farther],[1,2,2]);
  assert.deepEqual(m.matches,[5,0,0]);
  assert(!('errors' in m.combined));
});
test('ties to literal account and further cuts differ on raw and grid scales',()=>{
  const m=migration([row(1001,925,900),row(960,950,960),row(1000,1000,950)]);
  assert.deepEqual(m.further,{both:1,newOnly:1,resolved:0,neither:1});
  assert.deepEqual(m.combined.errors,{before:50/3,after:200/3,helped:0,sameError:1,harmed:2,
    harm100:1,lowOrTied:3,further:2,totalFurther:150});
  assert.equal(m.combined.raw.further,1);
  assert.equal(m.combined.raw.harm100,0);
  assert.equal(m.combined.raw.totalFurther,50);
  assert.equal(migration([row(1000,1100,950,980)]).combined.errors.further,0);
});
test('sparse groups, unsupported peers and depth membership remain separate',()=>{
  const rows=[row(800,900,1100,800),row(850,900,900,799),row(2000,2350,1900,2500)];
  rows[1].rms=null;
  const d=rows.slice(0,2);
  const prior={};
  for(const role of ['train','validation','pooled']){
    prior[role]={};
    for(const [k,[lo,hi]] of Object.entries(bands)){
      const matches=r=>r.rating>=lo&&r.rating<hi&&role!=='train';
      prior[role][k]=summary(d.filter(matches),rows.filter(matches));
    }
  }
  const r=report(d,rows,prior);
  assert.equal(r.pooled.from800.peer.sides,1);
  assert.equal(r.pooled.under800.peer.sides,0);
  assert.equal(r.pooled.under800.movesDepth.sides,1);
  assert.equal(r.train.all.movesAll.combined.errors.after,null);
  assert.equal(r.pooled.all.movesAll.sides,3);
  assert.equal(r.pooled.all.movesDepth.sides,2);
  prior.validation.all.current.ge300++;
  assert.throws(()=>report(d,rows,prior));
});
test('nonfinite raw and non-grid visible estimates cannot silently enter the impact counts',()=>{
  const r=row(750,900,950);r.m18Raw=NaN;
  assert.throws(()=>migration([r]));
  r.c19=925;
  assert.throws(()=>migration([r],true));
});
test('stage proof rejects held-out roles, changed bytes and wrong revision',()=>{
  const ref='d'.repeat(40),receipt=json({purpose:'train'}),results=json({ok:true});
  const inputs=Object.fromEntries(['depth18','nodes18','nodes19'].flatMap(n=>
    ['train','validation'].map(role=>['data/'+n+'-'+role+'.json.gz','a'])));
  const run={inputs,revision:ref,stage:'main',task:'train',command:command('main',ref),
    receipt:hash(receipt),result:hash(results),projections:hash('synthetic')};
  const data={receipt,results,run:json(run)};
  assert.equal(check(data,'main',ref).task,'train');
  assert.throws(()=>check({...data,results:'{}'},'main',ref));
  assert.throws(()=>check(data,'main','e'.repeat(40)));
  assert.throws(()=>check({...data,run:json(run).replace('-validation.','-test.')},'main',ref));
});
