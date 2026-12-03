// Playstyle's figures remain in their source form for sharing, sorting and animations.
// Only known calendar values and UI terms inside captions are localized at display time.
export const PLAYSTYLE_PREFIX = 'Playstyle: ';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const monthPattern = MONTHS.map(name => name.length > 3 ? name.slice(0, 3) + '(?:' + name.slice(3) + ')?' : name).join('|');
const calendarPattern = new RegExp(`^(${monthPattern})(?: (\\d{4})| (\\d{1,2})(?:, (\\d{4}))?)?$`);
const formats = new Map();

function formatDate(language, date, options) {
  const key = JSON.stringify([language, options]);
  if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat(language, {calendar: 'gregory', timeZone: 'UTC', ...options}));
  return formats.get(key).format(date);
}

function calendar(value, language, monthLength = 'short') {
  const weekday = DAYS.findIndex(day => value === day || value === day.slice(0, 3));
  if (weekday !== -1) return formatDate(language, Date.UTC(2024, 0, 7 + weekday), {weekday: value.length === 3 ? 'short' : 'long'});
  const range = value.split(' – ');
  if (range.length === 2) return range.map(date => calendar(date, language, monthLength)).join(' – ');
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) return formatDate(language, Date.UTC(+iso[1], +iso[2] - 1, +iso[3]), {month: 'short', day: 'numeric', year: 'numeric'});
  const parts = calendarPattern.exec(value);
  if (!parts) return value;
  const [, name, yearOnly, day, dateYear] = parts;
  const month = MONTHS.findIndex(full => full.startsWith(name));
  return formatDate(language, Date.UTC(+(yearOnly || dateYear || 2024), month, +(day || 1)), {
    month: !day && (yearOnly || name.length > 3) ? 'long' : monthLength,
    ...(day && {day: 'numeric'}),
    ...((yearOnly || dateYear) && {year: 'numeric'}),
  });
}

// Each entry describes which captures belong to the interface. All others can
// contain account names, opening names, moves or other data supplied by a game.
const ARGUMENTS = {
  '{0} was your busiest month': ['month'],
  'You played {0} {1} against {2}: won {3}, lost {4}, drew {5}.': [, 'text'],
  '{0}: {1} {2}, {3} win rate': ['period', , 'text'],
  '{0}: {1} {2}': ['periodOrText', 'number', 'text'],
  'Opponents rated {0}–{1}: {2} {3}. Won {4}, drew {5}, lost {6}.': [, , , 'text'],
  '{0}: {1} {2}. Won {3}, drew {4}, lost {5}.': ['date', , 'text'],
  '{0}: {1} {2} against {3}. Won {4}, drew {5}, lost {6}.': ['date', , 'text'],
  '{0}: no games.': ['date'],
  '{0}: no games against {1}.': ['date'],
  '{0} rating, {1} → {2}': ['class'],
  '{0} in {1}, while you were {2}.': [, 'class'],
  'Peaking at {0} on {1}.': [, 'date'],
  'From {0} to {1}, peaking at {2} on {3}.': [, , , 'date'],
  'Your win against {0} ({1}), {2}': [, , 'date'],
  'Your longest winning streak ran from {0} to {1}.': ['date', 'date'],
  'v. {0}, {1}': [, 'dateOrResult'],
  '{0} points up against {1} and still lost, {2}': [, , 'date'],
  'Against {0} you were {1} points of material down and still won by {2}.': [, , 'result'],
  'Against {0} you were {1} points of material down (about {2}% winning chances by the engine) and still won by {3}.': [, , , 'result'],
  '{0} min on {1}': [, 'date'],
  '{0} player': ['weekday'],
  '{0}% of your games on {1}s': [, 'weekday'],
  '{0}% of your games {1}': [, 'text'],
  '{0}: {1} win rate over {2} {3}.': ['text', , , 'text'],
  '{0} · {1} average': ['date'],
  '{0} · {1} · {2} {3}': ['date', , 'number', 'text'],
  '{0}, {1} points. Hover or use arrow keys to inspect.': ['text'],
  '{0}: no checked games yet.': ['text'],
  '{0}: {1}% of your {2} ({3} {4}).': ['text', , 'text', , 'text'],
  'How your {0} end': ['text'],
  'Your {0} most often {1}: {2}% of them.': ['text', 'text'],
  '{0}, {1}% of all your games': ['text'],
  '{0}: {1} {2} ({3}%)': ['text', 'number', 'text'],
  '{0} of your moves took under {1}': [, 'text'],
  '{0} under {1}': [, 'text'],
  '{0} took under {1}': [, 'text'],
  '{0} took {1} or more': [, 'text'],
  '{0} of your moves took {1} or more': [, 'text'],
  'Across {0}.': ['text'],
  'A mate in one came up in {0}, {1} of your games. {2}': ['text', , 'text'],
  '{0} won': ['percent'],
  '{0} accuracy': ['percent'],
  '{0} moves': ['number'],
  '{0} move': ['number'],
  '{0} second': ['number'],
  '{0} seconds': ['number'],
  '{0} per move': ['text'],
  'Won {0}%, drew {1}%, lost {2}% of {3}': [, , , 'text'],
  'busiest month: {0}': ['text'],
  'busiest quarter: {0}': ['text'],
  'busiest year: {0}': ['text'],
  'Runner-up: {0}, {1}.': [, 'text'],
};

const DATE_TEXT = '.pv-axis-x, .pv-col-label, .pv-bubble-day, .profile-label-left, .pv-fact dd, .pv-fact small, .profile-overview-value, .profile-overview-heat text';

export function localizePlaystyle(source, element, attribute, {language, workspace, workspaceExact}) {
  const argument = (key, index, value) => {
    const kind = ARGUMENTS[key.startsWith(PLAYSTYLE_PREFIX) ? key.slice(PLAYSTYLE_PREFIX.length) : key]?.[index];
    if (kind === 'month') return calendar(value, language, 'long');
    if (kind === 'date') return calendar(value, language);
    if (kind === 'weekday') return DAYS.includes(value) ? calendar(value, language) : null;
    if (kind === 'number') return /^[\d.,]+$/.test(value) ? value : null;
    if (kind === 'percent') return /^[\d.,]+%$/.test(value) ? value : null;
    if (kind === 'period' || kind === 'periodOrText') {
      const weekday = /^([A-Z][a-z]{2})( \d{2}:\d{2}–\d{2}:\d{2})$/.exec(value);
      if (weekday) return calendar(weekday[1], language) + weekday[2];
      return kind === 'periodOrText' ? translate(calendar(value, language)) : calendar(value, language);
    }
    if (kind === 'dateOrResult') return translate(calendar(value, language));
    if (kind === 'result') return translate(value[0].toUpperCase() + value.slice(1));
    if (kind === 'class') {
      const control = /^(.*?)(Bullet|Blitz|Rapid|Classical|Daily)$/i.exec(value);
      if (control) return control[1] + translate(control[2][0].toUpperCase() + control[2].slice(1).toLowerCase());
    }
    if (kind !== 'text') return value;
    const continuation = ' Now find the ones you missed, right here on the board.';
    return value.endsWith(continuation) ? translate(value.slice(0, -continuation.length)) + translate(continuation) : translate(value);
  };
  const translate = value => {
    if (!/[A-Za-z]/.test(value)) return value;
    const core = value.trim(), key = PLAYSTYLE_PREFIX + core;
    const exact = workspaceExact(key) ?? workspaceExact(core);
    if (exact) return value.replace(core, () => exact);
    const rendered = workspace(key, argument);
    if (rendered !== key) return value.replace(/\S[\s\S]*\S|\S/, () => rendered);
    return workspace(value, (key, index, part) => {
      if (['{0} game', '{0} games'].includes(key) && !/^[\d.,]+$/.test(part)) return null;
      return argument(key, index, part);
    });
  };

  if (attribute === 'aria-label' && element.matches('.pv-results, .pv-pie')) {
    return source.split(/(?<=\.) (?=(?:Opponents rated |\d{4}: |[A-Z][a-z]+ \d{4}: |[A-Z][a-z -]+: \d))/)
      .map(part => part.endsWith('.') && /^How your .* end\.$/.test(part) ? translate(part.slice(0, -1)) + '.' : translate(part)).join(' ');
  }
  if (attribute === 'title' && element.matches('.profile-overview-tile')) {
    const names = ['cover', 'twin', 'rival'].includes(element.dataset.chapter);
    return source.split(' · ').map((part, index) => {
      if (index === 1 && names) return part;
      if (index === 1 && element.dataset.chapter === 'season') return calendar(part, language, 'long');
      return translate(part);
    }).join(' · ');
  }
  if (!attribute && element.matches('.pv-story[data-slide="twin"] .pv-story-lead')) {
    const end = source.indexOf('. ');
    if (end > 0) return translate(source.slice(0, end)) + '. ' + translate(source.slice(end + 2));
  }
  if (!attribute && element.matches('.pv-story[data-slide="twin"] .pv-reasons li')) {
    const compared = /^(.*), against about ([\d.]+%?) for players at your rating\.$/.exec(source);
    if (compared) {
      const observation = compared[1] + '.';
      const localized = translate(observation);
      if (localized !== observation) return localized + ' ' + translate(`Typical at your rating: ${compared[2]}.`);
    }
  }
  if (!attribute && element.matches('.profile-overview-detail, .pv-rank-name small, .pv-compare-item small, .profile-head-meta') && source.includes(' · ')) {
    return source.split(' · ').map(translate).join(' · ');
  }
  if (!attribute && element.matches('.pv-line-tag[data-profile-date]')) {
    const date = formatDate(language, Number(element.dataset.profileDate) * 1000, {month: 'short', day: 'numeric', year: 'numeric'});
    const [, ...parts] = source.split(' · ');
    return [date, ...parts.map(translate)].join(' · ');
  }
  const value = translate(source);
  if (value !== source) return value;
  if (!attribute && element.matches(DATE_TEXT)) {
    const date = calendar(source.trim(), language);
    if (date !== source.trim()) return date;
  }
  return source;
}
