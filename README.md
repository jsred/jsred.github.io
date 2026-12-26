# jsred.dev

Página estática de Julian Suarez, en español e inglés. Está pensada para GitHub Pages en el dominio jsred.dev. No tiene backend.

Static one-page site for Julian Suarez, in Spanish and English. It is meant for GitHub Pages on jsred.dev. There is no backend.

## Vista previa local

Hace falta Node.js 18 o superior.

```bash
npm run build
npm run preview
```

`npm run build` copia el sitio a `dist/` y comprueba que `CNAME` sea `jsred.dev`. La vista previa queda en http://127.0.0.1:4173/.

Sin Node, desde la raíz del repositorio:

```bash
python3 -m http.server 4173
```

## Local preview

Node.js 18 or newer:

```bash
npm run build
npm run preview
```

`npm run build` copies the site to `dist/` and checks that `CNAME` is `jsred.dev`. The preview is at http://127.0.0.1:4173/.

Without Node, from the repository root:

```bash
python3 -m http.server 4173
```

## GitHub Pages

GitHub Pages publica automáticamente los cambios de `main` desde `/` (root) en https://jsred.dev/. `CNAME`, en la raíz, conserva ese dominio. La configuración existente de dominio, DNS y HTTPS no necesita cambios para publicar.

GitHub Pages automatically publishes `main` from `/` (root) at https://jsred.dev/. The root `CNAME` preserves that domain. Publishing uses the existing domain, DNS and HTTPS configuration.

## Idioma

La página abre en español. Si el idioma principal del navegador es inglés, abre en inglés. ES / EN cambia el texto y recuerda la elección en ese navegador.

The page opens in Spanish. If the browser’s primary language is English, it opens in English. ES / EN switches the text and remembers that choice in the browser.

## Juegos / Games

La pestaña “My games” incluye Wordle, Type Fast y Sudoku, además de los juegos existentes. Cada juego vive en `juegos/nombre/`, usa los estilos y la preferencia ES/EN del sitio y funciona sin servicios externos.

- **Wordle**: seis intentos, teclado físico o táctil y diccionarios locales reducidos en español e inglés. Las tildes son opcionales; la Ñ se conserva.
- **Type Fast**: las palabras se envían al completarlas, la velocidad sube cada cinco aciertos y hay tres vidas. Se pausa al salir de la pestaña o ventana. Con movimiento reducido, la palabra queda quieta y el tiempo se muestra en la barra.
- **Sudoku**: catálogo de 1000 tableros numerados con soluciones distintas y únicas. Se eligen al azar sin repetir hasta recorrer los 1000 durante la sesión. Fácil, media y difícil apuntan a 40, 34 y 28 pistas respectivamente (pueden conservar más para garantizar unicidad). Notas, detección de conflictos y controles táctiles o de teclado. Reiniciar conserva el tablero; nuevo tablero elige otro del catálogo.

“My games” includes Wordle, Type Fast and Sudoku alongside the existing games. All three share the site’s styles and ES/EN preference and require no external services. Wordle uses small offline dictionaries. Type Fast speeds up every five hits and pauses when the tab or window loses focus. Sudoku offers 1000 numbered puzzles with distinct, unique solutions, drawn without repeats until all 1000 have been played during the session, with notes, conflict detection and three clue-density settings.

## Validaciones / Checks

```bash
npm run check
npm test
npm run build
```

`check` verifica sintaxis JavaScript y enlaces/recursos locales. Los tests usan el runner nativo de Node y cubren letras repetidas, puntaje y progresión, conflictos, notas y unicidad del Sudoku. No hay dependencias, compilación TypeScript ni linter configurado.

`check` validates JavaScript syntax and local links/assets. Tests use Node’s built-in runner for repeated letters, scoring and speed progression, conflicts, notes and Sudoku uniqueness. There are no dependencies, TypeScript compilation or configured linter.
