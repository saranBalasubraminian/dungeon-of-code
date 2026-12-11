/* Web Worker: runs player code away from the page. runner.js kills it on a timeout. */
importScripts('checker.js');
var Checker = self.Checker;
var reply = self.postMessage.bind(self);
self.onmessage = function (e) {
  var r;
  try { r = Checker.runPuzzle(e.data.puzzle, e.data.code); }
  catch (err) { r = { status: 'error', error: String(err && err.message || err), logs: [], tests: [] }; }
  reply({ id: e.data.id, result: r });
};
