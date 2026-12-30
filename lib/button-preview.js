// Small, versioned summaries only. Full-review evidence and settings stay separate.
export const BUTTON_PREVIEW_VERSION = 2;
const positives = ['brilliant','great','best'];
const negatives = ['blunder','miss'];

export function reviewButtonSummary(accuracy, positions, classifications) {
  const counts = {w:{},b:{}};
  for (let i = 1; i < positions.length; i++) {
    const category = classifications[i], side = counts[positions[i].color];
    if (positives.includes(category) || negatives.includes(category)) side[category] = (side[category] || 0) + 1;
  }
  return {version:BUTTON_PREVIEW_VERSION, accuracy:{...accuracy}, counts};
}

// Keep a slot for a learning opportunity even when all three positive grades occur.
export function highlightCategories(counts, estimated) {
  const present = key => Number.isInteger(counts?.[key]) && counts[key] > 0 && counts[key] <= 1024;
  const good = (estimated ? ['best'] : positives).filter(present);
  const errors = negatives.filter(present);
  return [...good.slice(0,errors.length ? 2 : 3), ...errors].slice(0,3);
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
  const accuracy = [1,BUTTON_PREVIEW_VERSION].includes(saved?.version) ? saved.accuracy
    : record.meSide === 'w' ? {w:record.myAcc,b:record.opAcc}
      : record.meSide === 'b' ? {b:record.myAcc,w:record.opAcc} : null;
  if (!accuracy || !['w','b'].every(side => Number.isFinite(accuracy[side]) && accuracy[side] >= 0 && accuracy[side] <= 100)) return null;
  const summary = {version:BUTTON_PREVIEW_VERSION, key, accuracy, estimated:false};
  if (saved?.version === BUTTON_PREVIEW_VERSION && saved.counts) summary.counts = saved.counts;
  return summary;
}
