/* Small Realms – rules engine.
 * A simplified, Smallworld-style conquest game. Pure data + functions so the
 * host (or a local hot-seat game) can run it and every client just renders the
 * resulting state. Works in browsers (window.SW) and Node (module.exports). */
(function (root) {
  'use strict';

  const TERRAIN = {
    farmland: { label: 'Farmland', color: '#d8c56a', icon: '🌾' },
    forest:   { label: 'Forest',   color: '#6fae62', icon: '🌲' },
    hill:     { label: 'Hills',    color: '#c28b55', icon: '⛰️' },
    mountain: { label: 'Mountain', color: '#9a9aa6', icon: '🏔️' },
    swamp:    { label: 'Swamp',    color: '#7d8f6c', icon: '🪷' },
    water:    { label: 'Water',    color: '#5b9bd5', icon: '🌊' },
  };

  const RACES = [
    { id: 'amazons',   name: 'Amazons',   icon: '🏹', tokens: 6, desc: 'Get 4 extra tokens every turn, usable only to conquer.' },
    { id: 'humans',    name: 'Humans',    icon: '🧑', tokens: 5, desc: '+1 coin per Farmland you hold.' },
    { id: 'dwarves',   name: 'Dwarves',   icon: '🧔', tokens: 3, desc: '+1 coin per Mine you hold, even in decline.' },
    { id: 'elves',     name: 'Elves',     icon: '🧝', tokens: 6, desc: 'When you lose a region you get ALL its tokens back.' },
    { id: 'orcs',      name: 'Orcs',      icon: '👹', tokens: 5, desc: '+1 coin per occupied region conquered this turn.' },
    { id: 'giants',    name: 'Giants',    icon: '🗿', tokens: 6, desc: 'Regions next to one of your Mountains cost 1 less.' },
    { id: 'halflings', name: 'Halflings', icon: '🧑‍🌾', tokens: 6, desc: 'May start anywhere. First 2 regions get burrows: immune to attack.' },
    { id: 'trolls',    name: 'Trolls',    icon: '🧌', tokens: 5, desc: 'Each of your regions has +1 defence, even in decline.' },
    { id: 'skeletons', name: 'Skeletons', icon: '💀', tokens: 6, desc: '+1 token to redeploy per 2 occupied regions conquered.' },
    { id: 'ratmen',    name: 'Ratmen',    icon: '🐀', tokens: 8, desc: 'Just very, very many tokens.' },
    { id: 'tritons',   name: 'Tritons',   icon: '🧜', tokens: 6, desc: 'Coastal regions and regions next to water cost 1 less.' },
    { id: 'sorcerers', name: 'Sorcerers', icon: '🔮', tokens: 5, desc: 'Once a turn, bewitch a lone adjacent enemy token (the new token is free).' },
    { id: 'wizards',   name: 'Wizards',   icon: '🧙', tokens: 5, desc: '+1 coin per Magic region (crystal) you hold.' },
    { id: 'ghouls',    name: 'Ghouls',    icon: '🧟', tokens: 5, desc: 'In decline they stay active and keep conquering.' },
  ];

  const POWERS = [
    { id: 'alchemist', name: 'Alchemist', icon: '⚗️', tokens: 4, desc: '+2 coins at the end of every turn.' },
    { id: 'berserk',   name: 'Berserk',   icon: '😡', tokens: 4, desc: 'May roll the reinforcement die before ANY conquest.' },
    { id: 'bivouacking', name: 'Bivouacking', icon: '⛺', tokens: 5, desc: 'Place up to 5 encampments a turn (+1 defence).' },
    { id: 'commando',  name: 'Commando',  icon: '🥷', tokens: 4, desc: 'Every conquest costs 1 less.' },
    { id: 'diplomat',  name: 'Diplomat',  icon: '🕊️', tokens: 5, desc: 'Make peace with a rival you did not attack.' },
    { id: 'dragon',    name: 'Dragon Master', icon: '🐉', tokens: 5, desc: 'Once a turn a Dragon takes any region for 1 token.' },
    { id: 'flying',    name: 'Flying',    icon: '🪽', tokens: 5, desc: 'May conquer any region, adjacent or not.' },
    { id: 'fortified', name: 'Fortified', icon: '🏰', tokens: 3, desc: 'Build a fortress each turn (up to 6): +1 defence, and +1 coin each.' },
    { id: 'forest',    name: 'Forest',    icon: '🌳', tokens: 4, desc: '+1 coin per Forest you hold.' },
    { id: 'heroic',    name: 'Heroic',    icon: '🦸', tokens: 5, desc: 'Each turn place 2 Heroes: those regions cannot be attacked.' },
    { id: 'hill',      name: 'Hill',      icon: '🏕️', tokens: 4, desc: '+1 coin per Hill you hold.' },
    { id: 'swamp',     name: 'Swamp',     icon: '🐸', tokens: 4, desc: '+1 coin per Swamp you hold.' },
    { id: 'merchant',  name: 'Merchant',  icon: '💰', tokens: 2, desc: '+1 coin per region you hold.' },
    { id: 'mounted',   name: 'Mounted',   icon: '🐎', tokens: 5, desc: 'Hill and Farmland regions cost 1 less.' },
    { id: 'pillaging', name: 'Pillaging', icon: '🔥', tokens: 5, desc: '+1 coin per occupied region conquered this turn.' },
    { id: 'seafaring', name: 'Seafaring', icon: '⛵', tokens: 5, desc: 'May conquer Water; others can never attack your water.' },
    { id: 'spirit',    name: 'Spirit',    icon: '👻', tokens: 5, desc: 'Declining does not use your decline slot.' },
    { id: 'stout',     name: 'Stout',     icon: '🛡️', tokens: 4, desc: 'May go into decline after redeploying (still scoring).' },
    { id: 'underworld', name: 'Underworld', icon: '🕳️', tokens: 5, desc: 'Caverns count as adjacent to each other, and cost 1 less.' },
    { id: 'wealthy',   name: 'Wealthy',   icon: '👑', tokens: 4, desc: 'One-time +7 coins at the end of your first turn.' },
  ];

  const PLAYER_COLORS = ['#e4572e', '#2e86ab', '#3fa34d', '#9b5de5', '#f2a900'];
  const START_COINS = 5;
  const DIE = [0, 0, 0, 1, 2, 3];
  const COMBO_SLOTS = 6;
  const SIZES = { 2: 23, 3: 30, 4: 39, 5: 48 }; // regions on the board, as in the base game
  const ROUNDS = { 2: 10, 3: 10, 4: 9, 5: 8 };

  const race = (id) => RACES.find((r) => r.id === id);
  const power = (id) => POWERS.find((p) => p.id === id);
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------------------------------------------------------- map
   * An irregular continent: jittered points → Voronoi cells (clipped half-plane by
   * half-plane, tracking which neighbour made each edge) → a connected blob of N
   * land cells grown outwards from the middle. The rest of the grid is open sea. */
  const CELL = 88;
  const MIN_EDGE = 8; // shorter shared edges don't count as "bordering"

  function clipPoly(poly, nx, ny, d, label) {
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length];
      const fa = nx * a.x + ny * a.y - d, fb = nx * b.x + ny * b.y - d;
      const ain = fa <= 0, bin = fb <= 0;
      if (ain && bin) out.push(a);
      else if (ain) { out.push(a); const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, l: label }); }
      else if (bin) { const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, l: a.l }); }
    }
    return out;
  }

  function voronoi(pts, W, H) {
    return pts.map((p, i) => {
      let poly = [{ x: 0, y: 0, l: -1 }, { x: W, y: 0, l: -1 }, { x: W, y: H, l: -1 }, { x: 0, y: H, l: -1 }];
      const order = pts.map((q, j) => j).filter((j) => j !== i)
        .sort((a, b) => Math.hypot(pts[a][0] - p[0], pts[a][1] - p[1]) - Math.hypot(pts[b][0] - p[0], pts[b][1] - p[1]));
      for (const j of order) {
        const q = pts[j];
        poly = clipPoly(poly, 2 * (q[0] - p[0]), 2 * (q[1] - p[1]), q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1], j);
        if (poly.length < 3) break;
      }
      return poly;
    });
  }

  function centroid(poly) {
    let a = 0, cx = 0, cy = 0;
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length];
      const c = p.x * q.y - q.x * p.y;
      a += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c;
    }
    return a ? [cx / (3 * a), cy / (3 * a)] : [poly[0].x, poly[0].y];
  }

  function genMap(n) {
    const N = SIZES[n];
    const tw = Math.sqrt(N * 1.6), th = N / tw; // the land aims at a wide rounded rectangle, like the board it sits in
    const w = Math.ceil(tw), h = Math.ceil(th);
    const cols = w + 4, rows = h + 4, W = cols * CELL, H = rows * CELL;
    let pts = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pts.push([(i + 0.5 + (Math.random() - 0.5) * 0.7) * CELL, (j + 0.5 + (Math.random() - 0.5) * 0.7) * CELL]);
    let cells = voronoi(pts, W, H);
    for (let it = 0; it < 2; it++) { pts = cells.map(centroid); cells = voronoi(pts, W, H); } // Lloyd relaxation: evens out sizes

    // adjacency between cells (shared edge long enough) and which cells touch the outer rectangle
    const adj = cells.map(() => new Set()), edge = cells.map(() => false);
    cells.forEach((poly, i) => poly.forEach((a, k) => {
      const b = poly[(k + 1) % poly.length];
      if (a.l < 0) edge[i] = true;
      else if (Math.hypot(b.x - a.x, b.y - a.y) >= MIN_EDGE) { adj[i].add(a.l); adj[a.l].add(i); }
    }));

    // grow a lumpy, connected landmass outwards from the centre
    const cx = W / 2, cy = H / 2, ax = tw * CELL * 0.5, ay = th * CELL * 0.5;
    const noise = pts.map(() => Math.random());
    const score = (i) => Math.abs((pts[i][0] - cx) / ax) ** 4 + Math.abs((pts[i][1] - cy) / ay) ** 4 + noise[i] * 0.2;
    let seed = 0;
    pts.forEach((p, i) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(pts[seed][0] - cx, pts[seed][1] - cy)) seed = i; });
    const land = new Set([seed]);
    while (land.size < N) {
      const cand = [];
      land.forEach((i) => adj[i].forEach((j) => { if (!land.has(j) && !edge[j]) cand.push(j); }));
      const uniq = [...new Set(cand)].sort((a, b) => score(a) - score(b));
      land.add(uniq[Math.min(uniq.length - 1, Math.random() < 0.12 ? rnd(2) : 0)]);
    }

    // order regions top-to-bottom, left-to-right; snap shared corners to identical coordinates
    const ids = [...land].sort((a, b) => Math.round(pts[a][1] / CELL) - Math.round(pts[b][1] / CELL) || pts[a][0] - pts[b][0]);
    const idOf = new Map(ids.map((c, k) => [c, k]));
    const canon = [];
    const snap = (x, y) => {
      for (const c of canon) if (Math.hypot(c[0] - x, c[1] - y) < 0.8) return c;
      const c = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
      canon.push(c); return c;
    };

    const terrains = [];
    const nWater = Math.round(N * 0.12), nMount = Math.round(N * 0.14), basic = ['farmland', 'forest', 'hill', 'swamp'];
    for (let i = 0; i < nWater; i++) terrains.push('water');
    for (let i = 0; i < nMount; i++) terrains.push('mountain');
    for (let i = 0; terrains.length < N; i++) terrains.push(basic[i % 4]);
    shuffle(terrains);

    const regions = ids.map((c, id) => {
      const poly = cells[c].map((v) => snap(v.x, v.y));
      const [mx, my] = centroid(poly.map((p) => ({ x: p[0], y: p[1] })));
      const nbrs = [...adj[c]].filter((j) => land.has(j)).map((j) => idOf.get(j)).sort((a, b) => a - b);
      return {
        id, terrain: terrains[id], magic: false, tribe: 0, mine: false, cavern: false, owner: null, tokens: 0, declined: false,
        burrow: false, hero: false, fort: false, camp: false, dragon: false, ghoul: false, spirit: false,
        x: Math.round(mx * 10) / 10, y: Math.round(my * 10) / 10, poly, nbrs,
        border: [...adj[c]].some((j) => !land.has(j)),
      };
    });

    // keep every non-water region reachable without crossing water (so no one is walled off)
    const reach = () => {
      const comp = new Array(N).fill(-1); let k = 0;
      regions.forEach((r) => {
        if (r.terrain === 'water' || comp[r.id] >= 0) return;
        const q = [r.id]; comp[r.id] = k;
        while (q.length) { const u = q.pop(); regions[u].nbrs.forEach((v) => { if (regions[v].terrain !== 'water' && comp[v] < 0) { comp[v] = k; q.push(v); } }); }
        k++;
      });
      return { comp, k };
    };
    for (let guard = 0; guard < 50; guard++) {
      const { comp, k } = reach();
      if (k <= 1) break;
      const bridge = regions.filter((r) => r.terrain === 'water' && new Set(r.nbrs.filter((v) => comp[v] >= 0).map((v) => comp[v])).size >= 2);
      const pick = bridge.length ? bridge[rnd(bridge.length)] : regions.filter((r) => r.terrain === 'water' && r.nbrs.some((v) => comp[v] >= 0))[0];
      if (!pick) break;
      pick.terrain = basic[rnd(4)];
    }

    for (const r of regions) {
      if (r.terrain === 'water') continue;
      if (Math.random() < 0.12) r.magic = true;
      if (Math.random() < 0.28) r.tribe = 1;
    }

    // mines (Dwarves) and caverns (Underworld) cluster in rough country; always at least a few of each
    {
      const land2 = regions.filter((r) => r.terrain !== 'water');
      const rough = (r) => (r.terrain === 'mountain' ? 1 : r.terrain === 'hill' ? 0.3 : 0.08);
      land2.forEach((r) => { const x = Math.random(); if (x < rough(r) * 0.3) r.mine = true; else if (x < rough(r) * 0.55) r.cavern = true; });
      const want = Math.max(2, Math.round(N * 0.07));
      for (const kind of ['mine', 'cavern']) {
        let guard = 0;
        while (land2.filter((r) => r[kind]).length < want && guard++ < 200) {
          const pool = land2.filter((r) => !r.mine && !r.cavern);
          pool.sort((a, b) => rough(b) - rough(a) + (Math.random() - 0.5) * 0.6);
          if (!pool.length) break;
          pool[0][kind] = true;
        }
      }
    }

    // view box: tight around the land plus a margin of sea
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    regions.forEach((r) => r.poly.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
    const M = 26;
    return { vb: [Math.floor(x0 - M), Math.floor(y0 - M), Math.ceil(x1 - x0 + 2 * M), Math.ceil(y1 - y0 + 2 * M)], regions };
  }

  /* -------------------------------------------------------------- combos */
  function drawCombo(s) {
    const usedR = new Set(), usedP = new Set();
    const note = (c) => { usedR.add(c.race); usedP.add(c.power); };
    s.combos.forEach(note);
    s.players.forEach((p) => { [p.active, p.declined, p.ghoul, p.spirit].forEach((x) => { if (x) note(x); }); });
    let rs = RACES.filter((r) => !usedR.has(r.id));
    let ps = POWERS.filter((p) => !usedP.has(p.id));
    // (if players are holding nearly everything, at least never show one twice in the pile)
    if (!rs.length) { const inPile = new Set(s.combos.map((c) => c.race)); rs = RACES.filter((r) => !inPile.has(r.id)); }
    if (!ps.length) { const inPile = new Set(s.combos.map((c) => c.power)); ps = POWERS.filter((p) => !inPile.has(p.id)); }
    return { race: rs[rnd(rs.length)].id, power: ps[rnd(ps.length)].id, coins: 0 };
  }

  const comboTokens = (c) => race(c.race).tokens + power(c.power).tokens;
  const newStats = () => ({ occupied: 0, conquests: 0, bewitched: 0, dragon: 0, fort: 0, truce: 0, attacked: [] });

  /* ---------------------------------------------------------- new game */
  function newGame(names) {
    const n = names.length;
    if (n < 2 || n > 5) throw new Error('Need 2-5 players');
    const map = genMap(n);
    const s = {
      v: 3, phase: 'play', vb: map.vb, regions: map.regions,
      players: names.map((name, i) => ({
        name, color: PLAYER_COLORS[i], coins: START_COINS, hand: 0, extra: 0, extraUsed: 0, active: null, declined: null, ghoul: null, spirit: null, truce: null,
      })),
      combos: [], cur: 0, round: 1, maxRounds: ROUNDS[n], step: 'pick', army: 'main', ghoulOcc: 0,
      stats: newStats(), lastRoll: null, log: [], winners: null,
    };
    for (let i = 0; i < COMBO_SLOTS; i++) s.combos.push(drawCombo(s));
    log(s, `Game on! ${n} players, ${s.maxRounds} rounds. ${s.players[0].name} goes first.`);
    return s;
  }

  function log(s, msg) { s.log.push(msg); if (s.log.length > 80) s.log.shift(); }

  /* --------------------------------------------------------- queries
   * A player can field two armies: their main race, and (after declining Ghouls) the Ghouls, which stay
   * active. `s.army` says which one is acting during the current player's turn. */
  const armyOf = (s, pi) => { const p = s.players[pi]; return s.cur === pi && s.army === 'ghoul' ? p.ghoul : p.active; };
  const mainRegions = (s, pi) => s.regions.filter((r) => r.owner === pi && !r.declined && !r.ghoul);
  const ghoulRegions = (s, pi) => s.regions.filter((r) => r.owner === pi && r.ghoul);
  const activeRegions = (s, pi) => (s.cur === pi && s.army === 'ghoul' ? ghoulRegions(s, pi) : mainRegions(s, pi));
  const liveRegions = (s, pi) => s.regions.filter((r) => r.owner === pi && !r.declined); // main + ghoul armies
  const heldRegions = (s, pi) => s.regions.filter((r) => r.owner === pi);
  const hasRace = (s, pi, id) => { const a = armyOf(s, pi); return !!a && a.race === id; };
  const hasPower = (s, pi, id) => { const a = armyOf(s, pi); return !!a && a.power === id; };
  /** the army (race+power) that defends a region */
  const regionArmy = (s, r) => { const o = s.players[r.owner]; return r.ghoul ? o.ghoul : r.spirit ? o.spirit : r.declined ? o.declined : o.active; };

  /** Can player `pi` conquer region `rid` right now? → {ok, cost, reason} */
  function conquerInfo(s, pi, rid) {
    const r = s.regions[rid];
    const A = armyOf(s, pi);
    if (!r) return { ok: false, reason: 'No such region.' };
    if (!A) return { ok: false, reason: 'No active race.' };
    if (r.owner === pi && !r.declined) return { ok: false, reason: 'You already hold this region.' };
    if (r.owner !== null && !r.declined) {
      if (r.burrow) return { ok: false, reason: 'Halfling burrow: cannot be attacked.' };
      if (r.hero) return { ok: false, reason: 'A Hero guards this region.' };
      if (r.dragon) return { ok: false, reason: 'A Dragon guards this region.' };
    }
    if (r.owner !== null && r.owner !== pi && !r.declined && s.players[r.owner].truce === pi) return { ok: false, reason: `${s.players[r.owner].name} has made peace with you.` }; // peace covers the current race only, not a declined one
    if (r.terrain === 'water') {
      if (!hasPower(s, pi, 'seafaring')) return { ok: false, reason: 'Only Seafaring can conquer water.' };
      if (r.owner !== null) return { ok: false, reason: 'Occupied water cannot be attacked.' };
    }
    const mine = activeRegions(s, pi);
    const mineIds = new Set(mine.map((m) => m.id));
    const under = hasPower(s, pi, 'underworld');
    if (!hasPower(s, pi, 'flying')) {
      if (mine.length === 0) {
        if (!r.border && !hasRace(s, pi, 'halflings')) return { ok: false, reason: 'First conquest must be on the map edge.' };
      } else if (!(r.nbrs.some((n) => mineIds.has(n)) || (under && r.cavern && mine.some((m) => m.cavern)))) {
        return { ok: false, reason: 'Must be next to a region you hold.' };
      }
    }
    let cost = 2 + r.tribe + (r.terrain === 'mountain' ? 1 : 0);
    if (r.owner !== null) {
      cost += r.tokens;
      const def = regionArmy(s, r);
      if (def && def.race === 'trolls') cost += 1;
      if (r.fort) cost += 1;
      if (r.camp) cost += 1;
    }
    let disc = 0;
    if (hasPower(s, pi, 'commando')) disc++;
    if (hasRace(s, pi, 'giants') && r.nbrs.some((n) => mineIds.has(n) && s.regions[n].terrain === 'mountain')) disc++;
    if (hasRace(s, pi, 'tritons') && (r.border || r.nbrs.some((n) => s.regions[n].terrain === 'water'))) disc++;
    if (hasPower(s, pi, 'mounted') && (r.terrain === 'hill' || r.terrain === 'farmland')) disc++;
    if (under && r.cavern) disc++;
    cost = Math.max(1, cost - disc);
    return { ok: true, cost };
  }

  /** Sorcerers: may this region be bewitched right now? */
  function bewitchInfo(s, pi, rid) {
    const r = s.regions[rid];
    if (!r || r.owner === null || r.owner === pi) return { ok: false, reason: 'Pick an enemy region.' };
    if (r.declined || r.ghoul) return { ok: false, reason: 'Only active races can be bewitched.' };
    if (r.tokens !== 1) return { ok: false, reason: 'The region must be held by a single token.' };
    if (r.fort || r.camp) return { ok: false, reason: 'Fortifications resist the spell.' };
    // the official ruling: a Sorcerer without Flying needs a presence on the board, so it can't bewitch as its first conquest
    if (!hasPower(s, pi, 'flying') && activeRegions(s, pi).length === 0) return { ok: false, reason: 'Sorcerers need a region of their own before they can bewitch.' };
    const info = conquerInfo(s, pi, rid);
    return info.ok ? { ok: true } : info;
  }

  /** What the die could do: can this player roll for region (given hand)? */
  function canRoll(s, pi, cost) {
    const p = s.players[pi];
    if (p.hand < 1) return false;
    return hasPower(s, pi, 'berserk') || p.hand < cost;
  }

  /* ----------------------------------------------------------- scoring */
  function armyBonuses(A, regions, occupied) {
    const out = [];
    const add = (n, why) => { if (n > 0) out.push([n, why]); };
    const count = (t) => regions.filter((r) => r.terrain === t).length;
    if (A.race === 'humans') add(count('farmland'), 'Humans');
    if (A.race === 'dwarves') add(regions.filter((r) => r.mine).length, 'Dwarves');
    if (A.race === 'wizards') add(regions.filter((r) => r.magic).length, 'Wizards');
    if (A.race === 'orcs') add(occupied, 'Orcs');
    if (A.power === 'forest') add(count('forest'), 'Forest');
    if (A.power === 'hill') add(count('hill'), 'Hill');
    if (A.power === 'swamp') add(count('swamp'), 'Swamp');
    if (A.power === 'merchant') add(regions.length, 'Merchant');
    if (A.power === 'pillaging') add(occupied, 'Pillaging');
    if (A.power === 'alchemist') add(2, 'Alchemist');
    if (A.power === 'fortified') add(regions.filter((r) => r.fort).length, 'fortresses');
    if (A.power === 'wealthy' && A.fresh) add(7, 'Wealthy');
    A.fresh = false;
    return out;
  }

  function scoreTurn(s, pi) {
    const p = s.players[pi];
    const held = heldRegions(s, pi);
    let gain = held.length;
    const parts = [`${held.length} region${held.length === 1 ? '' : 's'}`];
    const take = (list) => list.forEach(([n, why]) => { gain += n; parts.push(`${n} ${why}`); });
    if (p.active) take(armyBonuses(p.active, mainRegions(s, pi), s.stats.occupied));
    if (p.ghoul) take(armyBonuses(p.ghoul, ghoulRegions(s, pi), s.ghoulOcc || 0));
    // Dwarves keep digging while in decline
    [[p.declined, (r) => r.declined && !r.spirit], [p.spirit, (r) => r.spirit]].forEach(([D, f]) => {
      if (D && D.race === 'dwarves') take([[held.filter((r) => f(r) && r.mine).length, 'Dwarves (decline)']].filter((x) => x[0] > 0));
    });
    p.coins += gain;
    log(s, `${p.name} scores +${gain} (${parts.join(', ')}) → ${p.coins}`);
  }

  /* --------------------------------------------------------- turn flow */
  function startTurn(s) {
    const p = s.players[s.cur];
    p.truce = null;
    s.regions.forEach((r) => { if (r.owner === s.cur) r.dragon = false; });
    s.army = 'main'; s.ghoulOcc = 0;
    s.stats = newStats();
    s.lastRoll = null;
    s.step = ghoulRegions(s, s.cur).length ? 'ghouls' : p.active ? 'choose' : 'pick';
  }

  // after the Ghouls have acted, the turn carries on with the main race
  function afterGhouls(s) {
    const p = s.players[s.cur];
    s.ghoulOcc = s.army === 'ghoul' ? s.stats.occupied : 0;
    s.army = 'main';
    s.stats = newStats();
    s.lastRoll = null;
    s.step = p.active ? 'choose' : 'pick';
  }

  // Tokens a defender got back go straight back onto their own regions (thinnest and most exposed
  // first) at the end of the attacker's turn, so they defend; with no regions left they stay in hand.
  function redeployDefenders(s) {
    s.players.forEach((p, i) => {
      if (i === s.cur || p.hand < 1) return;
      let mine = mainRegions(s, i);
      if (!mine.length) mine = ghoulRegions(s, i);
      if (!mine.length) return;
      const exposed = (r) => r.nbrs.filter((n) => { const o = s.regions[n]; return o.owner !== null && o.owner !== i; }).length;
      const placed = p.hand;
      while (p.hand > 0) {
        mine.sort((a, b) => a.tokens - b.tokens || exposed(b) - exposed(a));
        mine[0].tokens++; p.hand--;
      }
      p.extra = 0; p.extraUsed = 0;
      log(s, `${p.name} redeploys ${placed} returned token${placed === 1 ? '' : 's'}.`);
    });
  }

  function endTurn(s, afterScore) {
    scoreTurn(s, s.cur);
    if (afterScore) afterScore();
    redeployDefenders(s);
    s.cur++;
    if (s.cur >= s.players.length) { s.cur = 0; s.round++; }
    if (s.round > s.maxRounds) {
      s.phase = 'over';
      s.step = 'over';
      const best = Math.max(...s.players.map((p) => p.coins));
      s.winners = s.players.map((p, i) => (p.coins === best ? i : -1)).filter((i) => i >= 0);
      log(s, `Game over! ${s.winners.map((i) => s.players[i].name).join(' & ')} win${s.winners.length > 1 ? '' : 's'} with ${best} coins.`);
      return;
    }
    startTurn(s);
    log(s, `— ${s.players[s.cur].name}'s turn (round ${s.round}/${s.maxRounds})`);
  }

  /** end of conquest: pick up all but one token per region, ready to redeploy */
  function gather(s, pi) {
    const p = s.players[pi];
    if (p.extra) { p.hand -= p.extra; p.extra = 0; log(s, `${p.name}'s unused Amazon tokens return to the box.`); }
    if (s.army === 'main') s.regions.forEach((r) => { if (r.owner === pi) { r.hero = false; r.camp = false; } }); // heroes & encampments are re-placed each turn
    for (const r of activeRegions(s, pi)) { p.hand += r.tokens - 1; r.tokens = 1; }
    if (p.extraUsed) { p.hand = Math.max(0, p.hand - p.extraUsed); p.extraUsed = 0; } // Amazon extras that conquered go back to the box too
    if (hasRace(s, pi, 'skeletons')) {
      const extra = Math.floor(s.stats.occupied / 2);
      if (extra) { p.hand += extra; log(s, `${p.name}'s Skeletons raise ${extra} extra token${extra > 1 ? 's' : ''}.`); }
    }
    s.step = 'redeploy';
  }

  function release(r) { r.owner = null; r.tokens = 0; r.declined = false; r.spirit = false; r.ghoul = false; r.fort = false; r.hero = false; r.camp = false; r.dragon = false; r.burrow = false; }

  function decline(s, pi) {
    const p = s.players[pi];
    const A = p.active;
    const isGhoul = A.race === 'ghouls', isSpirit = !isGhoul && A.power === 'spirit';
    const mine = mainRegions(s, pi);
    // an older declined race is wiped from the map (Ghouls and Spirits have their own slots)
    if (!isGhoul) for (const r of s.regions) if (r.owner === pi && r.declined && (isSpirit ? r.spirit : !r.spirit)) release(r);
    if (isGhoul) for (const r of s.regions) if (r.owner === pi && r.ghoul) release(r); // a new Ghoul army replaces the old one
    for (const r of mine) {
      r.hero = false; r.camp = false; r.dragon = false; r.burrow = false;
      if (isGhoul) { r.ghoul = true; continue; }          // Ghouls stay active, tokens and all
      r.declined = true; r.spirit = isSpirit; r.tokens = 1;
    }
    if (isGhoul) {
      if (mine.length && p.hand > 0) mine[0].tokens += p.hand;
      p.ghoul = { race: A.race, power: A.power };
      log(s, `${p.name}'s Ghouls refuse to lie down: they stay active.`);
    } else if (isSpirit) {
      p.spirit = { race: A.race, power: A.power };
      log(s, `${p.name} lets the ${race(A.race).name} fade away as spirits.`);
    } else {
      p.declined = { race: A.race, power: A.power };
      log(s, `${p.name} sends the ${race(A.race).name} into decline.`);
    }
    p.active = null;
    p.hand = 0; p.extra = 0; p.extraUsed = 0;
  }

  /* ---------------------------------------------------- action handling */
  const fail = (error) => ({ ok: false, error });
  const OK = { ok: true };

  /** Apply one player action. Mutates `s`. Returns {ok} or {ok:false,error}. */
  function apply(s, pi, a) {
    if (s.phase !== 'play') return fail('The game is over.');
    if (pi !== s.cur) return fail("It's not your turn.");
    const p = s.players[pi];
    const mineR = (id) => { const r = s.regions[id | 0]; return r && activeRegions(s, pi).includes(r) ? r : null; };

    switch (a.type) {
      case 'pick': {
        if (s.step !== 'pick') return fail('Not picking now.');
        const i = a.index | 0;
        const c = s.combos[i];
        if (!c) return fail('No such combo.');
        if (p.coins < i) return fail(`You need ${i} coins to take that one.`);
        for (let j = 0; j < i; j++) s.combos[j].coins++;
        p.coins += c.coins - i;
        s.combos.splice(i, 1);
        p.active = { race: c.race, power: c.power, fresh: true };
        s.combos.push(drawCombo(s)); // (after taking it, so the race just picked can't come straight back)
        p.extra = c.race === 'amazons' ? 4 : 0; p.extraUsed = 0;
        p.hand = comboTokens(c) + p.extra;
        s.step = 'conquer';
        log(s, `${p.name} takes ${race(c.race).name} ${power(c.power).name} (${p.hand} tokens)${i ? ` paying ${i}` : ''}${c.coins ? `, collecting ${c.coins}` : ''}.`);
        return OK;
      }
      case 'startGhouls': {
        if (s.step !== 'ghouls') return fail('Not now.');
        let got = 0;
        for (const r of ghoulRegions(s, pi)) { got += r.tokens - 1; r.tokens = 1; }
        p.hand += got;
        s.army = 'ghoul'; s.stats = newStats(); s.step = 'conquer';
        log(s, `${p.name}'s Ghouls rise and gather ${got} token${got === 1 ? '' : 's'}.`);
        return OK;
      }
      case 'skipGhouls':
        if (s.step !== 'ghouls') return fail('Not now.');
        afterGhouls(s);
        return OK;
      case 'startConquest': {
        if (s.step !== 'choose') return fail('Not now.');
        // pick up all but one token from every region you hold, ready to conquer with
        let got = 0;
        for (const r of activeRegions(s, pi)) { got += r.tokens - 1; r.tokens = 1; }
        p.extra = p.active.race === 'amazons' ? 4 : 0; p.extraUsed = 0;
        p.hand += got + p.extra;
        if (got) log(s, `${p.name} gathers ${got} token${got === 1 ? '' : 's'} from the map.`);
        s.step = 'conquer';
        return OK;
      }
      case 'decline':
        if (s.step === 'choose') { decline(s, pi); endTurn(s); return OK; }
        if (s.step === 'redeploy' && s.army === 'main' && hasPower(s, pi, 'stout')) {
          // Stout scores this turn with its race and power, THEN goes into decline
          endTurn(s, () => decline(s, pi));
          return OK;
        }
        return fail('You cannot decline now.');
      case 'conquer': {
        if (s.step !== 'conquer') return fail('Not conquering now.');
        const info = conquerInfo(s, pi, a.region | 0);
        if (!info.ok) return fail(info.reason);
        const r = s.regions[a.region | 0];
        let need = info.cost, finalRoll = false;
        s.lastRoll = null;
        if (a.dragon) {
          if (!hasPower(s, pi, 'dragon')) return fail('You have no Dragon.');
          if (s.stats.dragon) return fail('Your Dragon has already flown this turn.');
          if (p.hand < 1) return fail('You need a token to ride with the Dragon.');
          need = 1;
        } else if (a.roll) {
          if (!canRoll(s, pi, info.cost)) return fail('You cannot use the die here.');
          const roll = DIE[rnd(DIE.length)];
          need = Math.max(1, info.cost - roll);
          const ok = need <= p.hand;
          s.lastRoll = { player: pi, roll, ok, region: r.id, need };
          log(s, `${p.name} rolls the reinforcement die: ${roll}${ok ? '' : ' — not enough!'}`);
          if (!ok) { gather(s, pi); return OK; }
          finalRoll = !hasPower(s, pi, 'berserk');
        } else if (p.hand < need) {
          return fail(`Need ${need} tokens, you have ${p.hand}.`);
        }
        const prev = r.owner;
        const occupied = prev !== null || r.tribe > 0;
        if (prev !== null) {
          const o = s.players[prev];
          if (!r.declined) {
            const def = regionArmy(s, r);
            const back = def && def.race === 'elves' ? r.tokens : r.tokens - 1;
            o.hand += back;
            log(s, `${p.name} conquers ${o.name}'s region (${r.tokens} token${r.tokens > 1 ? 's' : ''}; ${o.name} recovers ${back}).`);
          } else {
            log(s, `${p.name} wipes out ${o.name}'s declined tokens.`);
          }
          if (prev !== pi) s.stats.attacked.push(prev);
        } else if (r.tribe) {
          log(s, `${p.name} conquers a Lost Tribe on ${TERRAIN[r.terrain].label}.`);
        }
        const fromExtra = Math.min(p.extra || 0, need);
        p.extra = (p.extra || 0) - fromExtra;
        p.extraUsed = (p.extraUsed || 0) + fromExtra;
        p.hand -= need;
        r.owner = pi; r.declined = false; r.spirit = false; r.ghoul = s.army === 'ghoul'; r.tokens = need; r.tribe = 0;
        r.burrow = false; r.hero = false; r.camp = false; r.dragon = false;
        if (prev !== null && prev !== pi) { // a wiped-out Ghoul / Spirit army disappears
          const O = s.players[prev];
          if (O.ghoul && !s.regions.some((x) => x.owner === prev && x.ghoul)) O.ghoul = null;
          if (O.spirit && !s.regions.some((x) => x.owner === prev && x.spirit)) O.spirit = null;
        }
        if (a.dragon) { s.stats.dragon = 1; r.dragon = true; log(s, `${p.name}'s Dragon swoops on the region and guards it.`); }
        if (hasRace(s, pi, 'halflings') && s.army === 'main' && s.regions.filter((x) => x.burrow && x.owner === pi).length < 2) r.burrow = true;
        s.stats.conquests++;
        if (occupied) s.stats.occupied++;
        if (finalRoll) gather(s, pi); // the reinforcement roll is always your last conquest
        return OK;
      }
      case 'bewitch': {
        if (s.step !== 'conquer') return fail('Not conquering now.');
        if (!hasRace(s, pi, 'sorcerers')) return fail('Only Sorcerers can bewitch.');
        if (s.stats.bewitched) return fail('You have already cast your spell this turn.');
        const info = bewitchInfo(s, pi, a.region | 0);
        if (!info.ok) return fail(info.reason);
        const r = s.regions[a.region | 0];
        const prev = r.owner, o = s.players[prev];
        o.hand += 1; // the enemy token goes back to its owner; the Sorcerer token comes from the box, so it costs nothing
        r.owner = pi; r.tokens = 1; r.burrow = false; r.hero = false; r.camp = false; r.dragon = false;
        s.stats.bewitched = 1; s.stats.conquests++; s.stats.attacked.push(prev);
        s.lastRoll = null;
        log(s, `${p.name} bewitches ${o.name}'s lone token.`);
        return OK;
      }
      case 'doneConquest':
        if (s.step !== 'conquer') return fail('Not conquering now.');
        gather(s, pi);
        return OK;
      case 'place': {
        if (s.step !== 'redeploy') return fail('Not redeploying now.');
        const r = mineR(a.region);
        if (!r) return fail('Pick one of your active regions.');
        const n = Math.min(Math.max(a.count | 0, 1), p.hand);
        if (n < 1) return fail('No tokens left in hand.');
        r.tokens += n; p.hand -= n;
        return OK;
      }
      case 'pickup': { // take one token back (keeps at least 1 in the region)
        if (s.step !== 'redeploy') return fail('Not redeploying now.');
        const r = mineR(a.region);
        if (!r || r.tokens < 2) return fail('Nothing to pick up.');
        r.tokens--; p.hand++;
        return OK;
      }
      case 'fort': {
        if (s.step !== 'redeploy' || s.army !== 'main' || !hasPower(s, pi, 'fortified')) return fail('You cannot build a fortress now.');
        if (s.stats.fort) return fail('You already built a fortress this turn.');
        const r = mineR(a.region);
        if (!r) return fail('Pick one of your active regions.');
        if (r.fort) return fail('This region already has a fortress.');
        if (s.regions.filter((x) => x.fort && x.owner === pi).length >= 6) return fail('You have all 6 fortresses on the map.');
        r.fort = true; s.stats.fort = 1;
        log(s, `${p.name} builds a fortress.`);
        return OK;
      }
      case 'hero': case 'camp': {
        const power_ = a.type === 'hero' ? 'heroic' : 'bivouacking', max = a.type === 'hero' ? 2 : 5, key = a.type === 'hero' ? 'hero' : 'camp';
        if (s.step !== 'redeploy' || s.army !== 'main' || !hasPower(s, pi, power_)) return fail(`You cannot place ${a.type === 'hero' ? 'a Hero' : 'an encampment'} now.`);
        const r = mineR(a.region);
        if (!r) return fail('Pick one of your active regions.');
        if (r[key]) { r[key] = false; return OK; } // click again to pick it back up
        if (s.regions.filter((x) => x[key] && x.owner === pi).length >= max) return fail(`You only have ${max}.`);
        r[key] = true;
        return OK;
      }
      case 'truce': {
        if (s.step !== 'redeploy' || s.army !== 'main' || !hasPower(s, pi, 'diplomat')) return fail('You cannot make peace now.');
        if (s.stats.truce) return fail('You already made peace this turn.');
        const t = a.target | 0;
        if (!s.players[t] || t === pi) return fail('Pick a rival.');
        if (s.stats.attacked.includes(t)) return fail('You attacked them this turn.');
        p.truce = t; s.stats.truce = 1;
        log(s, `${p.name} makes peace with ${s.players[t].name} until their next turn.`);
        return OK;
      }
      case 'endTurn': {
        if (s.step !== 'redeploy') return fail('Finish conquering first.');
        if (p.hand > 0 && activeRegions(s, pi).length > 0) return fail('Place all your tokens first.');
        if (s.army === 'ghoul') { afterGhouls(s); return OK; }
        endTurn(s);
        return OK;
      }
      default:
        return fail('Unknown action.');
    }
  }

  const api = {
    TERRAIN, RACES, POWERS, PLAYER_COLORS, COMBO_SLOTS, SIZES, ROUNDS,
    race, power, newGame, apply, conquerInfo, bewitchInfo, canRoll, comboTokens, activeRegions, mainRegions, ghoulRegions, liveRegions,
    heldRegions, hasRace, hasPower, armyOf, regionArmy, startTurn,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SW = api;
})(typeof window !== 'undefined' ? window : globalThis);
