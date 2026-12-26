import { PUZZLE_COUNT, PuzzleDeck, puzzleFromId, conflicts, peers, isComplete, enterNumber } from './logica.mjs';

const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
const text = {
  es: {
    puzzle: id => `Tablero #${id} · ${PUZZLE_COUNT} disponibles`,
    start: 'Elegí una casilla y un número para empezar.', won: '¡Tablero completo! Bien jugado.', empty: 'vacía', fixed: 'pista fija', conflict: 'conflicto',
    status: (left, count) => `${left} casillas por completar.${count ? ` ${count} casillas en conflicto.` : ''}`,
    cell: (r, c) => `Fila ${r}, columna ${c}`, notes: 'notas', erase: 'Borrar'
  },
  en: {
    puzzle: id => `Puzzle #${id} · ${PUZZLE_COUNT} available`,
    start: 'Choose a cell and a number to begin.', won: 'Puzzle complete! Well played.', empty: 'empty', fixed: 'fixed clue', conflict: 'conflict',
    status: (left, count) => `${left} cells to fill.${count ? ` ${count} conflicting cells.` : ''}`,
    cell: (r, c) => `Row ${r}, column ${c}`, notes: 'notes', erase: 'Erase'
  }
}[lang];
const $ = id => document.getElementById(id);
document.querySelectorAll('#difficulty option').forEach(option => {
  if (option.dataset.lang !== lang) option.remove();
});
$('difficulty').value = 'medium';
const deck = new PuzzleDeck();
let givens, board, notes, selected = 0, noteMode = false, over = false;
const cells = Array.from({ length: 81 }, (_, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cell';
  if (i % 9 === 2 || i % 9 === 5) button.classList.add('box-right');
  if (Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5) button.classList.add('box-bottom');
  button.addEventListener('click', () => select(i));
  $('board').append(button);
  return button;
});
for (let n = 1; n <= 9; n++) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = n;
  button.addEventListener('click', () => { enter(n); cells[selected].focus({ preventScroll: true }); });
  $('numbers').append(button);
}

function render() {
  const errors = conflicts(board);
  cells.forEach((cell, i) => {
    cell.replaceChildren();
    if (board[i]) cell.textContent = board[i];
    else if (notes[i].size) {
      const grid = document.createElement('span');
      grid.className = 'notes';
      grid.setAttribute('aria-hidden', 'true');
      for (let n = 1; n <= 9; n++) {
        const note = document.createElement('span');
        note.textContent = notes[i].has(n) ? n : '';
        grid.append(note);
      }
      cell.append(grid);
    }
    cell.classList.toggle('fixed', Boolean(givens[i]));
    cell.classList.toggle('selected', i === selected);
    cell.classList.toggle('related', peers(i, selected));
    cell.classList.toggle('same', Boolean(board[selected]) && board[i] === board[selected]);
    cell.classList.toggle('conflict', errors.has(i));
    cell.tabIndex = i === selected ? 0 : -1;
    cell.setAttribute('aria-pressed', i === selected);
    cell.setAttribute('aria-disabled', Boolean(givens[i]) || over);
    const value = board[i] || (notes[i].size ? `${text.notes}: ${[...notes[i]].sort().join(', ')}` : text.empty);
    cell.setAttribute('aria-label', `${text.cell(Math.floor(i / 9) + 1, i % 9 + 1)}: ${value}${givens[i] ? `, ${text.fixed}` : ''}${errors.has(i) ? `, ${text.conflict}` : ''}`);
    cell.setAttribute('aria-invalid', errors.has(i));
  });
  $('status').textContent = over ? text.won : text.status(board.filter(n => !n).length, errors.size);
}
function select(index, focus = false) {
  selected = index;
  render();
  if (focus) cells[selected].focus({ preventScroll: true });
}
function enter(value) {
  if (over) return;
  enterNumber(board, notes, givens, selected, value, noteMode);
  over = isComplete(board);
  render();
}
$('board').addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
  if (event.key in moves) {
    event.preventDefault();
    const row = Math.floor(selected / 9), col = selected % 9;
    if ((event.key === 'ArrowLeft' && col === 0) || (event.key === 'ArrowRight' && col === 8) ||
        (event.key === 'ArrowUp' && row === 0) || (event.key === 'ArrowDown' && row === 8)) return;
    select(selected + moves[event.key], true);
  } else if (/^[1-9]$/.test(event.key)) { event.preventDefault(); enter(Number(event.key)); }
  else if (['Backspace', 'Delete', '0'].includes(event.key)) { event.preventDefault(); enter(0); }
  else if (event.key.toLowerCase() === 'n') { event.preventDefault(); toggleNotes(); }
});
function toggleNotes() {
  noteMode = !noteMode;
  $('notes').setAttribute('aria-pressed', noteMode);
}
$('notes').addEventListener('click', toggleNotes);
$('erase').addEventListener('click', () => { enter(0); cells[selected].focus({ preventScroll: true }); });
function restart() {
  board = [...givens];
  notes = Array.from({ length: 81 }, () => new Set());
  selected = givens.findIndex(n => !n);
  over = false;
  noteMode = false;
  $('notes').setAttribute('aria-pressed', false);
  render();
}
function newGame() {
  const id = deck.next();
  givens = puzzleFromId(id, $('difficulty').value).puzzle;
  $('puzzle-id').textContent = text.puzzle(id);
  restart();
  $('status').textContent = text.start;
}
$('restart').addEventListener('click', restart);
$('new').addEventListener('click', newGame);
$('difficulty').addEventListener('change', newGame);
newGame();
