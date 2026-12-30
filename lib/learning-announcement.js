// The new-install marker is set only on install. Keep these keys independent of
// preferences and progress so updates and settings resets never repeat the tour.
export const INTRO_TOUR_SEEN = 'introTour:seen';
export const INTRO_NEW_INSTALL = 'introTour:newInstall';
// A first game may open in a different tab from the username search.
export const INTRO_EXPLANATIONS_PENDING = 'introTour:explanationsPending';
const keys = [INTRO_TOUR_SEEN];
const lockName = 'chess-review-learning-announcement';

const search = {target: '#archive-username', title: 'Find your games', automatic: true,
  text: 'Choose Chess.com or Lichess, enter your username, then select Find games.'};
const pick = {target: '.archive-game', title: 'Pick a game', automatic: true,
  text: 'Choose a game to review. Use the month arrows to find older games.'};
const engine = {target: '.ip-explanations-toggle', title: 'Engine explanations',
  text: 'See why a move works and what to play instead. Use this switch in Insights to bring your coach back.'};
const closeGame = {target: '.ip-close-game', title: 'Close game',
  text: 'When you’re ready for another game, use the × in Insights to return to your games or look up a player.'};
const learn = {target: '.section-btn[data-section="learn"]', section: 'learn', title: 'Learn with Chess Review',
  text: 'Sharpen your game with 50,000 puzzles and opening lessons. Free, offline and ready whenever you are.'};
const profile = {target: '.section-btn[data-section="playstyle"]', section: 'playstyle', title: 'Your player profile',
  text: 'See how you really play: accuracy, openings, habits and endings from your recent games, all in one place.'};
export const INTRO_STEPS = [search, pick, engine, closeGame, learn, profile];

function locallySuppressed(local) {
  return keys.some(key => local?.getItem(key));
}
function rememberLocally(local, key) {
  try { local?.setItem(key, 'true'); } catch { /* Extension storage remains authoritative. */ }
}

export async function claimLearningAnnouncement({storage, local, locks, eligible = () => true, deferExplanations = false}) {
  // Without an origin-wide lock two tabs could both read an absent marker.
  // Fail closed on unavailable/broken storage: missing persistence must never nag.
  if (!locks?.request) return false;
  try {
    return await locks.request(lockName, async () => {
      if (!eligible() || locallySuppressed(local)) return false;
      const stored = await storage.get([...keys, INTRO_NEW_INSTALL]);
      if (stored[INTRO_NEW_INSTALL] !== true || keys.some(key => stored[key]) || !eligible()) return false;
      await storage.set({[INTRO_TOUR_SEEN]: true, ...(deferExplanations ? {[INTRO_EXPLANATIONS_PENDING]: true} : {})});
      // Remember before mounting so even an interrupted intro shows only once.
      rememberLocally(local, INTRO_TOUR_SEEN);
      const saved = await storage.get(keys);
      return saved[INTRO_TOUR_SEEN] === true && eligible();
    });
  } catch { return false; }
}

// 'show' hands the waiting engine card to exactly one tab, 'wait' keeps it for
// a later chance, and 'done' means there is nothing left to show.
export async function claimDeferredExplanations({storage, locks, eligible = () => true}) {
  if (!locks?.request) return 'done';
  const key = INTRO_EXPLANATIONS_PENDING;
  try {
    return await locks.request(lockName, async () => {
      const stored = await storage.get([key, INTRO_NEW_INSTALL]);
      if (stored[key] !== true || stored[INTRO_NEW_INSTALL] !== true) return 'done';
      if (!eligible()) return 'wait';
      await storage.set({[key]: false});
      if ((await storage.get([key]))[key] !== false) return 'done';
      if (eligible()) return 'show';
      await storage.set({[key]: true});
      return 'wait';
    });
  } catch { return 'done'; }
}

// The engine card's demonstration: a pause to find the switch, the switch
// sliding on, then the coach falling away before Next is ready.
// A coach still loading or rising in (a game that just loaded) arrives and stays in view
// for COACH_SEEN first, waiting at most COACH_ARRIVAL.
const SWITCH_SLIDE = 350, COACH_FALL = 600, COACH_SEEN = 700, COACH_ARRIVAL = 4000;

export function mountLearningAnnouncement({document, storage, motion = () => true, setEngineExplanations = () => {},
  navigate, prepare, explanationsDelay = 1500}) {
  const win = document.defaultView;
  let local;
  try { local = win.localStorage; } catch { return {close() {}, dispose() {}}; }
  const persistence = {storage, local, locks: win.navigator.locks};
  let steps = INTRO_STEPS, step = 0;
  let ended = false, showing = false, attempting = false, dismissing = false, morphing = false;
  let phase = 'tour', generation = 0, navigating = false;
  let explanationsIntroduced = false, enablingExplanations = false, explanationsTimer = 0, applyExplanations = null;
  let card, copy, heading, text, dots, nextButton, overlay, arrow, frame = 0, dismissTimer, morphTimer, gameWatch;
  const animations = new Set();
  const cleanups = [];
  const listen = (target, type, fn, options) => {
    target.addEventListener(type, fn, options);
    cleanups.push(() => target.removeEventListener(type, fn, options));
  };
  const current = () => steps[step];
  const find = item => document.querySelector(item.target);
  const target = () => find(current());
  const visible = () => document.visibilityState === 'visible';
  const reviewVisible = () => !ended && visible() && !document.querySelector('.has-learning, .has-profile');
  const engineReady = () => !!find(engine);
  const tourEligible = () => reviewVisible() && find(learn) && find(profile) && (engineReady() || !!find(search));
  const explanationsEligible = () => reviewVisible() && engineReady();
  let highlighted;
  function highlightTarget() {
    const next = target();
    if (highlighted === next) return;
    highlighted?.classList.remove('learning-announcement-target');
    highlighted = next;
    highlighted?.classList.add('learning-announcement-target');
  }
  const moving = () => motion() && !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function finishDemo() {
    enablingExplanations = false;
    if (!showing) return;
    nextButton.removeAttribute('aria-disabled');
    highlightTarget(); schedulePosition();
  }
  // `paced` plays the demonstration; skipping the card applies the setting at once.
  function introduceExplanations({paced = true} = {}) {
    explanationsIntroduced = true;
    enablingExplanations = true;
    // Keep keyboard focus on Next while the switch changes and the preference saves.
    nextButton.setAttribute('aria-disabled', 'true');
    const apply = () => {
      if (applyExplanations !== apply) return;
      applyExplanations = null;
      win.clearTimeout(explanationsTimer);
      const watching = paced && explanationsDelay > 0 && showing && moving();
      // Use the same setting path as the Insights switch, including its coach exit.
      const saved = Promise.resolve().then(() => setEngineExplanations(true));
      let ready = saved.catch(error => win.console.warn('Intro engine explanations:', error));
      // Next waits until the coach has fallen out of view.
      if (watching) ready = ready.then(() => new Promise(resolve => { explanationsTimer = win.setTimeout(resolve, COACH_FALL); }));
      ready.finally(finishDemo);
    };
    applyExplanations = apply;
    if (!paced || !explanationsDelay) return apply();
    // Let the user find the switch (still off, coach still there) before it changes.
    const flip = () => {
      const live = showing && find(engine);
      if (!live || !moving()) return apply();
      // Saving also drops the coach, so slide the switch on screen first.
      live.setAttribute('aria-checked', 'true');
      explanationsTimer = win.setTimeout(apply, SWITCH_SLIDE);
    };
    // A game that just loaded may still be loading or bringing in its coach;
    // let it arrive and be seen before it falls away again.
    const deadline = Date.now() + COACH_ARRIVAL;
    const arriving = () => !!document.querySelector('.coach-transition, .coach-frame:not(.ready)') && Date.now() < deadline;
    const whenSettled = pause => {
      if (moving() && arriving()) {
        explanationsTimer = win.setTimeout(() => whenSettled(COACH_SEEN), 100);
        return;
      }
      // Parse the library in the still interval between the coach arriving
      // and the switch moving, clear of the player's next click.
      const release = prepare?.();
      if (release) cleanups.push(release);
      if (!pause || !moving()) return flip();
      explanationsTimer = win.setTimeout(flip, pause);
    };
    const pause = moving() && explanationsDelay >= COACH_SEEN ? COACH_SEEN : 0;
    explanationsTimer = win.setTimeout(() => whenSettled(pause), explanationsDelay - pause);
  }
  // Closing mid-demonstration still leaves the feature enabled, right away.
  const hurryExplanations = () => applyExplanations?.();
  const animated = () => moving() && !!card?.animate;
  function play(element, keyframes, options) {
    const animation = element.animate(keyframes, options);
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
    return animation;
  }
  function end() {
    if (ended) return;
    ended = true; generation++;
    hurryExplanations();
    showing = false;
    win.clearTimeout(dismissTimer); win.clearTimeout(morphTimer);
    animations.forEach(animation => animation.cancel());
    cleanups.splice(0).forEach(cleanup => cleanup());
    win.cancelAnimationFrame(frame);
    if (card?.contains(document.activeElement)) target()?.focus({preventScroll: true});
    highlighted?.classList.remove('learning-announcement-target');
    card?.remove(); overlay?.remove();
  }
  function close() {
    // A deliberate skip ends the whole tour. Closing the tab instead leaves
    // the deferred demonstration available for a first game in another tab.
    if (showing && !explanationsIntroduced) {
      storage.set({[INTRO_EXPLANATIONS_PENDING]: false}).catch(error => win.console.warn('Intro skip:', error));
      introduceExplanations({paced: false});
    }
    end();
  }
  function dismiss() {
    if (!showing || dismissing) return;
    if (!animated()) return close();
    dismissing = true;
    if (card.contains(document.activeElement)) target()?.focus({preventScroll: true});
    card.inert = true;
    const finish = () => { if (!ended) close(); };
    play(card, [{opacity: 1}, {opacity: 0}], {duration: 150, fill: 'forwards'}).finished.then(finish, finish);
    play(overlay, [{opacity: 1}, {opacity: 0}], {duration: 120, fill: 'forwards'});
    dismissTimer = win.setTimeout(finish, 250);
  }
  function node(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content) element.textContent = content;
    return element;
  }
  function svg(tag, attributes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }
  function renderStep() {
    const item = current();
    card.dataset.step = String(step + 1);
    heading.textContent = item.title;
    text.textContent = item.text;
    nextButton.hidden = !!item.automatic;
    dots.setAttribute('aria-label', `Step ${step + 1} of ${steps.length}`);
    [...dots.children].forEach((dot, index) => dot.classList.toggle('active', index === step));
    if (item === engine) introduceExplanations();
    revealTarget();
  }
  function revealTarget() {
    // On stacked layouts the board can push the entire search below the fold.
    // Only scroll on arrival or resize, never fight the user's own scrolling.
    const control = target();
    const element = current() === engine ? control?.closest('.insight-panel') || control : control;
    const rect = element?.getBoundingClientRect();
    if (rect?.height && (rect.top < 0 || rect.bottom > win.innerHeight)) {
      element.scrollIntoView?.({block: 'center', behavior: moving() ? 'smooth' : 'instant'});
    }
    win.cancelAnimationFrame(frame);
    position();
  }

  // Translate the same fixed card between anchors. Calculate both ends of a
  // cubic path in viewport coordinates so even a change of side interpolates.
  function position() {
    frame = 0;
    if (!card?.isConnected || dismissing) return;
    highlightTarget();
    overlay.dataset.motion = card.dataset.motion = moving() ? 'on' : 'off';
    const rect = highlighted?.getBoundingClientRect();
    const w = win.innerWidth, h = win.innerHeight, gap = 38, edge = 14;
    const top = Math.max(document.querySelector('.topbar').getBoundingClientRect().bottom,
      document.querySelector('.section-rail.is-compact')?.getBoundingClientRect().bottom || 0) + edge;
    const width = card.offsetWidth, height = card.offsetHeight;
    const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
    const visible = rect?.width && rect.height && rect.top >= 0 && rect.bottom <= h && rect.left >= 0 && rect.right <= w;
    arrow.style.display = visible ? '' : 'none';
    // A replacement row or an offscreen control can take a few frames to
    // appear. Keep the last destination if it still fits the viewport.
    if (!visible && card.style.transform) {
      const last = card.getBoundingClientRect();
      if (last.left >= 0 && last.right <= w && last.top >= 0 && last.bottom <= h) return;
    }
    let left = w - width - edge, y = top;
    if (visible) {
      // Keep the entire search row and the results list usable.
      const insights = current() === engine || current() === closeGame;
      const bounds = highlighted.closest(insights ? '.insight-panel' : '.archive-form, .archive-list')?.getBoundingClientRect() || rect;
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      // The portrait is a separate floating module. Reserve its resting box
      // and the Insights floor that clips its exit, even while the iframe moves.
      const coach = insights && document.querySelector('.coach-mount')?.getBoundingClientRect();
      const above = insights ? Math.min(bounds.top, coach?.height ? coach.top : bounds.top)
        : current() === search ? bounds.top : rect.top;
      const below = insights ? Math.max(bounds.bottom, coach?.bottom || 0) : rect.bottom;
      const lowerY = Math.max(rect.bottom + gap, below + edge);
      const upperY = Math.min(rect.top - gap, above - edge) - height;
      const fitsBelow = lowerY + height <= h - edge;
      const right = current() !== search && bounds.right + gap + width <= w - edge;
      // Approach the switch and Close game vertically so the arrow never
      // crosses the opening name or the other control in the same row.
      const beside = !highlighted.closest('.section-rail.is-compact') && (!insights || (!fitsBelow && upperY < top))
        && (right || bounds.left - gap - width >= edge);
      let startX, startY, endX, endY, midX, midY;
      if (beside) {
        left = right ? bounds.right + gap : bounds.left - gap - width;
        y = clamp(cy - height / 2, top, h - height - edge);
        startX = right ? left - 4 : left + width + 4;
        startY = clamp(cy, y + 22, y + height - 22);
        endX = right ? rect.right + 7 : rect.left - 7;
        endY = cy;
        midX = (startX + endX) / 2;
        midY = startY;
      } else {
        const placeBelow = upperY < top || (current() !== pick && fitsBelow);
        y = clamp(placeBelow ? lowerY : upperY, top, h - height - edge);
        const anchor = current() === engine ? width * .7 : current().section ? width * .85 : width / 2;
        left = clamp(cx - anchor, edge, left);
        startX = clamp(cx, left + 22, left + width - 22);
        startY = placeBelow ? y - 4 : y + height + 4;
        endX = cx;
        endY = placeBelow ? rect.bottom + 7 : rect.top - 7;
        midX = startX;
        midY = (startY + endY) / 2;
        if (y < rect.bottom && y + height > rect.top) arrow.style.display = 'none';
      }
      // Move the arrow with the card. Only the bend needs path interpolation
      // when the next control is on a different side.
      const point = (x, cy) => `${x - left} ${cy - y}`;
      const bend = beside ? point(midX, endY) : point(endX, midY);
      const d = `M ${point(startX, startY)} C ${point(midX, midY)} ${bend} ${point(endX, endY)}`;
      arrow.style.transform = `translate3d(${left}px, ${y}px, 0)`;
      arrow.setAttribute('d', d);
      arrow.style.setProperty('d', `path("${d}")`);
    }
    card.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(y)}px, 0)`;
  }
  function schedulePosition() {
    // Intermediate panel and rail measurements must not retarget a glide.
    if (!frame && showing && !morphing && !navigating) frame = win.requestAnimationFrame(position);
  }

  function moveTo(index) {
    step = index;
    renderStep();
    if (!animated()) return;
    morphing = true;
    const finish = () => {
      if (!morphing || ended || step !== index) return;
      morphing = false;
      win.clearTimeout(morphTimer);
      schedulePosition();
      syncArchive();
    };
    morphTimer = win.setTimeout(finish, 550);
    play(copy, [{opacity: .65, transform: 'translateY(3px)'}, {opacity: 1, transform: 'none'}],
      {duration: 400, easing: 'cubic-bezier(.22,1,.36,1)'}).finished.then(finish, finish);
  }

  async function syncArchive() {
    if (!showing || dismissing || morphing || attempting || !reviewVisible() || step >= steps.indexOf(engine)) return;
    if (engineReady()) {
      // Compete with any other open review tab for the same pending card.
      attempting = true;
      const result = await claimDeferredExplanations({...persistence, eligible: explanationsEligible});
      attempting = false;
      if (ended || dismissing) return;
      if (result === 'show') moveTo(steps.indexOf(engine));
      else if (result === 'done') end();
      return;
    }
    const next = find(pick) ? pick : search;
    if (next === search && (!find(search) || document.querySelector('.archive-rows[aria-busy="true"]'))) return;
    if (current() !== next) moveTo(steps.indexOf(next));
    else schedulePosition();
  }

  async function advance() {
    if (!showing || dismissing || morphing || navigating || enablingExplanations || current().automatic) return;
    const next = steps[step + 1];
    if (next && !next.section) return moveTo(step + 1);
    // Start the card and the section on the same click. The workspace promise
    // includes the entire board animation, so only use it to confirm arrival.
    const focused = document.activeElement === nextButton;
    const previous = step;
    navigating = true;
    nextButton.setAttribute('aria-busy', 'true');
    if (next) moveTo(step + 1);
    try {
      const arrival = navigate?.(next?.section || 'review');
      // Fade the last card out alongside the departing profile.
      if (!next) dismiss();
      const arrived = await arrival;
      if (ended || dismissing) return;
      if (arrived === false) moveTo(previous);
      if (focused) nextButton.focus({preventScroll: true});
    } catch (error) {
      if (!ended && next) moveTo(previous);
      win.console.warn('Intro navigation:', error);
    } finally {
      navigating = false;
      nextButton.removeAttribute('aria-busy');
      schedulePosition();
    }
  }
  function show() {
    showing = true;
    card = node('aside', 'learning-announcement');
    card.setAttribute('aria-labelledby', 'learning-announcement-title');
    dots = node('div', 'learning-announcement-steps');
    dots.setAttribute('role', 'img');
    steps.forEach(() => dots.append(node('i')));
    heading = node('h2'); heading.id = 'learning-announcement-title';
    text = node('p');
    copy = node('div', 'learning-announcement-copy');
    copy.setAttribute('role', 'status');
    copy.append(heading, text);
    nextButton = node('button', 'learning-announcement-dismiss', 'Next');
    nextButton.type = 'button';
    nextButton.addEventListener('click', advance);
    card.append(dots, copy, nextButton);
    overlay = svg('svg', {class: 'learning-announcement-arrows', 'aria-hidden': 'true', preserveAspectRatio: 'none'});
    const defs = svg('defs', {}), marker = svg('marker', {id: 'learning-announcement-tip', viewBox: '0 0 12 12', refX: '10', refY: '6', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse'});
    marker.append(svg('path', {d: 'M 2 2 L 10 6 L 2 10', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}));
    defs.append(marker); overlay.append(defs);
    arrow = svg('path', {class: 'learning-announcement-arrow', 'marker-end': 'url(#learning-announcement-tip)'});
    overlay.append(arrow);
    document.body.append(overlay, card);
    renderStep();
    // Start tracking only after initial placement, so there is no flight from (0,0).
    win.requestAnimationFrame(() => { if (!ended) card.dataset.placed = overlay.dataset.placed = 'true'; });
    listen(document, 'click', event => {
      if (event.target.closest?.('.ip-explanations-toggle')) {
        // Trying the switch completes the demonstration. Let its own click
        // handler save the player's choice without a later automatic flip.
        if (applyExplanations) {
          win.clearTimeout(explanationsTimer);
          applyExplanations = null;
          finishDemo();
        }
      } else if (event.target.closest?.('.section-btn, .ip-close-game')) close();
    }, true);
    listen(document, 'keydown', event => {
      // Escape belongs to the foreground dialog, including developer rating details.
      if (event.key !== 'Escape' || event.target.closest?.('dialog[open], #archive-username[aria-expanded="true"]')) return;
      event.preventDefault(); event.stopImmediatePropagation(); close();
    }, true);
    listen(win, 'resize', revealTarget);
    listen(document, 'scroll', schedulePosition, true);
    // Ignore unrelated animations (especially the engine and moving pieces).
    const onSettled = event => {
      if (event.target === highlighted || event.target.matches?.('.section-rail, .archive-form, .insight-panel')) schedulePosition();
    };
    listen(document, 'animationend', onSettled, true);
    listen(document, 'transitionend', onSettled, true);
    if (win.ResizeObserver) {
      const resize = new win.ResizeObserver(schedulePosition);
      [card, find(learn), find(profile), document.querySelector('#canvas'), document.querySelector('.insight-panel'),
        document.querySelector('.coach-mount')]
        .filter(Boolean).forEach(element => resize.observe(element));
      cleanups.push(() => resize.disconnect());
    }
    if (current().automatic) {
      // Results stream into the list. Only advance once a playable row exists
      // and only start the demo when a game actually replaces the search.
      const archive = new win.MutationObserver(() => {
        if (explanationsIntroduced) archive.disconnect();
        else syncArchive();
      });
      archive.observe(document.querySelector('#canvas'), {subtree: true, childList: true, attributeFilter: ['aria-busy']});
      cleanups.push(() => archive.disconnect());
      listen(document, 'visibilitychange', syncArchive);
    }
  }
  // A game can arrive from the saved-games list, a section closing, or a rerender;
  // watching the page covers all of them without each caller knowing about the intro.
  function watchForGame() {
    if (ended || gameWatch || !win.MutationObserver) return;
    let queued = 0;
    const queue = () => { if (!queued) queued = win.setTimeout(() => { queued = 0; attempt(); }, 100); };
    gameWatch = new win.MutationObserver(queue);
    gameWatch.observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
    cleanups.push(() => { gameWatch.disconnect(); gameWatch = null; win.clearTimeout(queued); });
    queue();
  }
  async function attempt() {
    if (ended || showing || attempting || !visible()) return;
    // While waiting for a game, skip the lock and storage until one is on screen.
    if (gameWatch && !explanationsEligible()) return;
    attempting = true;
    const run = generation, current = () => run === generation;
    try {
      if (phase === 'tour') {
        const deferExplanations = !engineReady();
        const claimed = await claimLearningAnnouncement({...persistence, deferExplanations,
          eligible: () => current() && tourEligible()});

        if (claimed && current()) {
          await setEngineExplanations(false);
          if (ended) return;
          if (current()) {
            if (!deferExplanations) steps = INTRO_STEPS.slice(INTRO_STEPS.indexOf(engine));
            else if (find(pick)) step = 1;
            show(); return;
          }
        }
        if (ended) return;
        phase = 'explanations';
      }
      const result = await claimDeferredExplanations({...persistence, eligible: () => current() && explanationsEligible()});
      // Continuing a search in another tab keeps its six dots and position.
      if (result === 'show' && current() && !ended) { step = INTRO_STEPS.indexOf(engine); show(); return; }
      // Hand back an engine card this page claimed but can no longer show.
      if (result === 'show') await storage.set({[INTRO_EXPLANATIONS_PENDING]: true});
      if (ended) return;
      if (result === 'done') return end();
      watchForGame();
    } catch (error) { win.console.warn('Intro initialization:', error); end(); }
    finally { attempting = false; syncArchive(); }
  }
  listen(document, 'visibilitychange', attempt);
  listen(win, 'pagehide', () => end(), {once: true});
  const ready = attempt();
  return {close, dispose: () => end(), ready, get step() { return step; }};
}
