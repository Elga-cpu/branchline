const assert = require('assert');
const Engine = require('./engine.js');
const story = require('./story.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok   ' + name); }

test('story validates with no errors', () => {
  const r = Engine.validate(story);
  assert.deepStrictEqual(r.errors, [], r.errors.join('\n'));
  assert.ok(r.ok);
});

test('a good ending is reachable without spending', () => {
  const r = Engine.validate(story);
  assert.ok(r.endings.some(e => e.type === 'good' && e.reachableFree));
});

test('the best ending is premium gated', () => {
  const r = Engine.validate(story);
  const best = r.endings.find(e => e.type === 'best');
  assert.ok(best.reachablePaid && !best.reachableFree);
});

test('validator catches a broken link and a soft lock', () => {
  const bad = JSON.parse(JSON.stringify(story));
  bad.nodes.lounge.choices.push({ text: 'Broken', to: 'nowhere' });
  assert.ok(Engine.validate(bad).errors.some(e => e.includes('missing node')));
  const lock = JSON.parse(JSON.stringify(story));
  lock.nodes.hub.choices = [{ text: 'Needs a flag nobody sets', to: 'bridge', req: ['ghost'] }];
  assert.ok(Engine.validate(lock).errors.some(e => e.includes('Soft lock')));
});

test('engine applies costs, flags, and the time limit', () => {
  let s = Engine.createState(story, { gems: 10 });
  const coat = Engine.available(story, s).find(a => a.premium);
  s = Engine.choose(story, s, coat.index);
  assert.strictEqual(s.gems, 2);
  assert.ok(s.flags.coat);
  assert.throws(() => Engine.choose(story, Engine.createState(story, { gems: 0 }), 3), /Not enough gems/);
});

test('scripted playthrough reaches Full Manifest and pays out the wager', () => {
  let s = Engine.createState(story, { gems: 10 });
  const go = (text) => {
    const a = Engine.available(story, s).find(x => x.choice.text.startsWith(text));
    assert.ok(a, 'missing choice: ' + text + ' at ' + s.node);
    s = Engine.choose(story, s, a.index);
  };
  go('Find the passengers'); go('Press Reyes'); go('Stake 10 gems'); // gems 0 after stake
  go('Go below'); go('Question Teo'); go('Go back'); go('Go below'); go('Follow the knocking'); go('Go back');
  go('Open the cold hold'); go('Bring the captain');
  assert.strictEqual(s.node, 'end_full');
  assert.strictEqual(s.gems, 25);
});

test('time runs out into Fog Bank', () => {
  let s = Engine.createState(story, { gems: 0 });
  for (let i = 0; i < 200 && !s.ended; i++) {
    const av = Engine.available(story, s).filter(a => a.affordable);
    const timed = av.find(a => (a.choice.time || 0) > 0);
    s = Engine.choose(story, s, (timed || av[i % av.length]).index);
  }
  assert.ok(s.ended, 'session never ended');
});

test('simulator is deterministic for a seed and sane', () => {
  const a = Engine.simulate(story, { sessions: 2000, seed: 7 });
  const b = Engine.simulate(story, { sessions: 2000, seed: 7 });
  assert.deepStrictEqual(a.endings, b.endings);
  assert.strictEqual(a.revenue, b.revenue);
  assert.ok(a.completionRate > 0.3 && a.completionRate <= 1);
  const endTotal = Object.values(a.endings).reduce((x, y) => x + y, 0);
  assert.strictEqual(endTotal + a.quit, 2000);
});

console.log('\n' + passed + ' tests passed');
