/* ============================================================
   ICON LIBRARY — Clasificación de iconos por comparación visual.

   En vez de entrenar una red neuronal para distinguir los pocos
   iconos posibles de cada campo (tipo de elemento, clase de arma,
   target symbol...), se guarda un ejemplo de referencia por cada
   clase confirmada manualmente durante la enseñanza, y los iconos
   nuevos se clasifican por el vecino más cercano (distancia de
   histograma de color + diferencia de píxeles en escala de grises).

   Esto funciona bien aquí porque los iconos de un mismo campo son
   gráficos vectoriales idénticos entre cartas distintas (ej. el
   icono de "fuego" es visualmente igual en todas las cartas que
   lo usan) — no hace falta generalizar sobre variación visual real,
   solo reconocer el mismo símbolo repetido.
   ============================================================ */

const MHWIconLibrary = (() => {
  const STORAGE_KEY = 'mhw-icon-library';
  const THUMB_SIZE = 32;

  let _library = null;

  function _load() {
    if (_library) return _library;
    try {
      _library = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      _library = {};
    }
    return _library;
  }

  function _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_library));
    } catch (e) {
      console.warn('[IconLibrary] No se pudo guardar (localStorage lleno):', e.message);
    }
  }

  function _normalizeAndHash(canvas) {
    const small = document.createElement('canvas');
    small.width = THUMB_SIZE;
    small.height = THUMB_SIZE;
    const ctx = small.getContext('2d');
    ctx.drawImage(canvas, 0, 0, THUMB_SIZE, THUMB_SIZE);
    const imageData = ctx.getImageData(0, 0, THUMB_SIZE, THUMB_SIZE);
    return {
      dataUrl: small.toDataURL('image/png'),
      histogram: _colorHistogram(imageData),
      grayscale: _toGrayscaleArray(imageData),
    };
  }

  function _colorHistogram(imageData) {
    const bins = new Array(24).fill(0);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = Math.floor(data[i] / 32);
      const g = Math.floor(data[i + 1] / 32);
      const b = Math.floor(data[i + 2] / 32);
      bins[r]++; bins[8 + g]++; bins[16 + b]++;
    }
    const total = data.length / 4;
    return bins.map(v => v / total);
  }

  function _toGrayscaleArray(imageData) {
    const data = imageData.data;
    const out = new Array(THUMB_SIZE * THUMB_SIZE);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      out[j] = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
    }
    return out;
  }

  function _histogramDistance(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
    return sum;
  }

  function _grayscaleDistance(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
    return sum / a.length;
  }

  function addExample(fieldType, className, canvas) {
    const lib = _load();
    const { dataUrl, histogram, grayscale } = _normalizeAndHash(canvas);
    if (!lib[fieldType]) lib[fieldType] = [];
    lib[fieldType].push({ className, dataUrl, histogram, grayscale, addedAt: Date.now() });
    _persist();
    return lib[fieldType].length;
  }

  function classify(fieldType, canvas, { maxDistance = 0.35 } = {}) {
    const lib = _load();
    const examples = lib[fieldType];
    if (!examples || examples.length === 0) return null;

    const probe = _normalizeAndHash(canvas);
    let best = null;
    let bestScore = Infinity;

    for (const ex of examples) {
      const histDist = _histogramDistance(probe.histogram, ex.histogram);
      const grayDist = _grayscaleDistance(probe.grayscale, ex.grayscale);
      const score = histDist * 0.4 + grayDist * 0.6;
      if (score < bestScore) {
        bestScore = score;
        best = ex.className;
      }
    }

    if (bestScore > maxDistance) {
      return { className: null, confidence: 0, closestGuess: best, distance: bestScore, sampleSize: examples.length };
    }
    const confidence = Math.max(0, 1 - bestScore / maxDistance);
    return { className: best, confidence, distance: bestScore, sampleSize: examples.length };
  }

  function getExampleCount(fieldType) {
    const lib = _load();
    return (lib[fieldType] || []).length;
  }

  function getClassCounts(fieldType) {
    const lib = _load();
    const examples = lib[fieldType] || [];
    const counts = {};
    examples.forEach(ex => { counts[ex.className] = (counts[ex.className] || 0) + 1; });
    return counts;
  }

  function clearField(fieldType) {
    const lib = _load();
    delete lib[fieldType];
    _persist();
  }

  function exportLibrary() {
    return JSON.stringify(_load(), null, 2);
  }

  return {
    addExample, classify,
    getExampleCount, getClassCounts, clearField,
    exportLibrary,
  };
})();
