# Dungeon of Code

A pixel-art fantasy RPG where your spells are JavaScript. Byte, a young code-knight, descends ten floors of a demon-infested dungeon to take back the Dawnstone from Vorgrath the Demon Lord. Every magic seal, rune chest and demon on the way is beaten by writing a small piece of real JavaScript in your spell tome.

**[▶ Play it live](https://saranbalasubraminian.github.io/dungeon-of-code/)**

![Dungeon of Code: a battle against the Cinder Bats with the spell tome open](docs/screenshot.png)

## How it plays

- **Explore** a torch-lit tile map with the arrow keys or WASD, or the on-screen d-pad on phones.
- **Walk into a seal, chest or demon** to open your spell tome: a brief, starter code, an editor with line numbers, and a CAST button (Ctrl+Enter).
- **Demons fight back.** Fights happen on a battle screen: the hero lunges and slashes when a spell passes all tests, and the demon strikes when it fails. You see damage numbers and a screen flash either way.
- **A failed spell costs HP.** Typos (syntax errors) just fizzle and cost nothing. At 0 HP you faint and wake at the floor entrance. Nothing you solved is lost.
- **Hints cost 1 MP.** Mana refills on every new floor and every level-up.
- **Rune chests** hold healing potions, which you can drink from the inventory at any time.
- **XP and level-ups** raise your max HP. Progress, items and your code drafts are saved in `localStorage`. There is a floor select for replays and a reset in NEW GAME.

## The ten floors

| Floor | Skill | Guardians |
| --- | --- | --- |
| 1 Cellar of Names | variables | Syntax Imp, Seal of Names |
| 2 Hall of Whispers | strings | Ember Bat, Seal of Echoes, rune chest |
| 3 Fork Halls | if / else | Torch Seal, Toll Gargoyle |
| 4 Looping Caverns | loops | Counting Seal, Cinder Bats, chest |
| 5 Array Armory | arrays | Bookend Seal, Off-by-One Imp |
| 6 Spell Library | functions | Nested Seal, Hollow Demon, chest |
| 7 Vault of Objects | objects | Registry Seal, Stack Gargoyle |
| 8 Map & Filter Mines | map / filter | Doubling Seal, Filter Fiend, chest |
| 9 Riddle Spire | small algorithms | Vowel Seal, Riddle Gargoyle |
| 10 Throne of Null | everything | Vorgrath the Demon Lord (3 spells) |

That makes 25 puzzles. Each has visible tests that show expected vs. actual, and hidden tests that only say pass or fail.

## How the code runner works

- Your code runs in a **Web Worker**, away from the page, with no access to the DOM.
- `console.log` output is captured and shown as plain text.
- If a run takes longer than **2 seconds** (an endless loop, say), the worker is terminated and a fresh one is started. The page never freezes.
- Test arguments are copied fresh for every test, so your code can't change them.
- Source checks such as "uses a loop" ignore comments.
- The checking logic (`web/checker.js`) is a plain module. In tests it runs inside a Node `vm` context with a time limit.

**Honest limits**
- The sandbox exists to prevent accidents: endless loops and DOM access. It is not a security boundary. A determined player can read the hidden tests' expected values in the page source, and could fake a pass. It's a learning game running in your own browser, so that's acceptable.
- Progress is stored on this device only. There are no accounts and no leaderboard.

## Run it

No build step and no dependencies. A local server is needed because Web Workers don't run from `file://`.

```bash
npm start        # serves web/ at http://localhost:8000
npm test         # 26 unit tests (Node 18+)
```

**Browser end-to-end test.** Start Edge or Chrome headless with `--remote-debugging-port=9222 --user-data-dir=<a throwaway folder>`, serve `web/`, then:

```bash
node tests/e2e/browser.js 9222 http://localhost:8000/ <screenshot-folder>
```

It plays the game with real key and mouse events, 57 checks in all:
- walking and walls;
- a wrong answer, a syntax error, and an endless loop that gets stopped while the page stays responsive;
- HTML in output shown as text, not run;
- hints spending mana;
- clearing all 10 floors with the reference solutions;
- potions, fainting, and progress surviving a reload;
- the phone layout;
- no console errors.

## Tests

`tests/game.test.js` (Node's built-in test runner) checks:
- every reference solution passes all of its tests, and every starter code fails;
- endless loops time out;
- syntax and runtime errors are reported cleanly;
- console output is captured and capped;
- hidden tests stay hidden;
- maps are closed, and no door or demon can be walked around;
- movement and collision;
- XP, levels, mana, potions and fainting;
- saves round-trip, and malformed saves fall back safely;
- every sprite is a clean grid.

## Credits

All code, story, characters, maps and pixel art are original to this project. The sprites are drawn from character grids in `web/render.js`, and the sound effects are made live with Web Audio.

Fonts, bundled locally under the SIL Open Font License (licenses in `web/fonts/`):
- [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) for headings.
- [VT323](https://fonts.google.com/specimen/VT323) for text and code.
