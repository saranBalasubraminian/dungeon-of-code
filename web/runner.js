/* Runs code in a Web Worker with a time limit. An infinite loop cannot freeze
 * the page: after the limit the worker is terminated and a fresh one made. */
(function (root) {
  'use strict';
  var LIMIT_MS = 2000;
  var worker = null, seq = 0;

  function spawn() { worker = new Worker('worker.js'); return worker; }

  function run(puzzle, code) {
    return new Promise(function (resolve) {
      var w = worker || spawn();
      var id = ++seq;
      var settled = false;
      function done(r) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        w.onmessage = null; w.onerror = null;
        resolve(r);
      }
      function kill() { w.terminate(); if (worker === w) worker = null; }
      var timer = setTimeout(function () {
        kill();
        done({ status: 'timeout', error: null, logs: [], tests: [] });
      }, LIMIT_MS);
      w.onmessage = function (e) {
        if (!e.data || e.data.id !== id) return;
        done(e.data.result);
      };
      w.onerror = function (e) {
        if (e.preventDefault) e.preventDefault();
        kill();
        done({ status: 'error', error: e.message || 'The code runner crashed.', logs: [], tests: [] });
      };
      w.postMessage({ id: id, puzzle: puzzle, code: code });
    });
  }

  root.Runner = { run: run, warm: function () { if (!worker) spawn(); }, LIMIT_MS: LIMIT_MS };
})(this);
