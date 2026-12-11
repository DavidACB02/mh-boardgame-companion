/* ============================================================
   LEARNED REGIONS — Ajuste automático de DÓNDE buscar cada campo
   dentro de un tipo de carta, a partir de correcciones manuales.

   Diferencia clave con KnownCardsMemory: esto NO memoriza cartas
   individuales — generaliza a TODAS las cartas del mismo tipo
   (ej. "attackCard.damageNumber" se ajusta una vez para las ~500
   cartas de un mazo, no solo para la carta corregida en concreto).

   Mecanismo: cuando el usuario corrige un campo numérico/posicional
   y el valor final no coincide con lo que el motor encontró
   automáticamente, se busca ESE valor corregido entre las palabras
   OCR ya detectadas en la carta. Si se encuentra, se conoce su
   posición real — y esa posición se acumula (media móvil) como
   ajuste de la región de búsqueda para ese campo, en ese tipo de
   carta, de cara a futuras lecturas.
   ============================================================ */

const MHWLearnedRegions = (() => {
  const STORAGE_KEY = 'mhw-learned-regions';
  const LEARNING_RATE = 0.25;

  let _adjustments = null;

  function _load() {
    if (_adjustments) return _adjustments;
    try {
      _adjustments = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      _adjustments = {};
    }
    return _adjustments;
  }

  function _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_adjustments));
    } catch (e) {
      console.warn('[LearnedRegions] No se pudo guardar:', e.message);
    }
  }

  function recordCorrection(cardType, fieldName, foundPosition) {
    const adj = _load();
    if (!adj[cardType]) adj[cardType] = {};
    const current = adj[cardType][fieldName];

    if (!current) {
      adj[cardType][fieldName] = {
        centerX: foundPosition.centerX,
        centerY: foundPosition.centerY,
        sampleCount: 1,
      };
    } else {
      current.centerX = current.centerX * (1 - LEARNING_RATE) + foundPosition.centerX * LEARNING_RATE;
      current.centerY = current.centerY * (1 - LEARNING_RATE) + foundPosition.centerY * LEARNING_RATE;
      current.sampleCount++;
    }
    _persist();
    console.log(`[LearnedRegions] ${cardType}.${fieldName} ajustado tras ${adj[cardType][fieldName].sampleCount} correcciones:`, adj[cardType][fieldName]);
  }

  function getLearnedCenter(cardType, fieldName) {
    const adj = _load();
    return adj[cardType]?.[fieldName] || null;
  }

  function getSearchRegion(cardType, fieldName, originalRegion, { radius = 0.18 } = {}) {
    const learned = getLearnedCenter(cardType, fieldName);
    if (!learned) return originalRegion;

    return {
      x: Math.max(0, learned.centerX - radius),
      y: Math.max(0, learned.centerY - radius),
      w: Math.min(1, radius * 2),
      h: Math.min(1, radius * 2),
    };
  }

  function getSampleCount(cardType, fieldName) {
    const adj = _load();
    return adj[cardType]?.[fieldName]?.sampleCount || 0;
  }

  function clearAll() {
    _adjustments = {};
    _persist();
  }

  function exportData() {
    return JSON.stringify(_load(), null, 2);
  }

  return {
    recordCorrection, getLearnedCenter, getSearchRegion,
    getSampleCount, clearAll, exportData,
  };
})();
