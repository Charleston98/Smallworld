// Plays many random games through the engine and checks invariants.
// Run: node test/sim.js
const SW = require('../js/engine.js');
const assert = require('assert');

function checkInvariants(s) {
  for (const r of s.regions) {
    if (r.owner === null) assert.strictEqual(r.tokens, 0, 'unowned region has tokens');
    else assert(r.tokens >= 1, 'owned region has no tokens');
    if (r.terrain === 'water' && r.owner !== null) {
      assert(SW.hasPower(s, r.owner, 'seafaring') || r.declined, 'non-seafaring owns water');
    }
  }
  s.players.forEach((p, i) => {
    assert(p.hand >= 0, 'negative hand');
    assert(Number.isFinite(p.coins));
    if (p.active) {
      const onBoard = s.regions.filter((r) => r.owner === i && !r.declined).reduce((a, r) => a + r.tokens, 0);
      // can't exceed what the combo has (+ skeleton extras, bounded loosely)
      assert(onBoard + p.hand <= SW.comboTokens(p.active) + 10, 'too many tokens');
    }
  });
}

function playGame(n) {
  const names = Array.from({ length: n }, (_, i) => 'P' + i);
  const s = SW.newGame(names);
  let guard = 0;
  while (s.phase === 'play') {
    if (++guard > 5000) throw new Error('stuck');
    const pi = s.cur;
    const p = s.players[pi];
    let res;
    if (s.step === 'pick') {
      const afford = s.combos.map((c, i) => i).filter((i) => p.coins >= i);
      res = SW.apply(s, pi, { type: 'pick', index: afford[Math.floor(Math.random() * Math.min(afford.length, 3))] });
    } else if (s.step === 'choose') {
      res = Math.random() < 0.3 ? SW.apply(s, pi, { type: 'decline' }) : SW.apply(s, pi, { type: 'startConquest' });
    } else if (s.step === 'conquer') {
      const options = s.regions.map((r) => ({ r, info: SW.conquerInfo(s, pi, r.id) })).filter((o) => o.info.ok);
      const afford = options.filter((o) => o.info.cost <= p.hand);
      if (afford.length && Math.random() < 0.95) {
        const o = afford[Math.floor(Math.random() * afford.length)];
        res = SW.apply(s, pi, { type: 'conquer', region: o.r.id });
      } else {
        const rollable = options.filter((o) => SW.canRoll(s, pi, o.info.cost));
        if (rollable.length && Math.random() < 0.7) {
          const o = rollable[Math.floor(Math.random() * rollable.length)];
          res = SW.apply(s, pi, { type: 'conquer', region: o.r.id, roll: true });
        } else res = SW.apply(s, pi, { type: 'doneConquest' });
      }
    } else if (s.step === 'redeploy') {
      const mine = SW.activeRegions(s, pi);
      if (p.hand > 0 && mine.length) {
        res = SW.apply(s, pi, { type: 'place', region: mine[Math.floor(Math.random() * mine.length)].id, count: 1 + Math.floor(Math.random() * 3) });
      } else if (SW.hasPower(s, pi, 'stout') && Math.random() < 0.3) {
        res = SW.apply(s, pi, { type: 'decline' });
      } else res = SW.apply(s, pi, { type: 'endTurn' });
    }
    assert(res && res.ok, `action failed: ${res && res.error} (step ${s.step})`);
    checkInvariants(s);
  }
  assert(s.winners && s.winners.length >= 1);
  return s;
}

let games = 0, coins = 0, declines = 0;
for (let n = 2; n <= 5; n++) {
  for (let g = 0; g < 150; g++) {
    const s = playGame(n);
    games++;
    coins += Math.max(...s.players.map((p) => p.coins));
    declines += s.log.filter((l) => /decline/.test(l)).length;
  }
}
console.log(`OK: ${games} random games finished. Avg winning score ${(coins / games).toFixed(1)}.`);

// A few targeted rule checks
{
  const s = SW.newGame(['A', 'B']);
  assert.strictEqual(s.players[0].coins, 6); // 5 + 1 for the player after them
  assert.strictEqual(s.players[1].coins, 5);
  assert.strictEqual(s.combos.length, 6);
  // picking slot 2 puts a coin on slots 0 and 1
  SW.apply(s, 0, { type: 'pick', index: 2 });
  assert.strictEqual(s.players[0].coins, 4);
  assert.strictEqual(s.combos[0].coins, 1);
  assert.strictEqual(s.combos[1].coins, 1);
  // wrong player rejected
  assert(!SW.apply(s, 1, { type: 'doneConquest' }).ok);
  // first conquest must be border (unless halflings/flying)
  const a = s.players[0].active;
  const inner = s.regions.find((r) => !r.border && r.terrain !== 'water');
  const flying = a.power === 'flying' || a.race === 'halflings';
  assert.strictEqual(SW.conquerInfo(s, 0, inner.id).ok, flying);
}

// Small World rules that are easy to get wrong
{
  const fresh = (race, power) => {
    const s = SW.newGame(['A', 'B']);
    s.regions.forEach((r) => { r.tribe = 0; r.magic = false; if (r.terrain === 'water' || r.terrain === 'mountain') r.terrain = 'farmland'; });
    s.combos[0] = { race, power, coins: 0 };
    SW.apply(s, 0, { type: 'pick', index: 0 });
    return s;
  };
  const edge = (s) => s.regions.find((r) => r.border);
  // 1. the reinforcement die is the last conquest of the turn, even when it succeeds
  {
    const s = fresh('humans', 'alchemist'); const p = s.players[0];
    p.hand = 1; const r = edge(s);
    let res; do { // retry until the die succeeds (cost 2, hand 1 → needs a roll ≥ 1)
      r.owner = null; r.tokens = 0; s.step = 'conquer'; p.hand = 1; s.lastRoll = null;
      res = SW.apply(s, 0, { type: 'conquer', region: r.id, roll: true });
    } while (!(s.lastRoll && s.lastRoll.ok));
    assert(res.ok); assert.strictEqual(r.owner, 0);
    assert.strictEqual(s.step, 'redeploy', 'a successful die roll still ends conquering');
  }
  // 2. Berserk may keep conquering after a successful roll
  {
    const s = fresh('humans', 'berserk'); const p = s.players[0]; const r = edge(s);
    do { r.owner = null; r.tokens = 0; s.step = 'conquer'; p.hand = 5; s.lastRoll = null; SW.apply(s, 0, { type: 'conquer', region: r.id, roll: true }); } while (!(s.lastRoll && s.lastRoll.ok));
    assert.strictEqual(s.step, 'conquer', 'Berserk keeps conquering');
  }
  // 3. turn 2+: conquering picks up all but one token per region
  {
    const s = fresh('ratmen', 'alchemist');
    const r = edge(s); SW.apply(s, 0, { type: 'conquer', region: r.id }); SW.apply(s, 0, { type: 'doneConquest' });
    SW.apply(s, 0, { type: 'place', region: r.id, count: 99 }); SW.apply(s, 0, { type: 'endTurn' });
    SW.apply(s, 1, { type: 'pick', index: 0 }); SW.apply(s, 1, { type: 'doneConquest' }); SW.apply(s, 1, { type: 'endTurn' });
    const onMap = r.tokens;
    assert.strictEqual(s.step, 'choose'); SW.apply(s, 0, { type: 'startConquest' });
    assert.strictEqual(s.players[0].hand, onMap - 1); assert.strictEqual(r.tokens, 1);
  }
  // 4. a defender's returned tokens go back on the map at the end of the attacker's turn
  {
    const s = fresh('humans', 'alchemist');
    const [a, b] = (() => { for (const x of s.regions) for (const y of x.nbrs) if (x.border && s.regions[y].terrain !== 'water') return [x, s.regions[y]]; })();
    SW.apply(s, 0, { type: 'conquer', region: a.id }); SW.apply(s, 0, { type: 'conquer', region: b.id }); SW.apply(s, 0, { type: 'doneConquest' });
    SW.apply(s, 0, { type: 'place', region: a.id, count: 3 }); SW.apply(s, 0, { type: 'place', region: b.id, count: 99 });
    const bTok = b.tokens; SW.apply(s, 0, { type: 'endTurn' });
    s.combos[0] = { race: 'ratmen', power: 'flying', coins: 0 }; SW.apply(s, 1, { type: 'pick', index: 0 });
    SW.apply(s, 1, { type: 'conquer', region: b.id });
    assert.strictEqual(s.players[0].hand, bTok - 1);
    SW.apply(s, 1, { type: 'doneConquest' }); SW.apply(s, 1, { type: 'place', region: b.id, count: 99 }); SW.apply(s, 1, { type: 'endTurn' });
    assert.strictEqual(s.players[0].hand, 0, 'returned tokens were redeployed');
    assert.strictEqual(a.tokens, 4 + bTok - 1);
  }
  // 5. Stout scores with its power before declining
  {
    const s = fresh('humans', 'stout'); s.combos[0] = { race: 'humans', power: 'stout', coins: 0 };
    const r = edge(s); r.terrain = 'farmland';
    SW.apply(s, 0, { type: 'conquer', region: r.id }); SW.apply(s, 0, { type: 'doneConquest' });
    const before = s.players[0].coins; const res = SW.apply(s, 0, { type: 'decline' });
    assert(res.ok); assert.strictEqual(s.players[0].coins - before, 2, '1 region + 1 Humans farmland bonus');
    assert(r.declined); assert.strictEqual(s.players[0].active, null);
  }
  // 6. your active race may attack your own declined region
  {
    const s = fresh('humans', 'alchemist'); const r = edge(s);
    SW.apply(s, 0, { type: 'conquer', region: r.id }); SW.apply(s, 0, { type: 'doneConquest' }); SW.apply(s, 0, { type: 'place', region: r.id, count: 99 }); SW.apply(s, 0, { type: 'endTurn' });
    SW.apply(s, 1, { type: 'pick', index: 0 }); SW.apply(s, 1, { type: 'doneConquest' }); SW.apply(s, 1, { type: 'endTurn' });
    SW.apply(s, 0, { type: 'decline' }); SW.apply(s, 1, { type: 'startConquest' }); SW.apply(s, 1, { type: 'doneConquest' }); SW.apply(s, 1, { type: 'endTurn' });
    SW.apply(s, 0, { type: 'pick', index: 0 });
    const info = SW.conquerInfo(s, 0, r.id);
    assert(info.ok && info.cost === 3, 'own declined region costs 2 + 1 token');
  }
}
console.log('Targeted checks passed.');

// Map generator invariants over many random maps
{
  const area = (poly) => Math.abs(poly.reduce((a, p, k) => { const q = poly[(k + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  let minA = 1e9, maxA = 0, maxVerts = 0, borders = 0, maps = 0;
  for (let n = 2; n <= 5; n++) for (let g = 0; g < 150; g++) {
    const s = SW.newGame(Array.from({ length: n }, (_, i) => 'P' + i));
    const R = s.regions;
    assert.strictEqual(R.length, SW.SIZES[n][0] * SW.SIZES[n][1], 'region count');
    R.forEach((r) => {
      assert(r.poly.length >= 3, 'degenerate polygon');
      assert(r.nbrs.length >= 1, 'isolated region');
      r.nbrs.forEach((v) => assert(R[v].nbrs.includes(r.id), 'asymmetric adjacency'));
      const a = area(r.poly); minA = Math.min(minA, a); maxA = Math.max(maxA, a); maxVerts = Math.max(maxVerts, r.poly.length);
    });
    // whole landmass connected
    const seen = new Set([0]), q = [0];
    while (q.length) { const u = q.pop(); R[u].nbrs.forEach((v) => { if (!seen.has(v)) { seen.add(v); q.push(v); } }); }
    assert.strictEqual(seen.size, R.length, 'land not connected');
    // non-water regions connected without crossing water
    const dry = R.filter((r) => r.terrain !== 'water');
    const s2 = new Set([dry[0].id]), q2 = [dry[0].id];
    while (q2.length) { const u = q2.pop(); R[u].nbrs.forEach((v) => { if (R[v].terrain !== 'water' && !s2.has(v)) { s2.add(v); q2.push(v); } }); }
    assert.strictEqual(s2.size, dry.length, 'dry land split by water');
    assert(R.some((r) => r.border && r.terrain !== 'water'), 'no dry border region');
    borders += R.filter((r) => r.border).length / R.length; maps++;
    const [vx, vy, vw, vh] = s.vb;
    assert(vw > 300 && vh > 250 && R.every((r) => r.poly.every(([x, y]) => x >= vx && x <= vx + vw && y >= vy && y <= vy + vh)), 'view box');
  }
  console.log(`Map checks passed on ${maps} maps. Region area ${Math.round(minA)}–${Math.round(maxA)}, max ${maxVerts} vertices, avg ${(100 * borders / maps).toFixed(0)}% of regions on the coast.`);
}

// Computer players: every action they choose must be legal, and stronger levels should win more
{
  const AI = require('../js/ai.js');
  function aiGame(levels) {
    const s = SW.newGame(levels.map((l, i) => l + i));
    let guard = 0;
    while (s.phase === 'play') {
      if (++guard > 3000) throw new Error('AI game stuck');
      const pi = s.cur, a = AI.decide(s, pi, levels[pi]);
      const r = SW.apply(s, pi, a);
      assert(r.ok, `AI (${levels[pi]}) chose illegal action ${JSON.stringify(a)}: ${r.error} (step ${s.step})`);
      checkInvariants(s);
    }
    return s;
  }
  const wins = { easy: 0, normal: 0, hard: 0 }; let played = 0;
  for (let g = 0; g < 120; g++) {
    for (const n of [2, 3, 4, 5]) {
      const lv = Array.from({ length: n }, (_, i) => AI.LEVELS[(i + g) % 3]);
      const s = aiGame(lv);
      s.winners.forEach((w) => { wins[lv[w]] += 1 / s.winners.length; }); played++;
    }
  }
  console.log(`AI games OK (${played}). Wins in mixed games – easy ${wins.easy.toFixed(0)}, normal ${wins.normal.toFixed(0)}, hard ${wins.hard.toFixed(0)}.`);
  assert(wins.hard > wins.normal && wins.normal > wins.easy, 'AI levels should rank hard > normal > easy');
}
