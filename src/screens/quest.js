/* ============================================================
   QUEST SELECTION SCREEN
   ============================================================ */

const MHWQuestScreen = (() => {

  function render() {
    const screen = document.getElementById('screen-quest');
    if (!screen) return;

    const campaign = MHW.get('campaign');
    const completed = campaign?.questsCompleted || [];
    const daysUsed  = campaign?.daysUsed || 0;
    const daysTotal = campaign?.campaignDays || 25;
    const daysLeft  = daysTotal - daysUsed;

    // Determinar qué monstruos están disponibles
    const available = _getAvailableMonsters(completed);

    screen.innerHTML = `
      <div class="quest-screen">
        <header class="quest-header">
          <button class="back-btn" id="quest-back">← Basecamp</button>
          <div class="quest-header-center">
            <div class="logo-eyebrow">Selección de misión</div>
            <h2>Quest Board</h2>
          </div>
          <div class="campaign-timer">
            <div class="ct-label">Días restantes</div>
            <div class="ct-value ${daysLeft <= 5 ? 'ct-danger' : ''}">${daysLeft}</div>
            <div class="ct-bar">
              <div class="ct-fill" style="width:${(daysLeft/daysTotal)*100}%"></div>
            </div>
          </div>
        </header>

        <div class="quest-body">

          <!-- Lista de monstruos -->
          <div class="monster-grid" id="monster-grid">
            ${available.map(m => renderMonsterCard(m, completed)).join('')}
          </div>

          <!-- Panel de quest detail -->
          <div class="quest-detail-panel" id="quest-detail">
            <div class="quest-detail-empty">
              <div style="font-size:2rem;margin-bottom:0.5rem">🔍</div>
              <div>Selecciona un monstruo para ver sus misiones disponibles</div>
            </div>
          </div>

        </div>

        <!-- Downtime Activities -->
        <div class="downtime-bar">
          <span class="dt-label">¿Gastar un día en el basecamp?</span>
          <button class="dt-btn" id="btn-downtime">Actividades de tiempo libre</button>
        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
  }

  function renderMonsterCard(monster, completed) {
    const assignedDone = completed.some(q => q.monsterId === monster.id && q.type === 'assigned');
    const investigationsAttempted = completed.filter(q => q.monsterId === monster.id && q.type !== 'assigned').length;
    const isLocked = !assignedDone && monster.id !== _getFirstMonster();

    return `
      <div class="monster-card ${isLocked ? 'locked' : ''}" data-monster="${monster.id}">
        <div class="mc-type">${monster.type}</div>
        <div class="mc-name">${monster.name}</div>
        <div class="mc-biome">
          <span class="mc-biome-dot" style="background:${BIOME_COLORS[monster.biome]}"></span>
          ${BIOME_NAMES[monster.biome]}
        </div>
        <div class="mc-quests">
          <div class="mc-quest-pip ${assignedDone ? 'done' : 'available'}" title="Assigned Quest">★</div>
          ${[0,1,2,3].map(i => {
            const done = completed.some(q => q.monsterId === monster.id && q.type === 'investigation' && q.attempt === i);
            return `<div class="mc-quest-pip ${i < investigationsAttempted ? (done ? 'done' : 'failed') : 'locked'}" title="Investigation ${i+1}">◆</div>`;
          }).join('')}
        </div>
        ${isLocked ? '<div class="mc-lock">🔒</div>' : ''}
      </div>
    `;
  }

  function renderQuestDetail(monsterId) {
    const panel = document.getElementById('quest-detail');
    const monster = MHWMonsterDB.get(monsterId);
    const campaign = MHW.get('campaign');
    const completed = campaign?.questsCompleted || [];

    const assignedDone = completed.some(q => q.monsterId === monsterId && q.type === 'assigned');
    const investigationsAttempted = completed.filter(q => q.monsterId === monsterId && q.type !== 'assigned').length;

    const questTypes = [
      {
        key: 'assigned',
        label: 'Misión Asignada',
        icon: '★',
        data: monster.quests.assigned,
        available: !assignedDone,
        done: assignedDone,
      },
      {
        key: 'investigation',
        label: 'Investigación',
        icon: '◆',
        data: monster.quests.investigation?.[investigationsAttempted],
        available: assignedDone && investigationsAttempted < 4,
        done: false,
      },
      {
        key: 'temperedInvestigation',
        label: 'Inv. Templada',
        icon: '◈',
        data: monster.quests.temperedInvestigation?.[0],
        available: assignedDone && investigationsAttempted < 4,
        done: false,
      },
    ];

    panel.innerHTML = `
      <div class="qd-header">
        <div class="qd-monster-type">${monster.type}</div>
        <h3 class="qd-monster-name">${monster.name}</h3>
        <div class="qd-special-rule">${monster.specialRule}</div>
      </div>

      <div class="qd-physiology">
        <div class="qd-section-label">Fisiología</div>
        <div class="qd-hp">❤ HP Base: <strong>${monster.baseHp}</strong></div>
        <div class="qd-resistances">
          ${renderElementResist(monster.elementalRes)}
        </div>
        <div class="qd-parts">
          ${monster.parts.map(p => `
            <div class="qd-part">
              <span class="qp-name">${p.name}</span>
              <span class="qp-armour">🛡 ${p.armour}</span>
              <span class="qp-break">⚔ ${p.breakValue}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="qd-quests">
        <div class="qd-section-label">Misiones disponibles</div>
        ${questTypes.map(qt => `
          <div class="qd-quest-entry ${!qt.available ? 'disabled' : ''} ${qt.done ? 'done' : ''}">
            <div class="qde-icon">${qt.icon}</div>
            <div class="qde-info">
              <div class="qde-name">${qt.label}</div>
              ${qt.data ? `
                <div class="qde-details">
                  ⏱ ${qt.data.timeLimit} cartas · 🔍 Scoutfly ${qt.data.scoutflyRange[0]}-${qt.data.scoutflyRange[1]}
                </div>
              ` : '<div class="qde-details">No disponible</div>'}
            </div>
            ${qt.done
              ? '<div class="qde-status done">Completada</div>'
              : qt.available && qt.data
                ? `<button class="qde-start-btn" data-monster="${monsterId}" data-type="${qt.key}">Cazar →</button>`
                : '<div class="qde-status locked">Bloqueada</div>'
            }
          </div>
        `).join('')}
      </div>
    `;

    // Botones de inicio
    panel.querySelectorAll('.qde-start-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        startQuest(btn.dataset.monster, btn.dataset.type);
      });
    });
  }

  function renderElementResist(res) {
    const ELEMENTS = [
      { key:'fire',    icon:'🔥', label:'Fuego' },
      { key:'water',   icon:'💧', label:'Agua' },
      { key:'thunder', icon:'⚡', label:'Trueno' },
      { key:'ice',     icon:'❄', label:'Hielo' },
      { key:'dragon',  icon:'🐉', label:'Dragón' },
    ];
    return `<div class="elem-row">${ELEMENTS.map(e => {
      const v = res[e.key] ?? 0;
      const cls = v > 0 ? 'resist' : v < 0 ? 'weak' : 'neutral';
      return `<span class="elem-pip ${cls}" title="${e.label}">${e.icon}${v > 0 ? '+'+v : v < 0 ? v : ''}</span>`;
    }).join('')}</div>`;
  }

  function startQuest(monsterId, questType) {
    const monster = MHWMonsterDB.get(monsterId);
    const campaign = MHW.get('campaign');
    const completed = campaign?.questsCompleted || [];
    const investigationsAttempted = completed.filter(q => q.monsterId === monsterId && q.type !== 'assigned').length;

    const questData = questType === 'assigned'
      ? monster.quests.assigned
      : questType === 'investigation'
        ? monster.quests.investigation?.[investigationsAttempted]
        : monster.quests.temperedInvestigation?.[0];

    if (!questData) return;

    // Construir estado de la quest activa
    const activeQuest = {
      monsterId,
      questType,
      timeLimit: questData.timeLimit,
      scoutflyRange: questData.scoutflyRange,
      startPoint: questData.startPoint,
      attempt: investigationsAttempted,
      tracksGathered: 0,
      phase: 'gathering',
      startedAt: Date.now(),
    };

    MHW.set('campaign.currentQuest', activeQuest);
    MHW.set('session.questActive', activeQuest);
    MHW.set('session.phase', 'gathering');

    // Aplicar tema del bioma del monstruo
    MHWTheme.applyTheme(monster.theme);

    // Guardar
    MHWSave.saveCampaign(MHW.get('campaign'));

    // Navegar a gathering
    MHWGatheringScreen.open(activeQuest);
  }

  function _getFirstMonster() {
    // El primer monstruo depende del set principal de la campaña
    const theme = MHW.get('session.biome') || 'ancient-forest';
    return theme === 'wildspire-waste' ? 'barroth' : 'great-jagras';
  }

  function _getAvailableMonsters(completed) {
    const all = MHWMonsterDB.all();
    const firstId = _getFirstMonster();
    const firstDone = completed.some(q => q.monsterId === firstId && q.type === 'assigned');

    return all.map(m => ({
      ...m,
      unlocked: m.id === firstId || firstDone,
    }));
  }

  function _bindEvents() {
    document.getElementById('quest-back')?.addEventListener('click', () => MHWApp.showScreen('menu'));
    document.getElementById('btn-downtime')?.addEventListener('click', () => MHWDowntimeScreen.open());

    document.getElementById('monster-grid')?.addEventListener('click', e => {
      const card = e.target.closest('.monster-card:not(.locked)');
      if (!card) return;
      document.querySelectorAll('.monster-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      renderQuestDetail(card.dataset.monster);
    });
  }

  function open() {
    render();
    MHWApp.showScreen('quest');
  }

  const BIOME_COLORS = {
    'ancient-forest':  '#7ec87a',
    'wildspire-waste': '#e8943a',
    'iceborne':        '#60c4e8',
  };
  const BIOME_NAMES = {
    'ancient-forest':  'Bosque Ancestral',
    'wildspire-waste': 'Páramo Agreste',
    'iceborne':        'Iceborne',
  };

  function _injectStyles() {
    if (document.getElementById('quest-styles')) return;
    const s = document.createElement('style');
    s.id = 'quest-styles';
    s.textContent = `
.quest-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.quest-header {
  display:flex; align-items:center; justify-content:space-between;
  padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border);
  flex-shrink:0;
}
.quest-header-center { text-align:center; }
.quest-header-center h2 { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); letter-spacing:0.1em; }
.campaign-timer { text-align:right; }
.ct-label { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-dim); letter-spacing:0.15em; text-transform:uppercase; }
.ct-value { font-family:var(--font-display); font-size:1.5rem; color:var(--c-accent); line-height:1; }
.ct-value.ct-danger { color:var(--c-danger); }
.ct-bar { width:80px; height:3px; background:var(--c-border); border-radius:2px; margin-top:3px; overflow:hidden; }
.ct-fill { height:100%; background:var(--c-accent); border-radius:2px; transition:width 0.3s; }
.quest-body { display:flex; flex:1; overflow:hidden; }
.monster-grid {
  flex:0 0 320px; overflow-y:auto; padding:var(--sp-md);
  display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-xs);
  align-content:start;
}
.monster-card {
  position:relative; padding:var(--sp-sm);
  background:var(--c-bg-card); border:1px solid var(--c-border);
  border-radius:var(--radius-md); cursor:pointer; transition:all var(--t-fast);
}
.monster-card:hover:not(.locked) { border-color:var(--c-border-accent); background:var(--c-bg-surface); }
.monster-card.selected { border-color:var(--c-accent); background:var(--c-bg-surface); }
.monster-card.locked { opacity:0.4; cursor:default; }
.mc-type { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); text-transform:uppercase; letter-spacing:0.1em; }
.mc-name { font-family:var(--font-display); font-size:0.8rem; color:var(--c-text-primary); margin:2px 0; }
.mc-biome { display:flex; align-items:center; gap:4px; font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-muted); }
.mc-biome-dot { width:6px; height:6px; border-radius:50%; }
.mc-quests { display:flex; gap:3px; margin-top:5px; }
.mc-quest-pip { font-size:0.55rem; }
.mc-quest-pip.done { color:var(--c-accent); }
.mc-quest-pip.available { color:var(--c-text-muted); }
.mc-quest-pip.failed { color:var(--c-danger); }
.mc-quest-pip.locked { color:var(--c-text-dim); }
.mc-lock { position:absolute; top:6px; right:6px; font-size:0.75rem; opacity:0.5; }
.quest-detail-panel { flex:1; overflow-y:auto; padding:var(--sp-lg); border-left:1px solid var(--c-border); }
.quest-detail-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:var(--c-text-muted); font-family:var(--font-body); font-style:italic; }
.qd-header { margin-bottom:var(--sp-lg); }
.qd-monster-type { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-dim); letter-spacing:0.2em; text-transform:uppercase; }
.qd-monster-name { font-family:var(--font-display); font-size:1.4rem; color:var(--c-accent); letter-spacing:0.08em; margin:4px 0; }
.qd-special-rule { font-family:var(--font-body); font-style:italic; font-size:0.85rem; color:var(--c-text-muted); line-height:1.5; }
.qd-section-label { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-dim); letter-spacing:0.2em; text-transform:uppercase; margin:var(--sp-md) 0 var(--sp-xs); border-bottom:1px solid var(--c-border); padding-bottom:4px; }
.qd-hp { font-family:var(--font-ui); font-size:0.8rem; color:var(--c-text-muted); margin-bottom:var(--sp-xs); }
.qd-hp strong { color:var(--c-text-primary); }
.elem-row { display:flex; gap:var(--sp-xs); flex-wrap:wrap; }
.elem-pip { font-size:0.7rem; padding:2px 6px; border-radius:var(--radius-sm); border:1px solid var(--c-border); }
.elem-pip.resist { border-color:#4a8a4a; color:#7ec87a; }
.elem-pip.weak { border-color:#8a2a2a; color:#c86060; }
.elem-pip.neutral { color:var(--c-text-dim); }
.qd-parts { display:flex; flex-direction:column; gap:4px; margin-top:var(--sp-xs); }
.qd-part { display:flex; gap:var(--sp-sm); align-items:center; font-family:var(--font-ui); font-size:0.72rem; padding:4px 8px; background:var(--c-bg-card); border-radius:var(--radius-sm); }
.qp-name { flex:1; color:var(--c-text-primary); }
.qp-armour, .qp-break { color:var(--c-text-muted); font-size:0.65rem; }
.qd-quests { display:flex; flex-direction:column; gap:var(--sp-xs); }
.qd-quest-entry { display:flex; align-items:center; gap:var(--sp-md); padding:var(--sp-sm) var(--sp-md); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); }
.qd-quest-entry.disabled { opacity:0.4; }
.qd-quest-entry.done { border-color:#2a4a2a; }
.qde-icon { font-size:1rem; color:var(--c-accent); width:20px; text-align:center; }
.qde-info { flex:1; }
.qde-name { font-family:var(--font-display); font-size:0.78rem; color:var(--c-text-primary); letter-spacing:0.05em; }
.qde-details { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); margin-top:2px; }
.qde-status { font-family:var(--font-ui); font-size:0.62rem; }
.qde-status.done { color:var(--c-accent); }
.qde-status.locked { color:var(--c-text-dim); }
.qde-start-btn { padding:var(--sp-xs) var(--sp-md); background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-sm); color:var(--c-accent); font-family:var(--font-display); font-size:0.7rem; letter-spacing:0.08em; cursor:pointer; transition:all var(--t-fast); }
.qde-start-btn:hover { background:var(--c-accent); color:var(--c-bg-deep); }
.downtime-bar { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-sm) var(--sp-xl); border-top:1px solid var(--c-border); background:var(--c-bg-surface); }
.dt-label { font-family:var(--font-ui); font-size:0.68rem; color:var(--c-text-muted); }
.dt-btn { padding:var(--sp-xs) var(--sp-md); background:none; border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.68rem; cursor:pointer; transition:all var(--t-fast); }
.dt-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
    `;
    document.head.appendChild(s);
  }

  return { open, render };
})();
