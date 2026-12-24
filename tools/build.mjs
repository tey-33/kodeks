/* Writes precache.json and stamps its version into sw.js. Run after any change: npm run build */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
export function collect() {
  const dir = (d, re) => readdirSync(new URL(d + '/', root)).filter(f => re.test(f)).sort().map(f => `${d}/${f}`);
  return ['./', 'style.css', 'manifest.webmanifest', ...dir('js', /\.js$/), ...dir('content', /\.js$/), ...dir('fonts', /\.woff2$/), ...dir('icons', /\.png$/), ...dir('img', /\.webp$/)];
}
export function versionOf(files) {
  const h = createHash('sha256');
  for (const f of files) { const b = readFileSync(new URL(f === './' ? 'index.html' : f, root)); h.update(f); h.update(/\.(js|css|html|webmanifest)$|^\.\/$/.test(f) ? b.toString('utf8').replace(/\r\n/g, '\n') : b); }
  return h.digest('hex').slice(0, 12);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = collect(), version = versionOf(files), sw = new URL('sw.js', root);
  writeFileSync(new URL('precache.json', root), JSON.stringify({ version, files }, null, 1) + '\n');
  writeFileSync(sw, readFileSync(sw, 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`));
  console.log(`${files.length} files, version ${version}`);
}
