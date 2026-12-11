/* ============================================================
   LOBBY SCREEN — Pantalla de bienvenida para jugadores remotos
   conectados vía red/VPN (URL con ?join). Permiten elegir qué
   cazador de la campaña activa controlan, o el rol de Narrador
   para manejar el Quest Book.
   ============================================================ */

const MHWLobbyScreen = (() => {

  let _players = [];     // lista de jugadores conectados (player_list)
  let _myRole = null;     // rol propio actual, si ya fue asignado/recuperado
  let _myHunterId = null;
  let _myCameraId = null;
  let _campaign = null;   // snapshot de campaña recibido del servidor
  let _phase = 'menu';    // fase actual de la partida del host
  let _combat = null;     // snapshot de combate, si hay una cacería en curso
  let _cameras = [];      // cámaras detectadas en el PC del host
  let _step = 'role';     // 'role' | 'camera' — paso actual del lobby

  function init() {
    MHWNet.on('identified', _onIdentified);
    MHWNet.on('state_sync', _onStateSync);
    MHWNet.on('state_patch', _onStatePatch);
    MHWNet.on('player_list', _onPlayerList);
    MHWNet.on('claim_result', _onClaimResult);
    MHWNet.on('claim_camera_result', _onClaimCameraResult);
    MHWNet.on('connected', () => render());
    MHWNet.on('disconnected', () => render());
    MHWNet.on('reconnecting', () => render());
    render();
  }

  function _onIdentified(msg) {
    _myRole = msg.role;
    _myHunterId = msg.hunterId;
    _myCameraId = msg.cameraId;
    // Si ya teníamos un rol asignado de una sesión anterior (reconexión):
    // si además ya tenía cámara (o es narrador, que no necesita), entra
    // directo al juego; si le falta elegir cámara, se queda en ese paso.
    if (_myRole === 'narrator') {
      _enterGame();
      return;
    }
    if (_myRole === 'hunter') {
      _step = _myCameraId ? 'done' : 'camera';
      if (_step === 'done') { _enterGame(); return; }
    }
    render();
  }

  function _onStateSync(state) {
    _campaign = state.campaign;
    _phase = state.phase || 'menu';
    _combat = state.combat;
    _cameras = state.cameras || [];
    render();
  }

  function _onStatePatch(patch) {
    if (patch.type === 'campaign') _campaign = patch.campaign;
    if (patch.type === 'phase') _phase = patch.phase;
    if (patch.type === 'combat') _combat = patch.combat;
    if (patch.type === 'cameras') _cameras = patch.cameras;
    if (patch.type === 'roster') {
      // Si nuestra propia cámara cambia por otra vía (poco probable, pero
      // mantiene todo coherente si el host reasigna manualmente).
      const mine = patch.roster[MHWNet.getPlayerId()];
      if (mine) _myCameraId = mine.cameraId;
    }
    render();
  }

  function _onPlayerList(players) {
    _players = players;
    render();
  }

  function _onClaimResult(result) {
    if (!result.ok) {
      MHWModal.open({
        title: 'No disponible',
        content: `<p style="font-family:var(--font-body);color:var(--c-text-muted)">
          ${result.reason === 'hunter_taken' ? 'Ese cazador ya está siendo controlado por otro jugador.' : 'Ese rol ya está ocupado.'}
        </p>`,
        buttons: [{ label: 'Cerrar', action: 'close' }],
      });
      return;
    }
    _myRole = result.role;
    _myHunterId = result.hunterId;

    if (_myRole === 'narrator') {
      // El narrador no necesita cámara de tablero de estamina.
      _enterGame();
      return;
    }
    // Cazador: toca elegir cuál es su cámara antes de entrar al juego.
    _step = 'camera';
    render();
  }

  function _onClaimCameraResult(result) {
    if (!result.ok) {
      MHWModal.open({
        title: 'Cámara no disponible',
        content: `<p style="font-family:var(--font-body);color:var(--c-text-muted)">
          Esa cámara ya ha sido elegida por otro jugador. Elige otra.
        </p>`,
        buttons: [{ label: 'Cerrar', action: 'close' }],
      });
      return;
    }
    _myCameraId = result.cameraId;
    _enterGame();
  }

  function _enterGame() {
    if (_phase === 'hunting' && _combat) {
      // Ya hay una cacería en curso: unirse directamente al HUD de
      // combate sin reinicializar nada (eso borraría el progreso real).
      MHWHuntingScreen.joinExisting(_combat);
      return;
    }
    // Por defecto (fase 'menu', 'quest', 'gathering', 'hq'...) aterriza
    // en la Quest Board, que ya lee el estado de campaña sincronizado.
    // El narrador obtendrá su propia vista de Quest Book en una fase
    // posterior; por ahora comparte esta misma pantalla.
    MHWApp.showScreen('quest');
    if (typeof MHWQuestScreen !== 'undefined') MHWQuestScreen.open();
  }

  function _claimHunter(hunterId) {
    MHWNet.claimRole('hunter', hunterId);
  }

  function _claimNarrator() {
    MHWNet.claimRole('narrator');
  }

  function _claimCamera(cameraId) {
    MHWNet.claimCamera(cameraId);
  }

  function render() {
    const screen = document.getElementById('screen-lobby');
    if (!screen) return;

    if (_step === 'camera') {
      _renderCameraStep(screen);
      return;
    }

    const connected = MHWNet.isConnected();
    const hunters = _campaign?.huntersSnapshot || [];

    const takenHunterIds = new Set(
      _players.filter(p => p.role === 'hunter').map(p => p.hunterId)
    );
    const narratorTaken = _players.some(p => p.role === 'narrator');

    screen.innerHTML = `
      <div class="lobby-screen">
        <div class="lobby-status ${connected ? 'connected' : 'disconnected'}">
          ${connected ? '● Conectado al gremio' : '○ Conectando...'}
        </div>

        <header class="lobby-header">
          <div class="guild-eyebrow">Gremio de Cazadores</div>
          <h1 class="lobby-title">Únete a la partida</h1>
        </header>

        ${!_campaign ? `
          <div class="lobby-empty">
            <p>Esperando a que el anfitrión inicie una campaña...</p>
          </div>
        ` : `
          <div class="lobby-section">
            <div class="section-label">Elige tu cazador</div>
            <div class="lobby-hunter-grid">
              ${hunters.map(h => {
                const taken = takenHunterIds.has(h.id) && h.id !== _myHunterId;
                return `
                  <button class="lobby-hunter-card ${taken ? 'taken' : ''}" data-hunter="${h.id}" ${taken ? 'disabled' : ''}>
                    <div class="lhc-name">${h.name}</div>
                    <div class="lhc-weapon">${h.equippedWeapon || 'Arma inicial'}</div>
                    ${taken ? '<div class="lhc-taken-badge">Ocupado</div>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="lobby-section">
            <div class="section-label">O actúa como narrador</div>
            <button class="lobby-narrator-btn ${narratorTaken ? 'taken' : ''}" id="lobby-claim-narrator" ${narratorTaken ? 'disabled' : ''}>
              📖 Narrador del Quest Book
              ${narratorTaken ? '<span class="lhc-taken-badge">Ocupado</span>' : ''}
            </button>
          </div>
        `}

        <div class="lobby-players">
          <div class="section-label">Cazadores en el gremio</div>
          ${_players.map(p => {
            const hunterName = hunters.find(h => h.id === p.hunterId)?.name;
            return `
            <div class="lobby-player-row">
              <span class="lpr-name">${p.name}</span>
              <span class="lpr-role">${p.role === 'hunter' ? (hunterName || 'Cazador') : p.role === 'narrator' ? 'Narrador' : 'Eligiendo...'}</span>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    `;

    screen.querySelectorAll('.lobby-hunter-card:not([disabled])').forEach(btn => {
      btn.addEventListener('click', () => _claimHunter(btn.dataset.hunter));
    });
    screen.querySelector('#lobby-claim-narrator:not([disabled])')?.addEventListener('click', _claimNarrator);

    _injectStyles();
  }

  function _renderCameraStep(screen) {
    const myHunterName = (_campaign?.huntersSnapshot || []).find(h => h.id === _myHunterId)?.name || 'tu cazador';

    // Cámaras ya elegidas por otros jugadores (no se pueden volver a elegir)
    const takenCameraIds = new Set(
      _players
        .map(p => p.cameraId)
        .filter(Boolean)
    );

    screen.innerHTML = `
      <div class="lobby-screen">
        <div class="lobby-status ${MHWNet.isConnected() ? 'connected' : 'disconnected'}">
          ${MHWNet.isConnected() ? '● Conectado al gremio' : '○ Conectando...'}
        </div>

        <header class="lobby-header">
          <div class="guild-eyebrow">Gremio de Cazadores</div>
          <h1 class="lobby-title">Elige tu cámara</h1>
        </header>

        <p class="lobby-camera-hint">
          Jugando como <strong>${myHunterName}</strong>. Elige la cámara que enfoca
          tu tablero de estamina físico, para que el anfitrión sepa cuál asignarte.
        </p>

        ${_cameras.length === 0 ? `
          <div class="lobby-empty">
            <p>El anfitrión todavía no ha detectado ninguna cámara. Espera un momento...</p>
          </div>
        ` : `
          <div class="lobby-section">
            <div class="lobby-camera-grid">
              ${_cameras.map(cam => {
                const taken = takenCameraIds.has(cam.deviceId) && cam.deviceId !== _myCameraId;
                const mine = cam.deviceId === _myCameraId;
                return `
                  <button class="lobby-camera-card ${taken ? 'taken' : ''} ${mine ? 'mine' : ''}"
                    data-camera="${cam.deviceId}" ${taken ? 'disabled' : ''}>
                    <div class="lcc-icon">📷</div>
                    <div class="lcc-label">${cam.label}</div>
                    ${mine ? '<div class="lcc-mine-badge">✓ Tu cámara</div>' : ''}
                    ${taken ? '<div class="lhc-taken-badge">Ocupada</div>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `}

        <button class="lobby-back-btn" id="lobby-camera-back">← Cambiar de cazador</button>
      </div>
    `;

    screen.querySelectorAll('.lobby-camera-card:not([disabled])').forEach(btn => {
      btn.addEventListener('click', () => _claimCamera(btn.dataset.camera));
    });
    screen.querySelector('#lobby-camera-back')?.addEventListener('click', () => {
      MHWNet.releaseRole();
      _myRole = null;
      _myHunterId = null;
      _step = 'role';
      render();
    });

    _injectStyles();
  }

  function _injectStyles() {
    if (document.getElementById('lobby-styles')) return;
    const style = document.createElement('style');
    style.id = 'lobby-styles';
    style.textContent = `
      .lobby-screen {
        display: flex; flex-direction: column; gap: var(--sp-lg);
        max-width: 640px; margin: 0 auto; padding: var(--sp-xl) var(--sp-lg);
        min-height: 100%;
      }
      .lobby-status {
        align-self: flex-end; font-family: var(--font-ui); font-size: 0.7rem;
        letter-spacing: 0.08em; color: var(--c-text-dim);
      }
      .lobby-status.connected { color: var(--c-accent); }
      .lobby-header { text-align: center; margin-bottom: var(--sp-md); }
      .lobby-title { font-family: var(--font-display); font-size: 1.6rem; color: var(--c-accent-bright); margin-top: var(--sp-xs); }
      .lobby-empty { text-align: center; color: var(--c-text-muted); padding: var(--sp-2xl) 0; font-family: var(--font-body); }
      .lobby-section { display: flex; flex-direction: column; gap: var(--sp-sm); }
      .lobby-hunter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--sp-sm); }
      .lobby-hunter-card {
        background: var(--c-bg-card); border: 1px solid var(--c-border);
        border-radius: var(--radius-md); padding: var(--sp-md); text-align: left;
        cursor: pointer; transition: border-color var(--t-fast); position: relative;
      }
      .lobby-hunter-card:hover:not([disabled]) { border-color: var(--c-accent); }
      .lobby-hunter-card[disabled] { opacity: 0.45; cursor: not-allowed; }
      .lhc-name { font-family: var(--font-display); color: var(--c-accent-bright); font-size: 0.95rem; }
      .lhc-weapon { font-family: var(--font-ui); color: var(--c-text-muted); font-size: 0.7rem; margin-top: 2px; }
      .lhc-taken-badge {
        font-family: var(--font-ui); font-size: 0.6rem; color: var(--c-danger);
        margin-top: var(--sp-xs); letter-spacing: 0.05em;
      }
      .lobby-narrator-btn {
        background: var(--c-bg-card); border: 1px solid var(--c-border-accent);
        border-radius: var(--radius-md); padding: var(--sp-md); cursor: pointer;
        font-family: var(--font-ui); color: var(--c-text-primary); font-size: 0.85rem;
        display: flex; align-items: center; justify-content: space-between;
        transition: border-color var(--t-fast);
      }
      .lobby-narrator-btn:hover:not([disabled]) { border-color: var(--c-accent); }
      .lobby-narrator-btn[disabled] { opacity: 0.45; cursor: not-allowed; }
      .lobby-players { display: flex; flex-direction: column; gap: 4px; margin-top: var(--sp-md); }
      .lobby-player-row {
        display: flex; justify-content: space-between; padding: var(--sp-xs) var(--sp-sm);
        font-family: var(--font-ui); font-size: 0.75rem; color: var(--c-text-muted);
        border-bottom: 1px solid var(--c-border);
      }
      .lpr-name { color: var(--c-text-primary); }

      .lobby-camera-hint {
        font-family: var(--font-body); color: var(--c-text-muted);
        font-size: 0.85rem; line-height: 1.6; text-align: center;
      }
      .lobby-camera-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--sp-sm); }
      .lobby-camera-card {
        background: var(--c-bg-card); border: 1px solid var(--c-border);
        border-radius: var(--radius-md); padding: var(--sp-md); text-align: center;
        cursor: pointer; transition: border-color var(--t-fast); position: relative;
      }
      .lobby-camera-card:hover:not([disabled]) { border-color: var(--c-accent); }
      .lobby-camera-card[disabled] { opacity: 0.45; cursor: not-allowed; }
      .lobby-camera-card.mine { border-color: var(--c-accent); background: var(--c-bg-card-hover, var(--c-bg-card)); }
      .lcc-icon { font-size: 1.6rem; }
      .lcc-label { font-family: var(--font-ui); color: var(--c-text-primary); font-size: 0.75rem; margin-top: var(--sp-xs); }
      .lcc-mine-badge { font-family: var(--font-ui); font-size: 0.6rem; color: var(--c-accent); margin-top: var(--sp-xs); }
      .lobby-back-btn {
        align-self: center; background: none; border: none; color: var(--c-text-dim);
        font-family: var(--font-ui); font-size: 0.75rem; cursor: pointer;
        text-decoration: underline; margin-top: var(--sp-md);
      }
      .lobby-back-btn:hover { color: var(--c-text-muted); }
    `;
    document.head.appendChild(style);
  }

  return { init };
})();
