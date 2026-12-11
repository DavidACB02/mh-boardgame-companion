/* ============================================================
   ARENA QUEST — Modo alternativo de juego
   Equipamiento prefijado, sin fase Gathering, behaviour deck
   aleatorio (1 de 3 cartas especiales aleatoria)
   ============================================================ */

// ── Base de datos de Arena Quests (Hunters Arsenal) ──────────
const MHW_ARENA_QUESTS = {

  'great-jagras': [
    {
      id: 'gj-arena-assigned',
      monster: 'great-jagras',
      name: 'Great Jagras — Arena Asignada',
      timeLimit: 25,
      potions: { 2: 1, 3: 1, 4: 1 }, // por número de jugadores
      palicos: { 2: true, 3: false, 4: false },
      // Equipamiento prefijado por slot de jugador (1-4) y tipo de cazador disponible
      hunterSlots: [
        {
          weapon: 'Bone Shotel',       weaponClass: 'ls',
          head: 'Chainmail Headgear',  torso: 'Chainmail Vest',   legs: 'Chainmail Trousers',
        },
        {
          weapon: 'Bone Bludgeon',     weaponClass: 'ham',
          head: 'Leather Headgear',    torso: 'Leather Mail',     legs: 'Leather Trousers',
        },
        {
          weapon: 'Bone Gunlance',     weaponClass: 'gl',
          head: 'Chainmail Headgear',  torso: 'Chainmail Vest',   legs: 'Chainmail Trousers',
        },
        {
          weapon: 'Hunters Rifle',     weaponClass: 'lbg',
          head: 'Leather Headgear',    torso: 'Leather Mail',     legs: 'Leather Trousers',
        },
      ],
    },
  ],

  'tobi-kadachi': [
    {
      id: 'tk-arena-assigned',
      monster: 'tobi-kadachi',
      name: 'Tobi-Kadachi — Arena Asignada',
      timeLimit: 30,
      potions: { 2: 1, 3: 1, 4: 1 },
      palicos: { 2: true, 3: false, 4: false },
      hunterSlots: [
        { weapon: 'Bone Lance',     weaponClass: 'lance', head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Bone Horn',      weaponClass: 'hh',    head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
        { weapon: 'Bone Shotel',    weaponClass: 'ls',    head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Hunters Rifle',  weaponClass: 'lbg',   head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
      ],
    },
  ],

  'anjanath': [
    {
      id: 'anj-arena-assigned',
      monster: 'anjanath',
      name: 'Anjanath — Arena Asignada',
      timeLimit: 35,
      potions: { 2: 1, 3: 1, 4: 1 },
      palicos: { 2: true, 3: false, 4: false },
      hunterSlots: [
        { weapon: 'Bone Bludgeon',  weaponClass: 'ham', head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Iron Gunlance',  weaponClass: 'gl',  head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
        { weapon: 'Bone Lance',     weaponClass: 'lance',head: 'Chainmail Headgear',torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Bone Horn',      weaponClass: 'hh',  head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
      ],
    },
  ],

  'rathalos': [
    {
      id: 'rath-arena-assigned',
      monster: 'rathalos',
      name: 'Rathalos — Arena Asignada',
      timeLimit: 35,
      potions: { 2: 2, 3: 1, 4: 1 },
      palicos: { 2: true, 3: false, 4: false },
      hunterSlots: [
        { weapon: 'Iron Katana',    weaponClass: 'ls',  head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Chain Blitz',    weaponClass: 'hh',  head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
        { weapon: 'Iron Gunlance',  weaponClass: 'gl',  head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Iron Hammer',    weaponClass: 'ham', head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
      ],
    },
  ],

  'barroth': [
    {
      id: 'bar-arena-assigned',
      monster: 'barroth',
      name: 'Barroth — Arena Asignada',
      timeLimit: 30,
      potions: { 2: 1, 3: 1, 4: 1 },
      palicos: { 2: true, 3: false, 4: false },
      hunterSlots: [
        { weapon: 'Bone Lance',     weaponClass: 'lance', head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Bone Horn',      weaponClass: 'hh',    head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
        { weapon: 'Iron Hammer',    weaponClass: 'ham',   head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Hunters Rifle',  weaponClass: 'lbg',   head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
      ],
    },
  ],

  'diablos': [
    {
      id: 'dia-arena-assigned',
      monster: 'diablos',
      name: 'Diablos — Arena Asignada',
      timeLimit: 35,
      potions: { 2: 2, 3: 2, 4: 1 },
      palicos: { 2: true, 3: false, 4: false },
      hunterSlots: [
        { weapon: 'Iron Katana',    weaponClass: 'ls',    head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Iron Hammer',    weaponClass: 'ham',   head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
        { weapon: 'Iron Gunlance',  weaponClass: 'gl',    head: 'Chainmail Headgear', torso: 'Chainmail Vest',  legs: 'Chainmail Trousers' },
        { weapon: 'Chain Blitz',    weaponClass: 'hh',    head: 'Leather Headgear',   torso: 'Leather Mail',    legs: 'Leather Trousers' },
      ],
    },
  ],
};

// ── Pantalla de Arena Quest ───────────────────────────────────
const MHWArenaScreen = (() => {

  function open() {
    render();
    MHWApp.showScreen('arena');
  }

  function render() {
    const screen = document.getElementById('screen-arena');
    if (!screen) return;
    const monsters = Object.keys(MHW_ARENA_QUESTS);

    screen.innerHTML = `
      <div class="arena-screen">
        <header class="arena-header">
          <button class="back-btn" id="arena-back">← Volver</button>
          <div class="arena-header-center">
            <div class="logo-eyebrow">Modo alternativo</div>
            <h2>Arena Quests</h2>
            <p class="arena-subtitle">Sesión única · Sin fase de rastreo · Equipamiento prefijado</p>
          </div>
          <div></div>
        </header>

        <div class="arena-body">

          <!-- Lista de monsters para Arena -->
          <div class="arena-monster-list">
            <div class="section-label">Selecciona el monstruo</div>
            ${monsters.map(mId => {
              const monster = MHWMonsterDB.get(mId);
              if (!monster) return '';
              const quests = MHW_ARENA_QUESTS[mId] || [];
              return `
                <div class="arena-monster-row" data-monster="${mId}">
                  <div class="amr-info">
                    <div class="amr-type">${monster.type}</div>
                    <div class="amr-name">${monster.name}</div>
                    <div class="amr-count">${quests.length} arena quest${quests.length > 1 ? 's' : ''}</div>
                  </div>
                  <div class="amr-quests">
                    ${quests.map(q => `
                      <button class="arena-quest-btn" data-quest="${q.id}" data-monster="${mId}">
                        <span class="aqb-time">⏱ ${q.timeLimit}</span>
                        <span class="aqb-name">${q.name.split('—')[1]?.trim() || 'Asignada'}</span>
                      </button>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Panel de detalle -->
          <div class="arena-detail" id="arena-detail">
            <div class="arena-detail-empty">
              <div style="font-size:2rem">⚔</div>
              <div>Selecciona una Arena Quest</div>
              <div style="font-size:0.75rem;margin-top:0.5rem;color:var(--c-text-dim)">
                El equipamiento de cada cazador ya viene prefijado por la quest
              </div>
            </div>
          </div>

        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
  }

  function renderDetail(monsterId, questId) {
    const panel  = document.getElementById('arena-detail');
    const quest  = MHW_ARENA_QUESTS[monsterId]?.find(q => q.id === questId);
    const monster = MHWMonsterDB.get(monsterId);
    if (!panel || !quest || !monster) return;

    const sessionHunters = MHW.getSessionHunters();
    const count = sessionHunters.length || 2;
    const potions = quest.potions[count] ?? 1;
    const needsPalico = quest.palicos[count] ?? false;

    panel.innerHTML = `
      <div class="ad-content">
        <div class="ad-monster-name">${monster.name}</div>
        <div class="ad-quest-name">${quest.name}</div>

        <div class="ad-rules">
          <div class="section-label">Reglas especiales de Arena</div>
          <ul class="ad-rules-list">
            <li>Sin fase de rastreo — ir directamente al combate</li>
            <li>El behaviour deck: seleccionar 1 de las 3 cartas especiales <strong>aleatoriamente</strong></li>
            <li>⏱ Límite de tiempo: <strong>${quest.timeLimit} cartas</strong></li>
            <li>🧪 Pociones de grupo: <strong>${potions}</strong></li>
            ${needsPalico ? '<li>🐾 Palicos activos (≤2 jugadores)</li>' : ''}
          </ul>
        </div>

        <div class="section-label">Equipamiento prefijado</div>
        <div class="ad-slots">
          ${quest.hunterSlots.slice(0, count).map((slot, i) => {
            const h = sessionHunters[i];
            return `
              <div class="ad-slot">
                <div class="ads-header">
                  <span class="ads-player">${h ? h.name : `Cazador ${i+1}`}</span>
                  <span class="ads-weapon-class">${slot.weaponClass.toUpperCase()}</span>
                </div>
                <div class="ads-weapon">⚔ ${slot.weapon}</div>
                <div class="ads-armour">
                  <span>🛡 ${slot.head}</span>
                  <span>🛡 ${slot.torso}</span>
                  <span>🛡 ${slot.legs}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <button class="arena-start-btn" id="arena-start"
          data-monster="${monsterId}" data-quest="${questId}">
          ⚔ Comenzar Arena Quest
        </button>
      </div>
    `;

    document.getElementById('arena-start')?.addEventListener('click', () => {
      _startArenaQuest(monsterId, questId);
    });
  }

  function _startArenaQuest(monsterId, questId) {
    const quest   = MHW_ARENA_QUESTS[monsterId]?.find(q => q.id === questId);
    const monster = MHWMonsterDB.get(monsterId);
    if (!quest || !monster) return;

    const sessionHunters = MHW.getSessionHunters();
    const count = sessionHunters.length || 2;
    const needsPalico = quest.palicos[count] ?? false;

    // Aplicar equipamiento prefijado a los cazadores de la sesión
    sessionHunters.forEach((h, i) => {
      const slot = quest.hunterSlots[i];
      if (!slot) return;
      MHW.updateHunter(h.id, {
        equippedWeapon: slot.weapon,
        weaponClass:    slot.weaponClass,
        armour: { head: slot.head, torso: slot.torso, legs: slot.legs },
        potions: quest.potions[count] ?? 1,
        currentHp: h.maxHp ?? 14,
        staminaUsed: 0,
        palicoUsedThisQuest: false,
      });
    });

    // Construir active quest en modo arena (sin gathering)
    const activeQuest = {
      monsterId,
      questType: 'arena',
      timeLimit: quest.timeLimit,
      scoutflyRange: [0, 0],
      startPoint: 1,
      attempt: 0,
      tracksGathered: 0,
      // En arena el behaviour card es ALEATORIO (1 de 3 cartas especiales)
      behaviourCard: Math.ceil(Math.random() * 3),
      phase: 'hunting',
      isArena: true,
      startedAt: Date.now(),
    };

    MHW.set('campaign', {
      id: `arena-${Date.now()}`,
      mode: 'arena',
      campaignDays: 1,
      daysUsed: 0,
      questsCompleted: [],
      currentQuest: activeQuest,
      hunterIds: sessionHunters.map(h => h.id),
    });
    MHW.set('session.questActive', activeQuest);
    MHW.set('session.phase', 'hunting');

    MHWTheme.applyTheme(monster.theme);
    MHWSave.saveCampaign(MHW.get('campaign'));

    // Palico si corresponde
    if (needsPalico) {
      MHWPalicoSelection.open(() => {
        MHWHuntingScreen.open(activeQuest);
      });
    } else {
      MHWHuntingScreen.open(activeQuest);
    }
  }

  function _bindEvents() {
    document.getElementById('arena-back')?.addEventListener('click', () => MHWApp.showScreen('menu'));

    document.querySelector('.arena-body')?.addEventListener('click', e => {
      const btn = e.target.closest('.arena-quest-btn');
      if (btn) {
        document.querySelectorAll('.arena-quest-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderDetail(btn.dataset.monster, btn.dataset.quest);
      }
    });
  }

  function _injectStyles() {
    if (document.getElementById('arena-styles')) return;
    const s = document.createElement('style');
    s.id = 'arena-styles';
    s.textContent = `
.arena-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.arena-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.arena-header-center { text-align:center; }
.arena-header-center h2 { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); letter-spacing:0.1em; }
.arena-subtitle { font-family:var(--font-body); font-style:italic; font-size:0.78rem; color:var(--c-text-muted); margin-top:3px; }
.arena-body { display:flex; flex:1; overflow:hidden; }
.arena-monster-list { width:320px; overflow-y:auto; padding:var(--sp-md); border-right:1px solid var(--c-border); display:flex; flex-direction:column; gap:var(--sp-sm); }
.arena-monster-row { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); padding:var(--sp-sm) var(--sp-md); }
.amr-type { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); text-transform:uppercase; letter-spacing:0.15em; }
.amr-name { font-family:var(--font-display); font-size:0.85rem; color:var(--c-text-primary); margin:2px 0; }
.amr-count { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-muted); margin-bottom:var(--sp-xs); }
.amr-quests { display:flex; flex-direction:column; gap:3px; }
.arena-quest-btn { width:100%; display:flex; align-items:center; gap:var(--sp-sm); padding:var(--sp-xs) var(--sp-sm); background:none; border:1px solid var(--c-border); border-radius:var(--radius-sm); cursor:pointer; text-align:left; transition:all var(--t-fast); }
.arena-quest-btn:hover, .arena-quest-btn.active { border-color:var(--c-accent); background:var(--c-accent-glow); }
.aqb-time { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-dim); }
.aqb-name { font-family:var(--font-display); font-size:0.72rem; color:var(--c-text-primary); letter-spacing:0.05em; }
.arena-detail { flex:1; overflow-y:auto; padding:var(--sp-xl); }
.arena-detail-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; gap:var(--sp-sm); color:var(--c-text-muted); font-family:var(--font-body); font-style:italic; }
.ad-content { max-width:560px; }
.ad-monster-name { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-dim); letter-spacing:0.2em; text-transform:uppercase; }
.ad-quest-name { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); letter-spacing:0.08em; margin:4px 0 var(--sp-md); }
.ad-rules-list { list-style:none; display:flex; flex-direction:column; gap:4px; }
.ad-rules-list li { font-family:var(--font-body); font-size:0.85rem; color:var(--c-text-muted); line-height:1.5; padding-left:1rem; position:relative; }
.ad-rules-list li::before { content:'→'; position:absolute; left:0; color:var(--c-text-dim); }
.ad-slots { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-sm); margin-bottom:var(--sp-lg); }
.ad-slot { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); padding:var(--sp-sm) var(--sp-md); }
.ads-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; }
.ads-player { font-family:var(--font-display); font-size:0.75rem; color:var(--c-accent); }
.ads-weapon-class { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); background:var(--c-bg-deep); padding:1px 5px; border-radius:2px; }
.ads-weapon { font-family:var(--font-ui); font-size:0.72rem; color:var(--c-text-primary); margin-bottom:4px; }
.ads-armour { display:flex; flex-direction:column; gap:2px; }
.ads-armour span { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); }
.arena-start-btn { width:100%; padding:var(--sp-md); background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-md); color:var(--c-accent); font-family:var(--font-display); font-size:0.9rem; letter-spacing:0.1em; cursor:pointer; transition:all var(--t-fast); }
.arena-start-btn:hover { background:var(--c-accent); color:var(--c-bg-deep); }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
