/* ============================================================
   AI DETECTION ENGINE — TensorFlow.js
   Detecta en tiempo real:
     · Posición de miniaturas (monstruo + cazadores) en el tablero
     · Cartas de comportamiento del monstruo
     · Cartas de ataque en los stamina boards
   ============================================================ */

const MHWDetector = (() => {

  // ── Estado del detector ───────────────────────────────────
  let _model        = null;   // Modelo COCO-SSD base o modelo custom
  let _customModel  = null;   // Modelo entrenado con cartas MHW
  let _running      = false;
  let _raf          = null;   // requestAnimationFrame handle
  let _canvas       = null;   // Canvas de overlay para dibujar detecciones
  let _ctx          = null;
  let _lastResult   = null;

  // Colores por tipo de entidad
  const COLORS = {
    monster:  '#c84a30',
    hunter_0: '#7ec87a',
    hunter_1: '#60c4e8',
    hunter_2: '#e8943a',
    hunter_3: '#c8a96e',
    card:     '#e8c87a',
    token:    '#a07ab4',
    terrain:  '#6a8a64',
  };

  // ── Carga del modelo ──────────────────────────────────────
  async function loadBaseModel() {
    if (!window.cocoSsd) {
      throw new Error('COCO-SSD no disponible. Asegúrate de cargar el script.');
    }
    _model = await cocoSsd.load({ base: 'mobilenet_v2' });
    console.log('[AI] Modelo COCO-SSD base cargado.');
    return _model;
  }

  async function loadCustomModel(modelPath = 'ai-models/mhw-board/model.json') {
    try {
      _customModel = await tf.loadGraphModel(modelPath);
      console.log('[AI] Modelo custom MHW cargado desde', modelPath);
      return _customModel;
    } catch (e) {
      console.warn('[AI] Modelo custom no disponible aún. Usando modo manual + COCO-SSD.', e.message);
      return null;
    }
  }

  async function init(overlayCanvas) {
    _canvas = overlayCanvas;
    _ctx    = overlayCanvas?.getContext('2d');

    try {
      await loadBaseModel();
    } catch (e) {
      console.warn('[AI] No se pudo cargar el modelo base:', e.message);
    }

    await loadCustomModel();
    console.log('[AI] Detector inicializado.');
  }

  // ── Loop de detección en tiempo real ──────────────────────
  function startLoop(videoEl, onDetection) {
    if (_running) return;
    _running = true;

    const _loop = async () => {
      if (!_running) return;

      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        try {
          const result = await detect(videoEl);
          if (result) {
            _lastResult = result;
            _drawOverlay(result, videoEl);
            if (onDetection) onDetection(result);
          }
        } catch (e) {
          // Silenciar errores de frame individual
        }
      }

      // 15 FPS es suficiente para el tablero
      setTimeout(() => { _raf = requestAnimationFrame(_loop); }, 66);
    };

    _raf = requestAnimationFrame(_loop);
  }

  function stopLoop() {
    _running = false;
    if (_raf) { cancelAnimationFrame(_raf); _raf = null; }
  }

  // ── Detección principal ───────────────────────────────────
  async function detect(videoEl) {
    if (!_model && !_customModel) return _manualFallback();

    // Si tenemos modelo custom, usarlo primero
    if (_customModel) {
      return await _detectWithCustomModel(videoEl);
    }

    // Fallback: COCO-SSD (detecta personas y objetos comunes)
    return await _detectWithCocoSsd(videoEl);
  }

  // ── COCO-SSD (personas = cazadores, objetos grandes = monstruo) ──
  async function _detectWithCocoSsd(videoEl) {
    const predictions = await _model.detect(videoEl);
    const result = { miniatures: [], cards: [], tokens: [], raw: predictions };

    for (const pred of predictions) {
      if (pred.score < 0.45) continue;

      const [x, y, w, h] = pred.bbox;
      const cx = x + w / 2;
      const cy = y + h / 2;

      // Personas → cazadores (en una mesa de juego con miniaturas es una heurística burda)
      if (pred.class === 'person') {
        result.miniatures.push({
          type:       'hunter',
          confidence: pred.score,
          bbox:       pred.bbox,
          center:     { x: cx, y: cy },
          node:       null, // se calculará con el mapa de nodos
        });
      }

      // Objetos grandes en el tablero → posible monstruo
      if (['sports ball', 'bottle', 'cup', 'bowl', 'vase', 'teddy bear', 'cat', 'dog'].includes(pred.class)) {
        result.miniatures.push({
          type:       'monster',
          confidence: pred.score,
          bbox:       pred.bbox,
          center:     { x: cx, y: cy },
          node:       null,
        });
      }
    }

    return result;
  }

  // ── Modelo custom MHW ─────────────────────────────────────
  async function _detectWithCustomModel(videoEl) {
    const tensor = tf.browser.fromPixels(videoEl)
      .resizeBilinear([416, 416])
      .div(255.0)
      .expandDims(0);

    let result = { miniatures: [], cards: [], tokens: [] };

    try {
      const output = await _customModel.executeAsync(tensor);
      // El output depende de cómo se haya exportado el modelo
      // Aquí asumimos formato [boxes, scores, classes, numDetections]
      const boxes      = await output[0].array();
      const scores     = await output[1].array();
      const classes    = await output[2].array();
      const numDets    = await output[3].array();

      const n = numDets[0];
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;

      for (let i = 0; i < n; i++) {
        if (scores[0][i] < 0.5) continue;
        const [y1, x1, y2, x2] = boxes[0][i];
        const bbox = [x1*vw, y1*vh, (x2-x1)*vw, (y2-y1)*vh];
        const cx   = (x1+x2)/2 * vw;
        const cy   = (y1+y2)/2 * vh;
        const cls  = Math.round(classes[0][i]);

        const detection = {
          confidence: scores[0][i],
          bbox,
          center: { x: cx, y: cy },
          node: null,
        };

        // Clases del modelo custom (se definen al entrenar)
        // 0: monster, 1-4: hunters, 5: behaviour_card, 6: attack_card,
        // 7: track_token, 8: break_token, 9: terrain_bush, 10: terrain_rock, 11: terrain_pond
        switch (cls) {
          case 0:
            result.miniatures.push({ ...detection, type: 'monster' }); break;
          case 1: case 2: case 3: case 4:
            result.miniatures.push({ ...detection, type: 'hunter', hunterIdx: cls - 1 }); break;
          case 5:
            result.cards.push({ ...detection, cardType: 'behaviour' }); break;
          case 6:
            result.cards.push({ ...detection, cardType: 'attack' }); break;
          case 7:
            result.tokens.push({ ...detection, tokenType: 'track' }); break;
          case 8:
            result.tokens.push({ ...detection, tokenType: 'break' }); break;
          case 9: case 10: case 11:
            result.tokens.push({ ...detection, tokenType: ['bush','rock','pond'][cls-9] }); break;
        }
      }

      // Limpiar tensors
      output.forEach(t => t.dispose());
    } catch (e) {
      console.warn('[AI] Error en custom model inference:', e);
    } finally {
      tensor.dispose();
    }

    return result;
  }

  // ── Mapa de nodos ─────────────────────────────────────────
  // El calibrador define dónde está cada nodo en la imagen de la cámara
  let _nodeMap = null; // { nodeId: { x, y, radius } }[]

  function setNodeMap(nodeMap) {
    _nodeMap = nodeMap;
    MHWSave.save('ai-node-map', nodeMap);
    console.log('[AI] Mapa de nodos actualizado:', Object.keys(nodeMap).length, 'nodos');
  }

  function loadNodeMap() {
    _nodeMap = MHWSave.load('ai-node-map');
    return _nodeMap;
  }

  // Asignar nodo a una detección por proximidad
  function _assignNode(detection) {
    if (!_nodeMap) return null;
    const { x, y } = detection.center;
    let closest = null;
    let minDist = Infinity;

    for (const [nodeId, nodePos] of Object.entries(_nodeMap)) {
      const dx = nodePos.x - x;
      const dy = nodePos.y - y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist < minDist && dist < (nodePos.radius || 40)) {
        minDist = dist;
        closest = nodeId;
      }
    }
    return closest;
  }

  // Asignar nodos a todas las detecciones
  function _enrichWithNodes(result) {
    if (!_nodeMap) return result;
    result.miniatures = result.miniatures.map(d => ({
      ...d, node: _assignNode(d),
    }));
    return result;
  }

  // ── Overlay de dibujo ─────────────────────────────────────
  function _drawOverlay(result, videoEl) {
    if (!_ctx || !_canvas) return;

    // Escalar canvas al tamaño del vídeo
    _canvas.width  = videoEl.videoWidth;
    _canvas.height = videoEl.videoHeight;
    _ctx.clearRect(0, 0, _canvas.width, _canvas.height);

    // Dibujar nodos del mapa
    if (_nodeMap) {
      _ctx.globalAlpha = 0.25;
      for (const [nodeId, pos] of Object.entries(_nodeMap)) {
        _ctx.beginPath();
        _ctx.arc(pos.x, pos.y, pos.radius || 30, 0, Math.PI * 2);
        _ctx.strokeStyle = '#ffffff';
        _ctx.lineWidth = 1;
        _ctx.stroke();
        _ctx.fillStyle = '#ffffff';
        _ctx.font = '10px Inter, sans-serif';
        _ctx.fillText(nodeId, pos.x - 8, pos.y + 4);
      }
      _ctx.globalAlpha = 1;
    }

    // Dibujar miniaturas detectadas
    for (const det of result.miniatures) {
      const [x, y, w, h] = det.bbox;
      const color = det.type === 'monster'
        ? COLORS.monster
        : COLORS[`hunter_${det.hunterIdx ?? 0}`] || COLORS.hunter_0;

      _ctx.strokeStyle = color;
      _ctx.lineWidth   = 2;
      _ctx.strokeRect(x, y, w, h);

      // Etiqueta
      const label = det.type === 'monster'
        ? `👹 ${(det.confidence * 100).toFixed(0)}%`
        : `⚔ H${(det.hunterIdx ?? 0) + 1} ${(det.confidence * 100).toFixed(0)}%`;

      _ctx.fillStyle = color;
      _ctx.font = 'bold 12px Inter, sans-serif';
      _ctx.fillText(label, x + 4, y + 16);

      // Nodo asignado
      if (det.node) {
        _ctx.fillStyle = '#ffffff';
        _ctx.font = '10px Inter, sans-serif';
        _ctx.fillText(`nodo:${det.node}`, x + 4, y + h - 4);
      }
    }

    // Cartas detectadas
    for (const card of result.cards || []) {
      const [x, y, w, h] = card.bbox;
      _ctx.strokeStyle = COLORS.card;
      _ctx.lineWidth   = 1.5;
      _ctx.setLineDash([4, 2]);
      _ctx.strokeRect(x, y, w, h);
      _ctx.setLineDash([]);
      _ctx.fillStyle = COLORS.card;
      _ctx.font = '10px Inter, sans-serif';
      _ctx.fillText(`🃏 ${card.cardType}`, x + 4, y + 12);
    }
  }

  // ── Fallback manual (sin modelo) ──────────────────────────
  function _manualFallback() {
    return { miniatures: [], cards: [], tokens: [], manual: true };
  }

  function getLastResult() { return _lastResult; }
  function isRunning()     { return _running; }

  return {
    init, detect, startLoop, stopLoop,
    setNodeMap, loadNodeMap,
    getLastResult, isRunning,
  };
})();
