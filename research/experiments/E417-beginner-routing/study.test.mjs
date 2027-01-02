import test from 'node:test';
import assert from 'node:assert/strict';
import {qualify,route,audit,ceilings,report} from './route.mjs';
import {band,metrics} from '../E415-direction-costs/direction.mjs';
import {each,groups} from '../E386-order-scale/order.mjs';

const r={B:1250,H:974,plain:1100,pace:1050,y:800};
test('displayed 1000 boundary, strict agreement and independence from true rating',()=>{
  assert(qualify(r,'pace'));
  assert(!qualify({...r,H:975},'pace'));
  assert(!qualify({...r,pace:r.B},'pace'));
  assert(qualify({...r,pace:1400},'plain'));
  assert(!qualify({...r,plain:r.B},'plain'));
  assert.equal(route({...r,y:2200},'pace','hybrid'),974);
});

test('both fallbacks, switching up and switching down',()=>{
  const a={...r,H:1000};
  assert.equal(route(a,'plain','restricted'),1250);
  assert.equal(route(a,'plain','hybrid'),1100);
  const x=audit([r,{...r,pace:810}],'pace','hybrid',true);
  assert.equal(x.down,1);assert.equal(x.up,1);
  assert.equal(x.qualify,2);
  assert.equal(audit([a],'plain','restricted',true).changed,0);
});

test('making a low estimate lower still counts when it was already cut',()=>{
  const a=audit([{...r,y:1300}],'pace','hybrid',true);
  assert.equal(a.introduced,0);
  assert.equal(a.further,1);
  assert.equal(a.additionalDecrease,1);
  const b=audit([{...r,y:1300,pace:1249}],'pace','hybrid',true);
  assert.equal(b.introduced,1);
});

test('agreement narrows the available envelope without using the target',()=>{
  const limits=ceilings([{...r,pace:1300}],true,240);
  assert(limits.plain.gain>limits.pace.gain);
  assert.equal(limits.any.gain,limits.plain.gain);
  assert.equal(limits.pace.minimumOutside,1);
});

test('bootstrap and exact totals agree and flag sparse bands',()=>{
  const rows=[650,900,1200,1550,1900,2100].flatMap(y=>[{...r,y},{...r,y,H:1250}]);
  const prior=each(['grid','raw'],s=>({groups:each(Object.keys(groups),g=>{
    const a=rows.filter(v=>groups[g].includes(band(v.y)));
    return {n:a.length,required:30,changes:each(['plain','pace'],key=>({full:metrics(a,key,'full',s==='grid')}))};
  })}));
  const v=report(rows,prior);
  assert.equal(v.sparse.length,6);
  assert.equal(v.checks.pace.hybrid.grid.pass,false);
  assert.equal(v.groups.general.grid.scores.pace.restricted.qualify,6);
});
