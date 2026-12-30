// Shared isolated-world controller for every injected review placement.
// Page scripts never receive a runtime bridge, PGN, or engine observations.
(() => {
  const entries = new Set();
  const registered = new WeakMap();
  const failures = new Map();
  const retryDelays = [2000,5000,10000];
  // Only extend the window for a just-finished game missing from the archives.
  const publicationDelays = [...retryDelays,20000,40000];
  let fontPromise = null;
  let current = null, generation = 0, timer = null, retryTimer = null, api = null, storageListener = false, motion = true;
  let labels = {}, languageRequest = 0;
  const labelSources = new WeakMap(), titleSources = new WeakMap();
  const text = source => Object.hasOwn(labels, source) ? labels[source] : source;
  function setLabel(label, source) {
    labelSources.set(label, source);
    label.textContent = text(source);
  }
  function setTitle(button, source) {
    titleSources.set(button, source);
    if (source) button.title = text(source);
    else button.removeAttribute('title');
  }
  async function setLanguage(id) {
    const request = ++languageRequest;
    let next;
    if (id && id !== 'en') {
      try {next = await api.runtime.sendMessage({type:'reviewButtonLanguage'});} catch {}
    }
    if (request !== languageRequest) return;
    labels = next || {};
    for (const {label, button} of entries) {
      setLabel(label, labelSources.get(label));
      if (titleSources.has(button)) setTitle(button, titleSources.get(button));
    }
    refresh();
  }
  function loadButtonFont() {
    // Lichess buttons use the page's own Noto Sans, so only Chess.com needs a bundled font.
    if (fontPromise || /(^|\.)lichess\.org$/i.test(location.hostname) || typeof FontFace !== 'function' || !document.fonts) return;
    // Load our unmodified OFL font once per page. FontFace accepts bytes, so a
    // page font-src policy need not allow extension/data font URLs.
    fontPromise = fetch(api.runtime.getURL('fonts/manrope.ttf')).then(response => {
      if (!response.ok) throw Error('Button font unavailable');
      return response.arrayBuffer();
    }).then(bytes => new FontFace('Chess Review Manrope',bytes,{weight:'200 800',style:'normal',display:'swap'}).load())
      .then(face => document.fonts.add(face)).catch(() => {});
  }
  function cancel() {
    generation++;
    clearTimeout(retryTimer); retryTimer = null;
    if (current) {
      try {Promise.resolve(api.runtime.sendMessage({type:'cancelButtonPreview',key:current.key})).catch(() => {});} catch {}
    }
    current = null;
  }
  function number(value) {return Number.isFinite(value) && value >= 0 && value <= 100 ? value.toFixed(1) + '%' : null;}
  function setSummary(entry, text, score = '', tail = '') {
    if (entry.highlights) {
      entry.highlights = null;
      delete entry.button.dataset.highlights;
    }
    const value = text + score + tail;
    if (entry.summary.textContent === value) return;
    if (!score) {entry.summary.textContent = text; return;}
    const highlight = document.createElement('strong'); highlight.className = 'chess-review-button-accuracy'; highlight.textContent = score;
    entry.summary.replaceChildren(document.createTextNode(text),highlight,document.createTextNode(tail));
  }
  function showHighlights(entry, items, player) {
    if (entry.highlights === items && entry.language === labels) return;
    entry.highlights = items;
    entry.language = labels;
    entry.button.dataset.highlights = 'on';
    const row = document.createElement('span');
    row.className = 'chess-review-highlights';
    const nodes = [];
    if (player) {
      const name = document.createElement('bdi');
      name.className = 'chess-review-player';
      name.textContent = player;
      nodes.push(name);
    }
    for (const {name,count,grade,color,rank} of items) {
      const item = document.createElement('span');
      item.className = 'chess-review-highlight';
      item.dataset.rank = rank;
      item.setAttribute('role','img');
      item.setAttribute('aria-label',name + ' · ' + count + ' ' + text('Moves') + (grade ? ' · ' + text('Average score') + ' ' + grade : ''));
      const badge = document.createElement('span');
      badge.className = 'chess-review-grade';
      badge.textContent = grade || '–';
      if (grade) badge.style.setProperty('--grade-color',color);
      const amount = document.createElement('strong');
      amount.textContent = '×' + count;
      const label = document.createElement('span');
      label.className = 'chess-review-category';
      label.textContent = name;
      item.append(badge,amount,label);
      row.append(item);
    }
    entry.summary.replaceChildren(...nodes,row);
  }
  function setMotion(settings) {
    motion = settings?.uiAnim !== false;
    for (const {button} of entries) button.dataset.motion = motion ? 'on' : 'off';
  }
  function render(entry, context) {
    const {button,summary} = entry;
    if (entry.key !== context?.key) {
      if (entry.key !== undefined) entry.onGameChange?.();
      entry.key = context?.key;
    }
    summary.hidden = button.disabled;
    button.setAttribute('aria-busy',button.disabled ? 'true' : 'false');
    if (!button.disabled) button.classList.remove('is-opening');
    summary.removeAttribute('title');
    if (button.dataset.archiveMiss) {
      if (button.dataset.archiveMiss === context?.key && !current?.result?.ok) {
        button.dataset.preview = 'unavailable';
        setSummary(entry, text(context.key.startsWith('lichess:') ? 'Paste a URL or PGN.' : 'Share → PGN → Paste in Chess Review'));
        return;
      }
      delete button.dataset.archiveMiss;
      setTitle(button, '');
      setLabel(entry.label, 'Analyze with Chess Review');
    }
    if (!context?.key) {
      button.dataset.preview = 'idle';
      setSummary(entry,text(context?.transition ? 'Waiting for Chess.com…' : 'Open your full game review'));
      return;
    }
    const result = current?.key === context.key ? current.result : null;
    if (!result?.ok) {
      button.dataset.preview = current?.done ? 'unavailable' : 'pending';
      // Failure to estimate accuracy says nothing about a user-initiated review.
      // It can use additional sources and the archive can still be publishing.
      if (result?.publicationPending && retryTimer !== null) setSummary(entry,text('Waiting for Chess.com…'));
      else setSummary(entry,text(current?.done ? 'Open your full game review' : 'Analyzing…'));
      return;
    }
    button.dataset.preview = 'ready';
    // A side the extension has learned is the user's own account wins over board orientation.
    const own = result.me === 'w' || result.me === 'b' ? result.me : null;
    const side = own || (context.flip === true ? 'b' : context.flip === false ? 'w' : null);
    const prefix = result.estimated ? '~' : '';
    const source = text(result.estimated ? 'Estimated locally at depth 8. The full review may give a different score.' : 'From your saved full review.');
    const player = !side ? text('White') + ' + ' + text('Black')
      : own ? text('You') : result.players?.[side] || text(side === 'w' ? 'White' : 'Black');
    const items = result.highlights?.[side || 'both'];
    const score = number(result.accuracy?.[side]);
    const both = !side && ['w','b'].map(color => {
      const value = number(result.accuracy?.[color]);
      return text(color === 'w' ? 'White' : 'Black') + ' ' + (value ? prefix + value : '—');
    }).join(' · ');
    if (items?.length) {
      showHighlights(entry,items,own ? null : player);
      const accuracy = both || (score && text('{0} played with {1} accuracy').replace('{1}',score).replace('{0}', () => player));
      const key = text('Average score') + ' × ' + text('Moves');
      summary.title = [key,accuracy,source].filter(Boolean).join('\n');
      return;
    }
    if (both) setSummary(entry,both);
    else if (score) {
      const [before, after] = text('{0} played with {1} accuracy').split('{1}');
      const withPlayer = part => part.replace('{0}', () => player);
      setSummary(entry,withPlayer(before),prefix + score,withPlayer(after));
    } else setSummary(entry,text('{0} · No scored decisions').replace('{0}', () => player));
    summary.title = source;
  }
  function activeContext() {
    for (const entry of entries) if (!entry.button.isConnected) entries.delete(entry);
    for (const entry of entries) {
      const context = entry.getContext();
      if (context?.key) return context;
    }
  }
  function refresh(force = false) {
    const context = activeContext();
    // A full review is commonly saved while this game tab is hidden. Invalidate
    // the old result now so the newly visible tab reads the saved accuracy.
    if (force || current && current.key !== context?.key) cancel();
    if (!context?.key || document.hidden) {
      if (current && !current.done) cancel();
      for (const entry of entries) render(entry,entry.getContext());
      return;
    }
    if (!current) {
      const token = ++generation, state = {key:context.key,done:false,result:null}; current = state;
      try {
        Promise.resolve(api.runtime.sendMessage({type:'buttonPreview',key:context.key})).catch(() => null).then(result => {
          if (generation !== token || current !== state) return;
          // Re-read the authoritative path before accepting a late response.
          if (activeContext()?.key !== state.key) {cancel(); refresh(); return;}
          state.done = true; state.result = result?.key === state.key ? result : null;
          if (state.result?.ok) failures.delete(state.key);
          else if (state.result?.retry !== false) {
            const attempt = failures.get(state.key) || 0;
            const delays = state.result?.publicationPending ? publicationDelays : retryDelays;
            failures.set(state.key,attempt + 1);
            while (failures.size > 8) failures.delete(failures.keys().next().value);
            if (attempt < delays.length) retryTimer = setTimeout(() => {
              if (generation !== token || current !== state) return;
              current = null; retryTimer = null; refresh();
            },delays[attempt]);
          }
          for (const entry of entries) render(entry,entry.getContext());
        });
      } catch {state.done = true;}
    }
    for (const entry of entries) render(entry,entry.getContext());
  }
  // A page may detach an action row for an entire game and reinsert it later.
  // Only reconnect our own nodes. A DOM clone has no click handlers.
  function reconnect(button) {
    const entry = registered.get(button);
    if (!entry) return false;
    const {copy,label,summary} = entry;
    if (copy.parentNode !== button) button.append(copy);
    if (label.parentNode !== copy || summary.parentNode !== copy) copy.replaceChildren(label,summary);
    if (!entries.has(entry)) {
      entries.add(entry);
      button.dataset.motion = motion ? 'on' : 'off';
      setLabel(label,labelSources.get(label));
    }
    return true;
  }
  function register(button,label,getContext,browserApi,onGameChange) {
    api ||= browserApi;
    loadButtonFont();
    const copy = document.createElement('span'); copy.className = 'chess-review-button-copy';
    const summary = document.createElement('span'); summary.className = 'chess-review-button-summary';
    summary.setAttribute('aria-live','polite'); summary.setAttribute('aria-atomic','true'); summary.textContent = text('Analyzing…');
    setLabel(label, label.textContent);
    label.replaceWith(copy); copy.append(label,summary);
    button.dataset.motion = motion ? 'on' : 'off';
    const entry = {button,label,summary,copy,getContext,onGameChange};
    registered.set(button,entry);
    entries.add(entry);
    button.addEventListener('click',() => {summary.hidden = true; button.classList.add('is-opening'); button.setAttribute('aria-busy','true');});
    startPolling();
    if (!storageListener && api.storage?.onChanged) {
      storageListener = true;
      api.storage.onChanged.addListener((changes,area) => {
        if (area !== 'local') return;
        if (changes.settings) setMotion(changes.settings.newValue);
        if (changes.language) void setLanguage(changes.language.newValue);
        const gameArrived = current?.done && !current.result?.ok && changes['gamecache:' + current.key]?.newValue;
        if (changes.library || gameArrived) refresh(true);
      });
      try {Promise.resolve(api.storage.local?.get('settings')).then(stored => {if (stored) setMotion(stored.settings);}).catch(() => {});} catch {}
      try {Promise.resolve(api.storage.local?.get('language')).then(stored => {
        if (stored?.language && !languageRequest) void setLanguage(stored.language);
      }).catch(() => {});} catch {}
    }
  }
  // Refreshes are event-driven: the site adapters call refresh() whenever they re-check their
  // injection points, and navigation/visibility changes are handled below. The slow poll is only
  // a safety net for a URL change that reaches the page without any of those signals.
  const POLL_MS = 10000;
  function startPolling() {if (!timer) timer = setInterval(refresh,POLL_MS);}
  addEventListener('pagehide',() => {cancel(); clearInterval(timer); timer = null;});
  addEventListener('pageshow',() => {if (entries.size) startPolling(); refresh();});
  addEventListener('popstate',() => refresh());
  window.navigation?.addEventListener('currententrychange',() => refresh());
  document.addEventListener('visibilitychange',() => refresh());
  globalThis.ChessReviewButtonPreview = {register,reconnect,refresh,setLabel,setTitle};
})();
