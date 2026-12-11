/* ============================================================
   CARD DETECTOR — Localiza y endereza el rectángulo de la carta
   dentro de un frame de cámara, para que el motor de plantillas
   (card-reader.js) no dependa de que el usuario la encuadre a
   mano con precisión de píxel.

   Técnica: detección de bordes por gradiente (variante simple de
   Sobel) sobre la versión en escala de grises del frame, seguida
   de búsqueda del rectángulo de mayor área cuyo contraste con el
   fondo sea consistente en sus 4 lados. No requiere modelos
   entrenados — funciona porque la carta es un rectángulo de borde
   recto y color uniforme sobre un fondo de mesa/tela distinto.
   ============================================================ */

const MHWCardDetector = (() => {

  // ── Escala de grises + detección de bordes simplificada ──────
  function _toGrayscale(imageData) {
    const { width, height, data } = imageData;
    const gray = new Float32Array(width * height);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      gray[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }
    return gray;
  }

  // Gradiente simple (diferencia con vecino) en horizontal y vertical,
  // combinado en magnitud — suficiente para encontrar bordes rectos
  // marcados sin necesitar un Sobel/Canny completo.
  function _gradientMagnitude(gray, width, height) {
    const mag = new Float32Array(width * height);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const gx = gray[idx + 1] - gray[idx - 1];
        const gy = gray[idx + width] - gray[idx - width];
        mag[idx] = Math.sqrt(gx * gx + gy * gy);
      }
    }
    return mag;
  }

  // ── Proyección de bordes por fila/columna para hallar el
  // rectángulo dominante (suma de magnitud de gradiente por línea;
  // los bordes de la carta generan picos consistentes) ──────────
  function _findCardBounds(mag, width, height, { marginRatio = 0.02 } = {}) {
    // Sumar magnitud de gradiente por columna y por fila
    const colSum = new Float32Array(width);
    const rowSum = new Float32Array(height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const v = mag[y * width + x];
        colSum[x] += v;
        rowSum[y] += v;
      }
    }

    // Suavizado simple (media móvil) para reducir ruido de píxel a píxel
    const smooth = (arr) => {
      const out = new Float32Array(arr.length);
      const k = Math.max(1, Math.round(arr.length * 0.01));
      for (let i = 0; i < arr.length; i++) {
        let sum = 0, count = 0;
        for (let d = -k; d <= k; d++) {
          const j = i + d;
          if (j >= 0 && j < arr.length) { sum += arr[j]; count++; }
        }
        out[i] = sum / count;
      }
      return out;
    };

    const colSmooth = smooth(colSum);
    const rowSmooth = smooth(rowSum);

    // Buscar el primer y último pico significativo (por encima de un
    // umbral relativo al máximo) dentro de un margen razonable, evitando
    // los extremos absolutos del frame (que suelen ser ruido de borde).
    const marginX = Math.round(width * marginRatio);
    const marginY = Math.round(height * marginRatio);

    function firstLastAboveThreshold(arr, margin) {
      const max = Math.max(...arr);
      const threshold = max * 0.35;
      let first = margin, last = arr.length - 1 - margin;
      for (let i = margin; i < arr.length - margin; i++) {
        if (arr[i] >= threshold) { first = i; break; }
      }
      for (let i = arr.length - 1 - margin; i >= margin; i--) {
        if (arr[i] >= threshold) { last = i; break; }
      }
      return [first, last];
    }

    const [left, right] = firstLastAboveThreshold(colSmooth, marginX);
    const [top, bottom] = firstLastAboveThreshold(rowSmooth, marginY);

    return { left, top, right, bottom };
  }

  // ── API pública: detecta el rectángulo de la carta en un canvas
  // de entrada y devuelve un NUEVO canvas recortado a ese rectángulo,
  // ya listo para que card-reader.js aplique las coordenadas relativas
  // de la plantilla sobre él (en vez de sobre el frame completo).
  function detectAndCrop(sourceCanvas, options = {}) {
    const ctx = sourceCanvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
    const gray = _toGrayscale(imageData);
    const mag = _gradientMagnitude(gray, sourceCanvas.width, sourceCanvas.height);
    const bounds = _findCardBounds(mag, sourceCanvas.width, sourceCanvas.height, options);

    const w = bounds.right - bounds.left;
    const h = bounds.bottom - bounds.top;

    // Salvaguarda: si el rectángulo detectado es absurdamente pequeño
    // (ruido) o casi todo el frame (no se detectó ningún borde claro),
    // se devuelve el frame original sin recortar, para no empeorar
    // las cosas con un recorte erróneo.
    const area = w * h;
    const totalArea = sourceCanvas.width * sourceCanvas.height;
    const ratio = area / totalArea;
    if (ratio < 0.05 || ratio > 0.97 || w <= 0 || h <= 0) {
      return { canvas: sourceCanvas, detected: false, bounds: null };
    }

    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    out.getContext('2d').drawImage(sourceCanvas, bounds.left, bounds.top, w, h, 0, 0, w, h);

    return { canvas: out, detected: true, bounds };
  }

  // ── Medición de nitidez: varianza del Laplaciano (técnica estándar
  // para detectar desenfoque). Una imagen nítida tiene bordes marcados
  // -> alta varianza en su segunda derivada; una imagen borrosa tiene
  // transiciones suaves -> varianza baja. Se usa para avisar ANTES de
  // gastar tiempo en OCR sobre una captura que probablemente no dará
  // buen resultado (autoenfoque de cámara aún asentando, etc.). ──────
  function measureSharpness(canvas) {
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const { data } = ctx.getImageData(0, 0, width, height);

    const gray = new Float32Array(width * height);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      gray[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }

    const lap = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const value =
          -4 * gray[idx] +
          gray[idx - 1] + gray[idx + 1] +
          gray[idx - width] + gray[idx + width];
        lap.push(value);
      }
    }

    const mean = lap.reduce((a, b) => a + b, 0) / lap.length;
    const variance = lap.reduce((a, b) => a + (b - mean) ** 2, 0) / lap.length;
    return variance;
  }

  return { detectAndCrop, measureSharpness };
})();
