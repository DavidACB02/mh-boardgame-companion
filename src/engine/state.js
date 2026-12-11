/* ============================================================
   STATE ENGINE — Estado global de la aplicación
   ============================================================ */

const MHW = (() => {

  // ── Estado inicial ────────────────────────────────────────
  const defaultState = {
    version: '0.1.0',

    // Campaña activa
    campaign: null,

    // Cazadores registrados (perfil permanente)
    hunters: [],

    // Sesión actual (qué cazadores juegan hoy)
    session: {
      hunterIds: [],       // IDs de los cazadores activos esta sesión
      questActive: null,
      phase: 'menu',       // menu | gathering | hunting | hq | downtime
      biome: 'ancient-forest',
    },

    // UI
    ui: {
      theme: 'ancient-forest',
      music: 'mute',
      screen: 'menu',
    },
  };

  let _state = JSON.parse(JSON.stringify(defaultState));
  const _listeners = {};

  // ── Pub/Sub ───────────────────────────────────────────────
  function on(event, cb) {
    if (!_listeners[event]) _listeners[event] = [];
    _listeners[event].push(cb);
    return () => off(event, cb);
  }

  function off(event, cb) {
    if (!_listeners[event]) return;
    _listeners[event] = _listeners[event].filter(l => l !== cb);
  }

  function emit(event, data) {
    (_listeners[event] || []).forEach(cb => cb(data));
    (_listeners['*'] || []).forEach(cb => cb({ event, data }));
  }

  // ── Getters ───────────────────────────────────────────────
  function get(path) {
    return path.split('.').reduce((obj, key) => obj?.[key], _state);
  }

  function getState() {
    return JSON.parse(JSON.stringify(_state));
  }

  // ── Setters ───────────────────────────────────────────────
  function set(path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const obj = keys.reduce((o, k) => {
      if (!o[k]) o[k] = {};
      return o[k];
    }, _state);
    const prev = obj[last];
    obj[last] = value;
    emit(`change:${path}`, { prev, next: value });
    emit('change', { path, prev, next: value });
  }

  // ── Cazadores ─────────────────────────────────────────────
  function addHunter(hunterData) {
    // Slug legible para identificar al cazador en el guardado: hunter1, hunter2...
    const existingSlugs = _state.hunters.map(h => h.slug).filter(Boolean);
    let n = 1;
    while (existingSlugs.includes(`hunter${n}`)) n++;
    const slug = `hunter${n}`;

    const hunter = {
      id: crypto.randomUUID(),
      slug,
      createdAt: Date.now(),
      ...hunterData,
    };
    _state.hunters.push(hunter);
    emit('hunters:add', hunter);
    emit('hunters:change', _state.hunters);
    return hunter;
  }

  function updateHunter(id, changes) {
    const idx = _state.hunters.findIndex(h => h.id === id);
    if (idx === -1) return null;
    _state.hunters[idx] = { ..._state.hunters[idx], ...changes };
    emit('hunters:update', _state.hunters[idx]);
    emit('hunters:change', _state.hunters);
    return _state.hunters[idx];
  }

  function removeHunter(id) {
    const idx = _state.hunters.findIndex(h => h.id === id);
    if (idx === -1) return;
    const removed = _state.hunters.splice(idx, 1)[0];
    // Sacar de la sesión si estaba
    _state.session.hunterIds = _state.session.hunterIds.filter(hid => hid !== id);
    emit('hunters:remove', removed);
    emit('hunters:change', _state.hunters);
  }

  function getHunter(id) {
    return _state.hunters.find(h => h.id === id) || null;
  }

  function getHunters() {
    return [..._state.hunters];
  }

  // ── Sesión ────────────────────────────────────────────────
  function setSessionHunters(ids) {
    _state.session.hunterIds = ids;
    emit('session:hunters', ids);
  }

  function getSessionHunters() {
    return _state.session.hunterIds.map(id => getHunter(id)).filter(Boolean);
  }

  // ── UI ────────────────────────────────────────────────────
  function setTheme(theme) {
    _state.ui.theme = theme;
    _state.session.biome = theme;
    emit('ui:theme', theme);
  }

  function setMusic(mode) {
    _state.ui.music = mode;
    emit('ui:music', mode);
  }

  function setScreen(screen) {
    const prev = _state.ui.screen;
    _state.ui.screen = screen;
    emit('ui:screen', { prev, next: screen });
  }

  // ── Init ──────────────────────────────────────────────────
  function init() {
    // Cargar estado persistido
    const saved = MHWSave.load('app-state');
    if (saved) {
      if (saved.hunters) _state.hunters = saved.hunters;
      if (saved.campaign) _state.campaign = saved.campaign;
      if (saved.ui?.theme) _state.ui.theme = saved.ui.theme;
      if (saved.ui?.music) _state.ui.music = saved.ui.music;
    }
    emit('init', _state);
  }

  return {
    on, off, emit,
    get, set, getState,
    addHunter, updateHunter, removeHunter, getHunter, getHunters,
    setSessionHunters, getSessionHunters,
    setTheme, setMusic, setScreen,
    init,
  };
})();
