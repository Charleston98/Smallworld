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
  assert.strictEqual(s.players[0].coins, 5);
  assert.strictEqual(s.combos.length, 6);
  // picking slot 2 puts a coin on slots 0 and 1
  SW.apply(s, 0, { type: 'pick', index: 2 });
  assert.strictEqual(s.players[0].coins, 3);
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
console.log('Targeted checks passed.');
