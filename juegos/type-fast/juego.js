import { TypeFastGame } from './logica.mjs';

const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
const text = {
  es: { start: 'Cada 5 aciertos subís de nivel. Tenés 3 vidas.', playing: 'Escribí la palabra antes de que llegue al borde.', missed: '¡Se escapó una palabra! Seguí con la siguiente.', paused: 'En pausa. Continuá cuando estés listo.', resume: 'Continuar', pause: 'Pausar', again: 'Jugar de nuevo', end: (score, streak) => `Fin del juego. ${score} puntos. Mejor racha: ${streak}.` },
  en: { start: 'Level up every 5 words. You have 3 lives.', playing: 'Type the word before it reaches the edge.', missed: 'A word got away! Keep going with the next one.', paused: 'Paused. Continue when you’re ready.', resume: 'Continue', pause: 'Pause', again: 'Play again', end: (score, streak) => `Game over. ${score} points. Best streak: ${streak}.` }
}[lang];
const $ = id => document.getElementById(id);
let game, paused = false, previous = null, frame;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function render() {
  $('score').textContent = game?.score ?? 0;
  $('streak').textContent = game?.streak ?? 0;
  $('level').textContent = game?.level ?? 1;
  $('lives').textContent = game?.lives ?? 3;
  $('word').textContent = game?.word ?? '…';
  $('pause').hidden = !game || game.over;
  $('typing').disabled = !game || game.over || paused;
  if (game?.over) {
    $('status').textContent = text.end(game.score, game.bestStreak);
    $('start').textContent = text.again;
    $('start').hidden = false;
  }
}
function paint() {
  const progress = Math.min(1, game.progress);
  const travel = Math.max(0, $('track').clientWidth - $('word').offsetWidth - 24);
  $('word').style.transform = `translateX(${reducedMotion.matches ? 0 : progress * travel}px)`;
  $('remaining').style.width = `${(1 - progress) * 100}%`;
}
function advance(now) {
  if (previous === null) previous = now;
  const missed = game.tick(now - previous);
  previous = now;
  if (missed) {
    $('typing').value = '';
    $('status').textContent = text.missed;
    render();
  }
  paint();
}
function loop(now) {
  if (paused || game.over) return;
  advance(now);
  if (!game.over) frame = requestAnimationFrame(loop);
}
function setPaused(value) {
  if (!game || game.over || paused === value) return;
  // Settle time before pausing so repeated pauses cannot extend a word's deadline.
  if (value) advance(performance.now());
  if (game.over) return;
  paused = value;
  previous = null;
  cancelAnimationFrame(frame);
  $('pause').textContent = paused ? text.resume : text.pause;
  $('status').textContent = paused ? text.paused : text.playing;
  render();
  if (!paused) { $('typing').focus(); frame = requestAnimationFrame(loop); }
}
$('start').addEventListener('click', () => {
  cancelAnimationFrame(frame);
  game = new TypeFastGame(lang);
  paused = false;
  previous = null;
  $('typing').value = '';
  $('status').textContent = text.playing;
  $('pause').textContent = text.pause;
  $('start').hidden = true;
  render();
  paint();
  $('typing').focus();
  frame = requestAnimationFrame(loop);
});
$('typing').addEventListener('input', event => {
  if (!game || paused || game.over || event.isComposing) return;
  advance(performance.now());
  if (game.submit($('typing').value)) {
    $('typing').value = '';
    $('status').textContent = text.playing;
    render();
    paint();
  }
});
$('pause').addEventListener('click', () => setPaused(!paused));
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
window.addEventListener('blur', () => setPaused(true));
window.addEventListener('pagehide', () => cancelAnimationFrame(frame));
$('status').textContent = text.start;
render();
