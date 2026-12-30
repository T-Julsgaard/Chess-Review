import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

function portrait(t, name) {
  const file = ext => readFileSync(new URL('../data/coaches-anim/rigs/animated_' + name + '_rig.' + ext, import.meta.url), 'utf8');
  const {window} = new JSDOM(file('html'), {runScripts:'outside-only'});
  t.after(() => window.close());
  let now = 0, queue = [];
  window.performance.now = () => now;
  window.requestAnimationFrame = fn => queue.push(fn);
  window.setTimeout = () => {}; // Keep random blinks and idle vignettes out of the greeting.
  window.eval(file('js'));
  const node = id => window.document.getElementById(id);
  return {
    node, transform:id => node(id).getAttribute('transform'),
    raise:value => window.dispatchEvent(new window.MessageEvent('message', {data:{coachCmd:'raise', value}})),
    advance(ms) {
      const end = now + ms;
      while (now < end) {
        now = Math.min(end, now + 20);
        queue.splice(0).forEach(fn => fn(now));
      }
    }
  };
}

test('the professor reaches for the pipe before lifting, puffs once and puts it away', t => {
  const p = portrait(t, 'professor');
  const pocket = p.transform('pipe'), hand = p.transform('pipehand');
  p.raise(true);
  p.advance(300);
  assert.equal(p.transform('pipe'), pocket);
  assert.notEqual(p.transform('pipehand'), hand);
  p.advance(1000);
  assert.notEqual(p.transform('pipe'), pocket);
  assert.ok(+p.node('ember').getAttribute('opacity') > 0);
  p.advance(500);
  assert.ok(+p.node('smoke').getAttribute('opacity') > 0);
  p.raise(false);
  p.advance(1200);
  assert.equal(p.transform('pipe'), pocket);
  assert.equal(p.transform('pipehand'), hand);
  assert.equal(+p.node('smoke').getAttribute('opacity'), 0);
  p.raise(true);
  p.advance(700);
  p.raise(false);
  p.advance(700);
  assert.equal(p.transform('pipe'), pocket);
  assert.equal(+p.node('ember').getAttribute('opacity'), 0, 'a cancelled lift never lights up');
});

test('Julie opens both covers toward herself and closes the journal again', t => {
  const p = portrait(t, 'lifecoach');
  const closed = p.transform('jback');
  p.raise(true);
  p.advance(1600);
  assert.notEqual(p.transform('jback'), closed);
  assert.match(p.transform('jfront'), /skewY\(-/);
  assert.doesNotMatch(p.transform('jback'), /skewY\(-/);
  p.raise(false);
  p.advance(2200);
  assert.equal(p.transform('jback'), closed);
});

test('the drinking forearm is painted in front of the sleeve throughout the sip', t => {
  const p = portrait(t, 'drunk_uncle');
  const lowered = p.transform('sleeve');
  p.raise(true);
  p.advance(1200);
  assert.notEqual(p.transform('sleeve'), lowered);
  assert.ok(p.node('sleeve').compareDocumentPosition(p.node('forearm')) & 4);
  p.advance(2600);
  assert.equal(p.transform('sleeve'), lowered);
});

test('the uncle greets with one drink, burp and can throw, even when clicked twice', t => {
  const p = portrait(t, 'drunk_uncle');
  const active = name => p.node('u-'+name).classList.contains('on');
  p.raise(true);
  p.advance(1000);
  assert.ok(active('sip'));
  p.raise(true);
  p.advance(3400);
  assert.ok(active('burp') && !active('sip'));
  assert.ok(+p.node('burpfx').getAttribute('opacity') > 0);
  p.advance(1900);
  assert.ok(active('throw') && !active('burp'));
  assert.ok(p.transform('beercan'));
  p.advance(3000);
  assert.ok(!active('throw') && !active('sip'));
  assert.equal(p.transform('beercan'), null);
});
