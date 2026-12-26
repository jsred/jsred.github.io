import { WORDS, normalizeWord, evaluateGuess, pickWord } from './logica.mjs';

const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
const text = {
  es: {
    start: 'Adiviná la palabra de 5 letras. Tenés 6 intentos.', short: 'Completá las 5 letras.',
    invalid: 'Esa palabra no está en el diccionario de este juego.', next: n => `Intento ${n} de 6.`,
    won: n => `¡La encontraste en ${n} ${n === 1 ? 'intento' : 'intentos'}!`, lost: word => `La palabra era ${word}. ¡Probá otra vez!`,
    correct: 'posición correcta', present: 'otra posición', absent: 'no aparece', empty: 'vacía',
    row: n => `Intento ${n}`, cell: n => `Letra ${n}`, enter: 'Enviar', delete: 'Borrar'
  },
  en: {
    start: 'Guess the 5-letter word. You have 6 tries.', short: 'Enter all 5 letters.',
    invalid: 'That word is not in this game’s dictionary.', next: n => `Attempt ${n} of 6.`,
    won: n => `You found it in ${n} ${n === 1 ? 'try' : 'tries'}!`, lost: word => `The word was ${word}. Try again!`,
    correct: 'correct position', present: 'another position', absent: 'not in word', empty: 'empty',
    row: n => `Attempt ${n}`, cell: n => `Letter ${n}`, enter: 'Enter', delete: 'Delete'
  }
}[lang];
const $ = id => document.getElementById(id);
$('keyboard').setAttribute('aria-label', lang === 'es' ? 'Teclado de Wordle' : 'Wordle keyboard');
let answer, guesses, current, over, keyStates;
const rows = Array.from({ length: 6 }, (_, r) => {
  const row = document.createElement('div');
  row.className = 'word-row';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', text.row(r + 1));
  $('board').append(row);
  return Array.from({ length: 5 }, () => {
    const tile = document.createElement('span');
    row.append(tile);
    return tile;
  });
});
const keys = new Map();
for (const letters of ['QWERTYUIOP', lang === 'es' ? 'ASDFGHJKLÑ' : 'ASDFGHJKL', ['Enter', ...'ZXCVBNM', 'Backspace']]) {
  const row = document.createElement('div');
  row.className = 'key-row';
  for (const key of letters) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = key === 'Enter' ? '↵' : key === 'Backspace' ? '⌫' : key;
    if (key.length > 1) {
      button.className = 'wide';
      button.setAttribute('aria-label', key === 'Enter' ? text.enter : text.delete);
    }
    button.addEventListener('click', () => input(key));
    keys.set(key, button);
    row.append(button);
  }
  $('keyboard').append(row);
}

function render() {
  rows.forEach((row, r) => row.forEach((tile, c) => {
    const guess = guesses[r];
    const letter = (guess?.word ?? (r === guesses.length ? current : ''))[c] || '';
    const state = guess?.result[c];
    tile.textContent = letter;
    tile.className = state || (letter ? 'filled' : '');
    tile.setAttribute('aria-label', `${text.cell(c + 1)}: ${letter || text.empty}${state ? `, ${text[state]}` : ''}`);
  }));
  keys.forEach((button, key) => {
    button.dataset.state = keyStates[key] || '';
    button.disabled = over;
    if (key.length === 1) button.setAttribute('aria-label', key + (keyStates[key] ? `, ${text[keyStates[key]]}` : ''));
  });
}

function input(key) {
  if (over) return;
  if (key === 'Backspace') current = current.slice(0, -1);
  else if (key === 'Enter') {
    if (current.length !== 5) { $('status').textContent = text.short; return; }
    if (!WORDS[lang].includes(current)) { $('status').textContent = text.invalid; return; }
    const result = evaluateGuess(current, answer);
    guesses.push({ word: current, result });
    const rank = { absent: 1, present: 2, correct: 3 };
    [...current].forEach((letter, i) => {
      if ((rank[keyStates[letter]] || 0) < rank[result[i]]) keyStates[letter] = result[i];
    });
    over = current === answer || guesses.length === 6;
    $('status').textContent = current === answer ? text.won(guesses.length) : over ? text.lost(answer) : text.next(guesses.length + 1);
    current = '';
  } else if (/^[A-ZÑ]$/.test(key) && current.length < 5) current += key;
  render();
}

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target.closest('a, input, select, textarea') || event.target === $('again')) return;
  const key = event.key.length === 1 ? normalizeWord(event.key) : event.key;
  if (key === 'Enter' || key === 'Backspace' || /^[A-ZÑ]$/.test(key)) {
    event.preventDefault();
    input(key);
  }
});
function newGame() {
  answer = pickWord(lang, answer);
  guesses = [];
  current = '';
  over = false;
  keyStates = {};
  $('status').textContent = text.start;
  render();
}
$('again').addEventListener('click', () => { newGame(); keys.get('Q').focus({ preventScroll: true }); });
newGame();
