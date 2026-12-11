/* ============================================================
   NETWORK SYNC BRIDGE — Solo para el HOST.

   Escucha cambios locales de campaña (MHW.set('campaign', ...))
   y los publica automáticamente al servidor, para que el lobby
   de los jugadores remotos siempre vea la campaña activa sin que
   cada pantalla (menu.js, quest.js, hq.js...) tenga que acordarse
   de notificar a la red manualmente.

   No aplica al cliente remoto (?join): ahí la campaña llega
   siempre desde el servidor, nunca al revés.
   ============================================================ */

const MHWNetSyncBridge = (() => {

  function _withHuntersSnapshot(campaign) {
    if (!campaign) return campaign;
    const snapshot = (campaign.hunterIds || [])
      .map(id => MHW.getHunter(id))
      .filter(Boolean)
      .map(h => ({
        id: h.id,
        name: h.name,
        weaponClass: h.weaponClass,
        equippedWeapon: h.equippedWeapon,
        currentHp: h.currentHp,
        maxHp: h.maxHp,
      }));
    return { ...campaign, huntersSnapshot: snapshot };
  }

  function init() {
    if (typeof MHWNet === 'undefined') return;

    // Cada vez que el host crea/actualiza/carga una campaña localmente,
    // se publica al servidor (con snapshot de cazadores incluido, ya que
    // el cliente remoto no tiene acceso al localStorage del host) para
    // que el lobby remoto la vea al instante.
    MHW.on('change:campaign', ({ next }) => {
      if (!MHWNet.isConnected()) return;
      MHWNet.sendAction('set_campaign', { campaign: _withHuntersSnapshot(next) });
    });

    // Si el host cambia de fase (menu/gathering/hunting/hq), se informa
    // también, para que el lobby/narrador sepan si hay una cacería en curso.
    MHW.on('change:session.phase', ({ next }) => {
      if (!MHWNet.isConnected()) return;
      MHWNet.sendAction('set_phase', { phase: next });
    });

    // Al (re)conectar, re-publicar la campaña que ya tuviéramos cargada
    // localmente. Cubre dos casos: 1) el usuario crea/carga la partida
    // antes de que el WebSocket llegue a abrirse del todo (la campaña
    // se crea vía asignación directa al cargar app-state, lo cual no
    // dispara 'change:campaign'), y 2) el servidor se reinició y perdió
    // su estado pero el host sigue con la campaña en su navegador.
    MHWNet.on('connected', () => {
      const campaign = MHW.get('campaign');
      if (campaign) MHWNet.sendAction('set_campaign', { campaign: _withHuntersSnapshot(campaign) });
    });
  }

  return { init };
})();
