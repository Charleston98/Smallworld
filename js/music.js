/* Small Realms – background music. A shuffled playlist that starts on the first tap/click (browsers block
 * autoplay), remembers whether you muted it, and is controlled by any element with class "musicbtn". */
(function () {
  'use strict';
  const TRACKS = [
    ['Cave Memories', 'cave-memories'], ['Forest Myths', 'forest-myths'], ["Genie's Bane", 'genies-bane'],
    ['Marching to Liberty', 'marching-to-liberty'], ['Shapes on the Wind', 'shapes-on-the-wind'],
  ];
  const KEY = 'sr-music', VOL = 0.35;
  let on = localStorage.getItem(KEY) !== 'off', started = false, order = [], pos = -1;
  const audio = new Audio();
  const RATE = 0.9; // 10% slower than the recordings; the pitch is kept (preservesPitch is the browser default)
  audio.preload = 'none'; audio.volume = VOL; audio.defaultPlaybackRate = RATE; audio.playbackRate = RATE; audio.preservesPitch = true;

  function shuffle() {
    order = TRACKS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    pos = -1;
  }
  const current = () => (pos >= 0 ? TRACKS[order[pos]] : null);

  function paint() {
    const t = current();
    document.querySelectorAll('.musicbtn').forEach((b) => {
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.title = on ? `Music on${t ? ': ' + t[0] : ''} (click to mute)` : 'Music off (click to play)';
      b.querySelector('.ml').textContent = on ? 'Music' : 'Muted';
    });
  }

  function next() {
    if (!order.length || pos >= order.length - 1) shuffle();
    pos++;
    audio.src = `assets/music/${TRACKS[order[pos]][1]}.mp3`;
    audio.defaultPlaybackRate = RATE; audio.playbackRate = RATE;
    const p = audio.play(); if (p && p.catch) p.catch(() => { started = false; }); // blocked: wait for another gesture
    paint();
  }
  audio.addEventListener('ended', next);

  function start() {
    if (!on || started) return;
    started = true; next();
  }
  function set(v) {
    on = v; localStorage.setItem(KEY, on ? 'on' : 'off');
    if (!on) audio.pause(); else if (!started || audio.ended || !audio.src) { started = false; start(); } else audio.play().catch(() => {});
    paint();
  }

  document.addEventListener('pointerdown', () => start(), { once: false, capture: true });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.musicbtn');
    if (!b) return;
    if (e.shiftKey && on) { next(); return; } // shift-click skips the track
    set(!on);
  });
  // buttons are re-rendered with the screen, so repaint whenever the DOM changes
  new MutationObserver(() => { if (document.querySelector('.musicbtn:not([data-p])')) { document.querySelectorAll('.musicbtn').forEach((b) => b.setAttribute('data-p', '1')); paint(); } }).observe(document.body, { childList: true, subtree: true });

  window.SRMusic = { audio, set, next, get on() { return on; }, TRACKS };
})();
