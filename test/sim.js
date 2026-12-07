// Plays many random games through the engine and checks invariants.
// Run: node test/sim.js
const SW = require('../js/engine.js');
const assert = require('assert');

let squeezed = false;
function checkInvariants(s) {
  { // each race and power shows once in the pile, and isn't one a player holds (unless players are holding nearly everything)
    const held = [];
    s.players.forEach((p) => [p.active, p.declined, p.ghoul, p.spirit].forEach((x) => { if (x) held.push(x); }));
    const hr = new Set(held.map((x) => x.race)), hp = new Set(held.map((x) => x.power));
    const rids = s.combos.map((c) => c.race), pids = s.combos.map((c) => c.power);
    assert.strictEqual(new Set(rids).size, rids.length, 'same race twice in the pile');
    assert.strictEqual(new Set(pids).size, pids.length, 'same power twice in the pile');
    if (hr.size + s.combos.length + 1 > SW.RACES.length) squeezed = true;
    if (!squeezed) {
      assert(!rids.some((r) => hr.has(r)), 'a race in the pile is already in play');
      assert(!pids.some((r) => hp.has(r)), 'a power in the pile is already in play');
    }
  }
  for (const r of s.regions) {
    if (r.owner === null) assert.strictEqual(r.tokens, 0, 'unowned region has tokens');
    else assert(r.tokens >= 1, 'owned region has no tokens');
    if (r.terrain === 'water' && r.owner !== null) {
      const P = s.players[r.owner];
      assert((P.active && P.active.power === 'seafaring') || r.declined || (r.ghoul && P.ghoul && P.ghoul.power === 'seafaring'), 'non-seafaring owns water');
    }
  }
  s.players.forEach((p, i) => {
    assert(p.hand >= 0, 'negative hand');
    assert(Number.isFinite(p.coins));
    if (p.active && !p.ghoul) { // (a Ghoul army brings its own tokens, so the simple bound doesn't apply)
      const onBoard = s.regions.filter((r) => r.owner === i && !r.declined && !r.ghoul).reduce((a, r) => a + r.tokens, 0);
      // can't exceed what the combo has (+ skeleton extras, bounded loosely)
      assert(onBoard + p.hand <= SW.comboTokens(p.active) + 24, 'too many tokens'); // (bewitching adds a token each turn)
      assert(p.extra >= 0 && p.extra <= p.hand, 'extra tokens must be part of the hand');
    }
  });
}

function playGame(n) {
  const names = Array.from({ length: n }, (_, i) => 'P' + i);
  const s = SW.newGame(names);
  squeezed = false;
  let guard = 0;
  while (s.phase === 'play') {
    if (++guard > 5000) throw new Error('stuck');
    const pi = s.cur;
    const p = s.players[pi];
    let res;
    if (s.step === 'ghouls') {
      res = SW.apply(s, pi, { type: Math.random() < 0.7 ? 'startGhouls' : 'skipGhouls' });
    } else if (s.step === 'pick') {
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
      } else if (s.army === 'main' && SW.hasPower(s, pi, 'stout') && Math.random() < 0.3) {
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
  assert.strictEqual(s.players[1].coins, 5);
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
    s.combos[0] = { race: 'elves', power: 'alchemist', coins: 0 }; // (a fixed plain combo: random discounts would make the cost vary)
    SW.apply(s, 0, { type: 'pick', index: 0 });
    const info = SW.conquerInfo(s, 0, r.id);
    assert(info.ok && info.cost === 3, 'own declined region costs 2 + 1 token');
  }
}

// ---- v3: the rest of the base game's races and powers
{
  const plain = () => {
    const s = SW.newGame(['A', 'B']);
    s.regions.forEach((r) => { r.tribe = 0; r.magic = false; r.mine = false; r.cavern = false; if (r.terrain === 'water' || r.terrain === 'mountain') r.terrain = 'farmland'; });
    return s;
  };
  const start = (s, race, power, pi = 0) => { s.combos[0] = { race, power, coins: 0 }; assert(SW.apply(s, pi, { type: 'pick', index: 0 }).ok); return s; };
  const edge = (s) => s.regions.find((r) => r.border);
  const next = (s, r) => s.regions[r.nbrs.find((n) => s.regions[n].terrain !== 'water')];
  const act = (s, pi, a) => { const x = SW.apply(s, pi, a); assert(x.ok, `${JSON.stringify(a)}: ${x.error}`); return x; };
  const passTurn = (s, pi) => { act(s, pi, { type: 'doneConquest' }); const m = SW.activeRegions(s, pi); if (s.players[pi].hand && m.length) act(s, pi, { type: 'place', region: m[0].id, count: 99 }); act(s, pi, { type: 'endTurn' }); };
  const otherTurn = (s) => { act(s, 1, s.step === 'pick' ? { type: 'pick', index: 0 } : { type: 'startConquest' }); act(s, 1, { type: 'doneConquest' }); act(s, 1, { type: 'endTurn' }); };

  // Amazons: 4 extra tokens, only for conquest
  {
    const s = start(plain(), 'amazons', 'alchemist'); const p = s.players[0];
    assert.strictEqual(p.hand, 6 + 4 + 4); assert.strictEqual(p.extra, 4);
    act(s, 0, { type: 'conquer', region: edge(s).id });            // cost 2, paid from the extras first
    assert.strictEqual(p.extra, 2);
    act(s, 0, { type: 'doneConquest' });
    assert.strictEqual(p.extra, 0, 'unused extras go back in the box');
    assert.strictEqual(p.hand + s.regions.filter((r) => r.owner === 0).reduce((a, r) => a + r.tokens, 0), 6 + 4, 'the extras that conquered go back to the box: total is just the base tokens');
  }
  // Dwarves: +1 per mine, also in decline
  {
    const s = start(plain(), 'dwarves', 'alchemist'); const r = edge(s); r.mine = true;
    act(s, 0, { type: 'conquer', region: r.id }); const before = s.players[0].coins; passTurn(s, 0);
    assert.strictEqual(s.players[0].coins - before, 1 + 1 + 2, 'region + mine + Alchemist');
    otherTurn(s);
    act(s, 0, { type: 'decline' }); // next turn: decline straight away (scores the 1 region + 1 mine)
    assert(s.players[0].declined && r.declined);
  }
  // Ghouls stay active in decline and keep conquering
  {
    const s = start(plain(), 'ghouls', 'alchemist'); const a = edge(s); const b = next(s, a);
    act(s, 0, { type: 'conquer', region: a.id }); act(s, 0, { type: 'conquer', region: b.id });
    act(s, 0, { type: 'doneConquest' }); act(s, 0, { type: 'place', region: a.id, count: 99 }); act(s, 0, { type: 'endTurn' });
    const tokens = a.tokens + b.tokens; otherTurn(s);
    act(s, 0, { type: 'decline' });
    assert(s.players[0].ghoul && !s.players[0].declined && a.ghoul && b.ghoul && !a.declined);
    assert.strictEqual(a.tokens + b.tokens, tokens, 'Ghouls keep every token');
    otherTurn(s); // (player 1 again after A's decline)
    assert.strictEqual(s.cur, 0); assert.strictEqual(s.step, 'ghouls', 'the Ghouls get their own phase');
    act(s, 0, { type: 'startGhouls' });
    assert.strictEqual(s.players[0].hand, tokens - 2);
    const c = [a, b].flatMap((r) => r.nbrs).map((n) => s.regions[n]).find((r) => r.owner === null && r.terrain !== 'water');
    const info = SW.conquerInfo(s, 0, c.id); assert(info.ok);
    act(s, 0, { type: 'conquer', region: c.id });
    assert(c.ghoul && c.owner === 0, 'new regions join the Ghoul army');
    act(s, 0, { type: 'doneConquest' }); act(s, 0, { type: 'place', region: a.id, count: 99 }); act(s, 0, { type: 'endTurn' });
    assert.strictEqual(s.step, 'pick', 'then a new race is picked'); assert.strictEqual(s.cur, 0);
    act(s, 0, { type: 'pick', index: 0 });
    assert.strictEqual(SW.armyOf(s, 0).race, s.players[0].active.race);
    assert(SW.conquerInfo(s, 1, a.id).cost >= a.tokens, 'Ghoul tokens defend'); // (>= allows for the rival's own discounts)
  }
  // Sorcerers bewitch a lone enemy token (once per turn); the Sorcerer token is free (from the box), the enemy token goes home
  {
    const s = plain(); start(s, 'humans', 'alchemist', 0); const a = edge(s); act(s, 0, { type: 'conquer', region: a.id }); passTurn(s, 0);
    start(s, 'sorcerers', 'flying', 1);
    a.tokens = 1;
    const c = a.nbrs.map((n) => s.regions[n]).find((r) => r.owner === null && r.terrain !== 'water');
    act(s, 1, { type: 'conquer', region: c.id });
    s.players[1].hand = 0; // no token in hand at all: the bewitching must still work
    const hand0 = s.players[0].hand;
    assert(SW.bewitchInfo(s, 1, a.id).ok, 'a lone token next to the Sorcerers can be bewitched');
    act(s, 1, { type: 'bewitch', region: a.id });
    assert.strictEqual(a.owner, 1); assert.strictEqual(a.tokens, 1); assert.strictEqual(s.players[1].hand, 0, 'the new token is free');
    assert.strictEqual(s.players[0].hand, hand0 + 1, 'enemy token returned');
    assert(!SW.apply(s, 1, { type: 'bewitch', region: a.id }).ok, 'only once per turn');
  }
  // ... but without Flying a Sorcerer cannot bewitch as its very first conquest
  {
    const s = plain(); start(s, 'humans', 'alchemist', 0); const a = edge(s); act(s, 0, { type: 'conquer', region: a.id }); passTurn(s, 0);
    start(s, 'sorcerers', 'alchemist', 1); a.tokens = 1;
    assert(!SW.bewitchInfo(s, 1, a.id).ok, 'no bewitching as the first conquest');
  }
  // Dragon Master: 1 token, then immune
  {
    const s = plain(); start(s, 'humans', 'alchemist', 0); const a = edge(s); act(s, 0, { type: 'conquer', region: a.id }); act(s, 0, { type: 'doneConquest' }); act(s, 0, { type: 'place', region: a.id, count: 99 }); act(s, 0, { type: 'endTurn' });
    start(s, 'humans', 'dragon', 1);
    assert(SW.conquerInfo(s, 1, a.id).cost > 3);
    const hand = s.players[1].hand; act(s, 1, { type: 'conquer', region: a.id, dragon: true });
    assert.strictEqual(s.players[1].hand, hand - 1); assert(a.dragon && a.owner === 1);
    assert(!SW.apply(s, 1, { type: 'conquer', region: next(s, a).id, dragon: true }).ok, 'one flight per turn');
    passTurn(s, 1); assert(a.dragon, 'guarded until their next turn');
    act(s, 0, { type: 'startConquest' }); assert(!SW.conquerInfo(s, 0, a.id).ok, 'cannot be attacked while the Dragon guards it');
  }
  // Heroic / Bivouacking / Fortified protect regions
  {
    const s = plain(); start(s, 'humans', 'heroic', 0); const a = edge(s); act(s, 0, { type: 'conquer', region: a.id }); act(s, 0, { type: 'doneConquest' });
    act(s, 0, { type: 'hero', region: a.id }); assert(a.hero); act(s, 0, { type: 'place', region: a.id, count: 99 }); act(s, 0, { type: 'endTurn' });
    start(s, 'ratmen', 'flying', 1); assert(!SW.conquerInfo(s, 1, a.id).ok, 'Heroes make a region immune');
  }
  {
    const s = plain(); start(s, 'humans', 'bivouacking', 0); const a = edge(s); act(s, 0, { type: 'conquer', region: a.id }); act(s, 0, { type: 'doneConquest' });
    act(s, 0, { type: 'camp', region: a.id }); act(s, 0, { type: 'place', region: a.id, count: 99 }); const tok = a.tokens; act(s, 0, { type: 'endTurn' });
    start(s, 'ratmen', 'flying', 1); assert.strictEqual(SW.conquerInfo(s, 1, a.id).cost, 2 + tok + 1, 'an encampment adds +1 defence');
  }
  {
    const s = plain(); start(s, 'humans', 'fortified', 0); const a = edge(s); a.terrain = 'farmland'; act(s, 0, { type: 'conquer', region: a.id }); act(s, 0, { type: 'doneConquest' });
    act(s, 0, { type: 'fort', region: a.id }); assert(!SW.apply(s, 0, { type: 'fort', region: a.id }).ok, 'one fortress per turn');
    act(s, 0, { type: 'place', region: a.id, count: 99 }); const tok = a.tokens; const before = s.players[0].coins; act(s, 0, { type: 'endTurn' });
    assert.strictEqual(s.players[0].coins - before, 1 + 1 + 1, 'region + Humans farmland + fortress');
    start(s, 'ratmen', 'flying', 1); assert.strictEqual(SW.conquerInfo(s, 1, a.id).cost, 2 + tok + 1, 'a fortress adds +1 defence');
  }
  // Diplomat: peace with someone you did not attack
  {
    const s = plain(); start(s, 'humans', 'diplomat', 0); const a = edge(s); act(s, 0, { type: 'conquer', region: a.id }); act(s, 0, { type: 'doneConquest' });
    act(s, 0, { type: 'truce', target: 1 }); act(s, 0, { type: 'place', region: a.id, count: 99 }); act(s, 0, { type: 'endTurn' });
    start(s, 'ratmen', 'flying', 1); assert(!SW.conquerInfo(s, 1, a.id).ok, 'cannot attack your peace partner');
  }
  // Spirit: declines without using the decline slot
  {
    const s = plain(); start(s, 'humans', 'alchemist', 0); const a = edge(s); act(s, 0, { type: 'conquer', region: a.id }); passTurn(s, 0); otherTurn(s);
    act(s, 0, { type: 'decline' }); assert(s.players[0].declined && a.declined && !a.spirit);
    otherTurn(s);
    start(s, 'elves', 'spirit', 0); const b = s.regions.find((r) => r.border && r.owner === null);
    act(s, 0, { type: 'conquer', region: b.id }); act(s, 0, { type: 'doneConquest' }); act(s, 0, { type: 'place', region: b.id, count: 99 }); act(s, 0, { type: 'endTurn' });
    otherTurn(s); act(s, 0, { type: 'decline' });
    assert(b.declined && b.spirit && s.players[0].spirit, 'the Spirit fades on its own slot');
    assert(a.declined && s.players[0].declined, 'the older declined race survives');
  }
  // Underworld: caverns are adjacent to each other and cost 1 less
  {
    const s = plain(); start(s, 'humans', 'underworld', 0);
    const caves = s.regions.filter((r) => r.terrain !== 'water').slice(0, 20); const c1 = edge(s); c1.cavern = true;
    const far = s.regions.find((r) => !c1.nbrs.includes(r.id) && r !== c1 && r.terrain !== 'water'); far.cavern = true;
    act(s, 0, { type: 'conquer', region: c1.id });
    const info = SW.conquerInfo(s, 0, far.id); assert(info.ok, 'jump to a faraway cavern'); assert.strictEqual(info.cost, 1, '2 − 1 for a cavern');
  }
  // Tritons: coast counts as water
  {
    const s = plain(); start(s, 'tritons', 'alchemist', 0); const a = edge(s);
    assert.strictEqual(SW.conquerInfo(s, 0, a.id).cost, 1, 'coastal region costs 1 less');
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
    assert.strictEqual(R.length, SW.SIZES[n], 'region count');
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
  assert(wins.hard > wins.easy * 1.4 && wins.normal > wins.easy * 1.4, 'easy AI should be clearly weaker');
}
