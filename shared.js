// Helpers shared by index.html (app.js) and view.html (view.js).
// Tiles show each square's full wording exactly as written in bingo-items.json.

window.Bingo = {
  tileLabel(text){ return text; },
  // Returns a safe http(s) URL, or '' if the input isn't a usable web link.
  safeLink(raw){
    raw = (raw || '').trim(); if (!raw) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = 'https://' + raw;
    try { const u = new URL(raw); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
  },
  // Fills a card cell with a square's text (short label); "(...)" drops to a smaller second line.
  fillCell(el, text){
    const label = window.Bingo.tileLabel(text);
    const m = label.match(/^(.*?)\s*(\(.*\))$/);
    const main = document.createElement('span'); main.className = 'main'; main.textContent = m ? m[1] : label;
    el.appendChild(main);
    if (m){ const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = m[2]; el.appendChild(sub); }
    const len = label.length, word = Math.max(...label.split(/[\s-]+/).map(w => w.length)); const lvl = (len > 50 || word >= 11) ? 'xl' : (len > 34 || word >= 8) ? 'l' : ''; if (lvl) el.dataset.len = lvl;
    el.title = text;
  },
  // The B-I-N-G-O header row, appended to a grid element.
  addHeader(grid){
    'BINGO'.split('').forEach(L => { const h = document.createElement('div'); h.className = 'hd'; h.setAttribute('aria-hidden', 'true'); const s = document.createElement('span'); s.textContent = L; h.appendChild(s); grid.appendChild(h); });
  },
  // Builds a small "Wordle style" thumbnail from a 25-char marks string.
  thumb(marksStr){
    const t = document.createElement('span'); t.className = 'thumb'; t.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 25; i++){ const c = document.createElement('i'); if (i === 12) c.className = 'free'; else if (marksStr[i] === '1') c.className = 'on'; t.appendChild(c); }
    return t;
  }
};
