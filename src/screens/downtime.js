/* ============================================================
   DOWNTIME ACTIVITIES SCREEN
   Basecamp Astera — hasta 3 actividades por día
   ============================================================ */

const MHWDowntimeScreen = (() => {

  let _activitiesUsed = [];
  let _resourceCentreResults = {};
  let _chefElement = null;

  function open() {
    _activitiesUsed = [];
    _resourceCentreResults = {};
    _chefElement = null;
    render();
    MHWApp.showScreen('downtime');
  }

  function render() {
    const screen = document.getElementById('screen-downtime');
    if (!screen) return;
    const hunters = MHW.getSessionHunters();

    screen.innerHTML = `
      <div class="downtime-screen">
        <header class="dt-header">
          <button class="back-btn" id="dt-back">← Volver</button>
          <div class="dt-header-center">
            <div class="logo-eyebrow">Basecamp Astera</div>
            <h2>Tiempo libre</h2>
          </div>
          <div class="dt-used">
            <div class="du-label">Actividades hoy</div>
            <div class="du-pips" id="du-pips">
              ${[0,1,2].map(i => `<div class="du-pip ${i < _activitiesUsed.length ? 'used' : ''}"></div>`).join('')}
            </div>
            <div class="du-val">${_activitiesUsed.length}/3</div>
          </div>
        </header>

        <div class="dt-body">

          <!-- 1. Resource Centre -->
          <div class="dt-card ${_activitiesUsed.includes('resource') ? 'used' : ''}" id="dt-resource">
            <div class="dtc-number">1</div>
            <div class="dtc-info">
              <div class="dtc-title">Centro de Recursos</div>
              <div class="dtc-desc">Cada cazador tira 2d6 y recibe el recurso indicado.</div>
              <div class="resource-results" id="res-results">
                ${hunters.map(h => `
                  <div class="rr-hunter">
                    <span class="rrh-name">${h.name}</span>
                    <button class="rr-roll-btn" data-hunter="${h.id}"
                      ${_activitiesUsed.includes('resource') ? 'disabled' : ''}>
                      🎲 Tirar 2d6
                    </button>
                    <span class="rr-result" id="rr-${h.id}">—</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- 2. Provisions Stockpile -->
          <div class="dt-card ${_activitiesUsed.includes('provisions') ? 'used' : ''}" id="dt-provisions">
            <div class="dtc-number">2</div>
            <div class="dtc-info">
              <div class="dtc-title">Almacén de Provisiones</div>
              <div class="dtc-desc">
                Elimina 3 minerales, huesos u hides comunes de cualquier cazador
                para recibir 1 mineral, hueso, hide o poción a elección.
              </div>
              <div class="provisions-form" id="provisions-form">
                ${hunters.map(h => `
                  <div class="pf-hunter">
                    <span class="pfh-name">${h.name}</span>
                    <div class="pfh-resources">
                      ${Object.entries(h.resources || {}).length
                        ? Object.entries(h.resources || {}).map(([name, qty]) => `
                          <div class="pfr-row">
                            <label>
                              <input type="checkbox" class="prov-check" data-hunter="${h.id}" data-item="${name}">
                              ${name} ×${qty}
                            </label>
                          </div>
                        `).join('')
                        : '<span style="color:var(--c-text-dim);font-size:0.65rem">Sin recursos</span>'
                      }
                    </div>
                  </div>
                `).join('')}
                <div class="pf-receive">
                  <label class="field-label">Recibir a cambio:</label>
                  <input type="text" class="field-input" id="prov-receive" placeholder="Nombre del ítem">
                  <button class="dt-act-btn" id="btn-provisions"
                    ${_activitiesUsed.includes('provisions') ? 'disabled' : ''}>
                    Canjear (3 items → 1)
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. Meowscular Chef -->
          <div class="dt-card ${_activitiesUsed.includes('chef') ? 'used' : ''}" id="dt-chef">
            <div class="dtc-number">3</div>
            <div class="dtc-info">
              <div class="dtc-title">Chef Meowscular</div>
              <div class="dtc-desc">
                Elige un tipo elemental. Todos los cazadores ganan +1 resistencia
                a ese elemento durante la siguiente misión.
              </div>
              <div class="chef-elements">
                ${['fire','water','thunder','ice','dragon'].map(el => `
                  <button class="chef-el-btn ${_chefElement === el ? 'active' : ''}"
                    data-element="${el}"
                    ${_activitiesUsed.includes('chef') ? 'disabled' : ''}>
                    ${EL_ICONS[el]} ${EL_NAMES[el]}
                  </button>
                `).join('')}
              </div>
              <button class="dt-act-btn" id="btn-chef"
                ${_activitiesUsed.includes('chef') || !_chefElement ? 'disabled' : ''}>
                Confirmar comida
              </button>
            </div>
          </div>

          <!-- 4. Handler -->
          <div class="dt-card ${_activitiesUsed.includes('handler') ? 'used' : ''}" id="dt-handler">
            <div class="dtc-number">4</div>
            <div class="dtc-info">
              <div class="dtc-title">La Guía</div>
              <div class="dtc-desc">
                Selecciona una misión de investigación o investigación templada
                y juégala de nuevo, sin importar cuántas veces ya la hayas intentado.
              </div>
              <button class="dt-act-btn" id="btn-handler"
                ${_activitiesUsed.includes('handler') ? 'disabled' : ''}>
                Consultar a la Guía
              </button>
            </div>
          </div>

          <!-- 5. Pet the Poogie -->
          <div class="dt-card ${_activitiesUsed.includes('poogie') ? 'used' : ''} poogie-card" id="dt-poogie">
            <div class="dtc-number">5</div>
            <div class="dtc-info">
              <div class="dtc-title">Acariciar al Poogie</div>
              <div class="dtc-desc">
                Algunos creen que trae suerte. Otros creen que es un mito.
              </div>
              <button class="dt-act-btn poogie-btn" id="btn-poogie"
                ${_activitiesUsed.includes('poogie') ? 'disabled' : ''}>
                🐷 Acariciar
              </button>
              ${_activitiesUsed.includes('poogie') ? '<div class="poogie-done">¡Oink!</div>' : ''}
            </div>
          </div>

        </div>

        <div class="dt-footer">
          <button class="dt-btn-finish" id="dt-finish">
            Terminar día de tiempo libre →
          </button>
        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
  }

  const RESOURCE_TABLE = {
    2:'Carbalite Ore', 3:'Machalite Ore', 4:'Dragonite Ore', 5:'Fucium Ore',
    6:'Quality Bone', 7:'Monster Bone Small', 8:'Ancient Bone',
    9:'Dragonvein Crystal', 10:'Boulder Bone', 11:'Coral Crystal', 12:'Firecell Stone',
  };
  const EL_ICONS = { fire:'🔥', water:'💧', thunder:'⚡', ice:'❄', dragon:'🐉' };
  const EL_NAMES = { fire:'Fuego', water:'Agua', thunder:'Trueno', ice:'Hielo', dragon:'Dragón' };

  function _useActivity(id) {
    if (_activitiesUsed.includes(id) || _activitiesUsed.length >= 3) return false;
    _activitiesUsed.push(id);
    _updatePips();
    return true;
  }

  function _updatePips() {
    const pips = document.getElementById('du-pips');
    const val  = document.querySelector('.du-val');
    if (pips) pips.innerHTML = [0,1,2].map(i =>
      `<div class="du-pip ${i < _activitiesUsed.length ? 'used' : ''}"></div>`
    ).join('');
    if (val) val.textContent = `${_activitiesUsed.length}/3`;
  }

  function _bindEvents() {
    document.getElementById('dt-back')?.addEventListener('click', () => MHWApp.showScreen('hq'));
    document.getElementById('dt-finish')?.addEventListener('click', () => {
      // Gastar un día de campaña
      const campaign = MHW.get('campaign');
      const daysUsed = (campaign?.daysUsed || 0) + 1;
      MHW.set('campaign.daysUsed', daysUsed);
      MHWSave.saveCampaign(MHW.get('campaign'));
      MHWQuestScreen.open();
    });

    // Resource centre
    document.querySelectorAll('.rr-roll-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (_activitiesUsed.length >= 3 && !_activitiesUsed.includes('resource')) return;
        const d1 = Math.ceil(Math.random() * 6);
        const d2 = Math.ceil(Math.random() * 6);
        const total = d1 + d2;
        const item = RESOURCE_TABLE[total];
        const hunterId = btn.dataset.hunter;
        const resultEl = document.getElementById(`rr-${hunterId}`);
        if (resultEl) resultEl.textContent = `${d1}+${d2}=${total} → ${item}`;

        // Añadir al inventario
        const h = MHW.getHunter(hunterId);
        if (h && item) {
          const res = { ...(h.resources || {}) };
          res[item] = (res[item] || 0) + 1;
          MHW.updateHunter(hunterId, { resources: res });
          _resourceCentreResults[hunterId] = item;
        }
        btn.disabled = true;

        // Marcar actividad usada si todos han tirado
        const allRolled = [...document.querySelectorAll('.rr-roll-btn')].every(b => b.disabled);
        if (allRolled) {
          _useActivity('resource');
          document.getElementById('dt-resource')?.classList.add('used');
        }
      });
    });

    // Provisions
    document.getElementById('btn-provisions')?.addEventListener('click', () => {
      if (_activitiesUsed.length >= 3 && !_activitiesUsed.includes('provisions')) return;
      const checked = [...document.querySelectorAll('.prov-check:checked')];
      if (checked.length < 3) { alert('Selecciona al menos 3 recursos para canjear.'); return; }
      const receive = document.getElementById('prov-receive')?.value?.trim();
      if (!receive) { alert('Indica el ítem que quieres recibir.'); return; }

      // Quitar los recursos canjeados (1 de cada uno seleccionado)
      const toRemove = checked.slice(0,3);
      const affected = {};
      toRemove.forEach(c => {
        const hid = c.dataset.hunter;
        const item = c.dataset.item;
        if (!affected[hid]) affected[hid] = {};
        affected[hid][item] = (affected[hid][item] || 0) + 1;
      });
      Object.entries(affected).forEach(([hid, items]) => {
        const h = MHW.getHunter(hid);
        if (!h) return;
        const res = { ...(h.resources || {}) };
        Object.entries(items).forEach(([item, qty]) => {
          res[item] = Math.max(0, (res[item] || 0) - qty);
          if (res[item] === 0) delete res[item];
        });
        MHW.updateHunter(hid, { resources: res });
      });

      // Dar el ítem a todos los cazadores
      MHW.getSessionHunters().forEach(h => {
        const res = { ...(h.resources || {}) };
        if (receive === 'Potion') {
          MHW.updateHunter(h.id, { potions: (h.potions || 0) + 1 });
        } else {
          res[receive] = (res[receive] || 0) + 1;
          MHW.updateHunter(h.id, { resources: res });
        }
      });

      _useActivity('provisions');
      document.getElementById('dt-provisions')?.classList.add('used');
      document.getElementById('btn-provisions').disabled = true;
    });

    // Chef
    document.querySelectorAll('.chef-el-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.chef-el-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _chefElement = btn.dataset.element;
        const confirmBtn = document.getElementById('btn-chef');
        if (confirmBtn) confirmBtn.disabled = false;
      });
    });

    document.getElementById('btn-chef')?.addEventListener('click', () => {
      if (!_chefElement) return;
      // Guardar resistencia elemental en los cazadores de la sesión
      MHW.getSessionHunters().forEach(h => {
        MHW.updateHunter(h.id, { elementResistBonus: _chefElement });
      });
      _useActivity('chef');
      document.getElementById('dt-chef')?.classList.add('used');
      document.getElementById('btn-chef').disabled = true;
    });

    // Handler
    document.getElementById('btn-handler')?.addEventListener('click', () => {
      MHWModal.open({
        title: 'La Guía — Misión especial',
        content: `<p style="font-family:var(--font-body);color:var(--c-text-muted);line-height:1.6">
          Esta actividad te permite repetir una misión de investigación o investigación templada
          de cualquier monstruo ya cazado, sin importar cuántas veces la hayas intentado.
          Cuando salgas de aquí, selecciona la misión desde el Quest Board.
        </p>`,
        buttons: [
          { label: 'Entendido', action: 'ok', onClick: () => {
            _useActivity('handler');
            MHW.set('session.handlerActive', true);
            MHWQuestScreen.open();
          }},
        ],
      });
    });

    // Poogie
    document.getElementById('btn-poogie')?.addEventListener('click', () => {
      if (_activitiesUsed.length >= 3 && !_activitiesUsed.includes('poogie')) return;
      _useActivity('poogie');
      document.getElementById('dt-poogie')?.classList.add('used');
      const btn = document.getElementById('btn-poogie');
      if (btn) btn.disabled = true;
      const done = document.querySelector('.poogie-done');
      if (!done) {
        const d = document.createElement('div');
        d.className = 'poogie-done';
        d.textContent = '¡Oink! 🐷';
        btn.parentElement.appendChild(d);
      }
    });
  }

  function _injectStyles() {
    if (document.getElementById('downtime-styles')) return;
    const s = document.createElement('style');
    s.id = 'downtime-styles';
    s.textContent = `
.downtime-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.dt-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.dt-header-center { text-align:center; }
.dt-header-center h2 { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); letter-spacing:0.1em; }
.dt-used { text-align:right; }
.du-label { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-dim); letter-spacing:0.1em; text-transform:uppercase; }
.du-pips { display:flex; gap:4px; justify-content:flex-end; margin:3px 0; }
.du-pip { width:12px; height:12px; border-radius:50%; background:var(--c-border); }
.du-pip.used { background:var(--c-accent); }
.du-val { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); text-align:right; }
.dt-body { flex:1; overflow-y:auto; padding:var(--sp-lg); display:flex; flex-direction:column; gap:var(--sp-md); max-width:760px; margin:0 auto; width:100%; }
.dt-card { display:flex; gap:var(--sp-md); padding:var(--sp-md) var(--sp-lg); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-lg); transition:all var(--t-normal); }
.dt-card.used { opacity:0.5; border-color:var(--c-border); }
.dtc-number { font-family:var(--font-display); font-size:1.5rem; color:var(--c-text-dim); flex-shrink:0; width:28px; }
.dtc-info { flex:1; }
.dtc-title { font-family:var(--font-display); font-size:0.9rem; color:var(--c-accent); letter-spacing:0.08em; margin-bottom:4px; }
.dtc-desc { font-family:var(--font-body); font-size:0.85rem; color:var(--c-text-muted); line-height:1.5; margin-bottom:var(--sp-sm); }
.resource-results { display:flex; flex-direction:column; gap:var(--sp-xs); }
.rr-hunter { display:flex; align-items:center; gap:var(--sp-sm); }
.rrh-name { font-family:var(--font-ui); font-size:0.72rem; color:var(--c-text-primary); min-width:80px; }
.rr-roll-btn { padding:3px 10px; background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:3px; color:var(--c-accent); font-family:var(--font-ui); font-size:0.65rem; cursor:pointer; transition:all var(--t-fast); }
.rr-roll-btn:hover:not(:disabled) { background:var(--c-accent); color:var(--c-bg-deep); }
.rr-roll-btn:disabled { opacity:0.4; cursor:default; }
.rr-result { font-family:var(--font-ui); font-size:0.72rem; color:var(--c-text-primary); }
.pf-hunter { margin-bottom:var(--sp-xs); }
.pfh-name { font-family:var(--font-display); font-size:0.72rem; color:var(--c-accent); display:block; margin-bottom:3px; }
.pfh-resources { display:flex; flex-wrap:wrap; gap:4px; }
.pfr-row label { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); display:flex; align-items:center; gap:4px; cursor:pointer; }
.pf-receive { display:flex; align-items:center; gap:var(--sp-sm); margin-top:var(--sp-sm); flex-wrap:wrap; }
.pf-receive .field-label { font-size:0.62rem; white-space:nowrap; }
.chef-elements { display:flex; gap:var(--sp-xs); flex-wrap:wrap; margin-bottom:var(--sp-sm); }
.chef-el-btn { padding:var(--sp-xs) var(--sp-md); background:var(--c-bg-surface); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.72rem; cursor:pointer; transition:all var(--t-fast); }
.chef-el-btn:hover:not(:disabled) { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.chef-el-btn.active { border-color:var(--c-accent); color:var(--c-accent); background:var(--c-accent-glow); }
.chef-el-btn:disabled { opacity:0.4; cursor:default; }
.dt-act-btn { padding:var(--sp-xs) var(--sp-md); background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-sm); color:var(--c-accent); font-family:var(--font-ui); font-size:0.72rem; cursor:pointer; transition:all var(--t-fast); }
.dt-act-btn:hover:not(:disabled) { background:var(--c-accent); color:var(--c-bg-deep); }
.dt-act-btn:disabled { opacity:0.4; cursor:default; }
.poogie-card { position:relative; }
.poogie-btn { font-size:1rem; }
.poogie-done { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); margin-top:var(--sp-xs); }
.dt-footer { border-top:1px solid var(--c-border); padding:var(--sp-md) var(--sp-xl); display:flex; justify-content:flex-end; }
.dt-btn-finish { padding:var(--sp-sm) var(--sp-xl); background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-md); color:var(--c-accent); font-family:var(--font-display); font-size:0.85rem; letter-spacing:0.1em; cursor:pointer; transition:all var(--t-fast); }
.dt-btn-finish:hover { background:var(--c-accent); color:var(--c-bg-deep); }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
