// End-to-end check of Dungeon of Code in a real (headless) Edge or Chrome,
// driven over the DevTools protocol with real key and mouse events.
// Usage: node tests/e2e/browser.js <debug-port> <app-url> <screenshot-dir>
// Start the browser first with --remote-debugging-port=<debug-port> and a
// throwaway --user-data-dir, and serve web/ (npm start).
'use strict';
const fs = require('fs');
const [port, url, outDir] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map(), problems = [];
  ws.addEventListener('message', (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') problems.push('EXCEPTION ' + JSON.stringify(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) problems.push('CONSOLE ' + msg.params.args.map((a) => a.value || a.description).join(' '));
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') problems.push('LOG ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
  });
  const send = (method, params = {}) => new Promise((resolve) => { const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error('eval failed: ' + expr.slice(0, 80) + ' ' + JSON.stringify(r.result.exceptionDetails));
    return r.result.result.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.result.data, 'base64'));
  };
  let failures = 0, passes = 0;
  const check = (label, cond, detail) => {
    console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''}`);
    if (cond) passes++; else { failures++; process.exitCode = 1; }
  };
  const waitFor = async (expr, ms = 4000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await evaluate(expr)) return true; await sleep(50); }
    return false;
  };
  const KEYS = { up: ['ArrowUp', 38], down: ['ArrowDown', 40], left: ['ArrowLeft', 37], right: ['ArrowRight', 39], Escape: ['Escape', 27] };
  const press = async (name) => {
    const [key, code] = KEYS[name];
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key, windowsVirtualKeyCode: code });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
  };
  const walk = async (dir) => { await press(dir); await waitFor('!__doc.moving', 2000); };
  const clickEl = async (selector) => {
    const box = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  };
  const state = () => evaluate('__doc.save');
  const setCode = (code) => evaluate(`(() => { const t = document.getElementById('code'); t.value = ${JSON.stringify(code)}; t.dispatchEvent(new Event('input')); })()`);
  const run = async () => {
    await clickEl('#runBtn');
    await waitFor(`!document.getElementById('status').classList.contains('busy') && document.getElementById('status').textContent !== ''`, 5000);
    return evaluate(`document.getElementById('status').textContent`);
  };

  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(500); await waitFor(`typeof __doc !== 'undefined' && document.readyState === 'complete'`, 8000); await sleep(300);

  /* ---------- title ---------- */
  check('title screen shows', await evaluate(`!document.getElementById('title').hidden && __doc.mode === 'title'`));
  check('both bundled pixel fonts load', await evaluate(`document.fonts.ready.then(() => Promise.all(['12px "Press Start 2P"', '20px VT323'].map(f => document.fonts.load(f)))).then(r => r.every(x => x.length > 0))`));
  check('no CONTINUE on a fresh save', await evaluate(`document.getElementById('continueBtn').hidden`));
  await shot('1-title');
  await clickEl('#newBtn');
  await sleep(300);
  check('NEW GAME starts floor 1', (await evaluate('__doc.mode')) === 'play' && (await state()).run.level === 0);

  /* ---------- walking ---------- */
  let s = await state();
  check('hero starts at (3,2)', s.run.x === 3 && s.run.y === 2, [s.run.x, s.run.y]);
  await walk('up'); await walk('up');
  s = await state();
  check('walking into a wall stops you', s.run.x === 3 && s.run.y === 1, [s.run.x, s.run.y]);
  for (const d of ['down', 'down', 'down', 'down', 'right', 'right', 'right']) await walk(d);
  s = await state();
  check('arrow keys walk the hero to (6,5)', s.run.x === 6 && s.run.y === 5, [s.run.x, s.run.y]);
  await press('right');
  check('bumping the imp opens a battle', await waitFor(`__doc.mode === 'encounter' && __doc.enc.name === 'Syntax Imp'`));
  check('the battle scene replaces the map', (await evaluate('__doc.scene && __doc.scene.type')) === 'monster');
  const mp0 = (await state()).mp;
  await clickEl('#hintBtn');
  check('a hint costs 1 MP and appears in the tome', (await state()).mp === mp0 - 1 && (await evaluate(`document.querySelectorAll('#hints li').length`)) === 1, [(await state()).mp, mp0]);
  check('starter code is in the editor', (await evaluate(`document.getElementById('code').value`)).includes('let hero'));
  check('arrow keys in the editor do not move the hero', await (async () => { await press('left'); const t = await state(); return t.run.x === 6; })());

  /* ---------- editor: tab inserts spaces ---------- */
  await evaluate(`(() => { const t = document.getElementById('code'); t.focus(); t.value = ''; t.dispatchEvent(new Event('input')); })()`);
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.insertText', { text: 'x' });
  check('Tab inserts two spaces in the editor', (await evaluate(`document.getElementById('code').value`)) === '  x');

  /* ---------- wrong answer ---------- */
  const hp0 = (await state()).hp;
  await setCode('let hero = "Bit";\nlet power = 20;\n');
  let st = await run();
  s = await state();
  check('the demon strikes back in the battle scene', (await evaluate('__doc.scene.anim')) === 'hurt');
  check('wrong answer: tests fail and the imp hits (HP -1)', /0 OF 3 TESTS PASSED/.test(st) && s.hp === hp0 - 1, [st, s.hp]);
  check('wrong answer shows expected vs got', (await evaluate(`document.querySelector('#tests li.fail .detail').textContent`)).includes('expected "Byte", got "Bit"'));
  check('hidden test hides its expected value', await evaluate(`[...document.querySelectorAll('#tests li')].filter(li => li.querySelector('.hid')).every(li => !/expected/.test(li.textContent))`));

  /* ---------- syntax error ---------- */
  await setCode('let hero = ;');
  st = await run();
  s = await state();
  check('syntax error fizzles and costs no HP', /FIZZLED/.test(st) && /SyntaxError/.test(st) && s.hp === hp0 - 1, [st.slice(0, 60), s.hp]);

  /* ---------- infinite loop ---------- */
  await setCode('let hero = "Byte";\nwhile (true) {}\n');
  await clickEl('#runBtn');
  await sleep(400);
  const t0 = Date.now();
  const busy = await evaluate(`document.getElementById('runBtn').disabled`);
  const rt = Date.now() - t0;
  check('page stays responsive while an endless loop runs', busy && rt < 300, rt + 'ms');
  await waitFor(`/TIME LIMIT/.test(document.getElementById('status').textContent)`, 5000);
  st = await evaluate(`document.getElementById('status').textContent`);
  s = await state();
  check('endless loop is stopped after the time limit (HP -1)', /TIME LIMIT/.test(st) && s.hp === hp0 - 2, [st.slice(0, 40), s.hp]);

  /* ---------- HTML in output is text ---------- */
  await setCode('console.log("<img src=x onerror=window.__pwned=1><b>bold</b>");\nlet hero = "Byte";\nlet power = 7 * 3;\n');
  // run but expect pass; check console before the panel closes
  await clickEl('#runBtn');
  await waitFor(`document.getElementById('status').classList.contains('good')`, 5000);
  check('HTML printed by code is shown as text', await evaluate(`document.getElementById('console').textContent.includes('<b>bold</b>') && !document.querySelector('#console img, #console b') && window.__pwned === undefined`));

  /* ---------- correct answer ---------- */
  s = await state();
  check('correct answer: imp vanquished, +20 XP', s.run.done.m === true && s.xp === 20, [s.run.done, s.xp]);
  check('the hero attacks in the battle scene', (await evaluate('__doc.scene && __doc.scene.anim')) === 'attack');
  check('all tests show PASS', await evaluate(`document.querySelectorAll('#tests li.pass').length === 3`));
  check('panel closes and play resumes', await waitFor(`__doc.mode === 'play' && document.getElementById('encounter').hidden`, 4000));
  check('quest log ticks the imp', await evaluate(`document.querySelector('#questList li.done') !== null`));
  for (let i = 0; i < 6; i++) await walk('right');
  s = await state();
  check('the imp is gone: you can walk through its tile', s.run.x === 12, s.run.x);
  await press('right');
  await waitFor(`__doc.mode === 'encounter'`);
  await setCode(await evaluate(`__doc.puzzles['l1-door'].solution`));
  st = await run();
  check('seal spell cast: the seal shatters', /SEAL SHATTERS/.test(st), st);
  await waitFor(`__doc.mode === 'play'`, 4000);

  /* ---------- reload keeps progress ---------- */
  const before = await state();
  await send('Page.reload'); await sleep(500); await waitFor(`typeof __doc !== 'undefined' && document.readyState === 'complete'`, 8000); await sleep(300);
  const after = await state();
  check('progress survives a reload', after.run.done.m && after.run.done.d && after.run.x === before.run.x && after.hp === before.hp && after.xp === before.xp, [after.run, after.hp, after.xp]);
  check('CONTINUE appears after a reload', await evaluate(`!document.getElementById('continueBtn').hidden`));
  await clickEl('#continueBtn');
  await sleep(200);
  check('CONTINUE resumes play', (await evaluate('__doc.mode')) === 'play');

  /* ---------- solve every floor with the reference solutions ---------- */
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const floors = await evaluate(`__doc.floors.map(f => ({ map: f.map, ents: f.ents }))`);
  function bfs(map, blocked, from, goalTest) {
    const key = (x, y) => x + ',' + y;
    const prev = new Map([[key(from.x, from.y), null]]);
    const q = [from];
    while (q.length) {
      const p = q.shift();
      if (goalTest(p)) {
        const path = []; let k = key(p.x, p.y);
        while (prev.get(k)) { const [d, pk] = prev.get(k); path.unshift(d); k = pk; }
        return path;
      }
      for (const [d, [dx, dy]] of Object.entries(DIRS)) {
        const nx = p.x + dx, ny = p.y + dy, k = key(nx, ny);
        if (prev.has(k) || map[ny][nx] === '#' || blocked(nx, ny)) continue;
        prev.set(k, [d, key(p.x, p.y)]);
        q.push({ x: nx, y: ny });
      }
    }
    return null;
  }
  let screenshotTaken = false;
  for (let lv = 0; lv < 10; lv++) {
    s = await state();
    if (!s.run || s.run.level !== lv) { check(`floor ${lv + 1} started`, false, s.run); break; }
    const f = floors[lv];
    const ents = [];
    f.map.forEach((row, y) => [...row].forEach((ch, x) => { if (f.ents[ch]) ents.push({ ...f.ents[ch], x, y }); }));
    for (;;) {
      s = await state();
      const done = s.run.done;
      const blocked = (x, y) => ents.some(e => e.x === x && e.y === y && (e.type === 'chest' || !done[e.id]));
      const todo = ents.filter(e => !done[e.id]);
      if (!todo.length) break;
      let plan = null;
      for (const e of todo) {
        const path = bfs(f.map, blocked, { x: s.run.x, y: s.run.y }, p => Math.abs(p.x - e.x) + Math.abs(p.y - e.y) === 1);
        if (path) {
          // the last step: walk into the entity
          let end = { x: s.run.x, y: s.run.y };
          for (const d of path) { end = { x: end.x + DIRS[d][0], y: end.y + DIRS[d][1] }; }
          const bump = Object.entries(DIRS).find(([, [dx, dy]]) => end.x + dx === e.x && end.y + dy === e.y)[0];
          if (!plan || path.length < plan.path.length) plan = { e, path, bump };
        }
      }
      if (!plan) { check(`floor ${lv + 1}: path to the next puzzle`, false); break; }
      for (const d of plan.path) await walk(d);
      await press(plan.bump);
      if (!(await waitFor(`__doc.mode === 'encounter'`, 2000))) { check(`floor ${lv + 1}: ${plan.e.name} opens`, false); break; }
      for (let phase = 0; phase < plan.e.puzzles.length; phase++) {
        const enc = await evaluate('__doc.enc');
        if (lv === 3 && plan.e.type === 'monster' && !screenshotTaken) {
          // Off-by-one attempt for the README screenshot.
          await setCode('function sumTo(n) {\n  let total = 0;\n  for (let i = 1; i < n; i++) {\n    total += i;\n  }\n  console.log("sumTo(" + n + ") =", total);\n  return total;\n}\n');
          await run();
          await evaluate(`document.activeElement && document.activeElement.blur()`);
          await sleep(650);
          await shot('docs-screenshot');
          screenshotTaken = true;
        }
        await setCode(await evaluate(`__doc.puzzles[${JSON.stringify(enc.pid)}].solution`));
        st = await run();
        if (!/SHATTERS|OPENS|VANQUISHED|REELS/.test(st)) { check(`floor ${lv + 1}: ${enc.pid} solved`, false, st); break; }
        if (plan.e.type === 'boss' && phase === 0) { await sleep(300); await shot('4-boss'); }
        if (plan.e.type === 'chest' && lv === 1) check('a rune chest gives a healing potion', (await state()).potions >= 1);
        if (phase < plan.e.puzzles.length - 1) await waitFor(`__doc.enc && __doc.enc.pid !== ${JSON.stringify(enc.pid)} && !__doc.enc.running`, 4000);
      }
      await waitFor(`__doc.mode === 'play'`, 4000);
    }
    s = await state();
    const g = (() => { for (let y = 0; y < f.map.length; y++) { const x = f.map[y].search(/[>*]/); if (x >= 0) return { x, y }; } })();
    const blocked = (x, y) => ents.some(e => e.x === x && e.y === y && (e.type === 'chest' || !s.run.done[e.id]));
    const path = bfs(f.map, blocked, { x: s.run.x, y: s.run.y }, p => p.x === g.x && p.y === g.y);
    for (const d of path) await walk(d);
    await waitFor(`__doc.mode === 'modal'`, 2000);
    const title = await evaluate(`document.getElementById('modalTitle').textContent`);
    if (lv < 9) {
      check(`floor ${lv + 1} cleared`, title === `FLOOR ${lv + 1} CLEARED`, title);
      if (lv === 0) await shot('3-cleared');
      await clickEl('#modalBtns button.primary');
      await sleep(250);
    } else {
      check('the Dawnstone is reclaimed: victory screen', title === 'THE DAWN RETURNS!', title);
      await shot('5-victory');
    }
  }
  s = await state();
  check('all 10 floors cleared and saved', s.cleared.length === 10 && s.won === true, s.cleared);
  check('every puzzle was solved once', Object.keys(s.solved).length === 25, Object.keys(s.solved).length);
  check('levelled up along the way', s.lvl > 1, s.lvl);
  await clickEl('#modalBtns button.primary');
  await sleep(200);
  check('floor select lists 10 cleared floors', (await evaluate(`document.querySelectorAll('#floorList .clr').length`)) === 10);

  /* ---------- fainting ---------- */
  await clickEl('#floorList li:nth-child(7) button'); // floor 7: Stack Golem hits for 3
  await sleep(300);
  s = await state();
  const hpBefore = s.hp;
  // walk to the registry door and fail it until fainting
  const f7 = floors[6];
  const door = { x: 6, y: 4 };
  const p7 = bfs(f7.map, (x, y) => x === door.x && y === door.y, { x: s.run.x, y: s.run.y }, p => p.x === 5 && p.y === 4);
  for (const d of p7) await walk(d);
  await press('right');
  await waitFor(`__doc.mode === 'encounter'`);
  await setCode('function makeHero() { return null; }');
  await run();
  const beforeDrink = await state();
  await clickEl('#potionBtn2');
  await sleep(100);
  const afterDrink = await state();
  check('drinking a potion heals and uses it up', afterDrink.hp > beforeDrink.hp && afterDrink.potions === beforeDrink.potions - 1, [beforeDrink.hp, afterDrink.hp, afterDrink.potions]);
  for (let i = 0; i < hpBefore + 10; i++) {
    await setCode('function makeHero() { return null; }');
    await clickEl('#runBtn');
    await waitFor(`__doc.mode === 'modal' || /TESTS PASSED/.test(document.getElementById('status').textContent)`, 4000);
    if ((await evaluate('__doc.mode')) === 'modal') break;
  }
  await waitFor(`__doc.mode === 'modal'`, 3000);
  s = await state();
  check('at 0 HP you faint: full HP, back at the start', (await evaluate(`document.getElementById('modalTitle').textContent`)) === 'YOU FAINTED' && s.hp === s.maxHp && s.run.x === 2 && s.run.y === 2, [s.hp, s.run.x, s.run.y]);
  await clickEl('#modalBtns button.primary');

  /* ---------- phone layout ---------- */
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.reload'); await sleep(500); await waitFor(`typeof __doc !== 'undefined' && document.readyState === 'complete'`, 8000); await sleep(300);
  check('phone: title has no sideways scroll', await evaluate(`document.documentElement.scrollWidth <= innerWidth`));
  await clickEl('#continueBtn'); await sleep(250);
  check('phone: d-pad is shown', await evaluate(`getComputedStyle(document.getElementById('dpad')).display !== 'none'`));
  check('phone: map fits the screen', await evaluate(`document.getElementById('cv').getBoundingClientRect().right <= innerWidth`));
  s = await state();
  const sx = s.run.x;
  await clickEl('#dpad [data-dir=right]');
  await waitFor('!__doc.moving');
  s = await state();
  check('phone: tapping the d-pad moves the hero', s.run.x === sx + 1, [sx, s.run.x]);
  await clickEl('#dpad [data-dir=left]'); await waitFor('!__doc.moving');
  for (const d of ['down', 'down', 'right', 'right', 'right']) { await clickEl(`#dpad [data-dir=${d}]`); await waitFor('!__doc.moving'); await sleep(60); }
  await clickEl('#dpad [data-dir=right]');
  check('phone: bumping opens the tome under a pinned battle view', await waitFor(`__doc.mode === 'encounter' && getComputedStyle(document.querySelector('.stage')).position === 'sticky' && !document.getElementById('encounter').hidden`, 2000));
  check('phone: the battle view stays on screen while scrolling the tome', await evaluate(`(async () => { document.getElementById('runBtn').scrollIntoView(); await new Promise(r => setTimeout(r, 100)); const r = document.getElementById('cv').getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight && r.height > 150; })()`));
  check('phone: no sideways scroll in the editor', await evaluate(`document.documentElement.scrollWidth <= innerWidth && document.getElementById('panel').scrollWidth <= innerWidth`));
  await shot('6-phone-editor');
  await clickEl('#retreatBtn'); await sleep(200);
  check('phone: RETREAT closes the panel', (await evaluate('__doc.mode')) === 'play');
  await shot('7-phone-map');

  check('no console errors or exceptions', problems.length === 0, problems);
  console.log(`\n${passes} passed, ${failures} failed`);
  ws.close();
  process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(2); });
