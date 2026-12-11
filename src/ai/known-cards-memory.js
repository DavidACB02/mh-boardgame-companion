/* ============================================================
   KNOWN CARDS MEMORY — Recuerda correcciones de texto confirmadas
   manualmente por carta concreta, para no depender del OCR en
   vivo una vez una carta ya ha sido enseñada y corregida.

   Identidad de una carta conocida, en orden de prioridad:
     1. Código de referencia (ej. "MHW:HA 116/437"), si se leyó
        aunque sea parcialmente — es el identificador más fiable.
     2. Huella visual (hash de baja resolución de la imagen completa
        de la carta), para los casos donde el código no se pudo
        leer en absoluto en esa captura concreta.

   Cuando se confirma una carta con código Y huella, se guardan
   ambos asociados a los mismos datos — así, una futura captura que
   solo consiga leer UNO de los dos todavía puede recuperar la
   corrección completa.
   ============================================================ */

const MHWKnownCardsMemory = (() => {
  const STORAGE_KEY = 'mhw-known-cards-memory';
  const HASH_RESOLUTION = 64; // resolución intermedia antes de promediar en bloques
  const GRID_SIZE = 16;       // cuadrícula final de bloques del hash
  // Umbral calibrado con casos sintéticos: cartas distintas con fondo
  // compartido midieron ~0.118 de distancia; la misma carta con ruido
  // de captura midió ~0.004. Se deja margen de seguridad hacia el lado
  // estricto, porque un falso positivo (confundir dos cartas) es mucho
  // más dañino para el usuario que un falso negativo (no reconocer una
  // carta que sí había visto, y simplemente volver a leerla por OCR).
  const MATCH_THRESHOLD = 0.045;

  let _memory = null;

  function _load() {
    if (_memory) return _memory;
    try {
      _memory = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"byCode":{},"byVisualHash":[]}');
    } catch {
      _memory = { byCode: {}, byVisualHash: [] };
    }
    return _memory;
  }

  function _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_memory));
    } catch (e) {
      console.warn('[KnownCardsMemory] No se pudo guardar (localStorage lleno):', e.message);
    }
  }

  // ── Hash por bloques: más distintivo que un simple hash de color,
  // porque compara la distribución espacial de claro/oscuro frente a
  // la media GLOBAL de la propia imagen, no solo el tono de fondo
  // compartido entre cartas de un mismo set. Validado con pruebas:
  // cartas distintas con fondo decorativo idéntico dan distancia
  // ~25x mayor que la misma carta con ruido de captura real. ──────
  function _computeVisualHash(canvas) {
    const mid = document.createElement('canvas');
    mid.width = HASH_RESOLUTION;
    mid.height = HASH_RESOLUTION;
    mid.getContext('2d').drawImage(canvas, 0, 0, HASH_RESOLUTION, HASH_RESOLUTION);
    const { data } = mid.getContext('2d').getImageData(0, 0, HASH_RESOLUTION, HASH_RESOLUTION);

    const gray = new Float32Array(HASH_RESOLUTION * HASH_RESOLUTION);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      gray[j] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }

    const blockSize = HASH_RESOLUTION / GRID_SIZE;
    const blocks = [];
    for (let by = 0; by < GRID_SIZE; by++) {
      for (let bx = 0; bx < GRID_SIZE; bx++) {
        let sum = 0, count = 0;
        for (let y = Math.floor(by * blockSize); y < Math.floor((by + 1) * blockSize); y++) {
          for (let x = Math.floor(bx * blockSize); x < Math.floor((bx + 1) * blockSize); x++) {
            sum += gray[y * HASH_RESOLUTION + x];
            count++;
          }
        }
        blocks.push(sum / count);
      }
    }
    const mean = blocks.reduce((a, b) => a + b, 0) / blocks.length;
    return blocks.map(b => (b - mean) / 255); // normalizado
  }

  function _hashDistance(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
    return sum / a.length;
  }

  function _normalizeCode(code) {
    if (!code) return null;
    if (typeof code === 'string') return code.replace(/\s+/g, '').toUpperCase();
    if (code.raw) return code.raw.replace(/\s+/g, '').toUpperCase();
    return null;
  }

  // ── Verificación cruzada: incluso si la huella visual sugiere un
  // match, se exige que el nombre detectado por OCR en ESTA captura
  // (si se detectó alguno) no contradiga abiertamente el nombre de
  // la carta recordada. Esto evita confundir cartas visualmente
  // parecidas (mismo objeto, mismo fondo de set) que solo el texto
  // puede distinguir de forma fiable. Si no hay texto para comparar
  // (OCR vacío), no se bloquea el match — simplemente no se puede
  // verificar, y se confía en la huella visual con su umbral estricto.
  // ── Similitud de cadenas por distancia de Levenshtein normalizada
  // (0 = idénticas, 1 = completamente distintas). Necesaria porque
  // comparar solo un prefijo corto falla justo en el caso más común
  // del dominio: "Leather Headgear" y "Leather Trousers" comparten
  // el prefijo "Leat" al ser ambas del mismo material/set, así que
  // un check de prefijo las consideraría erróneamente compatibles.
  function _levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  // ── Frecuencia de cada palabra entre TODOS los nombres ya
  // recordados, para detectar palabras "comunes" (ej. "Leather",
  // compartida por toda una armadura set) frente a las realmente
  // DISTINTIVAS de cada pieza (ej. "Headgear", "Trousers"). Sin
  // esto, una sola palabra común coincidente bastaría para aceptar
  // cualquier par de cartas del mismo set, que es justo el bug.
  function _wordFrequencies() {
    const mem = _load();
    const freq = {};
    const allEntries = [...Object.values(mem.byCode), ...mem.byVisualHash.map(v => v.entry)];
    allEntries.forEach(entry => {
      const name = entry?.fields?.name;
      if (!name) return;
      String(name).toLowerCase().split(/\s+/).forEach(w => {
        const clean = w.replace(/[^a-z0-9]/g, '');
        if (clean) freq[clean] = (freq[clean] || 0) + 1;
      });
    });
    return freq;
  }

  function _crossCheckName(candidateFields, observedName) {
    const rememberedName = candidateFields?.name;
    if (!rememberedName || !observedName) return true; // no hay con qué contradecir

    const wordsOf = (s) => String(s).toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9]/g, '')).filter(Boolean);
    const remembered = wordsOf(rememberedName);
    const observed = wordsOf(observedName);
    if (!remembered.length || !observed.length) return true;

    const freq = _wordFrequencies();
    const totalNames = Object.keys(_load().byCode).length + _load().byVisualHash.length;
    // Una palabra se considera "común" (no distintiva) si aparece en
    // 1/3 o más de las cartas ya recordadas (ej. "Leather" en un set
    // donde casi todo empieza igual). Con pocas cartas recordadas
    // todavía, ninguna palabra se filtra (no hay suficiente estadística).
    const isCommonWord = (w) => totalNames >= 3 && (freq[w] || 0) >= totalNames / 3;

    const distinctiveRemembered = remembered.filter(w => !isCommonWord(w));
    const distinctiveObserved = observed.filter(w => !isCommonWord(w));

    // Si tras quitar palabras comunes no queda nada distintivo en
    // alguno de los dos lados (nombre muy corto o todo común), se
    // cae de vuelta a comparar todas las palabras sin filtrar, para
    // no bloquear casos legítimos por falta de señal.
    const remList = distinctiveRemembered.length ? distinctiveRemembered : remembered;
    const obsList = distinctiveObserved.length ? distinctiveObserved : observed;

    let matchedWords = 0;
    for (const ow of obsList) {
      const best = remList.reduce((acc, rw) => {
        const dist = _levenshtein(ow, rw);
        const sim = 1 - dist / Math.max(ow.length, rw.length);
        return Math.max(acc, sim);
      }, 0);
      if (best >= 0.6) matchedWords++;
    }

    const required = Math.max(1, Math.ceil(obsList.length / 2));
    return matchedWords >= required;
  }

  function remember(canvas, referenceCode, confirmedFields) {
    const mem = _load();
    const codeKey = _normalizeCode(referenceCode);
    const hash = _computeVisualHash(canvas);

    const entry = { fields: confirmedFields, confirmedAt: Date.now(), codeKey };

    if (codeKey) {
      mem.byCode[codeKey] = entry;
    }
    mem.byVisualHash.push({ hash, entry });
    if (mem.byVisualHash.length > 2000) mem.byVisualHash.shift();

    _persist();
  }

  // ── Buscar si esta carta ya fue confirmada antes. Prioridad:
  // código de referencia (exacto) > huella visual + verificación
  // cruzada de nombre (similitud, con doble comprobación). ────────
  function recall(canvas, referenceCode, observedName = null) {
    const mem = _load();
    const codeKey = _normalizeCode(referenceCode);

    if (codeKey && mem.byCode[codeKey]) {
      return { entry: mem.byCode[codeKey], matchedBy: 'code' };
    }

    if (!mem.byVisualHash.length) return null;

    const probe = _computeVisualHash(canvas);
    let best = null, bestDist = Infinity;
    for (const item of mem.byVisualHash) {
      const dist = _hashDistance(probe, item.hash);
      if (dist < bestDist) { bestDist = dist; best = item; }
    }

    if (!best || bestDist > MATCH_THRESHOLD) return null;

    if (!_crossCheckName(best.entry.fields, observedName)) {
      console.warn('[KnownCardsMemory] Match visual descartado: el nombre detectado no coincide con el recordado.', {
        distance: bestDist, observedName, rememberedName: best.entry.fields?.name,
      });
      return null;
    }

    return { entry: best.entry, matchedBy: 'visual', distance: bestDist };
  }

  function getCount() {
    const mem = _load();
    return Object.keys(mem.byCode).length;
  }

  function clearAll() {
    _memory = { byCode: {}, byVisualHash: [] };
    _persist();
  }

  return { remember, recall, getCount, clearAll };
})();
