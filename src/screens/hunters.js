/* ============================================================
   HUNTERS SCREEN — Gestión completa de cazadores
   ============================================================ */

const MHWHuntersScreen = (() => {

  // Nota: HUNTER_CLASSES y SET_LABELS están centralizados en data/hunter-classes.js

  // Estado local de la pantalla
  let _editingId = null;

  // ── Renderizar pantalla completa ──────────────────────────
  function render() {
    const screen = document.getElementById('screen-hunters');
    const hunters = MHW.getHunters();
    const sessionIds = MHW.get('session.hunterIds') || [];

    screen.innerHTML = `
      <div class="hunters-screen">

        <header class="hunters-header">
          <button class="back-btn" id="hunters-back">← Volver</button>
          <div class="hunters-header-title">
            <div class="logo-eyebrow">Gremio de Cazadores</div>
            <h2>Gestión de Cazadores</h2>
          </div>
          <button class="btn-create-hunter" id="btn-create">+ Nuevo cazador</button>
        </header>

        <div class="hunters-body">

          <!-- Lista de cazadores registrados -->
          <section class="hunters-list-section">
            <div class="section-label">Cazadores registrados (${hunters.length})</div>
            <div class="hunters-list" id="hunters-list">
              ${hunters.length === 0
                ? `<div class="hunters-empty">
                    <p>No hay cazadores registrados.</p>
                    <p>Crea el primero para comenzar.</p>
                  </div>`
                : hunters.map(h => renderHunterCard(h, sessionIds.includes(h.id))).join('')
              }
            </div>
          </section>

          <!-- Sesión activa -->
          <section class="session-section">
            <div class="section-label">Sesión actual (${sessionIds.length}/4)</div>
            <div class="session-hint">Selecciona los cazadores que participan hoy</div>
            <div class="session-slots" id="session-slots">
              ${renderSessionSlots(sessionIds)}
            </div>
            <div class="session-info">
              ${sessionIds.length === 1 ? '<span class="session-note">1 jugador: se activan 2 Palicos automáticamente</span>' : ''}
              ${sessionIds.length === 2 ? '<span class="session-note">2 jugadores: se activan Palicos automáticamente</span>' : ''}
            </div>
          </section>

        </div>

        <!-- Editor (se monta aquí en el lateral, SIEMPRE fuera del flujo) -->
        <div class="editor-backdrop" id="editor-backdrop" style="display:none;position:absolute;inset:0;z-index:40;"></div>
        <div class="hunter-editor-panel" id="editor-panel" style="display:none;position:absolute;right:0;top:0;bottom:0;z-index:50;"></div>

      </div>
    `;

    // Estilos inline de la pantalla (adjuntos una vez)
    injectStyles();
    bindEvents();
  }

  function renderHunterCard(h, inSession) {
    const cls = HUNTER_CLASSES.find(c => c.id === h.weaponClass) || {};
    const hpPct = Math.round(((h.currentHp ?? h.maxHp ?? 14) / (h.maxHp ?? 14)) * 100);
    const armourNames = [h.armour?.head, h.armour?.torso, h.armour?.legs].filter(Boolean);
    const setBonus = armourNames.length === 3 && new Set(armourNames.map(a => a.split(' ')[0])).size === 1;

    return `
      <div class="hunter-card ${inSession ? 'in-session' : ''}" data-id="${h.id}">
        <div class="hc-avatar">
          ${cls.bg
            ? `<img src="assets/hunter-portraits/${cls.bg}.jpg" alt="${cls.name}" class="hc-avatar-img">`
            : `<div class="hc-avatar-fallback">${cls.icon || '🗡'}</div>`
          }
        </div>
        <div class="hc-info">
          <div class="hc-name">${h.name} <span class="hc-slug">#${h.slug || '?'}</span></div>
          <div class="hc-class">${cls.name || 'Desconocido'} · ${SET_LABELS[h.set] || h.set || ''}</div>
          <div class="hc-equip">
            <span class="hc-weapon-badge">${h.equippedWeapon || 'Arma inicial'}</span>
            ${setBonus ? '<span class="hc-set-bonus">Set Bonus</span>' : ''}
          </div>
        </div>
        <div class="hc-stats">
          <div class="hc-hp">
            <div class="hc-hp-bar">
              <div class="hc-hp-fill" style="width:${hpPct}%"></div>
            </div>
            <span class="hc-hp-val">${h.currentHp ?? h.maxHp ?? 14}</span>
          </div>
          <div class="hc-stamina-mini">
            ${Array.from({length: 5}, (_, i) =>
              `<div class="stamina-pip ${i < (h.staminaUsed || 0) ? 'used' : ''}"></div>`
            ).join('')}
          </div>
        </div>
        <div class="hc-actions">
          <button class="hc-btn session-toggle ${inSession ? 'active' : ''}"
            data-action="toggle-session" data-id="${h.id}"
            title="${inSession ? 'Quitar de la sesión' : 'Añadir a la sesión'}">
            ${inSession ? '✓ En sesión' : '+ Sesión'}
          </button>
          <button class="hc-btn edit-btn" data-action="edit" data-id="${h.id}" title="Editar">✏</button>
          <button class="hc-btn delete-btn" data-action="delete" data-id="${h.id}" title="Eliminar">✕</button>
        </div>
      </div>
    `;
  }

  function renderSessionSlots(sessionIds) {
    const slots = Array.from({ length: 4 }, (_, i) => {
      const id = sessionIds[i];
      const h = id ? MHW.getHunter(id) : null;
      const cls = h ? HUNTER_CLASSES.find(c => c.id === h.weaponClass) : null;
      return `
        <div class="session-slot ${h ? 'filled' : 'empty'}">
          ${h
            ? `<span class="ss-icon">${cls?.icon || '🗡'}</span>
               <span class="ss-name">${h.name}</span>
               <button class="ss-remove" data-action="remove-session" data-id="${h.id}">✕</button>`
            : `<span class="ss-empty">Vacío</span>`
          }
        </div>
      `;
    }).join('');
    return slots;
  }

  // ── Editor de cazador ─────────────────────────────────────
  function openEditor(id = null) {
    _editingId = id;
    const h = id ? MHW.getHunter(id) : null;
    const panel = document.getElementById('editor-panel');
    const backdrop = document.getElementById('editor-backdrop');
    if (backdrop) { backdrop.style.display = 'block'; backdrop.classList.add('visible'); }
    if (!panel) return;
    panel.style.display = 'flex';

    const grouped = HUNTER_CLASSES.reduce((acc, cls) => {
      (acc[cls.set] = acc[cls.set] || []).push(cls);
      return acc;
    }, {});

    const currentCls = h ? HUNTER_CLASSES.find(c => c.id === h.weaponClass) : null;

    panel.innerHTML = `
      <div class="editor-bg-layer" id="editor-bg-layer" style="${currentCls ? `background-image:url('assets/weapon-backgrounds/${currentCls.bg}.jpg')` : ''}"></div>

      <div class="editor-header">
        <h3>${h ? 'Editar cazador' : 'Nuevo cazador'}</h3>
        <button class="editor-close" id="editor-close">✕</button>
      </div>

      <div class="editor-columns">

        <!-- Columna izquierda: formulario -->
        <div class="editor-col editor-col-form">

          <div class="field-group">
            <label class="field-label">Nombre del cazador</label>
            <input type="text" class="field-input" id="ed-name"
              value="${h?.name || ''}" placeholder="Nombre del cazador" maxlength="24" autocomplete="off">
          </div>

          <div class="field-group">
            <label class="field-label">Nombre del Palico</label>
            <input type="text" class="field-input" id="ed-palico"
              value="${h?.palicoName || ''}" placeholder="Nombre del Palico" maxlength="24" autocomplete="off">
          </div>

          <div class="field-group">
            <label class="field-label">Tipo de arma</label>
            <div class="weapon-grid" id="weapon-grid">
              ${Object.entries(grouped).map(([set, classes]) => `
                <div class="weapon-group-label">${SET_LABELS[set]}</div>
                ${classes.map(cls => `
                  <button type="button" class="weapon-opt ${h?.weaponClass === cls.id ? 'selected' : ''}"
                    data-weapon="${cls.id}" title="${cls.name}">
                    <span class="wo-icon">${cls.icon}</span>
                    <span class="wo-name">${cls.name}</span>
                  </button>
                `).join('')}
              `).join('')}
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">Arma equipada</label>
            <input type="text" class="field-input" id="ed-weapon"
              value="${h?.equippedWeapon || 'Arma inicial'}" placeholder="Nombre del arma">
          </div>

          <div class="field-group">
            <label class="field-label">Armadura</label>
            <div class="armour-inputs">
              <div class="armour-slot">
                <span class="armour-slot-label">Cabeza</span>
                <input type="text" class="field-input armour-input" id="ed-arm-head"
                  value="${h?.armour?.head || ''}" placeholder="Pieza de cabeza">
              </div>
              <div class="armour-slot">
                <span class="armour-slot-label">Torso</span>
                <input type="text" class="field-input armour-input" id="ed-arm-torso"
                  value="${h?.armour?.torso || ''}" placeholder="Pieza de torso">
              </div>
              <div class="armour-slot">
                <span class="armour-slot-label">Piernas</span>
                <input type="text" class="field-input armour-input" id="ed-arm-legs"
                  value="${h?.armour?.legs || ''}" placeholder="Pieza de piernas">
              </div>
            </div>
            <div class="set-bonus-indicator" id="set-bonus-indicator" hidden>
              ★ Set Bonus activo
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">Vida actual / Vida máxima</label>
            <div class="hp-inputs">
              <input type="number" class="field-input hp-input" id="ed-hp-cur"
                value="${h?.currentHp ?? h?.maxHp ?? 14}" min="0" max="30">
              <span class="hp-sep">/</span>
              <input type="number" class="field-input hp-input" id="ed-hp-max"
                value="${h?.maxHp ?? 14}" min="1" max="30">
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">Pociones</label>
            <div class="potions-row" id="potions-row">
              ${Array.from({length:6}, (_, i) =>
                `<button type="button" class="potion-btn ${i < (h?.potions ?? 3) ? 'active' : ''}"
                  data-idx="${i}">🧪</button>`
              ).join('')}
            </div>
          </div>

        </div>

        <!-- Columna derecha: zona de arte despejada -->
        <div class="editor-col editor-col-art">
          <div class="art-weapon-name" id="art-weapon-name">${currentCls ? currentCls.name : ''}</div>
          <div class="art-weapon-tag" id="art-weapon-tag">${currentCls ? SET_LABELS[currentCls.set] : 'Selecciona un arma'}</div>
        </div>

      </div>

      <div class="editor-footer">
        <button class="editor-btn" id="editor-cancel">Cancelar</button>
        <button class="editor-btn primary" id="editor-save">
          ${h ? 'Guardar cambios' : 'Crear cazador'}
        </button>
      </div>
    `;

    // Detectar set bonus en tiempo real
    const armourInputs = panel.querySelectorAll('.armour-input');
    armourInputs.forEach(inp => inp.addEventListener('input', checkSetBonus));

    // Selección de arma
    panel.querySelectorAll('.weapon-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        panel.querySelectorAll('.weapon-opt').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        // Actualizar HP máximo según clase
        const cls = HUNTER_CLASSES.find(c => c.id === btn.dataset.weapon);
        if (cls) {
          const maxInput = panel.querySelector('#ed-hp-max');
          const curInput = panel.querySelector('#ed-hp-cur');
          if (maxInput && !_editingId) {
            maxInput.value = cls.maxHp;
            curInput.value = cls.maxHp;
          }
          // Cambiar fondo temático del arma con fade
          const bgLayer = document.getElementById('editor-bg-layer');
          if (bgLayer && cls.bg) {
            bgLayer.style.opacity = '0';
            setTimeout(() => {
              bgLayer.style.backgroundImage = `url('assets/weapon-backgrounds/${cls.bg}.jpg')`;
              bgLayer.style.opacity = '1';
            }, 200);
          }
          // Actualizar etiqueta de arma en la columna de arte
          const artName = document.getElementById('art-weapon-name');
          const artTag  = document.getElementById('art-weapon-tag');
          if (artName) artName.textContent = cls.name;
          if (artTag)  artTag.textContent  = SET_LABELS[cls.set];
        }
      });
    });

    // Pociones toggle
    panel.querySelectorAll('.potion-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx);
        const btns = [...panel.querySelectorAll('.potion-btn')];
        const activeCount = btns.filter(b => b.classList.contains('active')).length;
        // Lógica: click en el siguiente vacío activa, click en el último activo desactiva
        btns.forEach((b, i) => b.classList.toggle('active', i <= idx));
      });
    });

    document.getElementById('editor-close')?.addEventListener('click', closeEditor);
    document.getElementById('editor-cancel')?.addEventListener('click', closeEditor);
    document.getElementById('editor-save')?.addEventListener('click', saveHunter);

    checkSetBonus();
  }

  function checkSetBonus() {
    const head  = document.getElementById('ed-arm-head')?.value?.trim() || '';
    const torso = document.getElementById('ed-arm-torso')?.value?.trim() || '';
    const legs  = document.getElementById('ed-arm-legs')?.value?.trim() || '';
    const indicator = document.getElementById('set-bonus-indicator');
    if (!indicator) return;
    // Set bonus si los tres primeros tokens del nombre coinciden
    const prefix = name => name.split(' ')[0].toLowerCase();
    const hasBonus = head && torso && legs && prefix(head) === prefix(torso) && prefix(torso) === prefix(legs);
    indicator.hidden = !hasBonus;
  }

  function saveHunter() {
    const name = document.getElementById('ed-name')?.value?.trim();
    if (!name) {
      document.getElementById('ed-name')?.focus();
      return;
    }

    const weaponClass = document.querySelector('.weapon-opt.selected')?.dataset.weapon || null;
    const palicoName  = document.getElementById('ed-palico')?.value?.trim() || '';
    const equippedWeapon = document.getElementById('ed-weapon')?.value?.trim() || 'Arma inicial';
    const head  = document.getElementById('ed-arm-head')?.value?.trim()  || '';
    const torso = document.getElementById('ed-arm-torso')?.value?.trim() || '';
    const legs  = document.getElementById('ed-arm-legs')?.value?.trim()  || '';
    const currentHp = parseInt(document.getElementById('ed-hp-cur')?.value) || 14;
    const maxHp     = parseInt(document.getElementById('ed-hp-max')?.value) || 14;
    const potions   = [...document.querySelectorAll('.potion-btn.active')].length;

    const cls = HUNTER_CLASSES.find(c => c.id === weaponClass);

    const data = {
      name,
      palicoName,
      weaponClass,
      set: cls?.set || 'ancient-forest',
      equippedWeapon,
      armour: { head, torso, legs },
      currentHp: Math.min(currentHp, maxHp),
      maxHp,
      potions,
      staminaUsed: 0,
      // Inventario inicial vacío
      resources: {},
      inventory: [],
      questsUnlocked: [],
    };

    if (_editingId) {
      MHW.updateHunter(_editingId, data);
    } else {
      MHW.addHunter(data);
    }

    MHWSave.save('app-state', {
      hunters: MHW.getHunters(),
      campaign: MHW.get('campaign'),
      ui: MHW.get('ui'),
    });

    closeEditor();
    render();
  }

  function closeEditor() {
    const panel = document.getElementById('editor-panel');
    const backdrop = document.getElementById('editor-backdrop');
    if (panel) panel.style.display = 'none';
    if (backdrop) { backdrop.style.display = 'none'; backdrop.classList.remove('visible'); }
    _editingId = null;
  }

  // ── Eventos ───────────────────────────────────────────────
  function bindEvents() {
    document.getElementById('hunters-back')?.addEventListener('click', () => {
      MHWApp.showScreen('menu');
    });

    document.getElementById('btn-create')?.addEventListener('click', () => {
      openEditor(null);
    });

    document.getElementById('editor-backdrop')?.addEventListener('click', closeEditor);

    document.getElementById('hunters-list')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;

      if (action === 'edit') { openEditor(id); return; }

      if (action === 'delete') {
        MHWModal.confirm({
          title: 'Eliminar cazador',
          message: `¿Eliminar a <strong>${MHW.getHunter(id)?.name}</strong> permanentemente? Esta acción no se puede deshacer.`,
          danger: true,
          onConfirm: () => {
            MHW.removeHunter(id);
            MHWSave.save('app-state', {
              hunters: MHW.getHunters(),
              campaign: MHW.get('campaign'),
              ui: MHW.get('ui'),
            });
            render();
          },
        });
        return;
      }

      if (action === 'toggle-session') {
        const ids = [...(MHW.get('session.hunterIds') || [])];
        const idx = ids.indexOf(id);
        if (idx >= 0) {
          ids.splice(idx, 1);
        } else {
          if (ids.length >= 4) return; // máximo 4
          ids.push(id);
        }
        MHW.setSessionHunters(ids);
        render();
        return;
      }
    });

    document.getElementById('session-slots')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-action="remove-session"]');
      if (!btn) return;
      const ids = (MHW.get('session.hunterIds') || []).filter(id => id !== btn.dataset.id);
      MHW.setSessionHunters(ids);
      render();
    });
  }

  // ── API ───────────────────────────────────────────────────
  function open() {
    render();
    MHWApp.showScreen('hunters');
  }

  // ── Inyección de estilos ──────────────────────────────────
  function injectStyles() {
    if (document.getElementById('hunters-styles')) return;
    const s = document.createElement('style');
    s.id = 'hunters-styles';
    s.textContent = `
.hunters-screen {
  display:flex; flex-direction:column; height:100%;
  background:var(--c-bg-deep); color:var(--c-text-primary);
  position:relative;
  overflow:hidden;
}
.hunters-header {
  display:flex; align-items:center; justify-content:space-between;
  padding:var(--sp-md) var(--sp-xl);
  border-bottom:1px solid var(--c-border);
  z-index:10; flex-shrink:0;
}
.hunters-header-title { text-align:center; }
.hunters-header-title h2 {
  font-family:var(--font-display); font-size:1.2rem;
  letter-spacing:0.1em; color:var(--c-accent);
}
.back-btn {
  background:none; color:var(--c-text-muted);
  font-family:var(--font-ui); font-size:0.75rem;
  border:1px solid var(--c-border); border-radius:var(--radius-md);
  padding:var(--sp-xs) var(--sp-sm);
  transition:all var(--t-fast);
}
.back-btn:hover { color:var(--c-text-primary); border-color:var(--c-border-accent); }
.btn-create-hunter {
  background:var(--c-accent-glow); border:1px solid var(--c-accent);
  clip-path: polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px);
  color:var(--c-accent);
  font-family:var(--font-display); font-size:0.75rem;
  letter-spacing:0.08em; padding:var(--sp-xs) var(--sp-md);
  transition:all var(--t-fast);
}
.btn-create-hunter:hover { background:var(--c-accent); color:var(--c-bg-deep); }

.hunters-body {
  display:flex; gap:var(--sp-lg); flex:1; overflow:hidden;
  padding:var(--sp-lg) var(--sp-xl);
}

.hunters-list-section { flex:1; display:flex; flex-direction:column; gap:var(--sp-sm); overflow:hidden; }
.hunters-list { flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:var(--sp-xs); }
.hunters-empty { color:var(--c-text-muted); font-family:var(--font-body); font-style:italic; padding:var(--sp-lg); text-align:center; }

.hunter-card {
  position:relative;
  display:flex; align-items:center; gap:var(--sp-md);
  padding:var(--sp-sm) var(--sp-md);
  background:
    linear-gradient(135deg, rgba(255,255,255,0.02) 0%, transparent 45%),
    var(--c-bg-card);
  border:1px solid var(--c-border);
  clip-path: polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px);
  transition:all var(--t-fast);
}
.hunter-card.in-session { border-color:var(--c-accent); background:linear-gradient(135deg, rgba(255,255,255,0.03) 0%, transparent 45%), var(--c-bg-surface); }
.hc-avatar {
  width:48px; height:48px; flex-shrink:0;
  border-radius:50%; overflow:hidden;
  border:2px solid var(--c-accent);
  box-shadow:0 0 0 2px var(--c-bg-deep), 0 2px 6px rgba(0,0,0,0.5);
}
.hc-avatar-img { width:100%; height:100%; object-fit:cover; display:block; }
.hc-avatar-fallback { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:1.3rem; background:var(--c-bg-card); }
.hc-info { flex:1; min-width:0; }
.hc-name { font-family:var(--font-display); font-size:0.85rem; color:var(--c-text-primary); letter-spacing:0.05em; }
.hc-slug { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-dim); font-weight:normal; letter-spacing:0; }
.hc-class { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); margin-top:2px; }
.hc-equip { display:flex; gap:4px; margin-top:3px; align-items:center; flex-wrap:wrap; }
.hc-weapon-badge {
  font-family:var(--font-ui); font-size:0.58rem;
  background:var(--c-bg-deep); border:1px solid var(--c-border);
  border-radius:1px; padding:1px 5px; color:var(--c-text-muted);
}
.hc-set-bonus {
  display:inline-flex; align-items:center;
  font-family:var(--font-ui); font-size:0.56rem; font-weight:600;
  background:var(--c-wax); padding:2px 8px 2px 8px; color:#e8d8c8;
  position:relative; margin-left:3px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.1), 0 1px 2px rgba(0,0,0,0.4);
}
.hc-set-bonus::before {
  content:''; position:absolute; left:-3px; top:50%;
  transform:translateY(-50%) rotate(45deg);
  width:6px; height:6px; background:var(--c-wax);
}
.hc-stats { display:flex; flex-direction:column; gap:4px; align-items:flex-end; }
.hc-hp { display:flex; align-items:center; gap:4px; }
.hc-hp-bar { width:50px; height:4px; background:var(--c-border); border-radius:1px; overflow:hidden; }
.hc-hp-fill { height:100%; background:var(--c-accent); border-radius:1px; }
.hc-hp-val { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); min-width:16px; text-align:right; }
.hc-stamina-mini { display:flex; gap:2px; }
.stamina-pip { width:7px; height:7px; border-radius:0; background:var(--c-border); }
.stamina-pip.used { background:var(--c-accent); }
.hc-actions { display:flex; flex-direction:column; gap:3px; }
.hc-btn {
  background:none; border:1px solid var(--c-border);
  border-radius:0; color:var(--c-text-muted);
  font-size:0.62rem; padding:2px 6px;
  transition:all var(--t-fast); white-space:nowrap;
}
.hc-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.hc-btn.session-toggle.active { border-color:var(--c-accent); color:var(--c-accent); }
.hc-btn.delete-btn:hover { border-color:var(--c-danger); color:var(--c-danger); }

/* Session section */
.session-section { flex:0 0 220px; display:flex; flex-direction:column; gap:var(--sp-sm); }
.session-hint { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-dim); }
.session-slots { display:flex; flex-direction:column; gap:var(--sp-xs); }
.session-slot {
  display:flex; align-items:center; gap:var(--sp-sm);
  padding:var(--sp-sm) var(--sp-md);
  border:1px solid var(--c-border); border-radius:var(--radius-md);
  font-family:var(--font-ui); font-size:0.75rem;
  background:var(--c-bg-card);
}
.session-slot.filled { border-color:var(--c-border-accent); }
.ss-icon { font-size:1rem; }
.ss-name { flex:1; color:var(--c-text-primary); }
.ss-empty { color:var(--c-text-dim); font-style:italic; }
.ss-remove { background:none; color:var(--c-text-dim); font-size:0.7rem; border:none; transition:color var(--t-fast); }
.ss-remove:hover { color:var(--c-danger); }
.session-info { min-height:20px; }
.session-note { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-accent); }

/* Editor panel */
.editor-backdrop {
  position:absolute; inset:0; z-index:40;
  background:rgba(0,0,0,0.5);
  opacity:0; pointer-events:none;
  transition:opacity 200ms ease;
}
.editor-backdrop.visible { opacity:1; pointer-events:all; }
.hunter-editor-panel {
  position:absolute; right:0; top:0; bottom:0; width:760px;
  max-width:94%;
  background: var(--c-bg-surface);
  border-left:1px solid var(--c-accent);
  display:flex; flex-direction:column; z-index:50;
  box-shadow:-16px 0 40px rgba(0,0,0,0.6);
  animation: slide-in-right 200ms ease forwards;
  overflow:hidden;
}
.editor-bg-layer {
  position:absolute; inset:0; z-index:0;
  background-size:cover; background-position:center 30%;
  opacity:1; transition:opacity 200ms ease;
}
/* Overlay: oscurece fuerte la mitad izquierda (donde va el texto),
   deja la mitad derecha despejada para apreciar el arte completo */
.editor-bg-layer::after {
  content:'';
  position:absolute; inset:0;
  background:
    linear-gradient(180deg, var(--c-bg-surface) 0%, rgba(21,16,10,0.4) 14%, transparent 30%),
    linear-gradient(90deg, var(--c-bg-surface) 0%, rgba(21,16,10,0.88) 32%, rgba(21,16,10,0.55) 48%, transparent 58%),
    linear-gradient(0deg, var(--c-bg-surface) 0%, rgba(21,16,10,0.5) 10%, transparent 26%);
}
.editor-header, .editor-columns, .editor-footer {
  position:relative; z-index:1;
}
@keyframes slide-in-right {
  from { transform:translateX(380px); }
  to   { transform:translateX(0); }
}
.editor-header {
  display:flex; align-items:center; justify-content:space-between;
  padding:var(--sp-md) var(--sp-lg); border-bottom:1px solid var(--c-border-accent);
}
.editor-header::before {
  content:'◆◆◆';
  position:absolute; bottom:-1px; left:50%; transform:translateX(-50%);
  font-size:0.4rem; color:var(--c-accent); letter-spacing:4px;
  background:var(--c-bg-surface); padding:0 6px;
}
.editor-header h3 {
  font-family:var(--font-display); font-size:0.95rem; color:var(--c-accent-bright);
  letter-spacing:0.1em; text-shadow:0 1px 0 rgba(0,0,0,0.6);
}
.editor-close { background:none; color:var(--c-text-muted); font-size:0.85rem; transition:color var(--t-fast); }
.editor-close:hover { color:var(--c-text-primary); }

/* ── Layout de dos columnas ────────────────────────────── */
.editor-columns {
  flex:1; display:flex; overflow:hidden;
}
.editor-col { display:flex; flex-direction:column; }
.editor-col-form {
  flex:0 0 60%;
  overflow-y:auto;
  padding:var(--sp-md) var(--sp-lg);
  gap:var(--sp-md);
  display:flex; flex-direction:column;
}
.editor-col-art {
  flex:1;
  position:relative;
  display:flex; flex-direction:column;
  justify-content:flex-end;
  padding:var(--sp-lg);
  min-width:0;
}
.art-weapon-name {
  font-family:var(--font-display); font-weight:700; font-size:1.5rem;
  color:#fff; letter-spacing:0.04em;
  text-shadow:0 2px 0 rgba(0,0,0,0.7), 0 0 24px rgba(0,0,0,0.6);
  line-height:1.1;
}
.art-weapon-tag {
  font-family:var(--font-ui); font-size:0.68rem; letter-spacing:0.18em; text-transform:uppercase;
  color:var(--c-accent-bright);
  text-shadow:0 1px 3px rgba(0,0,0,0.8);
  margin-top:4px;
}

.field-group { display:flex; flex-direction:column; gap:var(--sp-xs); }
.field-label {
  font-family:var(--font-ui); font-size:0.6rem; color:var(--c-accent);
  letter-spacing:0.16em; text-transform:uppercase; opacity:0.8;
}
.field-input {
  background:var(--c-bg-card); border:1px solid var(--c-border);
  border-radius:0; color:var(--c-text-primary);
  font-family:var(--font-ui); font-size:0.8rem;
  padding:var(--sp-xs) var(--sp-sm); transition:border-color var(--t-fast);
  outline:none;
}
.field-input:focus { border-color:var(--c-accent); box-shadow:0 0 0 1px var(--c-accent-glow); }
.weapon-grid { display:flex; flex-direction:column; gap:4px; }
.weapon-group-label { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); letter-spacing:0.15em; text-transform:uppercase; margin-top:var(--sp-xs); }
.weapon-opt {
  display:flex; align-items:center; gap:var(--sp-sm);
  padding:var(--sp-xs) var(--sp-sm);
  background:var(--c-bg-card); border:1px solid var(--c-border);
  border-radius:0; color:var(--c-text-muted);
  font-family:var(--font-ui); font-size:0.72rem; cursor:pointer;
  transition:all var(--t-fast); text-align:left;
}
.weapon-opt:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.weapon-opt.selected { border-color:var(--c-accent); color:var(--c-accent-bright); background:var(--c-accent-glow); }
.wo-icon { font-size:0.9rem; }
.armour-inputs { display:flex; flex-direction:column; gap:4px; }
.armour-slot { display:flex; align-items:center; gap:var(--sp-sm); }
.armour-slot-label { font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-dim); width:52px; flex-shrink:0; }
.armour-input { flex:1; }
.set-bonus-indicator {
  display:inline-flex; align-items:center; width:fit-content;
  font-family:var(--font-ui); font-size:0.62rem; font-weight:600; color:#e8d8c8;
  padding:4px 10px 4px 12px; margin-top:6px; position:relative;
  background:var(--c-wax);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.1), 0 1px 3px rgba(0,0,0,0.5);
}
.set-bonus-indicator::before {
  content:''; position:absolute; left:-4px; top:50%;
  transform:translateY(-50%) rotate(45deg);
  width:8px; height:8px; background:var(--c-wax);
}
.hp-inputs { display:flex; align-items:center; gap:var(--sp-sm); }
.hp-input { width:64px; text-align:center; }
.hp-sep { color:var(--c-text-dim); }
.potions-row { display:flex; gap:var(--sp-xs); }
.potion-btn {
  font-size:1.1rem; background:none;
  border:1px solid var(--c-border); border-radius:0;
  padding:3px 6px; cursor:pointer; transition:all var(--t-fast); opacity:0.3;
}
.potion-btn.active { opacity:1; border-color:var(--c-accent); }

.editor-footer {
  display:flex; gap:var(--sp-sm); justify-content:flex-end;
  padding:var(--sp-md) var(--sp-lg); border-top:1px solid var(--c-border-accent);
  background:var(--c-bg-surface);
}
.editor-btn {
  padding:var(--sp-xs) var(--sp-md);
  font-family:var(--font-display); font-size:0.72rem; letter-spacing:0.08em;
  background:var(--c-bg-card); border:1px solid var(--c-border);
  clip-path: polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px);
  color:var(--c-text-muted); cursor:pointer; transition:all var(--t-fast);
}
.editor-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.editor-btn.primary { border-color:var(--c-accent); color:var(--c-accent-bright); background:var(--c-accent-glow); }
.editor-btn.primary:hover { background:var(--c-accent); color:var(--c-bg-deep); }
    `;
    document.head.appendChild(s);
  }

  return { open, openEditor, render };
})();
