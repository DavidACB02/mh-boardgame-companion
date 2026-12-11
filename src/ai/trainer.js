/* ============================================================
   HERRAMIENTA DE ENTRENAMIENTO
   Captura imágenes del tablero, las etiqueta y prepara el
   dataset para entrenar el modelo custom con TensorFlow.js
   ============================================================ */

const MHWTrainer = (() => {

  let _dataset    = []; // Array de { imageBase64, labels: [{ class, bbox }] }
  let _capturing  = false;
  let _captureInterval = null;

  // Clases del modelo
  const CLASSES = [
    { id: 0, name: 'monster',        color: '#c84a30', key: 'm' },
    { id: 1, name: 'hunter_1',       color: '#7ec87a', key: '1' },
    { id: 2, name: 'hunter_2',       color: '#60c4e8', key: '2' },
    { id: 3, name: 'hunter_3',       color: '#e8943a', key: '3' },
    { id: 4, name: 'hunter_4',       color: '#c8a96e', key: '4' },
    { id: 5, name: 'behaviour_card', color: '#e8c87a', key: 'b' },
    { id: 6, name: 'attack_card',    color: '#a0c8e8', key: 'a' },
    { id: 7, name: 'track_token',    color: '#a07ab4', key: 't' },
    { id: 8, name: 'break_token',    color: '#e84a30', key: 'k' },
    { id: 9, name: 'bush',           color: '#4a8a4a', key: 'u' },
    { id: 10, name: 'rock',          color: '#8a7a6a', key: 'r' },
    { id: 11, name: 'pond',          color: '#4a6a8a', key: 'p' },
  ];

  function open() {
    render();
    MHWApp.showScreen('trainer');
  }

  function render() {
    const screen = document.getElementById('screen-trainer');
    if (!screen) return;
    const savedCount = _loadDataset().length;

    screen.innerHTML = `
      <div class="trainer-screen">
        <header class="trainer-header">
          <button class="back-btn" id="trainer-back">← Volver</button>
          <div class="trainer-title">
            <div class="logo-eyebrow">IA — Entrenamiento</div>
            <h2>Dataset de detección</h2>
          </div>
          <div class="trainer-stats">
            <span class="ts-val" id="dataset-count">${savedCount}</span>
            <span class="ts-label">imágenes</span>
          </div>
        </header>

        <div class="trainer-body">

          <!-- Panel de captura -->
          <div class="trainer-capture">
            <div class="section-label">Captura de imágenes</div>

            <div class="capture-video-wrap">
              <video id="trainer-video" autoplay playsinline muted></video>
              <!-- Canvas para dibujar el bbox mientras se etiqueta -->
              <canvas id="trainer-canvas"></canvas>
            </div>

            <div class="capture-controls">
              <button class="trainer-btn" id="btn-single-capture">
                📷 Capturar imagen
              </button>
              <button class="trainer-btn ${_capturing ? 'active' : ''}" id="btn-auto-capture">
                ${_capturing ? '⏹ Parar auto-captura' : '⏺ Auto-captura (2s)'}
              </button>
            </div>

            <!-- Selector de clase activa para etiquetar -->
            <div class="section-label" style="margin-top:var(--sp-md)">Clase a etiquetar (tecla rápida)</div>
            <div class="class-grid">
              ${CLASSES.map(cls => `
                <button class="class-btn" data-class="${cls.id}"
                  style="border-color:${cls.color}33;color:${cls.color}"
                  title="Tecla: ${cls.key}">
                  <span class="cls-key">[${cls.key}]</span>
                  ${cls.name}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Panel de imágenes capturadas -->
          <div class="trainer-gallery">
            <div class="section-label">Imágenes capturadas</div>
            <div class="gallery-grid" id="gallery-grid">
              ${_loadDataset().slice(-20).reverse().map((item, i) => `
                <div class="gallery-item" data-idx="${i}">
                  <img src="data:image/jpeg;base64,${item.imageBase64}" class="gi-img">
                  <div class="gi-labels">${item.labels.length} labels</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Panel de acciones -->
          <div class="trainer-actions-panel">
            <div class="section-label">Acciones del dataset</div>

            <div class="trainer-info">
              <div class="ti-row">
                <span>Imágenes totales</span>
                <strong id="total-imgs">${savedCount}</strong>
              </div>
              <div class="ti-row">
                <span>Labels totales</span>
                <strong id="total-labels">${_loadDataset().reduce((a,d) => a+d.labels.length, 0)}</strong>
              </div>
              <div class="ti-row">
                <span>Recomendado por clase</span>
                <strong>≥ 100</strong>
              </div>
            </div>

            <div class="trainer-guide">
              <div class="section-label">Guía de captura</div>
              <ul class="tg-list">
                <li>Varía ángulos y distancias de la cámara</li>
                <li>Captura con diferente iluminación</li>
                <li>Mueve las miniaturas entre capturas</li>
                <li>Incluye imágenes sin monstruo</li>
                <li>Captura ~100 imágenes por clase</li>
                <li>Etiqueta todas las instancias visibles</li>
              </ul>
            </div>

            <div class="trainer-export">
              <button class="trainer-btn" id="btn-export-dataset">
                💾 Exportar dataset (.json)
              </button>
              <button class="trainer-btn danger" id="btn-clear-dataset">
                🗑 Limpiar dataset
              </button>
              <div class="export-note">
                Exporta el dataset y usa la herramienta de entrenamiento
                (ver <code>tools/train.py</code>) para generar el modelo.
              </div>
            </div>
          </div>

        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
    _startCamera();
  }

  async function _startCamera() {
    const devices  = await MHWCameraManager.enumerate();
    const videoEl  = document.getElementById('trainer-video');
    await MHWCameraManager.autoAssign(videoEl, null);
  }

  function _captureImage() {
    const b64 = MHWCameraManager.captureBase64('board', 0.9);
    if (!b64) return;

    const entry = { imageBase64: b64, labels: [], capturedAt: Date.now() };
    _dataset = _loadDataset();
    _dataset.push(entry);
    _saveDataset(_dataset);

    const count = _dataset.length;
    const el = document.getElementById('dataset-count');
    if (el) el.textContent = count;
    const ti = document.getElementById('total-imgs');
    if (ti) ti.textContent = count;

    // Añadir thumbnail a la galería
    const grid = document.getElementById('gallery-grid');
    if (grid) {
      const div = document.createElement('div');
      div.className = 'gallery-item';
      div.innerHTML = `<img src="data:image/jpeg;base64,${b64}" class="gi-img"><div class="gi-labels">0 labels</div>`;
      grid.insertBefore(div, grid.firstChild);
      if (grid.children.length > 20) grid.removeChild(grid.lastChild);
    }

    // Flash visual
    const video = document.getElementById('trainer-video');
    if (video) {
      video.style.filter = 'brightness(2)';
      setTimeout(() => { video.style.filter = ''; }, 80);
    }
  }

  function _toggleAutoCapture() {
    _capturing = !_capturing;
    const btn = document.getElementById('btn-auto-capture');
    if (_capturing) {
      _captureInterval = setInterval(_captureImage, 2000);
      if (btn) { btn.classList.add('active'); btn.textContent = '⏹ Parar auto-captura'; }
    } else {
      clearInterval(_captureInterval);
      if (btn) { btn.classList.remove('active'); btn.textContent = '⏺ Auto-captura (2s)'; }
    }
  }

  // ── Persistencia del dataset en localStorage ──────────────
  // Nota: para datasets grandes, se exportará a fichero
  const DATASET_KEY = 'mhw-training-dataset';
  const MAX_LOCAL_ITEMS = 50; // Limitar en localStorage

  function _saveDataset(data) {
    const truncated = data.slice(-MAX_LOCAL_ITEMS);
    try {
      localStorage.setItem(DATASET_KEY, JSON.stringify(truncated));
    } catch(e) {
      console.warn('[Trainer] localStorage lleno, exporta el dataset.');
    }
  }

  function _loadDataset() {
    try {
      return JSON.parse(localStorage.getItem(DATASET_KEY) || '[]');
    } catch { return []; }
  }

  function _exportDataset() {
    const data = _loadDataset();
    if (!data.length) return;

    const exportData = {
      version: '1.0',
      classes: CLASSES,
      images: data.map((item, i) => ({
        id: i,
        capturedAt: item.capturedAt,
        imageBase64: item.imageBase64,
        labels: item.labels,
      })),
      exportedAt: Date.now(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `mhw-dataset-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function _bindEvents() {
    document.getElementById('trainer-back')?.addEventListener('click', () => {
      if (_capturing) _toggleAutoCapture();
      MHWCameraManager.close('board');
      MHWApp.showScreen('menu');
    });

    document.getElementById('btn-single-capture')?.addEventListener('click', _captureImage);
    document.getElementById('btn-auto-capture')?.addEventListener('click', _toggleAutoCapture);
    document.getElementById('btn-export-dataset')?.addEventListener('click', _exportDataset);

    document.getElementById('btn-clear-dataset')?.addEventListener('click', () => {
      MHWModal.confirm({
        title: 'Limpiar dataset',
        message: 'Se eliminarán todas las imágenes capturadas localmente. Las exportadas se mantienen.',
        danger: true,
        onConfirm: () => {
          localStorage.removeItem(DATASET_KEY);
          _dataset = [];
          render();
        },
      });
    });

    // Teclas rápidas de clase
    document.addEventListener('keydown', _handleKey);
  }

  let _activeClass = 0;
  function _handleKey(e) {
    if (!document.getElementById('screen-trainer')?.classList.contains('active')) return;
    const cls = CLASSES.find(c => c.key === e.key.toLowerCase());
    if (cls) {
      _activeClass = cls.id;
      document.querySelectorAll('.class-btn').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.class) === cls.id);
      });
    }
    if (e.key === ' ') { e.preventDefault(); _captureImage(); }
  }

  function _injectStyles() {
    if (document.getElementById('trainer-styles')) return;
    const s = document.createElement('style');
    s.id = 'trainer-styles';
    s.textContent = `
.trainer-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.trainer-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.trainer-title { text-align:center; }
.trainer-title h2 { font-family:var(--font-display); font-size:1.1rem; color:var(--c-accent); letter-spacing:0.1em; }
.trainer-stats { text-align:right; }
.ts-val { font-family:var(--font-display); font-size:1.5rem; color:var(--c-accent); display:block; }
.ts-label { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-muted); }
.trainer-body { display:flex; flex:1; overflow:hidden; gap:0; }
.trainer-capture { width:320px; padding:var(--sp-md); border-right:1px solid var(--c-border); overflow-y:auto; display:flex; flex-direction:column; gap:var(--sp-sm); }
.capture-video-wrap { position:relative; background:#000; border-radius:var(--radius-md); overflow:hidden; aspect-ratio:16/9; }
#trainer-video { width:100%; height:100%; object-fit:cover; }
#trainer-canvas { position:absolute; inset:0; width:100%; height:100%; }
.capture-controls { display:flex; gap:var(--sp-xs); }
.trainer-btn { flex:1; padding:var(--sp-xs) var(--sp-sm); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.68rem; cursor:pointer; transition:all var(--t-fast); text-align:center; }
.trainer-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.trainer-btn.active { border-color:var(--c-danger); color:var(--c-danger); }
.trainer-btn.danger { border-color:var(--c-danger); color:var(--c-danger); }
.class-grid { display:grid; grid-template-columns:1fr 1fr; gap:4px; }
.class-btn { padding:4px 8px; background:none; border:1px solid; border-radius:3px; font-family:var(--font-ui); font-size:0.62rem; cursor:pointer; transition:all var(--t-fast); text-align:left; }
.class-btn.active { background:rgba(255,255,255,0.05); }
.cls-key { font-size:0.55rem; opacity:0.6; }
.trainer-gallery { flex:1; overflow-y:auto; padding:var(--sp-md); border-right:1px solid var(--c-border); }
.gallery-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(100px,1fr)); gap:6px; }
.gallery-item { position:relative; border-radius:4px; overflow:hidden; border:1px solid var(--c-border); cursor:pointer; }
.gi-img { width:100%; aspect-ratio:16/9; object-fit:cover; display:block; }
.gi-labels { position:absolute; bottom:0; right:0; background:rgba(0,0,0,0.75); font-family:var(--font-ui); font-size:0.55rem; color:var(--c-accent); padding:2px 4px; }
.trainer-actions-panel { width:240px; padding:var(--sp-md); overflow-y:auto; display:flex; flex-direction:column; gap:var(--sp-md); }
.trainer-info { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); padding:var(--sp-sm); }
.ti-row { display:flex; justify-content:space-between; font-family:var(--font-ui); font-size:0.68rem; color:var(--c-text-muted); padding:3px 0; }
.ti-row strong { color:var(--c-accent); }
.tg-list { list-style:disc; padding-left:1.2rem; display:flex; flex-direction:column; gap:3px; }
.tg-list li { font-family:var(--font-body); font-size:0.78rem; color:var(--c-text-muted); line-height:1.4; }
.trainer-export { display:flex; flex-direction:column; gap:var(--sp-xs); }
.export-note { font-family:var(--font-body); font-style:italic; font-size:0.72rem; color:var(--c-text-dim); line-height:1.4; }
code { font-family:var(--font-mono,monospace); font-size:0.68rem; color:var(--c-accent); background:var(--c-bg-card); padding:1px 4px; border-radius:3px; }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
