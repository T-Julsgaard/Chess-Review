import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {budget} from '../E483-deeper-material/deeper.mjs';
import {clean,gain,inspect} from '../E289-beginner-validation/tactics.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';

export const eligible=g=>['free','split'].includes(g.type)&&!g.events.some(w=>w.immediate);
function exposure(b,m){
  b._makeMove(m);
  try{return b._moves().some(reply=>clean(b,reply,gain(m)));}
  finally{b._undoMove();}
}

export function locate(Chess,line,color){
  const b=new Chess(),hits=[],plies=[];
  for(const [ply,u] of line.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===u);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      if(exposure(b,m)){
        const avoidable=moves.some(r=>r!==m&&!exposure(b,r));
        assert.equal(avoidable,inspect(b,moves,m).drop);
        if(avoidable)hits.push(plies.length);
      }
      plies.push(ply);
    }
    b._makeMove(m);
  }
  return {n:plies.length,hits,plies};
}

export async function validateProofs(queries,results,configs,Chess){
  assert.equal(queries.length,results.length);
  const builds={sf19:'engine/stockfish-19-lite-single.js',sf18:'engine/stockfish-nnue.js'};
  for(const [name,path] of Object.entries(builds)){
    const config=await engineConfig(path,budget);
    assert.deepEqual(configs[name],config);
    for(const [i,{history,played,fen}] of queries.entries()){
      const proof=results[i][name];
      for(const [k,v] of proof.entries()){
        assert.equal(v.key,digest([config.majorVersion,history,k?played:null,budget]));
        assert.match(v.pv,/^[0-9a-f]{64}$/);
        assert(Number.isSafeInteger(v.nodes)&&v.nodes>0&&Number.isSafeInteger(v.depth)&&v.depth>0);
        assert.equal(typeof v.recovered,'boolean');
      }
      verifyLegal(new Chess(fen),proof.map(v=>decode(v.packed)),played);
    }
  }
}

export async function collect(Chess,rows,parent,data,verifyArtifact){
  const root='research/datasets/D025-population-histories';
  const manifest=await read(root+'/manifest.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const keys=[],masks=[];
  let pos=0;
  for(const role of ['fit','cal']){
    const path=root+'/'+role+'.json.gz',entry=manifest.files[role];
    assert.equal(parent.artifacts[path],entry.sha256);
    const games=JSON.parse(verifyArtifact(await readFile(path),entry,path));
    assert.equal(games.length,entry.games);
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3);
      validate(triple);
      const sample=role==='cal'?'cal':triple[0].sample==='general'?'general':'supplement';
      const y=rating(triple[0]),p=y<1800?rows[pos++]:null;
      if(p){
        assert.equal(p.sample,sample);
        assert.equal(p.pool,sample==='general'?parseInt(hash('E443:'+triple[0].focal).slice(0,8),16)%5:5);
      }
      for(const [j,g] of triple.entries()){

        keys.push(hash(json(g)));
        assert.equal(g.role,role);
        if(!p)continue;
        const t=p.games[j],color=side(g);
        assert.equal(p.band,['below','lower','midLow','midHigh'][band(y)]);
        assert.equal(t.risk.n,g.decisionCounts[color]);
        assert.equal(t.events.length,t.risk.n);
        assert.equal(t.events.filter(w=>w.realized).length,t.risk.realized);
        if(!eligible(t)){masks.push(null);continue;}
        const {n,hits,plies}=locate(Chess,g.moves,color);
        assert.equal(t.risk.n,n);
        assert(hits.length<=t.risk.adverse);
        for(const [k,w] of t.events.entries()){
          w.exposed=hits.includes(k);
          if(!w.realized)continue;
          assert(w.exposed);
          // Audit join only, after the entire exposure scan.
          const ply=plies[k];
          w.binding=digest([g.moves.slice(0,ply),g.moves[ply],g.moves[ply+1]]);
        }
        masks.push(hits);
      }
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(keys.length,38286);
  assert.equal(pos,rows.length);assert.equal(masks.length,3*pos);
  return masks;
}
