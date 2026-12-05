/* Small Realms – computer players.
 * SWAI.decide(state, playerIndex, level) returns ONE action for the current step (the same
 * action objects a human would send), so the host just calls it repeatedly with a short delay.
 * Levels: 'easy' (sloppy, forgets to decline), 'normal', 'hard' (sharper valuations, defends, declines at the right time). */
(function (root) {
  'use strict';
  const SW = root.SW || (typeof require !== 'undefined' ? require('./engine.js') : null);

  const NOISE = { easy: 2.6, normal: 0.9, hard: 0.15 };
  const rnd = () => Math.random();

  // how much further a race / power stretches its tokens (fraction of extra conquests)
  const STRETCH = {
    race: { halflings: 0.2, giants: 0.2, tritons: 0.2, skeletons: 0.15, elves: 0.2, ghouls: 0.1, trolls: 0.15, amazons: 0.55, sorcerers: 0.2 },
    power: { commando: 0.4, flying: 0.05, berserk: 0.1, mounted: 0.2, seafaring: 0.1, stout: 0.05, dragon: 0.25, underworld: 0.1, heroic: 0.1, bivouacking: 0.05, diplomat: 0.05, spirit: 0.15 },
  };
  // fraction of regions that earn an extra coin (rough, terrain is ~1/6 of the map)
  const BONUS = {
    race: { humans: 0.17, dwarves: 0.08, orcs: 0.4, wizards: 0.08 },
    power: { forest: 0.25, hill: 0.25, swamp: 0.25, merchant: 0.55, pillaging: 0.45 },
  };
  const FLAT = { alchemist: 2, wealthy: 2.4, fortified: 1.6 };

  const turnsLeft = (s) => s.maxRounds - s.round + 1;

  function comboValue(s, c, i, level) {
    const T = SW.comboTokens(c);
    const stretch = 1 + (STRETCH.race[c.race] || 0) + (STRETCH.power[c.power] || 0);
    const E = (T * stretch) / 2.4; // regions it will probably hold
    const per = E * (1 + (BONUS.race[c.race] || 0) + (BONUS.power[c.power] || 0)) + (FLAT[c.power] || 0);
    const turns = Math.min(3, turnsLeft(s));
    const v = per * turns + c.coins - i;
    return v + (rnd() - 0.5) * 2 * NOISE[level];
  }

  function bestPick(s, pi, level) {
    const p = s.players[pi];
    let best = -1, bv = -Infinity;
    s.combos.forEach((c, i) => {
      if (p.coins < i) return;
      const v = comboValue(s, c, i, level);
      if (v > bv) { bv = v; best = i; }
    });
    return best < 0 ? 0 : best;
  }

  /** value of taking region r (higher is better) */
  function regionValue(s, pi, r, info, level) {
    const A = SW.armyOf(s, pi);
    if (!A) return 0;
    if (r.owner === pi) return 0.1; // our own declined region: no new coin, only a way through
    let v = 1; // the coin it scores every turn
    if (r.owner !== null || r.tribe) { // occupied: orcs / pillaging pay out
      if (A.race === 'orcs') v += 1;
      if (A.power === 'pillaging') v += 1;
    }
    if (r.tribe) v += 0.3;
    if (A.race === 'humans' && r.terrain === 'farmland') v += 1;
    if (A.race === 'dwarves' && r.mine) v += 1.5;
    if (A.power === 'underworld' && r.cavern) v += 0.3;
    if (A.race === 'wizards' && r.magic) v += 1.5;
    if (A.power === 'forest' && r.terrain === 'forest') v += 1;
    if (A.power === 'hill' && r.terrain === 'hill') v += 1;
    if (A.power === 'swamp' && r.terrain === 'swamp') v += 1;
    if (r.owner !== null && r.owner !== pi) v += r.declined ? 0.2 : 0.8; // hurting a rival is a coin swing
    if (level === 'hard') { // keep a path open: prefer regions with plenty of unowned neighbours
      v += 0.15 * r.nbrs.filter((n) => s.regions[n].owner === null && s.regions[n].terrain !== 'water').length;
    }
    return v;
  }

  function conquerOptions(s, pi, level) {
    const p = s.players[pi];
    return s.regions
      .map((r) => ({ r, info: SW.conquerInfo(s, pi, r.id) }))
      .filter((o) => o.info.ok)
      .map((o) => ({ ...o, score: regionValue(s, pi, o.r, o.info, level) * 2 - o.info.cost + (rnd() - 0.5) * 2 * NOISE[level] * 0.5 }))
      .sort((a, b) => b.score - a.score);
  }

  const gatherable = (s, pi) => SW.activeRegions(s, pi).reduce((a, r) => a + r.tokens - 1, 0);

  function threat(s, pi, r) { // how many rivals' active regions touch this one
    return r.nbrs.filter((n) => { const o = s.regions[n]; return o.owner !== null && o.owner !== pi && !o.declined; }).length;
  }

  const count = (s, pi, key) => s.regions.filter((r) => r[key] && r.owner === pi).length;

  /** optional once-a-turn power actions during redeploy (fortress, heroes, encampments, peace) */
  function special(s, pi, level) {
    if (s.army !== 'main') return null;
    const mine = SW.activeRegions(s, pi);
    if (!mine.length) return null;
    if (level === 'easy' && rnd() < 0.5) return null;
    const byThreat = (list) => list.slice().sort((a, b) => (threat(s, pi, b) - threat(s, pi, a)) || (b.tokens - a.tokens));
    if (SW.hasPower(s, pi, 'fortified') && !s.stats.fort && count(s, pi, 'fort') < 6) {
      const c = byThreat(mine.filter((r) => !r.fort))[0];
      if (c) return { type: 'fort', region: c.id };
    }
    if (SW.hasPower(s, pi, 'heroic') && count(s, pi, 'hero') < 2) {
      const c = byThreat(mine.filter((r) => !r.hero))[0];
      if (c) return { type: 'hero', region: c.id };
    }
    if (SW.hasPower(s, pi, 'bivouacking') && count(s, pi, 'camp') < Math.min(5, mine.length)) {
      const c = byThreat(mine.filter((r) => !r.camp))[0];
      if (c && (threat(s, pi, c) > 0 || level !== 'hard')) return { type: 'camp', region: c.id };
    }
    if (SW.hasPower(s, pi, 'diplomat') && !s.stats.truce) {
      const danger = (j) => mine.reduce((t, r) => t + r.nbrs.filter((n) => s.regions[n].owner === j && !s.regions[n].declined).length, 0);
      const c = s.players.map((_, j) => j).filter((j) => j !== pi && !s.stats.attacked.includes(j)).sort((x, y) => danger(y) - danger(x))[0];
      if (c !== undefined && danger(c) > 0) return { type: 'truce', target: c };
    }
    return null;
  }

  /** run `fn` as if the Ghoul army were acting (conquerInfo & co. depend on s.army) */
  function asGhouls(s, fn) { const was = s.army; s.army = 'ghoul'; try { return fn(); } finally { s.army = was; } }

  function decide(s, pi, level) {
    level = NOISE[level] !== undefined ? level : 'normal';
    const p = s.players[pi];

    if (s.step === 'ghouls') {
      const pool = SW.ghoulRegions(s, pi).reduce((t, r) => t + r.tokens - 1, 0) + p.hand;
      const opts = asGhouls(s, () => conquerOptions(s, pi, level).filter((o) => o.info.cost <= pool + 2));
      return { type: pool >= 2 && opts.length ? 'startGhouls' : 'skipGhouls' };
    }

    if (s.step === 'pick') return { type: 'pick', index: bestPick(s, pi, level) };

    if (s.step === 'choose') {
      // an existing race: keep conquering, or put it into decline once it has run out of steam
      const T = turnsLeft(s);
      const pool = gatherable(s, pi) + p.hand + (p.active && p.active.race === 'amazons' ? 4 : 0);
      const held = SW.activeRegions(s, pi).length;
      const opts = conquerOptions(s, pi, level).filter((o) => o.info.cost <= pool + 2);
      if (T <= 1) return { type: 'startConquest' }; // last turn: a new race would never get to play
      const fresh = Math.max(0, ...s.combos.map((c, i) => (p.coins >= i ? SW.comboTokens(c) : 0)));
      let decline;
      if (level === 'easy') decline = (!opts.length || pool <= 1) && rnd() < 0.5;
      else {
        // spent: it can take at most about one region this turn, while a fresh race would sweep several
        const frees = p.active && (p.active.race === 'ghouls' || p.active.power === 'spirit'); // declining costs them little
        const spent = pool <= (level === 'hard' ? 3 : 2) + (frees ? 2 : 0) || !opts.length;
        const outclassed = level === 'hard' && T >= 3 && pool * 2.2 < fresh && held >= 3;
        decline = spent || outclassed;
      }
      return { type: decline ? 'decline' : 'startConquest' };
    }

    if (s.step === 'conquer') {
      if (SW.hasRace(s, pi, 'sorcerers') && !s.stats.bewitched && p.hand >= 1 && (level !== 'easy' || rnd() < 0.6)) {
        const t = s.regions.filter((r) => SW.bewitchInfo(s, pi, r.id).ok)
          .map((r) => ({ r, v: regionValue(s, pi, r, null, level) })).sort((x, y) => y.v - x.v)[0];
        if (t) return { type: 'bewitch', region: t.r.id };
      }
      if (SW.hasPower(s, pi, 'dragon') && !s.stats.dragon && p.hand >= 1) {
        const t = conquerOptions(s, pi, level).map((o) => ({ o, v: o.score + o.info.cost * 0.7 + o.r.tokens * 0.3 })).sort((x, y) => y.v - x.v)[0];
        if (t) return { type: 'conquer', region: t.o.r.id, dragon: true };
      }
      const opts = conquerOptions(s, pi, level);
      const afford = opts.filter((o) => o.info.cost <= p.hand);
      if (afford.length) return { type: 'conquer', region: afford[0].r.id };
      // can't pay for anything: the die costs nothing when it fails, so roll for the cheapest shortfall
      const rollable = opts.filter((o) => SW.canRoll(s, pi, o.info.cost) && o.info.cost - p.hand <= 3)
        .sort((a, b) => (a.info.cost - p.hand) - (b.info.cost - p.hand) || b.score - a.score);
      if (rollable.length && (level !== 'easy' || rnd() < 0.7)) return { type: 'conquer', region: rollable[0].r.id, roll: true };
      return { type: 'doneConquest' };
    }

    if (s.step === 'redeploy') {
      const mine = SW.activeRegions(s, pi);
      if (p.hand > 0 && mine.length) {
        let target;
        if (level === 'easy') target = mine[Math.floor(rnd() * mine.length)];
        else {
          // reinforce the most exposed region that is thinnest
          target = mine.slice().sort((a, b) => (threat(s, pi, b) - threat(s, pi, a)) || (a.tokens - b.tokens))[0];
          if (!threat(s, pi, target)) target = mine.slice().sort((a, b) => a.tokens - b.tokens)[0];
        }
        const exposed = mine.filter((r) => threat(s, pi, r) > 0).length || 1;
        return { type: 'place', region: target.id, count: Math.max(1, Math.ceil(p.hand / Math.min(2, exposed))) };
      }
      const sp = special(s, pi, level);
      if (sp) return sp;
      if (s.army === 'main' && SW.hasPower(s, pi, 'stout') && level === 'hard' && turnsLeft(s) >= 3 && mine.length >= 6) return { type: 'decline' };
      return { type: 'endTurn' };
    }
    return null;
  }

  const api = { decide, LEVELS: ['easy', 'normal', 'hard'], NAMES: ['Mordred', 'Isolde', 'Bran', 'Gwen', 'Ulric', 'Maud', 'Osric', 'Edda'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SWAI = api;
})(typeof window !== 'undefined' ? window : globalThis);
