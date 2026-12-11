/* Runs a player's code against a puzzle's tests. Pure: no DOM, no timers.
 * In the browser it runs inside a Web Worker (runner.js kills the worker on
 * a timeout); in Node tests it runs inside a vm context with a timeout.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Checker = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_LOG_LINES = 200;
  var MAX_LINE = 300;
  // Names shadowed inside the player's code so it cannot talk to the worker
  // by accident. (Not a security boundary: it is the player's own browser.)
  var SHADOW = ['console', 'self', 'globalThis', 'postMessage', 'importScripts', 'fetch', 'XMLHttpRequest', 'close', 'Worker', 'onmessage'];
  var IDENT = /^[A-Za-z_$][\w$]*$/;

  function show(v, depth) {
    depth = depth || 0;
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    var t = typeof v;
    if (t === 'string') return depth ? JSON.stringify(v) : v;
    if (t === 'number') return Object.is(v, -0) ? '0' : String(v);
    if (t === 'boolean' || t === 'bigint') return String(v);
    if (t === 'function') return '[function ' + (v.name || 'anonymous') + ']';
    if (t === 'symbol') return v.toString();
    if (depth > 3) return '…';
    if (Array.isArray(v)) {
      var items = v.slice(0, 20).map(function (x) { return show(x, depth + 1); });
      if (v.length > 20) items.push('…');
      return '[' + items.join(', ') + ']';
    }
    var keys;
    try { keys = Object.keys(v); } catch (e) { return '[object]'; }
    var parts = keys.slice(0, 20).map(function (k) {
      return (IDENT.test(k) ? k : JSON.stringify(k)) + ': ' + show(v[k], depth + 1);
    });
    if (keys.length > 20) parts.push('…');
    return parts.length ? '{ ' + parts.join(', ') + ' }' : '{}';
  }

  // A value shown the way it would appear in code: strings keep their quotes.
  function fmt(v) { return typeof v === 'string' ? JSON.stringify(v) : show(v, 1); }

  function equal(a, b) {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number') return a !== a && b !== b;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) if (!equal(a[i], b[i])) return false;
      return true;
    }
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var j = 0; j < ka.length; j++) {
      if (!Object.prototype.hasOwnProperty.call(b, ka[j]) || !equal(a[ka[j]], b[ka[j]])) return false;
    }
    return true;
  }

  // Fresh copy of test arguments so the player's code cannot change the tests.
  function clone(v) {
    if (Array.isArray(v)) return v.map(clone);
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = clone(v[k]); });
      return o;
    }
    return v;
  }

  // Remove comments (and keep strings intact) so a source check cannot be
  // passed by writing the answer in a comment.
  function stripComments(src) {
    var out = '', i = 0, n = src.length, q = null;
    while (i < n) {
      var c = src[i], d = src[i + 1];
      if (q) {
        out += c;
        if (c === '\\') { out += d || ''; i += 2; continue; }
        if (c === q) q = null;
        i++;
      } else if (c === '"' || c === "'" || c === '`') {
        q = c; out += c; i++;
      } else if (c === '/' && d === '/') {
        while (i < n && src[i] !== '\n') i++;
      } else if (c === '/' && d === '*') {
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
        i += 2;
      } else { out += c; i++; }
    }
    return out;
  }

  function label(t) {
    if (t.label) return t.label;
    if (t.call) return t.call + '(' + t.args.map(fmt).join(', ') + ')';
    if (t.expr) return t.expr;
    if (t.output != null) return 'printed output';
    return 'check';
  }

  function errText(e) {
    if (e && typeof e === 'object' && e.name && e.message !== undefined) return e.name + ': ' + e.message;
    return 'Error: ' + show(e);
  }

  function namesFor(puzzle) {
    var seen = {};
    puzzle.tests.forEach(function (t) {
      var n = t.call || t.expr;
      if (n && IDENT.test(n)) seen[n] = true;
    });
    return Object.keys(seen);
  }

  function buildSource(puzzle, code) {
    var names = namesFor(puzzle);
    var ret = names.map(function (n) {
      return JSON.stringify(n) + ': (typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined)';
    }).join(', ');
    return '"use strict";\n' + code + '\n;return {' + ret + '};';
  }

  /* Returns { status: 'pass' | 'fail' | 'syntax' | 'error', error, logs, tests: [...] }
   * Each test: { label, pass, hidden, got, expected, error } (strings for display;
   * expected is null for hidden tests). */
  function runPuzzle(puzzle, code) {
    code = String(code == null ? '' : code);
    var logs = [];
    function log() {
      if (logs.length >= MAX_LOG_LINES) return;
      var s = Array.prototype.map.call(arguments, function (a) { return show(a); }).join(' ');
      logs.push(s.length > MAX_LINE ? s.slice(0, MAX_LINE) + '…' : s);
    }
    var fakeConsole = { log: log, info: log, warn: log, error: log, debug: log };
    var results = [];
    function record(t, pass, got, err) {
      results.push({
        label: label(t), pass: !!pass, hidden: !!t.hidden,
        got: got === undefined ? null : got,
        expected: t.hidden ? null : (t.output != null ? t.output : (t.code ? null : fmt(t.expected))),
        error: err || null
      });
    }
    function failAll(msg) {
      puzzle.tests.forEach(function (t) { record(t, false, null, msg); });
    }

    var fn;
    try {
      fn = Function.apply(null, SHADOW.concat([buildSource(puzzle, code)]));
    } catch (e) {
      failAll('Your code has a syntax error.');
      return { status: 'syntax', error: errText(e), logs: logs, tests: results };
    }

    var exported, topError = null;
    try {
      exported = fn(fakeConsole);
    } catch (e) {
      topError = errText(e);
    }
    if (topError) {
      failAll(topError);
      return { status: 'error', error: topError, logs: logs, tests: results };
    }

    var stripped = null;
    puzzle.tests.forEach(function (t) {
      if (t.code) {
        if (stripped === null) stripped = stripComments(code);
        var ok = new RegExp(t.code, t.flags || '').test(stripped);
        record(t, ok, ok ? 'yes' : 'no');
      } else if (t.output != null) {
        var printed = logs.join('\n').trim();
        record(t, printed === String(t.output).trim(), printed);
      } else if (t.expr) {
        var v = exported[t.expr];
        record(t, equal(v, t.expected), fmt(v), v === undefined ? t.expr + ' is not defined (or is undefined)' : null);
      } else if (t.call) {
        var f = exported[t.call];
        if (typeof f !== 'function') {
          record(t, false, null, t.call + ' is not a function. Did you define it?');
          return;
        }
        try {
          var r = f.apply(null, clone(t.args));
          record(t, equal(r, t.expected), fmt(r));
        } catch (e) {
          record(t, false, null, errText(e));
        }
      }
    });
    var allPass = results.every(function (r) { return r.pass; });
    return { status: allPass ? 'pass' : 'fail', error: null, logs: logs, tests: results };
  }

  // The puzzle without its reference solution, for sending to the worker.
  function publicPuzzle(p) {
    return { id: p.id, tests: p.tests };
  }

  return {
    runPuzzle: runPuzzle, equal: equal, show: show, fmt: fmt, clone: clone,
    stripComments: stripComments, buildSource: buildSource, publicPuzzle: publicPuzzle
  };
});
