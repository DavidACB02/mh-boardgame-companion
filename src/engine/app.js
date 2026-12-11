/* ============================================================
   APP — Controlador principal y router de pantallas
   ============================================================ */

const MHWApp = (() => {

  const SCREENS = {
    menu:    document.getElementById('screen-menu'),
    hunters: document.getElementById('screen-hunters'),
  };

  function showScreen(name) {
    Object.entries(SCREENS).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('active', key === name);
    });
    MHW.setScreen(name);

    // Lógica de música por pantalla
    const music = MHW.get('ui.music');
    if (music !== 'mute') {
      if (name === 'menu' || name === 'hunters') MHWMusic.playMenu();
    }
  }

  function init() {
    // 1. Cargar estado persistido
    MHW.init();

    // 2. Arrancar motor de audio
    MHWMusic.init();

    // 3. Aplicar tema guardado
    MHWTheme.init();

    // 4. Inicializar pantalla del menú
    MHWMenuScreen.init();

    // 5. Autosave
    MHWSave.startAutoSave();

    // 6. Mostrar menú
    showScreen('menu');

    // 7. Arrancar música si estaba activa
    const music = MHW.get('ui.music');
    if (music && music !== 'mute') {
      MHWMusic.setMode(music);
      MHWMusic.playMenu();
    }

    console.log('[MHWApp] Iniciado correctamente. v0.1.0');
  }

  return { init, showScreen };
})();

// ── Arrancar cuando el DOM esté listo ────────────────────────
document.addEventListener('DOMContentLoaded', () => MHWApp.init());
