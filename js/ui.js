/* Small Realms – user interface. Renders the session's state; sends actions via session.act().
 * Art comes from assets/art (icons via the inline sprite: <svg><use href="#r-elves"/></svg>). */
(function () {
  'use strict';
  const { TERRAIN, race, power } = SW;
  const $app = document.getElementById('app');
  const $toasts = document.getElementById('toasts');
  const $modal = document.getElementById('modal');
  const ART = 'assets/art/';

  let session = null;
  const ui = { placeAll: false, useDie: false, overShown: false, mode: null, key: '' };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const ic = (id, extra) => `<svg class="sr-icon" aria-hidden="true"${extra ? ` style="${extra}"` : ''}><use href="#${id}"/></svg>`;
  const coin = '<svg class="sr-icon coin" aria-hidden="true"><use href="#mk-coin"/></svg>';
  // full-colour art: stable male/female portrait per (race, key); wax-seal power emblems
  const hash = (str) => { let h = 7; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const portraitId = (raceId, key) => `pr-${raceId}${hash(raceId + key) % 2 ? '-f' : ''}`;
  const portrait = (raceId, key, cls) => `<svg class="sr-icon pr ${cls || ''}" aria-hidden="true"><use href="#${portraitId(raceId, key)}"/></svg>`;
  const seal = (powerId, cls) => `<svg class="sr-icon pw ${cls || ''}" aria-hidden="true"><use href="#pw-${powerId}"/></svg>`;
  // kind: '' (active), 'declined', 'ghoul' (Ghoul army) or 'spirit'; a boolean still means declined
  const tokenImg = (i, kind) => `${ART}token-p${i + 1}${kind === true ? '-declined' : kind ? '-' + kind : ''}.svg`;

  function toast(msg, info) {
    const el = document.createElement('div');
    el.className = 'toast' + (info ? ' info' : '');
    el.textContent = msg;
    $toasts.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function modal(html, buttons) {
    $modal.innerHTML = `<div class="box sr-panel">${html}<div class="btns">${buttons.map((b, i) => `<button data-mb="${i}" class="sr-btn ${b.cls === 'primary' ? '' : 'sr-btn--secondary'}">${b.label}</button>`).join('')}</div></div>`;
    $modal.classList.remove('hidden');
    $modal.onclick = (e) => {
      const b = e.target.closest('[data-mb]');
      if (!b) return;
      const def = buttons[+b.dataset.mb];
      closeModal();
      if (def.fn) def.fn();
    };
  }
  function closeModal() { $modal.classList.add('hidden'); $modal.innerHTML = ''; }

  /** an inline SVG QR code for `text` (qrcode-generator, vendored) */
  function qrSvg(text) {
    try {
      const q = qrcode(0, 'M'); q.addData(text); q.make();
      return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
    } catch (e) { return ''; }
  }
  const joinLink = (code) => `${location.origin}${location.pathname}?room=${code}`;
  const savedName = () => localStorage.getItem('sr-name') || '';
  const rememberName = (n) => localStorage.setItem('sr-name', n);
  const leaveToHome = () => { history.replaceState(null, '', location.pathname); home(); };

  /* =================================================================== home */
  function home() {
    if (session) { session.close(false); session = null; }
    shownScreen = ''; window.scrollTo(0, 0);
    document.body.classList.remove('tvmode', 'controller');
    closeModal();
    const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
    const sh = Net.savedHost();
    const sc = Net.savedClient();
    $app.innerHTML = `
    <div class="screen">
      <div class="hero">
        <img src="${ART}logo-stacked-dark.svg" alt="Small Realms">
        <div class="cast" aria-hidden="true">${SW.RACES.slice().sort(() => Math.random() - 0.5).slice(0, 6).map((r) => portrait(r.id, Math.random())).join('')}</div>
      </div>
      <div class="sr-panel">
        <label class="small" for="nm"><b>Your name</b></label>
        <input id="nm" maxlength="16" placeholder="e.g. Charlie" value="${esc(savedName())}">
      </div>
      ${sh && sh.state && sh.state.phase === 'play' ? `<div class="sr-panel"><h2>Game in progress</h2><p>You were hosting room <b>${esc(sh.code)}</b>. Friends can rejoin once you resume.</p><button class="sr-btn" id="resumeHost">Resume hosting</button> <button class="sr-btn link" id="dropHost">Discard</button></div>` : ''}
      ${sc && !room ? `<div class="sr-panel"><h2>Rejoin a game</h2><p>Room <b>${esc(sc.code)}</b> as <b>${esc(sc.name)}</b>.</p><button class="sr-btn" id="rejoin">Rejoin</button> <button class="sr-btn link" id="dropClient">Forget</button></div>` : ''}
      <div class="sr-panel">
        <h2>${ic('i-helm')} Play against the computer</h2>
        <div class="airow">
          <label class="small">Opponents
            <select id="aiN">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="small">Difficulty
            <select id="aiLevel"><option value="easy">Squire (easy)</option><option value="normal" selected>Knight (normal)</option><option value="hard">Warlord (hard)</option></select></label>
          <button class="sr-btn big" id="vsAI">Play now</button>
        </div>
      </div>
      <div class="grid2">
        <div class="sr-panel">
          <h2>${ic('i-flag')} Host an online game</h2>
          <p class="small">You get a room code to share. Keep your tab open while playing.</p>
          <button class="sr-btn big" id="host">Create room</button>
          <p class="small" style="margin-top:.8rem"><b>Playing in a room together?</b> Put the board on a TV or laptop and let everyone join from their phones.</p>
          <button class="sr-btn sr-btn--secondary" id="hostTV">${ic('i-flag')} Host on a big screen</button>
        </div>
        <div class="sr-panel">
          <h2>${ic('i-swords')} Join with a code</h2>
          <input id="code" maxlength="5" placeholder="ROOM" value="${esc(room)}" style="text-transform:uppercase;letter-spacing:.2em;margin-bottom:.6rem">
          <button class="sr-btn big" id="join">Join game</button>
        </div>
      </div>
      <div class="sr-panel">
        <h2>${ic('i-helm')} Pass &amp; play on one device</h2>
        <div class="namefields" id="localNames">
          ${[0, 1, 2, 3, 4].map((i) => `<input maxlength="16" placeholder="Player ${i + 1}${i < 2 ? '' : ' (optional)'}">`).join('')}
        </div>
        <p><button class="sr-btn sr-btn--secondary" id="local">Start local game</button></p>
      </div>
      <p class="row"><button class="sr-btn sr-btn--secondary" id="rules">${ic('i-book')} How to play</button><button class="sr-btn sr-btn--secondary musicbtn" aria-label="Toggle music"><span aria-hidden="true">♪</span> <span class="ml">Music</span></button><button class="sr-btn sr-btn--secondary sfxbtn" aria-label="Toggle sound effects"><span aria-hidden="true">♫</span> <span class="ml">Effects</span></button></p>
      <p class="small muted" style="text-align:center">Build ${esc(window.SR_BUILD || 'dev')}</p>
    </div>`;

    const getName = () => {
      const n = $('#nm').value.trim();
      if (!n) { toast('Enter your name first.'); $('#nm').focus(); return null; }
      rememberName(n);
      return n;
    };
    $('#host').onclick = () => { const n = getName(); if (n) start(Net.createHost(n)); };
    $('#hostTV').onclick = () => start(Net.createHost('Big screen', false, { screen: true }));
    $('#join').onclick = () => {
      const n = getName(); if (!n) return;
      const c = $('#code').value.trim().toUpperCase();
      if (c.length < 4) return toast('Enter the room code your friend gave you.');
      start(Net.createClient(c, n));
    };
    $('#local').onclick = () => {
      const names = [...document.querySelectorAll('#localNames input')].map((i) => i.value.trim()).filter(Boolean);
      if (names.length < 2) return toast('Enter at least two player names.');
      start(Net.createLocal(names));
    };
    $('#vsAI').onclick = () => {
      const n = getName(); if (!n) return;
      const cnt = +$('#aiN').value, level = $('#aiLevel').value, names = [n], used = [n];
      for (let i = 0; i < cnt; i++) { let nm; do { nm = SWAI.NAMES[Math.floor(Math.random() * SWAI.NAMES.length)]; } while (used.includes(nm)); used.push(nm); names.push(nm); }
      start(Net.createLocal(names, { ai: names.map((_, i) => i > 0), level }));
    };
    $('#rules').onclick = showRules;
    if (sh && $('#resumeHost')) {
      $('#resumeHost').onclick = () => start(Net.createHost(sh.screen ? 'Big screen' : sh.seats[0].name, true));
      $('#dropHost').onclick = () => { Net.forgetHost(); home(); };
    }
    if (sc && $('#rejoin')) {
      $('#rejoin').onclick = () => start(Net.createClient(sc.code, sc.name));
      $('#dropClient').onclick = () => { Net.forgetClient(); home(); };
    }
    if (room) $('#nm').value ? $('#join').focus() : $('#nm').focus();
  }

  function start(s) {
    session = s;
    ui.overShown = false;
    ui.useDie = false;
    s.onUpdate = render;
    s.onError = (m) => toast(m);
    s.onStatus = () => { const el = $('#status'); if (el) el.textContent = s.status; };
    render();
    if (s.kick) s.kick();
  }

  /* ================================================================= lobby */
  function lobby() {
    const s = session;
    if (s.rejected) {
      $app.innerHTML = `<div class="screen"><div class="sr-panel"><h2>Couldn't join</h2><p>The host said no. See the message above.</p><button id="back" class="sr-btn">Back</button></div></div>`;
      $('#back').onclick = () => { Net.forgetClient(); home(); };
      return;
    }
    const link = s.isHost ? joinLink(s.code) : '';
    const tv = !!s.isScreen;
    const list = s.seats.map((x, i) => ({ x, i })).filter(({ x }) => !x.screen); // (the big screen itself is not a player)
    const colour = (i) => i - s.seats.slice(0, i).filter((x) => x.screen).length; // token colour = position among the players
    const qr = tv ? qrSvg(link) : '';
    $app.innerHTML = `
    <div class="screen${tv ? ' tvlobby' : ''}">
      <div class="hero"><img src="${ART}logo-horizontal-dark.svg" alt="Small Realms" style="width:min(${tv ? 520 : 380}px,85vw)"></div>
      ${tv ? `<div class="sr-panel tvjoin">
          <div class="tvjoin-text">
            <p class="tvstep">1. On your phone, scan the code or open</p>
            <p class="tvurl">${esc(location.host + location.pathname.replace(/index\.html$/, ''))}</p>
            <p class="tvstep">2. Enter the room code</p>
            <div class="code">${esc(s.code)}</div>
            <p class="small muted" id="status">${esc(s.status)}</p>
          </div>
          <div class="tvqr" aria-label="QR code to join">${qr}</div>
        </div>`
      : `<div class="sr-panel" style="text-align:center">
        <p>${s.isHost ? 'Share this code with your friends:' : 'Joining room'}</p>
        <div class="code">${esc(s.code)}</div>
        ${s.isHost ? `<p class="small">or send them the link:<br><span style="user-select:all;word-break:break-all">${esc(link)}</span></p><button class="sr-btn sr-btn--secondary" id="copy">Copy link</button>` : ''}
        ${!s.isHost && s.screen ? '<p class="small">This game is shown on a big screen: use this phone to play your turns.</p>' : ''}
        <p class="small muted" id="status">${esc(s.status)}</p>
      </div>`}
      <div class="sr-panel">
        <h2>Players (${list.length}/5)</h2>
        ${list.length ? list.map(({ x, i }) => `<div class="seat"><img src="${tokenImg(colour(i))}" alt=""><b>${esc(x.name)}</b>${!tv && !s.screen && i === 0 ? '<span class="tag">host</span>' : ''}${i === s.me ? '<span class="tag you">you</span>' : ''}${x.ai ? `<span class="tag">computer · ${esc(x.level || 'normal')}</span>${s.isHost ? `<button class="sr-btn link" data-rm="${i}">Remove</button>` : ''}` : ''}${x.connected ? '' : '<span class="tag off">disconnected</span>'}</div>`).join('') : '<p class="muted">' + (tv ? 'Waiting for players to join…' : 'Connecting…') + '</p>'}
      </div>
      ${s.isHost && list.length < 5 ? `<div class="row aibar"><select id="aiLevel"><option value="easy">Squire (easy)</option><option value="normal" selected>Knight (normal)</option><option value="hard">Warlord (hard)</option></select><button class="sr-btn sr-btn--secondary" id="addAI">+ Add computer player</button></div>` : ''}
      <div class="row">
        ${s.isHost ? `<button class="sr-btn big" id="go" ${list.filter(({ x }) => x.connected).length < 2 ? 'disabled' : ''}>${ic('i-swords')} Start game</button>` : '<span class="muted">Waiting for the host to start…</span>'}
        <button class="sr-btn sr-btn--secondary" id="leave">Leave</button>
      </div>
    </div>`;
    if (s.isHost) {
      $('#go').onclick = () => s.start();
      if ($('#addAI')) $('#addAI').onclick = () => s.addAI($('#aiLevel').value);
      document.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => s.removeSeat(+b.dataset.rm); });
      if ($('#copy')) $('#copy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Link copied!', true), () => toast('Select the link and copy it manually.')); };
    }
    $('#leave').onclick = () => { s.close(true); Net.forgetClient(); session = null; leaveToHome(); };
  }

  /* ================================================================== game */
  const stepWord = { pick: 'choosing a race', choose: 'deciding what to do', conquer: 'conquering', redeploy: 'redeploying troops' };

  function comboHTML(c, i, s, pickable) {
    const r = race(c.race), p = power(c.power);
    const afford = s.players[s.cur].coins >= i;
    const cls = pickable ? (afford ? 'pickable' : 'locked') : '';
    const n = Math.min(c.coins, 4);
    return `<button class="sr-card ${cls}" data-pick="${i}" tabindex="${pickable && afford ? 0 : -1}" title="${esc(r.name)}: ${esc(r.desc)}  |  ${esc(p.name)}: ${esc(p.desc)}">
      <svg class="sr-card__race" aria-hidden="true"><use href="#${portraitId(c.race, c.power)}"/></svg>
      <span class="sr-card__title ${(p.name + r.name).length > 21 ? 't-xl' : (p.name + r.name).length > 15 ? 't-long' : ''}"><span>${esc(p.name)} ${esc(r.name)}</span></span>
      <svg class="sr-card__power" aria-hidden="true"><use href="#pw-${c.power}"/></svg>
      <span class="sr-card__desc"><span class="cd cd-race"><b class="cd-h"><svg aria-hidden="true"><use href="#${portraitId(c.race, c.power)}"/></svg>Race</b>${esc(r.desc)}</span><span class="cd cd-power"><b class="cd-h"><svg aria-hidden="true"><use href="#pw-${c.power}"/></svg>Power</b>${esc(p.desc)}</span></span>
      <span class="sr-card__count" title="Tokens">${SW.comboTokens(c)}</span>
      <span class="sr-card__cost">${i ? `Pay ${i}` : 'Free'}</span>
      <span class="sr-card__coins" title="${c.coins} coin${c.coins === 1 ? '' : 's'} on this card">${Array(n).fill('<svg aria-hidden="true"><use href="#mk-coin"/></svg>').join('')}${c.coins > 4 ? `<span class="more">+${c.coins - 4}</span>` : ''}</span>
    </button>`;
  }

  // Shrink a card's rules text until it fits its box (long race + power descriptions), never below a legible minimum.
  function fitCards(root) {
    (root || document).querySelectorAll('.sr-card__desc').forEach((d) => {
      d.style.fontSize = '';
      if (!d.clientHeight) return;                       // hidden right now; fitted when shown
      let fs = parseFloat(getComputedStyle(d).fontSize);
      const min = 5.6;
      const over = () => { const last = d.lastElementChild; return d.scrollHeight > d.clientHeight || (last && last.getBoundingClientRect().bottom > d.getBoundingClientRect().bottom - 0.01); };
      while (over() && fs > min) { fs -= 0.2; d.style.fontSize = fs.toFixed(1) + 'px'; }
    });
  }
  let fitQueued = false;
  const queueFit = () => { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitCards(); }); };
  new MutationObserver(queueFit).observe(document.body, { childList: true, subtree: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueFit);
  window.SRCards = { html: comboHTML, fit: fitCards };

  // compact chip: the real card is shown big in the hover preview (and as full cards on touch screens while picking)
  function chipHTML(c, i, s, pickable) {
    const r = race(c.race), p = power(c.power);
    const afford = s.players[s.cur].coins >= i;
    const cls = pickable ? (afford ? 'pickable' : 'locked') : '';
    return `<button class="cchip ${cls}" data-pick="${i}" tabindex="${pickable && afford ? 0 : -1}">
      <span class="cc-art"><svg class="sr-icon pr" aria-hidden="true"><use href="#${portraitId(c.race, c.power)}"/></svg><svg class="sr-icon pw" aria-hidden="true"><use href="#pw-${c.power}"/></svg></span>
      <span class="cc-txt"><b>${esc(p.name)} ${esc(r.name)}</b><span class="cc-meta">${i ? `Pay ${i}` : 'Free'} · ${SW.comboTokens(c)} tokens</span></span>
      ${c.coins ? `<span class="cc-coins" title="${c.coins} coin${c.coins === 1 ? '' : 's'} on this card">${coin}<b>${c.coins}</b></span>` : ''}
    </button>`;
  }

  function pcardHTML(s, i) {
    const p = s.players[i];
    const held = SW.heldRegions(s, i);
    const seat = session.seats[i];
    const you = !session.isLocal && !session.isScreen && i === session.me;
    const isAi = !!(seat && seat.ai);
    const act = p.active;
    const onBoard = held.filter((r) => !r.declined && !r.ghoul).reduce((a, r) => a + r.tokens, 0);
    return `<div class="pcard ${i === s.cur && s.phase === 'play' ? 'cur' : ''}${isAi ? ' ai' : ''}${act || p.declined || p.ghoul || p.spirit ? ' tappable' : ''}" data-pcard="${i}" style="--c:${p.color}">
      <img class="ptok" src="${tokenImg(i)}" alt="">
      <div class="bd">
        <div class="hd"><span>${esc(p.name)}</span>${you ? '<span class="tag you">you</span>' : ''}${isAi ? '<span class="tag aitag"><span aria-hidden="true">⚙</span> computer</span>' : ''}${seat && !seat.connected ? '<span class="tag off">offline</span>' : ''}<span class="coins">${coin} ${p.coins}</span></div>
        <div class="rw">${act ? `${portrait(act.race, act.power)}${seal(act.power)}<span class="rt"><b>${esc(power(act.power).name)} ${esc(race(act.race).name)}</b><br>${onBoard} on map${p.hand ? `, ${p.hand} in hand` : ''}</span>` : '<i>no active race</i>'}</div>
        ${p.ghoul ? `<div class="rw dec">${portrait(p.ghoul.race, p.ghoul.power)} Ghouls stay active · ${held.filter((r) => r.ghoul).length} region(s)</div>` : ''}
        ${p.spirit ? `<div class="rw dec">${portrait(p.spirit.race, p.spirit.power, 'ghost')} ${esc(race(p.spirit.race).name)} (spirit) · ${held.filter((r) => r.spirit).length} region(s)</div>` : ''}
        ${p.declined ? `<div class="rw dec">${portrait(p.declined.race, p.declined.power, 'ghost')} ${esc(race(p.declined.race).name)} in decline · ${held.filter((r) => r.declined && !r.spirit).length} region(s)</div>` : ''}
      </div>
    </div>`;
  }

  /* ---- map drawing: hand-drawn look from the region polygons ------------------------ */
  const prng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const f1 = (n) => (Math.round(n * 10) / 10);
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

  // a border is bent the same way from both sides because the bend depends only on its two endpoints
  function edgePath(a, b, coast) {
    const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
    const p = flip ? b : a, q = flip ? a : b;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 3) return `L${f1(b[0])} ${f1(b[1])}`;
    const r = prng(hash(`${p[0]},${p[1]},${q[0]},${q[1]}`));
    const nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len;
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    const at = (x, y, k) => [x + nx * k, y + ny * k];
    if (!coast) {
      const amp = Math.min(9, len * 0.16), c = at(mx, my, (r() - 0.5) * 4 * amp);
      return `Q${f1(c[0])} ${f1(c[1])} ${f1(b[0])} ${f1(b[1])}`;
    }
    const amp = Math.min(15, len * 0.3);
    const M = at(mx, my, (r() - 0.5) * 2 * amp);
    const c1 = at((p[0] + M[0]) / 2, (p[1] + M[1]) / 2, (r() - 0.5) * 2 * amp), c2 = at((M[0] + q[0]) / 2, (M[1] + q[1]) / 2, (r() - 0.5) * 2 * amp);
    const s1 = `Q${f1(c1[0])} ${f1(c1[1])} ${f1(M[0])} ${f1(M[1])}`, s2 = `Q${f1(c2[0])} ${f1(c2[1])} ${f1(q[0])} ${f1(q[1])}`;
    return flip ? `Q${f1(c2[0])} ${f1(c2[1])} ${f1(M[0])} ${f1(M[1])}Q${f1(c1[0])} ${f1(c1[1])} ${f1(p[0])} ${f1(p[1])}` : s1 + s2;
  }

  const DECOR = { farmland: ['tc-farmland', 14, 5], forest: ['tc-forest', 16, 6], hill: ['tc-hill', 17, 4], mountain: ['tc-mountain', 22, 4], swamp: ['tc-swamp', 16, 4], water: ['tc-water', 17, 3] };
  let geoCache = { key: '', geo: null };

  function mapGeometry(s) {
    const key = s.vb.join(',') + '|' + s.regions.length + '|' + s.regions[0].x + ',' + s.regions[0].y + '|' + s.regions.map((r) => r.terrain[0]).join('');
    if (geoCache.key === key) return geoCache.geo;
    const R = s.regions;
    const uses = new Map(); // how many regions use each edge → 1 means coastline
    const ek = (a, b) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? `${a}|${b}` : `${b}|${a}`);
    R.forEach((r) => r.poly.forEach((a, k) => { const key2 = ek(a, r.poly[(k + 1) % r.poly.length]); uses.set(key2, (uses.get(key2) || 0) + 1); }));
    const geo = { paths: [], decor: [], sea: [] };
    R.forEach((r) => {
      let d = `M${f1(r.poly[0][0])} ${f1(r.poly[0][1])}`;
      r.poly.forEach((a, k) => { const b = r.poly[(k + 1) % r.poly.length]; d += edgePath(a, b, uses.get(ek(a, b)) === 1); });
      geo.paths.push(d + 'Z');
      // scatter little drawings of the terrain, keeping the middle clear for tokens
      const [icon, size, count] = DECOR[r.terrain], rand = prng(r.id * 7919 + 13);
      const inset = r.poly.map(([x, y]) => [r.x + (x - r.x) * 0.76, r.y + (y - r.y) * 0.76]);
      const xs = inset.map((p) => p[0]), ys = inset.map((p) => p[1]);
      // one hand-painted landmark per region, in the roomiest spot away from the token
      const LS = 42; let land = null;
      for (let t = 0; t < 80; t++) {
        const x = Math.min(...xs) + rand() * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + rand() * (Math.max(...ys) - Math.min(...ys));
        const d = Math.hypot(x - r.x, y - r.y - 6);
        if (d < 28 || !inPoly(x, y, inset)) continue;
        if (!land || d > land.d) land = { x, y, d };
      }
      const placed = [];
      if (land) {
        const v = 1 + (r.id * 7 + hash(r.terrain)) % 3;
        geo.decor.push({ r: r.id, img: `${ART}region-${r.terrain}-${v}.svg`, size: LS, x: f1(land.x - LS / 2), y: f1(land.y - LS * 0.62) });
        placed.push([land.x, land.y]);
      }
      const nSmall = Math.max(2, Math.round(count * 0.6));
      for (let t = 0; t < 120 && placed.length < nSmall + (land ? 1 : 0); t++) {
        const x = Math.min(...xs) + rand() * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + rand() * (Math.max(...ys) - Math.min(...ys));
        if (!inPoly(x, y, inset) || Math.hypot(x - r.x, y - r.y) < 34 || placed.some((p) => Math.hypot(p[0] - x, p[1] - y) < (p === placed[0] && land ? LS : size * 1.15))) continue;
        placed.push([x, y]);
      }
      placed.slice(land ? 1 : 0).sort((a, b) => a[1] - b[1]).forEach(([x, y]) => geo.decor.push({ r: r.id, icon, size, x: f1(x - size / 2), y: f1(y - size / 2) }));
    });
    // the sea: waves, a few ships, a compass rose — all kept off the land
    const [vx, vy, vw, vh] = s.vb, rand = prng(hash(key));
    const farFromLand = (x, y, d) => R.every((r) => Math.hypot(r.x - x, r.y - y) > d && !inPoly(x, y, r.poly));
    for (let t = 0; t < 400 && geo.sea.filter((e) => e.k === 'wave').length < 16; t++) {
      const x = vx + 12 + rand() * (vw - 24), y = vy + 12 + rand() * (vh - 24);
      if (farFromLand(x, y, 84) && geo.sea.every((e) => Math.hypot(e.x - x, e.y - y) > 60)) geo.sea.push({ k: 'wave', x: f1(x), y: f1(y) });
    }
    for (let t = 0, ships = 0; t < 400 && ships < 3; t++) {
      const x = vx + 24 + rand() * (vw - 48), y = vy + 24 + rand() * (vh - 48);
      if (farFromLand(x, y, 96) && geo.sea.every((e) => Math.hypot(e.x - x, e.y - y) > 90)) { geo.sea.push({ k: 'ship', x: f1(x), y: f1(y), flip: rand() < 0.5 }); ships++; }
    }
    const corners = [[vx + 50, vy + 50], [vx + vw - 50, vy + 50], [vx + 50, vy + vh - 50], [vx + vw - 50, vy + vh - 50]];
    const best = corners.map((c) => [Math.min(...R.map((r) => Math.hypot(r.x - c[0], r.y - c[1]))), c]).sort((a, b) => b[0] - a[0])[0][1];
    geo.compass = best;
    geoCache = { key, geo };
    return geo;
  }

  function boardHTML(s, myTurn) {
    const [vx, vy, vw, vh] = s.vb;
    const me = session.me;
    const myP = s.players[me];
    const geo = mapGeometry(s);
    const tw = 54, th = 61;
    let out = `<svg class="board" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="Game map"><defs>`;
    for (const t in TERRAIN) out += `<pattern id="tex-${t}" patternUnits="userSpaceOnUse" width="64" height="64"><image href="${ART}tex-${t}.svg" width="64" height="64"/></pattern>`;
    out += `<radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="${vx + vw / 2}" cy="${vy + vh / 2}" r="${Math.max(vw, vh) * 0.78}"><stop offset="55%" stop-color="#3b2a14" stop-opacity="0"/><stop offset="100%" stop-color="#3b2a14" stop-opacity=".38"/></radialGradient></defs>`;
    // sea
    const bx = vx - 2000, by = vy - 2000, bw = vw + 4000, bh = vh + 4000;
    out += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#a9c8c9"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#tex-water)" opacity=".22"/>`;
    for (const e of geo.sea) {
      if (e.k === 'wave') out += `<use href="#t-water" x="${e.x - 12}" y="${e.y - 12}" width="24" height="24" style="color:#2f6f8f" opacity=".42"/>`;
      else out += `<g transform="translate(${e.x} ${e.y}) scale(${e.flip ? -1 : 1} 1)" opacity=".72" fill="#3a2a1a"><path d="M-16 5h32l-6 9h-20Z"/><rect x="-1" y="-17" width="2" height="22"/><path d="M2-15 14 2H2ZM-3-11-12 2h9Z" fill="#efe2c2" stroke="#3a2a1a" stroke-width="1.2"/><path d="M-22 18q5-4 10 0t10 0 10 0 10 0" fill="none" stroke="#2f6f8f" stroke-width="1.6" stroke-linecap="round"/></g>`;
    }
    const [kx, ky] = geo.compass;
    out += `<g transform="translate(${kx} ${ky})" opacity=".65" style="color:#3a2a1a"><circle r="30" fill="none" stroke="currentColor" stroke-width="1.4"/><circle r="24" fill="none" stroke="currentColor" stroke-width=".7" stroke-dasharray="2 3"/><path d="M0-34 7-7 34 0 7 7 0 34-7 7-34 0-7-7Z" fill="currentColor"/><path d="M0-22 4-4 22 0 4 4 0 22-4 4-22 0-4-4Z" fill="#efe2c2" transform="rotate(45)"/><text y="-40" text-anchor="middle" font-family="Cinzel,serif" font-weight="700" font-size="13" fill="currentColor">N</text></g>`;
    // coast glow, then land
    out += `<path d="${geo.paths.join('')}" fill="#efe2c2" stroke="#efe2c2" stroke-width="13" stroke-linejoin="round" opacity=".85"/>`;
    out += `<path d="${geo.paths.join('')}" fill="none" stroke="#2b1d12" stroke-width="3.4" stroke-linejoin="round" opacity=".28" transform="translate(2.5 3.5)"/>`;

    const groups = s.regions.map((r) => {
      const T = TERRAIN[r.terrain];
      let cls = 'hex', badge = '', tip = `${T.label}${r.magic ? ' · magic source' : ''}${r.border ? ' · coast' : ''}`;
      if (r.tribe) tip += ' · lost tribe';
      if (r.mine) tip += ' · mine';
      if (r.cavern) tip += ' · cavern';
      if (r.owner !== null) {
        const flags = [r.burrow && 'halfling burrow (cannot be attacked)', r.hero && 'Hero (cannot be attacked)', r.dragon && 'guarded by a Dragon', r.fort && 'fortress', r.camp && 'encampment', r.ghoul && 'Ghoul army', r.spirit && 'Spirit'].filter(Boolean);
        if (flags.length) tip += ' · ' + flags.join(' · ');
      }
      if (r.owner !== null) {
        const o = s.players[r.owner];
        tip += ` — ${o.name}: ${r.tokens} ${r.declined ? 'declined ' : ''}token${r.tokens > 1 ? 's' : ''}`;
      }
      let hot = false;
      if (myTurn && s.step === 'conquer' && ui.mode === 'bewitch') {
        const bi = SW.bewitchInfo(s, me, r.id);
        if (bi.ok) { cls += ' afford'; hot = true; badge = `<g class="cost"><circle cx="${r.x}" cy="${r.y + 31}" r="9.5"/><text x="${r.x}" y="${r.y + 31.5}">0</text></g>`; }
      } else if (myTurn && s.step === 'conquer') {
        const info = SW.conquerInfo(s, me, r.id);
        if (info.ok && ui.mode === 'dragon') {
          if (myP.hand >= 1) { cls += ' afford'; hot = true; badge = `<g class="cost"><circle cx="${r.x}" cy="${r.y + 31}" r="9.5"/><text x="${r.x}" y="${r.y + 31.5}">1</text></g>`; }
        } else if (info.ok) {
          const afford = myP.hand >= info.cost;
          const roll = SW.canRoll(s, me, info.cost) && (myP.hand + 3 >= info.cost);
          if (afford || roll) { cls += afford ? ' afford' : ' roll'; hot = true; }
          tip += ` — costs ${info.cost}${afford ? '' : roll ? ' (needs the die)' : ' (too expensive)'}`;
          badge = `<g class="cost"><circle cx="${r.x}" cy="${r.y + 31}" r="9.5"/><text x="${r.x}" y="${r.y + 31.5}">${info.cost}</text></g>`;
        }
      } else if (myTurn && s.step === 'redeploy' && SW.activeRegions(s, me).includes(r)) { cls += ' mine'; hot = true; }
      let tok = '';
      if (r.owner !== null) {
        const o = s.players[r.owner];
        const rc = r.ghoul ? o.ghoul : r.spirit ? o.spirit : r.declined ? o.declined : o.active;
        const x0 = r.x - tw / 2, y0 = r.y - th * 0.6;
        const k = tw / 64; // token art is drawn on a 64×72 grid
        tok = `${r.burrow ? `<g class="burrow"><ellipse cx="${f1(r.x)}" cy="${f1(r.y + th * 0.42)}" rx="30" ry="9" fill="#2b1d12" opacity=".75"/><ellipse cx="${f1(r.x)}" cy="${f1(r.y + th * 0.42 - 1.5)}" rx="24" ry="6" fill="#120c07"/></g>` : ''}<g class="tok${r.ghoul ? ' ghoulish' : ''}"><image href="${tokenImg(r.owner, r.ghoul ? 'ghoul' : r.spirit ? 'spirit' : r.declined ? 'declined' : '')}" x="${f1(x0)}" y="${f1(y0)}" width="${tw}" height="${th}"/>
          ${rc ? `<use class="${r.ghoul ? 'ghoulface' : r.declined ? 'ghost' : ''}" href="#${portraitId(rc.race, rc.power)}" x="${f1(x0 + 15.5 * k)}" y="${f1(y0 + 15.5 * k)}" width="${f1(33 * k)}" height="${f1(33 * k)}"/>` : ''}
          ${rc && !r.declined ? `<use href="#pw-${rc.power}" x="${f1(x0 + 1.5 * k)}" y="${f1(y0 + 49.5 * k)}" width="${f1(21 * k)}" height="${f1(21 * k)}"/>` : ''}
          <text class="n" x="${(x0 + tw * 52 / 64).toFixed(1)}" y="${(y0 + th * 60 / 72 + 0.5).toFixed(1)}">${r.tokens}</text></g>`;
      } else if (r.tribe) {
        tok = `<image class="tribe" href="${ART}marker-tribe-${1 + (r.id % 2)}.svg" x="${f1(r.x - 22)}" y="${f1(r.y - 26)}" width="44" height="44"/>`;
      }
      const decor = geo.decor.filter((d) => d.r === r.id).map((d) => d.img ? `<image href="${d.img}" x="${d.x}" y="${d.y}" width="${d.size}" height="${d.size}"/>` : `<use href="#${d.icon}" x="${d.x}" y="${d.y}" width="${d.size}" height="${d.size}"/>`).join('');
      const g = `<g class="${cls}" data-r="${r.id}"><title>${esc(tip)}</title>
        <path class="land" d="${geo.paths[r.id]}" fill="url(#tex-${r.terrain})"/>
        ${r.owner !== null ? `<path class="own${r.declined ? ' dec' : ''}" d="${geo.paths[r.id]}" style="--c:${s.players[r.owner].color}"/>` : ''}
        <g class="decor">${decor}</g>
        ${r.magic ? `<image class="mag" href="${ART}marker-magic-big.svg" x="${f1(r.x + 10)}" y="${f1(r.y - 56)}" width="34" height="34"/>` : ''}
        ${r.mine ? `<use class="flag" href="#mk-mine" x="${f1(r.x - 46)}" y="${f1(r.y - 52)}" width="32" height="32"/>` : ''}
        ${r.cavern ? `<use class="flag" href="#mk-cavern" x="${f1(r.x - 46)}" y="${f1(r.y - 52)}" width="32" height="32"/>` : ''}
        ${r.owner !== null && (r.hero || r.camp) ? `<use class="flag" href="#mk-${r.hero ? 'hero' : 'camp'}" x="${f1(r.x - 44)}" y="${f1(r.y + 2)}" width="28" height="28"/>` : ''}
        ${r.owner !== null && (r.fort || r.dragon) ? `<use class="flag" href="#mk-${r.dragon ? 'dragon' : 'fort'}" x="${f1(r.x + 16)}" y="${f1(r.y + 2)}" width="28" height="28"/>` : ''}
        ${tok}${badge}</g>`;
      return { g, hot };
    });
    // highlighted regions last so their outline is never hidden by a neighbour
    out += groups.filter((x) => !x.hot).map((x) => x.g).join('') + groups.filter((x) => x.hot).map((x) => x.g).join('');
    out += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#vig)" pointer-events="none"/>`;
    return out + '</svg>';
  }

  const aiSeat = (i) => !!(session.seats && session.seats[i] && session.seats[i].ai);

  // online games: say so when the host and a player run different versions (rules are checked on both)
  function verWarn() {
    const mine = String(window.SR_BUILD || '');
    let msg = '';
    if (session.isLocal) return '';
    if (session.isHost) {
      const n = session.staleNames ? session.staleNames() : [];
      if (n.length) msg = `${n.map(esc).join(', ')} ${n.length > 1 ? 'are' : 'is'} on a different version of the game than you (you: ${esc(mine)}). Ask ${n.length > 1 ? 'them' : 'them'} to refresh and rejoin so the rules match.`;
    } else if (session.hostBuild !== undefined && session.hostBuild !== mine) {
      msg = `The host is on ${session.hostBuild ? 'build ' + esc(session.hostBuild) : 'an older version'} and you are on ${esc(mine)}. Rules are checked on the host, so ask them to refresh, press Resume, and then rejoin.`;
    }
    return msg ? `<div class="verwarn" role="alert">${msg}</div>` : '';
  }

  function actionBarHTML(s, myTurn) {
    const cur = s.players[s.cur];
    if (s.phase === 'play' && aiSeat(s.cur)) return `<div class="msg"><span class="aibadge"><span class="gear" aria-hidden="true">⚙</span> Computer</span> <b>${esc(cur.name)}</b> is playing<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> <span class="muted">${stepWord[s.step] || ''}</span></div>`;
    if (s.phase === 'over') return `<div class="msg"><b>Game over.</b></div>`;
    if (!myTurn) return `<div class="msg">Waiting for <b>${esc(cur.name)}</b> — ${stepWord[s.step] || ''}…</div>`;
    const me = session.me;
    const p = s.players[me];
    const who = session.isLocal || session.isScreen ? `<b>${esc(p.name)}</b> — ` : '<b>Your turn.</b> ';
    const roll = s.lastRoll ? ` <span class="pill">${ic('i-die')} rolled ${s.lastRoll.roll}${s.lastRoll.ok ? '' : ' — failed'}</span>` : '';
    switch (s.step) {
      case 'pick':
        return `<div class="msg">${who}Pick a race &amp; power from the cards above. Skipping a card costs 1 ${coin} per slot (placed on the cards you skip). You have <b>${p.coins}</b> ${coin}.</div>`;
      case 'ghouls': {
        const pool = SW.ghoulRegions(s, me).reduce((t, r) => t + r.tokens - 1, 0) + p.hand;
        return `<div class="msg">${who}Your <b>Ghouls</b> never lie down: they have <b>${pool}</b> tokens to spend. Rouse them for a round of conquest first, or leave them be?</div>
          <button class="sr-btn" data-act="startGhouls">${ic('i-swords')} Rouse the Ghouls</button>
          <button class="sr-btn sr-btn--secondary" data-act="skipGhouls">Leave them</button>`;
      }
      case 'choose': {
        const a = p.active;
        return `<div class="msg">${who}Keep conquering with your <b>${esc(race(a.race).name)}</b> (you pick up all but one token per region, <b>${SW.activeRegions(s, me).reduce((t, r) => t + r.tokens - 1, 0) + p.hand + (a.race === 'amazons' ? 4 : 0)}</b> in all), or send them into decline and take a new race next turn?</div>
          <button class="sr-btn" data-act="startConquest">${ic('i-swords')} Conquer</button>
          <button class="sr-btn sr-btn--secondary" data-act="decline">${ic('i-moon')} Go into decline</button>`;
      }
      case 'conquer': {
        const berserk = SW.hasPower(s, me, 'berserk');
        if (!berserk || !SW.canRoll(s, me, 1)) ui.useDie = false; // the die toggle only lasts while it can actually be used
        const dragon = SW.hasPower(s, me, 'dragon') && !s.stats.dragon, witch = SW.hasRace(s, me, 'sorcerers') && !s.stats.bewitched;
        const hint = ui.mode === 'dragon' ? 'Dragon: click any reachable region – it costs just 1 token.'
          : ui.mode === 'bewitch' ? 'Bewitch: click an adjacent enemy region held by a single token. The Sorcerer token is free.'
          : 'Click a highlighted region to conquer it. <span class="muted small">Green = affordable, dashed orange = needs the die. The number is the token cost.</span>';
        return `<div class="msg">${who}${s.army === 'ghoul' ? '<b>Ghouls:</b> ' : ''}${hint}${roll}</div>
          <span class="hand">${ic('i-helm')} ${p.hand} in hand${p.extra ? ` (${p.extra} for conquest only)` : ''}</span>
          ${dragon ? `<button data-act="mode:dragon" class="sr-btn sr-btn--secondary ${ui.mode === 'dragon' ? 'on' : ''}">${ic('p-dragon')} Dragon: ${ui.mode === 'dragon' ? 'ON' : 'off'}</button>` : ''}
          ${witch ? `<button data-act="mode:bewitch" class="sr-btn sr-btn--secondary ${ui.mode === 'bewitch' ? 'on' : ''}">${ic('i-magic')} Bewitch: ${ui.mode === 'bewitch' ? 'ON' : 'off'}</button>` : ''}
          ${berserk ? `<button data-act="toggleDie" class="sr-btn sr-btn--secondary ${ui.useDie ? 'on' : ''}">${ic('p-berserk')} Berserk die: ${ui.useDie ? 'ON' : 'off'}</button>` : ''}
          <button class="sr-btn" data-act="doneConquest">Done conquering</button>`;
      }
      case 'redeploy': {
        const main = s.army === 'main';
        const stout = main && SW.hasPower(s, me, 'stout');
        const cnt = (k) => s.regions.filter((r) => r[k] && r.owner === me).length;
        const modeBtn = (m, icon, label) => `<button data-act="mode:${m}" class="sr-btn sr-btn--secondary ${ui.mode === m ? 'on' : ''}">${ic(icon)} ${label}</button>`;
        const specials = !main ? '' : [
          SW.hasPower(s, me, 'fortified') && !s.stats.fort ? modeBtn('fort', 'p-fortified', `Fortress (${cnt('fort')}/6)`) : '',
          SW.hasPower(s, me, 'heroic') ? modeBtn('hero', 'p-heroic', `Heroes ${cnt('hero')}/2`) : '',
          SW.hasPower(s, me, 'bivouacking') ? modeBtn('camp', 'p-bivouacking', `Encampments ${cnt('camp')}/5`) : '',
          SW.hasPower(s, me, 'diplomat') && s.army === 'main' && !s.stats.truce ? `<button data-act="truce" class="sr-btn sr-btn--secondary">${ic('p-diplomat')} Make peace…</button>` : '',
        ].join('');
        const modeHint = ui.mode === 'fort' ? ' Click one of your regions to build a fortress.' : ui.mode === 'hero' ? ' Click your regions to place or remove Heroes.' : ui.mode === 'camp' ? ' Click your regions to place or remove encampments.' : '';
        return `<div class="msg">${who}${s.army === 'ghoul' ? '<b>Ghouls:</b> ' : ''}Redeploy: click your regions to add tokens (right-click or long-press removes one). All tokens must be placed.${modeHint}${roll}</div>
          <span class="hand">${ic('i-helm')} ${p.hand} to place</span>
          ${specials}
          <button data-act="togglePlace" class="sr-btn sr-btn--secondary ${ui.placeAll ? 'on' : ''}">Place: ${ui.placeAll ? 'all' : '1 at a time'}</button>
          ${stout ? `<button class="sr-btn sr-btn--secondary" data-act="decline">${ic('p-stout')} Decline now</button>` : ''}
          <button class="sr-btn" data-act="endTurn">${ic('i-flag')} ${s.army === 'ghoul' ? 'Done with the Ghouls' : 'End turn'}</button>`;
      }
    }
    return '';
  }

  function game() {
    const s = session.state;
    document.body.classList.toggle('tvmode', !!session.isScreen);
    document.body.classList.toggle('controller', !!session.screen && !session.isScreen); // a phone in a big-screen room
    const myTurn = s.phase === 'play' && s.cur === session.me;
    const stepKey = `${s.round}/${s.cur}/${s.army}/${s.step}`; // the die choice lasts only within one conquest step
    if (ui.stepKey !== stepKey) { ui.stepKey = stepKey; ui.useDie = false; }
    const picking = myTurn && s.step === 'pick';
    const offline = !session.isLocal && !session.isHost && session.connected === false;
    $app.innerHTML = `
    <div class="game">
      <div class="topbar">
        <div class="row"><img class="logo" src="${ART}logo-horizontal-dark.svg" alt="Small Realms">
          <span class="pill">Round <b>${Math.min(s.round, s.maxRounds)}</b>/${s.maxRounds}</span>
          ${session.isLocal ? '' : `<span class="pill">Room <b>${esc(session.code)}</b></span>`}
          <span class="pill buildpill" title="Version of the game this device is running">Build <b>${esc(String(window.SR_BUILD || '?'))}</b></span>
          <span class="pill" id="status" style="${offline ? 'color:#ff8a7a' : ''}">${esc(offline ? 'Reconnecting…' : session.status)}</span>
        </div>
        <div class="row"><button class="sr-btn sr-btn--secondary" id="rules">${ic('i-book')} Rules</button><button class="sr-btn sr-btn--secondary musicbtn" aria-label="Toggle music"><span aria-hidden="true">♪</span> <span class="ml">Music</span></button><button class="sr-btn sr-btn--secondary sfxbtn" aria-label="Toggle sound effects"><span aria-hidden="true">♫</span> <span class="ml">Effects</span></button><button class="sr-btn sr-btn--secondary" id="leave">Leave</button></div>
        ${verWarn()}
      </div>
      <div class="main">
        <div class="combos chips">${s.combos.map((c, i) => chipHTML(c, i, s, picking)).join('')}</div>
        <div class="sr-frame"><div class="boardwrap">${boardHTML(s, myTurn)}</div><div class="zoomctl"><button class="sr-btn sr-btn--secondary" data-zoom="in" aria-label="Zoom in">+</button><button class="sr-btn sr-btn--secondary" data-zoom="out" aria-label="Zoom out">−</button><button class="sr-btn sr-btn--secondary" data-zoom="reset" aria-label="Fit map">⤢</button></div></div>
        <div class="actionbar${s.phase === 'play' && aiSeat(s.cur) ? ' ai' : ''}" style="--c:${s.players[s.cur].color}">${actionBarHTML(s, myTurn)}</div>
      </div>
      <div class="side">
        ${s.players.map((_, i) => pcardHTML(s, i)).join('')}
        <div class="log" id="log">${s.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      </div>
    </div>`;
    const log = $('#log');
    log.scrollTop = log.scrollHeight;
    $('#rules').onclick = showRules;
    $('#leave').onclick = leaveGame;
    if (s.phase === 'over' && !ui.overShown) { ui.overShown = true; showResults(s); }
    const hovered = canHover && document.querySelector('[data-pick]:hover');
    if (hovered) showZoom(hovered); else hideZoom(true);
  }

  function leaveGame() {
    const s = session;
    const over = s.state && s.state.phase === 'over';
    const msg = over ? 'Return to the menu?'
      : s.isLocal ? 'Abandon this local game?'
      : s.isHost ? 'You are the host: leaving stops the room for everyone. You can resume later from the menu on this device. Leave now?'
      : 'Leave the game? You can rejoin from the menu with the same name.';
    modal(`<h2>Leave?</h2><p>${msg}</p>`, [
      { label: 'Stay' },
      { label: 'Leave', cls: 'primary', fn: () => { s.close(over); if (over) Net.forgetClient(); session = null; leaveToHome(); } },
    ]);
  }

  function showResults(s) {
    const order = s.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.coins - a.p.coins);
    const names = s.winners.map((i) => esc(s.players[i].name)).join(' &amp; ');
    modal(`<h2>${ic('i-trophy', 'color:#b58419')} ${names} ${s.winners.length > 1 ? 'tie' : 'wins'}!</h2>
      <table class="scores">${order.map(({ p, i }) => `<tr><td><img src="${tokenImg(i)}" alt="">${esc(p.name)}</td><td>${p.coins}</td></tr>`).join('')}</table>`,
      [{ label: 'Look at the board' }, { label: 'Main menu', cls: 'primary', fn: () => { session.close(true); Net.forgetClient(); session = null; leaveToHome(); } }]);
  }

  /* ================================================================ rules */
  /** every race and power, generated from the engine data so it can never drift from the rules */
  function referenceHTML() {
    const rows = (list, kind) => list.map((x) => `<li><b>${esc(x.name)}</b> <span class="muted">(${x.tokens} tokens)</span>: ${esc(x.desc)}</li>`).join('');
    return `<details class="ref"><summary>Races and powers reference</summary>
      <h3>Races</h3><ul class="reflist">${rows(SW.RACES)}</ul>
      <h3>Powers</h3><ul class="reflist">${rows(SW.POWERS)}</ul></details>`;
  }

  function showRules() {
    modal(`<h2>${ic('i-book')} How to play</h2>
      <ol class="rules">
        <li><b>Goal:</b> have the most ${coin} coins when the last round ends (10 rounds for 2–3 players, 9 for 4, 8 for 5).</li>
        <li><b>Pick a race:</b> on your first turn (and after a decline) take one of the six race + power cards. The first is free; each further card costs 1 ${coin} per card you skip, and those coins go on the skipped cards. Coins on a card are yours if you take it. Everyone starts with 5.</li>
        <li><b>Conquer:</b> spend tokens from your hand. A region costs <b>2 tokens</b>, +1 per token already there, +1 for a Mountain, +1 for a Lost Tribe ${ic('i-tribe')}. Your first conquest must be on the <b>map edge</b>; after that, regions must touch one you hold. You can't enter Water. You may attack your own declined regions to make room.</li>
        <li><b>Reinforcement die ${ic('i-die')}:</b> once per turn, as your <b>last</b> conquest, if you're short on tokens (but have at least 1) you may roll (0, 0, 0, 1, 2 or 3) to reduce the cost. Win or lose, your conquering then ends. (Berserk may roll before every conquest.)</li>
        <li><b>Defeated?</b> Lose a region and you discard 1 token there (Elves lose none); the rest are put back onto your other regions at the end of that player's turn.</li>
        <li><b>Your turn with a race already on the map:</b> choose <i>Conquer</i> and all but one token on each of your regions come back to your hand to attack with.</li>
        <li><b>Redeploy:</b> when you finish conquering, all but one token on each region come back to you. Place them all again wherever you like.</li>
        <li><b>Score:</b> at the end of your turn you collect 1 ${coin} per region, plus your race/power bonuses.</li>
        <li><b>Decline ${ic('i-moon')}:</b> instead of conquering, send your race into decline: one token stays on each region (still scoring 1 ${coin} each) and you pick a new race next turn. Only one declined race can exist at a time. (Stout: decline at the end of a normal turn, after scoring.)</li>
        <li><b>Mines & caverns:</b> some regions hold a mine ${ic('i-flag')}. Dwarves earn +1 ${coin} per mine they hold, even in decline. Caverns are used by the Underworld power.</li>
        <li><b>Ghouls:</b> a declined Ghoul army stays active. At the start of each turn you may rouse it to conquer first, using its own tokens; then take your normal turn.</li>
        <li><b>Special powers:</b> Dragon Master, Heroic, Fortified, Bivouacking, Diplomat and Sorcerers' bewitching appear as buttons in the action bar during your turn. Each is described on its card.</li>
      </ol>
      ${referenceHTML()}
      <p class="small">Controls: click a glowing region to conquer · in redeploy, click to add a token and right-click (long-press) to take one back.</p>
      <p class="small">An unofficial, simplified fan game with original names and artwork. If you like it, go buy Small World by Days of Wonder!</p>`, [{ label: 'Got it', cls: 'primary' }]);
  }

  /* ===================================================== card zoom preview ===
   * A floating enlarged copy of the hovered race card. It lives outside the card row and ignores
   * the pointer, so sweeping across the row stays instant and the preview just glides along. */
  const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  let zoomEl = null, zoomHideTimer = null;
  function showZoom(card) {
    if (!canHover || !card) return;
    clearTimeout(zoomHideTimer);
    if (!zoomEl) { zoomEl = document.createElement('div'); zoomEl.id = 'cardzoom'; zoomEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(zoomEl); }
    const idx = +card.dataset.pick, st = session && session.state;
    if (!st || !st.combos[idx]) return;
    zoomEl.innerHTML = comboHTML(st.combos[idx], idx, st, false).replace(' data-pick="' + idx + '"', '').replace(/ title="[^"]*"/, '');
    const r = card.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, gap = 10;
    // biggest scale (≤3.4×) that fits below the row; if the window is too short, use whichever side has more room
    const fit = (room) => Math.min(3.4, room / 200, (vw - 16) / 150);
    const kBelow = fit(vh - r.bottom - gap - 10), kAbove = fit(r.top - gap - 10);
    const above = kBelow < 2.2 && kAbove > kBelow;
    const k = Math.max(1.4, above ? kAbove : kBelow);
    const w = 150 * k, h = 200 * k;
    const left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2));
    const top = above ? Math.max(8, r.top - gap - h) : r.bottom + gap;
    const wasShown = zoomEl.classList.contains('show');
    if (!wasShown) { zoomEl.classList.add('snap'); }
    zoomEl.style.left = left.toFixed(1) + 'px';
    zoomEl.style.top = top.toFixed(1) + 'px';
    zoomEl.style.transform = `scale(${k.toFixed(3)})`;
    if (!wasShown) { void zoomEl.offsetWidth; zoomEl.classList.remove('snap'); zoomEl.classList.add('show'); }
  }
  function hideZoom(immediate) {
    clearTimeout(zoomHideTimer);
    const go = () => { if (zoomEl) { zoomEl.classList.remove('show'); } };
    if (immediate) go(); else zoomHideTimer = setTimeout(go, 70); // brief grace so crossing the gap between cards doesn't flicker
  }
  $app.addEventListener('mouseover', (e) => { const c = e.target.closest('[data-pick]'); if (c) showZoom(c); });
  $app.addEventListener('mouseout', (e) => { if (e.target.closest('[data-pick]') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-pick]'))) hideZoom(); });
  $app.addEventListener('focusin', (e) => { const c = e.target.closest('[data-pick]'); if (c) showZoom(c); });
  $app.addEventListener('focusout', () => hideZoom());
  window.addEventListener('scroll', () => hideZoom(true), { passive: true });
  window.addEventListener('resize', () => hideZoom(true));

  /* ============================================================ interaction */
  function onRegion(id, ev) {
    const s = session.state;
    if (!s || s.phase !== 'play' || s.cur !== session.me || session.isScreen) return;
    const me = session.me, p = s.players[me];
    sanitizeMode(s);
    if (s.step === 'conquer' && ui.mode === 'bewitch') {
      const bi = SW.bewitchInfo(s, me, id);
      if (!bi.ok) return toast(bi.reason);
      ui.mode = null; return session.act({ type: 'bewitch', region: id });
    }
    if (s.step === 'conquer' && ui.mode === 'dragon') {
      const di = SW.conquerInfo(s, me, id);
      if (!di.ok) return toast(di.reason);
      if (p.hand < 1) return toast('You need a token to ride with the Dragon.');
      ui.mode = null; return session.act({ type: 'conquer', region: id, dragon: true });
    }
    if (s.step === 'redeploy' && ['fort', 'hero', 'camp'].includes(ui.mode)) {
      if (!SW.activeRegions(s, me).includes(s.regions[id])) return;
      const m = ui.mode; if (m === 'fort') ui.mode = null;
      return session.act({ type: m, region: id });
    }
    if (s.step === 'conquer') {
      const info = SW.conquerInfo(s, me, id);
      if (!info.ok) return toast(info.reason);
      const canAfford = p.hand >= info.cost;
      const dieOn = ui.useDie && SW.hasPower(s, me, 'berserk') && SW.canRoll(s, me, info.cost);
      if (canAfford && !dieOn) return session.act({ type: 'conquer', region: id });
      if (canAfford && dieOn) return session.act({ type: 'conquer', region: id, roll: true });
      if (!SW.canRoll(s, me, info.cost) || p.hand + 3 < info.cost) return toast(p.hand < 1 ? 'You have no tokens left.' : `Not enough tokens (need ${info.cost}, have ${p.hand}).`);
      modal(`<h2>${ic('i-die')} Not enough tokens</h2><p>This region costs <b>${info.cost}</b> and you have <b>${p.hand}</b>.<br>Roll the reinforcement die (0, 0, 0, 1, 2 or 3) to try anyway? ${SW.hasPower(s, me, 'berserk') ? 'If the roll falls short, your conquering ends.' : 'This will be your <b>last conquest</b> this turn, whether the roll succeeds or not.'}</p>`, [
        { label: 'Cancel' },
        { label: 'Roll!', cls: 'primary', fn: () => session.act({ type: 'conquer', region: id, roll: true }) },
      ]);
    } else if (s.step === 'redeploy') {
      const r = s.regions[id];
      if (!SW.activeRegions(s, me).includes(r)) return;
      if (ev && ev.type === 'contextmenu') return session.act({ type: 'pickup', region: id });
      if (p.hand < 1) return toast('No tokens left to place. Right-click a region to take one back.', true);
      session.act({ type: 'place', region: id, count: ui.placeAll || (ev && ev.shiftKey) ? p.hand : 1 });
    }
  }

  // Long-press = right-click on touch screens
  let pressTimer = null, pressed = false;
  $app.addEventListener('touchstart', (e) => {
    const g = e.target.closest('[data-r]');
    if (!g) return;
    pressed = false;
    pressTimer = setTimeout(() => { pressed = true; onRegion(+g.dataset.r, { type: 'contextmenu' }); }, 550);
  }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach((t) => $app.addEventListener(t, () => clearTimeout(pressTimer), { passive: true }));

  $app.addEventListener('click', (e) => {
    if (pressed) { pressed = false; return; }
    if (!session || !session.state) return;
    const zb = e.target.closest('[data-zoom]');
    if (zb) { const sv = $app.querySelector('svg.board'); if (sv) { const r = sv.getBoundingClientRect(); const z = zb.dataset.zoom; if (z === 'reset') { view.k = 1; view.x = 0; view.y = 0; applyView(sv); } else zoomAt(sv, r.left + r.width / 2, r.top + r.height / 2, z === 'in' ? 1.5 : 1 / 1.5); } return; }
    if (dragged) { dragged = false; return; }
    const hex = e.target.closest('[data-r]');
    if (hex) return onRegion(+hex.dataset.r, e);
    const pc = e.target.closest('[data-pcard]');
    if (pc && !e.target.closest('button')) {          // tap a player's card to see their race and power again
      const st = session.state, q = st.players[+pc.dataset.pcard];
      const show = (c, label) => c ? `<p class="cardlabel">${label}</p><div class="cardmodal">${comboHTML({ race: c.race, power: c.power, coins: 0 }, 0, st, false).replace(' data-pick="0"', '').replace(/ title="[^"]*"/, '').replace(/<span class="sr-card__cost">[^<]*<\/span>/, '').replace(/<span class="sr-card__coins".*?<\/span><\/span>|<span class="sr-card__coins".*?<\/span>/, '')}</div>` : '';
      const html = show(q.active, `${esc(q.name)} — in play`) + show(q.ghoul, 'Ghouls (still active)') + show(q.spirit, 'Spirits') + show(q.declined, 'In decline');
      if (html) return modal(html, [{ label: 'Close' }]);
    }
    const pick = e.target.closest('[data-pick]');
    if (pick && !canHover) {          // touch: show the full card first, then confirm
      const st = session.state, idx = +pick.dataset.pick, ok = pick.classList.contains('pickable');
      return modal(`<div class="cardmodal">${comboHTML(st.combos[idx], idx, st, false)}</div>`,
        ok ? [{ label: 'Back' }, { label: 'Take this one', cls: 'primary', fn: () => session.act({ type: 'pick', index: idx }) }] : [{ label: 'Close' }]);
    }
    if (pick && pick.classList.contains('pickable')) return session.act({ type: 'pick', index: +pick.dataset.pick });
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const a = btn.dataset.act;
    if (a === 'toggleDie') { ui.useDie = !ui.useDie; return render(); }
    if (a.startsWith('mode:')) { const m = a.slice(5); ui.mode = ui.mode === m ? null : m; return render(); }
    if (a === 'truce') {
      const s = session.state;
      const rivals = s.players.map((q, j) => ({ q, j })).filter(({ j }) => j !== session.me);
      const ok = (j) => !s.stats.attacked.includes(j);
      modal(`<h2>${ic('p-diplomat')} Make peace</h2><p>Choose a rival you did not attack this turn. They cannot attack you until your next turn.</p><div class="row" id="truceList">${rivals.map(({ q, j }) => `<button class="sr-btn sr-btn--secondary" data-truce="${j}" ${ok(j) ? '' : 'disabled'}>${esc(q.name)}${ok(j) ? '' : ' (attacked)'}</button>`).join('')}</div>`, [{ label: 'Cancel' }]);
      const base = $modal.onclick;
      $modal.onclick = (e) => {
        const b = e.target.closest('[data-truce]');
        if (b && !b.disabled) { closeModal(); return session.act({ type: 'truce', target: +b.dataset.truce }); }
        base(e);
      };
      return;
    }
    if (a === 'togglePlace') { ui.placeAll = !ui.placeAll; return render(); }
    if (a === 'decline') {
      return modal(`<h2>${ic('i-moon')} Go into decline?</h2><p>One token stays on each of your regions (still scoring 1 ${coin} each turn) and your race stops conquering. Next turn you pick a fresh race.</p>`, [
        { label: 'Not yet' }, { label: 'Decline', cls: 'primary', fn: () => session.act({ type: 'decline' }) },
      ]);
    }
    if (a === 'doneConquest') {
      const s = session.state;
      if (s.stats.conquests === 0 && s.players[session.me].hand > 0) {
        return modal('<h2>No conquests yet</h2><p>You haven\'t conquered anything this turn. Finish anyway?</p>', [
          { label: 'Keep going' }, { label: 'Finish', cls: 'primary', fn: () => session.act({ type: 'doneConquest' }) },
        ]);
      }
    }
    session.act({ type: a });
  });
  $app.addEventListener('contextmenu', (e) => {
    const hex = e.target.closest('[data-r]');
    if (!hex || !session || !session.state) return;
    e.preventDefault();
    onRegion(+hex.dataset.r, e);
  });


  /* ---- map pan / zoom (pinch, drag, wheel, buttons): edits the SVG viewBox ---- */
  const view = { k: 1, x: 0, y: 0 };
  let dragged = false;
  function baseVB() { return session.state.vb; }
  function applyView(sv) {
    if (!sv || !session || !session.state) return;
    const [vx, vy, vw, vh] = baseVB();
    view.k = Math.min(5, Math.max(1, view.k));
    const w = vw / view.k, h = vh / view.k;
    view.x = Math.min(vw - w + vw * 0.1, Math.max(-vw * 0.1, view.x));
    view.y = Math.min(vh - h + vh * 0.1, Math.max(-vh * 0.1, view.y));
    sv.setAttribute('viewBox', `${vx + view.x} ${vy + view.y} ${w} ${h}`);
    sv.classList.toggle('zoomed', view.k > 1.01);
  }
  function zoomAt(sv, cx, cy, f) {
    const m = sv.getScreenCTM(); if (!m) return;
    const pt = sv.createSVGPoint(); pt.x = cx; pt.y = cy;
    const p = pt.matrixTransform(m.inverse());             // svg coords under the focus point
    const [vx, vy] = baseVB();
    const k0 = view.k; view.k = Math.min(5, Math.max(1, k0 * f));
    const r = k0 / view.k;                                  // keep p fixed on screen
    view.x = p.x - vx - (p.x - vx - view.x) * r; view.y = p.y - vy - (p.y - vy - view.y) * r;
    applyView(sv);
  }
  {
    const ptrs = new Map(); let last = null, startPt = null;
    const svgOf = (e) => e.target.closest && e.target.closest('svg.board');
    $app.addEventListener('pointerdown', (e) => {
      const sv = svgOf(e); if (!sv) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      startPt = { x: e.clientX, y: e.clientY }; last = null; dragged = false;
    });
    $app.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      const sv = $app.querySelector('svg.board'); if (!sv) return;
      const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (last) { zoomAt(sv, c.x, c.y, d / last.d); panBy(sv, c.x - last.c.x, c.y - last.c.y); }
        last = { d, c }; dragged = true; return;
      }
      if (ptrs.size === 1 && view.k > 1.01) {
        if (!dragged && Math.hypot(e.clientX - startPt.x, e.clientY - startPt.y) < 7) return;
        dragged = true; panBy(sv, e.clientX - prev.x, e.clientY - prev.y);
      }
    });
    const up = (e) => { ptrs.delete(e.pointerId); last = null; if (!ptrs.size) setTimeout(() => { dragged = false; }, 0); };
    $app.addEventListener('pointerup', up); $app.addEventListener('pointercancel', up);
    function panBy(sv, dx, dy) {
      const m = sv.getScreenCTM(); if (!m) return;
      view.x -= dx / m.a; view.y -= dy / m.d; applyView(sv);
    }
    $app.addEventListener('wheel', (e) => {
      const sv = svgOf(e); if (!sv) return;
      e.preventDefault(); zoomAt(sv, e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });
  }

  /* ================================================================ render */
  let shownScreen = '';
  /** a toggled-on power mode (Dragon, Bewitch, Fortress, Heroes, Encampments) must never outlive the turn, step or army it was
   *  switched on for, or the player's clicks would keep being sent as that action instead of placing tokens */
  function sanitizeMode(s) {
    const me = session.me, key = `${s.cur}|${s.step}|${s.army}|${s.round}`;
    if (key !== ui.key) { ui.key = key; ui.mode = null; }
    if (!ui.mode) return;
    const needs = { dragon: () => SW.hasPower(s, me, 'dragon'), bewitch: () => SW.hasRace(s, me, 'sorcerers'), fort: () => SW.hasPower(s, me, 'fortified'), hero: () => SW.hasPower(s, me, 'heroic'), camp: () => SW.hasPower(s, me, 'bivouacking') };
    const stepOf = { dragon: 'conquer', bewitch: 'conquer', fort: 'redeploy', hero: 'redeploy', camp: 'redeploy' };
    if (s.phase !== 'play' || s.cur !== me || s.step !== stepOf[ui.mode] || !(needs[ui.mode] && needs[ui.mode]())) ui.mode = null;
  }

  function render() {
    if (!session) return;
    const screen = session.state ? 'game' : 'lobby';
    if (screen !== shownScreen) { shownScreen = screen; window.scrollTo(0, 0); view.k = 1; view.x = 0; view.y = 0; }
    if (!session.state) return lobby();
    sanitizeMode(session.state);
    game(); applyView($app.querySelector('svg.board')); // any open dialog lives in #modal and is untouched by re-renders
  }

  home();
})();
