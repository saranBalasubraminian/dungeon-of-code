'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Levels = require('../web/levels.js');
const Game = require('../web/game.js');
const Checker = require('../web/checker.js');

const CHECKER_SRC = fs.readFileSync(path.join(__dirname, '../web/checker.js'), 'utf8');

/* Runs the checker inside a fresh vm context with a time limit: the Node
 * stand-in for the browser's Web Worker + terminate(). */
function runSandboxed(puzzle, code, timeout = 500) {
  const ctx = vm.createContext({});
  vm.runInContext(CHECKER_SRC, ctx);
  ctx.__p = JSON.parse(JSON.stringify(Checker.publicPuzzle(puzzle), (k, v) => v === undefined ? '__undef__' : v));
  // JSON drops undefined; restore it for tests like safeLength(undefined).
  vm.runInContext(`(function fix(o){ for (const k in o) { if (o[k] === '__undef__') o[k] = undefined; else if (o[k] && typeof o[k] === 'object') fix(o[k]); } })(__p)`, ctx);
  ctx.__c = code;
  try {
    return JSON.parse(vm.runInContext('JSON.stringify(Checker.runPuzzle(__p, __c))', ctx, { timeout }));
  } catch (e) {
    if (e && e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') return { status: 'timeout' };
    throw e;
  }
}

const floors = Levels.floors;
const puzzles = Levels.puzzles;

/* ---------- content ---------- */
test('there are 10 floors and every entity points at real puzzles', () => {
  assert.equal(floors.length, 10);
  const used = new Set();
  floors.forEach((f, i) => {
    for (const ch in f.ents) {
      const e = f.ents[ch];
      assert.ok(e.puzzles.length >= 1, `floor ${i + 1} ${e.name}`);
      e.puzzles.forEach(p => { assert.ok(puzzles[p], `missing puzzle ${p}`); assert.ok(!used.has(p), `puzzle ${p} used twice`); used.add(p); });
    }
  });
  assert.deepEqual([...used].sort(), Object.keys(puzzles).sort(), 'every puzzle is used somewhere');
});

test('every puzzle has a brief, starter, two hints, visible and hidden tests', () => {
  for (const [id, p] of Object.entries(puzzles)) {
    assert.ok(p.title && p.brief && typeof p.starter === 'string', id);
    assert.ok(p.hints.length >= 2, id + ' hints');
    assert.ok(p.tests.some(t => !t.hidden), id + ' has a visible test');
    assert.ok(p.tests.some(t => t.hidden), id + ' has a hidden test');
  }
});

test('every reference solution passes every test (sandboxed)', () => {
  for (const [id, p] of Object.entries(puzzles)) {
    const r = runSandboxed(p, p.solution);
    assert.equal(r.status, 'pass', `${id}: ${JSON.stringify(r.tests.filter(t => !t.pass))}`);
  }
});

test('every starter code fails', () => {
  for (const [id, p] of Object.entries(puzzles)) {
    const r = runSandboxed(p, p.starter);
    assert.notEqual(r.status, 'pass', id);
  }
});

test('the browser-style run (no vm) agrees with the sandboxed run', () => {
  for (const p of Object.values(puzzles)) {
    assert.equal(Checker.runPuzzle(Checker.publicPuzzle(p), p.solution).status, 'pass', p.id);
  }
});

/* ---------- runner ---------- */
const sumTo = puzzles['l4-bat'];

test('an infinite loop is stopped by the time limit', () => {
  const t0 = Date.now();
  const r = runSandboxed(sumTo, 'function sumTo(n) { while (true) {} }', 300);
  assert.equal(r.status, 'timeout');
  assert.ok(Date.now() - t0 < 3000);
  const top = runSandboxed(sumTo, 'for (;;) {}', 300);
  assert.equal(top.status, 'timeout');
});

test('syntax errors are reported without running anything', () => {
  const r = runSandboxed(sumTo, 'function sumTo(n) { return n +; }');
  assert.equal(r.status, 'syntax');
  assert.match(r.error, /SyntaxError/);
  assert.ok(r.tests.every(t => !t.pass));
});

test('a thrown error is reported cleanly, per test and at top level', () => {
  const r = runSandboxed(sumTo, 'function sumTo(n) { throw new Error("boom"); }');
  assert.equal(r.status, 'fail');
  assert.equal(r.tests[0].error, 'Error: boom');
  const top = runSandboxed(sumTo, 'undefinedThing.x = 1;');
  assert.equal(top.status, 'error');
  assert.match(top.error, /ReferenceError/);
  const odd = runSandboxed(sumTo, 'throw 42;');
  assert.equal(odd.error, 'Error: 42');
});

test('console.log output is captured, formatted and capped', () => {
  const r = runSandboxed(sumTo, 'console.log("hi", 1, [1, "a"], { k: null }, undefined);\nfunction sumTo(n){ return 0; }');
  assert.deepEqual(r.logs, ['hi 1 [1, "a"] { k: null } undefined']);
  const many = runSandboxed(sumTo, 'for (let i = 0; i < 1000; i++) console.log("x".repeat(1000));');
  assert.equal(many.logs.length, 200);
  assert.ok(many.logs[0].length <= 301);
});

test('hidden tests do not reveal the expected value', () => {
  const r = runSandboxed(sumTo, 'function sumTo(n) { return 0; }');
  const hidden = r.tests.filter(t => t.hidden);
  assert.ok(hidden.length > 0);
  assert.ok(hidden.every(t => t.expected === null));
  assert.ok(r.tests.filter(t => !t.hidden).every(t => typeof t.expected === 'string'));
});

test('code checks ignore comments', () => {
  const door = puzzles['l4-door'];
  const r = runSandboxed(door, '// for (let i...\nconsole.log("1\\n2\\n3\\n4\\n5");');
  const loopCheck = r.tests.find(t => t.label === 'uses a loop');
  assert.equal(loopCheck.pass, false);
  assert.equal(r.status, 'fail');
  assert.equal(Checker.stripComments('a /* b */ "// keep" // c\nd'), 'a  "// keep" \nd');
});

test('the player cannot change test arguments between tests', () => {
  const p = { tests: [
    { call: 'f', args: [[1, 2]], expected: 2 },
    { call: 'f', args: [[1, 2]], expected: 2 }
  ] };
  const r = runSandboxed(p, 'function f(a) { const n = a.length; a.push(9); return n; }');
  assert.equal(r.status, 'pass');
});

test('missing function and wrong types fail with a helpful message', () => {
  const r = runSandboxed(sumTo, 'function sumTwo(n) { return 1; }');
  assert.match(r.tests[0].error, /sumTo is not a function/);
  const t = runSandboxed(puzzles['l1-door'], 'let key = "42";');
  assert.equal(t.tests[0].pass, false);
  assert.equal(t.tests[0].got, '"42"');
});

test('equal() compares deeply', () => {
  assert.ok(Checker.equal({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }));
  assert.ok(!Checker.equal({ a: 1 }, { a: 1, b: undefined }));
  assert.ok(!Checker.equal([1, 2], { 0: 1, 1: 2 }));
  assert.ok(Checker.equal(NaN, NaN));
  assert.ok(!Checker.equal(1, '1'));
});

/* ---------- maps ---------- */
test('every map is 20x12, closed, has a start, a goal and a puzzle on the way', () => {
  floors.forEach((f, i) => {
    assert.equal(f.map.length, 12, `floor ${i + 1} rows`);
    f.map.forEach((row, y) => assert.equal(row.length, 20, `floor ${i + 1} row ${y}`));
    const w = Game.parseFloor(f);
    assert.ok(w.start, `floor ${i + 1} start`);
    assert.ok(w.goal, `floor ${i + 1} goal`);
    assert.equal(w.goal.type, i === floors.length - 1 ? 'flame' : 'stairs');
    for (let x = 0; x < 20; x++) { assert.ok(Game.isWall(w, x, 0)); assert.ok(Game.isWall(w, x, 11)); }
    for (let y = 0; y < 12; y++) { assert.ok(Game.isWall(w, 0, y)); assert.ok(Game.isWall(w, 19, y)); }
  });
});

test('no shortcuts: the goal needs every door and monster, never a chest', () => {
  floors.forEach((f, i) => {
    const w = Game.parseFloor(f);
    const required = w.ents.filter(e => e.type !== 'chest');
    const allDone = {};
    w.ents.forEach(e => { allDone[e.id] = true; });
    assert.ok(Game.reachable(w, allDone, w.start, w.goal), `floor ${i + 1} solvable`);
    required.forEach(e => {
      const missing = Object.assign({}, allDone, { [e.id]: false });
      assert.ok(!Game.reachable(w, missing, w.start, w.goal), `floor ${i + 1}: ${e.name} can be skipped`);
    });
    w.ents.filter(e => e.type === 'chest').forEach(c => {
      // the chest itself must be next to a reachable floor tile
      const near = Object.values(Game.DIRS).some(([dx, dy]) => !Game.isWall(w, c.x + dx, c.y + dy) && Game.reachable(w, Object.assign({}, allDone, { [c.id]: false }), w.start, { x: c.x + dx, y: c.y + dy }));
      assert.ok(near, `floor ${i + 1} chest reachable`);
    });
  });
});

test('step: walls stop you, entities are bumped, the goal is detected', () => {
  const w = Game.parseFloor(floors[0]);
  const run = Game.newRun(w, 0);
  assert.deepEqual([run.x, run.y], [3, 2]);
  run.x = 1; run.y = 1;
  assert.equal(Game.step(w, run, 'up').type, 'wall');
  assert.deepEqual([run.x, run.y], [1, 1]);
  assert.equal(Game.step(w, run, 'right').type, 'move');
  assert.equal(run.x, 2);
  run.x = 6; run.y = 5;
  const bump = Game.step(w, run, 'right');
  assert.equal(bump.type, 'ent');
  assert.equal(bump.ent.name, 'Syntax Imp');
  assert.equal(run.x, 6, 'bumping does not move you');
  run.done.m = true;
  assert.equal(Game.step(w, run, 'right').type, 'move', 'beaten monster is gone');
  run.done.d = true;
  run.x = 16; run.y = 3;
  assert.equal(Game.step(w, run, 'down').type, 'goal');
});

test('an opened chest still blocks the way', () => {
  const w = Game.parseFloor(floors[1]);
  const chest = w.ents.find(e => e.type === 'chest');
  const run = Game.newRun(w, 1);
  run.done[chest.id] = true;
  run.x = chest.x + 1; run.y = chest.y;
  assert.equal(Game.step(w, run, 'left').type, 'ent');
});

/* ---------- progress ---------- */
test('XP levels you up: +2 max HP and a full heal', () => {
  const s = Game.defaultSave();
  s.hp = 3;
  assert.equal(Game.gainXp(s, 39), 0);
  assert.equal(Game.gainXp(s, 1), 1);
  assert.equal(s.lvl, 2);
  assert.equal(s.xp, 0);
  assert.equal(s.maxHp, 12);
  assert.equal(s.hp, 12);
  assert.equal(Game.gainXp(s, 60 + 80), 2);
  assert.equal(s.lvl, 4);
});

test('solve: XP only the first time, boss phases, chest gives a potion', () => {
  const w = Game.parseFloor(floors[9]);
  const s = Game.defaultSave();
  s.run = Game.newRun(w, 9);
  const boss = w.ents[0];
  assert.equal(Game.currentPuzzleId(boss, s.run), 'l10-b1');
  let r = Game.solve(s, boss);
  assert.equal(r.finished, false);
  assert.equal(Game.currentPuzzleId(boss, s.run), 'l10-b2');
  Game.solve(s, boss);
  r = Game.solve(s, boss);
  assert.equal(r.finished, true);
  assert.equal(s.run.done.B, true);

  const w2 = Game.parseFloor(floors[1]);
  s.run = Game.newRun(w2, 1);
  const chest = w2.ents.find(e => e.type === 'chest');
  const potions = s.potions;
  r = Game.solve(s, chest);
  assert.equal(r.xp, 15);
  assert.equal(r.potion, 1);
  assert.equal(s.potions, potions + 1);
  s.run = Game.newRun(w2, 1);
  assert.equal(Game.solve(s, chest).xp, 0, 'replaying gives no XP');
});

test('mana pays for hints and refills on level-up; potions heal up to max', () => {
  const s = Game.defaultSave();
  assert.equal(s.mp, Game.maxMp(1));
  for (let i = 0; i < Game.maxMp(1); i++) assert.equal(Game.useHint(s), true);
  assert.equal(s.mp, 0);
  assert.equal(Game.useHint(s), false, 'no mana, no hint');
  Game.gainXp(s, Game.xpNeeded(1));
  assert.equal(s.mp, Game.maxMp(2), 'level-up refills mana');
  s.mp = 1; Game.refillMana(s);
  assert.equal(s.mp, Game.maxMp(2));
  s.hp = 2; s.potions = 1;
  assert.equal(Game.usePotion(s), Game.POTION_HEAL);
  assert.equal(s.potions, 0);
  assert.equal(Game.usePotion(s), 0, 'no potions left');
  s.potions = 1; s.hp = s.maxHp - 1;
  assert.equal(Game.usePotion(s), 1, 'never heals past max');
  s.potions = 1;
  assert.equal(Game.usePotion(s), 0, 'not wasted at full HP');
  assert.equal(s.potions, 1);
});

test('fainting at 0 HP refills HP and sends you back to the start', () => {
  const w = Game.parseFloor(floors[0]);
  const s = Game.defaultSave();
  s.run = Game.newRun(w, 0);
  s.run.x = 6; s.run.y = 5;
  assert.equal(Game.hurt(s, w, 3), false);
  assert.equal(s.hp, 7);
  s.mp = 0;
  assert.equal(Game.hurt(s, w, 7), true);
  assert.equal(s.hp, s.maxHp);
  assert.equal(s.mp, Game.maxMp(s.lvl));
  assert.deepEqual([s.run.x, s.run.y], [w.start.x, w.start.y]);
});

test('clearing floors unlocks the next and the last returns null', () => {
  const s = Game.defaultSave();
  s.run = { level: 0 };
  assert.equal(Game.clearFloor(s, 10), 1);
  assert.equal(s.unlocked, 1);
  assert.deepEqual(s.cleared, [0]);
  s.run = { level: 9 };
  assert.equal(Game.clearFloor(s, 10), null);
  assert.equal(s.unlocked, 9);
});

test('save round-trips', () => {
  const w = Game.parseFloor(floors[3]);
  const s = Game.defaultSave();
  Game.gainXp(s, 50);
  s.unlocked = 3; s.cleared = [0, 1, 2];
  s.solved['l1-door'] = true;
  s.drafts['l4-bat'] = 'function sumTo(n) {}';
  s.run = Game.newRun(w, 3);
  s.run.done.d = true;
  s.run.x = 7; s.run.y = 5;
  s.muted = true;
  const back = Game.load(Game.serialize(s), floors);
  assert.deepEqual(back, JSON.parse(JSON.stringify(s)));
});

test('malformed saves fall back safely', () => {
  assert.deepEqual(Game.load('{not json', floors), Game.defaultSave());
  assert.deepEqual(Game.load('null', floors), Game.defaultSave());
  assert.deepEqual(Game.load('[1,2]', floors), Game.defaultSave());
  const s = Game.load(JSON.stringify({
    lvl: 'abc', hp: 9999, mp: -3, potions: 1e6, maxHp: -5, xp: 1e9, unlocked: 50, cleared: [0, 0, 'x', 99, 2],
    solved: { a: 'yes', b: true }, drafts: { a: 5, b: 'ok' }, muted: 'true',
    run: { level: 9, x: 0, y: 0, done: { nope: true }, phase: { B: 99 } }
  }), floors);
  assert.equal(s.lvl, 1);
  assert.equal(s.maxHp, 10);
  assert.equal(s.hp, 10);
  assert.equal(s.xp, 39);
  assert.equal(s.mp, 0);
  assert.equal(s.potions, 99);
  assert.equal(s.unlocked, 9);
  assert.deepEqual(s.cleared, [0, 2]);
  assert.deepEqual(s.solved, { b: true });
  assert.deepEqual(s.drafts, { b: 'ok' });
  assert.equal(s.muted, false);
  assert.deepEqual([s.run.x, s.run.y], [2, 2], 'position inside a wall resets to the start');
  assert.deepEqual(s.run.done, {});
  assert.equal(s.run.phase.B, 2);
  const locked = Game.load(JSON.stringify({ unlocked: 1, run: { level: 5 } }), floors);
  assert.equal(locked.run, null, 'cannot resume a floor that is not unlocked');
});

test('every sprite is a clean rectangle using known colours', () => {
  const ctx = vm.createContext({ Game });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../web/render.js'), 'utf8'), ctx);
  const { SPR, PAL } = ctx.Render;
  for (const [name, rows] of Object.entries(SPR)) {
    const w = rows[0].length;
    rows.forEach((r, i) => assert.equal(r.length, w, `${name} row ${i}`));
    for (const ch of rows.join('')) assert.ok(ch === '.' || PAL[ch], `${name} uses unknown colour ${ch}`);
  }
  for (const f of floors) for (const e of Object.values(f.ents)) {
    if (e.sprite) assert.ok(SPR[e.sprite], `missing sprite ${e.sprite}`);
    if (e.pal) for (const k of Object.keys(e.pal)) assert.ok(PAL[k], `palette override for unknown key ${k}`);
  }
});
