/* ============================================================
   PALICO SYSTEM
   Cartas, habilidades, token logic para 1-2 jugadores
   y modo Explorer en 3-4
   ============================================================ */

// ── Base de datos de cartas Palico ───────────────────────────
const MHW_PALICO_CARDS = [
  {
    id: 'vigorwasp-spray',
    name: 'Vigorwasp Spray',
    set: 'ancient-forest',
    description: 'Selecciona un cazador a 2 nodos o menos de tu cazador. Ese cazador recupera toda la salud perdida, poniendo su dial de vida al máximo.',
    triggerPhase: 'hunter-turn',
    usesPerQuest: 1,
    effect: (state, hunterId, targetId) => {
      const target = state.hunters.find(h => h.id === targetId);
      if (!target) return state;
      return {
        ...state,
        hunters: state.hunters.map(h =>
          h.id === targetId ? { ...h, hp: h.hpMax } : h
        ),
        log: [`🐾 Vigorwasp Spray: ${target.name} recupera toda su vida!`, ...state.log],
      };
    },
    needsTarget: true,
    targetRange: 2,
    icon: '💚',
  },
  {
    id: 'shieldspire',
    name: 'Shieldspire',
    set: 'ancient-forest',
    description: 'Coloca un token Palico a 1 nodo de tu cazador. Este token es tratado como un cazador con inmunidad a todo daño y estados alterados, y tiene un valor de amenaza de 9. Retira este token al final del siguiente turno del monstruo.',
    triggerPhase: 'hunter-turn',
    usesPerQuest: 1,
    effect: (state, hunterId) => {
      return {
        ...state,
        palicoDummy: { active: true, threatValue: 9, immune: true, removesAfterMonsterTurn: true },
        log: [`🐾 Shieldspire: token Palico colocado (amenaza 9, inmune a todo daño).`, ...state.log],
      };
    },
    needsTarget: false,
    icon: '🛡',
  },
  {
    id: 'flashfly-cage',
    name: 'Flashfly Cage',
    set: 'wildspire-waste',
    description: 'Si el monstruo está a 2 nodos o menos de tu cazador, coloca un token Palico sobre el mazo de behaviour del monstruo. Si el siguiente behaviour del monstruo tiene un símbolo de movimiento, no lo resuelvas. Retira este token al final del siguiente turno del monstruo.',
    triggerPhase: 'hunter-turn',
    usesPerQuest: 1,
    effect: (state, hunterId) => {
      return {
        ...state,
        monsterBlocked: true,
        monsterBlockType: 'movement',
        palicoDummy: { active: true, blocksNextMovement: true, removesAfterMonsterTurn: true },
        log: [`🐾 Flashfly Cage: el siguiente movimiento del monstruo queda bloqueado.`, ...state.log],
      };
    },
    needsTarget: false,
    requiresMonsterInRange: true,
    monsterRange: 2,
    icon: '⚡',
  },
  {
    id: 'coral-orchestra',
    name: 'Coral Orchestra',
    set: 'hunters-arsenal',
    description: 'Todos los cazadores ganan +1 de esquiva (dodge) hasta el final del siguiente turno del monstruo.',
    triggerPhase: 'hunter-turn',
    usesPerQuest: 1,
    effect: (state, hunterId) => {
      return {
        ...state,
        hunters: state.hunters.map(h => ({ ...h, dodgeBonus: (h.dodgeBonus || 0) + 1 })),
        log: [`🐾 Coral Orchestra: todos los cazadores ganan +1 esquiva hasta el próximo turno del monstruo.`, ...state.log],
      };
    },
    needsTarget: false,
    icon: '🎵',
  },
  {
    id: 'plunderblade',
    name: 'Plunderblade',
    set: 'hunters-arsenal',
    description: 'Cuando el monstruo sea cazado, cada cazador obtiene un recurso aleatorio adicional de la tabla de recompensas (tira 1 dado extra).',
    triggerPhase: 'on-slay',
    usesPerQuest: 1,
    effect: (state, hunterId) => {
      return {
        ...state,
        plunderbladeActive: true,
        log: [`🐾 Plunderblade activo: cada cazador obtiene 1 tirada extra de recompensas al cazar.`, ...state.log],
      };
    },
    needsTarget: false,
    icon: '🗡',
  },
  {
    id: 'meowlotov',
    name: 'Meowlotov Cocktail',
    set: 'hunters-arsenal',
    description: 'El monstruo sufre 3 puntos de daño de fuego ignorando la armadura de la parte del cuerpo más cercana a tu cazador.',
    triggerPhase: 'hunter-turn',
    usesPerQuest: 1,
    effect: (state, hunterId) => {
      const newHp = Math.max(0, state.monsterHp - 3);
      return {
        ...state,
        monsterHp: newHp,
        log: [`🐾 Meowlotov: el monstruo sufre 3 daño de fuego (sin reducción de armadura). HP: ${newHp}`, ...state.log],
      };
    },
    needsTarget: false,
    icon: '🔥',
  },
];

// ── Sistema Palico ────────────────────────────────────────────
const MHWPalicoSystem = (() => {

  // Determinar si la sesión activa necesita Palicos
  function needsPalicos() {
    const hunters = MHW.getSessionHunters();
    const campaign = MHW.get('campaign');
    const isArena  = campaign?.mode === 'arena';
    const isExplorer = campaign?.difficulty === 'explorer'; // 3-4 jugadores con Palico

    // Palicos obligatorios: 1-2 jugadores, o Arena Quest con ≤2 jugadores
    if (hunters.length <= 2) return true;
    // Explorer mode (3-4 jugadores con dificultad reducida)
    if (isExplorer) return true;
    return false;
  }

  // Selección de Palico: se barajan las cartas, se dan 2 a cada jugador, cada uno elige 1
  function dealCards(hunterCount) {
    const shuffled = [...MHW_PALICO_CARDS].sort(() => Math.random() - 0.5);
    const dealt = [];
    for (let i = 0; i < hunterCount; i++) {
      dealt.push({
        hunterId: null, // se asigna al confirmar
        options: [shuffled[i * 2] || shuffled[0], shuffled[i * 2 + 1] || shuffled[1]],
        chosen: null,
        used: false,
      });
    }
    return dealt;
  }

  function getCard(id) {
    return MHW_PALICO_CARDS.find(c => c.id === id) || null;
  }

  function getAllCards() {
    return [...MHW_PALICO_CARDS];
  }

  // Aplicar efecto de un Palico al estado de combate
  function applyEffect(cardId, combatState, hunterId, targetId = null) {
    const card = getCard(cardId);
    if (!card) return combatState;
    return card.effect(combatState, hunterId, targetId);
  }

  // Marcar el Palico de un cazador como usado para esta quest
  function markUsed(hunterId) {
    const hunters = MHW.getSessionHunters();
    const h = hunters.find(h => h.id === hunterId);
    if (!h) return;
    MHW.updateHunter(hunterId, { palicoUsedThisQuest: true });
  }

  function resetForQuest() {
    MHW.getSessionHunters().forEach(h => {
      MHW.updateHunter(h.id, { palicoUsedThisQuest: false });
    });
  }

  return { needsPalicos, dealCards, getCard, getAllCards, applyEffect, markUsed, resetForQuest };
})();

// ── Pantalla de selección de Palico ──────────────────────────
const MHWPalicoSelection = (() => {

  let _dealt    = [];
  let _selected = {};
  let _onConfirm = null;

  function open(onConfirm) {
    _onConfirm = onConfirm;
    const hunters = MHW.getSessionHunters();
    _dealt = MHWPalicoSystem.dealCards(hunters.length);
    _selected = {};
    render(hunters);
    MHWApp.showScreen('palico-select');
  }

  function render(hunters) {
    const screen = document.getElementById('screen-palico-select');
    if (!screen) return;

    screen.innerHTML = `
      <div class="palico-screen">
        <header class="palico-header">
          <div class="logo-eyebrow">Preparación para la caza</div>
          <h2>Selección de Palico</h2>
          <p class="palico-subtitle">Cada cazador elige 1 Palico de los 2 que le corresponden</p>
        </header>

        <div class="palico-body">
          ${hunters.map((h, idx) => renderHunterPalico(h, idx)).join('')}
        </div>

        <div class="palico-footer">
          <button class="palico-confirm-btn" id="palico-confirm" disabled>
            Confirmar selección → Empezar caza
          </button>
        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents(hunters);
  }

  function renderHunterPalico(hunter, idx) {
    const options = _dealt[idx]?.options || [];
    return `
      <div class="palico-hunter-block" id="phb-${hunter.id}">
        <div class="phb-hunter-name">⚔ ${hunter.name}</div>
        <div class="phb-cards">
          ${options.map(card => `
            <div class="palico-card ${_selected[hunter.id] === card.id ? 'selected' : ''}"
              data-hunter="${hunter.id}" data-card="${card.id}">
              <div class="pc-icon">${card.icon}</div>
              <div class="pc-name">${card.name}</div>
              <div class="pc-desc">${card.description}</div>
              <div class="pc-phase">Usar durante: ${_phaseLabel(card.triggerPhase)}</div>
              <div class="pc-uses">Una vez por misión</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function _phaseLabel(phase) {
    return {
      'hunter-turn': 'tu turno (combate)',
      'on-slay': 'al cazar el monstruo',
    }[phase] || phase;
  }

  function _bindEvents(hunters) {
    document.querySelector('.palico-body')?.addEventListener('click', e => {
      const card = e.target.closest('.palico-card');
      if (!card) return;
      const hunterId = card.dataset.hunter;
      const cardId   = card.dataset.card;

      _selected[hunterId] = cardId;

      // Marcar visualmente
      document.querySelectorAll(`.palico-card[data-hunter="${hunterId}"]`)
        .forEach(c => c.classList.toggle('selected', c.dataset.card === cardId));

      // Habilitar confirm si todos eligieron
      const allChosen = hunters.every(h => _selected[h.id]);
      const btn = document.getElementById('palico-confirm');
      if (btn) btn.disabled = !allChosen;
    });

    document.getElementById('palico-confirm')?.addEventListener('click', () => {
      // Guardar selecciones en los cazadores
      hunters.forEach(h => {
        MHW.updateHunter(h.id, {
          palicoCard: _selected[h.id] || null,
          palicoUsedThisQuest: false,
        });
      });
      if (_onConfirm) _onConfirm(_selected);
    });
  }

  const hunters = () => MHW.getSessionHunters();

  function _injectStyles() {
    if (document.getElementById('palico-styles')) return;
    const s = document.createElement('style');
    s.id = 'palico-styles';
    s.textContent = `
.palico-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.palico-header { text-align:center; padding:var(--sp-xl) var(--sp-xl) var(--sp-lg); border-bottom:1px solid var(--c-border); }
.palico-header h2 { font-family:var(--font-display); font-size:1.4rem; color:var(--c-accent); letter-spacing:0.1em; }
.palico-subtitle { font-family:var(--font-body); font-style:italic; color:var(--c-text-muted); margin-top:4px; }
.palico-body { flex:1; overflow-y:auto; padding:var(--sp-xl); display:flex; flex-direction:column; gap:var(--sp-xl); max-width:900px; margin:0 auto; width:100%; }
.palico-hunter-block {}
.phb-hunter-name { font-family:var(--font-display); font-size:1rem; color:var(--c-accent); letter-spacing:0.08em; margin-bottom:var(--sp-md); }
.phb-cards { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-md); }
.palico-card {
  padding:var(--sp-lg); background:var(--c-bg-card); border:2px solid var(--c-border);
  border-radius:var(--radius-lg); cursor:pointer; transition:all var(--t-normal);
  display:flex; flex-direction:column; gap:var(--sp-sm);
}
.palico-card:hover { border-color:var(--c-border-accent); background:var(--c-bg-surface); }
.palico-card.selected { border-color:var(--c-accent); background:#0a1a0a; }
.pc-icon { font-size:2rem; }
.pc-name { font-family:var(--font-display); font-size:0.9rem; color:var(--c-text-primary); letter-spacing:0.08em; }
.pc-desc { font-family:var(--font-body); font-size:0.82rem; color:var(--c-text-muted); line-height:1.6; flex:1; }
.pc-phase { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-dim); letter-spacing:0.1em; text-transform:uppercase; }
.pc-uses { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-accent); }
.palico-footer { padding:var(--sp-lg) var(--sp-xl); border-top:1px solid var(--c-border); display:flex; justify-content:flex-end; }
.palico-confirm-btn {
  padding:var(--sp-md) var(--sp-2xl); background:var(--c-accent-glow);
  border:1px solid var(--c-accent); border-radius:var(--radius-md);
  color:var(--c-accent); font-family:var(--font-display); font-size:0.9rem;
  letter-spacing:0.1em; cursor:pointer; transition:all var(--t-fast);
}
.palico-confirm-btn:hover:not(:disabled) { background:var(--c-accent); color:var(--c-bg-deep); }
.palico-confirm-btn:disabled { opacity:0.35; cursor:not-allowed; }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
