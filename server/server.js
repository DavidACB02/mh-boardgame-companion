/* ============================================================
   SERVER — MHW Companion (modo Host LAN/VPN)

   - Sirve la app estática (HTML/CSS/JS/assets) por HTTP, igual
     que abrir el index.html, pero accesible desde otros equipos
     de la misma red/VPN.
   - Mantiene el estado de partida autoritativo (GameState) y lo
     sincroniza en tiempo real con todos los clientes conectados
     vía WebSocket, incluido el propio navegador del host.
   - Identidad persistente: cada cliente genera un playerId en su
     localStorage y lo envía al conectar. Si se cae la conexión o
     cierra el navegador, al volver con el mismo playerId recupera
     automáticamente su rol/cazador anterior.
   ============================================================ */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const { GameState } = require('./game-state');

const PORT = process.env.MHW_PORT || 7777;
const ROOT_DIR = path.join(__dirname, '..'); // raíz del proyecto (index.html, src/, data/, assets/, music/)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.mp3':  'audio/mpeg',
  '.ico':  'image/x-icon',
};

const gameState = new GameState();

// playerId -> { ws, lastSeen }
const connections = new Map();

// ── Servidor HTTP estático ───────────────────────────────────
const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';

  const filePath = path.join(ROOT_DIR, urlPath);

  // Evitar path traversal fuera de la raíz del proyecto
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

// ── WebSocket: sincronización en tiempo real ─────────────────
const wss = new WebSocketServer({ server });

function send(ws, msg) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

function broadcast(msg, exceptWs = null) {
  const payload = JSON.stringify(msg);
  connections.forEach(({ ws }) => {
    if (ws !== exceptWs && ws.readyState === ws.OPEN) ws.send(payload);
  });
}

function broadcastPlayerList() {
  const players = Array.from(connections.entries())
    .filter(([, conn]) => !conn.isHost) // el host no pasa por el lobby
    .map(([playerId, conn]) => ({
      playerId,
      name: conn.name || 'Cazador',
      role: gameState.state.roster[playerId]?.role || null,
      hunterId: gameState.state.roster[playerId]?.hunterId || null,
      cameraId: gameState.state.roster[playerId]?.cameraId || null,
      connected: true,
    }));
  broadcast({ type: 'player_list', players });
}

// Cualquier cambio de estado autoritativo se reenvía a TODOS los
// clientes conectados (incluido quien lo originó, para confirmar).
gameState.onChange(patch => {
  broadcast({ type: 'state_patch', patch });
});

wss.on('connection', (ws) => {
  let playerId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    switch (msg.type) {

      case 'identify': {
        playerId = msg.playerId;
        connections.set(playerId, {
          ws,
          name: msg.name || 'Cazador',
          lastSeen: Date.now(),
          isHost: msg.asHost === true,
        });

        // ¿Ya tenía un rol asignado de antes (reconexión)?
        const existingRole = gameState.state.roster[playerId] || null;

        // Mandar primero el snapshot completo del estado actual: así, si
        // el cliente decide entrar directo al juego nada más identificarse
        // (reconexión con rol ya asignado), ya tiene fase/combate disponibles
        // para decidir si debe abrir el HUD de combate en vez de la Quest Board.
        send(ws, { type: 'state_sync', state: gameState.getFullState() });

        send(ws, {
          type: 'identified',
          playerId,
          role: existingRole?.role || null,
          hunterId: existingRole?.hunterId || null,
          cameraId: existingRole?.cameraId || null,
          isHost: msg.asHost === true,
        });

        broadcastPlayerList();
        console.log(`[server] ${playerId} identificado (host=${!!msg.asHost})`);
        break;
      }

      case 'claim_role': {
        if (!playerId) return;
        const result = gameState.assignRole(playerId, msg.role, msg.hunterId || null);
        send(ws, { type: 'claim_result', ...result, role: msg.role, hunterId: msg.hunterId || null });
        broadcastPlayerList();
        break;
      }

      case 'claim_camera': {
        if (!playerId) return;
        const result = gameState.assignCamera(playerId, msg.cameraId || null);
        send(ws, { type: 'claim_camera_result', ...result, cameraId: msg.cameraId || null });
        broadcastPlayerList();
        break;
      }

      case 'release_role': {
        if (!playerId) return;
        gameState.releaseRole(playerId);
        broadcastPlayerList();
        break;
      }

      // Acción de juego genérica: el servidor aplica el cambio
      // autoritativamente y lo retransmite a todos (incluido el host).
      case 'action': {
        handleAction(msg.action, playerId);
        break;
      }

      default:
        console.warn('[server] Mensaje desconocido:', msg.type);
    }
  });

  ws.on('close', () => {
    if (playerId) {
      const conn = connections.get(playerId);
      if (conn) conn.connected = false;
      // No borramos el rol del roster: queda reservado para que pueda
      // RECONECTAR con el mismo playerId y recuperar su cazador/narrador.
      connections.delete(playerId);
      broadcastPlayerList();
      console.log(`[server] ${playerId} desconectado (rol conservado para reconexión)`);
    }
  });
});

// ── Aplicación de acciones de juego ──────────────────────────
// Único punto de entrada para mutar el estado de combate/campaña,
// para que el servidor siga siendo la única fuente de verdad.
function handleAction(action, playerId) {
  if (!action || !action.kind) return;

  switch (action.kind) {
    case 'set_campaign':
      gameState.setCampaign(action.campaign);
      break;

    case 'set_cameras':
      gameState.setCameras(action.cameras);
      break;

    case 'set_phase':
      gameState.setPhase(action.phase);
      break;

    case 'set_combat':
      gameState.setCombat(action.combat);
      break;

    case 'damage_monster':
      gameState.patchCombat(c => {
        c.monsterHp = Math.max(0, c.monsterHp - action.amount);
      });
      break;

    case 'heal_monster':
      gameState.patchCombat(c => {
        c.monsterHp = Math.min(c.monsterHpMax, c.monsterHp + action.amount);
      });
      break;

    case 'hunter_hp_delta':
      gameState.patchCombat(c => {
        const h = c.hunters[action.hunterIdx];
        if (!h) return;
        h.hp = Math.max(0, Math.min(h.hpMax, h.hp + action.delta));
      });
      break;

    case 'add_break_token':
      gameState.patchCombat(c => {
        const part = c.monsterParts[action.partIdx];
        if (!part || part.broken) return;
        part.breakTokens++;
        if (part.breakTokens >= part.breakValue) {
          part.broken = true;
          part.currentArmour = 0;
        }
      });
      break;

    case 'questbook_goto':
      gameState.setQuestbookEntry(action.monsterId, action.entry, playerId);
      break;

    case 'combat_patch':
      // Patch genérico de respaldo para campos que aún no tienen
      // su propio caso dedicado (ej. ailments, faintCount, log...)
      gameState.patchCombat(c => Object.assign(c, action.patch));
      break;

    default:
      console.warn('[server] Acción desconocida:', action.kind);
  }
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  MHW Companion — servidor host activo`);
  console.log(`  Local:        http://localhost:${PORT}`);
  console.log(`  Red/VPN:      http://<tu-ip-vpn>:${PORT}`);
  console.log(`  (comparte esa segunda URL con los demás jugadores)\n`);
});
