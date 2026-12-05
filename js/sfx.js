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
  function noise(t0, dur, vol, freq, q, type) {
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq || 1800; if (q) f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = vol || 0.25;
    s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }
  /** plucked string (Karplus-Strong): a lute / harp */
  function pluck(freq, t0, vol, dur, bright) {
    const sr = ctx.sampleRate, N = Math.round(sr / freq), len = Math.floor(sr * (dur || 0.9)), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const ring = new Float32Array(N); for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
    const damp = bright || 0.5;
    for (let i = 0; i < len; i++) { const j = i % N, k = (i + 1) % N; d[i] = ring[j]; ring[j] = (ring[j] * (1 - damp) + ring[k] * damp) * 0.996; }
    const s = ctx.createBufferSource(); s.buffer = buf; const g = ctx.createGain(); g.gain.value = vol || 0.4;
    s.connect(g); g.connect(master); s.start(t0);
  }
  /** a bright, slightly out-of-tune metallic ring: coins, anvils, bells */
  function metal(freq, t0, dur, vol) {
    [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(freq * m, t0, dur / (1 + i * 0.7), 'sine', (vol || 0.2) / (1 + i * 0.8)));
  }
  /** brass: filtered sawtooth with a slow attack */
  function horn(freq, t0, dur, vol) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(freq * 0.985, t0); o.frequency.linearRampToValueAtTime(freq, t0 + 0.06);
    f.type = 'lowpass'; f.frequency.setValueAtTime(500, t0); f.frequency.linearRampToValueAtTime(1700, t0 + 0.12); f.Q.value = 2;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.07); g.gain.setValueAtTime(vol || 0.2, t0 + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f); f.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function drum(t0, vol, pitch) { tone(pitch || 95, t0, 0.35, 'sine', vol || 0.6, 42); noise(t0, 0.08, (vol || 0.6) * 0.3, 500); }

  // D dorian lute notes
  const D3 = 146.8, A3 = 220, D4 = 293.7, F4 = 349.2, G4 = 392, A4 = 440, C5 = 523.3, D5 = 587.3;

  const SOUNDS = {
    click: (t) => { noise(t, 0.035, 0.55, 1400, 4, 'bandpass'); tone(330, t, 0.05, 'triangle', 0.12, 220); }, // a knock on wood
    tap: (t) => { pluck(D4, t, 0.3, 0.35, 0.6); },
    conquer: (t) => { drum(t, 0.7, 90); noise(t + 0.02, 0.18, 0.25, 3200, 1, 'highpass'); metal(1800, t + 0.02, 0.35, 0.09); }, // drum, then steel on shield
    coin: (t) => { metal(2300, t, 0.3, 0.14); metal(3100, t + 0.07, 0.4, 0.12); },
    dice: (t) => { for (let i = 0; i < 7; i++) noise(t + i * 0.05 + Math.random() * 0.02, 0.04, 0.5, 1100 + Math.random() * 500, 3, 'bandpass'); drum(t + 0.4, 0.25, 150); },
    pick: (t) => { [D4, F4, A4, D5].forEach((f, i) => pluck(f, t + i * 0.075, 0.32, 0.8, 0.5)); },
    decline: (t) => { pluck(A3, t, 0.4, 0.8, 0.45); pluck(F4 * 0.5, t + 0.18, 0.4, 1.0, 0.45); pluck(D3, t + 0.4, 0.45, 1.2, 0.4); },
    magic: (t) => { [D4, A4, D5, C5 * 1.5].forEach((f, i) => { pluck(f, t + i * 0.09, 0.22, 1.2, 0.35); }); metal(1568, t + 0.25, 0.8, 0.07); },
    build: (t) => { noise(t, 0.05, 0.6, 900); metal(900, t, 0.5, 0.18); noise(t + 0.22, 0.05, 0.6, 900); metal(1000, t + 0.22, 0.5, 0.15); }, // hammer on anvil
    turn: (t) => { horn(D3 * 2, t, 0.28, 0.18); horn(A3 * 2, t + 0.3, 0.55, 0.2); },
    win: (t) => { horn(D3 * 2, t, 0.3, 0.2); horn(A3 * 2, t + 0.28, 0.3, 0.2); horn(D4 * 2, t + 0.56, 0.9, 0.22); horn(F4 * 2, t + 0.56, 0.9, 0.14); drum(t + 0.56, 0.5, 80); },
    error: (t) => { tone(110, t, 0.15, 'triangle', 0.25, 70); noise(t, 0.05, 0.3, 400); }, // a dull thud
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
