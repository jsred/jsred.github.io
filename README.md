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

`CNAME`, en la raíz, contiene `jsred.dev`. Para publicar más adelante: Settings → Pages → Deploy from a branch → `main` → `/` (root). Este repositorio no está publicado y el DNS no se toca desde aquí.

`CNAME` at the repository root contains `jsred.dev`. To publish later: Settings → Pages → Deploy from a branch → `main` → `/` (root). This repository is not published, and DNS is left unchanged.

## Idioma

La página abre en español. Si el idioma principal del navegador es inglés, abre en inglés. ES / EN cambia el texto y recuerda la elección en ese navegador.

The page opens in Spanish. If the browser’s primary language is English, it opens in English. ES / EN switches the text and remembers that choice in the browser.
