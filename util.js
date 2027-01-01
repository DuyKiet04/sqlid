'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const q = n => '"' + String(n).replace(/"/g, '""') + '"';
const RESERVED = new Set('select from where order group by table user limit offset all and or not null default primary references check unique column constraint end case when then else join left right on as in is like desc asc union having distinct into values set update delete insert create drop alter index view trigger'.split(' '));
const ident = n => /^[A-Za-z_][A-Za-z0-9_]*$/.test(n) && !(typeof PGMODE !== 'undefined' && PGMODE && /[A-Z]/.test(n)) && !RESERVED.has(n.toLowerCase()) ? n : q(n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const idb = (() => {
  let p = null;
  const open = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open('sqlab', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => { p = null; rej(r.error); };
  }));
  const tx = async (mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction('kv', mode), r = fn(t.objectStore('kv'));
      t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => rej(t.error);
    });
  };
  return { get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)), keys: () => tx('readonly', s => s.getAllKeys()) };
})();

const WS_MEM = new Map();
function wsGet(k, d = null) { return WS_MEM.has(k) ? WS_MEM.get(k) : LS.get(k, d); }
function wsSet(k, v) {
  WS_MEM.set(k, v);
  try { idb.set('kv:' + k, v).catch(() => {}); LS.del(k); } catch (e) { LS.set(k, v); }
}
function wsDel(k) {
  WS_MEM.delete(k); LS.del(k);
  try { idb.del('kv:' + k).catch(() => {}); } catch (e) {}
}
async function hydrateWsKv() {
  try {
    const allKeys = await idb.keys();
    for (const k of (allKeys || [])) {
      if (typeof k === 'string' && k.startsWith('kv:')) {
        const val = await idb.get(k);
        if (val !== undefined) WS_MEM.set(k.slice(3), val);
      }
    }
    if (typeof localStorage !== 'undefined') {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const lk = localStorage.key(i);
        if (lk && (/^sqlab_(tabs|script|query)_/.test(lk) || lk === 'sqlab_bookmarks' || lk === 'sqlab_learn_done_v1' || lk === 'sqlab_quiz_stats_v1')) {
          const v = localStorage.getItem(lk);
          if (v !== null && !WS_MEM.has(lk)) { WS_MEM.set(lk, v); await idb.set('kv:' + lk, v); }
          localStorage.removeItem(lk);
        }
      }
    }
  } catch (e) {}
}

const ICONS = {
  share: '<circle cx="4" cy="8" r="1.6"/><circle cx="12" cy="4" r="1.6"/><circle cx="12" cy="12" r="1.6"/><path d="M5.4 7.2l5.2-2.4M5.4 8.8l5.2 2.4"/>',
  palette: '<path d="M8 2.5a5.5 5.5 0 1 0 0 11c1 0 1.4-.7 1-1.5-.4-.9.1-1.8 1.1-1.8H12a2 2 0 0 0 2-2c0-3-2.7-5.7-6-5.7z"/><circle cx="5.2" cy="7" r=".7"/><circle cx="8" cy="5" r=".7"/><circle cx="10.8" cy="7" r=".7"/>',
  format: '<path d="M3 4h10M3 8h6M3 12h10"/>',
  explain: '<circle cx="8" cy="8" r="5.5"/><path d="M6.3 6.2a1.8 1.8 0 1 1 2.6 1.6c-.6.4-.9.8-.9 1.4M8 11.5v.1"/>',
  kbd: '<rect x="2" y="4.5" width="12" height="7" rx="1.5"/><path d="M4.5 7h.1M7 7h.1M9.5 7h.1M12 7h.1M5 9.5h6"/>',
  map: '<path d="M2 4l4-1.5 4 1.5 4-1.5v9.5l-4 1.5-4-1.5-4 1.5zM6 2.5v10M10 4v10"/>',
  bulb: '<path d="M6 12h4M6.5 14h3M8 2a4 4 0 0 0-2.2 7.3c.4.3.7.8.7 1.3V11h3v-.4c0-.5.3-1 .7-1.3A4 4 0 0 0 8 2z"/>',
  lay1: '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M8 2.5v5.5M2 8h12"/>',
  lay2: '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 8h12"/>',
  lay3: '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 7h12M8 7v6.5"/>',
  lay4: '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M8 2.5v11M2 9h6"/>',
  fn: '<path d="M9.5 3.5c-1.5 0-2 1-2.2 2.5L6.7 11c-.2 1.5-.7 2.5-2.2 2.5M5 7h5"/>',
  schema: '<path d="M3 3h4v3H3zM9 3h4v3H9zM6 10h4v3H6zM5 6v2h6V6M8 8v2"/>',
  trig: '<path d="M9 2L4 9h4l-1 5 5-7H8z"/>',
  idx: '<path d="M3 4h10M3 8h7M3 12h4"/>',
  table: '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2 6.5h12M6.5 6.5V13"/>',
  col: '<rect x="5" y="2.5" width="6" height="11" rx="1.3"/>',
  play: '<path d="M5 3.5v9l7-4.5z" fill="currentColor"/>',
  copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5V3a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5"/>',
  insert: '<path d="M3 8h7M7.5 4.5L11 8l-3.5 3.5M13.5 3v10"/>',
  chev: '<path d="M6 4l4 4-4 4"/>',
  history: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.2l2 1.3"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  edit: '<path d="M3 13l.6-2.6 7-7a1.4 1.4 0 0 1 2 2l-7 7z"/>',
  trash: '<path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.5 8h5l.5-8"/>',
  save: '<path d="M3 3h8l2 2v8H3z"/><path d="M5.5 3v3h4V3M5.5 13V9h5v4"/>',
  side: '<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><path d="M6.5 3v10"/>',
  x: '<path d="M4 4l8 8M12 4l-8 8"/>',
  db: '<ellipse cx="8" cy="4.5" rx="5" ry="2"/><path d="M3 4.5v7c0 1.1 2.2 2 5 2s5-.9 5-2v-7M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/>',
  warn: '<path d="M8 2.5l6 10.5H2zM8 7v3M8 11.6v.1"/>',
  cloud: '<path d="M4.5 12.5a3 3 0 0 1-.3-6 4 4 0 0 1 7.6 1 2.5 2.5 0 0 1-.3 5z"/>',
  refresh: '<path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3"/>',
  search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
  playOne: '<path d="M4 3v7l5.5-3.5z" fill="currentColor"/><path d="M3 13h10M11 6.5h2.5M11 9.5h2.5"/>',
  wrap: '<path d="M2.5 4h11M2.5 8h8a2 2 0 1 1 0 4H8m0 0l1.5-1.5M8 12l1.5 1.5M2.5 12h3"/>',
  panel: '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 9.5h12"/>',
  err: '<circle cx="8" cy="8" r="5.5"/><path d="M6 6l4 4M10 6l-4 4"/>',
  info: '<circle cx="8" cy="8" r="5.5"/><path d="M8 7v4M8 5v.2"/>',
  cmd: '<path d="M5 4l-3 4 3 4M8 12h5"/>',
  up: '<path d="M4 10l4-4 4 4"/>',
  down: '<path d="M4 6l4 4 4-4"/>',
  sql: '<path d="M4 3h5.5L13 6.5V13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M9.5 3v3.5H13"/>',
  shield: '<path d="M8 2l5 2v4c0 3.2-2.1 5.3-5 6-2.9-.7-5-2.8-5-6V4z"/>',
  chart: '<path d="M2.5 13.5h11M4.5 11V7.5M8 11V4M11.5 11V6"/>',
  erd: '<rect x="1.5" y="2.5" width="5" height="4" rx="1"/><rect x="9.5" y="2.5" width="5" height="4" rx="1"/><rect x="5.5" y="9.5" width="5" height="4" rx="1"/><path d="M6.5 4.5h3M4 6.5v5h1.5M12 6.5v5h-1.5"/>',
  upload: '<path d="M8 10V3M5 6l3-3 3 3M2.5 11.5v2h11v-2"/>',
  dl: '<path d="M8 2.5v7M5 7l3 3 3-3M2.5 11.5v2h11v-2"/>',
  pin: '<path d="M5.5 3h5l-1 4 2 2v1H4.5V9l2-2zM8 10v4"/>',
  star: '<path d="M8 2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.3 4.4 13.3l.7-4.1-3-2.9 4.1-.6z"/>',
  spark: '<path d="M8 1.5l1.3 3.7L13 6.5l-3.7 1.3L8 11.5 6.7 7.8 3 6.5l3.7-1.3zM12.5 10.5l.6 1.5 1.4.6-1.4.6-.6 1.5-.6-1.5-1.4-.6 1.4-.6z"/>',
  fx: '<path d="M2.5 13.5l7.5-7.5 2 2-7.5 7.5zM9 4l.8-2 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8zM13 10.5l.5-1.2.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5z"/>',
  book: '<path d="M2.5 3.5a2 2 0 0 1 2-1.5H8v11H4.5a2 2 0 0 0-2 1.5zM13.5 3.5a2 2 0 0 0-2-1.5H8v11h3.5a2 2 0 0 1 2 1.5z"/>',
  img: '<rect x="2" y="3" width="12" height="10" rx="1.5"/><circle cx="5.5" cy="6.2" r="1"/><path d="M2.5 11.5l3.2-3.2 2.3 2.3 2.5-2.8 3 3.7"/>',
  pip: '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><rect x="7.5" y="7" width="5" height="4.5" rx=".8"/>',
  prev: '<path d="M10 3.5L5.5 8 10 12.5"/>',
  next: '<path d="M6 3.5L10.5 8 6 12.5"/>',
  check: '<path d="M3 8.5l3.2 3.2L13 4.5"/>',
  max: '<path d="M4 10.5l4-4 4 4M3 3.5h10"/>',
  clock: '<circle cx="8" cy="8.5" r="5"/><path d="M8 5.5v3l2 1.5M6.5 2h3"/>',
  plan: '<rect x="2" y="2.5" width="5" height="3" rx=".7"/><rect x="9" y="6.5" width="5" height="3" rx=".7"/><rect x="9" y="11" width="5" height="3" rx=".7"/><path d="M4.5 5.5V12.5H9M4.5 8H9"/>',
  pipe: '<rect x="1.5" y="2.5" width="4.5" height="3.5" rx=".8"/><rect x="10" y="2.5" width="4.5" height="3.5" rx=".8"/><rect x="5.8" y="10" width="4.5" height="3.5" rx=".8"/><path d="M6 4.2h4M8 6v4"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const DARK_THEMES = new Set(['vscode', 'github', 'onedark', 'monokai', 'kanagawa', 'ayu', 'cobalt', 'nord', 'everforest', 'mocha', 'midnight', 'dracula', 'tokyo', 'gruvbox']);
const isDarkTheme = () => DARK_THEMES.has(document.documentElement.dataset.theme);

function toast(msg, cls) {
  const box = $('#toasts'); if (!box) return;
  const t = document.createElement('div');
  t.className = 'toast ' + (cls || ''); t.textContent = msg; box.appendChild(t);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250); }, cls === 'bad' ? 4500 : 2000);
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  try {
    const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return !!ok;
  } catch (e) { return false; }
}
function download(name, data, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const c = [i];
    for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[n];
}
function nearest(s, list) {
  s = String(s || '').toLowerCase(); if (s.length < 2) return null;
  let best = null, bd = s.length <= 3 ? 1 : 2;
  for (const x of list) { const l = x.toLowerCase(); if (l === s) return null; const d = lev(s, l); if (d <= bd && (best === null || d < bd)) { best = x; bd = d; } }
  return best;
}
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 900 }) : f => setTimeout(f, 0);
