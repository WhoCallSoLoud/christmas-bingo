(() => {
  const NAME_KEY = 'bingo:nickname';
  const marksKey = seed => `bingo:marks:${seed}`;
  const $ = id => document.getElementById(id);
  const FREE = 12;
  const { safeLink, fillCell, addHeader, tileLabel, thumb } = window.Bingo;
  const movieKey = s => `bingo:movie:${s}`;
  let room = 'main';
  let items = [], seed = '', nickname = '', marks = new Set(), movie = { title: '', link: '' };

  // --- storage helpers (may throw in private mode) ---
  const store = {
    get(k){ try { return localStorage.getItem(k); } catch { return null; } },
    set(k,v){ try { localStorage.setItem(k,v); } catch {} },
    del(k){ try { localStorage.removeItem(k); } catch {} }
  };

  // --- seeded RNG ---
  function hash(str){ let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++){ h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  function mulberry32(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const newSeed = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');

  function buildCard(seed){
    const rand = mulberry32(hash(seed)());
    const pool = items.slice();
    for (let i = pool.length - 1; i > 0; i--){ const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const card = pool.slice(0, 24);
    card.splice(FREE, 0, null); // free center
    return card;
  }

  // --- URL ---
  function readUrl(){ const p = new URLSearchParams(location.search); room = (p.get('room') || 'main').replace(/[^a-z0-9_-]/gi, '').toLowerCase().slice(0, 24) || 'main'; return { seed: (p.get('seed') || '').replace(/[^a-z0-9]/gi, '').slice(0, 16), name: (p.get('name') || '').slice(0, 24) }; }
  function writeUrl(){ const p = new URLSearchParams(); p.set('seed', seed); p.set('name', nickname); if (room !== 'main') p.set('room', room); history.replaceState(null, '', `${location.pathname}?${p}`); }

  // --- marks ---
  function loadMarks(){ try { marks = new Set(JSON.parse(store.get(marksKey(seed)) || '[]')); } catch { marks = new Set(); } marks.delete(FREE); }
  const saveMarks = () => store.set(marksKey(seed), JSON.stringify([...marks]));

  const LINES = (() => { const L = [];
    for (let i = 0; i < 5; i++){ L.push([0,1,2,3,4].map(c => i*5+c), [0,1,2,3,4].map(r => r*5+i)); }
    L.push([0,6,12,18,24], [4,8,12,16,20]); return L; })();

  function render(){
    const card = buildCard(seed);
    const grid = $('grid'); grid.textContent = ''; addHeader(grid);
    card.forEach((text, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cell'; b.dataset.i = i;
      if (text === null){ b.classList.add('free'); b.innerHTML = '<span class="star">★</span><span class="main">FREE</span>'; b.setAttribute('aria-pressed', 'true'); b.disabled = true; }
      else {
        fillCell(b, text);
        b.setAttribute('aria-pressed', marks.has(i));
      }
      grid.appendChild(b);
    });
    $('player-label').textContent = `Card for ${nickname}`;
    $('print-name').textContent = `Card for ${nickname}`;
    updateWins();
  }

  function updateWins(){
    const on = i => i === FREE || marks.has(i);
    const winning = new Set();
    LINES.forEach(l => { if (l.every(on)) l.forEach(i => winning.add(i)); });
    document.querySelectorAll('.cell').forEach(c => c.classList.toggle('win', winning.has(+c.dataset.i) && +c.dataset.i !== FREE));
    $('bingo-banner').hidden = winning.size === 0;
    $('mark-count').textContent = `${marks.size} of 24`;
  }

  function showCard(){
    $('name-form').hidden = true; $('card-area').hidden = false;
    writeUrl(); loadMarks(); loadMovie(); render();
  }

  // --- movie ---
  function loadMovie(){
    try { movie = JSON.parse(store.get(movieKey(seed)) || '{}') || {}; } catch { movie = {}; }
    movie.title = String(movie.title || ''); movie.link = String(movie.link || '');
    $('movie-title').value = movie.title; $('movie-link').value = movie.link;
    showMovie();
  }
  function showMovie(){
    $('print-movie').textContent = movie.title ? `Watching: ${movie.title}` : '';
    $('movie-link-error').hidden = !(movie.link.trim() && !safeLink(movie.link));
  }
  function saveMovie(){
    movie = { title: $('movie-title').value.trim(), link: $('movie-link').value.trim() };
    store.set(movieKey(seed), JSON.stringify(movie)); showMovie();
  }
  $('movie-title').addEventListener('input', saveMovie);
  $('movie-link').addEventListener('input', saveMovie);

  // --- share ---
  const lineCount = () => LINES.filter(l => l.every(i => i === FREE || marks.has(i))).length;
  const siteUrl = () => location.origin + location.pathname;
  function shareText(detail = false){
    const rows = [];
    for (let r = 0; r < 5; r++){
      let row = ''; for (let c = 0; c < 5; c++){ const i = r*5+c; row += i === FREE ? '🟨' : marks.has(i) ? '🟩' : '⬜'; }
      rows.push(row);
    }
    const n = marks.size, l = lineCount();
    let t = `🎄 Christmas Movie Bingo · ${nickname}\n${n}/24 squares · ${l} ${l === 1 ? 'line' : 'lines'}${l ? ' 🎉' : ''}\n\n${rows.join('\n')}`;
    if (detail){
      const card = buildCard(seed), got = [...marks].sort((x, y) => x - y).map(i => card[i]).filter(Boolean);
      t += `\n\n` + (got.length ? got.map(s => `✅ ${s}`).join('\n') : 'Nothing marked yet');
    }
    if (movie.title) t += `\n\n🎬 ${movie.title}`;
    const link = safeLink(movie.link); if (link) t += `\n${link}`;
    return t + `\n\nPlay: ${siteUrl()}`;
  }
  function roundRect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  function fitText(ctx, text, maxW, start, font){ let s = start; do { ctx.font = font(s); s -= 2; } while (ctx.measureText(text).width > maxW && s > 14); }
  function wrapLines(ctx, text, maxW){
    const words = text.split(/\s+/), lines = []; let cur = '';
    for (const w of words){ const t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > maxW){ lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  function drawImage(detail = false){
    const W = detail ? 960 : 720, pad = 44, gap = detail ? 9 : 11, tw = (W - pad*2 - gap*4) / 5, th = tw * 1.2;
    const headTop = 200, hd = 56, gridTop = headTop + hd + 16;
    const H = Math.round(gridTop + 5*th + 4*gap + 150);
    const card = buildCard(seed);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
        const cs = getComputedStyle(document.documentElement), cv_ = n => cs.getPropertyValue(n).trim();
    const display = cv_('--display'), sans = cv_('--text'), WT = cv_('--wt') || '700';
    const PINE = cv_('--pine-2'), GOLD = cv_('--gold-bright'), CREAM = cv_('--paper'), RED = cv_('--red'), INK = cv_('--ink');
    ctx.fillStyle = PINE; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 3; ctx.strokeStyle = cv_('--gold'); roundRect(ctx, 16, 16, W-32, H-32, 26); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = GOLD; ctx.font = `${WT} 52px ${display}`; ctx.fillText('Christmas Movie Bingo', W/2, 98);
    ctx.fillStyle = CREAM; fitText(ctx, nickname, W - 160, 30, s => `${WT} ${s}px ${display}`); ctx.fillText(nickname, W/2, 142);
    const n = marks.size, l = lineCount();
    ctx.fillStyle = CREAM; ctx.font = `22px ${sans}`;
    ctx.fillText(`${n}/24 squares \u00b7 ${l} ${l === 1 ? 'line' : 'lines'}${l ? ' \u00b7 BINGO!' : ''}`, W/2, 178);
    'BINGO'.split('').forEach((L, c) => {
      const cx = pad + c * (tw + gap) + tw/2, cy = headTop + hd/2, r = Math.min(26, tw/2 - 2);
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = GOLD; ctx.fill();
      ctx.fillStyle = PINE; ctx.font = `${WT} ${Math.round(r * 1.15)}px ${display}`; ctx.textBaseline = 'middle'; ctx.fillText(L, cx, cy + 1); ctx.textBaseline = 'alphabetic';
    });
    for (let i = 0; i < 25; i++){
      const x = pad + (i % 5) * (tw + gap), y = gridTop + Math.floor(i / 5) * (th + gap);
      roundRect(ctx, x, y, tw, th, 12);
      if (i === FREE){
        const g = ctx.createLinearGradient(x, y, x + tw, y + th); g.addColorStop(0, cv_('--gold-soft')); g.addColorStop(1, cv_('--gold')); ctx.fillStyle = g; ctx.fill();
        ctx.fillStyle = RED; ctx.font = `${Math.round(tw*0.5)}px ${sans}`; ctx.textBaseline = 'middle'; ctx.fillText('\u2605', x + tw/2, y + th/2 + 2); ctx.textBaseline = 'alphabetic';
        continue;
      }
      const on = marks.has(i);
      ctx.fillStyle = on ? RED : CREAM; ctx.fill();
      if (on){ // small crisp X in the upper corner
        const s = tw * 0.14, x1 = x + tw - 10 - s, y1 = y + 10;
        ctx.strokeStyle = CREAM; ctx.lineWidth = 3.2; ctx.lineCap = 'square';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + s, y1 + s); ctx.moveTo(x1 + s, y1); ctx.lineTo(x1, y1 + s); ctx.stroke();
      }
      if (detail){
        const txt = tileLabel(card[i]), maxW = tw - 14; let size = 20, lines;
        for (; size >= 11; size--){ ctx.font = `${WT} ${size}px ${sans}`; lines = wrapLines(ctx, txt, maxW);
          if (lines.length * size * 1.18 <= th - 30 && lines.every(w => ctx.measureText(w).width <= maxW)) break; }
        ctx.fillStyle = on ? CREAM : INK; ctx.textBaseline = 'middle';
        const lh = size * 1.18, y0 = y + th/2 + 6 - (lines.length - 1) * lh / 2;
        lines.forEach((w, k) => ctx.fillText(w, x + tw/2, y0 + k * lh)); ctx.textBaseline = 'alphabetic';
      }
    }
    const by = gridTop + 5*th + 4*gap + 56;
    if (movie.title){ ctx.fillStyle = CREAM; fitText(ctx, '\ud83c\udfac ' + movie.title, W - 120, 28, s => `${WT} ${s}px ${display}`); ctx.fillText('\ud83c\udfac ' + movie.title, W/2, by); }
    ctx.fillStyle = GOLD; ctx.font = `18px ${sans}`;
    ctx.fillText(siteUrl().replace(/^https?:\/\//, ''), W/2, H - 50);
    return cv;
  }
  let shareBlob = null;
  const dlg = $('share-dialog');
  const detail = () => $('share-detail').checked;
  function renderShare(){
    const cv = drawImage(detail()); $('share-img').src = cv.toDataURL('image/png'); $('share-text').textContent = shareText(detail());
    shareBlob = null; cv.toBlob(b => { shareBlob = b; }, 'image/png');
  }
  $('share-detail').addEventListener('change', () => { renderShare(); $('share-status').textContent = detail() ? 'Showing square names.' : 'Square names hidden.'; });
  $('share').addEventListener('click', async () => {
    $('share-status').textContent = '';
    try { const _cs = getComputedStyle(document.documentElement), _d = _cs.getPropertyValue('--display').trim(), _t = _cs.getPropertyValue('--text').trim(), _w = _cs.getPropertyValue('--wt').trim() || '700'; await Promise.all([`${_w} 52px ${_d}`, `${_w} 28px ${_d}`, `${_w} 20px ${_t}`, `400 20px ${_t}`].map(f => document.fonts.load(f))); } catch {}
    renderShare();
    $('share-native').hidden = !navigator.share;
    dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  });
  $('share-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('share-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(shareText(detail())); $('share-status').textContent = 'Copied! Paste it anywhere.'; }
    catch { const r = document.createRange(); r.selectNodeContents($('share-text')); getSelection().removeAllRanges(); getSelection().addRange(r); $('share-status').textContent = 'Press copy on the selected text.'; }
  });
  $('share-download').addEventListener('click', () => {
    const a = document.createElement('a'); a.href = $('share-img').src; a.download = detail() ? 'christmas-bingo-squares.png' : 'christmas-bingo.png'; a.click();
  });
  $('share-native').addEventListener('click', async () => {
    const data = { title: 'Christmas Movie Bingo', text: shareText(detail()) };
    try {
      if (shareBlob){ const f = new File([shareBlob], 'christmas-bingo.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) data.files = [f]; }
      await navigator.share(data);
    } catch (e) { if (e.name !== 'AbortError') $('share-status').textContent = 'Sharing isn\'t available here. Use Copy text or Save image.'; }
  });

  // --- events ---
  $('grid').addEventListener('click', e => {
    const c = e.target.closest('.cell'); if (!c || c.disabled) return;
    const i = +c.dataset.i;
    marks.has(i) ? marks.delete(i) : marks.add(i);
    c.setAttribute('aria-pressed', marks.has(i));
    c.classList.remove('pop'); if (marks.has(i)){ void c.offsetWidth; c.classList.add('pop'); }
    saveMarks(); updateWins();
  });

  $('name-form').addEventListener('submit', e => {
    e.preventDefault();
    nickname = $('nickname').value.trim().slice(0, 24); if (!nickname) return;
    store.set(NAME_KEY, nickname);
    if (!seed) seed = newSeed();
    showCard();
  });

  $('new-card').addEventListener('click', () => {
    if (marks.size && !confirm('Start a new card? Your current marks will be cleared.')) return;
    store.del(marksKey(seed)); store.del(movieKey(seed)); marks.clear();
    seed = newSeed(); showCard();
  });

  $('print').addEventListener('click', () => window.print());

  // --- leaderboard ---
  const LB = String(window.LEADERBOARD_URL || '').trim();
  let boardTimer = null;
  const setBoardStatus = t => { $('board-status').textContent = t; $('post-status').textContent = t; };
  function renderBoard(rows){
    rows = rows.slice().sort((a, b) => (b.lines - a.lines) || (b.squares - a.squares) || String(a.first).localeCompare(String(b.first)));
    const body = $('board-body'); body.textContent = '';
    rows.forEach((r, i) => {
      const tr = document.createElement('tr');
      if (nickname && r.nickname.toLowerCase() === nickname.toLowerCase()) tr.className = 'mine';
      const add = (txt, cls) => { const td = document.createElement('td'); td.textContent = txt; if (cls) td.className = cls; tr.appendChild(td); return td; };
      add(i + 1, 'num rank' + (i < 3 ? ' r' + (i + 1) : '')); add(r.nickname + (r.lines ? ' 🎉' : ''));
      const ct = add('', 'thumbcell');
      if (r.pid && typeof r.marks === 'string' && r.marks.length === 25){
        const a = document.createElement('a'); a.href = `view.html?room=${encodeURIComponent(room)}&p=${encodeURIComponent(r.pid)}`;
        a.target = '_blank'; a.rel = 'noopener'; a.title = `See ${r.nickname}'s card`; a.setAttribute('aria-label', `See ${r.nickname}'s full card`);
        a.appendChild(thumb(r.marks)); ct.appendChild(a);
      } add(`${r.squares}/24`, 'num'); add(r.lines, 'num');
      const mt = add(''); const link = safeLink(r.link);
      if (r.movie && link){ const a = document.createElement('a'); a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = r.movie; mt.appendChild(a); }
      else mt.textContent = r.movie || '';
      body.appendChild(tr);
    });
    return rows.length;
  }
  async function loadBoard(){
    if (!LB) return;
    setBoardStatus('Loading…');
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
      const res = await fetch(`${LB}${LB.includes('?') ? '&' : '?'}room=${encodeURIComponent(room)}`, { signal: ctl.signal }); clearTimeout(t);
      const data = await res.json(); if (!data.ok) throw new Error('bad response');
      const n = renderBoard(data.rows || []); setBoardStatus(n ? '' : 'No scores yet. Be the first to post!');
      return data.rows;
    } catch (err) { setBoardStatus("Couldn't load the leaderboard. Check your connection and tap Refresh."); }
  }
  async function postScore(){
    if (!seed || !nickname){ setBoardStatus('Get your card first, then post your score.'); return; }
    setBoardStatus('Posting…'); $('post-score').disabled = true;
    try {
      await fetch(LB, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ id: seed, room, nickname, marks: [...marks], card: buildCard(seed).map(t => t || ''), movie: movie.title, link: safeLink(movie.link) }) });
      await new Promise(r => setTimeout(r, 1500));
      const rows = await loadBoard();
      const mine = (rows || []).some(r => r.nickname.toLowerCase() === nickname.toLowerCase() && r.squares === marks.size);
      if (rows) setBoardStatus(mine ? 'Posted! You\'re on the board.' : 'Sent, but your score isn\'t showing yet. Tap Refresh in a moment.');
    } catch (err) { setBoardStatus("Couldn't post your score. Check your connection and try again."); }
    $('post-score').disabled = false;
  }
  function openBoard(){
    $('board-room').textContent = room === 'main' ? '' : `Room: ${room}`;
    $('board-setup').hidden = !!LB; $('board-refresh').disabled = !LB;
    loadBoard(); clearInterval(boardTimer); if (LB) boardTimer = setInterval(loadBoard, 30000);
  }
  $('post-score').hidden = !LB;
  $('post-score').addEventListener('click', postScore);
  $('board-refresh').addEventListener('click', loadBoard);

  // tabs
  const tabs = { card: [$('tab-card'), $('panel-card')], rules: [$('tab-rules'), $('panel-rules')], board: [$('tab-board'), $('panel-board')] };
  function selectTab(name){
    for (const [k, [t, p]] of Object.entries(tabs)){ t.setAttribute('aria-selected', k === name); p.hidden = k !== name; }
    if (name === 'board') openBoard(); else clearInterval(boardTimer);
  }
  $('tab-card').onclick = () => selectTab('card');
  $('tab-rules').onclick = () => selectTab('rules');
  $('tab-board').onclick = () => selectTab('board');

  // --- init ---
  fetch('bingo-items.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(data => {
    items = data;
    const u = readUrl();
    seed = u.seed;
    nickname = u.name || store.get(NAME_KEY) || '';
    $('nickname').value = nickname;
    if (seed && nickname) showCard();
    else { $('name-form').hidden = false; $('nickname').focus(); }
  }).catch(err => {
    const el = $('error'); el.hidden = false;
    el.textContent = 'Could not load bingo-items.json. Serve this folder over http (for example "python3 -m http.server") instead of opening the file directly.';
    console.error(err);
  });

  // theme picker
  (function(){
    const box = document.getElementById('theme-picker'); if (!box) return;
    const THEMES = [['bingo','Bingo'],['vintage','Vintage'],['nordic','Nordic'],['quirky','Quirky']];
    const ids = THEMES.map(t => t[0]);
    const cur = () => { const t = document.documentElement.getAttribute('data-theme'); return ids.includes(t) ? t : 'bingo'; };
    const KICK = {bingo:'\u2726 A holiday-movie watch-along \u2726', vintage:"Being a faithful account of the season's good cheer", nordic:'God Jul', quirky:'A holiday in twenty-four parts'};
    function paint(){ const k = document.querySelector('.kicker'); if (k) k.textContent = KICK[cur()]; box.querySelectorAll('.sw').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === cur()))); }
    THEMES.forEach(([id, name]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.dataset.t = id; b.textContent = name;
      b.addEventListener('click', () => {
        if (id === 'bingo') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', id);
        try { id === 'bingo' ? localStorage.removeItem('bingo:theme') : localStorage.setItem('bingo:theme', id); } catch (e) {}
        paint();
      });
      box.appendChild(b);
    });
    paint();
  })();
  })();
