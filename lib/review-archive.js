import {monthStart, playerArchive} from './review-archive-source.js';
import {ProfileAccountNotFoundError} from './profile/sources.js';
import {IDENTITY_KEY, knownAccounts} from './identity.js';
import {inferredPlayer, PLAYER_HISTORY_KEY} from './player-history.js';

const sites = {chesscom: 'Chess.com', lichess: 'Lichess'};
const format = options => new Intl.DateTimeFormat(undefined, {...options, timeZone: 'UTC'});
const monthLabel = format({month: 'long', year: 'numeric'});
const dayLabel = format({weekday: 'short', month: 'short', day: 'numeric'});
const clockLabel = format({hour: 'numeric', minute: '2-digit'});

/** Usernames searched here, newest first, per site; they come back as suggestions, never pre-filled. */
export const ARCHIVE_ACCOUNTS_KEY = 'archiveAccounts:v1';
const RECENT_LIMIT = 6;
const cleanNames = names => Array.isArray(names) ? names.filter(name => typeof name === 'string' && /^[\w-]{2,30}$/.test(name)).slice(0, RECENT_LIMIT) : [];

/**
 * The user's own account on a site, only when the identity layers are sure (docs/IDENTITY.md):
 * the one account seen signed in there, or the player who recurs across reviewed games. Several
 * remembered sign-ins are ambiguous unless the game history picks one of them. Earlier searches
 * and the Playstyle account are never used: they may be someone else.
 */
export function ownAccount(store, site, now = Date.now()) {
  const signedIn = knownAccounts(store, site, now), learned = inferredPlayer(store, site);
  if (signedIn.length === 1) return signedIn[0];
  if (!signedIn.length) return learned;
  return signedIn.find(name => name.toLowerCase() === learned.toLowerCase()) || '';
}

export function createReviewArchive({ui, el, icon, openGame, renderControls, settings, storage}) {
  const doc = ui.movesBody.ownerDocument;
  let site = settings.profileSite === 'lichess' ? 'lichess' : 'chesscom';
  // The box starts with the user's own account when we are sure of it, otherwise empty; what was
  // typed is kept only while this page is open.
  const drafts = {chesscom: '', lichess: ''};
  const typed = new Set();
  let sitePicked = false;
  const recent = {chesscom: [], lichess: []};
  void (async () => {
    try {
      const saved = (await storage?.get(ARCHIVE_ACCOUNTS_KEY))?.[ARCHIVE_ACCOUNTS_KEY] || {};
      for (const key of Object.keys(sites)) recent[key] = [...new Set([...recent[key], ...cleanNames(saved[key])])].slice(0, RECENT_LIMIT);
    } catch { /* suggestions are optional */ }
  })();
  void (async () => {
    let own;
    try {
      const store = await storage?.get([IDENTITY_KEY, PLAYER_HISTORY_KEY, 'library']) || {};
      own = Object.fromEntries(Object.keys(sites).map(key => [key, ownAccount(store, key)]));
    } catch { return; /* the box just starts empty */ }
    // Whatever the user typed or chose meanwhile stays.
    for (const key of Object.keys(sites)) if (own[key] && !typed.has(key)) drafts[key] = own[key];
    // Never picked a site: open on the one where we know the user.
    if (!settings.profileSite && !sitePicked && !typed.size && !own.chesscom && own.lichess) chooseSite('lichess');
    else if (!typed.has(site) && drafts[site] && !input.value) input.value = drafts[site];
  })();
  async function remember(key, name) {
    const listed = names => [name, ...names.filter(other => other.toLowerCase() !== name.toLowerCase())].slice(0, RECENT_LIMIT);
    recent[key] = listed(recent[key]);
    try {
      const saved = (await storage?.get(ARCHIVE_ACCOUNTS_KEY))?.[ARCHIVE_ACCOUNTS_KEY] || {};
      await storage?.set({[ARCHIVE_ACCOUNTS_KEY]: {...saved, [key]: listed(cleanNames(saved[key]))}});
    } catch { /* suggestions are optional */ }
  }
  // Earlier searches first, then the account the Playstyle section last used.
  function known() {
    const seen = new Set();
    return [...recent[site], settings.profileAccounts?.[site]].filter(name => typeof name === 'string' && name
      && !seen.has(name.toLowerCase()) && seen.add(name.toLowerCase())).slice(0, RECENT_LIMIT);
  }
  // The search waiting for the site to confirm the player exists before it is remembered.
  let unconfirmed = null;
  let account, loadMonth, request, month, count, lastDay, scrollTop = 0, opening = false;
  const input = el('input', {id: 'archive-username', class: 'profile-input', type: 'text',
    maxlength: '30', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'none',
    role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': 'archive-suggest'});
  // A popover, so the small Insights panel can't clip it; it is placed under the box when it opens.
  const list = el('ul', {id: 'archive-suggest', class: 'profile-suggest archive-suggest', role: 'listbox', popover: 'manual', hidden: true});
  const win = doc.defaultView;
  // Scrolling the page would leave it behind, so it closes; scrolling the list itself is fine.
  const onScroll = event => { if (event.target !== list) closeSuggestions(); };
  const error = el('p', {id: 'archive-input-error', class: 'profile-setup-error', role: 'alert', hidden: true});
  input.setAttribute('aria-describedby', error.id);
  function clearError() {
    input.removeAttribute('aria-invalid');
    input.classList.remove('invalid');
    error.hidden = true;
  }
  let shown = [], active = -1;
  function highlight(index) {
    active = index;
    [...list.children].forEach((option, i) => { option.classList.toggle('on', i === index); option.setAttribute('aria-selected', String(i === index)); });
    if (index >= 0) input.setAttribute('aria-activedescendant', `${list.id}-${index}`); else input.removeAttribute('aria-activedescendant');
  }
  function closeSuggestions() {
    if (list.hidden) return;
    list.hidden = true; input.setAttribute('aria-expanded', 'false'); highlight(-1);
    try { list.hidePopover?.(); } catch { /* already closed */ }
    win.removeEventListener('scroll', onScroll, true);
    win.removeEventListener('resize', closeSuggestions);
  }
  function placeSuggestions() {
    const box = input.getBoundingClientRect();
    Object.assign(list.style, {left: box.left + 'px', top: box.bottom + 6 + 'px', width: box.width + 'px'});
  }
  function choose(name) {
    input.value = drafts[site] = name; typed.add(site);
    clearError(); closeSuggestions();
  }
  function openSuggestions({all = false} = {}) {
    const typed = input.value.trim().toLowerCase(), names = known();
    shown = all || !typed ? names : names.filter(name => name.toLowerCase().includes(typed));
    if (!shown.length || (!all && shown.length === 1 && shown[0].toLowerCase() === typed)) { closeSuggestions(); return; }
    list.replaceChildren(...shown.map((name, i) => el('li', {id: `${list.id}-${i}`, role: 'option', class: 'profile-suggest-option', 'aria-selected': 'false',
      onmousedown: event => event.preventDefault(), onclick: () => choose(name)}, name)));
    if (list.hidden) {
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
      placeSuggestions();
      try { list.showPopover?.(); } catch { /* not in the document */ }
      win.addEventListener('scroll', onScroll, true);
      win.addEventListener('resize', closeSuggestions);
    }
    highlight(shown.findIndex(name => name.toLowerCase() === typed));
  }
  const selector = el('div', {class: 'profile-seg profile-seg-lg archive-sites', role: 'group', 'aria-label': 'Chess site'});
  function chooseSite(key) {
    site = key;
    selector.dataset.site = key;
    for (const button of selector.children) button.setAttribute('aria-pressed', String(button.dataset.site === key));
    input.placeholder = sites[key] + ' username';
    input.setAttribute('aria-label', input.placeholder);
    list.setAttribute('aria-label', `Earlier ${sites[key]} usernames`);
    input.value = drafts[key] || '';
    closeSuggestions(); clearError();
  }
  for (const [key, name] of Object.entries(sites)) selector.append(el('button', {type: 'button', 'data-site': key,
    onclick: () => { sitePicked = true; chooseSite(key); }}, name));
  chooseSite(site);
  input.addEventListener('input', () => {
    drafts[site] = input.value; typed.add(site); clearError();
    if (doc.activeElement === input) openSuggestions();
  });
  input.addEventListener('click', () => openSuggestions({all: true}));
  input.addEventListener('blur', closeSuggestions);
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (list.hidden) { openSuggestions({all: true}); return; }
      const last = shown.length - 1;
      highlight(event.key === 'ArrowDown' ? (active >= last ? 0 : active + 1) : (active <= 0 ? last : active - 1));
    } else if (event.key === 'Escape' && !list.hidden) { event.preventDefault(); event.stopPropagation(); closeSuggestions(); }
    else if (event.key === 'Enter' && !list.hidden && active >= 0) { event.preventDefault(); choose(shown[active]); }
    else if (event.key === 'Enter') closeSuggestions();
  });
  const submit = el('button', {type: 'submit', class: 'archive-submit'}, 'Find games', icon('next'));
  const form = el('form', {class: 'archive-form', 'aria-label': 'Find a game', onsubmit: event => {
    event.preventDefault();
    if (opening) return;
    const name = input.value.trim();
    if (!/^[\w-]{2,30}$/.test(name)) {
      error.textContent = name ? 'Use 2–30 letters, numbers, underscores or hyphens.' : 'Enter a username to find games.';
      error.hidden = false; input.classList.add('invalid'); input.setAttribute('aria-invalid', 'true'); input.focus();
      return;
    }
    closeSuggestions();
    account = name; unconfirmed = {site, name};
    loadMonth = playerArchive(site, name);
    void browse(monthStart(new Date()));
    if (doc.defaultView.innerWidth < 820) heading.focus();
  }}, selector,
  // The error hangs below the row, out of flow, so showing it never shifts the centred form.
  el('div', {class: 'archive-field'}, el('div', {class: 'archive-input-row'},
    el('div', {class: 'profile-input-wrap archive-input-wrap'}, input, list), submit), error));

  const heading = el('h3', {tabindex: '-1'});
  const counter = el('span', {class: 'archive-count'});
  const header = el('div', {class: 'archive-head', hidden: true}, heading, counter);
  const rows = el('div', {class: 'archive-rows'});
  const status = el('div', {class: 'archive-status', role: 'status'});
  const retry = el('button', {type: 'button', class: 'archive-retry', hidden: true, onclick: () => browse(month)}, 'Try again');

  const previous = el('button', {type: 'button', 'aria-label': 'Previous month', onclick: () => step(-1)}, icon('prev'));
  const next = el('button', {type: 'button', 'aria-label': 'Next month', onclick: () => step(1)}, icon('next'));
  const period = el('span', {class: 'archive-period'});
  function step(delta) {
    if (opening || !month) return;
    const target = monthStart(month, delta);
    if (target <= monthStart(new Date())) void browse(target);
  }
  function syncControls() {
    if (!month) return false;
    if (previous.parentNode !== ui.controls) ui.controls.replaceChildren(previous, period, next);
    period.textContent = monthLabel.format(month);
    period.title = 'Calendar month in UTC';
    previous.disabled = opening;
    next.disabled = opening || +month >= +monthStart(new Date());
    return true;
  }
  function gameRow(game, ordinal) {
    const black = game.black.toLowerCase() === account.toLowerCase();
    const opponent = black ? game.white : game.black;
    const outcome = game.result === 'd' ? 'Draw' : game.result === (black ? 'b' : 'w') ? 'Win' : 'Loss';
    const detail = [game.speed, black ? 'as Black' : 'as White'].filter(Boolean).join(' · ');
    const button = el('button', {type: 'button', class: 'archive-game', 'data-outcome': outcome, 'data-enter': ordinal < 8,
      style: {'--delay': Math.min(ordinal, 7) * 26 + 'ms'}, onclick: async () => {
        if (opening) return;
        opening = true; submit.disabled = true; syncControls();
        button.setAttribute('aria-busy', 'true');
        try {
          await openGame({pgn: game.pgn, meta: {...game.meta, flip: black}, source: 'archive'});
        } catch {
          status.hidden = false; status.textContent = 'This game could not be opened. Choose another game or try again.';
        } finally {
          opening = false; submit.disabled = false; button.removeAttribute('aria-busy');
          if (form.isConnected) syncControls();
        }
      }}, el('span', {class: 'archive-result'}, outcome),
      el('span', {class: 'archive-match'}, el('strong', {}, opponent), el('small', {}, detail)),
      el('span', {class: 'archive-time', title: 'UTC'}, game.date ? clockLabel.format(game.date * 1000) : ''));
    return button;
  }
  async function browse(target) {
    request?.abort();
    request = new AbortController();
    const {signal} = request;
    month = target; count = 0; lastDay = null;
    renderControls();
    heading.textContent = account;
    header.hidden = false;
    counter.textContent = '';
    status.hidden = false; status.textContent = 'Loading games…'; retry.hidden = true;
    rows.setAttribute('aria-busy', 'true');
    rows.replaceChildren(); ui.movesBody.scrollTop = 0;
    try {
      await loadMonth(month, signal, batch => {
        if (signal.aborted) return;
        const fragment = doc.createDocumentFragment();
        for (const game of batch) {
          const day = game.date ? dayLabel.format(game.date * 1000) : 'Date unknown';
          if (day !== lastDay) fragment.append(el('h3', {class: 'archive-day'}, day));
          lastDay = day;
          fragment.append(gameRow(game, count++));
        }
        rows.append(fragment);
        if (count) counter.textContent = count + (count === 1 ? ' game' : ' games');
      });
      if (signal.aborted) return;
      if (unconfirmed) { void remember(unconfirmed.site, unconfirmed.name); unconfirmed = null; }
      status.hidden = !!count;
      status.textContent = count ? '' : 'No games this month. Try another month or search for another player.';
    } catch (cause) {
      if (signal.aborted) return;
      if (cause instanceof ProfileAccountNotFoundError) unconfirmed = null;
      status.textContent = cause instanceof ProfileAccountNotFoundError ? cause.message
        : /429/.test(cause.message) ? 'Too many requests. Give it a moment and try again.' : 'Couldn’t load these games. Check your connection and try again.';
      retry.hidden = false;
    } finally {
      if (!signal.aborted) rows.removeAttribute('aria-busy');
    }
  }
  return {
    form, syncControls,
    mount() {
      ui.movesBody.classList.add('archive-list');
      ui.movesBody.replaceChildren(header, rows, status, retry);
      ui.movesBody.scrollTop = scrollTop;
    },
    unmount() {
      // Keep the search and its month available for the next trip back to Insights.
      scrollTop = ui.movesBody.scrollTop;
      form.remove();
      ui.movesBody.replaceChildren();
      ui.movesBody.classList.remove('archive-list');
      ui.controlRefs = null;
    },
    focus() { input.focus({preventScroll: true}); },
  };
}
