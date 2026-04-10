/* app.js — Word Pattern Matcher */

let words = [];
let wordsByLength = {};
const MAX_DISPLAY = 300;

// ── Auto-load wordlist.txt on startup ──────────────────────────────────────
(async function autoLoad() {
  setLoadStatus('Loading wordlist.txt…', '');
  try {
    const res = await fetch('wordlist.txt');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    ingestWordlist(text, 'wordlist.txt');
  } catch (e) {
    setLoadStatus(
      'wordlist.txt not found — load a file manually using the button above.',
      'err'
    );
    setStatus('Load a wordlist file to begin.', '');
  }
})();

// ── Manual file load ───────────────────────────────────────────────────────
document.getElementById('file-input').addEventListener('change', function (e) {
  const file = e.target.files[0];
  if (!file) return;
  setLoadStatus('Loading…', '');
  const reader = new FileReader();
  reader.onload = function (ev) {
    ingestWordlist(ev.target.result, file.name);
  };
  reader.readAsText(file);
  // Reset so same file can be re-selected
  this.value = '';
});

// ── Shared ingestion ───────────────────────────────────────────────────────
function ingestWordlist(raw, filename) {
  words = raw
    .split(/\r?\n/)
    .map(w => w.trim().toUpperCase())
    .filter(w => /^[A-Z]+$/.test(w));

  wordsByLength = {};
  for (const w of words) {
    if (!wordsByLength[w.length]) wordsByLength[w.length] = [];
    wordsByLength[w.length].push(w);
  }
  setLoadStatus(
    `✓ Loaded ${words.length.toLocaleString()} words from "${filename}"`,
    'ok'
  );
  runFilter();
}

// ── Input listeners ────────────────────────────────────────────────────────
document.getElementById('pattern-input').addEventListener('input', runFilter);
document.getElementById('excluded-input').addEventListener('input', runFilter);
document.getElementById('contains-input').addEventListener('input', runFilter);

// ── Filter logic ───────────────────────────────────────────────────────────
function runFilter() {
  const raw = document.getElementById('pattern-input').value.trim().toUpperCase();
  const excluded = document.getElementById('excluded-input').value.trim().toUpperCase().replace(/[^A-Z]/g, '');
  const mustContain = document.getElementById('contains-input').value.trim().toUpperCase().replace(/[^A-Z]/g, '');

  if (!raw) {
    document.getElementById('word-grid').innerHTML = '';
    document.getElementById('match-count').textContent = '—';
    if (words.length > 0) setStatus('');
    return;
  }

  if (words.length === 0) {
    setStatus('Load a wordlist first.', 'err');
    return;
  }

  const len = raw.length;
  const pool = wordsByLength[len] || [];

  const matches = pool.filter(word => {
    for (let i = 0; i < len; i++) {
      if (raw[i] !== '?' && word[i] !== raw[i]) return false;
    }
    for (const ch of excluded) {
      if (word.includes(ch)) return false;
    }
    for (const ch of mustContain) {
      if (!word.includes(ch)) return false;
    }
    return true;
  });

  const count = matches.length;
  document.getElementById('match-count').textContent =
    count.toLocaleString() + ' match' + (count !== 1 ? 'es' : '');

  const grid = document.getElementById('word-grid');
  setStatus('');

  if (count === 0) {
    grid.innerHTML = '<div class="empty">No matches found.</div>';
    return;
  }

  const display = matches.slice(0, MAX_DISPLAY);
  grid.innerHTML = display.map(word => {
    let html = '';
    for (let i = 0; i < word.length; i++) {
      const isKnown = raw[i] !== '?';
      html += isKnown
        ? `<span class="match-char">${word[i]}</span>`
        : word[i];
    }
    return `<div class="word">${html}</div>`;
  }).join('');

  if (count > MAX_DISPLAY) {
    grid.innerHTML += `<div class="empty" style="width:100%">… and ${(count - MAX_DISPLAY).toLocaleString()} more. Refine your pattern to narrow down.</div>`;
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────
function setStatus(msg, cls) {
  const el = document.getElementById('status');
  el.textContent = msg;
  el.className = 'status ' + (cls || '');
}

function setLoadStatus(msg, cls) {
  const el = document.getElementById('load-status');
  el.textContent = msg;
  el.className = 'load-status ' + (cls || '');
}
