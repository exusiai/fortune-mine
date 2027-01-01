const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const routes = require('./routes.json');
const recoveries = require('./recovery-routes.json');

const sandbox = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'), sandbox);
const { create } = sandbox.Mine;
const tick = 1 / 120;
const order = ['bag', 'ingot', 'jade'];
const round = n => Number(n.toFixed(3));
const direction = (value, old) => Math.sign(value - old);
const findItem = (state, kind) => state.items.find(item => item.kind === kind);
const rows = state => state.bars.filter(bar => bar.x === 0);
const contains = (bar, p) =>
  p.x >= bar.x && p.x <= bar.x + bar.w && p.y >= bar.y && p.y <= bar.y + bar.h;

function at(level, time) {
  const game = create(level);
  game.step(time);
  return game;
}

function playShot(game, time) {
  game.step(time - game.state.time);
  const launch = game.state;
  assert.ok(Math.abs(launch.time - time) < 1e-8, 'absolute launch timestamp');
  assert.equal(launch.phase, 'aim');
  assert.equal(game.fire(), true);
  assert.equal(game.state.left, launch.left - 1);
  assert.equal(game.fire(), false, 'no repeat firing during launch');

  const crossings = new Map();
  let impact = game.state;
  while (impact.phase === 'out') {
    const previous = impact;
    game.step(tick);
    impact = game.state;
    assert.ok(impact.time - time < 1, 'flight is bounded');
    for (const [index, row] of rows(impact).entries()) {
      if (previous.tip.y >= row.y || impact.tip.y < row.y) continue;
      const right = impact.bars[index * 2 + 1];
      crossings.set(row.y, {
        t: round(impact.time), x: round(impact.tip.x),
        gap: [round(row.w), round(right.x)],
        direction: direction(row.w, rows(previous)[index].w)
      });
    }
  }
  assert.equal(impact.phase, 'back');
  assert.equal(game.fire(), false, 'no repeat firing while reeling in');
  while (game.state.phase === 'back') {
    assert.ok(game.state.time - time < 2, 'return is bounded');
    game.step(tick);
  }
  assert.equal(game.state.cargo, null);
  assert.equal(game.state.left, launch.left - 1);
  const movingKind = launch.next && impact.cargo === launch.next ? impact.cargo : null;
  const now = findItem(launch, movingKind);
  const before = now && findItem(at(launch.level, time - tick).state, movingKind);
  const movement = before ? [direction(now.x, before.x), direction(now.y, before.y)] : [0, 0];
  return { launch, impact, crossings, movement };
}

function replay(level, times, report) {
  const game = create(level);
  times.forEach((time, i) => {
    const { launch, impact, crossings, movement } = playShot(game, time);
    assert.equal(launch.next, order[i]);
    assert.equal(impact.cargo, order[i]);
    assert.equal(game.state.combo, i + 1);
    assert.equal(game.state.next, order[i + 1] || null);
    for (const { x, gap } of crossings.values()) assert.ok(x > gap[0] && x < gap[1]);
    if (report) report({
      fire: round(time), cargo: impact.cargo, impact: round(impact.time),
      movement, wind: round(launch.wind), gates: [...crossings.values()]
    });
  });
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.left, level <= 5 ? 1 : 0);
  assert.equal(game.fire(), false);
  return game.state;
}

test('ten upgraded levels win via normal play and have usable release windows', t => {
  assert.equal(routes.length, 10);
  const hookNames = new Set();
  routes.forEach((times, i) => {
    assert.equal(times.length, 3);
    const level = i + 1;
    const log = [];
    const state = replay(level, times, shot => log.push(shot));
    hookNames.add(state.hookName);
    t.diagnostic(JSON.stringify({ level, name: state.name, phase: state.phase, left: state.left, shots: log }));
    // Check each individual shot around its recorded release, leaving the other two unchanged.
    times.forEach((_, shot) => {
      for (const offset of [-4, 4]) {
        replay(level, times.map((time, index) => index === shot ? time + offset * tick : time));
      }
    });
  });
  assert.equal(hookNames.size, 10);
});

test('all five introductory levels offer two of each treasure and permit one mistake', () => {
  recoveries.forEach((times, i) => {
    const game = create(i + 1);
    assert.equal(game.state.maxShots, 4);
    for (const kind of order) assert.ok(game.state.items.filter(item => item.kind === kind).length >= 2);
    times.forEach((time, shot) => {
      const { impact } = playShot(game, time);
      if (shot) {
        assert.equal(impact.cargo, order[shot - 1]);
        return;
      }
      if (!i) assert.equal(impact.cargo, 'jade');
      assert.match(impact.feedback, /^很遗憾.*还可继续/);
      assert.equal(game.state.next, 'bag');
      assert.equal(game.state.phase, 'aim');
    });
    assert.equal(game.state.phase, 'won');
    assert.equal(game.state.left, 0);
    assert.equal(game.state.next, null);
    assert.equal(game.fire(), false);
  });
});

test('the second miss fails even with unused hooks; retry restores all four hooks', () => {
  const game = create(1);
  assert.match(playShot(game, 0).impact.feedback, /顺序错.*还可继续/);
  const { impact } = playShot(game, game.state.time);
  assert.match(impact.feedback, /剩余出钩不足/);
  assert.equal(game.state.left, 2);
  assert.equal(game.state.phase, 'lost');
  assert.equal(game.fire(), false);
  const stopped = game.state;
  game.step(10);
  assert.deepEqual(game.state, stopped);
  assert.equal(replay(1, routes[0]).hookName, stopped.hookName);
  assert.equal(create(1).state.left, 4);
  assert.notEqual(create(2).state.hookName, stopped.hookName);
});

test('duplicates, empty throws and rocks spend a shot and explain the miss immediately', () => {
  const game = create(1);
  playShot(game, 1);
  const repeat = playShot(game, 607 / 120).impact;
  assert.equal(repeat.cargo, 'bag');
  assert.match(repeat.feedback, /^很遗憾.*重复/);
  assert.equal(game.state.combo, 0);
  assert.equal(game.state.next, 'ingot');
  assert.equal(playShot(game, 910 / 120).impact.cargo, 'ingot');
  assert.equal(game.state.next, 'jade');
  assert.equal(game.state.phase, 'aim');
  playShot(game, game.state.time);
  assert.equal(game.state.phase, 'lost');

  const empty = playShot(create(1), 1.85).impact;
  assert.equal(empty.cargo, null);
  assert.match(empty.feedback, /^很遗憾.*空钩/);
  for (const [level, time] of [[3, 0], [10, 129 / 120]]) {
    const rock = playShot(create(level), time).impact;
    assert.equal(rock.cargo, 'rock');
    assert.match(rock.feedback, /^很遗憾.*石头/);
  }
});

test('later levels retain three shots and no recoverable misses', () => {
  for (let level = 6; level <= 10; level++) {
    const game = create(level);
    assert.equal(game.state.maxShots, 3);
    assert.equal(game.state.items.filter(item => item.kind === 'bag').length, 2);
    for (const kind of ['ingot', 'jade']) assert.equal(game.state.items.filter(item => item.kind === kind).length, 1);
    for (let i = 0; i < 3; i++) playShot(game, game.state.time);
    assert.equal(game.state.phase, 'lost');
    assert.equal(game.state.left, 0);
  }
});

test('horizontal movement reverses, deep items counter-move, and jade makes an ellipse', () => {
  const get = (level, time, kind) => findItem(at(level, time).state, kind);
  assert.ok(get(2, .4, 'ingot').x > get(2, .2, 'ingot').x);
  assert.ok(get(2, 2, 'ingot').x < get(2, 1.6, 'ingot').x);
  assert.ok(get(4, .4, 'ingot').x > get(4, .2, 'ingot').x);
  assert.ok(get(4, .4, 'jade').x < get(4, .2, 'jade').x);
  const [start, turn, after] = [0, 1.25, 2].map(time => get(8, time, 'jade'));
  assert.ok(turn.x < start.x && turn.x < after.x);
  assert.ok(start.y < turn.y && turn.y < after.y);
});

test('offset gates shift independently and either gold-lock row can stop a shot', () => {
  for (const [level, time] of [[7, .1], [9, 1.5]]) {
    const left = rows(at(level, time).state);
    const right = rows(at(level, time + .1).state);
    assert.equal(left.length, 2);
    assert.ok(right[0].w > left[0].w);
    assert.ok(right[1].w < left[1].w);
  }
  for (const [time, row] of [[64 / 120, 466], [.35, 562]]) {
    const { impact } = playShot(create(9), time);
    assert.equal(impact.cargo, null);
    assert.match(impact.feedback, /^很遗憾.*石门/);
    assert.equal(impact.bars.find(bar => contains(bar, impact.tip)).y, row);
  }
});

test('curved preview and marker match the flying hook, with positive and negative wind', () => {
  assert.ok(at(6, 0).state.wind > 0);
  assert.ok(at(6, 4).state.wind < 0);
  for (const level of [6, 7, 9, 10]) {
    const time = routes[level - 1][2];
    const game = create(level);
    for (const shot of routes[level - 1].slice(0, 2)) playShot(game, shot);
    game.step(time - game.state.time);
    const { angle, origin, preview, marker, wind } = game.state;
    assert.ok(preview.length > 5);
    const last = preview.at(-1);
    assert.equal(Math.sign(last.x - (origin.x + Math.tan(angle) * (last.y - origin.y))), Math.sign(wind));
    if (level >= 9) {
      assert.equal(marker.y, game.state.bars[0].y);
      assert.ok(preview.some(dot => dot.x === marker.x && dot.y === marker.y));
    }
    game.fire();
    let checked = 0;
    while (game.state.phase === 'out') {
      const before = game.state.tip;
      game.step(tick);
      const after = game.state.tip;
      for (const dot of preview) {
        if (dot.y <= before.y || dot.y > after.y) continue;
        const fraction = (dot.y - before.y) / (after.y - before.y);
        assert.ok(Math.abs(dot.x - (before.x + (after.x - before.x) * fraction)) < .01);
        checked++;
      }
    }
    assert.ok(checked > 5);
  }
});

test('upgrades extend the preview, change travel time and ease the target sweep', () => {
  assert.ok(create(2).state.preview.at(-1).y > create(1).state.preview.at(-1).y);
  assert.ok(create(7).state.preview.at(-1).y > create(6).state.preview.at(-1).y);
  const [base, reel, fast] = [3, 4, 5].map(level => {
    const game = create(level);
    const { launch, impact } = playShot(game, 1.1);
    assert.equal(impact.cargo, 'bag');
    return { out: impact.time - launch.time, back: game.state.time - impact.time };
  });
  assert.equal(base.out, reel.out);
  assert.ok(reel.back < base.back);
  assert.ok(fast.out < reel.out);
  assert.ok(at(8, 1.35).state.angle < at(7, 1.35).state.angle);
});

test('different frame partitions produce identical states; snapshots cannot mutate the engine', () => {
  const whole = create(10);
  const split = create(10);
  let previous = 0;
  for (const timestamp of routes[9]) {
    const elapsed = timestamp - previous;
    whole.step(elapsed);
    for (let i = 0; i < 24; i++) {
      split.step(elapsed * (i % 2 ? 1 : 3) / 48);
    }
    assert.deepEqual(split.state, whole.state);
    assert.equal(whole.fire(), true);
    assert.equal(split.fire(), true);
    previous = timestamp;
  }
  whole.step(2);
  split.step(2);
  assert.deepEqual(split.state, whole.state);
  assert.equal(whole.state.phase, 'won');
  const snapshot = whole.state;
  snapshot.origin.x = 0;
  snapshot.tip.x = 0;
  snapshot.items.length = 0;
  snapshot.bars[0].w = 0;
  assert.notEqual(whole.state.origin.x, 0);
  assert.notEqual(whole.state.tip.x, 0);
  assert.ok(whole.state.items.length > 0 && whole.state.bars[0].w > 0);
});
