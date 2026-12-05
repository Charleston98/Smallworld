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
  const ui = { placeAll: false, useDie: false, overShown: false };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const ic = (id, extra) => `<svg class="sr-icon" aria-hidden="true"${extra ? ` style="${extra}"` : ''}><use href="#${id}"/></svg>`;
  const coin = '<svg class="sr-icon coin" aria-hidden="true"><use href="#mk-coin"/></svg>';
  // full-colour art: stable male/female portrait per (race, key); wax-seal power emblems
  const hash = (str) => { let h = 7; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const portraitId = (raceId, key) => `pr-${raceId}${hash(raceId + key) % 2 ? '-f' : ''}`;
  const portrait = (raceId, key, cls) => `<svg class="sr-icon pr ${cls || ''}" aria-hidden="true"><use href="#${portraitId(raceId, key)}"/></svg>`;
  const seal = (powerId, cls) => `<svg class="sr-icon pw ${cls || ''}" aria-hidden="true"><use href="#pw-${powerId}"/></svg>`;
  const tokenImg = (i, declined) => `${ART}token-p${i + 1}${declined ? '-declined' : ''}.svg`;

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

  const joinLink = (code) => `${location.origin}${location.pathname}?room=${code}`;
  const savedName = () => localStorage.getItem('sr-name') || '';
  const rememberName = (n) => localStorage.setItem('sr-name', n);
  const leaveToHome = () => { history.replaceState(null, '', location.pathname); home(); };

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
        <img src="${ART}logo-stacked-dark.svg" alt="Small Realms">
        <div class="cast" aria-hidden="true">${SW.RACES.slice().sort(() => Math.random() - 0.5).slice(0, 6).map((r) => portrait(r.id, Math.random())).join('')}</div>
        <p>A Smallworld-style conquest game for 2–5 friends. Free, no sign-up, runs right in your browser.</p>
        <p class="small muted">Unofficial fan project – not affiliated with the makers of Small World. Please support the original board game!</p>
      </div>
      <div class="sr-panel">
        <label class="small" for="nm"><b>Your name</b></label>
        <input id="nm" maxlength="16" placeholder="e.g. Charlie" value="${esc(savedName())}">
      </div>
      ${sh && sh.state && sh.state.phase === 'play' ? `<div class="sr-panel"><h2>Game in progress</h2><p>You were hosting room <b>${esc(sh.code)}</b>. Friends can rejoin once you resume.</p><button class="sr-btn" id="resumeHost">Resume hosting</button> <button class="sr-btn link" id="dropHost">Discard</button></div>` : ''}
      ${sc && !room ? `<div class="sr-panel"><h2>Rejoin a game</h2><p>Room <b>${esc(sc.code)}</b> as <b>${esc(sc.name)}</b>.</p><button class="sr-btn" id="rejoin">Rejoin</button> <button class="sr-btn link" id="dropClient">Forget</button></div>` : ''}
      <div class="grid2">
        <div class="sr-panel">
          <h2>${ic('i-flag')} Host an online game</h2>
          <p class="small">You get a room code to share. Keep your tab open while playing.</p>
          <button class="sr-btn big" id="host">Create room</button>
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
      <p class="row"><button class="sr-btn sr-btn--secondary" id="rules">${ic('i-book')} How to play</button></p>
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
      $app.innerHTML = `<div class="screen"><div class="sr-panel"><h2>Couldn't join</h2><p>The host said no. See the message above.</p><button id="back" class="sr-btn">Back</button></div></div>`;
      $('#back').onclick = () => { Net.forgetClient(); home(); };
      return;
    }
    const link = s.isHost ? joinLink(s.code) : '';
    $app.innerHTML = `
    <div class="screen">
      <div class="hero"><img src="${ART}logo-horizontal-dark.svg" alt="Small Realms" style="width:min(380px,85vw)"></div>
      <div class="sr-panel" style="text-align:center">
        <p>${s.isHost ? 'Share this code with your friends:' : 'Joining room'}</p>
        <div class="code">${esc(s.code)}</div>
        ${s.isHost ? `<p class="small">or send them the link:<br><span style="user-select:all;word-break:break-all">${esc(link)}</span></p><button class="sr-btn sr-btn--secondary" id="copy">Copy link</button>` : ''}
        <p class="small muted" id="status">${esc(s.status)}</p>
      </div>
      <div class="sr-panel">
        <h2>Players (${s.seats.length}/5)</h2>
        ${s.seats.length ? s.seats.map((x, i) => `<div class="seat"><img src="${tokenImg(i)}" alt=""><b>${esc(x.name)}</b>${i === 0 ? '<span class="tag">host</span>' : ''}${i === s.me ? '<span class="tag you">you</span>' : ''}${x.connected ? '' : '<span class="tag off">disconnected</span>'}</div>`).join('') : '<p>Connecting…</p>'}
      </div>
      <div class="row">
        ${s.isHost ? `<button class="sr-btn big" id="go" ${s.seats.filter((x) => x.connected).length < 2 ? 'disabled' : ''}>${ic('i-swords')} Start game</button>` : '<span class="muted">Waiting for the host to start…</span>'}
        <button class="sr-btn sr-btn--secondary" id="leave">Leave</button>
      </div>
    </div>`;
    if (s.isHost) {
      $('#go').onclick = () => s.start();
      $('#copy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Link copied!', true), () => toast('Select the link and copy it manually.')); };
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
      <span class="sr-card__title">${esc(p.name)} ${esc(r.name)}</span>
      <svg class="sr-card__power" aria-hidden="true"><use href="#pw-${c.power}"/></svg>
      <span class="sr-card__desc">${esc(r.desc)}<br><i>${esc(p.desc)}</i></span>
      <span class="sr-card__count" title="Tokens">${SW.comboTokens(c)}</span>
      <span class="sr-card__cost">${i ? `Pay ${i}` : 'Free'}</span>
      <span class="sr-card__coins" title="${c.coins} coin${c.coins === 1 ? '' : 's'} on this card">${Array(n).fill('<svg aria-hidden="true"><use href="#mk-coin"/></svg>').join('')}${c.coins > 4 ? `<span class="more">+${c.coins - 4}</span>` : ''}</span>
    </button>`;
  }

  function pcardHTML(s, i) {
    const p = s.players[i];
    const held = SW.heldRegions(s, i);
    const seat = session.seats[i];
    const you = !session.isLocal && i === session.me;
    const act = p.active;
    const onBoard = held.filter((r) => !r.declined).reduce((a, r) => a + r.tokens, 0);
    return `<div class="pcard ${i === s.cur && s.phase === 'play' ? 'cur' : ''}">
      <img class="ptok" src="${tokenImg(i)}" alt="">
      <div class="bd">
        <div class="hd"><span>${esc(p.name)}</span>${you ? '<span class="tag you">you</span>' : ''}${seat && !seat.connected ? '<span class="tag off">offline</span>' : ''}<span class="coins">${coin} ${p.coins}</span></div>
        <div class="rw">${act ? `${portrait(act.race, p.name)}${seal(act.power)}<span class="rt"><b>${esc(power(act.power).name)} ${esc(race(act.race).name)}</b><br>${onBoard} on map${p.hand ? `, ${p.hand} in hand` : ''}</span>` : '<i>no active race</i>'}</div>
        ${p.declined ? `<div class="rw dec">${portrait(p.declined.race, p.name, 'ghost')} ${esc(race(p.declined.race).name)} in decline · ${held.filter((r) => r.declined).length} region(s)</div>` : ''}
      </div>
    </div>`;
  }

  function boardHTML(s, myTurn) {
    const SZ = 42, W = Math.sqrt(3) * SZ, pad = 8;
    const vw = W * (s.w + 0.5) + pad * 2;
    const vh = SZ * 1.5 * (s.h - 1) + SZ * 2 + pad * 2;
    const me = session.me;
    const myP = s.players[me];
    const pts = (cx, cy, rad) => [0, 1, 2, 3, 4, 5].map((k) => { const a = Math.PI / 180 * (60 * k - 30); return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`; }).join(' ');
    const tw = 40, th = 45;
    let out = `<svg class="board" viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" role="img" aria-label="Game board"><defs>`;
    for (const t in TERRAIN) out += `<pattern id="tex-${t}" patternUnits="userSpaceOnUse" width="64" height="64"><image href="${ART}tex-${t}.svg" width="64" height="64"/></pattern>`;
    out += '</defs>';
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
          badge = `<g class="cost"><circle cx="${cx}" cy="${cy + 29}" r="9"/><text x="${cx}" y="${cy + 29.5}">${info.cost}</text></g>`;
        }
      } else if (myTurn && s.step === 'redeploy' && r.owner === me && !r.declined) {
        cls += ' mine';
      }
      let tok = '';
      if (r.owner !== null) {
        const o = s.players[r.owner];
        const rc = r.declined ? o.declined : o.active;
        const x0 = cx - tw / 2, y0 = cy - th * 0.6;
        tok = `<g class="tok"><image href="${tokenImg(r.owner, r.declined)}" x="${x0}" y="${y0}" width="${tw}" height="${th}"/>
          <use href="#${rc ? 'r-' + rc.race + '-sm' : 'i-helm'}" x="${(x0 + tw * 0.281).toFixed(1)}" y="${(y0 + th * 0.244).toFixed(1)}" width="${(tw * 0.438).toFixed(1)}" height="${(th * 0.39).toFixed(1)}" style="color:#2b1d12"/>
          <text class="n" x="${(x0 + tw * 52 / 64).toFixed(1)}" y="${(y0 + th * 60 / 72 + 0.5).toFixed(1)}">${r.tokens}</text></g>`;
      } else if (r.tribe) {
        tok = `<use class="tribe" href="#mk-tribe" x="${cx - 15}" y="${cy - 18}" width="30" height="30"/>`;
      }
      out += `<g class="${cls}" data-r="${r.id}"><title>${esc(tip)}</title>
        <polygon points="${pts(cx, cy, SZ - 1.5)}" fill="url(#tex-${r.terrain})"/>
        <use class="ter" href="#tc-${r.terrain}" x="${cx - SZ * 0.86}" y="${cy - 9}" width="18" height="18"/>
        ${r.magic ? `<use class="mag" href="#mk-magic" x="${cx + SZ * 0.86 - 18}" y="${cy - 9}" width="18" height="18"/>` : ''}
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
    const who = session.isLocal ? `<b>${esc(p.name)}</b> — ` : '<b>Your turn.</b> ';
    const roll = s.lastRoll ? ` <span class="pill">${ic('i-die')} rolled ${s.lastRoll.roll}${s.lastRoll.ok ? '' : ' — failed'}</span>` : '';
    switch (s.step) {
      case 'pick':
        return `<div class="msg">${who}Pick a race &amp; power from the cards above. Skipping a card costs 1 ${coin} per slot (placed on the cards you skip). You have <b>${p.coins}</b> ${coin}.</div>`;
      case 'choose': {
        const a = p.active;
        return `<div class="msg">${who}Keep conquering with your <b>${esc(race(a.race).name)}</b>, or send them into decline and take a new race next turn?</div>
          <button class="sr-btn" data-act="startConquest">${ic('i-swords')} Conquer</button>
          <button class="sr-btn sr-btn--secondary" data-act="decline">${ic('i-moon')} Go into decline</button>`;
      }
      case 'conquer': {
        const berserk = SW.hasPower(s, me, 'berserk');
        return `<div class="msg">${who}Click a highlighted region to conquer it. <span class="muted small">Green = affordable, dashed orange = needs the die. The number is the token cost.</span>${roll}</div>
          <span class="hand">${ic('i-helm')} ${p.hand} in hand</span>
          ${berserk ? `<button data-act="toggleDie" class="sr-btn sr-btn--secondary ${ui.useDie ? 'on' : ''}">${ic('p-berserk')} Berserk die: ${ui.useDie ? 'ON' : 'off'}</button>` : ''}
          <button class="sr-btn" data-act="doneConquest">Done conquering</button>`;
      }
      case 'redeploy': {
        const stout = SW.hasPower(s, me, 'stout');
        return `<div class="msg">${who}Redeploy: click your regions to add tokens (right-click or long-press removes one). All tokens must be placed.${roll}</div>
          <span class="hand">${ic('i-helm')} ${p.hand} to place</span>
          <button data-act="togglePlace" class="sr-btn sr-btn--secondary ${ui.placeAll ? 'on' : ''}">Place: ${ui.placeAll ? 'all' : '1 at a time'}</button>
          ${stout ? `<button class="sr-btn sr-btn--secondary" data-act="decline">${ic('p-stout')} Decline now</button>` : ''}
          <button class="sr-btn" data-act="endTurn">${ic('i-flag')} End turn</button>`;
      }
    }
    return '';
  }

  function game() {
    const s = session.state;
    const myTurn = s.phase === 'play' && s.cur === session.me;
    const picking = myTurn && s.step === 'pick';
    const offline = !session.isLocal && !session.isHost && session.connected === false;
    $app.innerHTML = `
    <div class="game">
      <div class="topbar">
        <div class="row"><img class="logo" src="${ART}logo-horizontal-dark.svg" alt="Small Realms">
          <span class="pill">Round <b>${Math.min(s.round, s.maxRounds)}</b>/${s.maxRounds}</span>
          ${session.isLocal ? '' : `<span class="pill">Room <b>${esc(session.code)}</b></span>`}
          <span class="pill" id="status" style="${offline ? 'color:#ff8a7a' : ''}">${esc(offline ? 'Reconnecting…' : session.status)}</span>
        </div>
        <div class="row"><button class="sr-btn sr-btn--secondary" id="rules">${ic('i-book')} Rules</button><button class="sr-btn sr-btn--secondary" id="leave">Leave</button></div>
      </div>
      <div class="main">
        <div class="combos">${s.combos.map((c, i) => comboHTML(c, i, s, picking)).join('')}</div>
        <div class="sr-frame"><div class="boardwrap">${boardHTML(s, myTurn)}</div></div>
        <div class="actionbar" style="--c:${s.players[s.cur].color}">${actionBarHTML(s, myTurn)}</div>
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
  function showRules() {
    modal(`<h2>${ic('i-book')} How to play</h2>
      <ol class="rules">
        <li><b>Goal:</b> have the most ${coin} coins when the last round ends (10 rounds for 2 players, down to 7 for 5).</li>
        <li><b>Pick a race:</b> on your first turn (and after a decline) take one of the six race + power cards. The first is free; each further card costs 1 ${coin} per card you skip, and those coins go on the skipped cards. Coins on a card are yours if you take it. Everyone starts with 5.</li>
        <li><b>Conquer:</b> spend tokens from your hand. A region costs <b>2 tokens</b>, +1 per token already there, +1 for a Mountain, +1 for a Lost Tribe ${ic('i-tribe')}. Your first conquest must be on the <b>map edge</b>; after that, regions must touch one you hold. You can't enter Water.</li>
        <li><b>Reinforcement die ${ic('i-die')}:</b> if you're short on tokens for a region, you may roll (0, 0, 0, 1, 2 or 3) to reduce its cost. If it still isn't enough your conquering ends.</li>
        <li><b>Defeated?</b> Lose a region and you discard 1 token there; the rest return to your hand to redeploy on <i>your</i> next turn.</li>
        <li><b>Redeploy:</b> when you finish conquering, all but one token on each region come back to you. Place them all again wherever you like.</li>
        <li><b>Score:</b> at the end of your turn you collect 1 ${coin} per region, plus your race/power bonuses.</li>
        <li><b>Decline ${ic('i-moon')}:</b> instead of conquering, send your race into decline: one token stays on each region (still scoring 1 ${coin} each) and you pick a new race next turn. Only one declined race can exist at a time.</li>
      </ol>
      <p class="small">Controls: click a glowing region to conquer · in redeploy, click to add a token and right-click (long-press) to take one back.</p>
      <p class="small">An unofficial, simplified fan game with original names and artwork. If you like it, go buy Small World by Days of Wonder!</p>`, [{ label: 'Got it', cls: 'primary' }]);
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
      modal(`<h2>${ic('i-die')} Not enough tokens</h2><p>This region costs <b>${info.cost}</b> and you have <b>${p.hand}</b>.<br>Roll the reinforcement die (0, 0, 0, 1, 2 or 3) to try anyway? If the roll falls short, your conquering ends.</p>`, [
        { label: 'Cancel' },
        { label: 'Roll!', cls: 'primary', fn: () => session.act({ type: 'conquer', region: id, roll: true }) },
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

  /* ================================================================ render */
  function render() {
    if (!session) return;
    if (!session.state) return lobby();
    game(); // any open dialog lives in #modal and is untouched by re-renders
  }

  home();
})();
