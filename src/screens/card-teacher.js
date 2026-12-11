/* ============================================================
   CARD TEACHER SCREEN — Sesión dedicada para enseñar cartas al
   sistema antes de jugar. Flujo:
     1. Elegir el TIPO de carta que se va a enseñar.
     2. Capturar la carta con la cámara (encuadre guiado).
     3. El sistema recorta por plantilla y lee cada campo.
     4. El usuario confirma o corrige lo leído.
     5. Se guarda como "carta conocida" (por código de referencia
        si se leyó bien, o como ejemplo de icono en la biblioteca).
   ============================================================ */

const MHWCardTeacherScreen = (() => {

  const KNOWN_CARDS_KEY = 'mhw-known-cards';

  let _selectedType = null;
  let _lastCapture = null;
  let _lastReading = null;
  let _lastSharpnessWarning = false;
  // Umbral de varianza de Laplaciano por debajo del cual se avisa de
  // posible desenfoque. Calibrado de forma conservadora (deliberadamente
  // bajo) para no generar falsos avisos sobre fotos perfectamente
  // válidas — es solo una señal informativa, nunca bloquea el flujo.
  const SHARPNESS_WARNING_THRESHOLD = 15;
  let _videoEl = null;
  let _staticRendered = false; // si ya se pintó la columna de cámara (no debe rehacerse)

  function open() {
    _staticRendered = false;
    render();
    MHWApp.showScreen('card-teacher');
  }

  function render() {
    const screen = document.getElementById('screen-card-teacher');
    if (!screen) return;

    // La columna de captura (con el <video> y el <select> de cámara)
    // solo se pinta UNA VEZ por apertura de pantalla. Volver a generar
    // su innerHTML en cada interacción destruiría el elemento <video>
    // y dejaría el stream de la cámara "huérfano", obligando a
    // reabrirla constantemente y provocando parpadeos/fallos.
    if (!_staticRendered) {
      _renderStaticShell(screen);
      _staticRendered = true;
      _bindStaticEvents();
      _startCamera();
    }

    _renderDynamicParts();
  }

  function _renderStaticShell(screen) {
    const cardTypes = Object.entries(MHW_CARD_TEMPLATES);

    screen.innerHTML = `
      <div class="teacher-screen">
        <header class="teacher-header">
          <button class="back-btn" id="teacher-back">← Volver</button>
          <div class="teacher-title">
            <div class="logo-eyebrow">IA — Enseñanza de Cartas</div>
            <h2>Reconocimiento estructural</h2>
          </div>
          <div class="teacher-stats">
            <span class="ts-val" id="teacher-known-count">0</span>
            <span class="ts-label">cartas conocidas</span>
          </div>
        </header>

        <div class="teacher-body">

          <div class="teacher-capture-col">
            <div class="section-label">1. Tipo de carta a enseñar</div>
            <div class="type-grid" id="teacher-type-grid">
              ${cardTypes.map(([key, tpl]) => `
                <button class="type-btn" data-type="${key}">
                  ${tpl.label}
                </button>
              `).join('')}
            </div>

            <div class="section-label" style="margin-top:var(--sp-md)">2. Encuadra la carta</div>
            <select class="field-input" id="teacher-camera-select" style="margin-bottom:6px"></select>
            <div class="capture-video-wrap">
              <video id="teacher-video" autoplay playsinline muted></video>
              <div class="card-guide-overlay"></div>
            </div>
            <button class="teacher-btn primary" id="btn-capture-card" disabled>
              📷 Capturar y leer
            </button>
          </div>

          <div class="teacher-result-col" id="teacher-result-col">
            <div class="section-label">3. Resultado de lectura</div>
            <div id="teacher-result-content"></div>
          </div>

        </div>
      </div>
    `;

    _injectStyles();
  }

  function _renderDynamicParts() {
    // Contador de cartas conocidas
    const countEl = document.getElementById('teacher-known-count');
    if (countEl) countEl.textContent = _loadKnownCards().length;

    // Resaltar tipo seleccionado
    document.querySelectorAll('.type-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.type === _selectedType);
    });

    // Habilitar/deshabilitar botón de captura
    const captureBtn = document.getElementById('btn-capture-card');
    if (captureBtn) captureBtn.disabled = !_selectedType;

    // Resultado de lectura (o estado vacío)
    const resultContent = document.getElementById('teacher-result-content');
    if (resultContent) {
      resultContent.innerHTML = _lastReading ? _renderReadingResult() : `
        <div class="teacher-empty-state">
          <p>Selecciona un tipo de carta, encuádrala bien centrada
             y pulsa "Capturar y leer" para ver qué interpreta el sistema.</p>
        </div>
      `;
      _bindResultEvents();
    }
  }

  function _renderReadingResult() {
    const template = MHW_CARD_TEMPLATES[_selectedType];
    return `
      ${_lastSharpnessWarning ? `
        <div class="sharpness-warning">
          ⚠ Esta captura parece poco nítida (posible desenfoque de la cámara).
          Si los campos salen vacíos o con texto extraño, prueba a volver a
          capturar — puede que el autoenfoque no estuviera asentado.
        </div>
      ` : ''}
      <div class="reading-preview">
        <img src="${_lastCapture.toDataURL('image/jpeg', 0.85)}" class="reading-thumb">
      </div>
      <div class="reading-fields">
        ${Object.entries(_lastReading).map(([fieldName, result]) => `
          <div class="field-row" data-field="${fieldName}">
            <label class="field-label">
              ${fieldName}
              ${result.fromMemory ? '<span class="memory-badge">✓ ya conocida</span>' : ''}
            </label>
            ${_renderFieldInput(fieldName, result, template.fields[fieldName])}
          </div>
        `).join('')}
      </div>
      <div class="teacher-confirm-actions">
        <button class="teacher-btn primary" id="btn-confirm-card">✓ Confirmar y guardar</button>
        <button class="teacher-btn" id="btn-discard-card">Descartar</button>
      </div>
    `;
  }

  function _renderFieldInput(fieldName, result, fieldDef) {
    if (fieldDef?.type === 'icon_classify') {
      const guess = result.value;
      const thumb = result.raw ? `<img src="${result.raw}" class="icon-thumb">` : '';
      return `
        <div class="icon-field">
          ${thumb}
          <input type="text" class="field-input" data-field-name="${fieldName}"
            placeholder="Nombre de la clase (ej. fire, water...)"
            value="${guess?.className || ''}">
          ${guess ? `<span class="confidence-badge">${Math.round((guess.confidence||0)*100)}% <small>(${guess.sampleSize||0} ej.)</small></span>` : '<span class="confidence-badge unknown">sin ejemplos aún</span>'}
        </div>
      `;
    }
    if (fieldDef?.type === 'movement_cross') {
      const mv = result.value || {};
      return `
        <div class="movement-field">
          <select class="field-input" data-field-name="${fieldName}:arm">
            <option value="towardsTarget" ${mv.arm==='towardsTarget'?'selected':''}>Hacia el objetivo</option>
            <option value="awayTarget" ${mv.arm==='awayTarget'?'selected':''}>Alejándose</option>
            <option value="left" ${mv.arm==='left'?'selected':''}>Izquierda</option>
            <option value="right" ${mv.arm==='right'?'selected':''}>Derecha</option>
          </select>
          <input type="number" class="field-input" data-field-name="${fieldName}:value"
            value="${mv.value ?? ''}" placeholder="nº nodos" style="width:70px">
        </div>
      `;
    }
    if (fieldDef?.type === 'ocr_code') {
      const code = result.value;
      return `<input type="text" class="field-input" data-field-name="${fieldName}"
        value="${code ? code.raw : ''}" placeholder="MHW:XX 000/000">`;
    }
    const val = typeof result.value === 'object' ? JSON.stringify(result.value) : (result.value ?? '');
    return `<input type="text" class="field-input" data-field-name="${fieldName}" value="${val}">`;
  }

  let _currentDeviceId = null;

  async function _startCamera() {
    _videoEl = document.getElementById('teacher-video');
    const select = document.getElementById('teacher-camera-select');
    if (!_videoEl || !select) return;

    select.innerHTML = `<option value="">Buscando cámaras...</option>`;

    let devices = [];
    try {
      devices = await MHWCameraManager.enumerate();
    } catch (e) {
      console.error('[CardTeacher] Error enumerando cámaras:', e);
    }

    if (!devices.length) {
      select.innerHTML = `<option value="">Sin cámaras detectadas</option>`;
      return;
    }

    select.innerHTML = devices.map(d =>
      `<option value="${d.deviceId}">${d.label} (${d.type})</option>`
    ).join('');

    // Restaurar la cámara que ya estuviera elegida, o usar la primera externa por defecto
    const preferred = devices.find(d => d.deviceId === _currentDeviceId)
      || devices.find(d => d.type === 'external')
      || devices[0];
    select.value = preferred.deviceId;

    await _openSelectedCamera(preferred.deviceId);

    select.onchange = () => _openSelectedCamera(select.value);
  }

  async function _openSelectedCamera(deviceId) {
    if (!deviceId || !_videoEl) return;
    _currentDeviceId = deviceId;
    try {
      await MHWCameraManager.open(deviceId, 'board', _videoEl);
    } catch (e) {
      console.error('[CardTeacher] No se pudo abrir la cámara seleccionada:', e);
      alert('No se pudo abrir esa cámara: ' + e.message);
    }
  }

  async function _captureAndRead() {
    if (!_selectedType || !_videoEl || !_videoEl.videoWidth) return;

    const btn = document.getElementById('btn-capture-card');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Leyendo...'; }

    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = _videoEl.videoWidth;
    rawCanvas.height = _videoEl.videoHeight;
    rawCanvas.getContext('2d').drawImage(_videoEl, 0, 0);

    // Detectar y recortar el rectángulo real de la carta dentro del
    // frame, para que las coordenadas relativas de la plantilla no
    // dependan de un encuadre manual perfecto.
    let canvas = rawCanvas;
    try {
      const { canvas: cropped, detected } = MHWCardDetector.detectAndCrop(rawCanvas);
      canvas = cropped;
      if (!detected) {
        console.warn('[CardTeacher] No se detectó un contorno claro de carta; usando el encuadre completo.');
      }
    } catch (e) {
      console.warn('[CardTeacher] Error detectando contorno, usando encuadre completo:', e.message);
    }

    _lastCapture = canvas;
    try {
      // Aviso (no bloqueo) si la captura sale notablemente borrosa —
      // frecuente cuando el autoenfoque de la cámara virtual no ha
      // asentado en el instante exacto del clic. Esto explica capturas
      // que devuelven todos los campos vacíos sin que haya ningún
      // problema de plantilla o de memoria: simplemente no hay texto
      // legible en la imagen de partida.
      const sharpness = MHWCardDetector.measureSharpness(canvas);
      _lastSharpnessWarning = sharpness < SHARPNESS_WARNING_THRESHOLD;
      if (_lastSharpnessWarning) {
        console.warn(`[CardTeacher] Imagen capturada con poca nitidez (${sharpness.toFixed(1)}). Es probable que el OCR falle; considera volver a capturar.`);
      }

      _lastReading = await MHWCardReader.readCard(canvas, _selectedType);

      // Si esta carta exacta ya fue confirmada antes (por código de
      // referencia o por huella visual), usar esos datos ya corregidos
      // en vez de fiarse del OCR en vivo, que puede variar de una
      // captura a otra por ángulo/luz/desenfoque.
      const refCode = _lastReading.referenceCode?.value;
      const observedName = _lastReading.name?.value || null;
      const recalled = MHWKnownCardsMemory.recall(canvas, refCode, observedName);
      if (recalled) {
        console.log(`[CardTeacher] Carta ya conocida (match por ${recalled.matchedBy}), aplicando datos confirmados.`);
        Object.entries(recalled.entry.fields).forEach(([fieldName, value]) => {
          if (_lastReading[fieldName]) {
            _lastReading[fieldName] = { ..._lastReading[fieldName], value, fromMemory: true };
          }
        });
      }
    } catch (e) {
      console.error('[CardTeacher] Error leyendo carta:', e);
      _lastReading = null;
      alert('No se pudo leer la carta: ' + e.message);
    }

    if (btn) { btn.disabled = false; btn.textContent = '📷 Capturar y leer'; }
    render();
  }

  function _confirmCard() {
    const screen = document.getElementById('screen-card-teacher');
    const template = MHW_CARD_TEMPLATES[_selectedType];
    const finalData = { type: _selectedType, fields: {}, confirmedAt: Date.now() };

    screen.querySelectorAll('[data-field-name]').forEach(input => {
      const key = input.dataset.fieldName;
      if (key.includes(':')) {
        const [field, sub] = key.split(':');
        finalData.fields[field] = finalData.fields[field] || {};
        finalData.fields[field][sub] = input.value;
      } else {
        finalData.fields[key] = input.value;
      }
    });

    Object.entries(template.fields).forEach(([fieldName, fieldDef]) => {
      if (fieldDef.type === 'icon_classify') {
        const className = finalData.fields[fieldName];
        const raw = _lastReading[fieldName]?.raw;
        if (className && raw) {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = img.width; c.height = img.height;
            c.getContext('2d').drawImage(img, 0, 0);
            MHWIconLibrary.addExample(fieldName, className, c);
          };
          img.src = raw;
        }
      }

      // Para campos numéricos/de texto: si el valor final que el
      // usuario confirmó es DISTINTO al que el motor encontró
      // automáticamente, es una corrección real. Se intenta localizar
      // ese valor corregido entre las palabras OCR de esta captura y,
      // si se encuentra, se generaliza el aprendizaje a TODAS las
      // cartas futuras de este mismo tipo — no solo a esta carta.
      if (['ocr_number', 'ocr_text', 'icon_with_number'].includes(fieldDef.type)) {
        const autoValue = _lastReading[fieldName]?.value;
        const correctedValue = finalData.fields[fieldName];
        const autoValueStr = autoValue === null || autoValue === undefined ? '' : String(autoValue).trim();
        if (correctedValue && correctedValue.trim() !== autoValueStr) {
          const learned = MHWCardReader.learnFromCorrection(_selectedType, fieldName, correctedValue);
          if (learned) {
            console.log(`[CardTeacher] Región de "${fieldName}" ajustada a partir de esta corrección (aplicará a futuras cartas de este tipo).`);
          }
        }
      }
    });

    // Recordar esta carta (por código y/o huella visual) con sus
    // valores ya confirmados/corregidos por el usuario, para que la
    // próxima vez que se vea no dependa del OCR en vivo.
    const refCode = _lastReading?.referenceCode?.value;
    MHWKnownCardsMemory.remember(_lastCapture, refCode, finalData.fields);

    const known = _loadKnownCards();
    known.push(finalData);
    _saveKnownCards(known);

    _lastCapture = null;
    _lastReading = null;
    render();
  }

  function _discardCard() {
    _lastCapture = null;
    _lastReading = null;
    render();
  }

  function _loadKnownCards() {
    try {
      return JSON.parse(localStorage.getItem(KNOWN_CARDS_KEY) || '[]');
    } catch { return []; }
  }

  function _saveKnownCards(list) {
    try {
      localStorage.setItem(KNOWN_CARDS_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('[CardTeacher] No se pudo guardar (localStorage lleno):', e.message);
    }
  }

  function _bindStaticEvents() {
    document.getElementById('teacher-back')?.addEventListener('click', () => {
      MHWCameraManager.close('board');
      MHWApp.showScreen('menu');
    });

    document.querySelectorAll('.type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        _selectedType = btn.dataset.type;
        _lastCapture = null;
        _lastReading = null;
        render();
      });
    });

    document.getElementById('btn-capture-card')?.addEventListener('click', _captureAndRead);
  }

  function _bindResultEvents() {
    document.getElementById('btn-confirm-card')?.addEventListener('click', _confirmCard);
    document.getElementById('btn-discard-card')?.addEventListener('click', _discardCard);
  }

  function _injectStyles() {
    if (document.getElementById('card-teacher-styles')) return;
    const s = document.createElement('style');
    s.id = 'card-teacher-styles';
    s.textContent = `
.teacher-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.teacher-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.teacher-title { text-align:center; }
.teacher-title h2 { font-family:var(--font-display); font-size:1.1rem; color:var(--c-accent); letter-spacing:0.1em; }
.teacher-stats { text-align:right; }
.teacher-body { display:flex; flex:1; overflow:hidden; gap:0; }
.teacher-capture-col { width:380px; padding:var(--sp-md); border-right:1px solid var(--c-border); overflow-y:auto; display:flex; flex-direction:column; gap:var(--sp-sm); }
.teacher-result-col { flex:1; padding:var(--sp-md); overflow-y:auto; display:flex; flex-direction:column; gap:var(--sp-md); }
.type-grid { display:grid; grid-template-columns:1fr 1fr; gap:4px; }
.type-btn { padding:6px 8px; background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.65rem; cursor:pointer; transition:all var(--t-fast); text-align:left; }
.type-btn:hover { border-color:var(--c-border-accent); }
.type-btn.active { border-color:var(--c-accent); color:var(--c-accent-bright); background:rgba(255,255,255,0.04); }
.capture-video-wrap { position:relative; background:#000; border-radius:var(--radius-md); overflow:hidden; aspect-ratio:3/4; }
#teacher-video { width:100%; height:100%; object-fit:cover; }
.card-guide-overlay { position:absolute; inset:8%; border:2px dashed var(--c-accent); border-radius:8px; opacity:0.5; pointer-events:none; }
.teacher-btn { padding:var(--sp-sm) var(--sp-md); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.75rem; cursor:pointer; transition:all var(--t-fast); }
.teacher-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.teacher-btn.primary { border-color:var(--c-accent); color:var(--c-accent-bright); }
.teacher-btn[disabled] { opacity:0.4; cursor:not-allowed; }
.teacher-empty-state { color:var(--c-text-dim); font-family:var(--font-body); font-style:italic; padding:var(--sp-xl); text-align:center; }
.reading-preview { text-align:center; }
.reading-thumb { max-width:240px; border-radius:var(--radius-md); border:1px solid var(--c-border); }
.reading-fields { display:flex; flex-direction:column; gap:var(--sp-sm); }
.field-row { display:flex; flex-direction:column; gap:3px; }
.field-row .field-label { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-accent); letter-spacing:0.06em; text-transform:uppercase; display:flex; align-items:center; gap:6px; }
.memory-badge { font-family:var(--font-ui); font-size:0.58rem; color:#7fd88f; text-transform:none; letter-spacing:0; }
.field-input { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:4px; color:var(--c-text-primary); font-family:var(--font-ui); font-size:0.75rem; padding:5px 8px; }
.icon-field { display:flex; align-items:center; gap:6px; }
.icon-thumb { width:32px; height:32px; object-fit:cover; border-radius:4px; border:1px solid var(--c-border); }
.confidence-badge { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-accent); white-space:nowrap; }
.confidence-badge.unknown { color:var(--c-text-dim); }
.movement-field { display:flex; gap:6px; }
.teacher-confirm-actions { display:flex; gap:var(--sp-sm); }
.sharpness-warning {
  background: rgba(200,150,40,0.12); border: 1px solid rgba(200,150,40,0.5);
  border-radius: var(--radius-md); padding: var(--sp-sm) var(--sp-md);
  font-family: var(--font-ui); font-size: 0.72rem; color: #d9b35c;
  line-height: 1.5;
}
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
