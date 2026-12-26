export const WORDS = {
  es: 'sol mar luz pan red flor luna gato casa nube hoja mate roca mesa lago tren mapa isla ruta risa onda tarde playa mundo tecla ritmo fuego salto cielo lluvia bosque camino ventana guitarra naranja palabra teclado estrella aventura velocidad'.split(' '),
  en: 'sun sea sky web cat dog star moon leaf wave home rain tree blue book wind cloud light green beach world river music dream flame happy ocean quick garden window orange planet purple forest rhythm rocket keyboard adventure lightning'.split(' ')
};

export class TypeFastGame {
  constructor(lang = 'es', random = Math.random) {
    this.words = WORDS[lang];
    this.random = random;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.hits = 0;
    this.lives = 3;
    this.elapsed = 0;
    this.over = false;
    this.nextWord();
  }
  get level() { return 1 + Math.floor(this.hits / 5); }
  get duration() { return Math.max(1600, 7000 * 0.84 ** (this.level - 1)); }
  get progress() { return this.elapsed / this.duration; }
  nextWord() {
    const pool = this.words.filter(word => word !== this.word);
    this.word = pool[Math.min(pool.length - 1, Math.floor(this.random() * pool.length))];
    this.elapsed = 0;
  }
  tick(delta) {
    if (this.over) return false;
    this.elapsed += Math.max(0, delta);
    if (this.elapsed < this.duration) return false;
    this.lives--;
    this.streak = 0;
    this.over = this.lives === 0;
    if (!this.over) this.nextWord();
    return true;
  }
  submit(value) {
    if (this.over || value.trim().toLowerCase() !== this.word) return false;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.score += 10 + Math.min(this.streak - 1, 20) * 2;
    this.hits++;
    this.nextWord();
    return true;
  }
}
