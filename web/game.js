/* Dungeon of Code: game rules (pure, testable in Node). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Game = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SAVE_KEY = 'dungeon-of-code-v1';
  var START_HP = 10;
  var POTION_HEAL = 8;
  var HINT_COST = 1;
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  /* ---------- map ---------- */
  function parseFloor(floor) {
    var grid = [], ents = [], start = null, goal = null;
    floor.map.forEach(function (row, y) {
      var line = '';
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (ch === '@') { start = { x: x, y: y }; line += '.'; }
        else if (ch === '>' || ch === '*') { goal = { x: x, y: y, type: ch === '>' ? 'stairs' : 'flame' }; line += ch; }
        else if (floor.ents && floor.ents[ch]) {
          var def = floor.ents[ch];
          ents.push(Object.assign({}, def, { x: x, y: y }));
          line += '.';
        } else line += ch === '#' ? '#' : '.';
      }
      grid.push(line);
    });
    return { w: floor.map[0].length, h: floor.map.length, grid: grid, ents: ents, start: start, goal: goal };
  }

  function isWall(world, x, y) {
    if (x < 0 || y < 0 || x >= world.w || y >= world.h) return true;
    return world.grid[y][x] === '#';
  }

  function entAt(world, x, y) {
    for (var i = 0; i < world.ents.length; i++) {
      var e = world.ents[i];
      if (e.x === x && e.y === y) return e;
    }
    return null;
  }

  // Open doors and beaten monsters are gone; chests stay solid even when open.
  function entBlocks(e, done) {
    if (e.type === 'chest') return true;
    return !done[e.id];
  }

  /* Try to move one tile. Returns { type: 'move' | 'wall' | 'ent' | 'goal', ent }
   * and updates run.x / run.y when the hero moves. */
  function step(world, run, dir) {
    var d = DIRS[dir];
    if (!d) return { type: 'wall' };
    var nx = run.x + d[0], ny = run.y + d[1];
    if (isWall(world, nx, ny)) return { type: 'wall' };
    var e = entAt(world, nx, ny);
    if (e && entBlocks(e, run.done)) return { type: 'ent', ent: e };
    run.x = nx; run.y = ny;
    if (world.goal && nx === world.goal.x && ny === world.goal.y) return { type: 'goal', goal: world.goal };
    return { type: 'move' };
  }

  // Breadth-first search, used by tests to prove the map has no shortcuts.
  function reachable(world, done, from, to) {
    var seen = {}, q = [[from.x, from.y]];
    seen[from.x + ',' + from.y] = true;
    while (q.length) {
      var p = q.shift();
      if (p[0] === to.x && p[1] === to.y) return true;
      for (var k in DIRS) {
        var nx = p[0] + DIRS[k][0], ny = p[1] + DIRS[k][1], key = nx + ',' + ny;
        if (seen[key] || isWall(world, nx, ny)) continue;
        var e = entAt(world, nx, ny);
        if (e && entBlocks(e, done)) continue;
        seen[key] = true;
        q.push([nx, ny]);
      }
    }
    return false;
  }

  /* ---------- progress ---------- */
  function newRun(world, level) {
    return { level: level, x: world.start.x, y: world.start.y, done: {}, phase: {} };
  }

  function defaultSave() {
    return {
      v: 1, lvl: 1, xp: 0, hp: START_HP, maxHp: START_HP, mp: maxMp(1), potions: 0,
      unlocked: 0, cleared: [], solved: {}, drafts: {},
      run: null, muted: false, won: false, wins: 0
    };
  }

  function xpNeeded(lvl) { return 20 + 20 * lvl; }
  // Mana pays for hints. It refills on every new floor and every level-up.
  function maxMp(lvl) { return 4 + 2 * lvl; }

  function int(v, lo, hi, dflt) {
    v = Math.floor(Number(v));
    if (!isFinite(v)) return dflt;
    return Math.max(lo, Math.min(hi, v));
  }

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  /* Repair whatever came out of localStorage. Anything odd falls back to defaults. */
  function sanitize(raw, floors) {
    var s = defaultSave();
    if (!isObj(raw)) return s;
    var nFloors = floors.length;
    s.lvl = int(raw.lvl, 1, 99, 1);
    s.maxHp = int(raw.maxHp, START_HP, START_HP + 2 * 98, START_HP + 2 * (s.lvl - 1));
    s.hp = int(raw.hp, 1, s.maxHp, s.maxHp);
    s.xp = int(raw.xp, 0, xpNeeded(s.lvl) - 1, 0);
    s.mp = int(raw.mp, 0, maxMp(s.lvl), maxMp(s.lvl));
    s.potions = int(raw.potions, 0, 99, 0);
    s.unlocked = int(raw.unlocked, 0, nFloors - 1, 0);
    if (Array.isArray(raw.cleared)) {
      raw.cleared.forEach(function (c) {
        c = Math.floor(Number(c));
        if (c >= 0 && c < nFloors && s.cleared.indexOf(c) < 0) s.cleared.push(c);
      });
      s.cleared.sort(function (a, b) { return a - b; });
    }
    if (isObj(raw.solved)) Object.keys(raw.solved).forEach(function (k) { if (raw.solved[k] === true) s.solved[k] = true; });
    if (isObj(raw.drafts)) Object.keys(raw.drafts).forEach(function (k) {
      if (typeof raw.drafts[k] === 'string' && raw.drafts[k].length <= 20000) s.drafts[k] = raw.drafts[k];
    });
    s.muted = raw.muted === true;
    s.won = raw.won === true;
    s.wins = int(raw.wins, 0, 9999, 0);
    var r = raw.run;
    if (isObj(r)) {
      var lv = Math.floor(Number(r.level));
      if (lv >= 0 && lv <= s.unlocked) {
        var world = parseFloor(floors[lv]);
        var run = newRun(world, lv);
        var x = Math.floor(Number(r.x)), y = Math.floor(Number(r.y));
        if (isObj(r.done)) world.ents.forEach(function (e) { if (r.done[e.id] === true) run.done[e.id] = true; });
        if (isObj(r.phase)) world.ents.forEach(function (e) {
          if (e.puzzles.length > 1) run.phase[e.id] = int(r.phase[e.id], 0, e.puzzles.length - 1, 0);
        });
        if (!isWall(world, x, y) && !(entAt(world, x, y) && entBlocks(entAt(world, x, y), run.done))) { run.x = x; run.y = y; }
        s.run = run;
      }
    }
    return s;
  }

  function load(text, floors) {
    if (!text) return defaultSave();
    try { return sanitize(JSON.parse(text), floors); }
    catch (e) { return defaultSave(); }
  }

  function serialize(save) { return JSON.stringify(save); }

  /* Adds XP, levelling up as needed. Each level: +2 max HP and a full heal. */
  function gainXp(save, amount) {
    var ups = 0;
    save.xp += Math.max(0, amount | 0);
    while (save.xp >= xpNeeded(save.lvl)) {
      save.xp -= xpNeeded(save.lvl);
      save.lvl++;
      save.maxHp += 2;
      save.hp = save.maxHp;
      save.mp = maxMp(save.lvl);
      ups++;
    }
    return ups;
  }

  /* Takes damage. At 0 HP the hero faints: full HP and MP, back to the floor's start. */
  function hurt(save, world, amount) {
    save.hp -= Math.max(0, amount | 0);
    if (save.hp > 0) return false;
    save.hp = save.maxHp;
    save.mp = maxMp(save.lvl);
    if (save.run) { save.run.x = world.start.x; save.run.y = world.start.y; }
    return true;
  }

  function currentPuzzleId(ent, run) {
    var i = (run.phase && run.phase[ent.id]) || 0;
    return ent.puzzles[Math.min(i, ent.puzzles.length - 1)];
  }

  /* The player solved the entity's current puzzle. XP only the first time a
   * puzzle is ever solved. An opened chest gives a potion.
   * Returns { xp, ups, finished, phase, potion }. */
  function solve(save, ent) {
    var run = save.run;
    var pid = currentPuzzleId(ent, run);
    var first = !save.solved[pid];
    save.solved[pid] = true;
    var gained = first ? ent.xp : 0;
    var ups = gainXp(save, gained);
    var phase = (run.phase[ent.id] || 0) + 1;
    var finished = phase >= ent.puzzles.length;
    if (finished) run.done[ent.id] = true;
    else run.phase[ent.id] = phase;
    var potion = 0;
    if (finished && ent.type === 'chest') { save.potions++; potion = 1; }
    return { xp: gained, ups: ups, finished: finished, phase: phase, potion: potion };
  }

  /* Spend mana on a hint. Returns false when there is not enough. */
  function useHint(save) {
    if (save.mp < HINT_COST) return false;
    save.mp -= HINT_COST;
    return true;
  }

  /* Drink a potion: heals POTION_HEAL, never above max. Returns HP healed. */
  function usePotion(save) {
    if (save.potions < 1 || save.hp >= save.maxHp) return 0;
    var before = save.hp;
    save.hp = Math.min(save.maxHp, save.hp + POTION_HEAL);
    save.potions--;
    return save.hp - before;
  }

  function refillMana(save) { save.mp = maxMp(save.lvl); }

  /* Reached the stairs: mark the floor cleared and unlock the next one. */
  function clearFloor(save, nFloors) {
    var lv = save.run.level;
    if (save.cleared.indexOf(lv) < 0) { save.cleared.push(lv); save.cleared.sort(function (a, b) { return a - b; }); }
    save.unlocked = Math.min(nFloors - 1, Math.max(save.unlocked, lv + 1));
    return lv + 1 < nFloors ? lv + 1 : null;
  }

  return {
    SAVE_KEY: SAVE_KEY, DIRS: DIRS,
    parseFloor: parseFloor, isWall: isWall, entAt: entAt, entBlocks: entBlocks, step: step, reachable: reachable,
    newRun: newRun, defaultSave: defaultSave, sanitize: sanitize, load: load, serialize: serialize,
    POTION_HEAL: POTION_HEAL, HINT_COST: HINT_COST, maxMp: maxMp, useHint: useHint, usePotion: usePotion, refillMana: refillMana,
    xpNeeded: xpNeeded, gainXp: gainXp, hurt: hurt, currentPuzzleId: currentPuzzleId, solve: solve, clearFloor: clearFloor
  };
});
