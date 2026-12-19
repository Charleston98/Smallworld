/* Small Realms – sessions.
 * Three kinds of session share one interface so the UI doesn't care:
 *   local  – pass-and-play on one device
 *   host   – owns the authoritative game state, friends connect to it (WebRTC via PeerJS)
 *   client – connects to a host; sends actions, renders the state it is sent
 * Interface: { state, seats, me, isHost, isLocal, status, act(a), onUpdate, onError, onStatus, close() } */
(function (root) {
  'use strict';
  const SW = root.SW;
  const CFG = root.SW_CONFIG || {};
  const PREFIX = 'smallrealms-';
  const BUILD = String(window.SR_BUILD || '');
  const LS_HOST = 'sr-host';
  const LS_CLIENT = 'sr-client';

  const mkCode = () => {
    const a = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    let c = '';
    for (let i = 0; i < 5; i++) c += a[Math.floor(Math.random() * a.length)];
    return c;
  };
  const mkSecret = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const peerOpts = () => Object.assign({ debug: 1 }, CFG.peerOptions || {});
  const readLS = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const noop = () => {};


  /* ---------------------------------------------------- computer players
   * Seats flagged `ai` are played by SWAI. After every state change the owner of the game
   * (local device or host) calls pump(); it plays one AI action after a short pause, then
   * re-arms itself, so a whole AI turn plays out step by step where everyone can watch. */
  function makePump(S, afterAction) {
    let timer = null;
    const stop = () => { clearTimeout(timer); timer = null; };
    function pump() {
      if (timer || !S.state || S.state.phase !== 'play' || S.__closed) return;
      const seat = S.seats[S.state.cur];
      if (!seat || !seat.ai || !root.SWAI) return;
      const step = S.state.step;
      const delay = step === 'pick' ? 1000 : step === 'redeploy' ? 300 : step === 'conquer' ? 650 : 600;
      timer = setTimeout(() => {
        timer = null;
        const s = S.state;
        if (!s || s.phase !== 'play' || S.__closed) return;
        const pi = s.cur, st = S.seats[pi];
        if (!st || !st.ai) return;
        const a = root.SWAI.decide(s, pi, st.level || 'normal');
        const r = a && SW.apply(s, pi, a);
        if (!r || !r.ok) { // should never happen; don't freeze the game
          const fix = SW.apply(s, pi, s.step === 'redeploy' ? { type: 'endTurn' } : s.step === 'conquer' ? { type: 'doneConquest' } : { type: 'pick', index: 0 });
          if (!fix.ok) return;
        }
        afterAction();
      }, delay);
    }
    return { pump, stop };
  }
  const AI_NAMES = () => (root.SWAI ? root.SWAI.NAMES : ['Mordred', 'Isolde', 'Bran', 'Gwen']);
  function uniqueAiName(seats) {
    const names = AI_NAMES().filter((x) => !seats.some((s) => s.name.toLowerCase() === x.toLowerCase()));
    const base = names.length ? names[Math.floor(Math.random() * names.length)] : 'Bot';
    let n = base, k = 2;
    while (seats.some((s) => s.name.toLowerCase() === n.toLowerCase())) n = base + ' ' + k++;
    return n;
  }

  /* ------------------------------------------------------------- local */
  // opts.ai: array of booleans (which names are computers), opts.level: 'easy' | 'normal' | 'hard'
  function createLocal(names, opts) {
    opts = opts || {};
    const S = {
      isLocal: true, isHost: true, status: 'Pass & play', state: SW.newGame(names),
      seats: names.map((name, i) => ({ name, connected: true, ai: !!(opts.ai && opts.ai[i]), level: opts.level || 'normal' })),
      onUpdate: noop, onError: noop, onStatus: noop,
      // the screen shows whoever is a human: the current player, or the first human while a computer plays
      get me() {
        const c = S.state.cur;
        if (!S.seats[c].ai) return c;
        const h = S.seats.findIndex((x) => !x.ai);
        return h < 0 ? c : h;
      },
      act(a) {
        const cur = S.state.cur;
        if (S.seats[cur].ai) return { ok: false, error: "It's the computer's turn." };
        const r = SW.apply(S.state, cur, a);
        if (!r.ok) S.onError(r.error);
        S.onUpdate(); P.pump();
        return r;
      },
      close() { S.__closed = true; P.stop(); },
    };
    const P = makePump(S, () => { S.onUpdate(); P.pump(); });
    S.kick = () => P.pump();
    return S;
  }

  /* -------------------------------------------------------------- host */
  // opts.screen: the host's device is the big screen (TV): it shows the board and is not a player
  function createHost(name, resume, opts) {
    const saved = resume ? readLS(LS_HOST) : null;
    const isScreen = saved ? !!saved.screen : !!(opts && opts.screen);
    const S = {
      isHost: true, isLocal: false, isScreen, status: 'Connecting…', build: BUILD,
      // names of connected players whose browser runs a different version than the host's
      staleNames() { return S.seats.filter((x) => x.build !== undefined && x.connected && !x.ai && x.build !== BUILD).map((x) => x.name); },
      // on the big screen "me" follows whoever's turn it is, so the board shows their view (the screen itself can't act)
      get me() { return isScreen ? (S.state ? S.state.cur : 0) : 0; },
      code: saved ? saved.code : mkCode(),
      state: saved ? saved.state : null,
      seats: saved
        ? saved.seats.map((x, i) => ({ name: x.name, secret: x.secret, ai: !!x.ai, level: x.level, screen: !!x.screen, connected: (i === 0 && !isScreen) || !!x.ai }))
        : [isScreen ? { name: 'Big screen', secret: mkSecret(), screen: true, connected: true } : { name, secret: mkSecret(), connected: true }],
      onUpdate: noop, onError: noop, onStatus: noop,
    };
    const conns = new Map(); // seat index -> DataConnection
    let peer = null, tries = 0, closed = false;

    const setStatus = (m) => { S.status = m; S.onStatus(m); };
    const MAX = isScreen ? 6 : 5; // (the screen takes a seat in the lobby but is not a player)
    const pub = () => S.seats.map((x) => ({ name: x.name, connected: x.connected, ai: !!x.ai, level: x.level, screen: !!x.screen }));
    const persist = () => {
      try {
        localStorage.setItem(LS_HOST, JSON.stringify({
          code: S.code, screen: isScreen, state: S.state, seats: S.seats.map((x) => ({ name: x.name, secret: x.secret, ai: !!x.ai, level: x.level, screen: !!x.screen })),
        }));
      } catch (e) { /* storage full / disabled */ }
    };
    function broadcast() {
      const msg = S.state ? { t: 'state', s: S.state, seats: pub(), scr: isScreen, b: BUILD } : { t: 'lobby', seats: pub(), scr: isScreen, b: BUILD };
      conns.forEach((c) => { if (c.open) c.send(msg); });
      persist();
      S.onUpdate();
      P.pump();
    }
    const P = makePump(S, () => broadcast());

    function open() {
      if (closed) return;
      peer = new Peer(PREFIX + S.code, peerOpts());
      peer.on('open', () => { setStatus('Room open'); S.onUpdate(); });
      peer.on('connection', handleConn);
      peer.on('disconnected', () => { setStatus('Lost the signalling server, reconnecting…'); try { peer.reconnect(); } catch (e) { /* ignore */ } });
      peer.on('error', (e) => {
        if (closed) return;
        if (e.type === 'unavailable-id') {
          try { peer.destroy(); } catch (x) { /* ignore */ }
          if (resume && tries++ < 15) {
            setStatus('Waiting for the old session to release this room…');
            setTimeout(open, 3000);
          } else {
            S.code = mkCode(); persist(); open();
          }
        } else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed') {
          setStatus('Network problem (' + e.type + '). Retrying…');
        } else if (e.type !== 'peer-unavailable') {
          setStatus('Error: ' + e.type);
        }
      });
    }

    function reject(conn, msg) {
      try { conn.send({ t: 'reject', msg }); } catch (e) { /* ignore */ }
      setTimeout(() => { try { conn.close(); } catch (e) { /* ignore */ } }, 300);
    }

    function onHello(conn, m) {
      let name = String(m.name || 'Player').trim().slice(0, 16) || 'Player';
      const secret = String(m.secret || '');
      let idx = secret ? S.seats.findIndex((x) => x.secret === secret) : -1;
      if (idx < 0) {
        if (S.state) { // game running: only a returning player may take their old seat
          idx = S.seats.findIndex((x, i) => (isScreen || i > 0) && !x.screen && !x.connected && x.name.toLowerCase() === name.toLowerCase());
          if (idx < 0) return reject(conn, 'This game has already started. To rejoin, use exactly the name you played with.');
          S.seats[idx].secret = secret;
        } else {
          if (S.seats.length >= MAX) return reject(conn, 'This room is full (5 players max).');
          let n = name, k = 2;
          while (S.seats.some((x) => x.name.toLowerCase() === n.toLowerCase())) n = name + ' ' + k++;
          idx = S.seats.push({ name: n, secret, connected: true }) - 1;
        }
      }
      const old = conns.get(idx);
      if (old && old !== conn) { old.__replaced = true; try { old.close(); } catch (e) { /* ignore */ } }
      conns.set(idx, conn);
      conn.__seat = idx;
      S.seats[idx].connected = true;
      S.seats[idx].build = String(m.b || ''); // which version of the game this player's browser runs ('' = an older one that doesn't say)
      conn.send({ t: 'welcome', you: idx, code: S.code });
      broadcast();
    }

    function handleConn(conn) {
      conn.on('data', (m) => {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'hello') return onHello(conn, m);
        const idx = conn.__seat;
        if (idx === undefined) return;
        if (m.t === 'act' && S.state) {
          const r = SW.apply(S.state, idx, m.a || {});
          if (!r.ok) { try { conn.send({ t: 'err', msg: r.error }); } catch (e) { /* ignore */ } } else broadcast();
        }
      });
      const gone = () => {
        const idx = conn.__seat;
        if (idx === undefined || conn.__replaced || conns.get(idx) !== conn) return;
        conns.delete(idx);
        if (S.seats[idx]) S.seats[idx].connected = false;
        broadcast();
      };
      conn.on('close', gone);
      conn.on('error', gone);
    }

    S.act = (a) => {
      if (!S.state) return { ok: false, error: 'Game has not started.' };
      if (isScreen) { S.onError('This is the big screen: play from your phone.'); return { ok: false, error: 'screen' }; }
      const r = SW.apply(S.state, 0, a);
      if (!r.ok) S.onError(r.error); else broadcast();
      return r;
    };
    S.start = () => {
      if (S.state) return;
      const keep = S.seats.map((x, i) => i).filter((i) => S.seats[i].connected && !S.seats[i].screen);
      if (keep.length < 2) { S.onError('Need at least 2 connected players.'); return; }
      const seats = keep.map((i) => S.seats[i]);
      const newConns = new Map();
      keep.forEach((oldI, newI) => { const c = conns.get(oldI); if (c) { c.__seat = newI; newConns.set(newI, c); } });
      conns.forEach((c, i) => { if (!keep.includes(i)) { try { c.close(); } catch (e) { /* ignore */ } } });
      conns.clear(); newConns.forEach((c, i) => conns.set(i, c));
      S.seats = seats;
      S.state = SW.newGame(seats.map((x) => x.name));
      conns.forEach((c, i) => { if (c.open) c.send({ t: 'welcome', you: i, code: S.code }); });
      broadcast();
    };
    S.addAI = (level) => {
      if (S.state) return;
      if (S.seats.length >= MAX) return S.onError('The room is full (5 players max).');
      S.seats.push({ name: uniqueAiName(S.seats), ai: true, level: level || 'normal', connected: true });
      broadcast();
    };
    S.removeSeat = (i) => {
      if (S.state || !S.seats[i] || !S.seats[i].ai) return;
      S.seats.splice(i, 1);
      broadcast();
    };
    S.kick = () => P.pump();
    S.close = (forget) => {
      closed = true; S.__closed = true; P.stop();
      try { peer && peer.destroy(); } catch (e) { /* ignore */ }
      if (forget) { try { localStorage.removeItem(LS_HOST); } catch (e) { /* ignore */ } }
    };

    open();
    persist();
    return S;
  }

  /* ------------------------------------------------------------ client */
  function createClient(code, name) {
    code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const prev = readLS(LS_CLIENT);
    const secret = prev && prev.code === code && prev.secret ? prev.secret : mkSecret();
    try { localStorage.setItem(LS_CLIENT, JSON.stringify({ code, name, secret })); } catch (e) { /* ignore */ }
    const S = {
      isHost: false, isLocal: false, me: null, code, state: null, seats: [], status: 'Connecting…',
      onUpdate: noop, onError: noop, onStatus: noop,
    };
    let peer = null, conn = null, closed = false, timer = null;
    const setStatus = (m) => { S.status = m; S.onStatus(m); };

    function retry(why) {
      if (closed) return;
      setStatus(why + ' Retrying…');
      S.connected = false;
      S.onUpdate();
      clearTimeout(timer);
      timer = setTimeout(connect, 3000);
    }
    function connect() {
      if (closed) return;
      try { peer && peer.destroy(); } catch (e) { /* ignore */ }
      peer = new Peer(undefined, peerOpts());
      peer.on('open', () => {
        conn = peer.connect(PREFIX + code, { reliable: true });
        conn.on('open', () => { S.connected = true; setStatus('Connected'); conn.send({ t: 'hello', name, secret, b: BUILD }); });
        conn.on('data', onData);
        conn.on('close', () => retry('Disconnected from host.'));
        conn.on('error', () => retry('Connection error.'));
      });
      peer.on('error', (e) => {
        if (closed) return;
        if (e.type === 'peer-unavailable') retry('Room ' + code + ' not found (is the host online?).');
        else retry('Network error (' + e.type + ').');
      });
    }
    function onData(m) {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'welcome') S.me = m.you;
      else if (m.t === 'lobby') { S.hostBuild = String(m.b || ''); S.seats = m.seats; S.screen = !!m.scr; S.onUpdate(); }
      else if (m.t === 'state') { S.hostBuild = String(m.b || ''); S.state = m.s; S.seats = m.seats; S.screen = !!m.scr; S.onUpdate(); }
      else if (m.t === 'err') S.onError(m.msg);
      else if (m.t === 'reject') { closed = true; S.rejected = true; S.onError(m.msg); S.onUpdate(); }
    }
    S.act = (a) => {
      if (conn && conn.open) conn.send({ t: 'act', a });
      else S.onError('Not connected to the host right now.');
      return { ok: true };
    };
    S.close = (forget) => {
      closed = true; clearTimeout(timer);
      try { peer && peer.destroy(); } catch (e) { /* ignore */ }
      if (forget) { try { localStorage.removeItem(LS_CLIENT); } catch (e) { /* ignore */ } }
    };
    connect();
    return S;
  }

  root.Net = {
    createLocal, createHost, createClient,
    savedHost: () => readLS(LS_HOST),
    savedClient: () => readLS(LS_CLIENT),
    forgetHost: () => { try { localStorage.removeItem(LS_HOST); } catch (e) { /* ignore */ } },
    forgetClient: () => { try { localStorage.removeItem(LS_CLIENT); } catch (e) { /* ignore */ } },
  };
})(window);
