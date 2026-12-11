/* ============================================================
   CARD READER v2 — Lectura por OCR completo + interpretación
   posicional, en vez de recortes de coordenadas fijas.

   Por qué el cambio: las plantillas de coordenadas relativas
   fallaban en la práctica porque cualquier variación mínima del
   recorte de carta (ángulo, margen del detector de contorno,
   ligera rotación) desplazaba todas las regiones a la vez. En vez
   de "recorta x=0.42,y=0.38 y lee lo que haya ahí", este motor:

     1. Pasa la carta ENTERA por OCR una sola vez, obteniendo cada
        palabra/número reconocido CON SU POSICIÓN REAL en píxeles
        (Tesseract.js ya da bounding boxes por palabra).
     2. Para campos de texto/número, busca por PATRONES dentro de
        esas palabras (ej. "el número más grande de toda la carta"
        en vez de "el número en una coordenada exacta").
     3. Para iconos gráficos (sin texto), localiza manchas de color
        saturado distintivo dentro de la imagen completa, sin asumir
        su posición exacta, y las compara contra la biblioteca de
        ejemplos ya enseñados.

   El TIPO de carta (de data/card-templates.js) ahora solo se usa
   para decidir QUÉ patrones de interpretación aplicar — nunca para
   recortar una región fija de la que "ya se sabe" que algo vive ahí.
   ============================================================ */

const MHWCardReader = (() => {

  // Confianza mínima (0-100) de Tesseract para aceptar una palabra
  // como texto real, en vez de ruido visual de la textura decorativa
  // de las cartas. Si en la práctica se descarta texto real válido,
  // bajar este valor; si sigue colándose ruido, subirlo.
  const MIN_CONFIDENCE = 55;

  let _tesseractWorker = null;

  async function _getWorker() {
    if (_tesseractWorker) return _tesseractWorker;
    if (typeof Tesseract === 'undefined') {
      throw new Error('Tesseract.js no está cargado todavía.');
    }
    _tesseractWorker = await Tesseract.createWorker('eng');
    return _tesseractWorker;
  }

  // ── Preprocesar imagen para mejorar contraste texto/fondo antes
  // de pasarla a OCR: escala de grises + estiramiento de contraste.
  // Las cartas de MHW tienen mucha textura decorativa de bajo
  // contraste detrás del texto real (blanco/dorado nítido); esto
  // ayuda a Tesseract a distinguir letras reales de ruido visual.
  function _preprocessForOcr(sourceCanvas) {
    const w = sourceCanvas.width, h = sourceCanvas.height;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const ctx = out.getContext('2d');
    ctx.drawImage(sourceCanvas, 0, 0);

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    // Escala de grises
    const gray = new Float32Array(w * h);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      gray[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }

    // Estiramiento de contraste: mapear el rango [min,max] real de la
    // imagen a [0,255] completo, acentuando la diferencia entre texto
    // claro y fondo, sin necesitar umbral fijo (que variaría según
    // iluminación de cada captura).
    let min = 255, max = 0;
    for (let i = 0; i < gray.length; i++) { if (gray[i] < min) min = gray[i]; if (gray[i] > max) max = gray[i]; }
    const range = Math.max(1, max - min);

    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      const stretched = Math.max(0, Math.min(255, ((gray[j] - min) / range) * 255));
      data[i] = data[i+1] = data[i+2] = stretched;
    }
    ctx.putImageData(imageData, 0, 0);
    return out;
  }

  async function _ocrFullCard(canvas) {
    const worker = await _getWorker();
    // El preprocesado de contraste (_preprocessForOcr, definida abajo)
    // está DESACTIVADO por ahora. Se introdujo para mejorar el
    // contraste texto/fondo, y una prueba sintética simple lo
    // confirmó — pero ante texto consistentemente vacío en capturas
    // reales que a simple vista se leen bien, existe la sospecha de
    // que el estiramiento de contraste, calculado sobre el min/max de
    // TODA la imagen, puede estar comprimiendo el contraste real del
    // texto en vez de mejorarlo, según qué brillos/sombras tenga cada
    // captura (reflejos metálicos, bordes oscuros de mesa, etc.). No
    // se pudo confirmar esto empíricamente desde este entorno de
    // desarrollo (sin acceso de red al modelo de Tesseract), así que
    // se desactiva por precaución hasta poder comparar ambos caminos
    // con capturas reales. Para reactivarlo: cambiar la línea de
    // abajo por `const { data } = await worker.recognize(_preprocessForOcr(canvas));`
    const { data } = await worker.recognize(canvas);

    const allWords = (data.words || []).map(w => ({
      text: w.text,
      confidence: w.confidence,
      bbox: w.bbox,
      centerX: (w.bbox.x0 + w.bbox.x1) / 2 / canvas.width,
      centerY: (w.bbox.y0 + w.bbox.y1) / 2 / canvas.height,
      relWidth: (w.bbox.x1 - w.bbox.x0) / canvas.width,
      relHeight: (w.bbox.y1 - w.bbox.y0) / canvas.height,
    }));

    // Filtrar palabras de baja confianza para texto narrativo: en
    // cartas con textura decorativa detrás del texto, Tesseract a
    // veces "lee" letras donde solo hay ruido visual — esas
    // detecciones espurias casi siempre vienen con confianza baja.
    // Para NÚMEROS pequeños dentro de iconos/escudos decorativos
    // (ej. el número de defensa), este mismo umbral es demasiado
    // estricto — esos dígitos genuinos también reciben confianza
    // baja por estar sobre fondo no plano, así que se mantiene
    // disponible la lista SIN filtrar para ese tipo de búsqueda.
    const words = allWords.filter(w => w.confidence >= MIN_CONFIDENCE);

    // El texto completo filtrado se usa para nombre/cuerpo de texto.
    // Para el código de referencia se usa el texto SIN filtrar — el
    // patrón MHW:XX 000/000 ya se autovalida por su propia forma
    // estricta (regex), así que no necesita el filtro de confianza,
    // y conviene ser más permisivo aquí porque el código a menudo
    // se imprime en letra muy pequeña con confianza moderada.
    const fullText = words.map(w => w.text).join(' ').trim();
    const unfilteredText = (data.text || '').trim();

    return { fullText, unfilteredText, words, allWords };
  }

  function _findReferenceCode(fullText) {
    const pattern = /MHW:?\s*([A-Z]+)\s*(\d+)\s*\/\s*(\d+)/i;
    const match = fullText.match(pattern);
    if (!match) return null;
    return {
      raw: match[0],
      set: match[1].toUpperCase(),
      number: parseInt(match[2], 10),
      total: parseInt(match[3], 10),
    };
  }

  function _findCardName(words, { topFraction = 0.22 } = {}) {
    const candidates = words.filter(w =>
      w.centerY <= topFraction &&
      /[a-zA-Z]/.test(w.text) &&
      w.text.length > 1
    );
    if (!candidates.length) return null;

    candidates.sort((a, b) => a.centerY - b.centerY || a.centerX - b.centerX);
    const rowTolerance = 0.045;
    const rows = [];
    candidates.forEach(w => {
      let row = rows.find(r => Math.abs(r.y - w.centerY) < rowTolerance);
      if (!row) { row = { y: w.centerY, words: [] }; rows.push(row); }
      row.words.push(w);
      row.y = row.words.reduce((s, x) => s + x.centerY, 0) / row.words.length; // recentrar
    });

    // Los nombres de carta a menudo ocupan 2 líneas apiladas (ej.
    // "Leather" / "Headgear"). En vez de quedarnos solo con la fila
    // más larga, combinamos TODAS las filas detectadas dentro de la
    // franja superior, ordenadas de arriba a abajo — esto reconstruye
    // títulos multilínea sin asumir cuántas líneas tendrá cada uno.
    rows.sort((a, b) => a.y - b.y);
    const fullName = rows
      .map(r => r.words.sort((a, b) => a.centerX - b.centerX).map(w => w.text).join(' '))
      .join(' ')
      .trim();
    return fullName || null;
  }

  function _extractNumberFromWord(text) {
    // Caso ideal: la palabra es solo dígitos.
    const trimmed = text.trim();
    if (/^\d+$/.test(trimmed)) return trimmed;

    // Caso frecuente cuando el número vive dentro de un icono/escudo
    // decorativo (no en texto limpio): Tesseract puede agrupar el
    // dígito con algún trazo del propio icono como si fuera parte de
    // la misma "palabra" (ej. "①", "⌐1", "1®", "l1"). Si la palabra
    // tiene 1-2 dígitos y el resto son símbolos no alfabéticos (no
    // letras reales, que sí indicarían texto genuino mal segmentado),
    // se extrae el dígito igualmente.
    const digitsOnly = trimmed.replace(/[^0-9]/g, '');
    const nonDigits = trimmed.replace(/[0-9]/g, '');
    const hasRealLetters = /[a-zA-Z]/.test(nonDigits);
    if (digitsOnly.length >= 1 && digitsOnly.length <= 2 && !hasRealLetters) {
      return digitsOnly;
    }
    return null;
  }

  function _findMostProminentNumber(words, { excludeNearTop = 0, region = null } = {}) {
    let candidates = words
      .map(w => ({ ...w, _extractedNumber: _extractNumberFromWord(w.text) }))
      .filter(w => w._extractedNumber !== null);
    if (excludeNearTop) candidates = candidates.filter(w => w.centerY > excludeNearTop);
    if (region) {
      candidates = candidates.filter(w =>
        w.centerX >= region.x && w.centerX <= region.x + region.w &&
        w.centerY >= region.y && w.centerY <= region.y + region.h
      );
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => (b.relWidth * b.relHeight) - (a.relWidth * a.relHeight));
    return parseInt(candidates[0]._extractedNumber, 10);
  }

  function _findNumbersInRegion(words, region) {
    return words
      .filter(w => /^\d+$/.test(w.text.trim()))
      .filter(w =>
        w.centerX >= region.x && w.centerX <= region.x + region.w &&
        w.centerY >= region.y && w.centerY <= region.y + region.h
      )
      .map(w => ({ value: parseInt(w.text, 10), centerX: w.centerX, centerY: w.centerY }));
  }

  function _findColorBlobAndClassify(canvas, fieldName, region) {
    if (typeof MHWIconLibrary === 'undefined') return { result: null, raw: null };

    const rx = Math.round(region.x * canvas.width);
    const ry = Math.round(region.y * canvas.height);
    const rw = Math.round(region.w * canvas.width);
    const rh = Math.round(region.h * canvas.height);

    const crop = document.createElement('canvas');
    crop.width = rw; crop.height = rh;
    crop.getContext('2d').drawImage(canvas, rx, ry, rw, rh, 0, 0, rw, rh);

    const result = MHWIconLibrary.classify(fieldName, crop);
    return { result, raw: crop.toDataURL('image/jpeg', 0.7) };
  }

  function _interpretMovementCross(words, region) {
    const nums = _findNumbersInRegion(words, region);
    if (!nums.length) return { arm: null, value: null };

    const cx = region.x + region.w / 2;
    const cy = region.y + region.h / 2;

    nums.forEach(n => {
      n.dx = n.centerX - cx;
      n.dy = n.centerY - cy;
      n.dist = Math.sqrt(n.dx * n.dx + n.dy * n.dy);
    });
    nums.sort((a, b) => b.dist - a.dist);
    const best = nums[0];

    let arm;
    if (Math.abs(best.dy) > Math.abs(best.dx)) {
      arm = best.dy < 0 ? 'towardsTarget' : 'awayTarget';
    } else {
      arm = best.dx < 0 ? 'left' : 'right';
    }
    return { arm, value: best.value };
  }

  let _lastWords = []; // palabras OCR de la última carta leída, para poder localizar correcciones después

  async function readCard(sourceCanvas, cardTypeKey) {
    const template = MHW_CARD_TEMPLATES[cardTypeKey];
    if (!template) throw new Error(`Tipo de carta desconocido: ${cardTypeKey}`);

    const { fullText, unfilteredText, words, allWords } = await _ocrFullCard(sourceCanvas);
    _lastWords = words;
    const results = {};

    for (const [fieldName, fieldDef] of Object.entries(template.fields)) {
      try {
        results[fieldName] = _interpretField(sourceCanvas, fieldName, fieldDef, { fullText, unfilteredText, words, allWords }, cardTypeKey);
      } catch (e) {
        console.warn(`[CardReader] Error interpretando campo "${fieldName}":`, e.message);
        results[fieldName] = { value: null, raw: null, error: e.message };
      }
    }

    results.__fullText = { value: fullText, raw: null };
    return results;
  }

  function _interpretField(sourceCanvas, fieldName, fieldDef, { fullText, unfilteredText, words, allWords }, cardTypeKey) {
    switch (fieldDef.type) {

      case 'ocr_code': {
        const code = _findReferenceCode(unfilteredText || fullText);
        return { value: code, raw: null };
      }

      case 'ocr_text': {
        if (fieldName === 'name' || fieldName === 'title') {
          return { value: _findCardName(words), raw: null };
        }
        return { value: fullText, raw: null };
      }

      case 'ocr_number': {
        // Se usa allWords (SIN filtrar por confianza) en vez de la
        // lista filtrada: los números pequeños impresos dentro de
        // escudos/iconos decorativos (ej. valor de defensa) suelen
        // recibir confianza baja de Tesseract por estar sobre fondo
        // no plano, aunque sean perfectamente genuinos. El filtro de
        // confianza alta tiene sentido para texto narrativo (donde
        // descarta ruido visual), pero aquí descartaría datos reales.
        // Umbral de confianza más permisivo específico para números:
        // los dígitos sobre fondo decorativo (escudos, iconos) reciben
        // confianza más baja que el texto narrativo aunque sean
        // genuinos, pero no se elimina el filtro del todo para evitar
        // que cualquier trazo decorativo mal interpretado como dígito
        // (con área grande) se confunda con un valor real.
        const NUMBER_MIN_CONFIDENCE = 25;
        const numberWords = (allWords || words).filter(w => w.confidence >= NUMBER_MIN_CONFIDENCE);

        // Si ya hay correcciones acumuladas para este campo en este
        // tipo de carta, restringir la búsqueda a esa zona aprendida
        // primero — mucho más fiable que "el número más grande de
        // toda la carta" una vez hay datos reales de dónde suele estar.
        const learned = typeof MHWLearnedRegions !== 'undefined'
          ? MHWLearnedRegions.getSearchRegion(cardTypeKey, fieldName, null)
          : null;

        if (learned) {
          const valueInLearnedRegion = _findMostProminentNumber(numberWords, { region: learned });
          if (valueInLearnedRegion !== null) return { value: valueInLearnedRegion, raw: null };
        }

        const excludeTop = fieldName === 'ammoOrLevelNumber' ? 0 : 0.20;
        const value = _findMostProminentNumber(numberWords, { excludeNearTop: excludeTop });
        return { value, raw: null };
      }

      case 'movement_cross': {
        const wideRegion = { x: 0.10, y: 0.05, w: 0.55, h: 0.40 };
        const result = _interpretMovementCross(words, wideRegion);
        return { value: result, raw: null };
      }

      case 'damage_star': {
        const value = _findMostProminentNumber(words, {
          region: { x: 0.35, y: 0.05, w: 0.55, h: 0.45 },
        });
        return { value: { damage: value }, raw: null };
      }

      case 'icon_with_number': {
        const region = fieldName.toLowerCase().includes('turn')
          ? { x: 0.70, y: 0.05, w: 0.30, h: 0.25 }
          : { x: 0.70, y: 0.20, w: 0.30, h: 0.25 };
        const value = _findMostProminentNumber(words, { region });
        return { value, raw: null };
      }

      case 'icon_classify': {
        const region = fieldDef.region || { x: 0, y: 0, w: 1, h: 1 };
        const widened = {
          x: Math.max(0, region.x - region.w * 0.3),
          y: Math.max(0, region.y - region.h * 0.3),
          w: Math.min(1, region.w * 1.6),
          h: Math.min(1, region.h * 1.6),
        };
        const { result, raw } = _findColorBlobAndClassify(sourceCanvas, fieldName, widened);
        return { value: result, raw };
      }

      case 'roll_table': {
        return { value: fullText, raw: null };
      }

      default:
        return { value: null, raw: null };
    }
  }

  // ── Llamar tras confirmar una corrección manual: si el valor
  // corregido se encuentra entre las palabras OCR de la última
  // lectura, se registra su posición real como ajuste aprendido
  // para ese campo/tipo de carta, generalizando a futuras cartas
  // del mismo tipo (no solo memorizando esta carta en concreto). ──
  function learnFromCorrection(cardTypeKey, fieldName, correctedValue) {
    if (correctedValue === null || correctedValue === undefined || correctedValue === '') return false;
    const target = String(correctedValue).trim();
    if (!target) return false;

    const match = _lastWords.find(w => w.text.trim() === target);
    if (!match) return false;

    if (typeof MHWLearnedRegions !== 'undefined') {
      MHWLearnedRegions.recordCorrection(cardTypeKey, fieldName, {
        centerX: match.centerX,
        centerY: match.centerY,
      });
      return true;
    }
    return false;
  }

  async function dispose() {
    if (_tesseractWorker) {
      await _tesseractWorker.terminate();
      _tesseractWorker = null;
    }
  }

  return { readCard, learnFromCorrection, dispose };
})();
