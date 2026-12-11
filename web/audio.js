/* Tiny Web Audio chiptune sound effects. */
(function (root) {
  'use strict';
  var ac = null, muted = false;
  function ctx() {
    if (!ac) { var A = root.AudioContext || root.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type, vol, slide, delay) {
    if (muted) return;
    var a = ctx(); if (!a) return;
    var t = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function seq(notes, step, type, vol) { notes.forEach(function (f, i) { tone(f, step * 1.1, type, vol, null, i * step); }); }
  var SFX = {
    step: function () { tone(140, 0.04, 'triangle', 0.04); },
    bump: function () { tone(90, 0.08, 'square', 0.05, 60); },
    open: function () { seq([392, 523, 659], 0.07, 'square', 0.05); },
    run: function () { tone(660, 0.05, 'square', 0.04); },
    hit: function () { tone(880, 0.12, 'sawtooth', 0.06, 220); tone(120, 0.15, 'square', 0.06, 50, 0.05); },
    hurt: function () { tone(220, 0.2, 'sawtooth', 0.07, 70); },
    fizzle: function () { tone(300, 0.15, 'triangle', 0.05, 150); },
    level: function () { seq([523, 659, 784, 1047], 0.09, 'square', 0.05); },
    stairs: function () { seq([784, 659, 523, 392], 0.08, 'triangle', 0.06); },
    win: function () { seq([523, 659, 784, 1047, 784, 1047, 1319], 0.12, 'square', 0.05); },
    select: function () { tone(988, 0.05, 'square', 0.04); }
  };
  root.Sound = {
    play: function (n) { try { if (SFX[n]) SFX[n](); } catch (e) { /* audio is optional */ } },
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; }
  };
})(this);
