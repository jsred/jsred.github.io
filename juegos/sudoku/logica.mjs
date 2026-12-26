export function peers(a, b) {
  return Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 ||
    (Math.floor(a / 27) === Math.floor(b / 27) && Math.floor(a % 9 / 3) === Math.floor(b % 9 / 3));
}

export function conflicts(board) {
  const result = new Set();
  for (let a = 0; a < 81; a++) {
    if (!board[a]) continue;
    for (let b = a + 1; b < 81; b++) {
      if (board[a] === board[b] && peers(a, b)) { result.add(a); result.add(b); }
    }
  }
  return result;
}

export function countSolutions(board, limit = 2) {
  if (board.length !== 81 || board.some(n => !Number.isInteger(n) || n < 0 || n > 9) || conflicts(board).size) return 0;
  const cells = [...board];
  const rows = Array(9).fill(0), columns = Array(9).fill(0), boxes = Array(9).fill(0);
  const boxOf = i => Math.floor(i / 27) * 3 + Math.floor(i % 9 / 3);
  cells.forEach((n, i) => {
    if (!n) return;
    rows[Math.floor(i / 9)] |= 1 << n;
    columns[i % 9] |= 1 << n;
    boxes[boxOf(i)] |= 1 << n;
  });
  let count = 0;
  function solve() {
    let index = -1, candidates = 0, fewest = 10;
    for (let i = 0; i < 81; i++) {
      if (cells[i]) continue;
      const mask = 0x3fe & ~(rows[Math.floor(i / 9)] | columns[i % 9] | boxes[boxOf(i)]);
      let bits = mask, size = 0;
      while (bits) { bits &= bits - 1; size++; }
      if (!size) return;
      if (size < fewest) { index = i; candidates = mask; fewest = size; }
      if (size === 1) break;
    }
    if (index === -1) { count++; return; }
    const row = Math.floor(index / 9), column = index % 9, box = boxOf(index);
    for (let n = 1; n <= 9 && count < limit; n++) {
      const bit = 1 << n;
      if (!(candidates & bit)) continue;
      cells[index] = n;
      rows[row] |= bit; columns[column] |= bit; boxes[box] |= bit;
      solve();
      cells[index] = 0;
      rows[row] &= ~bit; columns[column] &= ~bit; boxes[box] &= ~bit;
    }
  }
  solve();
  return count;
}

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const PUZZLE_COUNT = 1000;

// Each numbered puzzle has the same solution on every visit and difficulty.
export function puzzleFromId(id, difficulty = 'medium') {
  if (!Number.isInteger(id) || id < 1 || id > PUZZLE_COUNT) throw new RangeError('Invalid Sudoku ID');
  let seed = id;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return generatePuzzle(difficulty, random);
}

export class PuzzleDeck {
  constructor(random = Math.random) {
    this.random = random;
    this.remaining = [];
    this.previous = null;
  }
  next() {
    if (!this.remaining.length) {
      this.remaining = shuffle(Array.from({ length: PUZZLE_COUNT }, (_, i) => i + 1), this.random);
      const last = this.remaining.length - 1;
      if (this.remaining[last] === this.previous) {
        [this.remaining[0], this.remaining[last]] = [this.remaining[last], this.remaining[0]];
      }
    }
    this.previous = this.remaining.pop();
    return this.previous;
  }
}

export function generatePuzzle(difficulty = 'medium', random = Math.random) {
  const groups = [0, 1, 2];
  const order = () => shuffle(groups, random).flatMap(group => shuffle(groups, random).map(n => group * 3 + n));
  const rows = order(), columns = order(), digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random);
  const solution = rows.flatMap(row => columns.map(column => digits[(row * 3 + Math.floor(row / 3) + column) % 9]));
  const puzzle = [...solution];
  const target = { easy: 40, medium: 34, hard: 28 }[difficulty] ?? 34;
  let clues = 81;
  for (const i of shuffle(Array.from({ length: 81 }, (_, i) => i), random)) {
    const value = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle) !== 1) puzzle[i] = value;
    else clues--;
    if (clues <= target) break;
  }
  return { puzzle, solution };
}

export function isComplete(board) {
  return board.length === 81 && board.every(n => Number.isInteger(n) && n >= 1 && n <= 9) && conflicts(board).size === 0;
}

export function enterNumber(board, notes, givens, index, value, noteMode = false) {
  if (givens[index]) return false;
  if (noteMode && value) {
    if (board[index]) return false;
    notes[index].has(value) ? notes[index].delete(value) : notes[index].add(value);
  } else {
    board[index] = value;
    notes[index].clear();
    if (value) notes.forEach((set, i) => { if (peers(index, i)) set.delete(value); });
  }
  return true;
}
