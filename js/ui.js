/* Small Realms – user interface. Renders the session's state; sends actions via session.act(). */
(function () {
  'use strict';
  const { TERRAIN, race, power } = SW;
  const $app = document.getElementById('app');
  const $toasts = document.getElementById('toasts');
  const $modal = document.getElementById('modal');

  let session = null;
  const ui = { placeAll: false, useDie: false, overShown: false };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);

  function toast(msg, info) {
    const el = document.createElement('div');
    el.className = 'toast' + (info ? ' info' : '');
    el.textContent = msg;
    $toasts.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function modal(html, buttons) {
    $modal.innerHTML = `<div class="box">${html}<div class="btns">${buttons.map((b, i) => `<button data-mb="${i}" class="${b.cls || ''}">${b.label}</button>`).join('')}</div></div>`;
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

  const joinLink = (code) => `${location.origin}${location.pathname}?room=${code}`;
  const savedName = () => localStorage.getItem('sr-name') || '';
  const rememberName = (n) => localStorage.setItem('sr-name', n);

  /* =================================================================== home */
  function home() {
    if (session) { session.close(false); session = null; }
    closeModal();
    const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
    const sh = Net.savedHost();
    const sc = Net.savedClient();
    $app.innerHTML = `
    <div class="screen">
      <div class="hero">
        <h1>🌍 Small Realms</h1>
        <p>A Smallworld-style conquest game for 2–5 friends. Free, no sign-up, runs right in your browser.</p>
        <p class="small">Unofficial fan project – not affiliated with the makers of Small World. Please support the original board game!</p>
      </div>
      <div class="card">
        <label class="small muted" for="nm">Your name</label>
        <input id="nm" maxlength="16" placeholder="e.g. Charlie" value="${esc(savedName())}">
      </div>
      ${sh && sh.state && sh.state.phase === 'play' ? `<div class="card"><h2>Game in progress</h2><p class="muted">You were hosting room <b>${esc(sh.code)}</b>. Friends can rejoin once you resume.</p><button class="primary" id="resumeHost">Resume hosting</button> <button class="ghost" id="dropHost">Discard</button></div>` : ''}
      ${sc && !room ? `<div class="card"><h2>Rejoin a game</h2><p class="muted">Room <b>${esc(sc.code)}</b> as <b>${esc(sc.name)}</b>.</p><button class="primary" id="rejoin">Rejoin</button> <button class="ghost" id="dropClient">Forget</button></div>` : ''}
      <div class="grid2">
        <div class="card">
          <h2>🏰 Host an online game</h2>
          <p class="muted small">You get a room code to share. Keep your tab open while playing.</p>
          <button class="primary big" id="host">Create room</button>
        </div>
        <div class="card">
          <h2>🔑 Join with a code</h2>
          <input id="code" maxlength="5" placeholder="ROOM" value="${esc(room)}" style="text-transform:uppercase;letter-spacing:.2em;margin-bottom:.5rem">
          <button class="primary big" id="join">Join game</button>
        </div>
      </div>
      <div class="card">
        <h2>🪑 Pass &amp; play on one device</h2>
        <div class="namefields" id="localNames">
          ${[0, 1, 2, 3, 4].map((i) => `<input maxlength="16" placeholder="Player ${i + 1}${i < 2 ? '' : ' (optional)'}">`).join('')}
        </div>
        <p><button id="local">Start local game</button></p>
      </div>
      <p class="row"><button class="ghost" id="rules">📖 How to play</button></p>
    </div>`;

    const getName = () => {
      const n = $('#nm').value.trim();
      if (!n) { toast('Enter your name first.'); $('#nm').focus(); return null; }
      rememberName(n);
      return n;
    };
    $('#host').onclick = () => { const n = getName(); if (n) start(Net.createHost(n)); };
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
    $('#rules').onclick = showRules;
    if (sh && $('#resumeHost')) {
      $('#resumeHost').onclick = () => start(Net.createHost(sh.seats[0].name, true));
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
  }

  /* ================================================================= lobby */
  function lobby() {
    const s = session;
    if (s.rejected) {
      $app.innerHTML = `<div class="screen"><div class="card"><h2>Couldn't join</h2><p>The host said no. See the message above.</p><button id="back" class="primary">Back</button></div></div>`;
      $('#back').onclick = () => { Net.forgetClient(); home(); };
      return;
    }
    const link = s.isHost ? joinLink(s.code) : '';
    $app.innerHTML = `
    <div class="screen">
      <div class="hero"><h1>🏰 Lobby</h1></div>
      <div class="card" style="text-align:center">
        <p class="muted">${s.isHost ? 'Share this code with your friends:' : 'Joining room'}</p>
        <div class="code">${esc(s.code)}</div>
        ${s.isHost ? `<p class="small muted">or send them the link:<br><span style="user-select:all;word-break:break-all">${esc(link)}</span></p><button id="copy">Copy link</button>` : ''}
        <p class="small muted" id="status">${esc(s.status)}</p>
      </div>
      <div class="card">
        <h2>Players (${s.seats.length}/5)</h2>
        ${s.seats.length ? s.seats.map((x, i) => `<div class="seat"><span class="dot" style="background:${SW.PLAYER_COLORS[i]}"></span><b>${esc(x.name)}</b>${i === 0 ? '<span class="tag">host</span>' : ''}${i === s.me ? '<span class="tag you">you</span>' : ''}${x.connected ? '' : '<span class="tag off">disconnected</span>'}</div>`).join('') : '<p class="muted">Connecting…</p>'}
      </div>
      <div class="row">
        ${s.isHost ? `<button class="primary big" id="go" ${s.seats.filter((x) => x.connected).length < 2 ? 'disabled' : ''}>Start game</button>` : '<span class="muted">Waiting for the host to start…</span>'}
        <button class="ghost" id="leave">Leave</button>
      </div>
    </div>`;
    if (s.isHost) {
      $('#go').onclick = () => s.start();
      $('#copy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Link copied!', true), () => toast('Select the link and copy it manually.')); };
    }
    $('#leave').onclick = () => { s.close(true); Net.forgetClient(); session = null; history.replaceState(null, '', location.pathname); home(); };
  }

  /* ================================================================== game */
  const stepWord = { pick: 'choosing a race', choose: 'deciding what to do', conquer: 'conquering', redeploy: 'redeploying troops' };

  function comboHTML(c, i, s, pickable) {
    const r = race(c.race), p = power(c.power);
    const afford = s.players[s.cur].coins >= i;
    return `<button class="combo ${pickable ? (afford ? 'pickable' : 'locked') : ''}" data-pick="${i}" tabindex="${pickable && afford ? 0 : -1}" title="${esc(r.name)}: ${esc(r.desc)}  |  ${esc(p.name)}: ${esc(p.desc)}">
      <span class="cost">${i ? `pay ${i}` : 'free'}</span>
      <span class="icons">${r.icon}${p.icon}</span>
      <span class="nm">${esc(p.name)} ${esc(r.name)}</span>
      <span class="ds">${esc(r.desc)}<br>${esc(p.desc)}</span>
      ${c.coins ? `<span class="coins">+${c.coins}🪙</span>` : ''}
      <span class="small muted">${SW.comboTokens(c)} tokens</span>
    </button>`;
  }

  function pcardHTML(s, i) {
    const p = s.players[i];
    const held = SW.heldRegions(s, i);
    const seat = session.seats[i];
    const you = !session.isLocal && i === session.me;
    const act = p.active;
    const onBoard = held.filter((r) => !r.declined).reduce((a, r) => a + r.tokens, 0);
    return `<div class="pcard ${i === s.cur && s.phase === 'play' ? 'cur' : ''}" style="--c:${p.color}">
      <div class="hd"><span>${esc(p.name)}</span>${you ? '<span class="tag you">you</span>' : ''}${seat && !seat.connected ? '<span class="tag off">offline</span>' : ''}<span class="coins">🪙 ${p.coins}</span></div>
      <div class="rw">${act ? `<b>${race(act.race).icon}${power(act.power).icon} ${esc(power(act.power).name)} ${esc(race(act.race).name)}</b> — ${onBoard} on map${p.hand ? `, ${p.hand} in hand` : ''}` : '<i>no active race</i>'}</div>
      ${p.declined ? `<div class="rw dec">💤 ${race(p.declined.race).icon} ${esc(race(p.declined.race).name)} in decline — ${held.filter((r) => r.declined).length} region(s)</div>` : ''}
    </div>`;
  }

  function boardHTML(s, myTurn) {
    const SZ = 42, W = Math.sqrt(3) * SZ, pad = 8;
    const vw = W * (s.w + 0.5) + pad * 2;
    const vh = SZ * 1.5 * (s.h - 1) + SZ * 2 + pad * 2;
    const me = session.me;
    const myP = s.players[me];
    const pts = (cx, cy, rad) => [0, 1, 2, 3, 4, 5].map((k) => { const a = Math.PI / 180 * (60 * k - 30); return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`; }).join(' ');
    let out = `<svg class="board" viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" role="img" aria-label="Game board">`;
    for (const r of s.regions) {
      const cx = pad + W * (r.col + 0.5 * (r.row & 1)) + W / 2;
      const cy = pad + SZ * 1.5 * r.row + SZ;
      const T = TERRAIN[r.terrain];
      let cls = 'hex', badge = '', tip = `${T.label}${r.magic ? ' · magic source' : ''}${r.border ? ' · map edge' : ''}`;
      if (r.tribe) tip += ' · lost tribe';
      if (r.owner !== null) {
        const o = s.players[r.owner];
        tip += ` — ${o.name}: ${r.tokens} ${r.declined ? 'declined ' : ''}token${r.tokens > 1 ? 's' : ''}`;
      }
      if (myTurn && s.step === 'conquer') {
        const info = SW.conquerInfo(s, me, r.id);
        if (info.ok) {
          const afford = myP.hand >= info.cost;
          const roll = SW.canRoll(s, me, info.cost) && (myP.hand + 3 >= info.cost);
          if (afford || roll) cls += afford ? ' afford' : ' roll';
          tip += ` — costs ${info.cost}${afford ? '' : roll ? ' (needs the die)' : ' (too expensive)'}`;
          badge = `<g class="cost"><rect x="${cx - 12}" y="${cy + 14}" width="24" height="16" rx="8"/><text x="${cx}" y="${cy + 22.5}">${info.cost}</text></g>`;
        }
      } else if (myTurn && s.step === 'redeploy' && r.owner === me && !r.declined) {
        cls += ' mine';
      }
      let tok = '';
      if (r.owner !== null) {
        const o = s.players[r.owner];
        const rc = r.declined ? o.declined : o.active;
        const ic = rc ? race(rc.race).icon : '•';
        tok = `<g class="tok ${r.declined ? 'dec' : ''}"><circle cx="${cx}" cy="${cy}" r="${SZ * 0.4}" fill="${o.color}" stroke="#fff" stroke-width="${r.declined ? 1 : 2}" ${r.declined ? 'stroke-dasharray="3 2"' : ''}/><text class="ic" x="${cx}" y="${cy - 1}">${ic}</text><text class="n" x="${cx + SZ * 0.34}" y="${cy + SZ * 0.3}">${r.tokens}</text></g>`;
      } else if (r.tribe) {
        tok = `<g class="tribe"><text x="${cx}" y="${cy}">👥</text></g>`;
      }
      out += `<g class="${cls}" data-r="${r.id}"><title>${esc(tip)}</title>
        <polygon points="${pts(cx, cy, SZ - 1.5)}" fill="${T.color}"/>
        <text class="ter" x="${cx - SZ * 0.5}" y="${cy - SZ * 0.55}">${T.icon}</text>
        ${r.magic ? `<text class="magic" x="${cx + SZ * 0.5}" y="${cy - SZ * 0.55}">✨</text>` : ''}
        ${tok}${badge}</g>`;
    }
    return out + '</svg>';
  }

  function actionBarHTML(s, myTurn) {
    const cur = s.players[s.cur];
    if (s.phase === 'over') return `<div class="msg"><b>Game over.</b></div>`;
    if (!myTurn) return `<div class="msg">Waiting for <b>${esc(cur.name)}</b> — ${stepWord[s.step] || ''}…</div>`;
    const me = session.me;
    const p = s.players[me];
    const who = session.isLocal ? `<b>${esc(p.name)}</b>, ` : '<b>Your turn.</b> ';
    const roll = s.lastRoll ? ` <span class="pill">🎲 rolled ${s.lastRoll.roll}${s.lastRoll.ok ? '' : ' — failed'}</span>` : '';
    switch (s.step) {
      case 'pick':
        return `<div class="msg">${who}Pick a race &amp; power from the row above. Skipping a pick costs 1 🪙 per slot (placed on the ones you skip). You have <b>${p.coins} 🪙</b>.</div>`;
      case 'choose': {
        const a = p.active;
        return `<div class="msg">${who}Keep conquering with your <b>${esc(race(a.race).name)}</b>, or send them into decline and take a new race next turn?</div>
          <button class="primary" data-act="startConquest">⚔️ Conquer</button>
          <button data-act="decline">💤 Go into decline</button>`;
      }
      case 'conquer': {
        const berserk = SW.hasPower(s, me, 'berserk');
        return `<div class="msg">${who}Click a highlighted region to conquer it. <span class="muted small">Green = affordable, orange = needs the die. The number is the token cost.</span>${roll}</div>
          <span class="hand">🪖 ${p.hand} in hand</span>
          ${berserk ? `<button data-act="toggleDie" class="${ui.useDie ? 'on' : ''}">😡 Berserk die: ${ui.useDie ? 'ON' : 'off'}</button>` : ''}
          <button class="primary" data-act="doneConquest">Done conquering →</button>`;
      }
      case 'redeploy': {
        const stout = SW.hasPower(s, me, 'stout');
        return `<div class="msg">${who}Redeploy: click your regions to add tokens (right-click removes one). All tokens must be placed.${roll}</div>
          <span class="hand">🪖 ${p.hand} to place</span>
          <button data-act="togglePlace" class="${ui.placeAll ? 'on' : ''}">Place: ${ui.placeAll ? 'all' : '1 at a time'}</button>
          ${stout ? '<button data-act="decline">🛡️ Decline now (Stout)</button>' : ''}
          <button class="primary" data-act="endTurn">End turn ✓</button>`;
      }
    }
    return '';
  }

  function game() {
    const s = session.state;
    const myTurn = s.phase === 'play' && s.cur === session.me;
    const p = s.players[s.cur];
    const picking = myTurn && s.step === 'pick';
    const offline = !session.isLocal && !session.isHost && session.connected === false;
    $app.innerHTML = `
    <div class="game">
      <div class="topbar">
        <div class="row"><span class="title">🌍 Small Realms</span>
          <span class="pill">Round ${Math.min(s.round, s.maxRounds)}/${s.maxRounds}</span>
          ${session.isLocal ? '' : `<span class="pill">Room <b>${esc(session.code)}</b></span>`}
          <span class="pill" id="status" style="${offline ? 'color:var(--bad)' : ''}">${esc(offline ? 'Reconnecting…' : session.status)}</span>
        </div>
        <div class="row"><button class="ghost" id="rules">📖 Rules</button><button class="ghost" id="leave">Leave</button></div>
      </div>
      <div class="main">
        <div class="combos">${s.combos.map((c, i) => comboHTML(c, i, s, picking)).join('')}</div>
        <div class="boardwrap">${boardHTML(s, myTurn)}</div>
        <div class="actionbar ${myTurn ? 'mycolor' : ''}" style="--c:${p.color}">${actionBarHTML(s, myTurn)}</div>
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
      { label: 'Leave', cls: 'primary', fn: () => { s.close(over); if (over) Net.forgetClient(); session = null; history.replaceState(null, '', location.pathname); home(); } },
    ]);
  }

  function showResults(s) {
    const order = s.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.coins - a.p.coins);
    const names = s.winners.map((i) => esc(s.players[i].name)).join(' &amp; ');
    modal(`<h2>🏆 ${names} ${s.winners.length > 1 ? 'tie' : 'wins'}!</h2>
      <table class="scores">${order.map(({ p }) => `<tr><td><span class="dot" style="background:${p.color}"></span> ${esc(p.name)}</td><td>${p.coins} 🪙</td></tr>`).join('')}</table>`,
      [{ label: 'Look at the board' }, { label: 'Main menu', cls: 'primary', fn: () => { session.close(true); Net.forgetClient(); session = null; history.replaceState(null, '', location.pathname); home(); } }]);
  }

  /* ================================================================ rules */
  function showRules() {
    modal(`<h2>📖 How to play</h2>
      <ol class="rules">
        <li><b>Goal:</b> have the most 🪙 coins when the last round ends (10 rounds for 2 players, down to 7 for 5).</li>
        <li><b>Pick a race:</b> on your first turn (and after a decline) take one of the six race + power combos. The first is free; each further slot costs 1 🪙 per slot you skip, and those coins go on the skipped combos. Coins on a combo are yours if you take it. Everyone starts with 5 🪙.</li>
        <li><b>Conquer:</b> spend tokens from your hand. A region costs <b>2 tokens</b>, +1 per token already there, +1 for a Mountain, +1 for a Lost Tribe 👥. Your first conquest must be on the <b>map edge</b>; after that, regions must touch one you hold. You can't enter Water.</li>
        <li><b>Reinforcement die 🎲:</b> if you're short on tokens for a region, you may roll (0, 0, 0, 1, 2 or 3) to reduce its cost. If it still isn't enough your conquering ends.</li>
        <li><b>Defeated?</b> Lose a region and you discard 1 token there; the rest return to your hand to redeploy on <i>your</i> next turn.</li>
        <li><b>Redeploy:</b> when you finish conquering, all but one token on each region come back to you. Place them all again wherever you like.</li>
        <li><b>Score:</b> at the end of your turn you collect 1 🪙 per region, plus your race/power bonuses.</li>
        <li><b>Decline:</b> instead of conquering, send your race into decline: one token stays on each region (still scoring 1 🪙 each) and you pick a new race next turn. Only one declined race can exist at a time.</li>
      </ol>
      <p class="muted small">Controls: click a glowing region to conquer · in redeploy, click to add a token and right-click (long-press) to take one back.</p>
      <p class="muted small">This is an unofficial, simplified fan game with original names and emoji art. If you like it, go buy Small World by Days of Wonder!</p>`, [{ label: 'Got it', cls: 'primary' }]);
  }

  /* ============================================================ interaction */
  function onRegion(id, ev) {
    const s = session.state;
    if (!s || s.phase !== 'play' || s.cur !== session.me) return;
    const me = session.me, p = s.players[me];
    if (s.step === 'conquer') {
      const info = SW.conquerInfo(s, me, id);
      if (!info.ok) return toast(info.reason);
      const canAfford = p.hand >= info.cost;
      if (canAfford && !ui.useDie) return session.act({ type: 'conquer', region: id });
      if (canAfford && ui.useDie) return session.act({ type: 'conquer', region: id, roll: true });
      if (!SW.canRoll(s, me, info.cost) || p.hand + 3 < info.cost) return toast(p.hand < 1 ? 'You have no tokens left.' : `Not enough tokens (need ${info.cost}, have ${p.hand}).`);
      modal(`<h2>🎲 Not enough tokens</h2><p>This region costs <b>${info.cost}</b> and you have <b>${p.hand}</b>.<br>Roll the reinforcement die (0, 0, 0, 1, 2 or 3) to try anyway? If the roll falls short, your conquering ends.</p>`, [
        { label: 'Cancel' },
        { label: '🎲 Roll!', cls: 'primary', fn: () => session.act({ type: 'conquer', region: id, roll: true }) },
      ]);
    } else if (s.step === 'redeploy') {
      const r = s.regions[id];
      if (r.owner !== me || r.declined) return;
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
    const hex = e.target.closest('[data-r]');
    if (hex) return onRegion(+hex.dataset.r, e);
    const pick = e.target.closest('[data-pick]');
    if (pick && pick.classList.contains('pickable')) return session.act({ type: 'pick', index: +pick.dataset.pick });
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const a = btn.dataset.act;
    if (a === 'toggleDie') { ui.useDie = !ui.useDie; return render(); }
    if (a === 'togglePlace') { ui.placeAll = !ui.placeAll; return render(); }
    if (a === 'decline') {
      return modal('<h2>💤 Go into decline?</h2><p>One token stays on each of your regions (still scoring 1 🪙 each turn) and your race stops conquering. Next turn you pick a fresh race.</p>', [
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

  /* ================================================================ render */
  function render() {
    if (!session) return;
    if (!session.state) return lobby();
    game(); // any open dialog lives in #modal and is untouched by re-renders
  }

  home();
})();
