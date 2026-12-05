/* Small Realms – sound effects, synthesised with the Web Audio API (no audio files to download).
 * Button/card clicks play a tick; everything that happens in the game log (conquests, dice, scores, turns)
 * plays its own sound, for every player's moves. Toggle with any .sfxbtn; the choice is remembered. */
(function () {
  'use strict';
  const KEY = 'sr-sfx';
  let on = localStorage.getItem(KEY) !== 'off', ctx = null, master = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    return ctx;
  }
  function tone(freq, t0, dur, type, vol, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(t0, dur, vol, lowpass) {
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass || 1800;
    const g = ctx.createGain(); g.gain.value = vol || 0.25;
    s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }

  const SOUNDS = {
    click: (t) => { tone(1500, t, 0.04, 'sine', 0.16); },
    tap: (t) => { tone(700, t, 0.05, 'triangle', 0.18); },
    conquer: (t) => { tone(150, t, 0.2, 'sine', 0.5, 55); noise(t, 0.12, 0.3, 900); },
    coin: (t) => { tone(988, t, 0.09, 'triangle', 0.22); tone(1319, t + 0.08, 0.16, 'triangle', 0.22); },
    dice: (t) => { for (let i = 0; i < 6; i++) noise(t + i * 0.055 + Math.random() * 0.015, 0.03, 0.3, 2600); tone(330, t + 0.36, 0.12, 'triangle', 0.15); },
    pick: (t) => { [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.07, 0.14, 'triangle', 0.2)); },
    decline: (t) => { tone(392, t, 0.18, 'triangle', 0.2); tone(262, t + 0.15, 0.3, 'triangle', 0.2); },
    magic: (t) => { [880, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.06, 0.25, 'sine', 0.14)); },
    build: (t) => { noise(t, 0.08, 0.3, 700); tone(220, t, 0.12, 'square', 0.1, 150); },
    turn: (t) => { tone(659, t, 0.35, 'sine', 0.2); tone(988, t + 0.12, 0.5, 'sine', 0.15); },
    win: (t) => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.13, 0.4, 'triangle', 0.22)); },
    error: (t) => { tone(130, t, 0.14, 'square', 0.12); },
  };
  let lastAt = {};
  function play(name) {
    if (!on || !SOUNDS[name] || !ensure()) return;
    const now = performance.now(); if (now - (lastAt[name] || 0) < 45) return; lastAt[name] = now; // no machine-gunning
    SOUNDS[name](ctx.currentTime + 0.005);
  }

  function paint() {
    document.querySelectorAll('.sfxbtn').forEach((b) => {
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.title = on ? 'Sound effects on (click to mute)' : 'Sound effects off (click to enable)';
      b.querySelector('.ml').textContent = on ? 'Effects' : 'No effects';
    });
  }
  function set(v) { on = v; localStorage.setItem(KEY, on ? 'on' : 'off'); paint(); if (on) play('click'); }

  // UI clicks
  document.addEventListener('pointerdown', (e) => {
    const t = e.target.closest && e.target.closest('button, .cchip, [data-act], [data-pick]');
    if (!t || t.classList.contains('sfxbtn') || t.classList.contains('musicbtn') || t.disabled) { ensure(); return; }
    play('click');
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.sfxbtn'); if (b) { set(!on); return; }
    if (e.target.closest && e.target.closest('.hex')) play('tap');
  });

  // game-log driven sounds
  const RULES = [
    [/Game over/, 'win'], [/bewitches|Dragon swoops|makes peace|fade away|rise and gather|refuse to lie/, 'magic'],
    [/rolls the reinforcement die/, 'dice'], [/conquers/, 'conquer'], [/scores \+/, 'coin'], [/builds a fortress|Hero|encampment/, 'build'],
    [/sends the .* into decline|wipes out/, 'decline'], [/ takes .* \(\d+ tokens\)/, 'pick'], [/'s turn \(round/, 'turn'],
  ];
  let seen = -1;
  function onLog(el) {
    const lines = [...el.children].map((c) => c.textContent);
    if (seen < 0 || lines.length < seen) { seen = lines.length; return; } // first look / new game: stay quiet
    const fresh = lines.slice(seen); seen = lines.length;
    // one sound per kind per batch, so a rejoin or a long AI turn does not turn into noise
    const kinds = new Set();
    fresh.slice(-6).forEach((l) => { for (const [re, k] of RULES) if (re.test(l)) { kinds.add(k); break; } });
    let delay = 0; kinds.forEach((k) => { setTimeout(() => play(k), delay); delay += 90; });
  }
  new MutationObserver(() => {
    const el = document.getElementById('log');
    if (!el) { seen = -1; } else onLog(el);
    if (document.querySelector('.sfxbtn:not([data-p])')) { document.querySelectorAll('.sfxbtn').forEach((b) => b.setAttribute('data-p', '1')); paint(); }
    document.querySelectorAll('.toast:not([data-s])').forEach((t) => { t.setAttribute('data-s', '1'); if (!t.classList.contains('info')) play('error'); });
  }).observe(document.body, { childList: true, subtree: true });

  window.SRSfx = { play, set, get on() { return on; } };
})();
