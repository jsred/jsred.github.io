(() => {
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const MARKS = {
    x: '<svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M15 15 85 85"/><path pathLength="1" d="M85 15 15 85"/></svg>',
    o: '<svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M50 12a38 38 0 1 1 0 76 38 38 0 0 1 0-76"/></svg>'
  };
  const TEXT = {
    es: {
      solo: { x: 'Vos (X)', o: 'Máquina (O)', turnX: 'Te toca', turnO: 'Piensa la máquina…', winX: '¡Ganaste!', winO: 'Ganó la máquina' },
      duo: { x: 'X', o: 'O', turnX: 'Turno de X', turnO: 'Turno de O', winX: '¡Ganó X!', winO: '¡Ganó O!' },
      draw: 'Empate',
      cell: (row, column, mark) => `Fila ${row}, columna ${column}: ${mark || 'vacía'}`
    },
    en: {
      solo: { x: 'You (X)', o: 'Computer (O)', turnX: 'Your turn', turnO: 'Computer is thinking…', winX: 'You won!', winO: 'The computer won' },
      duo: { x: 'X', o: 'O', turnX: "X's turn", turnO: "O's turn", winX: 'X won!', winO: 'O won!' },
      draw: "It's a draw",
      cell: (row, column, mark) => `Row ${row}, column ${column}: ${mark || 'empty'}`
    }
  }[document.documentElement.lang];

  const $ = id => document.getElementById(id);
  const board = $('board');
  const again = $('again');
  let mode = 'solo';
  let starter = 'x';
  let cells, turn, over, timer, score;

  const buttons = Array.from({ length: 9 }, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      if (mode === 'duo' || turn === 'x') play(i);
    });
    board.append(button);
    return button;
  });

  const empty = () => cells.flatMap((mark, i) => mark ? [] : [i]);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const winningLine = () => LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]);

  function completes(mark) {
    return empty().find(i => LINES.some(line =>
      line.includes(i) && line.every(j => j === i || cells[j] === mark)));
  }

  // Gana o bloquea si puede; si no, juega al azar. Así se le puede ganar con una doble amenaza.
  function machineMove() {
    play(completes('o') ?? completes('x') ?? pick(empty()));
  }

  function label(i) {
    const mark = cells[i];
    buttons[i].setAttribute('aria-label', TEXT.cell(Math.floor(i / 3) + 1, i % 3 + 1, mark && mark.toUpperCase()));
    buttons[i].setAttribute('aria-disabled', Boolean(mark || over));
  }

  function nextTurn() {
    $('status').textContent = TEXT[mode][turn === 'x' ? 'turnX' : 'turnO'];
    if (mode === 'solo' && turn === 'o') timer = setTimeout(machineMove, 550);
  }

  function play(i) {
    if (over || cells[i]) return;
    cells[i] = turn;
    buttons[i].innerHTML = MARKS[turn];
    buttons[i].className = turn;

    const line = winningLine();
    over = Boolean(line) || !empty().length;
    if (over) {
      score[line ? turn : 'draw']++;
      $('status').textContent = line ? TEXT[mode][turn === 'x' ? 'winX' : 'winO'] : TEXT.draw;
      if (line) {
        board.classList.add('won');
        line.forEach(j => buttons[j].classList.add('win'));
      }
      showScore();
      again.classList.remove('waiting');
    } else {
      turn = turn === 'x' ? 'o' : 'x';
      nextTurn();
    }
    buttons.forEach((_, j) => label(j));
  }

  function showScore() {
    for (const key of ['x', 'o', 'draw']) $(`score-${key}`).textContent = score[key];
  }

  function newRound() {
    clearTimeout(timer);
    cells = Array(9).fill(null);
    turn = starter;
    over = false;
    board.className = '';
    again.classList.add('waiting');
    buttons.forEach((button, i) => {
      button.innerHTML = '';
      button.className = '';
      label(i);
    });
    nextTurn();
  }

  function newMatch() {
    mode = document.querySelector('[name="mode"]:checked').value;
    starter = 'x';
    score = { x: 0, o: 0, draw: 0 };
    $('name-x').textContent = TEXT[mode].x;
    $('name-o').textContent = TEXT[mode].o;
    showScore();
    newRound();
  }

  document.querySelectorAll('[name="mode"]').forEach(input => input.addEventListener('change', newMatch));
  again.addEventListener('click', () => {
    starter = starter === 'x' ? 'o' : 'x';
    newRound();
    buttons[4].focus({ preventScroll: true });
  });
  newMatch();
})();
