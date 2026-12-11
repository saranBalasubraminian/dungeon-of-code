/* Dungeon of Code: floors, maps and puzzles (data only).
 * Map key: # wall, . floor, @ start, > stairs down, * the Dawnstone (final goal),
 * lowercase letters / B = entities (doors are magic seals) defined in `ents`.
 * Test kinds:
 *   { expr: 'name', expected }            value of a top-level variable
 *   { call: 'fn', args: [...], expected } return value of a function call
 *   { output: '...' }                     everything printed with console.log
 *   { code: 'regex', label }              the source (comments removed) matches
 * hidden: true hides the expected value from the player.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Levels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var P = {};

  /* ---------- Floor 1: variables ---------- */
  P['l1-imp'] = {
    title: 'Name your stats',
    brief: 'The Syntax Imp cackles at heroes who forget who they are. Speak your stats aloud: create a variable `hero` that holds the text "Byte", and a variable `power` that holds 7 times 3. Let JavaScript do the multiplying with `*`.',
    starter: 'let hero = "";\nlet power = 0;\n',
    hints: ['Text goes inside quotes: "Byte".', 'Multiplication uses a star: 7 * 3.'],
    solution: 'let hero = "Byte";\nlet power = 7 * 3;\n',
    tests: [
      { expr: 'hero', expected: 'Byte' },
      { expr: 'power', expected: 21 },
      { code: 'power\\s*=[^;\\n]*\\*', label: 'power is calculated with *', hidden: true }
    ]
  };
  P['l1-door'] = {
    title: 'Seal of Names',
    brief: 'A glowing seal bars the door. It shatters for anyone who declares a variable called `key` holding the number 42. Use `let` or `const`.',
    starter: '// Declare your variable below\n',
    hints: ['A declaration looks like: let name = value;', 'Numbers have no quotes: 42, not "42".'],
    solution: 'const key = 42;\n',
    tests: [
      { expr: 'key', expected: 42 },
      { code: '\\b(let|const)\\s+key\\b', label: 'key is declared with let or const', hidden: true }
    ]
  };

  /* ---------- Floor 2: strings ---------- */
  P['l2-chest'] = {
    title: 'Whispered initials',
    brief: 'The rune chest opens for initials. Write `initials(first, last)` that returns the first letter of each name in capitals, each followed by a dot. initials("ada", "lovelace") gives "A.L."',
    starter: 'function initials(first, last) {\n  // first[0] is the first letter of first\n  return "";\n}\n',
    hints: ['"ada"[0] is "a". "a".toUpperCase() is "A".', 'Glue strings together with +.'],
    solution: 'function initials(first, last) {\n  return first[0].toUpperCase() + "." + last[0].toUpperCase() + ".";\n}\n',
    tests: [
      { call: 'initials', args: ['ada', 'lovelace'], expected: 'A.L.' },
      { call: 'initials', args: ['Grace', 'Hopper'], expected: 'G.H.' },
      { call: 'initials', args: ['linus', 'torvalds'], expected: 'L.T.', hidden: true }
    ]
  };
  P['l2-bat'] = {
    title: 'Polite greeting',
    brief: 'The Ember Bat only lets polite travellers pass. Write `greet(name)` that returns "Hello, " then the name then "!". greet("Byte") gives "Hello, Byte!"',
    starter: 'function greet(name) {\n  return "";\n}\n',
    hints: ['"Hello, " + name joins two strings.', 'Do not forget the "!" at the end.'],
    solution: 'function greet(name) {\n  return "Hello, " + name + "!";\n}\n',
    tests: [
      { call: 'greet', args: ['Byte'], expected: 'Hello, Byte!' },
      { call: 'greet', args: ['Ada'], expected: 'Hello, Ada!' },
      { call: 'greet', args: ['Vorgrath'], expected: 'Hello, Vorgrath!', hidden: true },
      { call: 'greet', args: [''], expected: 'Hello, !', hidden: true }
    ]
  };
  P['l2-door'] = {
    title: 'Seal of Echoes',
    brief: 'This seal only hears a shout. Write `shout(word)` that returns the word in capital letters with "!" on the end. shout("hi") gives "HI!"',
    starter: 'function shout(word) {\n  return word;\n}\n',
    hints: ['Strings have a method: word.toUpperCase()', 'Then add "!" with +.'],
    solution: 'function shout(word) {\n  return word.toUpperCase() + "!";\n}\n',
    tests: [
      { call: 'shout', args: ['hi'], expected: 'HI!' },
      { call: 'shout', args: ['open up'], expected: 'OPEN UP!' },
      { call: 'shout', args: ['Byte'], expected: 'BYTE!', hidden: true },
      { call: 'shout', args: [''], expected: '!', hidden: true }
    ]
  };

  /* ---------- Floor 3: if / else ---------- */
  P['l3-door'] = {
    title: 'The torch seal',
    brief: 'The seal breaks for a hero who can tell dark from light. Write `isDark(light)` that returns true when light is below 5, and false otherwise.',
    starter: 'function isDark(light) {\n  // return true or false\n}\n',
    hints: ['if (light < 5) { return true; }', 'Otherwise return false. (Or just: return light < 5;)'],
    solution: 'function isDark(light) {\n  if (light < 5) {\n    return true;\n  }\n  return false;\n}\n',
    tests: [
      { call: 'isDark', args: [2], expected: true },
      { call: 'isDark', args: [9], expected: false },
      { call: 'isDark', args: [5], expected: false, hidden: true },
      { call: 'isDark', args: [4], expected: true, hidden: true },
      { call: 'isDark', args: [0], expected: true, hidden: true }
    ]
  };
  P['l3-gargoyle'] = {
    title: 'The gargoyle toll',
    brief: 'The Toll Gargoyle charges travellers by age. Write `toll(age)`: under 12 pays 0 coins, 65 or older pays 5, everyone else pays 10.',
    starter: 'function toll(age) {\n  return 10;\n}\n',
    hints: ['Check the two special cases first with if and else if.', '"65 or older" is age >= 65. "under 12" is age < 12.'],
    solution: 'function toll(age) {\n  if (age < 12) {\n    return 0;\n  } else if (age >= 65) {\n    return 5;\n  } else {\n    return 10;\n  }\n}\n',
    tests: [
      { call: 'toll', args: [8], expected: 0 },
      { call: 'toll', args: [30], expected: 10 },
      { call: 'toll', args: [70], expected: 5 },
      { call: 'toll', args: [12], expected: 10, hidden: true },
      { call: 'toll', args: [65], expected: 5, hidden: true },
      { call: 'toll', args: [64], expected: 10, hidden: true },
      { call: 'toll', args: [11], expected: 0, hidden: true }
    ]
  };

  /* ---------- Floor 4: loops ---------- */
  P['l4-door'] = {
    title: 'The counting seal',
    brief: 'Count the seal apart. Use a loop to print the numbers 1 to 5 with console.log, one per line.',
    starter: '// Use a loop to print 1, 2, 3, 4, 5\n',
    hints: ['for (let i = 1; i <= 5; i++) { ... }', 'Inside the loop: console.log(i);'],
    solution: 'for (let i = 1; i <= 5; i++) {\n  console.log(i);\n}\n',
    tests: [
      { output: '1\n2\n3\n4\n5' },
      { code: '\\b(for|while)\\b', label: 'uses a loop', hidden: true }
    ]
  };
  P['l4-chest'] = {
    title: 'The echo chest',
    brief: 'Write `repeatWord(word, times)` that returns the word repeated that many times with nothing between. repeatWord("ha", 3) gives "hahaha". Zero times gives "".',
    starter: 'function repeatWord(word, times) {\n  let result = "";\n  // add word to result, times times\n  return result;\n}\n',
    hints: ['Loop times times.', 'Each time: result = result + word;'],
    solution: 'function repeatWord(word, times) {\n  let result = "";\n  for (let i = 0; i < times; i++) {\n    result += word;\n  }\n  return result;\n}\n',
    tests: [
      { call: 'repeatWord', args: ['ha', 3], expected: 'hahaha' },
      { call: 'repeatWord', args: ['boo', 2], expected: 'booboo' },
      { call: 'repeatWord', args: ['x', 0], expected: '', hidden: true },
      { call: 'repeatWord', args: ['ab', 1], expected: 'ab', hidden: true }
    ]
  };
  P['l4-bat'] = {
    title: 'Sum of the swarm',
    brief: 'The Cinder Bats attack in waves: 1 bat, then 2, then 3... Write `sumTo(n)` that returns 1 + 2 + ... + n. sumTo(3) gives 6. sumTo(0) gives 0.',
    starter: 'function sumTo(n) {\n  let total = 0;\n  return total;\n}\n',
    hints: ['Loop i from 1 up to and including n.', 'Add i to total each time round.'],
    solution: 'function sumTo(n) {\n  let total = 0;\n  for (let i = 1; i <= n; i++) {\n    total += i;\n  }\n  return total;\n}\n',
    tests: [
      { call: 'sumTo', args: [3], expected: 6 },
      { call: 'sumTo', args: [10], expected: 55 },
      { call: 'sumTo', args: [1], expected: 1, hidden: true },
      { call: 'sumTo', args: [0], expected: 0, hidden: true },
      { call: 'sumTo', args: [100], expected: 5050, hidden: true }
    ]
  };

  /* ---------- Floor 5: arrays ---------- */
  P['l5-door'] = {
    title: 'Bookend seal',
    brief: 'Write `firstAndLast(arr)` that returns a new array holding the first and the last item. firstAndLast([1, 2, 3]) gives [1, 3].',
    starter: 'function firstAndLast(arr) {\n  return [];\n}\n',
    hints: ['The first item is arr[0].', 'The last item is arr[arr.length - 1].'],
    solution: 'function firstAndLast(arr) {\n  return [arr[0], arr[arr.length - 1]];\n}\n',
    tests: [
      { call: 'firstAndLast', args: [[1, 2, 3]], expected: [1, 3] },
      { call: 'firstAndLast', args: [['sword', 'shield', 'bow']], expected: ['sword', 'bow'] },
      { call: 'firstAndLast', args: [[7]], expected: [7, 7], hidden: true }
    ]
  };
  P['l5-imp'] = {
    title: 'Count the big ones',
    brief: 'The Off-by-One Imp loves miscounting. Write `countOver(nums, limit)` that returns how many numbers in the array are greater than limit (not equal).',
    starter: 'function countOver(nums, limit) {\n  let count = 0;\n  return count;\n}\n',
    hints: ['for (const n of nums) { ... } visits every number.', 'Only count when n > limit.'],
    solution: 'function countOver(nums, limit) {\n  let count = 0;\n  for (const n of nums) {\n    if (n > limit) count++;\n  }\n  return count;\n}\n',
    tests: [
      { call: 'countOver', args: [[1, 5, 10], 4], expected: 2 },
      { call: 'countOver', args: [[3, 3, 3], 3], expected: 0 },
      { call: 'countOver', args: [[], 1], expected: 0, hidden: true },
      { call: 'countOver', args: [[-1, 0, 1], -2], expected: 3, hidden: true },
      { call: 'countOver', args: [[10, 20, 30, 40], 25], expected: 2, hidden: true }
    ]
  };

  /* ---------- Floor 6: functions ---------- */
  P['l6-chest'] = {
    title: 'The biggest of three',
    brief: 'Write `max3(a, b, c)` that returns the largest of the three numbers.',
    starter: 'function max3(a, b, c) {\n  return a;\n}\n',
    hints: ['Keep a variable best = a, then compare with b and c.', 'Math.max(a, b, c) also works.'],
    solution: 'function max3(a, b, c) {\n  let best = a;\n  if (b > best) best = b;\n  if (c > best) best = c;\n  return best;\n}\n',
    tests: [
      { call: 'max3', args: [1, 5, 3], expected: 5 },
      { call: 'max3', args: [9, 2, 4], expected: 9 },
      { call: 'max3', args: [-1, -5, -3], expected: -1, hidden: true },
      { call: 'max3', args: [2, 2, 1], expected: 2, hidden: true },
      { call: 'max3', args: [0, 0, 7], expected: 7, hidden: true }
    ]
  };
  P['l6-door'] = {
    title: 'Spell inside a spell',
    brief: 'Write two functions. `double(n)` returns n times 2. `quadruple(n)` returns n times 4, but must do it by calling double twice.',
    starter: 'function double(n) {\n}\n\nfunction quadruple(n) {\n}\n',
    hints: ['double(5) should give 10.', 'quadruple can return double(double(n)).'],
    solution: 'function double(n) {\n  return n * 2;\n}\n\nfunction quadruple(n) {\n  return double(double(n));\n}\n',
    tests: [
      { call: 'double', args: [5], expected: 10 },
      { call: 'quadruple', args: [3], expected: 12 },
      { call: 'quadruple', args: [-2], expected: -8, hidden: true },
      { call: 'quadruple', args: [0], expected: 0, hidden: true },
      { code: 'quadruple[\\s\\S]*?(=>|\\{)[\\s\\S]*?double\\s*\\(', label: 'quadruple calls double', hidden: true }
    ]
  };
  P['l6-demon'] = {
    title: 'Missing rank',
    brief: 'The Hollow Demon feeds on missing values. Write `makeTitle(name, rank)` that returns rank + " " + name. If no rank is given, use "Apprentice". makeTitle("Byte") gives "Apprentice Byte".',
    starter: 'function makeTitle(name, rank) {\n  return rank + " " + name;\n}\n',
    hints: ['A missing argument is undefined.', 'Default parameter: function makeTitle(name, rank = "Apprentice")'],
    solution: 'function makeTitle(name, rank = "Apprentice") {\n  return rank + " " + name;\n}\n',
    tests: [
      { call: 'makeTitle', args: ['Byte', 'Mage'], expected: 'Mage Byte' },
      { call: 'makeTitle', args: ['Byte'], expected: 'Apprentice Byte' },
      { call: 'makeTitle', args: ['Ada', 'Archmage'], expected: 'Archmage Ada', hidden: true },
      { call: 'makeTitle', args: ['Null'], expected: 'Apprentice Null', hidden: true }
    ]
  };

  /* ---------- Floor 7: objects ---------- */
  P['l7-door'] = {
    title: 'Hero registry',
    brief: 'The vault seal checks a register of heroes. Write `makeHero(name, hp)` that returns an object with three properties: name, hp, and level (always 1).',
    starter: 'function makeHero(name, hp) {\n  return {};\n}\n',
    hints: ['Object syntax: { key: value, other: value }', 'return { name: name, hp: hp, level: 1 };'],
    solution: 'function makeHero(name, hp) {\n  return { name: name, hp: hp, level: 1 };\n}\n',
    tests: [
      { call: 'makeHero', args: ['Byte', 10], expected: { name: 'Byte', hp: 10, level: 1 } },
      { call: 'makeHero', args: ['Ada', 3], expected: { name: 'Ada', hp: 3, level: 1 }, hidden: true }
    ]
  };
  P['l7-gargoyle'] = {
    title: 'Healing cap',
    brief: 'The Stack Gargoyle hits like falling stone, so heal up. Write `heal(hero, amount)` that returns the hero\'s new hp: hero.hp plus amount, but never more than hero.maxHp.',
    starter: 'function heal(hero, amount) {\n  return hero.hp + amount;\n}\n',
    hints: ['Read properties with a dot: hero.hp, hero.maxHp.', 'If the total is bigger than hero.maxHp, return hero.maxHp instead. Math.min helps.'],
    solution: 'function heal(hero, amount) {\n  return Math.min(hero.hp + amount, hero.maxHp);\n}\n',
    tests: [
      { call: 'heal', args: [{ hp: 3, maxHp: 10 }, 4], expected: 7 },
      { call: 'heal', args: [{ hp: 8, maxHp: 10 }, 5], expected: 10 },
      { call: 'heal', args: [{ hp: 10, maxHp: 10 }, 1], expected: 10, hidden: true },
      { call: 'heal', args: [{ hp: 0, maxHp: 5 }, 0], expected: 0, hidden: true },
      { call: 'heal', args: [{ hp: 1, maxHp: 20 }, 18], expected: 19, hidden: true }
    ]
  };

  /* ---------- Floor 8: map / filter ---------- */
  P['l8-door'] = {
    title: 'The doubling seal',
    brief: 'Write `doubleAll(nums)` that returns a new array with every number doubled. Use the array method .map.',
    starter: 'function doubleAll(nums) {\n  return nums;\n}\n',
    hints: ['nums.map(fn) calls fn on every item and collects the results.', 'return nums.map(n => n * 2);'],
    solution: 'function doubleAll(nums) {\n  return nums.map(n => n * 2);\n}\n',
    tests: [
      { call: 'doubleAll', args: [[1, 2, 3]], expected: [2, 4, 6] },
      { call: 'doubleAll', args: [[]], expected: [] },
      { call: 'doubleAll', args: [[-5, 0.5]], expected: [-10, 1], hidden: true },
      { code: '\\.map\\s*\\(', label: 'uses .map', hidden: true }
    ]
  };
  P['l8-chest'] = {
    title: 'Count the loot',
    brief: 'Write `totalGold(chests)` that adds up the gold property of every chest in the array. totalGold([{ gold: 5 }, { gold: 10 }]) gives 15.',
    starter: 'function totalGold(chests) {\n  return 0;\n}\n',
    hints: ['A loop with a running total works.', 'Or: chests.reduce((sum, c) => sum + c.gold, 0)'],
    solution: 'function totalGold(chests) {\n  let sum = 0;\n  for (const c of chests) sum += c.gold;\n  return sum;\n}\n',
    tests: [
      { call: 'totalGold', args: [[{ gold: 5 }, { gold: 10 }]], expected: 15 },
      { call: 'totalGold', args: [[]], expected: 0 },
      { call: 'totalGold', args: [[{ gold: 1 }, { gold: 2 }, { gold: 3 }]], expected: 6, hidden: true }
    ]
  };
  P['l8-fiend'] = {
    title: 'Who is still standing?',
    brief: 'The Filter Fiend hides among the fallen. Write `aliveNames(monsters)` that returns the names of the monsters whose hp is above 0, in the same order. Try .filter and then .map.',
    starter: 'function aliveNames(monsters) {\n  return [];\n}\n',
    hints: ['monsters.filter(m => m.hp > 0) keeps the living ones.', 'Then .map(m => m.name) turns them into names.'],
    solution: 'function aliveNames(monsters) {\n  return monsters.filter(m => m.hp > 0).map(m => m.name);\n}\n',
    tests: [
      { call: 'aliveNames', args: [[{ name: 'bat', hp: 0 }, { name: 'imp', hp: 3 }]], expected: ['imp'] },
      { call: 'aliveNames', args: [[{ name: 'slime', hp: 1 }, { name: 'ghost', hp: 2 }]], expected: ['slime', 'ghost'] },
      { call: 'aliveNames', args: [[{ name: 'a', hp: 0 }, { name: 'b', hp: -1 }]], expected: [], hidden: true },
      { call: 'aliveNames', args: [[]], expected: [], hidden: true }
    ]
  };

  /* ---------- Floor 9: small algorithms ---------- */
  P['l9-door'] = {
    title: 'Vowel seal',
    brief: 'Write `countVowels(text)` that returns how many vowels (a, e, i, o, u) the text contains. Capital letters count too.',
    starter: 'function countVowels(text) {\n  return 0;\n}\n',
    hints: ['Lower-case the text first: text.toLowerCase()', '"aeiou".includes(ch) tells you if ch is a vowel.'],
    solution: 'function countVowels(text) {\n  let count = 0;\n  for (const ch of text.toLowerCase()) {\n    if ("aeiou".includes(ch)) count++;\n  }\n  return count;\n}\n',
    tests: [
      { call: 'countVowels', args: ['dungeon'], expected: 3 },
      { call: 'countVowels', args: ['BYTE'], expected: 1 },
      { call: 'countVowels', args: [''], expected: 0, hidden: true },
      { call: 'countVowels', args: ['rhythm'], expected: 0, hidden: true },
      { call: 'countVowels', args: ['AEIOU aeiou'], expected: 10, hidden: true }
    ]
  };
  P['l9-gargoyle'] = {
    title: 'The mirror riddle',
    brief: 'The Riddle Gargoyle asks: does this word read the same backwards? Write `isPalindrome(word)` that returns true or false. Ignore capital letters: "Level" counts.',
    starter: 'function isPalindrome(word) {\n  return false;\n}\n',
    hints: ['Reverse a string: w.split("").reverse().join("")', 'Compare lower-case versions of both.'],
    solution: 'function isPalindrome(word) {\n  const w = word.toLowerCase();\n  return w === w.split("").reverse().join("");\n}\n',
    tests: [
      { call: 'isPalindrome', args: ['racecar'], expected: true },
      { call: 'isPalindrome', args: ['dragon'], expected: false },
      { call: 'isPalindrome', args: ['Level'], expected: true, hidden: true },
      { call: 'isPalindrome', args: ['a'], expected: true, hidden: true },
      { call: 'isPalindrome', args: ['ab'], expected: false, hidden: true }
    ]
  };

  /* ---------- Floor 10: Vorgrath the Demon Lord ---------- */
  P['l10-b1'] = {
    title: 'Phase 1: Null breath',
    brief: 'Vorgrath the Demon Lord breathes null over everything. Write `safeLength(list)` that returns the length of the list, or 0 when list is null or undefined.',
    starter: 'function safeLength(list) {\n  return list.length;\n}\n',
    hints: ['Check first: if (list === null || list === undefined) return 0;', 'Shorter: if (list == null) covers both.'],
    solution: 'function safeLength(list) {\n  if (list == null) return 0;\n  return list.length;\n}\n',
    tests: [
      { call: 'safeLength', args: [[1, 2, 3]], expected: 3 },
      { call: 'safeLength', args: [null], expected: 0 },
      { call: 'safeLength', args: [undefined], expected: 0, hidden: true },
      { call: 'safeLength', args: [[]], expected: 0, hidden: true }
    ]
  };
  P['l10-b2'] = {
    title: 'Phase 2: Rune of threes and fives',
    brief: 'Write `rune(n)`: return "Fizz" if n divides by 3, "Buzz" if it divides by 5, "FizzBuzz" if both, and otherwise the number as a string. rune(7) gives "7".',
    starter: 'function rune(n) {\n  return String(n);\n}\n',
    hints: ['n % 3 === 0 means n divides by 3.', 'Check "both" (n % 15 === 0) before the single cases.'],
    solution: 'function rune(n) {\n  if (n % 15 === 0) return "FizzBuzz";\n  if (n % 3 === 0) return "Fizz";\n  if (n % 5 === 0) return "Buzz";\n  return String(n);\n}\n',
    tests: [
      { call: 'rune', args: [3], expected: 'Fizz' },
      { call: 'rune', args: [5], expected: 'Buzz' },
      { call: 'rune', args: [15], expected: 'FizzBuzz' },
      { call: 'rune', args: [7], expected: '7' },
      { call: 'rune', args: [30], expected: 'FizzBuzz', hidden: true },
      { call: 'rune', args: [9], expected: 'Fizz', hidden: true },
      { call: 'rune', args: [10], expected: 'Buzz', hidden: true },
      { call: 'rune', args: [1], expected: '1', hidden: true }
    ]
  };
  P['l10-b3'] = {
    title: 'Phase 3: Battle report',
    brief: 'Final strike against the Demon Lord! Write `battleReport(party)`: given an array of { name, hp }, return an object { alive, names } where alive is how many have hp above 0 and names is their names joined with ", ".',
    starter: 'function battleReport(party) {\n  return { alive: 0, names: "" };\n}\n',
    hints: ['const living = party.filter(p => p.hp > 0);', 'alive is living.length; names is living.map(p => p.name).join(", ")'],
    solution: 'function battleReport(party) {\n  const living = party.filter(p => p.hp > 0);\n  return { alive: living.length, names: living.map(p => p.name).join(", ") };\n}\n',
    tests: [
      { call: 'battleReport', args: [[{ name: 'Byte', hp: 4 }, { name: 'Ada', hp: 0 }, { name: 'Linus', hp: 2 }]], expected: { alive: 2, names: 'Byte, Linus' } },
      { call: 'battleReport', args: [[]], expected: { alive: 0, names: '' }, hidden: true },
      { call: 'battleReport', args: [[{ name: 'Solo', hp: 1 }]], expected: { alive: 1, names: 'Solo' }, hidden: true }
    ]
  };

  Object.keys(P).forEach(function (id) { P[id].id = id; });

  var FLOORS = [
    {
      name: 'Cellar of Names', skill: 'Variables',
      story: 'Byte, a young code-knight with a spell tome, descends into the demon pit. Vorgrath the Demon Lord stole the Dawnstone, and the kingdom above has fallen dark.',
      map: [
        '####################',
        '#......#.....#.....#',
        '#..@...#.....#.....#',
        '#......#.....#.....#',
        '#......#.....#..>..#',
        '#......m.....d.....#',
        '#......#.....#.....#',
        '#......#.....#.....#',
        '#......#.....#.....#',
        '#......#.....#.....#',
        '#......#.....#.....#',
        '####################'
      ],
      ents: {
        m: { id: 'm', type: 'monster', name: 'Syntax Imp', sprite: 'imp', atk: 1, xp: 20, puzzles: ['l1-imp'] },
        d: { id: 'd', type: 'door', name: 'Seal of Names', atk: 1, xp: 10, puzzles: ['l1-door'] }
      }
    },
    {
      name: 'Hall of Whispers', skill: 'Strings',
      story: 'Words echo off these walls. Down here, text is power, and the bats are listening.',
      map: [
        '####################',
        '#.....#......#.....#',
        '#.@...#......#.....#',
        '#.....#..##..#..>..#',
        '#.....#..##..#.....#',
        '#.....#......#.....#',
        '#.....m......d.....#',
        '#.....#......#.....#',
        '#c....#..##..#.....#',
        '#.....#..##..#.....#',
        '#.....#......#.....#',
        '####################'
      ],
      ents: {
        c: { id: 'c', type: 'chest', name: 'Rune Chest', atk: 1, xp: 15, puzzles: ['l2-chest'] },
        m: { id: 'm', type: 'monster', name: 'Ember Bat', sprite: 'bat', atk: 1, xp: 20, puzzles: ['l2-bat'] },
        d: { id: 'd', type: 'door', name: 'Seal of Echoes', atk: 1, xp: 10, puzzles: ['l2-door'] }
      }
    },
    {
      name: 'Fork Halls', skill: 'If / else',
      story: 'Every corridor splits, and a stone gargoyle watches the fork.',
      map: [
        '####################',
        '#.@.......#........#',
        '#.........#...>....#',
        '#.........#........#',
        '#####d#####........#',
        '#.........#........#',
        '#.........#........#',
        '#.........m........#',
        '#.........#........#',
        '#.........#........#',
        '#.........#........#',
        '####################'
      ],
      ents: {
        d: { id: 'd', type: 'door', name: 'Torch Seal', atk: 1, xp: 10, puzzles: ['l3-door'] },
        m: { id: 'm', type: 'monster', name: 'Toll Gargoyle', sprite: 'gargoyle', atk: 2, xp: 25, puzzles: ['l3-gargoyle'] }
      }
    },
    {
      name: 'Looping Caverns', skill: 'Loops',
      story: 'The tunnels go round and round. Cinder bats flap in the smoke.',
      map: [
        '####################',
        '#....#.........#...#',
        '#.@..#..c......#...#',
        '#....#.........#.>.#',
        '#....#..####...#...#',
        '#....d..#..#...m...#',
        '#....#..####...#...#',
        '#....#.........#...#',
        '#....#.........#...#',
        '#....#.........#...#',
        '#....#.........#...#',
        '####################'
      ],
      ents: {
        d: { id: 'd', type: 'door', name: 'Counting Seal', atk: 1, xp: 10, puzzles: ['l4-door'] },
        c: { id: 'c', type: 'chest', name: 'Ember Chest', atk: 1, xp: 15, puzzles: ['l4-chest'] },
        m: { id: 'm', type: 'monster', name: 'Cinder Bats', sprite: 'bat', pal: { r: '#ff9a2e', R: '#b8461b' }, atk: 2, xp: 25, puzzles: ['l4-bat'] }
      }
    },
    {
      name: 'Array Armory', skill: 'Arrays',
      story: 'The demons\' armory: racks of blades in neat rows, every one numbered from zero.',
      map: [
        '####################',
        '#........#.........#',
        '#..@.....#....>....#',
        '#........#.........#',
        '#........#.........#',
        '####d#########m#####',
        '#..................#',
        '#..................#',
        '#..................#',
        '#..................#',
        '#..................#',
        '####################'
      ],
      ents: {
        d: { id: 'd', type: 'door', name: 'Bookend Seal', atk: 1, xp: 10, puzzles: ['l5-door'] },
        m: { id: 'm', type: 'monster', name: 'Off-by-One Imp', sprite: 'imp', pal: { r: '#b04fe0', R: '#5e2490', o: '#ffd34d' }, atk: 2, xp: 30, puzzles: ['l5-imp'] }
      }
    },
    {
      name: 'Spell Library', skill: 'Functions',
      story: 'Burnt spellbooks line the shelves. A good spell can call another spell.',
      map: [
        '####################',
        '#..#.....#.........#',
        '#@.#.....#.........#',
        '#..#..c..#....>....#',
        '#..#.....#.........#',
        '#..d.....#.........#',
        '#..#.....#.........#',
        '#..#.....m.........#',
        '#..#.....#.........#',
        '#..#.....#.........#',
        '#..#.....#.........#',
        '####################'
      ],
      ents: {
        c: { id: 'c', type: 'chest', name: 'Tome Chest', atk: 1, xp: 15, puzzles: ['l6-chest'] },
        d: { id: 'd', type: 'door', name: 'Nested Seal', atk: 1, xp: 10, puzzles: ['l6-door'] },
        m: { id: 'm', type: 'monster', name: 'Hollow Demon', sprite: 'demon', atk: 2, xp: 30, puzzles: ['l6-demon'] }
      }
    },
    {
      name: 'Vault of Objects', skill: 'Objects',
      story: 'Everything in the demons\' vault has a label and a value.',
      map: [
        '####################',
        '#.....#............#',
        '#.@...#.########...#',
        '#.....#.#......#...#',
        '#.....d.#..>...#...#',
        '#.....#.#......#...#',
        '#.....#.###m####...#',
        '#.....#............#',
        '#.....#............#',
        '#.....#............#',
        '#.....#............#',
        '####################'
      ],
      ents: {
        d: { id: 'd', type: 'door', name: 'Registry Seal', atk: 1, xp: 10, puzzles: ['l7-door'] },
        m: { id: 'm', type: 'monster', name: 'Stack Gargoyle', sprite: 'gargoyle', pal: { x: '#b89a6a', X: '#7a6040', y: '#ff5a3c' }, atk: 3, xp: 35, puzzles: ['l7-gargoyle'] }
      }
    },
    {
      name: 'Map & Filter Mines', skill: 'map / filter',
      story: 'Lava mines where fiends sift whole carts of rock, keeping only what shines.',
      map: [
        '####################',
        '#@...........#.....#',
        '#............#.....#',
        '#............#..>..#',
        '#######d######.....#',
        '#.......c....#.....#',
        '#............#.....#',
        '#............m.....#',
        '#.....##.....#.....#',
        '#.....##.....#.....#',
        '#............#.....#',
        '####################'
      ],
      ents: {
        d: { id: 'd', type: 'door', name: 'Doubling Seal', atk: 1, xp: 10, puzzles: ['l8-door'] },
        c: { id: 'c', type: 'chest', name: 'Ore Chest', atk: 1, xp: 15, puzzles: ['l8-chest'] },
        m: { id: 'm', type: 'monster', name: 'Filter Fiend', sprite: 'demon', pal: { r: '#2f6bff', R: '#1a3a8f', o: '#ffd34d' }, atk: 3, xp: 35, puzzles: ['l8-fiend'] }
      }
    },
    {
      name: 'Riddle Spire', skill: 'Algorithms',
      story: 'Deep below, the gargoyles stop fighting and start asking riddles.',
      map: [
        '####################',
        '#.@.......#........#',
        '#.........#..##....#',
        '#..##.....#..##....#',
        '#..##.....d........#',
        '#.........#........#',
        '###########m########',
        '#..................#',
        '#..##..##..##..##..#',
        '#..................#',
        '#........>.........#',
        '####################'
      ],
      ents: {
        d: { id: 'd', type: 'door', name: 'Vowel Seal', atk: 1, xp: 15, puzzles: ['l9-door'] },
        m: { id: 'm', type: 'monster', name: 'Riddle Gargoyle', sprite: 'gargoyle', pal: { x: '#6fa8a0', X: '#3f6e68' }, atk: 3, xp: 40, puzzles: ['l9-gargoyle'] }
      }
    },
    {
      name: 'Throne of Null', skill: 'Everything',
      story: 'Vorgrath the Demon Lord sits on a throne of embers with the Dawnstone. Three spells will break him.',
      map: [
        '####################',
        '#.......#....#.....#',
        '#.@.....#....#.....#',
        '#.......#....#..*..#',
        '#.......#....#.....#',
        '#............B.....#',
        '#.......#....#.....#',
        '#.......#....#.....#',
        '#.......#....#.....#',
        '#.......#....#.....#',
        '#.......#....#.....#',
        '####################'
      ],
      ents: {
        B: { id: 'B', type: 'boss', name: 'Vorgrath the Demon Lord', sprite: 'lord', atk: 3, xp: 40, puzzles: ['l10-b1', 'l10-b2', 'l10-b3'] }
      }
    }
  ];

  return { floors: FLOORS, puzzles: P };
});
