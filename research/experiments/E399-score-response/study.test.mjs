import test from 'node:test';
import assert from 'node:assert/strict';
import {families,protection,reference,lower,sortedCheck,forecast,compute,optimistic} from './response.mjs';
const row=(S,H,y)=>({S,H,y,start:y,B:[900,950,1000]});
test('protection covers raw lows and half-up ties, including the grid endpoints',()=>{
  assert.equal(protection(row(980.5,700,990)),980.5);
  assert.equal(protection(row(980,700,980)),980);
  assert.equal(protection(row(1024,700,975)),975);
  assert.equal(protection(row(1025,700,975)),-Infinity);
  assert.equal(protection(row(5300,700,4990)),4975);
  assert.equal(protection(row(24,700,20)),-Infinity);
});
test('only ordered histories constrain the result, with or without a maximum slope',()=>{
  const r=reference([row(1000,700,1050)]);
  assert.equal(lower(r,1200,699,.5,1),-Infinity);
  assert.equal(lower(r,1200,700,.5,1),1100);
  assert.equal(lower(r,1200,701,0,1),1000);
  assert.equal(lower(r,900,700,0,1),900);
  assert.equal(lower(r,900,700,0,Infinity),-Infinity);
  assert.equal(lower(r,1000,700,0,Infinity),1000);
});
test('holding out one player retains ties and does not change the supplement references',()=>{
  const p=row(1000,700,1120),q=row(1500,650,800);
  const a=compute([p,q],[p],'responsive');
  assert.equal(a.general[0].cap,850);
  assert.equal(a.general[0].full,1000);
  assert.equal(a.supplement[0].cap,1000);
  assert.equal(compute([p,p,q],[],'responsive').general[0].cap,1000);
  assert.equal(forecast(900,undefined,[],100,'responsive'),900);
  assert.equal(forecast(900,700,[],0,'responsive'),900);
  assert.equal(forecast(900,700,[],1,'responsive',0),900);
  assert.equal(forecast(900,700,[],1,'responsive'),800);
});
test('fixed reference predictions obey both slope bounds and history order',()=>{
  const rows=Array.from({length:31},(_,i)=>row(700+((43*i)%301),600+((97*i)%435),800+((i*71)%195)));
  const ref=reference(rows);
  for(const [k,[a,b]] of Object.entries(families))for(const skip of [-1,0,4,10,19,30]){
    const filtered=reference(rows.filter((_,i)=>i!==skip));
    const t=(s,h)=>forecast(s,h,ref,rows.length,k,skip);
    for(let s=650;s<1100;s+=11)for(let h=575;h<=1100;h+=17){
      const x=t(s,h),delta=t(s+1,h)-x;
      assert(x<=s&&delta>=a&&delta<=b&&t(s,h+1)>=x);
      assert.equal(x,forecast(s,h,filtered,rows.length-Number(skip>=0),k));
      assert.equal(lower(ref,s,h,a,b,skip),sortedCheck(ref,s,h,a,b,skip));
    }
  }
});
test('exhaustive discrete feasible surfaces respect the bound on six queries',()=>{
  const rows=[row(100,50,100),row(102,51,100)];
  const ref=reference(rows);
  const coords=[0,1].flatMap(i=>[100,101,102].map(s=>[s,50+i]));
  for(const [a,b] of Object.values(families)){
    let n=0;
    function check(v){
      const i=v.length;
      if(i===6){
        n++;
        coords.forEach(([s,h],j)=>assert(v[j]>=lower(ref,s,h,a,b)));
        return;
      }
      const [s,h]=coords[i];
      for(let x=99;x<=s;x+=.5){
        if(i>=3&&x<v[i-3])continue;
        if(i%3&&(x-v[i-1]<a||x-v[i-1]>b))continue;
        if(rows.some(r=>s===r.S&&h===r.H&&x<protection(r)))continue;
        check([...v,x]);
      }
    }
    check([]);assert(n>0);
  }
});
test('optimistic gains account for rounding and cannot repair a low starting score',()=>{
  const v=[{S:1100,y:965,floor:1025},{S:930,y:965,floor:-Infinity}];
  assert.deepEqual(optimistic(v,'floor',true),{gain:25,movable:2});
  assert.deepEqual(optimistic(v,'floor',false),{gain:37.5,movable:2});
});
