/* ============================================================
   CALIBRADOR DE TABLERO
   Pantalla para mapear los nodos del tablero real a coordenadas
   de la cámara. El usuario hace click sobre cada nodo en la
   imagen en vivo para registrar su posición.
   ============================================================ */

const MHWCalibrator = (() => {

  // El tablero estándar de MHW tiene una cuadrícula de nodos.
  // Usamos IDs de nodo basados en posición: A1, A2... E5 (aprox. 5x5 + bordes)
  // Ajustamos según el tablero real una vez tengamos fotos.
  const NODE_IDS = [
    'A1','A2','A3','A4','A5',
    'B1','B2','B3','B4','B5',
    'C1','C2','C3','C4','C5',
    'D1','D2','D3','D4','D5',
    'E1','E2','E3','E4','E5',
  ];

  let _nodeMap    = {};
  let _pendingIdx = 0;
  let _video      = null;
  let _canvas     = null;
  let _ctx        = null;
  let _open       = false;

  function open() {
    _open       = true;
    _pendingIdx = 0;
    _nodeMap    = MHWDetector.loadNodeMap() || {};
    render();
    MHWApp.showScreen('calibrator');
  }

  function render() {
    const screen = document.getElementById('screen-calibrator');
    if (!screen) return;

    screen.innerHTML = `
      <div class="cal-screen">
        <header class="cal-header">
          <button class="back-btn" id="cal-back">← Cancelar</button>
          <div class="cal-title">
            <div class="logo-eyebrow">IA — Calibración del tablero</div>
            <h2>Mapear nodos</h2>
          </div>
          <div class="cal-progress">
            <span id="cal-node-label">Pendiente</span>
            <div class="cal-prog-bar">
              <div class="cal-prog-fill" id="cal-prog-fill" style="width:0%"></div>
            </div>
          </div>
        </header>

        <div class="cal-body">

          <!-- Área de vídeo + canvas de click -->
          <div class="cal-video-wrap">
            <video id="cal-video" autoplay playsinline muted></video>
            <canvas id="cal-canvas"></canvas>
            <div class="cal-crosshair" id="cal-crosshair"></div>
          </div>

          <!-- Panel lateral -->
          <div class="cal-panel">

            <div class="cal-instructions">
              <div class="section-label">Instrucciones</div>
              <ol class="cal-steps">
                <li>Coloca el tablero frente a la cámara externa</li>
                <li>Asegúrate de que todo el tablero es visible</li>
                <li>Haz click sobre cada nodo indicado</li>
                <li>El radio de tolerancia se puede ajustar</li>
              </ol>
            </div>

            <!-- Selector de cámara -->
            <div class="cal-cam-select">
              <div class="section-label">Cámara del tablero</div>
              <div id="cal-cam-list" class="cam-list"></div>
            </div>

            <!-- Nodos calibrados -->
            <div class="cal-nodes-done">
              <div class="section-label">Nodos calibrados</div>
              <div id="cal-nodes-list" class="nodes-list">
                ${NODE_IDS.map(id => `
                  <div class="node-item ${_nodeMap[id] ? 'done' : ''}" id="node-item-${id}">
                    <span class="ni-id">${id}</span>
                    ${_nodeMap[id]
                      ? `<span class="ni-coords">${Math.round(_nodeMap[id].x)},${Math.round(_nodeMap[id].y)}</span>`
                      : `<span class="ni-pending">—</span>`
                    }
                    ${_nodeMap[id] ? `<button class="ni-del" data-node="${id}">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Tolerancia de radio -->
            <div class="cal-radius">
              <label class="section-label">Radio de tolerancia (px)</label>
              <div style="display:flex;align-items:center;gap:0.5rem">
                <input type="range" id="cal-radius" min="15" max="80" value="35" style="flex:1">
                <span id="cal-radius-val" style="font-family:var(--font-ui);font-size:0.72rem;color:var(--c-text-muted);min-width:30px">35</span>
              </div>
            </div>

            <div class="cal-actions">
              <button class="cal-btn" id="cal-clear">Limpiar todo</button>
              <button class="cal-btn" id="cal-auto">Auto-detección</button>
              <button class="cal-btn primary" id="cal-save"
                ${Object.keys(_nodeMap).length > 0 ? '' : 'disabled'}>
                Guardar calibración
              </button>
            </div>

          </div>
        </div>

        <div class="cal-status" id="cal-status">
          Iniciando cámara...
        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
    _startCamera();
  }

  async function _startCamera() {
    const devices = await MHWCameraManager.enumerate();
    _renderCamList(devices);

    const videoEl = document.getElementById('cal-video');
    const canvasEl = document.getElementById('cal-canvas');
    _video  = videoEl;
    _canvas = canvasEl;
    _ctx    = canvasEl.getContext('2d');

    const assigned = await MHWCameraManager.autoAssign(videoEl, null);
    if (assigned.board) {
      _setStatus(`Cámara: ${assigned.board.label}`);
    } else {
      _setStatus('⚠ No se detectó ninguna cámara');
    }

    _drawExistingNodes();
    _updateNextNode();
  }

  function _renderCamList(devices) {
    const list = document.getElementById('cal-cam-list');
    if (!list) return;
    if (!devices.length) { list.innerHTML = '<div style="color:var(--c-text-dim);font-size:0.65rem">Sin cámaras detectadas</div>'; return; }

    list.innerHTML = devices.map(d => `
      <button class="cam-select-btn ${MHWCameraManager.getActive().board === d.deviceId ? 'active' : ''}"
        data-device="${d.deviceId}">
        ${d.type === 'external' ? '📷' : '💻'} ${d.label}
      </button>
    `).join('');

    list.querySelectorAll('.cam-select-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        list.querySelectorAll('.cam-select-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        await MHWCameraManager.open(btn.dataset.device, 'board', _video);
        _setStatus(`Cámara: ${btn.textContent.trim()}`);
      });
    });
  }

  function _updateNextNode() {
    const remaining = NODE_IDS.filter(id => !_nodeMap[id]);
    const label = document.getElementById('cal-node-label');
    const fill  = document.getElementById('cal-prog-fill');

    const done = NODE_IDS.length - remaining.length;
    const pct  = Math.round((done / NODE_IDS.length) * 100);

    if (fill)  fill.style.width  = pct + '%';

    if (remaining.length === 0) {
      if (label) label.textContent = '✓ Todos los nodos calibrados';
      const saveBtn = document.getElementById('cal-save');
      if (saveBtn) saveBtn.disabled = false;
    } else {
      if (label) label.textContent = `Click en nodo: ${remaining[0]}`;
      _pendingIdx = NODE_IDS.indexOf(remaining[0]);
    }
  }

  function _registerClick(e) {
    const rect   = _canvas.getBoundingClientRect();
    const scaleX = _video.videoWidth  / rect.width;
    const scaleY = _video.videoHeight / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top)  * scaleY;
    const radius = parseInt(document.getElementById('cal-radius')?.value || 35);

    const remaining = NODE_IDS.filter(id => !_nodeMap[id]);
    if (!remaining.length) return;
    const nodeId = remaining[0];

    _nodeMap[nodeId] = { x, y, radius };

    // Actualizar item en lista
    const item = document.getElementById(`node-item-${nodeId}`);
    if (item) {
      item.className = 'node-item done';
      item.innerHTML = `
        <span class="ni-id">${nodeId}</span>
        <span class="ni-coords">${Math.round(x)},${Math.round(y)}</span>
        <button class="ni-del" data-node="${nodeId}">✕</button>
      `;
      item.querySelector('.ni-del')?.addEventListener('click', () => {
        delete _nodeMap[nodeId];
        item.className = 'node-item';
        item.innerHTML = `<span class="ni-id">${nodeId}</span><span class="ni-pending">—</span>`;
        _updateNextNode();
        _drawExistingNodes();
      });
    }

    _drawExistingNodes();
    _updateNextNode();
  }

  function _drawExistingNodes() {
    if (!_ctx || !_video?.videoWidth) return;
    const synced = () => {
      _canvas.width  = _video.videoWidth;
      _canvas.height = _video.videoHeight;
      _ctx.clearRect(0, 0, _canvas.width, _canvas.height);

      for (const [nodeId, pos] of Object.entries(_nodeMap)) {
        const r = pos.radius || 35;
        _ctx.beginPath();
        _ctx.arc(pos.x, pos.y, r, 0, Math.PI*2);
        _ctx.strokeStyle = '#7ec87a';
        _ctx.lineWidth   = 2;
        _ctx.stroke();
        _ctx.fillStyle   = '#7ec87a33';
        _ctx.fill();

        _ctx.fillStyle = '#7ec87a';
        _ctx.font      = 'bold 12px Inter, sans-serif';
        _ctx.fillText(nodeId, pos.x - 10, pos.y + 4);
      }
    };
    if (_video.readyState >= 2) synced();
    else _video.addEventListener('loadeddata', synced, { once: true });
  }

  function _setStatus(msg) {
    const el = document.getElementById('cal-status');
    if (el) el.textContent = msg;
  }

  // ── Auto-detección de nodos con ArUco / contraste ─────────
  // Detección simplificada: busca los nodos circulares blancos del tablero
  async function _autoDetect() {
    if (!_video?.videoWidth) { _setStatus('⚠ Cámara no lista'); return; }
    _setStatus('Analizando tablero...');

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width  = _video.videoWidth;
    tempCanvas.height = _video.videoHeight;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(_video, 0, 0);
    const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);

    // Buscar círculos blancos/claros usando umbral de luminosidad
    const circles = _findBrightCircles(imageData, tempCanvas.width, tempCanvas.height);
    _setStatus(`Auto: ${circles.length} círculos detectados. Asignando a nodos...`);

    // Ordenar por posición (arriba-izquierda a abajo-derecha)
    circles.sort((a, b) => {
      const rowA = Math.floor(a.y / (tempCanvas.height / 5));
      const rowB = Math.floor(b.y / (tempCanvas.height / 5));
      if (rowA !== rowB) return rowA - rowB;
      return a.x - b.x;
    });

    const radius = parseInt(document.getElementById('cal-radius')?.value || 35);
    const assignable = NODE_IDS.slice(0, circles.length);
    assignable.forEach((nodeId, i) => {
      _nodeMap[nodeId] = { x: circles[i].x, y: circles[i].y, radius };
    });

    _drawExistingNodes();
    _updateNextNode();
    render(); // re-render lista
  }

  function _findBrightCircles(imageData, width, height) {
    const data = imageData.data;
    const threshold = 200;
    const gridSize  = Math.floor(Math.min(width, height) / 8);
    const found     = [];

    // Grilla de búsqueda: buscar zonas brillantes
    for (let gy = 1; gy < 7; gy++) {
      for (let gx = 1; gx < 7; gx++) {
        const cx = Math.floor(gx * gridSize);
        const cy = Math.floor(gy * gridSize);
        let sumBright = 0;
        let count = 0;

        for (let dy = -gridSize/2; dy < gridSize/2; dy += 2) {
          for (let dx = -gridSize/2; dx < gridSize/2; dx += 2) {
            const px = Math.round(cx + dx);
            const py = Math.round(cy + dy);
            if (px < 0 || px >= width || py < 0 || py >= height) continue;
            const i = (py * width + px) * 4;
            const lum = (data[i] * 0.299 + data[i+1] * 0.587 + data[i+2] * 0.114);
            if (lum > threshold) sumBright++;
            count++;
          }
        }

        if (sumBright / count > 0.3) {
          found.push({ x: cx, y: cy });
        }
      }
    }

    // Eliminar duplicados muy cercanos
    return found.filter((c, i) => !found.slice(0, i).some(
      p => Math.hypot(p.x - c.x, p.y - c.y) < gridSize * 0.8
    ));
  }

  function _bindEvents() {
    document.getElementById('cal-back')?.addEventListener('click', () => {
      MHWCameraManager.close('board');
      MHWApp.showScreen('hunting');
    });

    const canvasEl = document.getElementById('cal-canvas');
    canvasEl?.addEventListener('click', _registerClick);

    // Mover crosshair
    canvasEl?.addEventListener('mousemove', e => {
      const ch = document.getElementById('cal-crosshair');
      if (!ch) return;
      const rect = canvasEl.getBoundingClientRect();
      ch.style.left = (e.clientX - rect.left) + 'px';
      ch.style.top  = (e.clientY - rect.top)  + 'px';
    });

    document.getElementById('cal-radius')?.addEventListener('input', e => {
      const val = document.getElementById('cal-radius-val');
      if (val) val.textContent = e.target.value;
    });

    document.getElementById('cal-clear')?.addEventListener('click', () => {
      _nodeMap = {};
      _updateNextNode();
      if (_ctx) _ctx.clearRect(0, 0, _canvas?.width, _canvas?.height);
      render();
    });

    document.getElementById('cal-auto')?.addEventListener('click', _autoDetect);

    document.getElementById('cal-save')?.addEventListener('click', () => {
      MHWDetector.setNodeMap(_nodeMap);
      _setStatus(`✓ Calibración guardada — ${Object.keys(_nodeMap).length} nodos`);
      setTimeout(() => MHWApp.showScreen('hunting'), 1200);
    });

    // Borrar nodo individual
    document.querySelectorAll('.ni-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const nodeId = btn.dataset.node;
        delete _nodeMap[nodeId];
        render();
      });
    });
  }

  function _injectStyles() {
    if (document.getElementById('cal-styles')) return;
    const s = document.createElement('style');
    s.id = 'cal-styles';
    s.textContent = `
.cal-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.cal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.cal-title { text-align:center; }
.cal-title h2 { font-family:var(--font-display); font-size:1.1rem; color:var(--c-accent); letter-spacing:0.1em; }
.cal-progress { text-align:right; }
#cal-node-label { font-family:var(--font-display); font-size:0.8rem; color:var(--c-accent); display:block; margin-bottom:4px; }
.cal-prog-bar { width:120px; height:4px; background:var(--c-border); border-radius:2px; overflow:hidden; }
.cal-prog-fill { height:100%; background:var(--c-accent); transition:width 0.3s; }
.cal-body { display:flex; flex:1; overflow:hidden; }
.cal-video-wrap { flex:1; position:relative; background:#000; cursor:crosshair; }
#cal-video { width:100%; height:100%; object-fit:contain; }
#cal-canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:all; opacity:0.85; }
.cal-crosshair {
  position:absolute; pointer-events:none; z-index:10;
  width:20px; height:20px; margin-left:-10px; margin-top:-10px;
  border:2px solid #7ec87a;
  border-radius:50%;
}
.cal-crosshair::before, .cal-crosshair::after {
  content:''; position:absolute; background:#7ec87a;
}
.cal-crosshair::before { width:1px; height:30px; left:9px; top:-16px; }
.cal-crosshair::after  { width:30px; height:1px; left:-16px; top:9px; }
.cal-panel { width:280px; overflow-y:auto; padding:var(--sp-md); border-left:1px solid var(--c-border); display:flex; flex-direction:column; gap:var(--sp-md); }
.cal-instructions ol { padding-left:1.2rem; }
.cal-instructions li { font-family:var(--font-body); font-size:0.8rem; color:var(--c-text-muted); line-height:1.6; }
.cam-list { display:flex; flex-direction:column; gap:4px; }
.cam-select-btn { padding:var(--sp-xs) var(--sp-sm); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.68rem; cursor:pointer; text-align:left; transition:all var(--t-fast); }
.cam-select-btn:hover, .cam-select-btn.active { border-color:var(--c-accent); color:var(--c-accent); }
.nodes-list { display:grid; grid-template-columns:1fr 1fr; gap:3px; max-height:200px; overflow-y:auto; }
.node-item { display:flex; align-items:center; gap:4px; padding:3px 6px; background:var(--c-bg-card); border-radius:3px; font-family:var(--font-ui); font-size:0.62rem; }
.node-item.done { background:#0a1a0a; }
.ni-id { color:var(--c-text-muted); min-width:24px; }
.ni-coords { color:#7ec87a; flex:1; font-size:0.55rem; }
.ni-pending { color:var(--c-text-dim); }
.ni-del { background:none; color:var(--c-text-dim); font-size:0.6rem; cursor:pointer; border:none; transition:color var(--t-fast); padding:0 2px; }
.ni-del:hover { color:var(--c-danger); }
.cal-steps { list-style:decimal; padding-left:1.2rem; }
.cal-actions { display:flex; flex-direction:column; gap:var(--sp-xs); margin-top:auto; }
.cal-btn { padding:var(--sp-xs) var(--sp-md); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-display); font-size:0.72rem; letter-spacing:0.06em; cursor:pointer; transition:all var(--t-fast); }
.cal-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.cal-btn.primary { border-color:var(--c-accent); color:var(--c-accent); background:var(--c-accent-glow); }
.cal-btn.primary:hover:not(:disabled) { background:var(--c-accent); color:var(--c-bg-deep); }
.cal-btn:disabled { opacity:0.35; cursor:not-allowed; }
.cal-status { padding:var(--sp-xs) var(--sp-lg); border-top:1px solid var(--c-border); font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
