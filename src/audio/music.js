/* ============================================================
   MUSIC ENGINE
   Gestiona el audio de fondo sincronizado con bioma y fase
   ============================================================ */

const MHWMusic = (() => {
  const audio = document.getElementById('audio-player');

  // ── Mapa de pistas ────────────────────────────────────────
  // Estructura esperada en /music/
  //   /music/new/menu.mp3          (MH Tri menu para todos)
  //   /music/new/explore-forest.mp3
  //   /music/new/explore-waste.mp3
  //   /music/new/explore-ice.mp3
  //   /music/new/combat-great-jagras.mp3
  //   /music/new/combat-rathalos.mp3
  //   ... etc
  //   /music/old/explore-forest.mp3
  //   ... etc

  const TRACKS = {
    // El menú siempre usa MH Tri, independientemente del switch new/old
    menu: 'music/menu-tri.mp3',

    // Exploración por bioma
    explore: {
      'ancient-forest': { new: 'music/new/explore-forest.mp3',  old: 'music/old/explore-forest.mp3' },
      'wildspire-waste': { new: 'music/new/explore-waste.mp3',  old: 'music/old/explore-waste.mp3' },
      'iceborne':        { new: 'music/new/explore-ice.mp3',    old: 'music/old/explore-ice.mp3' },
    },

    // Combate por monstruo
    combat: {
      'great-jagras':  { new: 'music/new/combat-great-jagras.mp3',  old: 'music/old/combat-great-jagras.mp3' },
      'tobi-kadachi':  { new: 'music/new/combat-tobi-kadachi.mp3',   old: 'music/old/combat-tobi-kadachi.mp3' },
      'anjanath':      { new: 'music/new/combat-anjanath.mp3',       old: 'music/old/combat-anjanath.mp3' },
      'rathalos':      { new: 'music/new/combat-rathalos.mp3',       old: 'music/old/combat-rathalos.mp3' },
      'azure-rathalos':{ new: 'music/new/combat-rathalos.mp3',       old: 'music/old/combat-rathalos.mp3' },
      'barroth':       { new: 'music/new/combat-barroth.mp3',        old: 'music/old/combat-barroth.mp3' },
      'jyuratodus':    { new: 'music/new/combat-jyuratodus.mp3',     old: 'music/old/combat-jyuratodus.mp3' },
      'pukei-pukei':   { new: 'music/new/combat-pukei-pukei.mp3',   old: 'music/old/combat-pukei-pukei.mp3' },
      'diablos':       { new: 'music/new/combat-diablos.mp3',        old: 'music/old/combat-diablos.mp3' },
      'black-diablos': { new: 'music/new/combat-diablos.mp3',        old: 'music/old/combat-diablos.mp3' },
      'nergigante':    { new: 'music/new/combat-nergigante.mp3',     old: 'music/old/combat-nergigante.mp3' },
      'teostra':       { new: 'music/new/combat-teostra.mp3',        old: 'music/old/combat-teostra.mp3' },
      'kushala-daora': { new: 'music/new/combat-kushala.mp3',        old: 'music/old/combat-kushala.mp3' },
      'kulu-ya-ku':    { new: 'music/new/combat-kulu-ya-ku.mp3',     old: 'music/old/combat-kulu-ya-ku.mp3' },
    },

    // HQ / Basecamp
    hq: { new: 'music/new/basecamp.mp3', old: 'music/old/basecamp.mp3' },
  };

  let _currentSrc = null;
  let _mode = 'mute';   // 'new' | 'old' | 'mute'
  let _volume = 0.45;
  let _fadeTimer = null;

  // ── Reproducción con fade ─────────────────────────────────
  function _fade(fromVol, toVol, duration, cb) {
    if (_fadeTimer) clearInterval(_fadeTimer);
    const steps = 20;
    const stepTime = duration / steps;
    const delta = (toVol - fromVol) / steps;
    let v = fromVol;
    _fadeTimer = setInterval(() => {
      v = Math.max(0, Math.min(1, v + delta));
      audio.volume = v;
      if ((delta > 0 && v >= toVol) || (delta < 0 && v <= toVol)) {
        clearInterval(_fadeTimer);
        _fadeTimer = null;
        if (cb) cb();
      }
    }, stepTime);
  }

  function _play(src) {
    if (_mode === 'mute') return;
    if (src === _currentSrc && !audio.paused) return;

    const doPlay = () => {
      audio.src = src;
      _currentSrc = src;
      audio.volume = 0;
      audio.play().then(() => {
        _fade(0, _volume, 800);
        _updateNowPlaying(src);
      }).catch(() => {
        // Archivo no encontrado — silencio sin error visible
        console.warn('[MHWMusic] Pista no encontrada:', src);
      });
    };

    if (!audio.paused) {
      _fade(audio.volume, 0, 500, doPlay);
    } else {
      doPlay();
    }
  }

  function _updateNowPlaying(src) {
    const el = document.getElementById('now-playing');
    const track = document.getElementById('np-track');
    if (!el || !track) return;
    const name = src.split('/').pop().replace('.mp3', '').replace(/-/g, ' ');
    track.textContent = name;
    el.hidden = false;
  }

  // ── API pública ───────────────────────────────────────────
  function setMode(mode) {
    _mode = mode;
    document.body.dataset.music = mode;
    const np = document.getElementById('now-playing');

    if (mode === 'mute') {
      _fade(audio.volume, 0, 400, () => {
        audio.pause();
        _currentSrc = null;
        if (np) np.hidden = true;
      });
      return;
    }

    // Si ya había algo sonando, relanzar con nuevo modo
    if (_currentSrc) {
      const context = _deriveContext(_currentSrc);
      playForContext(context.type, context.key);
    } else {
      playMenu();
    }
  }

  function _deriveContext(src) {
    if (src.includes('menu')) return { type: 'menu' };
    if (src.includes('combat')) {
      const key = src.split('/').pop().replace('combat-', '').replace('.mp3', '');
      return { type: 'combat', key };
    }
    if (src.includes('explore')) {
      const key = src.includes('forest') ? 'ancient-forest'
                : src.includes('waste')  ? 'wildspire-waste'
                : 'iceborne';
      return { type: 'explore', key };
    }
    return { type: 'menu' };
  }

  function playMenu() {
    _play(TRACKS.menu);
  }

  function playExplore(biome) {
    if (_mode === 'mute') return;
    const src = TRACKS.explore[biome]?.[_mode];
    if (src) _play(src);
  }

  function playCombat(monsterId) {
    if (_mode === 'mute') return;
    const src = TRACKS.combat[monsterId]?.[_mode];
    if (src) _play(src);
  }

  function playHQ() {
    if (_mode === 'mute') return;
    const src = TRACKS.hq[_mode];
    if (src) _play(src);
  }

  function playForContext(type, key) {
    switch (type) {
      case 'menu':    playMenu(); break;
      case 'explore': playExplore(key); break;
      case 'combat':  playCombat(key); break;
      case 'hq':      playHQ(); break;
    }
  }

  function setVolume(v) {
    _volume = Math.max(0, Math.min(1, v));
    if (!audio.paused) audio.volume = _volume;
  }

  function init() {
    _mode = MHW.get('ui.music') || 'mute';
    audio.loop = true;
  }

  return { init, setMode, playMenu, playExplore, playCombat, playHQ, playForContext, setVolume };
})();
