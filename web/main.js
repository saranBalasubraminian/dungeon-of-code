/* Dungeon of Code: UI, input, battle scenes and the game loop. */
(function () {
  'use strict';

  var floors = Levels.floors, puzzles = Levels.puzzles;
  var $ = function (id) { return document.getElementById(id); };
  var TILE = Render.TILE, MOVE_MS = 110;
  var TOTAL_PUZZLES = Object.keys(puzzles).length;

  var save = loadSave();
  var world = null;
  var mode = 'title';            // title | play | encounter | modal
  var hero = { x: 0, y: 0, face: 'right', walk: false, anim: null };
  var queued = null;
  var enc = null;                // { ent, pid, hints, running, token }
  var scene = null;              // battle / seal scene shown while enc is open
  var fx = [], shake = 0, shakeUntil = 0;
  var lastRun = null;            // keeps the final floor drawn after victory

  var cv = $('cv'), ctx = cv.getContext('2d');
  var codeEl = $('code'), gutter = $('gutter');

  /* ---------- save ---------- */
  function loadSave() {
    var text = null;
    try { text = localStorage.getItem(Game.SAVE_KEY); } catch (e) { /* storage blocked */ }
    return Game.load(text, floors);
  }
  function persist() {
    try { localStorage.setItem(Game.SAVE_KEY, Game.serialize(save)); } catch (e) { /* storage full or blocked */ }
  }

  /* ---------- sidebar ---------- */
  function heartSvg(kind) {
    var fill = kind === 'empty' ? '#3a2150' : '#e8323c';
    var rects = '<rect x="1" y="0" width="2" height="1"/><rect x="4" y="0" width="2" height="1"/><rect x="0" y="1" width="7" height="2"/><rect x="1" y="3" width="5" height="1"/><rect x="2" y="4" width="3" height="1"/><rect x="3" y="5" width="1" height="1"/>';
    var shine = kind === 'empty' ? '' : '<rect x="1" y="1" width="1" height="1" fill="#ffb3b8"/>';
    var half = kind === 'half' ? '<g fill="#3a2150"><rect x="4" y="0" width="2" height="1"/><rect x="4" y="1" width="3" height="2"/><rect x="4" y="3" width="2" height="1"/><rect x="4" y="4" width="1" height="1"/></g>' : '';
    return '<svg viewBox="0 0 7 6" shape-rendering="crispEdges"><g fill="' + fill + '">' + rects + '</g>' + shine + half + '</svg>';
  }

  function updateHud() {
    $('lvTxt').textContent = save.lvl;
    var html = '';
    var hearts = Math.ceil(save.maxHp / 2);
    for (var i = 0; i < hearts; i++) {
      var v = save.hp - i * 2;
      html += heartSvg(v >= 2 ? 'full' : v === 1 ? 'half' : 'empty');
    }
    $('hearts').innerHTML = html;  // constant markup built above, no user text
    $('hpTxt').textContent = save.hp + '/' + save.maxHp;
    var maxMp = Game.maxMp(save.lvl);
    $('mpFill').style.width = (100 * save.mp / maxMp) + '%';
    $('mpTxt').textContent = save.mp + '/' + maxMp;
    var need = Game.xpNeeded(save.lvl);
    $('xpFill').style.width = (100 * save.xp / need) + '%';
    $('xpTxt').textContent = save.xp + '/' + need;
    $('encHp').textContent = save.hp + '/' + save.maxHp;
    $('encHp').classList.toggle('low', save.hp / save.maxHp <= 0.3);
    $('encMp').textContent = save.mp + '/' + maxMp;
    $('potionCount').textContent = save.potions;
    $('potionCount2').textContent = save.potions;
    $('potionBtn').disabled = !save.potions;
    $('potionBtn2').disabled = !save.potions;
    $('shardCount').textContent = save.cleared.length;
    $('sealCount').textContent = Object.keys(save.solved).filter(function (k) { return puzzles[k]; }).length;
    $('stoneItem').hidden = !save.won;
    $('muteBtn').textContent = save.muted ? 'SOUND OFF' : 'SOUND ON';
    $('muteBtn').setAttribute('aria-pressed', String(save.muted));
    if (enc) updateHintBtn();
  }

  function questLine(e) {
    if (e.type === 'boss') return 'Defeat ' + e.name;
    if (e.type === 'door') return 'Break the ' + e.name;
    if (e.type === 'chest') return 'Open the ' + e.name + ' (bonus)';
    return 'Defeat the ' + e.name;
  }

  function updateQuest() {
    if (!save.run) return;
    var f = floors[save.run.level];
    $('floorNum').textContent = 'FLOOR ' + (save.run.level + 1);
    $('floorName').textContent = f.name.toUpperCase();
    $('floorSkill').textContent = f.skill.toUpperCase();
    $('questStory').textContent = f.story;
    var list = $('questList');
    list.textContent = '';
    world.ents.forEach(function (e) {
      var li = document.createElement('li');
      var done = !!save.run.done[e.id];
      li.className = done ? 'done' : '';
      li.textContent = questLine(e) + (e.puzzles.length > 1 ? ' (' + (done ? e.puzzles.length : (save.run.phase[e.id] || 0)) + '/' + e.puzzles.length + ' spells)' : '');
      list.appendChild(li);
    });
    var li = document.createElement('li');
    li.textContent = save.run.level === floors.length - 1 ? 'Reclaim the Dawnstone' : 'Take the stairs down';
    list.appendChild(li);
  }

  function say(text) { $('say').textContent = text; }

  function toast(msg, ms) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.remove('show'); }, ms || 2200);
  }

  /* ---------- floors ---------- */
  function enterWorld() {
    world = Game.parseFloor(floors[save.run.level]);
    hero.x = save.run.x; hero.y = save.run.y; hero.anim = null; hero.walk = false;
    updateQuest(); updateHud();
  }

  function startFloor(i) {
    lastRun = null;
    world = Game.parseFloor(floors[i]);
    save.run = Game.newRun(world, i);
    Game.refillMana(save);
    persist();
    enterWorld();
    closeEncounter(true);
    showScreen(null);
    mode = 'play';
    toast('FLOOR ' + (i + 1) + ': ' + floors[i].name.toUpperCase(), 2600);
    say(floors[i].story + ' Your mana is restored.');
  }

  function resume() {
    if (!save.run) { startFloor(0); return; }
    enterWorld();
    showScreen(null);
    mode = 'play';
    say('Byte presses on through the ' + floors[save.run.level].name + '.');
  }

  /* ---------- overlays ---------- */
  function showScreen(id) {
    ['title', 'floors', 'modal'].forEach(function (s) { $(s).hidden = s !== id; });
    if (id === 'title') {
      mode = 'title';
      closeEncounter(true);
      $('continueBtn').hidden = !save.run;
      setTimeout(function () { (save.run ? $('continueBtn') : $('newBtn')).focus(); }, 0);
    }
  }

  function modal(title, text, buttons) {
    mode = 'modal';
    $('modalTitle').textContent = title;
    $('modalText').textContent = text;
    var box = $('modalBtns');
    box.textContent = '';
    buttons.forEach(function (b, i) {
      var el = document.createElement('button');
      el.textContent = b.label;
      if (i === 0) el.className = 'primary';
      el.addEventListener('click', function () { Sound.play('select'); b.action(); });
      box.appendChild(el);
    });
    showScreen('modal');
    setTimeout(function () { if (box.firstChild) box.firstChild.focus(); }, 0);
  }

  function showFloors() {
    var ol = $('floorList');
    ol.textContent = '';
    floors.forEach(function (f, i) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      var open = i <= save.unlocked;
      b.disabled = !open;
      var num = document.createElement('span'); num.className = 'num'; num.textContent = String(i + 1).padStart(2, '0');
      var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = open ? f.name.toUpperCase() : 'SEALED';
      var sk = document.createElement('span'); sk.className = 'sk'; sk.textContent = open ? f.skill : '???';
      b.appendChild(num); b.appendChild(nm); b.appendChild(sk);
      if (save.cleared.indexOf(i) >= 0) { var c = document.createElement('span'); c.className = 'clr'; c.textContent = 'CLEAR'; b.appendChild(c); }
      b.addEventListener('click', function () { Sound.play('select'); startFloor(i); });
      li.appendChild(b);
      ol.appendChild(li);
    });
    mode = 'title';
    showScreen('floors');
    var first = ol.querySelector('button:not([disabled])');
    if (first) first.focus();
  }

  /* ---------- movement ---------- */
  function tryMove(dir) {
    if (mode !== 'play') return;
    if (hero.anim) { queued = dir; return; }
    var fromX = save.run.x, fromY = save.run.y;
    if (dir === 'left' || dir === 'right') hero.face = dir;
    var r = Game.step(world, save.run, dir);
    if (r.type === 'wall') { Sound.play('bump'); return; }
    if (r.type === 'ent') {
      if (r.ent.type === 'chest' && save.run.done[r.ent.id]) { say('The chest is empty.'); Sound.play('bump'); return; }
      openEncounter(r.ent);
      return;
    }
    Sound.play('step');
    hero.anim = { fx: fromX, fy: fromY, tx: save.run.x, ty: save.run.y, t0: performance.now(), goal: r.type === 'goal' };
    persist();
  }

  function finishMove(a) {
    hero.x = a.tx; hero.y = a.ty; hero.anim = null; hero.walk = !hero.walk;
    if (a.goal) { reachGoal(); return; }
    if (queued) { var d = queued; queued = null; tryMove(d); }
  }

  function reachGoal() {
    queued = null;
    var lv = save.run.level;
    var next = Game.clearFloor(save, floors.length);
    if (world.goal.type === 'flame') {
      save.won = true;
      save.wins++;
      lastRun = save.run;
      save.run = null;
      persist();
      updateHud();
      Sound.play('win');
      burst(world.goal.x * TILE + 8, world.goal.y * TILE + 8, '#ffd34d', 50, fx);
      say('Byte lifts the Dawnstone. Light floods the dungeon!');
      modal('THE DAWN RETURNS!', 'Vorgrath the Demon Lord is defeated and the Dawnstone is back in the kingdom. Final level: LV ' + save.lvl + '. Every floor stays open in FLOOR SELECT if you want to replay it.', [
        { label: 'FLOOR SELECT', action: showFloors },
        { label: 'TITLE', action: function () { showScreen('title'); } }
      ]);
      return;
    }
    persist();
    updateHud();
    Sound.play('stairs');
    modal('FLOOR ' + (lv + 1) + ' CLEARED', 'You found a rune shard. Next: floor ' + (next + 1) + ', the ' + floors[next].name + '. New skill: ' + floors[next].skill + '.', [
      { label: 'DESCEND ▼', action: function () { startFloor(next); } },
      { label: 'TITLE', action: function () { save.run = Game.newRun(Game.parseFloor(floors[next]), next); Game.refillMana(save); persist(); showScreen('title'); } }
    ]);
  }

  /* ---------- encounters ---------- */
  function typeLabel(e) { return e.type === 'boss' ? 'DEMON LORD' : e.type === 'door' ? 'MAGIC SEAL' : e.type === 'chest' ? 'RUNE CHEST' : 'DEMON'; }

  function drawPortrait(canvas, name, pal) {
    var p = canvas.getContext('2d');
    p.clearRect(0, 0, 16, 16);
    Render.drawSprite(p, name, 0, 0, 1, pal);
  }

  function renderBrief(el, text) {
    el.textContent = '';
    text.split('`').forEach(function (part, i) {
      if (!part) return;
      if (i % 2) { var c = document.createElement('code'); c.textContent = part; el.appendChild(c); }
      else el.appendChild(document.createTextNode(part));
    });
  }

  function openEncounter(ent) {
    mode = 'encounter';
    queued = null;
    enc = { ent: ent, pid: null, hints: 0, running: false, token: 0 };
    var phases = ent.puzzles.length;
    scene = { ent: ent, done: false, phases: phases, phaseLeft: phases - (save.run.phase[ent.id] || 0), anim: null, casting: false, fx: [] };
    drawPortrait($('portrait'), ent.type === 'door' ? 'door' : ent.type === 'chest' ? 'chest' : ent.sprite, ent.pal);
    $('encType').textContent = typeLabel(ent);
    $('encType').className = 'enc-type t-' + ent.type;
    $('encName').textContent = ent.name;
    loadPuzzle();
    $('quest').hidden = true;
    $('encounter').hidden = false;
    document.body.classList.add('encountering');
    $('panel').scrollTop = 0;
    if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) window.scrollTo(0, 0);
    if (ent.type === 'monster' || ent.type === 'boss') {
      Sound.play('hurt');
      say(ent.type === 'boss' ? 'Vorgrath the Demon Lord rises from his throne of embers!' : 'A ' + ent.name + ' blocks the way! Open your spell tome.');
    } else {
      Sound.play('select');
      say(ent.type === 'door' ? 'A magic seal bars the way. Only the right spell will break it.' : 'A rune chest, locked by a riddle.');
    }
    codeEl.focus();
  }

  function updateHintBtn() {
    var p = puzzles[enc.pid];
    if (!p) return;
    var left = p.hints.length - enc.hints;
    $('hintBtn').textContent = left ? 'HINT · 1 MP' : 'NO MORE HINTS';
    $('hintBtn').disabled = !left || enc.running;
  }

  function loadPuzzle() {
    var pid = Game.currentPuzzleId(enc.ent, save.run);
    var p = puzzles[pid];
    enc.pid = pid; enc.hints = 0;
    enc.token++;
    $('pzTitle').textContent = p.title;
    renderBrief($('pzBrief'), p.brief);
    codeEl.value = Object.prototype.hasOwnProperty.call(save.drafts, pid) ? save.drafts[pid] : p.starter;
    updateGutter();
    $('hints').textContent = '';
    clearResults();
    setRunning(false);
    updateHud();
  }

  function clearResults() {
    $('status').textContent = '';
    $('status').className = 'status';
    $('tests').textContent = '';
    $('console').textContent = '';
    $('console').classList.remove('empty');
  }

  function closeEncounter(silent) {
    if (enc) enc.token++;
    enc = null;
    scene = null;
    $('encounter').hidden = true;
    $('quest').hidden = false;
    document.body.classList.remove('encountering');
    if (!silent && mode === 'encounter') mode = 'play';
    if (save.run && world) updateQuest();
  }

  function retreat() {
    if (!enc || enc.running) return;
    if (enc.pid) { save.drafts[enc.pid] = codeEl.value; persist(); }
    closeEncounter();
    say('Byte steps back to think. The spell stays written in the tome.');
    cv.focus();
  }

  function setRunning(on) {
    if (enc) enc.running = on;
    if (scene) scene.casting = on;
    $('runBtn').disabled = on;
    $('runBtn').textContent = on ? 'CASTING…' : '▶ CAST';
    if (enc) updateHintBtn();
  }

  function setStatus(kind, text) {
    var s = $('status');
    s.className = 'status ' + kind;
    s.textContent = text;
  }

  function showTests(result) {
    var ol = $('tests');
    ol.textContent = '';
    (result.tests || []).forEach(function (t) {
      var li = document.createElement('li');
      li.className = t.pass ? 'pass' : 'fail';
      var badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = t.pass ? 'PASS' : 'FAIL';
      var lab = document.createElement('code'); lab.textContent = t.label;
      li.appendChild(badge); li.appendChild(lab);
      if (t.hidden) { var h = document.createElement('span'); h.className = 'hid'; h.textContent = 'HIDDEN'; li.appendChild(h); }
      var detail = null;
      if (t.error) detail = t.error;
      else if (!t.pass && !t.hidden && t.expected !== null) detail = 'expected ' + t.expected + ', got ' + t.got;
      else if (!t.pass && t.hidden && t.got !== null) detail = 'got ' + t.got;
      if (detail) { var d = document.createElement('div'); d.className = 'detail'; d.textContent = detail; li.appendChild(d); }
      ol.appendChild(li);
    });
    var out = $('console');
    var logs = result.logs || [];
    out.textContent = logs.length ? logs.join('\n') : '(nothing printed)';
    out.classList.toggle('empty', !logs.length);
  }

  function runCode() {
    if (!enc || enc.running) return;
    var ent = enc.ent, pid = enc.pid, token = enc.token;
    var code = codeEl.value;
    save.drafts[pid] = code;
    persist();
    setRunning(true);
    clearResults();
    setStatus('busy', 'CASTING…');
    Sound.play('run');
    Runner.run(Checker.publicPuzzle(puzzles[pid]), code).then(function (r) {
      if (!enc || enc.token !== token) return;
      setRunning(false);
      showTests(r);
      handleResult(ent, r);
    });
  }

  var HERO_MID = Render.HERO_X + 32, FOE_MID = Render.FOE_X + 48;

  function handleResult(ent, r) {
    var passed = (r.tests || []).filter(function (t) { return t.pass; }).length;
    var total = (r.tests || []).length;
    if (r.status === 'pass') { win(ent); return; }
    if (r.status === 'syntax') {
      Sound.play('fizzle');
      floatText(HERO_MID, 70, 'FIZZLE', '#b8a8d8', scene.fx);
      setStatus('warn', 'SPELL FIZZLED: ' + r.error + '. Typos cost no HP. Fix it and cast again.');
      say('The spell fizzles: a typo in the incantation.');
      return;
    }
    var dmg = ent.atk || 1;
    var msg;
    if (r.status === 'timeout') msg = 'TIME LIMIT! Your spell ran for over ' + (Runner.LIMIT_MS / 1000) + ' seconds, probably a loop that never ends. The dungeon broke it.';
    else if (r.status === 'error') msg = 'YOUR SPELL BACKFIRED: ' + r.error + '.';
    else msg = passed + ' OF ' + total + ' TESTS PASSED.';
    var who = ent.type === 'door' ? 'The seal lashes out' : ent.type === 'chest' ? 'The chest\'s trap snaps' : ent.name + ' strikes back';
    setStatus('bad', msg + ' ' + who + ': -' + dmg + ' HP.');
    say(who + ' for ' + dmg + ' damage!');
    Sound.play('hurt');
    scene.anim = { type: 'hurt', t0: performance.now() };
    floatText(HERO_MID, 74, '-' + dmg, '#ff5a5a', scene.fx, 14);
    var fainted = Game.hurt(save, world, dmg);
    persist();
    updateHud();
    if (fainted) {
      setRunning(true);
      setTimeout(function () {
        closeEncounter(true);
        hero.x = save.run.x; hero.y = save.run.y; hero.anim = null;
        say('Byte wakes at the floor entrance, bruised but alive.');
        modal('YOU FAINTED', 'You wake up at the start of the floor with full HP and MP. Anything you already broke stays broken, and your spell is still in the tome.', [
          { label: 'GET UP', action: function () { showScreen(null); mode = 'play'; updateQuest(); } }
        ]);
      }, 500);
    }
  }

  function win(ent) {
    var res = Game.solve(save, ent);
    persist();
    updateHud();
    var xpTxt = res.xp ? ' +' + res.xp + ' XP' : ' (already mastered: no XP)';
    var now = performance.now();
    var msg;
    scene.phaseLeft = ent.puzzles.length - res.phase;
    if (res.finished) scene.done = true;
    if (ent.type === 'door') {
      msg = 'THE SEAL SHATTERS!' + xpTxt;
      scene.anim = { type: 'open', t0: now };
      Sound.play('open');
      burst(FOE_MID, 100, '#8fb8ff', 30, scene.fx);
      say('The rune seal cracks and the door grinds open.');
    } else if (ent.type === 'chest') {
      msg = 'THE CHEST OPENS: +1 HEALING POTION!' + xpTxt;
      scene.anim = { type: 'open', t0: now };
      Sound.play('open');
      burst(FOE_MID, 100, '#ffd34d', 30, scene.fx);
      say('Inside: a healing potion! Drink it any time from your inventory.');
    } else {
      scene.anim = { type: 'attack', t0: now };
      Sound.play('hit');
      var dmgNum = Math.round(100 / ent.puzzles.length) + (res.phase * 7) % 10;
      setTimeout(function () {
        if (!scene) return;
        floatText(FOE_MID, 60, '-' + dmgNum, '#ffd34d', scene.fx, 16);
        burst(FOE_MID, 90, '#fff4e0', 16, scene.fx);
      }, 240);
      if (res.finished) {
        msg = ent.name.toUpperCase() + ' IS VANQUISHED!' + xpTxt;
        setTimeout(function () { if (scene) burst(FOE_MID, 100, '#ff9a2e', 40, scene.fx); }, 500);
        say(ent.name + ' bursts into embers!');
      } else {
        var left = ent.puzzles.length - res.phase;
        msg = 'HIT! ' + ent.name.toUpperCase() + ' REELS. ' + left + ' MORE SPELL' + (left > 1 ? 'S' : '') + ' TO GO.' + xpTxt;
        say(ent.name + ' staggers... but rises again!');
      }
    }
    if (res.xp) floatText(HERO_MID, 60, '+' + res.xp + ' XP', '#2ecc71', scene.fx);
    setStatus('good', msg);
    if (res.ups) {
      setTimeout(function () { Sound.play('level'); }, 350);
      toast('LEVEL UP! LV ' + save.lvl + ' · MAX HP ' + save.maxHp + ' · MP FULL', 2800);
    }
    updateQuest();
    var token = enc.token;
    setRunning(true);
    scene.casting = false;
    $('runBtn').textContent = res.finished ? 'SUCCESS!' : 'HIT!';
    setTimeout(function () {
      if (!enc || enc.token !== token) return;
      if (res.finished) {
        var e = enc.ent;
        closeEncounter();
        if (e.type !== 'chest' && e.type !== 'door') burst(e.x * TILE + 8, e.y * TILE + 8, '#ff9a2e', 20, fx);
        cv.focus();
      } else {
        scene.anim = null;
        loadPuzzle();
      }
    }, res.finished ? 1700 : 1800);
  }

  function showHint() {
    if (!enc || enc.running) return;
    var p = puzzles[enc.pid];
    if (enc.hints >= p.hints.length) return;
    if (!Game.useHint(save)) {
      say('Not enough mana! Mana refills on each new floor and when you level up.');
      Sound.play('bump');
      return;
    }
    var li = document.createElement('li');
    li.textContent = p.hints[enc.hints++];
    $('hints').appendChild(li);
    persist();
    updateHud();
    Sound.play('select');
  }

  function drinkPotion() {
    var healed = Game.usePotion(save);
    if (!healed) { say(save.potions ? 'You are already at full health.' : 'No potions left. Rune chests hold more.'); return; }
    persist();
    updateHud();
    Sound.play('level');
    say('Byte drinks a healing potion: +' + healed + ' HP.');
    if (scene) floatText(HERO_MID, 70, '+' + healed + ' HP', '#2ecc71', scene.fx, 12);
    else if (save.run) floatText(save.run.x * TILE + 8, save.run.y * TILE, '+' + healed, '#2ecc71', fx);
  }

  function resetCode() {
    if (!enc) return;
    codeEl.value = puzzles[enc.pid].starter;
    delete save.drafts[enc.pid];
    persist();
    updateGutter();
    codeEl.focus();
  }

  /* ---------- editor ---------- */
  function updateGutter() {
    var n = codeEl.value.split('\n').length;
    var s = '';
    for (var i = 1; i <= n; i++) s += i + '\n';
    gutter.textContent = s;
    gutter.scrollTop = codeEl.scrollTop;
  }

  codeEl.addEventListener('input', updateGutter);
  codeEl.addEventListener('scroll', function () { gutter.scrollTop = codeEl.scrollTop; });
  codeEl.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      var s = codeEl.selectionStart, en = codeEl.selectionEnd, v = codeEl.value;
      if (e.shiftKey) {
        var ls = v.lastIndexOf('\n', s - 1) + 1;
        if (v.slice(ls, ls + 2) === '  ') { codeEl.value = v.slice(0, ls) + v.slice(ls + 2); codeEl.selectionStart = codeEl.selectionEnd = Math.max(ls, s - 2); }
      } else {
        codeEl.value = v.slice(0, s) + '  ' + v.slice(en);
        codeEl.selectionStart = codeEl.selectionEnd = s + 2;
      }
      updateGutter();
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      // keep the current line's indentation
      e.preventDefault();
      var st = codeEl.selectionStart, val = codeEl.value;
      var lineStart = val.lastIndexOf('\n', st - 1) + 1;
      var indent = /^ */.exec(val.slice(lineStart))[0];
      if (/[{[(]\s*$/.test(val.slice(lineStart, st))) indent += '  ';
      codeEl.setRangeText('\n' + indent, st, codeEl.selectionEnd, 'end');
      updateGutter();
    }
  });

  /* ---------- input ---------- */
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };

  window.addEventListener('keydown', function (e) {
    if (mode === 'encounter') {
      if (e.key === 'Escape') { e.preventDefault(); retreat(); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runCode(); }
      return;
    }
    if (mode !== 'play') return;
    var t = e.target;
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) return;
    var dir = KEYS[e.key];
    if (dir) { e.preventDefault(); tryMove(dir); }
    else if (e.key === 'Escape') { showScreen('title'); }
  });

  // On-screen d-pad: press and hold to keep walking.
  var holdTimer = null;
  function stopHold() { clearInterval(holdTimer); holdTimer = null; }
  Array.prototype.forEach.call(document.querySelectorAll('#dpad button'), function (b) {
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var dir = b.getAttribute('data-dir');
      tryMove(dir);
      stopHold();
      holdTimer = setInterval(function () { tryMove(dir); }, MOVE_MS + 20);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, stopHold); });
    b.addEventListener('click', function (e) { if (e.detail === 0) tryMove(b.getAttribute('data-dir')); });
  });

  $('runBtn').addEventListener('click', runCode);
  $('hintBtn').addEventListener('click', showHint);
  $('resetBtn').addEventListener('click', resetCode);
  $('retreatBtn').addEventListener('click', retreat);
  $('potionBtn').addEventListener('click', drinkPotion);
  $('potionBtn2').addEventListener('click', drinkPotion);
  $('menuBtn').addEventListener('click', function () {
    if (enc && enc.running) return;
    if (enc) { save.drafts[enc.pid] = codeEl.value; persist(); }
    Sound.play('select');
    showScreen('title');
  });
  $('muteBtn').addEventListener('click', function () {
    save.muted = !save.muted;
    Sound.setMuted(save.muted);
    persist(); updateHud();
    Sound.play('select');
  });
  $('continueBtn').addEventListener('click', function () { Sound.play('select'); resume(); });
  $('newBtn').addEventListener('click', function () {
    Sound.play('select');
    var hasProgress = save.run || save.cleared.length || Object.keys(save.solved).length;
    if (!hasProgress) { startFloor(0); return; }
    modal('ERASE PROGRESS?', 'A new game wipes your level, XP, items, cleared floors and saved spells. This cannot be undone.', [
      { label: 'KEEP MY SAVE', action: function () { showScreen('title'); } },
      { label: 'ERASE + START', action: function () { var m = save.muted; save = Game.defaultSave(); save.muted = m; startFloor(0); updateHud(); } }
    ]);
  });
  $('selectBtn').addEventListener('click', function () { Sound.play('select'); showFloors(); });
  $('floorsBack').addEventListener('click', function () { Sound.play('select'); showScreen('title'); });
  window.addEventListener('blur', stopHold);

  /* ---------- effects ---------- */
  function burst(x, y, color, n, list) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 0.4 + Math.random() * 1.6;
      list.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.5, life: 1, color: color, size: Math.random() < 0.3 ? 3 : 2 });
    }
  }
  function floatText(x, y, text, color, list, size) {
    list.push({ x: x, y: y, vx: 0, vy: -0.4, life: 1.5, color: color, text: text, size: size || 8 });
  }
  function stepFx(list, dt) {
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.x += p.vx * dt / 16; p.y += p.vy * dt / 16;
      if (!p.text) p.vy += 0.03 * dt / 16;
      p.life -= dt / 900;
      if (p.life <= 0) list.splice(i, 1);
    }
  }

  /* ---------- canvas sizing ---------- */
  function resize() {
    var box = cv.parentElement;
    var cs = getComputedStyle(box);
    var avail = Math.max(160, box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    var dpr = window.devicePixelRatio || 1;
    // Draw at a whole number of buffer pixels per game pixel (crisp art), then
    // let CSS fit that to the width with nearest-neighbour scaling.
    var s = Math.max(1, Math.min(8, Math.ceil(avail * dpr / 320)));
    if (cv.width !== 320 * s) { cv.width = 320 * s; cv.height = 192 * s; }
    cv.style.width = avail + 'px';
    cv.style.height = (avail * 192 / 320) + 'px';
    ctx.imageSmoothingEnabled = false;
    resize.scale = s;
  }
  window.addEventListener('resize', resize);

  /* ---------- loop ---------- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(50, now - last); last = now;
    if (hero.anim) {
      var a = hero.anim, k = Math.min(1, (now - a.t0) / MOVE_MS);
      hero.x = a.fx + (a.tx - a.fx) * k;
      hero.y = a.fy + (a.ty - a.fy) * k;
      hero.walk = k > 0.25 && k < 0.85;
      if (k >= 1) finishMove(a);
    }
    stepFx(fx, dt);
    if (scene) stepFx(scene.fx, dt);
    if (shake && now > shakeUntil) shake = 0;
    if (world) {
      ctx.setTransform(resize.scale, 0, 0, resize.scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      var depth = save.run ? save.run.level : (lastRun ? lastRun.level : 0);
      if (scene) Render.drawScene(ctx, { scene: scene, t: now, depth: depth });
      else Render.drawWorld(ctx, { world: world, run: save.run || lastRun || { done: {} }, depth: depth, hero: hero, t: now, fx: fx, shake: shake });
    }
    requestAnimationFrame(frame);
  }

  /* ---------- title art ---------- */
  function drawTitleArt() {
    var t = $('titleArt').getContext('2d');
    t.clearRect(0, 0, 160, 56);
    Render.drawSprite(t, 'heroCast', 8, 22, 2);
    Render.drawDawnstone(t, 80, 30, 0, 1.5);
    Render.drawSprite(t, 'lord', 108, 4, 3, null, true);
  }

  /* ---------- boot ---------- */
  Sound.setMuted(save.muted);
  resize();
  drawPortrait($('heroPortrait'), 'heroA');
  drawTitleArt();
  updateHud();
  if (save.run) enterWorld();
  else { world = Game.parseFloor(floors[0]); var r0 = Game.newRun(world, 0); hero.x = r0.x; hero.y = r0.y; }
  showScreen('title');
  try { Runner.warm(); } catch (e) { /* workers unavailable (file://) */ }
  requestAnimationFrame(frame);

  // Read-only hooks for the automated browser tests.
  window.__doc = {
    get save() { return JSON.parse(JSON.stringify(save)); },
    get mode() { return mode; },
    get enc() { return enc ? { name: enc.ent.name, pid: enc.pid, running: enc.running } : null; },
    get scene() { return scene ? { type: scene.ent.type, anim: scene.anim && scene.anim.type, done: scene.done } : null; },
    get moving() { return !!hero.anim; },
    floors: floors, puzzles: puzzles, total: TOTAL_PUZZLES
  };
})();
