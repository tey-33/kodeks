/* Keeps a copy of the progress in the reader's own private GitHub repository.
   cfg = { repo: 'owner/name', key }. The key must be a fine-grained one, it stays on this device and goes only to api.github.com. */
import { exportState, importState } from './core.js';
import { merge, same } from './merge.js';

const API = 'https://api.github.com/repos/', FILE = 'progress.json', TRIES = 4;
export class SyncError extends Error { constructor(code) { super(code); this.code = code; } }
export const pathOf = host => (host.endsWith('.github.io') ? `${host.split('.')[0]}/kodeks-progress` : '');

async function call(cfg, path, fetch, options = {}) {
  let r;
  try {
    r = await fetch(API + cfg.repo + path, { cache: 'no-store', ...options, headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${cfg.key}`, 'x-github-api-version': '2022-11-28' } });
  } catch { throw new SyncError('offline'); }
  if (r.status === 401) throw new SyncError('key');
  if (r.status === 403 || r.status === 429) throw new SyncError('denied');
  if (r.status >= 500) throw new SyncError('offline');
  return r;
}

/* Before the first save: the key must be narrow and the repository closed to strangers. */
export async function check(cfg, fetch) {
  if (!cfg.key.startsWith('github_pat_')) throw new SyncError('wide');
  if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) throw new SyncError('missing');
  const r = await call(cfg, '', fetch);
  if (!r.ok) throw new SyncError('missing');
  if (!(await r.json()).private) throw new SyncError('public');
}

const encode = s => btoa(Array.from(new TextEncoder().encode(s), b => String.fromCharCode(b)).join(''));
const decode = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), ch => ch.charCodeAt(0)));

async function pull(cfg, fetch) {
  const r = await call(cfg, `/contents/${FILE}`, fetch);
  if (r.status === 404) return { state: null, sha: null };
  if (!r.ok) throw new SyncError('denied');
  const { sha, content } = await r.json();
  try { return { state: importState(decode(content)), sha }; } catch { throw new SyncError('broken'); }
}

/* Read, join, write back only if there is something new. If the other device was faster, start over with what it wrote. */
export async function sync(cfg, local, fetch) {
  for (let i = 0; i < TRIES; i++) {
    const { state: far, sha } = await pull(cfg, fetch), state = far ? merge(local, far) : local, changed = !same(state, local);
    if (far && same(state, far)) return { state, changed, sent: false };
    const body = JSON.stringify({ message: 'Прогрес', content: encode(exportState(state)), ...(sha && { sha }) });
    const r = await call(cfg, `/contents/${FILE}`, fetch, { method: 'PUT', body });
    if (r.ok) return { state, changed, sent: true };
    if (r.status === 404) throw new SyncError('denied');
    if (r.status !== 409 && r.status !== 422) throw new SyncError('denied');
  }
  throw new SyncError('busy');
}
