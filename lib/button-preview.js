import {gameInsights} from './button-insights.js';

export const BUTTON_PREVIEW_VERSION = 5;

// Retain only the selected facts. The completed review already has paired
// mover-relative scores, timing and verified classifications for both sides.
export function reviewButtonSummary(state) {
  const {positions,headers,acc,gameStats,bests,classif,annotationEvidence,calibrated} = state;
  const losses = new Map(['w','b'].flatMap(side => (calibrated?.[side]?.moves || []).map(m => [m.ply,m.loss*100])));
  const rows = positions.slice(1).map((position,index) => {
    const ply = index+1, root = bests[index], evidence = annotationEvidence?.[ply];
    return {ply, fen:positions[index].fen, color:position.color, san:position.san, to:position.to, captured:position.captured,
      forced:state._forcedCache?.[ply], category:classif[ply], bestmove:root?.bestmove,
      top:root?.bestmove === position.from + position.to + (position.promotion || ''),
      best:evidence?.best, played:evidence?.played, drop:losses.get(ply)};
  });
  const insights = gameInsights(rows,{headers,accuracy:acc,stats:gameStats || {},finalScore:bests[rows.length]?.score});
  return {version:BUTTON_PREVIEW_VERSION,accuracy:{...acc},insights};
}

export function previewGameKey(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (/^(www\.)?chess\.com$/i.test(url.hostname)) {
      const match = url.pathname.match(/\/game\/(?:([a-z][a-z-]*)\/)?(\d{4,})/i);
      if (!match) return null;
      const type = match[1]?.toLowerCase();
      return (type === 'computer' || type === 'coach' ? `chesscom:${type}:` : 'chesscom:') + match[2];
    }
    if (url.hostname === 'lichess.org') {
      const segment = url.pathname.replace(/^\/+/, '').replace(/^game\//, '').split('/')[0];
      if (/^(training|analysis|practice|streamer|tournament|broadcast)$/i.test(segment)) return null;
      return /^(?:[a-z0-9]{8}|[a-z0-9]{12})$/i.test(segment) ? 'lichess:' + segment.slice(0, 8) : null;
    }
  } catch {}
  return null;
}

export function savedButtonSummary(record, payload, key) {
  if (previewGameKey(record?.url || record?.meta?.url) !== key || record.pgn !== payload.pgn) return null;
  const saved = record.buttonSummary;
  const accuracy = [1,2,3,4,BUTTON_PREVIEW_VERSION].includes(saved?.version) ? saved.accuracy
    : record.meSide === 'w' ? {w:record.myAcc,b:record.opAcc}
      : record.meSide === 'b' ? {b:record.myAcc,w:record.opAcc} : null;
  if (!accuracy || !['w','b'].every(side => Number.isFinite(accuracy[side]) && accuracy[side] >= 0 && accuracy[side] <= 100)) return null;
  const summary = {version:BUTTON_PREVIEW_VERSION, key, accuracy, estimated:false};
  if (saved?.version === BUTTON_PREVIEW_VERSION && saved.insights) summary.insights = saved.insights;
  return summary;
}
