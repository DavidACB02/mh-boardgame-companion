/* ============================================================
   VOLUME WIDGET — Control flotante de volumen, visible en
   todas las pantallas. Hover sobre el icono despliega el
   slider; clic en el icono mutea/des-mutea directamente.
   ============================================================ */

const MHWVolumeWidget = (() => {

  function _updateIcon() {
    const icon = document.getElementById('volume-icon');
    if (!icon) return;
    const muted = MHWMusic.getMode() === 'mute';
    const vol = MHWMusic.getVolume();
    if (muted) icon.textContent = '🔇';
    else if (vol < 0.05) icon.textContent = '🔈';
    else if (vol < 0.5)  icon.textContent = '🔉';
    else icon.textContent = '🔊';
  }

  function _updateSlider() {
    const slider = document.getElementById('volume-slider');
    if (!slider) return;
    slider.value = Math.round(MHWMusic.getVolume() * 100);
  }

  function init() {
    const widget = document.getElementById('volume-widget');
    const btn    = document.getElementById('volume-icon-btn');
    const slider = document.getElementById('volume-slider');
    if (!widget || !btn || !slider) return;

    // Estado inicial
    _updateIcon();
    _updateSlider();

    // Clic en el icono: mute / unmute directo
    btn.addEventListener('click', () => {
      MHWMusic.toggleMute();
      _updateIcon();
      _updateSlider();
    });

    // Slider: ajusta volumen en vivo. Si estaba muteado y el usuario
    // mueve el slider por encima de 0, se des-mutea automáticamente.
    slider.addEventListener('input', () => {
      const v = parseInt(slider.value, 10) / 100;
      if (v > 0 && MHWMusic.getMode() === 'mute') {
        const restore = MHW.get('ui.musicLastMode') || 'new';
        MHWMusic.setMode(restore);
        MHW.setMusic(restore);
      }
      MHWMusic.setVolume(v);
      _updateIcon();
    });

    // Refleja cambios hechos desde otros sitios (ej. el switch del menú)
    MHW.on('ui:music', () => { _updateIcon(); _updateSlider(); });
    MHW.on('ui:musicVolume', () => { _updateIcon(); _updateSlider(); });
  }

  return { init };
})();
