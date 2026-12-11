/* ============================================================
   GAME STATE (servidor) — Estado autoritativo de la partida.
   El servidor es la única fuente de verdad: todas las acciones
   (host incluido) se aplican aquí, nunca directamente en el cliente.
   ============================================================ */

const fs = require('fs');
const path = require('path');

const STATE_FILE = path.join(__dirname, 'session-state.json');

function defaultState() {
  return {
    campaign: null,        // snapshot de la campaña activa (cazadores, días, monstruos desbloqueados)
    combat: null,          // estado de combate activo (hp monstruo, hp cazadores, partes, ailments...)
    phase: 'menu',         // 'menu' | 'gathering' | 'hunting' | 'hq' | 'questbook'
    questbook: {
      monsterId: null,
      currentEntry: null,
      narratorPlayerId: null,
    },
    // Cámaras detectadas en el PC del host: [{ deviceId, label, type }]
    // El deviceId solo es válido en el navegador del HOST (es donde se
    // abrirán los streams reales en la fase de vídeo); a los jugadores
    // remotos les sirve únicamente para elegir "cuál es la suya" por nombre.
    cameras: [],
    // Roles ocupados: { [playerId]: { role: 'hunter'|'narrator'|'host', hunterId, cameraId } }
    roster: {},
    updatedAt: Date.now(),
  };
}

class GameState {
  constructor() {
    this.state = this._load() || defaultState();
    this._listeners = [];
  }

  _load() {
    try {
      if (fs.existsSync(STATE_FILE)) {
        return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      }
    } catch (e) {
      console.error('[GameState] No se pudo cargar estado persistido:', e.message);
    }
    return null;
  }

  _persist() {
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(this.state));
    } catch (e) {
      console.error('[GameState] No se pudo persistir estado:', e.message);
    }
  }

  onChange(cb) {
    this._listeners.push(cb);
  }

  _notify(patch) {
    this.state.updatedAt = Date.now();
    this._persist();
    this._listeners.forEach(cb => cb(patch));
  }

  getFullState() {
    return this.state;
  }

  // ── Roster (quién controla qué) ───────────────────────────
  assignRole(playerId, role, hunterId = null) {
    // Conservar la cámara ya asignada (si tenía), no se pierde al
    // cambiar de rol/cazador.
    const prevCamera = this.state.roster[playerId]?.cameraId ?? null;
    delete this.state.roster[playerId];

    if (role === 'hunter') {
      const taken = Object.entries(this.state.roster)
        .find(([pid, r]) => r.role === 'hunter' && r.hunterId === hunterId && pid !== playerId);
      if (taken) return { ok: false, reason: 'hunter_taken' };
    }
    if (role === 'narrator') {
      const taken = Object.entries(this.state.roster)
        .find(([pid, r]) => r.role === 'narrator' && pid !== playerId);
      if (taken) return { ok: false, reason: 'narrator_taken' };
    }

    this.state.roster[playerId] = { role, hunterId, cameraId: prevCamera };
    this._notify({ type: 'roster', roster: this.state.roster });
    return { ok: true };
  }

  releaseRole(playerId) {
    delete this.state.roster[playerId];
    this._notify({ type: 'roster', roster: this.state.roster });
  }

  // ── Cámaras (Fase 1: solo asignación, sin streaming todavía) ─
  setCameras(cameras) {
    this.state.cameras = cameras || [];
    this._notify({ type: 'cameras', cameras: this.state.cameras });
  }

  assignCamera(playerId, cameraId) {
    if (!this.state.roster[playerId]) {
      // Defensivo: no debería pasar (el lobby exige elegir cazador antes
      // de cámara), pero si ocurriera, creamos una entrada mínima.
      this.state.roster[playerId] = { role: null, hunterId: null, cameraId: null };
    }

    // Una misma cámara no puede asignarse a dos jugadores distintos a la vez.
    if (cameraId) {
      const taken = Object.entries(this.state.roster)
        .find(([pid, r]) => r.cameraId === cameraId && pid !== playerId);
      if (taken) return { ok: false, reason: 'camera_taken' };
    }

    this.state.roster[playerId].cameraId = cameraId;
    this._notify({ type: 'roster', roster: this.state.roster });
    return { ok: true };
  }

  setCampaign(campaign) {
    this.state.campaign = campaign;
    this._notify({ type: 'campaign', campaign });
  }

  setPhase(phase) {
    this.state.phase = phase;
    this._notify({ type: 'phase', phase });
  }

  setCombat(combat) {
    this.state.combat = combat;
    this._notify({ type: 'combat', combat });
  }

  patchCombat(patchFn) {
    if (!this.state.combat) return;
    patchFn(this.state.combat);
    this._notify({ type: 'combat', combat: this.state.combat });
  }

  setQuestbookEntry(monsterId, entry, narratorPlayerId) {
    this.state.questbook = { monsterId, currentEntry: entry, narratorPlayerId };
    this._notify({ type: 'questbook', questbook: this.state.questbook });
  }
}

module.exports = { GameState, defaultState };
