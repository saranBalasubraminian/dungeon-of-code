/* Dungeon of Code: pixel art (16x16 grids drawn in code), the torch-lit map
 * and the battle / seal scenes. All art is original to this project. */
(function (root) {
  'use strict';

  var TILE = 16, W = 320, H = 192;
  var PAL = {
    k: '#1a0f1f', w: '#fff4e0', h: '#2ecc71', H: '#1a8a4a', g: '#ffd34d', G: '#c8901e',
    b: '#2f6bff', B: '#8fb8ff', s: '#f5c79a', S: '#c98f63', r: '#e8323c', R: '#8f1d2c',
    o: '#ff9a2e', p: '#7a4bd1', P: '#45267f', n: '#9a6432', N: '#5e3a1c',
    x: '#8d86b0', X: '#575080', y: '#fff04d', m: '#d8deea', M: '#7d88a3'
  };

  var SPR = {
    heroA: [
      '......kggk......',
      '.....kmmmmk.....',
      '....kmmmmmmk....',
      '....kmssssMk....',
      '....kskssksk....',
      '....kssssssk..k.',
      '.....kSssSk..kmk',
      '...kbkppppkkkmk.',
      '..kbbkpgpppkmk..',
      '..kbbkpppppksk..',
      '..kbbkppgppkkk..',
      '...kbkpppppk....',
      '....kXXkXXk.....',
      '....kNNkNNk.....',
      '...kNNk.kNNk....',
      '...kkk...kkk....'
    ],
    heroB: [
      '......kggk......',
      '.....kmmmmk.....',
      '....kmmmmmmk....',
      '....kmssssMk....',
      '....kskssksk....',
      '....kssssssk..k.',
      '.....kSssSk..kmk',
      '...kbkppppkkkmk.',
      '..kbbkpgpppkmk..',
      '..kbbkpppppksk..',
      '..kbbkppgppkkk..',
      '...kbkpppppk....',
      '....kXXkXXk.....',
      '....kNNkkNNk....',
      '....kNNk.kNNk...',
      '....kkk...kkk...'
    ],
    // hero raising the glowing spell tome
    heroCast: [
      '......kggk......',
      '.....kmmmmk.kkk.',
      '....kmmmmmmkbBk.',
      '....kmssssMkbbk.',
      '....kskssksksbk.',
      '....kssssssskk..',
      '.....kSssSksk...',
      '...kbkppppkkk...',
      '..kbbkpgpppk....',
      '..kbbkpppppk....',
      '..kbbkppgppk....',
      '...kbkpppppk....',
      '....kXXkXXk.....',
      '....kNNkNNk.....',
      '...kNNk.kNNk....',
      '...kkk...kkk....'
    ],
    imp: [
      '..k..........k..',
      '.kok........kok.',
      '.kook......kook.',
      '..kokkkkkkkkok..',
      '...krrrrrrrrk...',
      '..krryrrrryrrk..',
      '..krrkrrrrkrrk..',
      '..krrrrrrrrrrk..',
      '...krrwkkwrrk...',
      '....krrrrrrk....',
      '..kkRrrrrrrRkk..',
      '.kRk.krrrrk.kRk.',
      '.k...krRRrk...k.',
      '.....krkkrk..k..',
      '....kRk..kRkkRk.',
      '....kk....kk.k..'
    ],
    gargoyle: [
      '...k........k...',
      '..kxk......kxk..',
      'k.kxxkkkkkkxxk.k',
      'kk.kxxxxxxxxk.kk',
      'kxk.kxyxxyxk.kxk',
      'kxxkkxxxxxxkkxxk',
      'kxxxkxXkkXxkxxxk',
      'kxxxxkxxxxkxxxxk',
      '.kxxXkxxxxxkXxk.',
      '..kXkxxxxxxkXk..',
      '...kkxxXXxxkk...',
      '....kxxxxxxk....',
      '....kxXkkXxk....',
      '...kxxk..kxxk...',
      '...kXXk..kXXk...',
      '...kkkk..kkkk...'
    ],
    demon: [
      '.kk..........kk.',
      '.kok........kok.',
      '..kok.kkkk.kok..',
      '..kookrrrrkook..',
      '...krrrrrrrrk...',
      '...kryyrryyrk...',
      '...krrrrrrrrk...',
      '...krkwkkwkrk...',
      '..kkrrrrrrrrkk..',
      '.kRrkkrrrrkkrRk.',
      'kRrk.krRRrk.krRk',
      'kRk..krrrrk..kRk',
      '.k...kRrrRk...k.',
      '.....krkkrk.....',
      '....kRk..kRk....',
      '....kkk..kkk....'
    ],
    bat: [
      '................',
      '................',
      'k..............k',
      'kk....k..k....kk',
      'krk...kkkk...krk',
      'krrk.krrrrk.krrk',
      'krrrkryrryrkrrrk',
      'krRrrrrrrrrrrRrk',
      'kRkRrrkwwkrrRkRk',
      'k..kRrrrrrrRk..k',
      '.....kRrrRk.....',
      '......kRRk......',
      '.......kk.......',
      '................',
      '................',
      '................'
    ],
    bat2: [
      '................',
      '................',
      '................',
      '......k..k......',
      '......kkkk......',
      '.....krrrrk.....',
      '...kkryrryrkk...',
      '..krrrrrrrrrrk..',
      '.krRrrkwwkrrRrk.',
      'krRk.RrrrrR.kRrk',
      'kRk..kRrrRk..kRk',
      'kk....kRRk....kk',
      '.......kk.......',
      '................',
      '................',
      '................'
    ],
    lord: [
      'kk...kgkkgk...kk',
      'kok..kggggk..kok',
      '.kook.kkkk.kook.',
      '..kookppppkook..',
      '...kppppppppk...',
      '...kprrpprrpk...',
      '...kppppppppk...',
      '...kpkwkkwkpk...',
      '..kRkppppppkRk..',
      '.kRRRkppppkRRRk.',
      'kRRgRRkggkRRgRRk',
      'kRRRRkppppkRRRRk',
      'kRRRkkpPPpkkRRRk',
      '.kRk.kpkkpk.kRk.',
      '..k.kPPk.kPPk.k.',
      '....kkk...kkk...'
    ],
    chest: [
      '................',
      '................',
      '..kkkkkkkkkkkk..',
      '.knnnnnnnnnnnnk.',
      '.knNNNNNNNNNNnk.',
      '.kggggggggggggk.',
      '.knnnnnkknnnnnk.',
      '.kkkkkkgykkkkkk.',
      '.knnnnnggnnnnnk.',
      '.knNNNNNNNNNNnk.',
      '.knnnnnnnnnnnnk.',
      '.kggggggggggggk.',
      '.knnnnnnnnnnnnk.',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................'
    ],
    chestOpen: [
      '................',
      '..kkkkkkkkkkkk..',
      '.knnnnnnnnnnnnk.',
      '.knNNNNNNNNNNnk.',
      '.kggggggggggggk.',
      '.kkkkkkkkkkkkkk.',
      '.kyyogyoyygoyyk.',
      '.kkkkkkkkkkkkkk.',
      '.knnnnnggnnnnnk.',
      '.knNNNNNNNNNNnk.',
      '.knnnnnnnnnnnnk.',
      '.kggggggggggggk.',
      '.knnnnnnnnnnnnk.',
      '.kkkkkkkkkkkkkk.',
      '................',
      '................'
    ],
    door: [
      '....kkkkkkkk....',
      '..kkXxxxxxxXkk..',
      '.kXxkkkkkkkkxXk.',
      '.kxkNnnNnnNnkxk.',
      'kXkNnnNnnNnnNkXk',
      'kxkMMMMMMMMMMkxk',
      'kxknnNnnNnnNnkxk',
      'kXknnNnnNnnNnkXk',
      'kxknnNnngnnNnkxk',
      'kxknnNnnNnnNnkxk',
      'kXkMMMMMMMMMMkXk',
      'kxknnNnnNnnNnkxk',
      'kxknnNnnNnnNnkxk',
      'kXknnNnnNnnNnkXk',
      'kxknnNnnNnnNnkxk',
      'kkkkkkkkkkkkkkkk'
    ],
    doorOpen: [
      '....kkkkkkkk....',
      '..kkXxxxxxxXkk..',
      '.kXxkkkkkkkkxXk.',
      '.kxkkkkkkkkkkxk.',
      'kXkkkkkkkkkkkkXk',
      'kxkkkkkkkkkkkkxk',
      'kxkkkkkkkkkkkkxk',
      'kXkkkkkkkkkkkkXk',
      'kxkkkkkkkkkkkkxk',
      'kxkkkkkkkkkkkkxk',
      'kXkkkkkkkkkkkkXk',
      'kxkkkkkkkkkkkkxk',
      'kxkkkkkkkkkkkkxk',
      'kXkkkkkkkkkkkkXk',
      'kxkkkkkkkkkkkkxk',
      'kkkkkkkkkkkkkkkk'
    ]
  };

  function drawSprite(ctx, name, x, y, scale, pal, flip, tint) {
    var g = SPR[name];
    if (!g) return;
    scale = scale || 1;
    x = Math.round(x); y = Math.round(y);
    for (var r = 0; r < g.length; r++) {
      var row = g[r], n = row.length;
      for (var c = 0; c < n; c++) {
        var ch = row[flip ? n - 1 - c : c];
        if (ch === '.') continue;
        ctx.fillStyle = tint || (pal && pal[ch]) || PAL[ch] || '#f0f';
        ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
      }
    }
  }

  function hash(x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }

  /* ---------- ambient embers (cosmetic only) ---------- */
  var embers = [];
  function stepEmbers(t, count, area) {
    while (embers.length < count) {
      embers.push({ x: Math.random() * area.w, y: area.h + Math.random() * 40, vy: 0.15 + Math.random() * 0.35, ph: Math.random() * 6.28, life: 1 });
    }
    if (embers.length > count) embers.length = count;
    embers.forEach(function (e) {
      e.y -= e.vy;
      e.x += Math.sin(t / 700 + e.ph) * 0.15;
      if (e.y < -4) { e.y = area.h + Math.random() * 20; e.x = Math.random() * area.w; }
    });
  }
  function drawEmbers(ctx, t) {
    embers.forEach(function (e, i) {
      var tw = (Math.sin(t / 180 + e.ph) + 1) / 2;
      ctx.fillStyle = i % 3 ? '#ff9a2e' : '#ffd34d';
      ctx.globalAlpha = 0.35 + 0.5 * tw;
      ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
      if (i % 4 === 0) ctx.fillRect(Math.round(e.x), Math.round(e.y) + 1, 1, 1);
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- map tiles ---------- */
  function drawFloor(ctx, x, y, depth, t) {
    var px = x * TILE, py = y * TILE, h = hash(x, y);
    ctx.fillStyle = '#2d2150';
    ctx.fillRect(px, py, TILE, TILE);
    // flagstones: two slabs per tile, offset on odd rows
    ctx.fillStyle = '#231842';
    ctx.fillRect(px, py + 15, TILE, 1);
    ctx.fillRect(px + (y % 2 ? 4 : 11), py, 1, 15);
    ctx.fillStyle = '#3a2b63';
    ctx.fillRect(px, py, TILE, 1);
    if (h % 7 === 0) { ctx.fillStyle = '#251a44'; ctx.fillRect(px + 3 + (h >> 4) % 8, py + 5 + (h >> 8) % 6, 3, 1); }
    // glowing floor rune
    if (h % 29 === 3) {
      var a = 0.45 + 0.35 * Math.sin(t / 500 + x);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#5b8cff';
      ctx.fillRect(px + 6, py + 4, 4, 1); ctx.fillRect(px + 5, py + 5, 1, 6); ctx.fillRect(px + 10, py + 5, 1, 6);
      ctx.fillRect(px + 6, py + 11, 4, 1); ctx.fillRect(px + 7, py + 7, 2, 2);
      ctx.globalAlpha = 1;
    }
    // ember cracks on the deeper floors
    if (depth >= 5 && h % 13 === 1) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t / 300 + y);
      ctx.fillStyle = '#ff6a1f';
      ctx.fillRect(px + 2, py + 9, 3, 1); ctx.fillRect(px + 5, py + 8, 3, 1); ctx.fillRect(px + 8, py + 9, 2, 1); ctx.fillRect(px + 10, py + 10, 3, 1);
      ctx.globalAlpha = 1;
    }
  }

  function isTorch(world, x, y) {
    return Game.isWall(world, x, y) && !Game.isWall(world, x, y + 1) && hash(x, y) % 4 === 0 && y > 0;
  }

  function drawWall(ctx, world, x, y) {
    var px = x * TILE, py = y * TILE;
    var face = !Game.isWall(world, x, y + 1);
    var near = face || !Game.isWall(world, x, y - 1) || !Game.isWall(world, x - 1, y) || !Game.isWall(world, x + 1, y);
    if (!near) {
      ctx.fillStyle = '#140c24';
      ctx.fillRect(px, py, TILE, TILE);
      return;
    }
    ctx.fillStyle = face ? '#4a3480' : '#3a2868';
    ctx.fillRect(px, py, TILE, TILE);
    // stone blocks
    ctx.fillStyle = '#221640';
    for (var row = 0; row < 4; row++) {
      ctx.fillRect(px, py + row * 4 + 3, TILE, 1);
      var off = (row + y) % 2 ? 4 : 0;
      ctx.fillRect(px + off + 7, py + row * 4, 1, 3);
      if (off) ctx.fillRect(px + off - 1, py + row * 4, 1, 3);
    }
    ctx.fillStyle = face ? '#6a52a8' : '#4f3a88';
    ctx.fillRect(px, py, TILE, 1);
    if (face) { ctx.fillStyle = '#1a1030'; ctx.fillRect(px, py + TILE - 2, TILE, 2); }
  }

  function drawTorch(ctx, x, y, t) {
    var px = x * TILE, py = y * TILE;
    var f = Math.floor(t / 110 + x * 3) % 3;
    ctx.fillStyle = '#5e3a1c'; ctx.fillRect(px + 7, py + 8, 2, 6);
    ctx.fillStyle = '#c8901e'; ctx.fillRect(px + 6, py + 7, 4, 2);
    ctx.fillStyle = '#e8323c'; ctx.fillRect(px + 6, py + 3 - f, 4, 4 + f);
    ctx.fillStyle = '#ff9a2e'; ctx.fillRect(px + 7, py + 2 - f, 2, 5 + f);
    ctx.fillStyle = '#ffd34d'; ctx.fillRect(px + 7, py + 5, 2, 2);
  }

  function drawStairs(ctx, x, y) {
    var px = x * TILE, py = y * TILE;
    ctx.fillStyle = '#0d0818'; ctx.fillRect(px + 1, py + 1, 14, 14);
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = '#5b4294'; ctx.fillRect(px + 1 + i, py + 2 + i * 3, 14 - i * 2, 3);
      ctx.fillStyle = '#ffd34d'; ctx.fillRect(px + 1 + i, py + 2 + i * 3, 14 - i * 2, 1);
    }
  }

  function drawDawnstone(ctx, cx, cy, t, s) {
    s = s || 1;
    var bob = Math.round(Math.sin(t / 400) * 1.5 * s);
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t / 250);
    ctx.fillStyle = '#ffd34d';
    ctx.fillRect(cx - 10 * s, cy - 10 * s + bob, 20 * s, 20 * s);
    ctx.globalAlpha = 1;
    var rows = [[0, 1], [-1, 3], [-2, 5], [-3, 7], [-3, 7], [-2, 5], [-1, 3], [0, 1]];
    rows.forEach(function (r, i) {
      ctx.fillStyle = i < 3 ? '#fff4e0' : i < 5 ? '#ffd34d' : '#ff9a2e';
      ctx.fillRect(cx + r[0] * s * 2 - s, cy + (i - 4) * s * 2 + bob, r[1] * s * 2, s * 2);
    });
    if (Math.floor(t / 300) % 2) { ctx.fillStyle = '#fff'; ctx.fillRect(cx + 6 * s, cy - 8 * s + bob, s, s); ctx.fillRect(cx - 7 * s, cy + 3 * s + bob, s, s); }
  }

  function drawSeal(ctx, cx, cy, r, t, alpha) {
    // pixel ring of blue runes, slowly turning
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    var n = 12;
    for (var i = 0; i < n; i++) {
      var a = t / 1400 + i * Math.PI * 2 / n;
      ctx.fillStyle = i % 3 ? '#5b8cff' : '#b9d0ff';
      var sz = Math.max(1, Math.round(r / 6));
      ctx.fillRect(Math.round(cx + Math.cos(a) * r - sz / 2), Math.round(cy + Math.sin(a) * r - sz / 2), sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- lighting ---------- */
  var lightCv = null;
  function applyLight(ctx, lights, scale) {
    if (typeof document === 'undefined') return;
    if (!lightCv) lightCv = document.createElement('canvas');
    if (lightCv.width !== W) { lightCv.width = W; lightCv.height = H; }
    var l = lightCv.getContext('2d');
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, W, H);
    l.fillStyle = 'rgba(12, 5, 24, 0.4)';
    l.fillRect(0, 0, W, H);
    l.globalCompositeOperation = 'destination-out';
    lights.forEach(function (p) {
      var g = l.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = g;
      l.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    });
    ctx.drawImage(lightCv, 0, 0);
    // warm torch glow on top
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    lights.forEach(function (p) {
      if (!p.warm) return;
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 0.7);
      g.addColorStop(0, 'rgba(255, 140, 40, ' + p.warm + ')');
      g.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    });
    ctx.restore();
  }

  function marker(ctx, px, py, t) {
    var ay = py + (Math.floor(t / 300) % 2);
    ctx.fillStyle = '#1a0f1f'; ctx.fillRect(px + 6, ay - 1, 4, 9);
    ctx.fillStyle = '#ffd34d';
    ctx.fillRect(px + 7, ay, 2, 4); ctx.fillRect(px + 7, ay + 5, 2, 2);
  }

  function drawParticles(ctx, fx) {
    (fx || []).forEach(function (p) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      if (p.text) {
        ctx.font = (p.size || 8) + 'px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1a0f1f';
        ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size || 2, p.size || 2);
      }
    });
    ctx.globalAlpha = 1;
  }

  /* view: { world, run, depth, hero: {x, y, face, walk}, t, fx, shake } */
  function drawWorld(ctx, view) {
    var w = view.world, run = view.run, t = view.t;
    ctx.save();
    ctx.fillStyle = '#140c24';
    ctx.fillRect(0, 0, W, H);
    if (view.shake) ctx.translate(Math.round((Math.random() - 0.5) * view.shake), Math.round((Math.random() - 0.5) * view.shake));
    var lights = [];
    for (var y = 0; y < w.h; y++) {
      for (var x = 0; x < w.w; x++) {
        if (Game.isWall(w, x, y)) {
          drawWall(ctx, w, x, y);
          if (isTorch(w, x, y)) {
            drawTorch(ctx, x, y, t);
            var fl = 1 + 0.08 * Math.sin(t / 90 + x * 7);
            lights.push({ x: x * TILE + 8, y: y * TILE + 10, r: 46 * fl, warm: 0.22 });
          }
        } else drawFloor(ctx, x, y, view.depth || 0, t);
      }
    }
    if (w.goal) {
      var gx = w.goal.x * TILE, gy = w.goal.y * TILE;
      if (w.goal.type === 'stairs') { drawStairs(ctx, w.goal.x, w.goal.y); lights.push({ x: gx + 8, y: gy + 8, r: 22, warm: 0.12 }); }
      else { drawDawnstone(ctx, gx + 8, gy + 8, t, 1); lights.push({ x: gx + 8, y: gy + 8, r: 50, warm: 0.3 }); }
    }
    var hx = view.hero.x, hy = view.hero.y;
    w.ents.forEach(function (e) {
      var px = e.x * TILE, py = e.y * TILE, done = run.done[e.id];
      var near = !done && Math.abs(e.x - Math.round(hx)) + Math.abs(e.y - Math.round(hy)) === 1;
      if (e.type === 'door') {
        drawSprite(ctx, done ? 'doorOpen' : 'door', px, py, 1);
        if (!done) { drawSeal(ctx, px + 8, py + 9, 4, t, 0.9); lights.push({ x: px + 8, y: py + 9, r: 18 }); }
      } else if (e.type === 'chest') {
        drawSprite(ctx, done ? 'chestOpen' : 'chest', px, py, 1);
      } else if (!done) {
        var bob = Math.round(Math.sin(t / 260 + e.x) * 1);
        var name = e.sprite;
        if (name === 'bat' && Math.floor(t / 180) % 2) name = 'bat2';
        ctx.fillStyle = 'rgba(10,4,20,0.5)';
        if (e.type === 'boss') {
          ctx.fillRect(px - 6, py + 13, 28, 3);
          drawSprite(ctx, name, px - 8, py - 16 + bob, 2, e.pal);
          lights.push({ x: px + 8, y: py, r: 40, warm: 0.15 });
        } else {
          ctx.fillRect(px + 3, py + 14, 10, 2);
          drawSprite(ctx, name, px, py + bob, 1, e.pal);
        }
      }
      if (near) marker(ctx, px, py - (e.type === 'boss' ? 26 : 9), t);
    });
    var hpx = Math.round(hx * TILE), hpy = Math.round(hy * TILE);
    ctx.fillStyle = 'rgba(10,4,20,0.5)'; ctx.fillRect(hpx + 3, hpy + 14, 10, 2);
    drawSprite(ctx, view.hero.walk ? 'heroB' : 'heroA', hpx, hpy, 1, null, view.hero.face === 'left');
    lights.push({ x: hpx + 8, y: hpy + 8, r: 58, warm: 0.06 });
    stepEmbers(t, 24, { w: W, h: H });
    applyLight(ctx, lights);
    drawEmbers(ctx, t);
    drawParticles(ctx, view.fx);
    ctx.restore();
  }

  /* ---------- battle / seal scene ----------
   * scene: { ent, done, phaseLeft, phases, anim: { type, t0 } | null, casting, fx } */
  var HERO_X = 52, FOE_X = 196, GROUND = 150;

  function drawBackdrop(ctx, t, depth) {
    // back wall
    ctx.fillStyle = '#3a2868'; ctx.fillRect(0, 0, W, 118);
    for (var r = 0; r < 12; r++) {
      ctx.fillStyle = '#221640';
      ctx.fillRect(0, r * 10 + 9, W, 1);
      for (var c = 0; c < 18; c++) ctx.fillRect(c * 20 + (r % 2 ? 10 : 0), r * 10, 1, 9);
      ctx.fillStyle = '#4f3a88';
      ctx.fillRect(0, r * 10, W, 1);
      ctx.fillStyle = '#221640';
    }
    // great arch
    ctx.fillStyle = '#160d2a';
    ctx.fillRect(120, 30, 80, 88); ctx.fillRect(128, 22, 64, 8); ctx.fillRect(140, 16, 40, 6);
    ctx.fillStyle = '#6a52a8';
    ctx.fillRect(116, 30, 4, 88); ctx.fillRect(200, 30, 4, 88); ctx.fillRect(124, 22, 4, 8); ctx.fillRect(192, 22, 4, 8); ctx.fillRect(136, 16, 4, 6); ctx.fillRect(180, 16, 4, 6); ctx.fillRect(140, 12, 40, 4);
    // glowing runes over the arch
    for (var i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t / 400 + i);
      ctx.fillStyle = '#5b8cff';
      ctx.fillRect(146 + i * 7, 4, 3, 5);
    }
    ctx.globalAlpha = 1;
    // banners
    [[60, '#8f1d2c'], [248, '#8f1d2c']].forEach(function (b) {
      ctx.fillStyle = b[1]; ctx.fillRect(b[0], 20, 14, 40);
      ctx.fillStyle = '#ffd34d'; ctx.fillRect(b[0], 20, 14, 2); ctx.fillRect(b[0] + 5, 34, 4, 8);
      ctx.fillStyle = '#3a2868'; ctx.fillRect(b[0] + 4, 56, 6, 4);
    });
    // torches on the wall
    [24, 290].forEach(function (x, k) {
      var f = Math.floor(t / 100 + k) % 3;
      ctx.fillStyle = '#5e3a1c'; ctx.fillRect(x + 2, 60, 3, 10);
      ctx.fillStyle = '#c8901e'; ctx.fillRect(x, 58, 7, 3);
      ctx.fillStyle = '#e8323c'; ctx.fillRect(x, 48 - f, 7, 10 + f);
      ctx.fillStyle = '#ff9a2e'; ctx.fillRect(x + 1, 46 - f, 5, 10 + f);
      ctx.fillStyle = '#ffd34d'; ctx.fillRect(x + 2, 52, 3, 5);
    });
    // floor
    ctx.fillStyle = '#2d2150'; ctx.fillRect(0, 118, W, H - 118);
    ctx.fillStyle = '#1a1030'; ctx.fillRect(0, 118, W, 3);
    for (var fy = 0; fy < 5; fy++) {
      var yy = 124 + fy * 14;
      ctx.fillStyle = '#231842'; ctx.fillRect(0, yy, W, 1);
      for (var fx2 = 0; fx2 < 12; fx2++) ctx.fillRect(fx2 * 30 + (fy % 2 ? 15 : 0), yy, 1, 14);
    }
    // ember crack
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t / 260);
    ctx.fillStyle = depth >= 5 ? '#ff6a1f' : '#c8501b';
    [[0, 178, 40], [38, 177, 24], [60, 179, 50], [108, 178, 30], [136, 180, 60], [194, 178, 40], [232, 177, 30], [260, 179, 60]].forEach(function (s) { ctx.fillRect(s[0], s[1], s[2], 1); });
    ctx.globalAlpha = 1;
  }

  function easeOut(k) { return 1 - (1 - k) * (1 - k); }

  function drawScene(ctx, view) {
    var sc = view.scene, t = view.t, e = sc.ent;
    var a = sc.anim, ak = a ? (t - a.t0) : 1e9;
    ctx.save();
    var shake = 0;
    if (a && a.type === 'hurt' && ak < 350) shake = 5;
    if (a && a.type === 'attack' && ak > 220 && ak < 420) shake = 3;
    if (shake) ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
    drawBackdrop(ctx, t, view.depth || 0);
    var lights = [{ x: 27, y: 52, r: 90, warm: 0.25 }, { x: 293, y: 52, r: 90, warm: 0.25 }, { x: 160, y: 120, r: 120 }];

    // hero
    var hx = HERO_X, hpose = 'heroA';
    if (sc.casting) hpose = 'heroCast';
    if (a && a.type === 'attack') {
      if (ak < 220) hx = HERO_X + 90 * easeOut(ak / 220);
      else if (ak < 420) { hx = HERO_X + 90; hpose = 'heroCast'; }
      else if (ak < 700) hx = HERO_X + 90 * (1 - easeOut((ak - 420) / 280));
    }
    if (a && a.type === 'open' && ak < 500) hpose = 'heroCast';
    var heroBlink = a && a.type === 'hurt' && ak < 500 && Math.floor(ak / 70) % 2;
    ctx.fillStyle = 'rgba(10,4,20,0.55)'; ctx.fillRect(Math.round(hx) + 10, GROUND - 2, 44, 5);
    if (!heroBlink) drawSprite(ctx, hpose, hx, GROUND - 64 + Math.round(Math.sin(t / 400) * 1), 4);
    if (sc.casting) {
      drawSeal(ctx, hx + 32, GROUND - 36, 30, t * 3, 0.9);
      lights.push({ x: hx + 32, y: GROUND - 36, r: 50 });
    }

    // foe / object
    var foeAlive = !sc.done || (a && (a.type === 'attack' || a.type === 'defeat') && ak < 1100);
    if (e.type === 'door') {
      var dx = FOE_X + 8;
      drawSprite(ctx, sc.done ? 'doorOpen' : 'door', dx, GROUND - 96, 6);
      if (!sc.done || (a && ak < 600)) {
        var al = sc.done ? Math.max(0, 1 - ak / 600) : 0.95;
        drawSeal(ctx, dx + 48, GROUND - 46, sc.done ? 26 + ak / 15 : 22, t, al);
        drawSeal(ctx, dx + 48, GROUND - 46, 12, -t * 1.5, al);
        lights.push({ x: dx + 48, y: GROUND - 46, r: 60 });
      }
    } else if (e.type === 'chest') {
      drawSprite(ctx, sc.done ? 'chestOpen' : 'chest', FOE_X + 8, GROUND - 84, 6);
      if (sc.done) lights.push({ x: FOE_X + 56, y: GROUND - 50, r: 70, warm: 0.3 });
    } else if (foeAlive) {
      var big = e.type === 'boss';
      var s = big ? 6 : 5, size = 16 * s;
      var fx = FOE_X + (big ? -8 : 0), fy = GROUND - size + (big ? 4 : 0);
      var name = e.sprite;
      if (name === 'bat') { fy -= 16; if (Math.floor(t / 160) % 2) name = 'bat2'; }
      fy += Math.round(Math.sin(t / 300) * 2);
      if (a && a.type === 'hurt' && ak < 300) fx -= 60 * Math.sin(Math.PI * ak / 300);
      var tint = null;
      if (a && a.type === 'attack' && ak > 220 && ak < 520 && Math.floor(ak / 60) % 2) tint = '#ffffff';
      var dying = sc.done && a && ak > 420;
      if (dying) ctx.globalAlpha = Math.max(0, 1 - (ak - 420) / 600);
      ctx.fillStyle = 'rgba(10,4,20,0.55)'; ctx.fillRect(fx + size * 0.2, GROUND - 2, size * 0.6, 5);
      drawSprite(ctx, name, fx, fy, s, e.pal, true, tint);
      ctx.globalAlpha = 1;
      if (big) lights.push({ x: fx + size / 2, y: fy + size / 2, r: 90, warm: 0.12 });
    }

    // slash sparkle
    if (a && a.type === 'attack' && ak > 200 && ak < 460) {
      var k = (ak - 200) / 260;
      ctx.fillStyle = '#fff4e0';
      for (var i = 0; i < 9; i++) {
        var sx = FOE_X + 20 + i * 8, sy = GROUND - 90 + i * 8;
        if (i / 9 < k) ctx.fillRect(sx, sy, 4, 4);
      }
      ctx.fillStyle = '#ffd34d';
      for (var j = 0; j < 9; j++) if (j / 9 < k) ctx.fillRect(FOE_X + 24 + j * 8, GROUND - 86 + j * 8, 2, 2);
    }

    applyLight(ctx, lights);
    stepEmbers(t, 30, { w: W, h: H });
    drawEmbers(ctx, t);
    drawParticles(ctx, sc.fx);

    // name plate + foe HP (phases)
    if (e.type === 'monster' || e.type === 'boss') {
      var bw = 132, bx = W - bw - 8, by = 8;
      ctx.fillStyle = '#1a0f1f'; ctx.fillRect(bx - 2, by - 2, bw + 4, 26);
      ctx.fillStyle = '#c8901e'; ctx.fillRect(bx - 1, by - 1, bw + 2, 24);
      ctx.fillStyle = '#2a1a40'; ctx.fillRect(bx, by, bw, 22);
      ctx.font = '7px "Press Start 2P", monospace'; ctx.textAlign = 'left';
      var plate = e.name.length > 17 ? e.name.split(' ')[0] : e.name;
      ctx.fillStyle = '#ffd34d'; ctx.fillText(plate, bx + 4, by + 10);
      var frac = sc.phases ? sc.phaseLeft / sc.phases : 1;
      ctx.fillStyle = '#1a0f1f'; ctx.fillRect(bx + 4, by + 14, bw - 8, 5);
      ctx.fillStyle = '#e8323c'; ctx.fillRect(bx + 4, by + 14, Math.round((bw - 8) * frac), 5);
      ctx.fillStyle = '#ff8a8a'; ctx.fillRect(bx + 4, by + 14, Math.round((bw - 8) * frac), 1);
    }

    // full-screen flash
    if (a && a.type === 'attack' && ak > 220 && ak < 340) { ctx.fillStyle = 'rgba(255,244,224,' + (0.55 * (1 - (ak - 220) / 120)) + ')'; ctx.fillRect(0, 0, W, H); }
    if (a && a.type === 'hurt' && ak < 260) { ctx.fillStyle = 'rgba(232,50,60,' + (0.45 * (1 - ak / 260)) + ')'; ctx.fillRect(0, 0, W, H); }
    if (a && a.type === 'open' && ak < 300) { ctx.fillStyle = 'rgba(143,184,255,' + (0.45 * (1 - ak / 300)) + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  root.Render = {
    TILE: TILE, W: W, H: H, PAL: PAL, SPR: SPR, HERO_X: HERO_X, FOE_X: FOE_X, GROUND: GROUND,
    drawSprite: drawSprite, drawWorld: drawWorld, drawScene: drawScene, drawDawnstone: drawDawnstone
  };
})(this);
