/* ============================================================
   HUNTING PHASE SCREEN — HUD de combate completo
   Vida monstruo, vida cazadores, tiempo, estados, partes rotas,
   stamina boards, turno actual
   ============================================================ */

const MHWHuntingScreen = (() => {

  let _quest    = null;
  let _monster  = null;
  let _state    = null; // estado completo del combate

  function _initCombatState(quest) {
    const monster  = MHWMonsterDB.get(quest.monsterId);
    const hunters  = MHW.getSessionHunters();
    const playerCount = hunters.length;

    return {
      // Monstruo
      monsterHp:     monster.baseHp,
      monsterHpMax:  monster.baseHp,
      monsterParts:  monster.parts.map(p => ({
        ...p,
        currentArmour: p.armour,
        breakTokens:   0,
        broken:        false,
        elementTokens: 0,
        ailmentTokens: 0,
      })),
      monsterAilments:  [],  // ['poison','paralysis','sleep','blast','stun']
      monsterEnraged:   false,

      // Tiempo
      timeDeckTotal:  quest.timeLimit,
      timeDeckLeft:   quest.timeLimit,
      realTimeStart:  Date.now(),

      // Cazadores
      hunters: hunters.map(h => ({
        id:           h.id,
        name:         h.name,
        weaponClass:  h.weaponClass,
        equippedWeapon: h.equippedWeapon,
        armour:       h.armour,
        hp:           h.currentHp ?? h.maxHp ?? 14,
        hpMax:        h.maxHp ?? 14,
        staminaSlots: [null,null,null,null,null], // cartas en el stamina board
        ailments:     [],
        dodgeValue:   3,
        potions:      h.potions ?? 3,
        fainted:      false,
        tokenFaceUp:  true,
        damageBlunt:  false, // arma sin filo
        elementResistBonus: null, // del Meowscular Chef
      })),

      // Turno
      faintCount:        0,
      turnOrder:         'monster', // 'monster' | 'hunters'
      activeHunterIdx:   0,
      questFailed:       false,
      questComplete:     false,

      // Log
      log: [],
    };
  }

  function open(quest) {
    _quest   = quest;
    _monster = MHWMonsterDB.get(quest.monsterId);
    _state   = _initCombatState(quest);

    // Guardar estado en MHW global
    MHW.set('session.combatState', _state);

    render();
    MHWApp.showScreen('hunting');
    MHWMusic.playCombat(_quest.monsterId);
  }

  // ── Render principal ──────────────────────────────────────
  function render() {
    const screen = document.getElementById('screen-hunting');
    if (!screen) return;

    screen.innerHTML = `
      <div class="hunting-screen">

        <!-- TOP BAR: tiempo + faint counter + monster HP -->
        <div class="hud-top">
          ${renderTimeDeck()}
          ${renderFaintCounter()}
          ${renderMonsterHp()}
          <div class="hud-real-time" id="real-time">00:00</div>
        </div>

        <!-- MAIN: tablero central (cámara o manual) -->
        <div class="hud-main">

          <!-- Panel monstruo (izquierda) -->
          <div class="hud-panel monster-panel">
            ${renderMonsterPanel()}
          </div>

          <!-- Centro: cámara / tablero -->
          <div class="hud-center" id="hud-center">
            ${renderBoardCenter()}
          </div>

          <!-- Panel cazadores (derecha) -->
          <div class="hud-panel hunters-panel">
            ${renderAllHunters()}
          </div>

        </div>

        <!-- BOTTOM BAR: acciones rápidas -->
        <div class="hud-bottom">
          ${renderActionBar()}
        </div>

      </div>
    `;

    _injectStyles();
    _bindEvents();
    _startRealTimer();
  }

  // ── Sub-renders ───────────────────────────────────────────

  function renderTimeDeck() {
    const s = _state;
    const pct = (s.timeDeckLeft / s.timeDeckTotal) * 100;
    const danger = s.timeDeckLeft <= 5;
    return `
      <div class="hud-time ${danger ? 'danger' : ''}">
        <div class="ht-label">⏱ Tiempo</div>
        <div class="ht-value">${s.timeDeckLeft}<span class="ht-total">/${s.timeDeckTotal}</span></div>
        <div class="ht-bar">
          <div class="ht-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }

  function renderFaintCounter() {
    const f = _state.faintCount;
    return `
      <div class="hud-faints ${f >= 2 ? 'danger' : ''}">
        <div class="hf-label">Desmayos</div>
        <div class="hf-pips">
          ${[0,1,2].map(i => `<div class="hf-pip ${i < f ? 'used' : ''}"></div>`).join('')}
        </div>
        <div class="hf-val">${f}/3</div>
      </div>
    `;
  }

  function renderMonsterHp() {
    const s = _state;
    const pct = Math.max(0, (s.monsterHp / s.monsterHpMax) * 100);
    return `
      <div class="hud-monster-hp">
        <div class="hmh-name">${_monster.name}</div>
        <div class="hmh-bar-wrap">
          <div class="hmh-bar">
            <div class="hmh-fill" style="width:${pct}%" id="monster-hp-fill"></div>
          </div>
          <div class="hmh-val" id="monster-hp-val">${s.monsterHp}<span class="hmh-max">/${s.monsterHpMax}</span></div>
        </div>
        ${renderAilmentBadges(s.monsterAilments)}
      </div>
    `;
  }

  function renderAilmentBadges(ailments) {
    if (!ailments.length) return '';
    const ICONS = { poison:'☠', paralysis:'⚡', sleep:'💤', blast:'💥', stun:'⭕', fire:'🔥', water:'💧', thunder:'⚡', ice:'❄', dragon:'🐉' };
    return `<div class="ailment-badges">${ailments.map(a => `<span class="ailment-badge">${ICONS[a]||a}</span>`).join('')}</div>`;
  }

  function renderMonsterPanel() {
    return `
      <div class="mp-title">Partes del monstruo</div>
      <div class="mp-parts" id="monster-parts">
        ${_state.monsterParts.map((part, idx) => `
          <div class="mp-part ${part.broken ? 'broken' : ''}" data-part-idx="${idx}">
            <div class="mpp-name">${part.name}</div>
            <div class="mpp-stats">
              <span class="mpp-armour" title="Armadura">🛡${part.currentArmour}</span>
              <span class="mpp-break" title="Tokens de rotura">${part.breakTokens}/${part.breakValue}</span>
            </div>
            <div class="mpp-break-bar">
              <div class="mpp-break-fill" style="width:${Math.min(100,(part.breakTokens/part.breakValue)*100)}%"></div>
            </div>
            ${part.broken ? '<div class="mpp-broken-badge">ROTA</div>' : ''}
            <div class="mpp-controls">
              <button class="mpp-btn" data-action="add-break" data-part="${idx}" title="Añadir break token">+⚔</button>
              ${!part.broken ? `<button class="mpp-btn break-btn" data-action="break-part" data-part="${idx}" title="Romper parte">💥</button>` : ''}
            </div>
            ${part.breakRule ? `<div class="mpp-rule">${part.broken ? '✓ '+part.breakRule : ''}</div>` : ''}
          </div>
        `).join('')}
      </div>

      <div class="mp-ailments" style="margin-top:var(--sp-md)">
        <div class="mp-title">Estado del monstruo</div>
        <div class="mp-ailment-btns">
          ${['poison','paralysis','sleep','blast','stun'].map(a =>
            `<button class="ailment-toggle ${_state.monsterAilments.includes(a) ? 'active' : ''}"
              data-action="toggle-ailment" data-ailment="${a}">${AILMENT_ICONS[a]} ${a}</button>`
          ).join('')}
        </div>
      </div>
    `;
  }

  function renderBoardCenter() {
    return `
      <div class="board-center-inner">
        <div class="camera-area" id="camera-area">
          <video id="camera-feed" autoplay playsinline></video>
          <div class="camera-overlay" id="camera-overlay">
            <!-- HUD overlay sobre la cámara -->
            <div class="camera-hud-corner top-left">
              ${_state.hunters.slice(0,2).map(h => renderMiniHunterHUD(h)).join('')}
            </div>
            <div class="camera-hud-corner top-right">
              ${_state.hunters.slice(2,4).map(h => renderMiniHunterHUD(h)).join('')}
            </div>
          </div>
          <div class="camera-no-feed" id="camera-no-feed">
            <div>📷</div>
            <div>Sin cámara activa</div>
            <button class="camera-start-btn" id="camera-start">Activar cámara</button>
          </div>
        </div>

        <!-- Turno actual -->
        <div class="turn-indicator" id="turn-indicator">
          <div class="ti-phase">${_state.turnOrder === 'monster' ? '👹 Turno del monstruo' : '⚔ Turno de los cazadores'}</div>
        </div>

        <!-- Acciones de turno -->
        <div class="turn-actions">
          <button class="ta-btn" id="btn-draw-time" title="Robar carta de tiempo al final del turno">
            ⏱ Robar tiempo
          </button>
          <button class="ta-btn primary" id="btn-next-turn" title="Pasar turno">
            Siguiente turno →
          </button>
        </div>
      </div>
    `;
  }

  function renderMiniHunterHUD(hunter) {
    const hpPct = Math.max(0, (hunter.hp / hunter.hpMax) * 100);
    return `
      <div class="mini-hunter-hud ${hunter.fainted ? 'fainted' : ''} ${hunter.tokenFaceUp ? '' : 'spent'}">
        <div class="mhh-name">${hunter.name}</div>
        <div class="mhh-hp-bar"><div style="width:${hpPct}%;height:100%;background:var(--c-accent);border-radius:2px;transition:width 0.3s"></div></div>
        <div class="mhh-hp">${hunter.hp}/${hunter.hpMax}</div>
        <div class="mhh-stamina">
          ${hunter.staminaSlots.map(s => `<div class="mhh-slot ${s ? 'occupied' : ''}"></div>`).join('')}
        </div>
        ${hunter.ailments.length ? renderAilmentBadges(hunter.ailments) : ''}
      </div>
    `;
  }

  function renderAllHunters() {
    return `
      <div class="hunters-hud-list" id="hunters-hud-list">
        ${_state.hunters.map((h, idx) => renderHunterHUD(h, idx)).join('')}
      </div>
    `;
  }

  function renderHunterHUD(h, idx) {
    const hpPct = Math.max(0, (h.hp / h.hpMax) * 100);
    const cls = HUNTER_CLASSES.find(c => c.id === h.weaponClass);
    const armourNames = [h.armour?.head, h.armour?.torso, h.armour?.legs].filter(Boolean);
    const setBonus = armourNames.length === 3 && new Set(armourNames.map(a => a.split(' ')[0])).size === 1;

    return `
      <div class="hunter-hud-card ${h.fainted ? 'fainted' : ''} ${!h.tokenFaceUp ? 'spent' : ''}"
        data-hunter-idx="${idx}" id="hunter-card-${idx}">

        <!-- Cabecera cazador -->
        <div class="hhc-header">
          <div class="hhc-icon">${cls?.icon || '⚔'}</div>
          <div class="hhc-info">
            <div class="hhc-name">${h.name}</div>
            <div class="hhc-weapon">${h.equippedWeapon || 'Arma inicial'}</div>
          </div>
          <div class="hhc-token ${h.tokenFaceUp ? 'up' : 'down'}" title="${h.tokenFaceUp ? 'Token activo' : 'Token gastado'}">
            ${h.tokenFaceUp ? '●' : '○'}
          </div>
        </div>

        <!-- HP -->
        <div class="hhc-hp-row">
          <div class="hhc-hp-bar">
            <div class="hhc-hp-fill ${hpPct <= 25 ? 'critical' : ''}" style="width:${hpPct}%"></div>
          </div>
          <div class="hhc-hp-controls">
            <button class="hpc-btn" data-action="hp-minus" data-idx="${idx}">−</button>
            <span class="hhc-hp-val" id="hp-val-${idx}">${h.hp}</span>
            <span class="hhc-hp-max">/${h.hpMax}</span>
            <button class="hpc-btn" data-action="hp-plus" data-idx="${idx}">+</button>
          </div>
        </div>

        <!-- Stamina Board: 5 slots -->
        <div class="hhc-stamina-label">Stamina board</div>
        <div class="hhc-stamina" id="stamina-${idx}">
          ${h.staminaSlots.map((slot, si) => `
            <div class="stamina-slot ${slot ? 'occupied' : 'empty'}"
              data-action="stamina-toggle" data-hunter="${idx}" data-slot="${si}"
              title="${slot ? 'Click para retirar carta' : 'Click para ocupar slot'}">
              ${slot ? `<span class="ss-card-name">${typeof slot === 'string' ? slot.substring(0,6) : '⚔'}</span>` : ''}
            </div>
          `).join('')}
        </div>

        <!-- Armadura (expandible) -->
        <details class="hhc-armour-details">
          <summary class="hhc-armour-summary">
            Equipamiento ${setBonus ? '★' : ''}
          </summary>
          <div class="hhc-armour-slots">
            <div class="has-row"><span class="has-label">Cabeza</span><span class="has-val">${h.armour?.head || '—'}</span></div>
            <div class="has-row"><span class="has-label">Torso</span><span class="has-val">${h.armour?.torso || '—'}</span></div>
            <div class="has-row"><span class="has-label">Piernas</span><span class="has-val">${h.armour?.legs || '—'}</span></div>
            ${setBonus ? '<div class="set-bonus-active">★ Set Bonus activo</div>' : ''}
          </div>
        </details>

        <!-- Pociones y estados -->
        <div class="hhc-bottom">
          <div class="hhc-potions">
            🧪 ${h.potions}
            <button class="hpc-btn" data-action="use-potion" data-idx="${idx}" title="Usar poción">Usar</button>
          </div>
          <div class="hhc-ailments">
            ${renderAilmentBadges(h.ailments)}
            ${h.ailments.length ? '' : '<span style="color:var(--c-text-dim);font-size:0.6rem">Sin estados</span>'}
          </div>
        </div>

        <!-- Botón desmayo -->
        ${h.fainted
          ? `<div class="fainted-badge">DESMAYADO</div>`
          : `<button class="faint-btn" data-action="faint" data-idx="${idx}">Desmayar</button>`
        }
      </div>
    `;
  }

  function renderActionBar() {
    return `
      <div class="action-bar-inner">
        <button class="ab-btn" id="ab-potion" title="Poción de grupo">🧪 Poción grupo</button>
        <button class="ab-btn" id="ab-sharpen" title="Afilar arma del cazador activo">⚒ Afilar</button>
        <button class="ab-btn danger" id="ab-fail">Fallar misión</button>
        <div class="ab-spacer"></div>
        <button class="ab-btn" id="ab-camera" title="Configurar cámaras e IA">📷 Cámaras</button>
        <button class="ab-btn" id="ab-calibrate" title="Calibrar tablero">🎯 Calibrar</button>
        <button class="ab-btn accent" id="ab-slay">🏆 Monstruo Cazado</button>
      </div>
    `;
  }

  // ── Lógica de juego ───────────────────────────────────────

  function _drawTimeCard() {
    if (_state.timeDeckLeft <= 0) {
      _failQuest('tiempo');
      return;
    }
    _state.timeDeckLeft--;
    _log(`⏱ Carta de tiempo retirada. Quedan ${_state.timeDeckLeft}.`);
    _partialUpdate();
  }

  function _nextTurn() {
    if (_state.turnOrder === 'monster') {
      _state.turnOrder = 'hunters';
      // Resetear tokens de todos los cazadores al inicio del turno de cazadores
      // (en realidad en MHW los tokens se gestionan distinto, pero simplificamos aquí)
    } else {
      _state.turnOrder = 'monster';
      // Fin del turno de cazadores → todos los tokens face-up de nuevo
      _state.hunters.forEach(h => { h.tokenFaceUp = true; });
    }
    _partialUpdate();
  }

  function _faintHunter(idx) {
    const h = _state.hunters[idx];
    h.fainted = true;
    h.hp = h.hpMax; // se recupera HP al desmayarse
    h.staminaSlots = [null,null,null,null,null];
    h.ailments = [];
    _state.faintCount++;
    _log(`💀 ${h.name} se ha desmayado (${_state.faintCount}/3)`);
    if (_state.faintCount >= 3) _failQuest('desmayos');
    setTimeout(() => { h.fainted = false; _partialUpdate(); }, 3000);
    _partialUpdate();
  }

  function _addBreakToken(partIdx) {
    const part = _state.monsterParts[partIdx];
    if (part.broken) return;
    part.breakTokens++;
    if (part.breakTokens >= part.breakValue) _breakPart(partIdx);
    else _partialUpdate();
  }

  function _breakPart(partIdx) {
    const part = _state.monsterParts[partIdx];
    part.broken = true;
    part.breakTokens = part.breakValue;
    part.currentArmour = 0; // parte rota = sin armadura
    _log(`💥 ${part.name} del ${_monster.name} ROTA! ${part.breakRule || ''}`);
    _partialUpdate();
  }

  function _toggleMonsterAilment(ailment) {
    const idx = _state.monsterAilments.indexOf(ailment);
    if (idx >= 0) _state.monsterAilments.splice(idx, 1);
    else _state.monsterAilments.push(ailment);
    _partialUpdate();
  }

  function _slayMonster() {
    _state.questComplete = true;
    _state.monsterHp = 0;
    MHW.set('session.combatState', _state);
    MHWMusic.playHQ();
    MHWHQScreen.open(_quest, _state);
  }

  function _failQuest(reason) {
    _state.questFailed = true;
    _log(`❌ Misión fallada por ${reason}.`);
    MHW.set('session.combatState', _state);
    MHWHQScreen.open(_quest, _state, true);
  }

  function _log(msg) {
    _state.log.unshift({ time: Date.now(), msg });
    if (_state.log.length > 50) _state.log.pop();
  }

  // ── Update parcial (sin re-render completo) ───────────────
  function _partialUpdate() {
    // Actualizar time deck
    const htVal = document.querySelector('.ht-value');
    if (htVal) htVal.innerHTML = `${_state.timeDeckLeft}<span class="ht-total">/${_state.timeDeckTotal}</span>`;
    const htFill = document.querySelector('.ht-fill');
    if (htFill) htFill.style.width = `${(_state.timeDeckLeft/_state.timeDeckTotal)*100}%`;
    const hudTime = document.querySelector('.hud-time');
    if (hudTime) hudTime.classList.toggle('danger', _state.timeDeckLeft <= 5);

    // Actualizar monster HP
    const mhpFill = document.getElementById('monster-hp-fill');
    const mhpVal  = document.getElementById('monster-hp-val');
    if (mhpFill) mhpFill.style.width = `${Math.max(0,(_state.monsterHp/_state.monsterHpMax)*100)}%`;
    if (mhpVal)  mhpVal.innerHTML = `${_state.monsterHp}<span class="hmh-max">/${_state.monsterHpMax}</span>`;

    // Re-render partes y cazadores (más ligero que render completo)
    const mp = document.getElementById('monster-parts');
    if (mp) mp.innerHTML = _state.monsterParts.map((part, idx) => `
      <div class="mp-part ${part.broken ? 'broken' : ''}" data-part-idx="${idx}">
        <div class="mpp-name">${part.name}</div>
        <div class="mpp-stats">
          <span class="mpp-armour">🛡${part.currentArmour}</span>
          <span class="mpp-break">${part.breakTokens}/${part.breakValue}</span>
        </div>
        <div class="mpp-break-bar"><div class="mpp-break-fill" style="width:${Math.min(100,(part.breakTokens/part.breakValue)*100)}%"></div></div>
        ${part.broken ? '<div class="mpp-broken-badge">ROTA</div>' : ''}
        <div class="mpp-controls">
          <button class="mpp-btn" data-action="add-break" data-part="${idx}">+⚔</button>
          ${!part.broken ? `<button class="mpp-btn break-btn" data-action="break-part" data-part="${idx}">💥</button>` : ''}
        </div>
        ${part.breakRule && part.broken ? `<div class="mpp-rule">✓ ${part.breakRule}</div>` : ''}
      </div>
    `).join('');

    const hhl = document.getElementById('hunters-hud-list');
    if (hhl) hhl.innerHTML = _state.hunters.map((h, idx) => renderHunterHUD(h, idx)).join('');

    const ti = document.getElementById('turn-indicator');
    if (ti) ti.innerHTML = `<div class="ti-phase">${_state.turnOrder === 'monster' ? '👹 Turno del monstruo' : '⚔ Turno de los cazadores'}</div>`;

    const hf = document.querySelector('.hud-faints');
    if (hf) hf.innerHTML = `<div class="hf-label">Desmayos</div><div class="hf-pips">${[0,1,2].map(i=>`<div class="hf-pip ${i<_state.faintCount?'used':''}"></div>`).join('')}</div><div class="hf-val">${_state.faintCount}/3</div>`;

    // Re-bind eventos de los nuevos elementos
    _bindEvents();
    MHW.set('session.combatState', _state);
  }

  // ── Cámara ────────────────────────────────────────────────
  async function _startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      const video = document.getElementById('camera-feed');
      const noFeed = document.getElementById('camera-no-feed');
      if (video) { video.srcObject = stream; video.style.display = 'block'; }
      if (noFeed) noFeed.style.display = 'none';
      MHW.set('session.cameraStream', stream);
    } catch (err) {
      console.warn('[Camera] No se pudo acceder a la cámara:', err);
    }
  }

  // ── Timer real ────────────────────────────────────────────
  function _startRealTimer() {
    const el = document.getElementById('real-time');
    if (!el) return;
    const interval = setInterval(() => {
      if (!document.getElementById('real-time')) { clearInterval(interval); return; }
      const elapsed = Math.floor((Date.now() - _state.realTimeStart) / 1000);
      const m = Math.floor(elapsed / 60).toString().padStart(2,'0');
      const s = (elapsed % 60).toString().padStart(2,'0');
      el.textContent = `${m}:${s}`;
    }, 1000);
  }

  // ── Event binding ─────────────────────────────────────────
  function _bindEvents() {
    // Time deck
    document.getElementById('btn-draw-time')?.addEventListener('click', _drawTimeCard);
    document.getElementById('btn-next-turn')?.addEventListener('click', _nextTurn);

    // Camera
    document.getElementById('camera-start')?.addEventListener('click', _startCamera);

    // Monster parts
    document.getElementById('monster-parts')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const partIdx = parseInt(btn.dataset.part);
      if (action === 'add-break') _addBreakToken(partIdx);
      if (action === 'break-part') {
        MHWModal.confirm({
          title: 'Romper parte',
          message: `¿Confirmar rotura de ${_state.monsterParts[partIdx].name}? Efecto: ${_state.monsterParts[partIdx].breakRule || 'Ninguno'}`,
          onConfirm: () => _breakPart(partIdx),
        });
      }
    });

    // Ailments monstruo
    document.querySelectorAll('[data-action="toggle-ailment"]').forEach(btn => {
      btn.addEventListener('click', () => _toggleMonsterAilment(btn.dataset.ailment));
    });

    // Hunters
    document.getElementById('hunters-hud-list')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const idx = parseInt(btn.dataset.idx ?? btn.dataset.hunter);
      const h = _state.hunters[idx];

      if (action === 'hp-minus') {
        h.hp = Math.max(0, h.hp - 1);
        if (h.hp === 0 && !h.fainted) _faintHunter(idx);
        else _partialUpdate();
      }
      if (action === 'hp-plus') {
        h.hp = Math.min(h.hpMax, h.hp + 1);
        _partialUpdate();
      }
      if (action === 'stamina-toggle') {
        const slot = parseInt(btn.dataset.slot);
        h.staminaSlots[slot] = h.staminaSlots[slot] ? null : '⚔';
        _partialUpdate();
      }
      if (action === 'use-potion') {
        if (h.potions > 0) {
          h.potions--;
          h.hp = Math.min(h.hpMax, h.hp + 4); // poción = +4 HP
          _log(`🧪 ${h.name} usa poción (+4 HP)`);
          _partialUpdate();
        }
      }
      if (action === 'faint') _faintHunter(idx);
    });

    // Slay / Fail
    document.getElementById('ab-camera')?.addEventListener('click', () => {
      MHWCameraSettings.open('hunting');
    });

    document.getElementById('ab-calibrate')?.addEventListener('click', () => {
      MHWCalibrator.open();
    });

    document.getElementById('ab-slay')?.addEventListener('click', () => {
      MHWModal.confirm({
        title: '¡Monstruo cazado!',
        message: `¿Confirmar que ${_monster.name} ha sido derrotado?`,
        onConfirm: _slayMonster,
      });
    });

    document.getElementById('ab-fail')?.addEventListener('click', () => {
      MHWModal.confirm({
        title: 'Fallar misión',
        message: 'Los cazadores han fallado la misión. Se procederá a la fase HQ sin recompensas de tabla.',
        danger: true,
        onConfirm: () => _failQuest('abandono'),
      });
    });
  }

  const AILMENT_ICONS = { poison:'☠', paralysis:'⚡', sleep:'💤', blast:'💥', stun:'⭕' };

  function _injectStyles() {
    if (document.getElementById('hunting-styles')) return;
    const s = document.createElement('style');
    s.id = 'hunting-styles';
    s.textContent = `
.hunting-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); overflow:hidden; }
/* TOP BAR */
.hud-top { display:flex; align-items:center; gap:var(--sp-lg); padding:var(--sp-sm) var(--sp-lg); border-bottom:1px solid var(--c-border); background:var(--c-bg-surface); flex-shrink:0; }
.hud-time { display:flex; flex-direction:column; align-items:center; min-width:80px; }
.ht-label { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); letter-spacing:0.15em; text-transform:uppercase; }
.ht-value { font-family:var(--font-display); font-size:1.4rem; color:var(--c-accent); line-height:1; }
.ht-total { font-size:0.7rem; color:var(--c-text-muted); }
.ht-bar { width:60px; height:3px; background:var(--c-border); border-radius:2px; margin-top:3px; overflow:hidden; }
.ht-fill { height:100%; background:var(--c-accent); transition:width 0.4s; }
.hud-time.danger .ht-value, .hud-time.danger .ht-fill { color:var(--c-danger); background:var(--c-danger); }
.hud-faints { display:flex; flex-direction:column; align-items:center; gap:3px; }
.hf-label { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); letter-spacing:0.1em; text-transform:uppercase; }
.hf-pips { display:flex; gap:4px; }
.hf-pip { width:10px; height:10px; border-radius:50%; background:var(--c-border); }
.hf-pip.used { background:var(--c-danger); }
.hf-val { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); }
.hud-faints.danger .hf-val { color:var(--c-danger); }
.hud-monster-hp { flex:1; }
.hmh-name { font-family:var(--font-display); font-size:0.8rem; color:var(--c-accent); letter-spacing:0.08em; }
.hmh-bar-wrap { display:flex; align-items:center; gap:var(--sp-sm); }
.hmh-bar { flex:1; height:8px; background:var(--c-border); border-radius:4px; overflow:hidden; }
.hmh-fill { height:100%; background:var(--c-danger); border-radius:4px; transition:width 0.4s; }
.hmh-val { font-family:var(--font-display); font-size:0.85rem; color:var(--c-text-primary); white-space:nowrap; }
.hmh-max { font-size:0.6rem; color:var(--c-text-muted); }
.hud-real-time { font-family:var(--font-ui); font-size:1rem; color:var(--c-text-dim); letter-spacing:0.1em; }
.ailment-badges { display:flex; gap:3px; flex-wrap:wrap; margin-top:3px; }
.ailment-badge { font-size:0.75rem; background:var(--c-bg-card); border:1px solid var(--c-border-accent); border-radius:3px; padding:1px 4px; }
/* MAIN */
.hud-main { display:flex; flex:1; overflow:hidden; }
.hud-panel { width:220px; overflow-y:auto; flex-shrink:0; border-right:1px solid var(--c-border); }
.hunters-panel { border-right:none; border-left:1px solid var(--c-border); }
.hud-center { flex:1; display:flex; flex-direction:column; overflow:hidden; }
/* Monster panel */
.mp-title { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-dim); letter-spacing:0.2em; text-transform:uppercase; padding:var(--sp-sm) var(--sp-sm) var(--sp-xs); border-bottom:1px solid var(--c-border); }
.mp-parts { display:flex; flex-direction:column; gap:4px; padding:var(--sp-sm); }
.mp-part { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); padding:var(--sp-xs) var(--sp-sm); }
.mp-part.broken { border-color:#2a4a2a; background:#0a1a0a; }
.mpp-name { font-family:var(--font-display); font-size:0.72rem; color:var(--c-text-primary); }
.mpp-stats { display:flex; gap:var(--sp-sm); font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); margin:2px 0; }
.mpp-break-bar { height:3px; background:var(--c-border); border-radius:2px; overflow:hidden; margin-bottom:4px; }
.mpp-break-fill { height:100%; background:#c84a30; border-radius:2px; transition:width 0.3s; }
.mpp-broken-badge { font-family:var(--font-ui); font-size:0.55rem; color:#7ec87a; letter-spacing:0.1em; }
.mpp-controls { display:flex; gap:4px; }
.mpp-btn { font-size:0.65rem; padding:2px 6px; background:none; border:1px solid var(--c-border); border-radius:3px; color:var(--c-text-muted); cursor:pointer; transition:all var(--t-fast); }
.mpp-btn:hover { border-color:var(--c-accent); color:var(--c-accent); }
.mpp-btn.break-btn:hover { border-color:var(--c-danger); color:var(--c-danger); }
.mpp-rule { font-family:var(--font-ui); font-size:0.58rem; color:#7ec87a; margin-top:2px; line-height:1.3; }
.mp-ailments { padding:var(--sp-sm); }
.mp-ailment-btns { display:flex; flex-wrap:wrap; gap:4px; }
.ailment-toggle { font-size:0.62rem; padding:2px 6px; background:none; border:1px solid var(--c-border); border-radius:3px; color:var(--c-text-muted); cursor:pointer; transition:all var(--t-fast); }
.ailment-toggle.active { border-color:var(--c-accent); color:var(--c-accent); background:var(--c-accent-glow); }
/* Camera */
.board-center-inner { display:flex; flex-direction:column; height:100%; }
.camera-area { flex:1; position:relative; background:#000; overflow:hidden; }
#camera-feed { width:100%; height:100%; object-fit:cover; display:none; }
.camera-overlay { position:absolute; inset:0; pointer-events:none; }
.camera-hud-corner { position:absolute; display:flex; flex-direction:column; gap:4px; }
.camera-hud-corner.top-left { top:8px; left:8px; }
.camera-hud-corner.top-right { top:8px; right:8px; align-items:flex-end; }
.camera-no-feed { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:var(--sp-sm); color:var(--c-text-dim); font-family:var(--font-ui); font-size:0.8rem; }
.camera-no-feed div:first-child { font-size:2rem; }
.camera-start-btn { padding:var(--sp-xs) var(--sp-md); background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-md); color:var(--c-accent); font-family:var(--font-ui); font-size:0.72rem; cursor:pointer; }
/* Mini HUD overlay */
.mini-hunter-hud { background:rgba(0,0,0,0.75); border:1px solid rgba(255,255,255,0.1); border-radius:4px; padding:4px 6px; pointer-events:none; min-width:100px; }
.mini-hunter-hud.fainted { opacity:0.5; }
.mini-hunter-hud.spent { border-color:rgba(255,255,255,0.05); }
.mhh-name { font-family:var(--font-ui); font-size:0.62rem; color:#fff; }
.mhh-hp-bar { height:3px; background:rgba(255,255,255,0.1); border-radius:2px; margin:2px 0; overflow:hidden; }
.mhh-hp { font-family:var(--font-ui); font-size:0.58rem; color:rgba(255,255,255,0.6); }
.mhh-stamina { display:flex; gap:2px; margin-top:2px; }
.mhh-slot { width:8px; height:8px; border-radius:1px; border:1px solid rgba(255,255,255,0.15); }
.mhh-slot.occupied { background:rgba(200,169,110,0.6); }
/* Turn indicator */
.turn-indicator { padding:var(--sp-xs) var(--sp-md); background:var(--c-bg-surface); border-top:1px solid var(--c-border); text-align:center; }
.ti-phase { font-family:var(--font-display); font-size:0.85rem; color:var(--c-accent); letter-spacing:0.1em; }
.turn-actions { display:flex; gap:var(--sp-sm); padding:var(--sp-xs) var(--sp-md); border-top:1px solid var(--c-border); }
.ta-btn { flex:1; padding:var(--sp-xs); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.72rem; cursor:pointer; transition:all var(--t-fast); }
.ta-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.ta-btn.primary { border-color:var(--c-accent); color:var(--c-accent); background:var(--c-accent-glow); }
/* Hunters HUD */
.hunters-hud-list { display:flex; flex-direction:column; gap:0; }
.hunter-hud-card { padding:var(--sp-sm); border-bottom:1px solid var(--c-border); transition:background var(--t-fast); }
.hunter-hud-card.fainted { background:#1a0a0a; }
.hunter-hud-card.spent { opacity:0.7; }
.hhc-header { display:flex; align-items:center; gap:var(--sp-xs); margin-bottom:var(--sp-xs); }
.hhc-icon { font-size:1rem; }
.hhc-info { flex:1; min-width:0; }
.hhc-name { font-family:var(--font-display); font-size:0.75rem; color:var(--c-text-primary); }
.hhc-weapon { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.hhc-token { font-size:0.8rem; color:var(--c-accent); }
.hhc-token.down { color:var(--c-text-dim); }
.hhc-hp-row { display:flex; flex-direction:column; gap:3px; margin-bottom:var(--sp-xs); }
.hhc-hp-bar { height:5px; background:var(--c-border); border-radius:3px; overflow:hidden; }
.hhc-hp-fill { height:100%; background:var(--c-accent); border-radius:3px; transition:width 0.3s; }
.hhc-hp-fill.critical { background:var(--c-danger); }
.hhc-hp-controls { display:flex; align-items:center; gap:4px; }
.hpc-btn { padding:1px 8px; background:none; border:1px solid var(--c-border); border-radius:3px; color:var(--c-text-muted); font-size:0.75rem; cursor:pointer; transition:all var(--t-fast); }
.hpc-btn:hover { border-color:var(--c-accent); color:var(--c-accent); }
.hhc-hp-val { font-family:var(--font-display); font-size:0.85rem; color:var(--c-text-primary); }
.hhc-hp-max { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-muted); }
.hhc-stamina-label { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); letter-spacing:0.1em; margin-bottom:3px; }
.hhc-stamina { display:flex; gap:3px; }
.stamina-slot { flex:1; height:22px; border:1px solid var(--c-border); border-radius:3px; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all var(--t-fast); }
.stamina-slot.empty:hover { border-color:var(--c-accent); background:var(--c-accent-glow); }
.stamina-slot.occupied { background:var(--c-bg-surface); border-color:var(--c-border-accent); }
.ss-card-name { font-size:0.5rem; color:var(--c-accent); }
.hhc-armour-details { margin-top:var(--sp-xs); }
.hhc-armour-summary { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); cursor:pointer; list-style:none; padding:3px 0; }
.hhc-armour-slots { padding:var(--sp-xs) 0; display:flex; flex-direction:column; gap:3px; }
.has-row { display:flex; justify-content:space-between; font-family:var(--font-ui); font-size:0.62rem; }
.has-label { color:var(--c-text-dim); }
.has-val { color:var(--c-text-primary); }
.set-bonus-active { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-accent); margin-top:3px; }
.hhc-bottom { display:flex; justify-content:space-between; align-items:center; margin-top:var(--sp-xs); }
.hhc-potions { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); display:flex; align-items:center; gap:4px; }
.hhc-ailments { display:flex; gap:3px; flex-wrap:wrap; }
.fainted-badge { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-danger); text-align:center; padding:3px; letter-spacing:0.1em; }
.faint-btn { width:100%; margin-top:4px; padding:2px; background:none; border:1px solid var(--c-border); border-radius:3px; color:var(--c-text-dim); font-family:var(--font-ui); font-size:0.6rem; cursor:pointer; transition:all var(--t-fast); }
.faint-btn:hover { border-color:var(--c-danger); color:var(--c-danger); }
/* Bottom bar */
.hud-bottom { border-top:1px solid var(--c-border); background:var(--c-bg-surface); flex-shrink:0; }
.action-bar-inner { display:flex; gap:var(--sp-sm); align-items:center; padding:var(--sp-sm) var(--sp-lg); }
.ab-btn { padding:var(--sp-xs) var(--sp-md); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.7rem; cursor:pointer; transition:all var(--t-fast); white-space:nowrap; }
.ab-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.ab-btn.danger { border-color:var(--c-danger); color:var(--c-danger); }
.ab-btn.accent { border-color:var(--c-accent); color:var(--c-accent); background:var(--c-accent-glow); }
.ab-btn.accent:hover { background:var(--c-accent); color:var(--c-bg-deep); }
.ab-spacer { flex:1; }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();

// Nota: HUNTER_CLASSES está centralizado en data/hunter-classes.js
