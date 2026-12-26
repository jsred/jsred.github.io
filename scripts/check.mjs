import { readdir, readFile, access } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ignored = new Set(['.git', 'node_modules', 'dist']);
let scripts = 0, pages = 0;
async function check(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) { await check(path); continue; }
    if (['.js', '.mjs'].includes(extname(path))) {
      // Parse browser modules on Node 18 too, without changing legacy script loading.
      execFileSync(process.execPath, ['--input-type=module', '--check'], {
        input: await readFile(path, 'utf8'),
        stdio: ['pipe', 'inherit', 'inherit']
      });
      scripts++;
    }
    if (extname(path) === '.html') {
      const html = (await readFile(path, 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
      for (const [, url] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
        if (/^(https?:|mailto:|data:)/.test(url)) continue;
        await access(resolve(directory, url.split('#')[0]));
      }
      pages++;
    }
  }
}
await check(root);
console.log(`Checked syntax of ${scripts} scripts and local links in ${pages} pages.`);
