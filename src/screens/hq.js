/* ============================================================
   HQ PHASE SCREEN — Recompensas, forja, downtime activities
   ============================================================ */

const MHWHQScreen = (() => {

  let _quest = null;
  let _combatState = null;
  let _failed = false;
  let _pendingRewards = {}; // { hunterId: [{ item, bonus }] }

  function open(quest, combatState, failed = false) {
    _quest       = quest;
    _combatState = combatState;
    _failed      = failed;

    // Recuperar HP de todos los cazadores
    _combatState.hunters.forEach(h => {
      MHW.updateHunter(h.id, {
        currentHp: h.hpMax,
        staminaSlots: [null,null,null,null,null],
        ailments: [],
        potions: h.potions,
      });
    });

    render();
    MHWApp.showScreen('hq');
    MHWMusic.playHQ();
  }

  function render() {
    const screen = document.getElementById('screen-hq');
    if (!screen) return;
    const monster = MHWMonsterDB.get(_quest.monsterId);
    const hunters = MHW.getSessionHunters();
    const campaign = MHW.get('campaign');
    const brokenParts = _combatState.monsterParts.filter(p => p.broken).map(p => p.id);

    screen.innerHTML = `
      <div class="hq-screen">
        <header class="hq-header">
          <div class="hq-result ${_failed ? 'failed' : 'success'}">
            ${_failed ? '❌ Misión Fallada' : '🏆 ¡Cacería Completada!'}
          </div>
          <div class="hq-monster">${monster.name}</div>
          ${!_failed ? `<div class="hq-time">Tiempo real: ${_getElapsed()}</div>` : ''}
        </header>

        <div class="hq-body">

          <!-- Columna 1: Recompensas -->
          ${!_failed ? `
          <section class="hq-section rewards-section">
            <div class="section-label">Tabla de recompensas</div>
            <div class="hq-reward-type">
              <span class="hrt-badge">${_questTypeLabel(_quest.questType)}</span>
              <span class="hrt-dice">${MHWMonsterDB.rewardDiceCount(hunters.length, _quest.questType)} dados por cazador</span>
            </div>

            <!-- Partes rotas → break rewards automáticos -->
            ${brokenParts.length ? `
              <div class="break-rewards-banner">
                <div class="section-label">Break Rewards (partes rotas)</div>
                <div class="broken-parts-list">
                  ${brokenParts.map(pid => {
                    const part = monster.parts.find(p => p.id === pid);
                    return `<span class="broken-badge">💥 ${part?.name || pid}</span>`;
                  }).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Un bloque por cazador -->
            <div class="hunters-rewards" id="hunters-rewards">
              ${hunters.map(h => renderHunterRewardBlock(h, monster, brokenParts)).join('')}
            </div>
          </section>
          ` : `
          <section class="hq-section">
            <div class="hq-fail-note">
              Al fallar la misión no se obtienen recompensas de la tabla de recompensas
              ni break rewards. Sin embargo, puedes avanzar a la forja con los recursos
              que ya tenías.
            </div>
          </section>
          `}

          <!-- Columna 2: Forja -->
          <section class="hq-section forge-section">
            <div class="section-label">Forja — HQ Astera</div>
            ${hunters.map(h => renderHunterForge(h)).join('')}
          </section>

          <!-- Columna 3: Downtime + siguiente quest -->
          <section class="hq-section next-section">
            <div class="section-label">Tras la cacería</div>

            <div class="hq-campaign-status">
              <div class="hcs-label">Días de campaña usados</div>
              <div class="hcs-val">${campaign?.daysUsed || 0} / ${campaign?.campaignDays || 25}</div>
            </div>

            <div class="hq-actions">
              <button class="hq-btn" id="hq-downtime">
                🏕 Actividades de basecamp
              </button>
              <button class="hq-btn primary" id="hq-continue">
                Siguiente misión →
              </button>
            </div>

            <!-- Log de combate -->
            <details style="margin-top:var(--sp-lg)">
              <summary style="font-family:var(--font-ui);font-size:0.62rem;color:var(--c-text-dim);cursor:pointer">
                Registro de combate (${_combatState.log.length} entradas)
              </summary>
              <div class="combat-log">
                ${_combatState.log.slice(0,20).map(e => `
                  <div class="cl-entry">${e.msg}</div>
                `).join('') || '<div style="color:var(--c-text-dim)">Sin eventos registrados</div>'}
              </div>
            </details>
          </section>

        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
  }

  function renderHunterRewardBlock(hunter, monster, brokenParts) {
    const diceCount = MHWMonsterDB.rewardDiceCount(
      MHW.getSessionHunters().length, _quest.questType
    );
    const rewards = _pendingRewards[hunter.id] || [];

    return `
      <div class="hunter-reward-block" id="hrb-${hunter.id}">
        <div class="hrb-header">
          <span class="hrb-name">${hunter.name}</span>
          <span class="hrb-dice">${diceCount}d12</span>
        </div>

        <!-- Dados -->
        <div class="dice-row" id="dice-${hunter.id}">
          ${Array.from({length: diceCount}, (_, i) => `
            <button class="die-btn" data-hunter="${hunter.id}" data-die="${i}" title="Click para tirar dado">
              <span class="die-val" id="die-${hunter.id}-${i}">🎲</span>
            </button>
          `).join('')}
          <button class="roll-all-btn" data-hunter="${hunter.id}">Tirar todos</button>
        </div>

        <!-- Resultados -->
        <div class="reward-results" id="rr-${hunter.id}">
          ${rewards.length ? rewards.map(r => `
            <div class="reward-entry">
              <span class="re-item">${r.item}</span>
              ${r.bonus ? `<span class="re-bonus">+ ${r.bonus} <span class="re-break">(break)</span></span>` : ''}
            </div>
          `).join('') : '<div class="rr-hint">Tira los dados para ver tus recompensas</div>'}
        </div>
      </div>
    `;
  }

  function renderHunterForge(hunter) {
    const resources = hunter.resources || {};
    const hasResources = Object.keys(resources).length > 0;

    return `
      <div class="hunter-forge-block">
        <div class="hfb-header">
          <span class="hfb-name">${hunter.name}</span>
          <span class="hfb-weapon">${hunter.equippedWeapon || 'Arma inicial'}</span>
        </div>

        <details class="hfb-inventory">
          <summary style="font-family:var(--font-ui);font-size:0.62rem;color:var(--c-text-muted);cursor:pointer">
            Inventario de recursos ${hasResources ? `(${Object.keys(resources).length} tipos)` : '(vacío)'}
          </summary>
          <div class="inventory-grid">
            ${hasResources
              ? Object.entries(resources).map(([name, qty]) => `
                  <div class="inv-item">
                    <span class="inv-name">${name}</span>
                    <span class="inv-qty">×${qty}</span>
                  </div>
                `).join('')
              : '<div style="color:var(--c-text-dim);font-size:0.65rem">Sin recursos aún</div>'
            }
          </div>
        </details>

        <div class="forge-note">
          Consulta tu Forge Reference Card física y registra aquí lo que forjas.
        </div>

        <div class="forge-entry-row">
          <input type="text" class="field-input forge-input" placeholder="Arma o armadura forjada"
            id="forge-input-${hunter.id}" autocomplete="off">
          <button class="forge-add-btn" data-hunter="${hunter.id}" data-type="weapon">+⚔</button>
          <button class="forge-add-btn" data-hunter="${hunter.id}" data-type="armour">+🛡</button>
        </div>

        <div class="forged-list" id="forged-${hunter.id}"></div>
      </div>
    `;
  }

  // ── Lógica de tirada ──────────────────────────────────────
  function _rollDie(hunterId, dieIdx, brokenParts) {
    const monster = MHWMonsterDB.get(_quest.monsterId);
    const roll = Math.floor(Math.random() * 12) + 1;
    const result = MHWMonsterDB.resolveReward(_quest.monsterId, roll, brokenParts);

    // Actualizar UI del dado
    const dieEl = document.getElementById(`die-${hunterId}-${dieIdx}`);
    if (dieEl) {
      dieEl.textContent = roll;
      dieEl.parentElement.classList.add('rolled');
    }

    // Añadir recompensa
    if (!_pendingRewards[hunterId]) _pendingRewards[hunterId] = [];
    if (result) {
      _pendingRewards[hunterId].push(result);
      // Añadir al inventario del cazador
      const h = MHW.getHunter(hunterId);
      if (h) {
        const res = { ...(h.resources || {}) };
        res[result.item] = (res[result.item] || 0) + 1;
        if (result.bonus) res[result.bonus] = (res[result.bonus] || 0) + 1;
        MHW.updateHunter(hunterId, { resources: res });
      }
    }

    // Re-render resultados
    const rrEl = document.getElementById(`rr-${hunterId}`);
    if (rrEl) {
      rrEl.innerHTML = _pendingRewards[hunterId].map(r => `
        <div class="reward-entry">
          <span class="re-item">${r.item}</span>
          ${r.bonus ? `<span class="re-bonus">+ ${r.bonus} <span class="re-break">(break)</span></span>` : ''}
        </div>
      `).join('');
    }
  }

  function _rollAll(hunterId, diceCount, brokenParts) {
    for (let i = 0; i < diceCount; i++) {
      setTimeout(() => _rollDie(hunterId, i, brokenParts), i * 150);
    }
  }

  function _getElapsed() {
    const ms = Date.now() - (_combatState.realTimeStart || Date.now());
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}m ${s}s`;
  }

  function _questTypeLabel(type) {
    return { assigned:'Asignada', investigation:'Investigación', temperedInvestigation:'Templada' }[type] || type;
  }

  function _bindEvents() {
    const campaign = MHW.get('campaign');
    const hunters = MHW.getSessionHunters();
    const brokenParts = _combatState.monsterParts.filter(p => p.broken).map(p => p.id);
    const diceCount = MHWMonsterDB.rewardDiceCount(hunters.length, _quest.questType);

    // Tirar dado individual
    document.querySelectorAll('.die-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!btn.classList.contains('rolled')) {
          _rollDie(btn.dataset.hunter, parseInt(btn.dataset.die), brokenParts);
        }
      });
    });

    // Tirar todos
    document.querySelectorAll('.roll-all-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        _pendingRewards[btn.dataset.hunter] = [];
        _rollAll(btn.dataset.hunter, diceCount, brokenParts);
      });
    });

    // Forja
    document.querySelectorAll('.forge-add-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(`forge-input-${btn.dataset.hunter}`);
        const name = input?.value?.trim();
        if (!name) return;
        const h = MHW.getHunter(btn.dataset.hunter);
        if (!h) return;
        if (btn.dataset.type === 'weapon') {
          MHW.updateHunter(btn.dataset.hunter, { equippedWeapon: name });
        } else {
          // Armadura: el jugador elige qué slot
          // Por simplicidad preguntamos con un prompt de slot
          const slot = prompt('¿Qué pieza de armadura? (head / torso / legs)');
          if (['head','torso','legs'].includes(slot)) {
            const armour = { ...(h.armour || {}) };
            armour[slot] = name;
            MHW.updateHunter(btn.dataset.hunter, { armour });
          }
        }
        // Mostrar en lista de forjados
        const forgedList = document.getElementById(`forged-${btn.dataset.hunter}`);
        if (forgedList) {
          const entry = document.createElement('div');
          entry.className = 'forge-entry';
          entry.textContent = `${btn.dataset.type === 'weapon' ? '⚔' : '🛡'} ${name}`;
          forgedList.appendChild(entry);
        }
        input.value = '';
      });
    });

    // Continuar
    document.getElementById('hq-continue')?.addEventListener('click', () => {
      // Actualizar días de campaña
      const daysUsed = (campaign?.daysUsed || 0) + 1;
      MHW.set('campaign.daysUsed', daysUsed);

      // Registrar quest completada/fallada
      const completedQuests = [...(campaign?.questsCompleted || [])];
      if (!_failed) {
        completedQuests.push({
          monsterId: _quest.monsterId,
          type: _quest.questType,
          attempt: _quest.attempt || 0,
          completedAt: Date.now(),
        });
      }
      MHW.set('campaign.questsCompleted', completedQuests);
      MHW.set('campaign.currentQuest', null);
      MHW.set('session.phase', 'quest');
      MHWSave.saveCampaign(MHW.get('campaign'));
      MHWQuestScreen.open();
    });

    document.getElementById('hq-downtime')?.addEventListener('click', () => {
      MHWDowntimeScreen.open();
    });
  }

  function _injectStyles() {
    if (document.getElementById('hq-styles')) return;
    const s = document.createElement('style');
    s.id = 'hq-styles';
    s.textContent = `
.hq-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.hq-header { text-align:center; padding:var(--sp-lg); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.hq-result { font-family:var(--font-display); font-size:1.4rem; letter-spacing:0.1em; }
.hq-result.success { color:var(--c-accent); }
.hq-result.failed { color:var(--c-danger); }
.hq-monster { font-family:var(--font-body); font-style:italic; font-size:1rem; color:var(--c-text-muted); margin-top:4px; }
.hq-time { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-dim); margin-top:2px; }
.hq-body { display:flex; flex:1; overflow:hidden; gap:0; }
.hq-section { flex:1; overflow-y:auto; padding:var(--sp-lg); border-right:1px solid var(--c-border); }
.next-section { border-right:none; }
.hq-fail-note { font-family:var(--font-body); font-style:italic; color:var(--c-text-muted); line-height:1.7; }
.hq-reward-type { display:flex; align-items:center; gap:var(--sp-sm); margin-bottom:var(--sp-md); }
.hrt-badge { font-family:var(--font-display); font-size:0.7rem; color:var(--c-accent); border:1px solid var(--c-accent); border-radius:3px; padding:2px 8px; letter-spacing:0.08em; }
.hrt-dice { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); }
.break-rewards-banner { margin-bottom:var(--sp-md); padding:var(--sp-sm); background:var(--c-bg-card); border:1px solid #2a4a2a; border-radius:var(--radius-md); }
.broken-parts-list { display:flex; gap:var(--sp-xs); flex-wrap:wrap; margin-top:var(--sp-xs); }
.broken-badge { font-family:var(--font-ui); font-size:0.65rem; color:#7ec87a; background:#0a1a0a; border:1px solid #2a4a2a; border-radius:3px; padding:2px 6px; }
.hunters-rewards { display:flex; flex-direction:column; gap:var(--sp-md); }
.hunter-reward-block { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); padding:var(--sp-md); }
.hrb-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:var(--sp-sm); }
.hrb-name { font-family:var(--font-display); font-size:0.8rem; color:var(--c-accent); letter-spacing:0.05em; }
.hrb-dice { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); }
.dice-row { display:flex; gap:var(--sp-xs); align-items:center; flex-wrap:wrap; margin-bottom:var(--sp-sm); }
.die-btn { width:36px; height:36px; background:var(--c-bg-surface); border:1px solid var(--c-border-accent); border-radius:var(--radius-sm); cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all var(--t-fast); }
.die-btn:hover:not(.rolled) { border-color:var(--c-accent); background:var(--c-accent-glow); }
.die-btn.rolled { border-color:#2a4a2a; background:#0a1a0a; cursor:default; }
.die-val { font-family:var(--font-display); font-size:0.85rem; color:var(--c-text-primary); }
.roll-all-btn { font-family:var(--font-ui); font-size:0.62rem; padding:4px 10px; background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-sm); color:var(--c-accent); cursor:pointer; transition:all var(--t-fast); }
.roll-all-btn:hover { background:var(--c-accent); color:var(--c-bg-deep); }
.reward-results { display:flex; flex-direction:column; gap:3px; }
.rr-hint { font-family:var(--font-body); font-style:italic; font-size:0.75rem; color:var(--c-text-dim); }
.reward-entry { display:flex; align-items:center; gap:var(--sp-sm); font-family:var(--font-ui); font-size:0.72rem; padding:3px 6px; background:var(--c-bg-deep); border-radius:3px; }
.re-item { color:var(--c-text-primary); flex:1; }
.re-bonus { color:#7ec87a; }
.re-break { font-size:0.58rem; color:var(--c-text-dim); }
/* Forge */
.hunter-forge-block { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); padding:var(--sp-md); margin-bottom:var(--sp-md); }
.hfb-header { display:flex; justify-content:space-between; margin-bottom:var(--sp-sm); }
.hfb-name { font-family:var(--font-display); font-size:0.8rem; color:var(--c-accent); }
.hfb-weapon { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); }
.inventory-grid { display:grid; grid-template-columns:1fr 1fr; gap:3px; padding:var(--sp-xs) 0; }
.inv-item { display:flex; justify-content:space-between; font-family:var(--font-ui); font-size:0.62rem; padding:2px 4px; background:var(--c-bg-deep); border-radius:2px; }
.inv-name { color:var(--c-text-primary); }
.inv-qty { color:var(--c-accent); }
.forge-note { font-family:var(--font-body); font-style:italic; font-size:0.72rem; color:var(--c-text-dim); margin:var(--sp-xs) 0; }
.forge-entry-row { display:flex; gap:4px; }
.forge-input { flex:1; }
.forge-add-btn { padding:4px 8px; background:none; border:1px solid var(--c-border); border-radius:3px; color:var(--c-text-muted); font-size:0.75rem; cursor:pointer; transition:all var(--t-fast); }
.forge-add-btn:hover { border-color:var(--c-accent); color:var(--c-accent); }
.forged-list { display:flex; flex-direction:column; gap:3px; margin-top:var(--sp-xs); }
.forge-entry { font-family:var(--font-ui); font-size:0.68rem; color:var(--c-accent); padding:2px 6px; background:var(--c-bg-deep); border-radius:3px; }
/* Next section */
.hq-campaign-status { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); padding:var(--sp-md); margin-bottom:var(--sp-md); }
.hcs-label { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-dim); letter-spacing:0.1em; text-transform:uppercase; }
.hcs-val { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); }
.hq-actions { display:flex; flex-direction:column; gap:var(--sp-sm); }
.hq-btn { padding:var(--sp-sm) var(--sp-md); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); color:var(--c-text-muted); font-family:var(--font-display); font-size:0.8rem; letter-spacing:0.08em; cursor:pointer; transition:all var(--t-fast); }
.hq-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.hq-btn.primary { border-color:var(--c-accent); color:var(--c-accent); background:var(--c-accent-glow); }
.hq-btn.primary:hover { background:var(--c-accent); color:var(--c-bg-deep); }
.combat-log { max-height:200px; overflow-y:auto; display:flex; flex-direction:column; gap:2px; padding:var(--sp-xs) 0; }
.cl-entry { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); padding:2px 4px; border-left:2px solid var(--c-border); }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
