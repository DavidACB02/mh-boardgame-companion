/* ============================================================
   THEME ENGINE — Transición progresiva entre biomas
   ============================================================ */

const MHWTheme = (() => {
  const THEMES = ['ancient-forest', 'wildspire-waste', 'iceborne'];

  // CSS de cada tema extra que necesitamos cargar dinámicamente
  const THEME_CSS = {
    'ancient-forest': 'src/themes/ancient-forest.css',
    'wildspire-waste': 'src/themes/wildspire-iceborne.css',
    'iceborne':        'src/themes/wildspire-iceborne.css',
  };

  let _current = 'ancient-forest';
  let _transitioning = false;

  // ── Partículas ────────────────────────────────────────────
  const PARTICLE_CONFIG = {
    'ancient-forest':  { count: 18, minSize: 2, maxSize: 5, minDur: 8, maxDur: 18 },
    'wildspire-waste': { count: 12, minSize: 1, maxSize: 3, minDur: 5, maxDur: 12 },
    'iceborne':        { count: 25, minSize: 1, maxSize: 4, minDur: 10, maxDur: 22 },
  };

  function _spawnParticles(theme) {
    const container = document.getElementById('particles');
    if (!container) return;
    container.innerHTML = '';

    const cfg = PARTICLE_CONFIG[theme];
    for (let i = 0; i < cfg.count; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const size = cfg.minSize + Math.random() * (cfg.maxSize - cfg.minSize);
      const dur  = cfg.minDur  + Math.random() * (cfg.maxDur  - cfg.minDur);
      const delay = Math.random() * dur;
      const left  = Math.random() * 100;
      const dx    = (Math.random() - 0.5) * 80;

      p.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        left: ${left}%;
        bottom: -${size}px;
        animation-duration: ${dur}s;
        animation-delay: -${delay}s;
        --dx: ${dx}px;
      `;
      container.appendChild(p);
    }
  }

  // ── Transición principal ──────────────────────────────────
  function applyTheme(theme, instant = false) {
    if (!THEMES.includes(theme)) return;
    if (theme === _current && !instant) return;
    if (_transitioning && !instant) return;

    _transitioning = true;
    const body = document.body;
    const duration = instant ? 0 : 1200;

    // 1. Fade out la atmósfera
    const atm = document.getElementById('atmosphere');
    if (atm && !instant) {
      atm.style.transition = `opacity ${duration / 2}ms ease`;
      atm.style.opacity = '0';
    }

    setTimeout(() => {
      // 2. Cambiar data-theme (dispara el CSS del nuevo tema)
      body.dataset.theme = theme;
      _current = theme;

      // 3. Regenerar partículas
      _spawnParticles(theme);

      // 4. Fade in
      if (atm && !instant) {
        atm.style.opacity = '1';
      }

      // 5. Notificar
      MHW.setTheme(theme);

      // 6. Sincronizar música de exploración si estamos en esa fase
      const phase = MHW.get('session.phase');
      if (phase === 'gathering' || phase === 'exploring') {
        MHWMusic.playExplore(theme);
      }

      // 7. Actualizar botones del theme-switch
      document.querySelectorAll('.theme-opt').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === theme);
      });

      setTimeout(() => { _transitioning = false; }, 200);

    }, instant ? 0 : duration / 2);
  }

  function getCurrentTheme() { return _current; }

  function init() {
    const saved = MHW.get('ui.theme') || 'ancient-forest';
    applyTheme(saved, true);

    // Wire theme-switch buttons
    document.getElementById('theme-switch')?.addEventListener('click', e => {
      const btn = e.target.closest('.theme-opt');
      if (btn) applyTheme(btn.dataset.theme);
    });
  }

  return { init, applyTheme, getCurrentTheme };
})();
