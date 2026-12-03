// Month-by-month activity and playing streaks for the season chapter.
import {fmt} from '../deck.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pct = (part, whole) => whole ? Math.round(1000 * part / whole) / 10 : null;
const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const monthKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
const monthShort = key => MONTHS[Number(key.split('-')[1]) - 1] || key;

/**
 * The season a shared link carries (seasonStats' result, counted when the link was made),
 * rebuilt from its numbers and month keys only: a link is untrusted data. Null when it is
 * missing or does not hold together.
 */
export function sharedSeason(raw) {
  const count = v => Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v), 1e7) : 0;
  const month = m => {
    if (!m || typeof m.key !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(m.key)) return null;
    const games = count(m.games), w = Math.min(count(m.w), games), d = Math.min(count(m.d), games - w), l = Math.min(count(m.l), games - w - d);
    return {key: m.key, games, w, d, l, label: monthShort(m.key), winRate: pct(w, games), score: pct(w + d / 2, games)};
  };
  if (!raw || !Array.isArray(raw.months) || raw.months.length > 1200) return null;
  const months = raw.months.map(month);
  if (months.some(m => !m)) return null;
  const played = months.filter(m => m.games);
  if (!played.length) return null;
  const busiest = months.find(m => m.key === raw.busiest?.key && m.games) || played.reduce((a, b) => b.games > a.games ? b : a);
  const bestMonth = months.find(m => m.key === raw.bestMonth?.key && m.games) || null;
  const day = key => typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key);
  const s = raw.dayStreak, dayStreak = s && day(s.from) && day(s.to) && count(s.length) ? {length: count(s.length), from: s.from, to: s.to} : null;
  const activeDays = count(raw.activeDays), total = played.reduce((sum, m) => sum + m.games, 0);
  return {months, activeDays, dayStreak, busiest, bestMonth, perActiveDay: activeDays ? total / activeDays : null, maxDay: count(raw.maxDay)};
}

/** Months (gaps filled), days with games, the longest run of consecutive playing days. */
export function seasonStats(rows, {from = null, to = null} = {}) {
  const sorted = rows.filter(r => r.t).sort((a, b) => a.t - b.t);
  if (!sorted.length) return null;
  const months = new Map(), days = new Map();
  for (const row of sorted) {
    const d = new Date(row.t * 1000), mk = monthKey(d), dk = dayKey(d);
    if (!months.has(mk)) months.set(mk, {key: mk, games: 0, w: 0, d: 0, l: 0});
    const m = months.get(mk); m.games++; m[row.res]++;
    if (!days.has(dk)) days.set(dk, {key: dk, games: 0, w: 0, d: 0, l: 0});
    const day = days.get(dk); day.games++; day[row.res]++;
  }
  // Fill empty months between the first and the last so the chart keeps time honest.
  // The chart covers the whole chosen period when its bounds are known, not just the months with games.
  const first = new Date((from > 0 ? Math.min(from + 43200, sorted[0].t) : sorted[0].t) * 1000), last = new Date((to ? Math.max(to, sorted.at(-1).t) : sorted.at(-1).t) * 1000), list = [];
  for (let y = first.getFullYear(), m = first.getMonth(); y < last.getFullYear() || (y === last.getFullYear() && m <= last.getMonth()); m === 11 ? (y++, m = 0) : m++) {
    const key = y + '-' + String(m + 1).padStart(2, '0');
    const entry = months.get(key) || {key, games: 0, w: 0, d: 0, l: 0};
    list.push({...entry, label: MONTHS[m], winRate: pct(entry.w, entry.games), score: pct(entry.w + entry.d / 2, entry.games)});
  }
  let run = null, best = null, prev = null;
  for (const k of [...days.keys()].sort()) {
    const d = new Date(k + 'T12:00:00');
    if (prev && Math.round((d - prev) / 86400000) === 1) { run.length++; run.to = k; } else run = {length: 1, from: k, to: k};
    if (!best || run.length > best.length) best = {...run};
    prev = d;
  }
  const played = list.filter(m => m.games);
  const busiest = played.reduce((a, b) => b.games > a.games ? b : a, played[0]);
  const eligible = played.filter(m => m.games >= 10);
  const bestMonth = eligible.length > 1 ? eligible.reduce((a, b) => b.score > a.score ? b : a) : null;
  return {months: list, activeDays: days.size, dayStreak: best, busiest, bestMonth,
    perActiveDay: days.size ? sorted.length / days.size : null, maxDay: Math.max(...[...days.values()].map(d => d.games))};
}

const dateLabel = key => new Date(key + 'T12:00:00').toLocaleDateString('en-US', {day: 'numeric', month: 'short'});
const UNIT_TITLES = {month: 'Month by month', quarter: 'Quarter by quarter', year: 'Year by year'};
/**
 * The month-by-month chapter, shown after "Your games in numbers". Its headline and
 * best-period fact use the chart's own columns: months, or quarters or years when the
 * period is long enough to be grouped, so "December" never sits over a chart of years.
 */
export function seasonSlide(season) {
  if (!season || season.months.filter(m => m.games).length < 2) return null;
  const {dayStreak} = season;
  const {unit, groups} = seasonGroups(season.months), columns = groups.map(columnOf);
  const played = groups.filter(g => g.games);
  const busiest = unit === 'month' ? groups.find(g => g.key === season.busiest?.key && g.games) || played.reduce((a, b) => b.games > a.games ? b : a)
    : played.reduce((a, b) => b.games > a.games ? b : a);
  const eligible = played.filter(g => g.games >= 10);
  const best = unit === 'month' ? groups.find(g => g.key === season.bestMonth?.key && g.games) || null
    : eligible.length > 1 ? eligible.reduce((a, b) => b.score > a.score ? b : a) : null;
  const heading = unit === 'month' ? fmt.month(busiest.key).split(' ')[0] : busiest.name;
  return {id: 'season', eyebrow: UNIT_TITLES[unit], title: `${heading} was your busiest ${unit}`,
    busiest: {unit, name: heading, games: busiest.games},
    stats: [dayStreak && dayStreak.length > 1 ? {label: 'Active days in a row', value: String(dayStreak.length), sub: `${dateLabel(dayStreak.from)} – ${dateLabel(dayStreak.to)}`} : null,
      {label: 'Active days', value: fmt.int(season.activeDays), sub: `${season.perActiveDay.toFixed(1)} games per day`},
      best ? {label: `Best ${unit}`, value: unit === 'month' ? monthShort(best.key) : best.label, sub: `${fmt.pct(best.winRate)} win rate, ${best.games} games`} : null,
      {label: 'Most games in one day', value: fmt.int(season.maxDay)}].filter(Boolean),
    bullets: [], season,
    board: {kind: 'blank', me: 'w', scene: {type: 'columns', columns, compactLabels: true, floor: true}, caption: ''}};
}
/**
 * Every month of the chosen period, grouped as the chart shows it. Up to sixteen months
 * show one column each; longer periods are grouped by quarter, and very long ones by year.
 */
export function seasonGroups(months) {
  const unit = months.length <= 16 ? 'month' : months.length <= 48 ? 'quarter' : 'year';
  const groups = [];
  for (const m of months) {
    const [y, mo] = m.key.split('-').map(Number), q = Math.floor((mo - 1) / 3) + 1;
    const key = unit === 'month' ? m.key : unit === 'quarter' ? `${y}-Q${q}` : String(y);
    let g = groups.at(-1);
    if (!g || g.key !== key) groups.push(g = {key, games: 0, w: 0, d: 0, l: 0,
      label: unit === 'month' ? m.label : unit === 'quarter' ? `Q${q} '${String(y).slice(2)}` : String(y),
      name: unit === 'month' ? fmt.month(m.key) : unit === 'quarter' ? `Q${q} ${y}` : String(y)});
    g.games += m.games; g.w += m.w; g.d += m.d; g.l += m.l;
  }
  for (const g of groups) { g.winRate = pct(g.w, g.games); g.score = pct(g.w + g.d / 2, g.games); }
  return {unit, groups};
}
const columnOf = g => ({value: g.games, label: g.label, tone: g.games ? g.score : null,
  detail: `${g.name}: ${fmt.plural(g.games, 'game')}${g.games ? `, ${fmt.pct(g.winRate)} win rate` : ''}`});
/** The chart columns of `months` (see seasonGroups). */
export const seasonColumns = months => seasonGroups(months).groups.map(columnOf);
