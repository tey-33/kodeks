import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { collect, versionOf } from '../tools/build.mjs';

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');

test('the offline list is up to date with the files on disk (run `npm run build` if not)', () => {
  const files = collect(), saved = JSON.parse(read('precache.json'));
  assert.deepEqual(saved.files, files);
  assert.equal(saved.version, versionOf(files));
  assert.ok(read('sw.js').includes(`'${saved.version}'`), 'sw.js carries the same version, so browsers notice updates');
});
test('the offline list has everything the pages load, and nothing that is only for developers', () => {
  const { files } = JSON.parse(read('precache.json')), set = new Set(files);
  for (const f of ['./', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/core.js', 'js/figures.js', 'content/index.js', 'content/d30.js', 'icons/180.png']) assert.ok(set.has(f), f);
  for (const m of read('style.css').matchAll(/url\((?!["']?data:)([^)]+)\)/g)) assert.ok(set.has(m[1]), m[1]);
  assert.ok(files.every(f => f === './' || existsSync(new URL(f, root))));
  assert.ok(!files.some(f => /^(tests|tools|node_modules)|\.md$|^\./.test(f) && f !== './'));
});
test('the first download stays under 10 MB, with texts compressed the way GitHub Pages sends them', () => {
  const { files } = JSON.parse(read('precache.json'));
  const sent = f => { const b = readFileSync(new URL(f === './' ? 'index.html' : f, root)); return /\.(webp|png|woff2)$/.test(f) ? b.length : gzipSync(b).length; };
  const total = files.reduce((n, f) => n + sent(f), 0);
  assert.ok(total < 10e6, `${total}`);
});
test('no template mark is left inside a plain quoted string, where the reader would see it as code', () => {
  for (const f of readdirSync(new URL('js/', root))) {
    const inner = read(`js/${f}`).match(/\? '<[^'`\n]*\$\{[^'`\n]*'/g) ?? [];
    assert.deepEqual(inner, [], f);
  }
});
