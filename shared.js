// Helpers shared by index.html (app.js) and view.html (view.js).
// Shorter wording used on the tiles only (the full text stays in bingo-items.json and in shares).
const TILE_LABELS = {
  "Big-city woman goes to small town": "Big-city woman, small town",
  "Heroine's name is Christmas-related (Holly, Carol, Noelle)": "Heroine is Holly, Carol or Noelle",
  "Stars Alicia Witt, Candace Cameron Bure, Lacey Chabert, or Danica McKellar": "Alicia, Candace, Lacey or Danica",
  "Cardboard box of office stuff after a job loss": "Cardboard box of office stuff",
  "Chalkboard cafe menu with holiday puns": "Chalkboard menu puns",
  "Everyone knows the hero's backstory except the heroine": "Everyone knows his past but her",
  "Hero has a sensitive-yet-manly job (architect, carpenter, firefighter)": "Hero's sensitive-yet-manly job",
  "No kissing until the end (only one kiss)": "One kiss, at the very end",
  "Two people reach for the last item at the same time": "Both reach for the last item",
  "Beloved 70s-90s TV actor in a supporting role": "Beloved 70s\u201390s TV actor",
  "Car breaks down or gets stuck in the snow": "Car breaks down, stuck in snow",
  "Rushed apology while sliding into a booth": "Apology while sliding into a booth",
  "Someone catches snowflakes on their tongue": "Catching snowflakes on tongue"
};

window.Bingo = {
  tileLabel(text){ return TILE_LABELS[text] || text; },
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
