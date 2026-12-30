// Small, versioned summaries only. Full-review evidence and settings stay separate.
export const BUTTON_PREVIEW_VERSION = 3;
// Display in review order. Ranking is separate so a narrow button can keep
// the most informative subset without shuffling the remaining columns.
const priority = {brilliant:14,great:9,best:6,excellent:4,good:1,inacc:3,mistake:6,miss:7,blunder:12};
const categories = Object.keys(priority);

export function addHighlight(counts, totals, category, grade) {
  if (!Object.hasOwn(priority,category)) return;
  counts[category] = (counts[category] || 0) + 1;
  if (Number.isFinite(grade)) totals[category] = (totals[category] || 0) + Math.round(grade * 10);
}

export function reviewButtonSummary(accuracy, positions, classifications, grades) {
  const counts = {w:{},b:{}}, totals = {w:{},b:{}};
  for (let i = 1; i < positions.length; i++) {
    const side = positions[i].color;
    addHighlight(counts[side],totals[side],classifications[i],grades[i]);
  }
  return {version:BUTTON_PREVIEW_VERSION, accuracy:{...accuracy}, counts, totals};
}

export function highlightCategories(counts, estimated, legacy = false) {
  const present = categories.filter(key => Number.isInteger(counts?.[key]) && counts[key] > 0 && counts[key] <= 1024
    && !(estimated && ['brilliant','great'].includes(key)));
  // Reward frequency with diminishing returns. Even a single blunder or
  // brilliant move should survive a long game with many ordinary moves.
  const score = key => priority[key] + Math.min(4,Math.log2(counts[key]));
  const ranked = present.sort((a,b) => score(b) - score(a));
  const positive = ranked.find(key => ['brilliant','great','best','excellent','good'].includes(key));
  const error = ranked.find(key => ['blunder','miss','mistake','inacc'].includes(key));
  const picks = [...new Set([positive,error,...ranked].filter(Boolean))].slice(0,5);
  // Only fill empty slots with categories this version actually counted.
  for (const key of legacy ? ['best','blunder','miss'] : ['best','mistake','blunder']) {
    if (picks.length < 3 && !picks.includes(key)) picks.push(key);
  }
  return categories.filter(key => picks.includes(key)).map(key => ({key,rank:picks.indexOf(key)+1}));
}
export function previewGameKey(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (/^(www\.)?chess\.com$/i.test(url.hostname)) {
      const match = url.pathname.match(/\/game\/(?:([a-z][a-z-]*)\/)?(\d{4,})/i);
      if (!match) return null;
      return (match[1]?.toLowerCase() === 'computer' ? 'chesscom:computer:' : 'chesscom:') + match[2];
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
  const accuracy = [1,2,BUTTON_PREVIEW_VERSION].includes(saved?.version) ? saved.accuracy
    : record.meSide === 'w' ? {w:record.myAcc,b:record.opAcc}
      : record.meSide === 'b' ? {b:record.myAcc,w:record.opAcc} : null;
  if (!accuracy || !['w','b'].every(side => Number.isFinite(accuracy[side]) && accuracy[side] >= 0 && accuracy[side] <= 100)) return null;
  const summary = {version:BUTTON_PREVIEW_VERSION, key, accuracy, estimated:false};
  if (saved?.version === BUTTON_PREVIEW_VERSION && saved.counts) {
    summary.counts = saved.counts;
    summary.totals = saved.totals;
  } else if (saved?.version === 2 && saved.counts) {
    summary.counts = saved.counts;
    summary.legacy = true;
  }
  return summary;
}
