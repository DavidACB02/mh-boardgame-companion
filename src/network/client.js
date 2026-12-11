/* ============================================================
   NETWORK CLIENT — Conexión WebSocket al servidor host.

   Funciona tanto para el propio host (conecta a su localhost en
   segundo plano, sin pasar por el lobby) como para jugadores
   remotos conectados vía la VPN.

   Identidad persistente: cada navegador genera un playerId la
   primera vez y lo guarda en localStorage. Si la conexión se cae
   o el navegador se cierra, al reconectar con el MISMO playerId
   el servidor restaura automáticamente el rol/cazador anterior.
   ============================================================ */

const MHWNet = (() => {
  const STORAGE_KEY = 'mhw-companion:playerId';
  const RECONNECT_DELAY_MS = 1500;
  const RECONNECT_MAX_DELAY_MS = 8000;

  let ws = null;
  let playerId = null;
  let playerName = null;
  let isHost = false;
  let connected = false;
  let reconnectDelay = RECONNECT_DELAY_MS;
  let reconnectTimer = null;
  let manuallyClosed = false;

  const listeners = {}; // eventType -> [callbacks]

  function _getOrCreatePlayerId() {
    let id = localStorage.getItem(STORAGE_KEY);
    if (!id) {
      id = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  }

  function on(eventType, cb) {
    (listeners[eventType] = listeners[eventType] || []).push(cb);
    return () => off(eventType, cb);
  }

  function off(eventType, cb) {
    if (!listeners[eventType]) return;
    listeners[eventType] = listeners[eventType].filter(f => f !== cb);
  }

  function _emit(eventType, data) {
    (listeners[eventType] || []).forEach(cb => {
      try { cb(data); } catch (e) { console.error(`[MHWNet] Error en listener de "${eventType}":`, e); }
    });
  }

  function _wsUrl() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}`;
  }

  function connect({ asHost = false, name = 'Cazador' } = {}) {
    manuallyClosed = false;
    isHost = asHost;
    playerName = name;
    playerId = _getOrCreatePlayerId();
    _open();
  }

  function _open() {
    ws = new WebSocket(_wsUrl());

    ws.addEventListener('open', () => {
      connected = true;
      reconnectDelay = RECONNECT_DELAY_MS;
      _send({ type: 'identify', playerId, name: playerName, asHost: isHost });
      _emit('connected', { playerId });
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      _handleMessage(msg);
    });

    ws.addEventListener('close', () => {
      connected = false;
      _emit('disconnected', {});
      if (!manuallyClosed) _scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      // El 'close' se disparará después; no duplicar lógica aquí.
    });
  }

  function _scheduleReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      _emit('reconnecting', {});
      _open();
    }, reconnectDelay);
    reconnectDelay = Math.min(reconnectDelay * 1.6, RECONNECT_MAX_DELAY_MS);
  }

  function _handleMessage(msg) {
    switch (msg.type) {
      case 'identified':
        _emit('identified', msg); // { playerId, role, hunterId, isHost }
        break;
      case 'state_sync':
        _emit('state_sync', msg.state);
        break;
      case 'state_patch':
        _emit('state_patch', msg.patch); // { type:'combat'|'campaign'|'phase'|'roster'|'questbook', ... }
        break;
      case 'player_list':
        _emit('player_list', msg.players);
        break;
      case 'claim_result':
        _emit('claim_result', msg); // { ok, reason?, role, hunterId }
        break;
      case 'claim_camera_result':
        _emit('claim_camera_result', msg); // { ok, reason?, cameraId }
        break;
      default:
        _emit('message', msg);
    }
  }

  function _send(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }

  // ── API de alto nivel ──────────────────────────────────────
  function claimRole(role, hunterId = null) {
    return _send({ type: 'claim_role', role, hunterId });
  }

  function claimCamera(cameraId) {
    return _send({ type: 'claim_camera', cameraId });
  }

  function releaseRole() {
    return _send({ type: 'release_role' });
  }

  function sendAction(kind, payload = {}) {
    return _send({ type: 'action', action: { kind, ...payload } });
  }

  function disconnect() {
    manuallyClosed = true;
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    if (ws) ws.close();
  }

  function getPlayerId() { return playerId; }
  function isConnected() { return connected; }

  return {
    connect, disconnect, on, off,
    claimRole, claimCamera, releaseRole, sendAction,
    getPlayerId, isConnected,
  };
})();
