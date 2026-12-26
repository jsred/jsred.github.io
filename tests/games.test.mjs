import test from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, normalizeWord, evaluateGuess, pickWord } from '../juegos/wordle/logica.mjs';
import { TypeFastGame } from '../juegos/type-fast/logica.mjs';
import { PUZZLE_COUNT, PuzzleDeck, puzzleFromId, generatePuzzle, countSolutions, conflicts, isComplete, enterNumber } from '../juegos/sudoku/logica.mjs';

test('Wordle dictionaries contain unique five-letter words', () => {
  for (const words of Object.values(WORDS)) {
    assert.ok(words.length > 100);
    assert.equal(words.length, new Set(words).size);
    for (const word of words) assert.match(word, /^[A-ZÑ]{5}$/);
  }
});
test('Wordle normalizes accents without losing Ñ', () => {
  assert.equal(normalizeWord('árbol'), 'ARBOL');
  assert.equal(normalizeWord('niños'), 'NIÑOS');
  assert.equal(normalizeWord('nin\u0303os'), 'NIÑOS');
});
test('Wordle prioritizes exact positions and never awards an extra duplicate', () => {
  assert.deepEqual(evaluateGuess('APPLE', 'APPLE'), Array(5).fill('correct'));
  assert.deepEqual(evaluateGuess('ALLEY', 'APPLE'), ['correct', 'present', 'absent', 'present', 'absent']);
  assert.deepEqual(evaluateGuess('PAPAL', 'APPLE'), ['present', 'present', 'correct', 'absent', 'present']);
  assert.deepEqual(evaluateGuess('GEESE', 'THOSE'), ['absent', 'absent', 'absent', 'correct', 'correct']);
  assert.deepEqual(evaluateGuess('NIÑOS', 'NIÑOS'), Array(5).fill('correct'));
});
test('Wordle replay picks a different answer in the selected language', () => {
  for (const lang of ['es', 'en']) {
    const previous = WORDS[lang][0];
    const next = pickWord(lang, previous);
    assert.ok(WORDS[lang].includes(next));
    assert.notEqual(next, previous);
  }
});
test('Type Fast accepts exact words, scores streaks and accelerates every five hits', () => {
  const game = new TypeFastGame('es', () => 0);
  assert.equal(game.submit('wrong'), false);
  assert.equal(game.submit(game.word.slice(0, -1)), false);
  const initialDuration = game.duration;
  for (let i = 0; i < 5; i++) {
    const previousWord = game.word;
    assert.equal(game.submit(` ${game.word.toUpperCase()} `), true);
    assert.notEqual(game.word, previousWord);
  }
  assert.equal(game.score, 70);
  assert.equal(game.streak, 5);
  assert.equal(game.bestStreak, 5);
  assert.equal(game.level, 2);
  assert.ok(game.duration < initialDuration);
  assert.equal(game.elapsed, 0);
});
test('Type Fast misses consume lives, reset the streak and end the game', () => {
  const game = new TypeFastGame();
  game.submit(game.word);
  assert.equal(game.tick(game.duration - 1), false);
  assert.equal(game.tick(1), true);
  assert.equal(game.streak, 0);
  assert.equal(game.bestStreak, 1);
  assert.equal(game.lives, 2);
  game.tick(game.duration);
  game.tick(game.duration);
  assert.equal(game.lives, 0);
  assert.equal(game.over, true);
  assert.equal(game.submit(game.word), false);
  assert.equal(game.tick(100000), false);
  const restarted = new TypeFastGame();
  assert.equal(restarted.score, 0);
  assert.equal(restarted.lives, 3);
});
test('Type Fast has a playable minimum deadline at high levels', () => {
  const game = new TypeFastGame();
  for (let i = 0; i < 300; i++) game.submit(game.word);
  assert.equal(game.duration, 1600);
  assert.equal(game.level, 61);
  assert.ok(Number.isFinite(game.score));
});

function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
for (const [difficulty, target] of [['easy', 40], ['medium', 34], ['hard', 28]]) {
  test(`Sudoku ${difficulty}: valid, unique puzzles with matching clues across seeds`, () => {
    const puzzles = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const { puzzle, solution } = generatePuzzle(difficulty, seeded(seed));
      assert.equal(puzzle.length, 81);
      assert.equal(isComplete(solution), true);
      assert.equal(isComplete(puzzle), false);
      assert.equal(conflicts(puzzle).size, 0);
      assert.equal(countSolutions(puzzle), 1);
      assert.ok(puzzle.filter(Boolean).length >= target);
      assert.ok(puzzle.filter(Boolean).length <= target + 4);
      puzzle.forEach((n, i) => { if (n) assert.equal(n, solution[i]); });
      puzzles.add(puzzle.join(''));
    }
    assert.equal(puzzles.size, 12);
  });
}
test('Sudoku catalogue has 1000 distinct solutions, each uniquely playable at every difficulty', () => {
  assert.equal(PUZZLE_COUNT, 1000);
  const solutions = new Set();
  for (let id = 1; id <= PUZZLE_COUNT; id++) {
    let expected;
    for (const difficulty of ['easy', 'medium', 'hard']) {
      const { puzzle, solution } = puzzleFromId(id, difficulty);
      assert.equal(isComplete(solution), true, `solution ${id}`);
      assert.equal(countSolutions(puzzle), 1, `puzzle ${id}, ${difficulty}`);
      puzzle.forEach((value, i) => { if (value) assert.equal(value, solution[i]); });
      if (expected) assert.deepEqual(solution, expected);
      expected = solution;
    }
    solutions.add(expected.join(''));
  }
  assert.equal(solutions.size, PUZZLE_COUNT);
});
test('Sudoku puzzle IDs are repeatable and reject IDs outside the catalogue', () => {
  assert.deepEqual(puzzleFromId(412, 'hard'), puzzleFromId(412, 'hard'));
  for (const id of [0, 1001, -1, 1.5, NaN, '1']) assert.throws(() => puzzleFromId(id), RangeError);
});
test('Sudoku draws every puzzle before repeating and avoids a repeat at the cycle boundary', () => {
  for (const random of [seeded(12), () => 0]) {
    const deck = new PuzzleDeck(random);
    let previous;
    for (let round = 0; round < 2; round++) {
      const ids = Array.from({ length: PUZZLE_COUNT }, () => deck.next());
      assert.notEqual(ids[0], previous);
      assert.equal(new Set(ids).size, PUZZLE_COUNT);
      assert.ok(ids.every(id => id >= 1 && id <= PUZZLE_COUNT));
      previous = ids[ids.length - 1];
    }
  }
});
test('Sudoku solver rejects contradictions and detects multiple solutions', () => {
  assert.equal(countSolutions(Array(81).fill(0)), 2);
  const { solution } = generatePuzzle('easy', seeded(12));
  assert.equal(countSolutions(solution), 1);
  solution[1] = solution[0];
  assert.equal(countSolutions(solution), 0);
  assert.equal(isComplete(solution), false);
  assert.equal(countSolutions([1]), 0);
});
test('Sudoku flags both ends of row, column and box conflicts', () => {
  for (const [a, b] of [[0, 8], [0, 72], [0, 10]]) {
    const board = Array(81).fill(0);
    board[a] = board[b] = 5;
    assert.deepEqual([...conflicts(board)], [a, b]);
    board[b] = 0;
    assert.equal(conflicts(board).size, 0);
  }
  const board = Array(81).fill(0);
  board[0] = board[40] = 5;
  assert.equal(conflicts(board).size, 0);
});
test('Sudoku protects clues, toggles notes, prunes peers and erases entries', () => {
  const givens = Array(81).fill(0);
  givens[0] = 1;
  const board = [...givens];
  const notes = Array.from({ length: 81 }, () => new Set());
  assert.equal(enterNumber(board, notes, givens, 0, 2), false);
  assert.equal(board[0], 1);
  enterNumber(board, notes, givens, 1, 3, true);
  assert.ok(notes[1].has(3));
  assert.equal(board[1], 0);
  enterNumber(board, notes, givens, 1, 3, true);
  assert.equal(notes[1].size, 0);
  for (const index of [1, 2, 40]) enterNumber(board, notes, givens, index, 3, true);
  enterNumber(board, notes, givens, 1, 3);
  assert.equal(board[1], 3);
  assert.equal(notes[1].size, 0);
  assert.equal(notes[2].size, 0);
  assert.ok(notes[40].has(3));
  enterNumber(board, notes, givens, 1, 0);
  assert.equal(board[1], 0);
});
