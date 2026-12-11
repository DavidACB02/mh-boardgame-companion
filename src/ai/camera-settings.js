/* ============================================================
   CAMERA SETTINGS PANEL
   Panel de configuración de cámaras accesible desde el HUD
   ============================================================ */

const MHWCameraSettings = (() => {

  function open(returnScreen = 'hunting') {
    MHWModal.open({
      title: 'Configuración de cámaras',
      content: _buildContent(),
      width: '520px',
      buttons: [
        { label: 'Calibrar tablero', action: 'calibrate', onClick: () => MHWCalibrator.open() },
        { label: 'Dataset / Entrenar', action: 'train', onClick: () => MHWTrainer.open() },
        { label: 'Cerrar', action: 'close' },
      ],
    });

    // Bind dinámico después de montar el modal
    setTimeout(() => _bindModalEvents(returnScreen), 50);
  }

  function _buildContent() {
    const devices = MHWCameraManager.getDevices();
    const active  = MHWCameraManager.getActive();

    if (!devices.length) {
      return `
        <div style="font-family:var(--font-body);color:var(--c-text-muted);line-height:1.6">
          <p>No se han detectado cámaras. Conecta al menos una cámara y vuelve a abrir este panel.</p>
          <button class="modal-btn primary" id="cam-refresh">🔄 Buscar cámaras</button>
        </div>
      `;
    }

    const externals = MHWCameraManager.getExternalCameras();
    const builtins  = MHWCameraManager.getBuiltinCameras();

    return `
      <div style="display:flex;flex-direction:column;gap:1rem;font-family:var(--font-ui)">

        <div>
          <div style="font-size:0.58rem;color:var(--c-text-dim);letter-spacing:0.2em;text-transform:uppercase;margin-bottom:0.5rem">
            Cámara del tablero (exterior)
          </div>
          <div style="font-size:0.7rem;color:var(--c-text-muted);margin-bottom:0.5rem">
            Debe ver todo el tablero. Usa la cámara externa USB para mejor calidad.
          </div>
          <select id="cam-board" style="width:100%;padding:0.4rem 0.6rem;background:var(--c-bg-card);border:1px solid var(--c-border);border-radius:var(--radius-sm);color:var(--c-text-primary);font-family:var(--font-ui);font-size:0.75rem">
            ${devices.map(d => `
              <option value="${d.deviceId}" ${active.board === d.deviceId ? 'selected' : ''}>
                ${d.type === 'external' ? '📷' : '💻'} ${d.label}
              </option>
            `).join('')}
          </select>
        </div>

        <div>
          <div style="font-size:0.58rem;color:var(--c-text-dim);letter-spacing:0.2em;text-transform:uppercase;margin-bottom:0.5rem">
            Cámara de overlay (opcional)
          </div>
          <div style="font-size:0.7rem;color:var(--c-text-muted);margin-bottom:0.5rem">
            Cámara frontal del portátil para ver a los jugadores.
          </div>
          <select id="cam-overlay" style="width:100%;padding:0.4rem 0.6rem;background:var(--c-bg-card);border:1px solid var(--c-border);border-radius:var(--radius-sm);color:var(--c-text-primary);font-family:var(--font-ui);font-size:0.75rem">
            <option value="">Sin cámara de overlay</option>
            ${devices.map(d => `
              <option value="${d.deviceId}" ${active.overlay === d.deviceId ? 'selected' : ''}>
                ${d.type === 'external' ? '📷' : '💻'} ${d.label}
              </option>
            `).join('')}
          </select>
        </div>

        <div style="display:flex;gap:0.5rem">
          <button class="modal-btn primary" id="cam-apply" style="flex:1">
            Aplicar configuración
          </button>
          <button class="modal-btn" id="cam-auto-btn">
            Auto-asignar
          </button>
        </div>

        <!-- Estado actual -->
        <div style="background:var(--c-bg-card);border:1px solid var(--c-border);border-radius:var(--radius-md);padding:0.75rem">
          <div style="font-size:0.58rem;color:var(--c-text-dim);letter-spacing:0.15em;text-transform:uppercase;margin-bottom:0.4rem">
            Estado actual
          </div>
          <div style="font-size:0.68rem;color:var(--c-text-muted)">
            <div>Tablero: <span style="color:var(--c-accent)">${active.board ? MHWCameraManager.getDevices().find(d => d.deviceId === active.board)?.label || active.board : '— sin cámara —'}</span></div>
            <div style="margin-top:3px">Overlay: <span style="color:var(--c-text-primary)">${active.overlay ? MHWCameraManager.getDevices().find(d => d.deviceId === active.overlay)?.label || active.overlay : '— sin cámara —'}</span></div>
          </div>
        </div>

        <!-- Estado calibración -->
        <div style="font-size:0.65rem;color:var(--c-text-dim)">
          ${MHWDetector.loadNodeMap() ? '✓ Tablero calibrado (' + Object.keys(MHWDetector.loadNodeMap() || {}).length + ' nodos)' : '⚠ Tablero no calibrado — usa "Calibrar tablero"'}
        </div>

      </div>
    `;
  }

  function _bindModalEvents(returnScreen) {
    document.getElementById('cam-refresh')?.addEventListener('click', async () => {
      await MHWCameraManager.enumerate();
      MHWModal.close();
      open(returnScreen);
    });

    document.getElementById('cam-apply')?.addEventListener('click', async () => {
      const boardId   = document.getElementById('cam-board')?.value;
      const overlayId = document.getElementById('cam-overlay')?.value;

      const boardVideo   = document.getElementById('camera-feed');
      const overlayVideo = document.getElementById('overlay-feed');

      if (boardId)   await MHWCameraManager.open(boardId, 'board', boardVideo);
      if (overlayId) await MHWCameraManager.open(overlayId, 'overlay', overlayVideo);
      else           await MHWCameraManager.close('overlay');

      MHWModal.close();
      _startDetectionLoop();
    });

    document.getElementById('cam-auto-btn')?.addEventListener('click', async () => {
      const boardVideo   = document.getElementById('camera-feed');
      const overlayVideo = document.getElementById('overlay-feed');
      await MHWCameraManager.autoAssign(boardVideo, overlayVideo);
      MHWModal.close();
      open(returnScreen); // re-abrir para mostrar el nuevo estado
    });
  }

  // Arrancar el loop de detección en el HUD
  function _startDetectionLoop() {
    const boardVideo = document.getElementById('camera-feed');
    const overlayCanvas = document.getElementById('ai-overlay-canvas');

    if (!boardVideo || !MHWCameraManager.isOpen('board')) return;

    // Inicializar detector si no está listo
    if (!MHWDetector.isRunning()) {
      MHWDetector.init(overlayCanvas).then(() => {
        MHWDetector.startLoop(boardVideo, _onDetection);
      });
    }
  }

  function _onDetection(result) {
    if (!result.miniatures.length) return;

    // Actualizar posición del monstruo
    const monsterDet = result.miniatures.find(d => d.type === 'monster');
    if (monsterDet?.node) {
      MHW.set('session.monsterNode', monsterDet.node);
    }

    // Actualizar posiciones de cazadores
    const hunterDets = result.miniatures.filter(d => d.type === 'hunter');
    const hunters = MHW.get('session.combatState.hunters') || [];
    hunterDets.forEach((det, i) => {
      if (hunters[i] && det.node) {
        const updated = [...hunters];
        updated[i] = { ...updated[i], currentNode: det.node };
        MHW.set('session.combatState.hunters', updated);
      }
    });
  }

  function startDetection() { _startDetectionLoop(); }
  function stopDetection()  { MHWDetector.stopLoop(); }

  return { open, startDetection, stopDetection };
})();
