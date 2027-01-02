import test from 'node:test';
import assert from 'node:assert/strict';
import {app, branch, loadGame} from './helpers/app.mjs';

// Black starts the middlegame with 9...b5. Continue past the queen sacrifice
// without delivering mate so both players have an endgame move.
const game = '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 ' +
  '9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. a3 a6';

for (const [design, meSide] of [['phases-modern', 'w'], ['phases-band', 'b'], ['sides-columns', 'b'], ['sides-bars', 'w']]) {
  test(`${design} phase scores revisit each player's first mainline move with ${meSide} on the left`, t => {
    const a = app(t), S = loadGame(a, game);
    S.settings.accuracyDesign = design;
    S.meSide = meSide; S.flipped = meSide === 'w';
    const calibration = a.run('CALIB');
    S.bests.forEach(root => Object.assign(root, {playedScore: {cp: 0},
      calibration: {version: calibration.version, build: 'nnue', qualityVersion: calibration.quality.candidateVersion}}));
    a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
    branch(a, 2, 1);
    for (const [phase, white, black] of [['opening', 1, 2], ['middlegame', 19, 18], ['endgame', 33, 34]]) {
      const buttons = a.dom.window.document.querySelectorAll(`[data-phase="${phase}"] button`);
      assert.equal(buttons.length, 2, phase);
      for (const ply of [white, black]) {
        const button = buttons[S.positions[ply].color === meSide ? 0 : 1];
        button.click();
        assert.equal(S.analysisMode, false);
        assert.equal(S.idx, ply);
        button.click();
        assert.equal(S.idx, ply, 'repeated clicks stay on the first move');
      }
    }
  });
}

function navigation(t) {
  const a = app(t); loadGame(a, '1. e4 e5 2. Nf3 Nc6');
  a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
  const rail = a.dom.window.document.querySelector('.acc-navigation');
  const surface = rail.querySelector('.acc-nav-current'), animations = [];
  let painted = {x: 4, width: 80, height: 30};
  Object.defineProperties(rail, {offsetWidth: {value: 250}, clientLeft: {value: 1}});
  rail.getBoundingClientRect = () => ({left: 100, width: 125});
  [...rail.querySelectorAll('button')].forEach((button, i) => Object.defineProperties(button, {
    offsetLeft: {value: 4 + i * 80}, offsetWidth: {value: 80}, offsetHeight: {value: 30},
  }));
  surface.getBoundingClientRect = () => ({left: 100 + (painted.x + 1) * .5, width: painted.width * .5, height: painted.height * .5});
  surface.animate = (frames, options) => {
    const animation = {frames, options, cancelled: false, cancel() {this.cancelled = true;}};
    animations.push(animation); return animation;
  };
  a.call('renderStats');
  a.state.settings.uiAnim = true;
  return {a, rail, surface, animations, paint: value => {painted = value;}};
}

test('liquid reversals continue from the painted shape in a scaled panel and cancel old animations', t => {
  const {a, rail, animations, paint} = navigation(t);
  a.call('setAccuracyPage', 2);
  assert.equal(animations.length, 1, 'one surface flows; nothing trails behind it');
  assert.equal(rail.querySelector('.acc-nav-wake'), null);
  assert.equal(animations[0].frames[0].transform, 'translateX(4px) scale(1,1)');
  assert.equal(animations[0].frames.at(-1).transform, 'translateX(164px) scale(1,1)');
  assert.ok(animations[0].frames[12].transform.includes('scale('));
  paint({x: 78, width: 120, height: 25});
  a.call('setAccuracyPage', 0);
  assert.equal(animations[0].cancelled, true);
  assert.equal(animations[1].frames[0].transform, 'translateX(78px) scale(1.5,0.8333333333333334)');
  assert.equal(animations[1].frames.at(-1).transform, 'translateX(4px) scale(1,1)');
  assert.equal(rail.querySelectorAll('[aria-selected="true"]').length, 1);
  const count = animations.length;
  a.call('renderStats'); assert.equal(animations.length, count, 'Result updates do not restart the flow');
});

test('disabled and reduced motion settle selection immediately and cancel any previous flow', t => {
  const {a, surface, animations} = navigation(t);
  a.call('setAccuracyPage', 2);
  a.state.settings.uiAnim = false; a.call('setAccuracyPage', 1);
  assert.equal(animations.length, 1); assert.ok(animations.every(item => item.cancelled));
  assert.equal(surface.style.transform, 'translateX(84px) scale(1,1)');
  a.state.settings.uiAnim = true; a.dom.window.matchMedia = () => ({matches: true});
  a.call('setAccuracyPage', 0);
  assert.equal(animations.length, 1);
  assert.equal(surface.style.transform, 'translateX(4px) scale(1,1)');
});

test('page turns animate the results while player names remain outside the incoming animation', t => {
  const {a} = navigation(t), animated = [];
  a.dom.window.HTMLElement.prototype.animate = function(frames, options) {
    const animation = {cancel() {}};
    animated.push({node: this, frames, options, animation});
    return animation;
  };
  for (const page of [1, 2, 0, 2, 1]) {
    animated.length = 0;
    a.call('setAccuracyPage', page);
    const incoming = a.dom.window.document.querySelector('.acc-page:not(.acc-turn-leaf)');
    const names = incoming.querySelector('.acc-players');
    const turns = animated.filter(item => item.options.duration === 280);
    assert.ok(turns.length);
    assert.ok(turns.every(item => !item.node.contains(names)));
    assert.equal(incoming.querySelector('.acc-players .acc-reveal-slot'), null);
    const outgoing = animated.find(item => item.node.classList.contains('acc-turn-leaf'));
    assert.ok(outgoing);
    outgoing.animation.onfinish();
    assert.equal(outgoing.node.isConnected, false);
  }
});
