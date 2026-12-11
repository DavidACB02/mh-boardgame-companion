/* ============================================================
   ERRATA SCREEN — Consulta de errata oficial in-game
   ============================================================ */

const MHWErrataScreen = (() => {

  let _filter = 'all';
  let _query  = '';

  function open() {
    render();
    MHWApp.showScreen('errata');
  }

  function render() {
    const screen = document.getElementById('screen-errata');
    if (!screen) return;

    const sections = [
      { key: 'all',           label: 'Todas' },
      { key: 'general',       label: 'General' },
      { key: 'ancientForest', label: 'Bosque Ancestral' },
      { key: 'wildspireWaste',label: 'Páramo Agreste' },
      { key: 'huntarsArsenal',label: "Arsenal del Cazador" },
    ];

    screen.innerHTML = `
      <div class="errata-screen">
        <header class="errata-header">
          <button class="back-btn" id="errata-back">← Volver</button>
          <div class="errata-header-center">
            <div class="logo-eyebrow">Errata oficial KS</div>
            <h2>Correcciones del juego</h2>
          </div>
          <div></div>
        </header>

        <div class="errata-controls">
          <div class="errata-filters">
            ${sections.map(s => `
              <button class="ef-btn ${_filter === s.key ? 'active' : ''}" data-filter="${s.key}">
                ${s.label}
              </button>
            `).join('')}
          </div>
          <input type="text" class="errata-search" id="errata-search"
            placeholder="Buscar por carta, arma, monstruo..."
            value="${_query}" autocomplete="off">
        </div>

        <div class="errata-body" id="errata-body">
          ${renderEntries()}
        </div>

        <div class="errata-footer">
          <span>Fuente: MHW KS Digital Errata v1 — Steamforged Games</span>
        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
  }

  function renderEntries() {
    const all = MHW_ERRATA.search ? _getAllFiltered() : [];
    if (!all.length) {
      return `<div class="errata-empty">No se encontraron correcciones para esta búsqueda.</div>`;
    }

    return all.map(entry => `
      <div class="errata-entry" data-section="${entry._section}">
        <div class="ee-set">${_sectionLabel(entry._section)}</div>
        <div class="ee-affects">${entry.affects}</div>
        <div class="ee-desc">${entry.description}</div>
      </div>
    `).join('');
  }

  function _getAllFiltered() {
    const sections = {
      general:        (MHW_ERRATA.general        || []).map(e => ({ ...e, _section: 'general' })),
      ancientForest:  (MHW_ERRATA.ancientForest   || []).map(e => ({ ...e, _section: 'ancientForest' })),
      wildspireWaste: (MHW_ERRATA.wildspireWaste  || []).map(e => ({ ...e, _section: 'wildspireWaste' })),
      huntarsArsenal: (MHW_ERRATA.huntarsArsenal  || []).map(e => ({ ...e, _section: 'huntarsArsenal' })),
    };

    let pool = [];
    if (_filter === 'all') {
      pool = Object.values(sections).flat();
    } else {
      pool = sections[_filter] || [];
    }

    if (_query.trim()) {
      const q = _query.toLowerCase();
      pool = pool.filter(e =>
        e.affects.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q)
      );
    }

    return pool;
  }

  function _sectionLabel(key) {
    return {
      general:        'General',
      ancientForest:  'Bosque Ancestral',
      wildspireWaste: 'Páramo Agreste',
      huntarsArsenal: "Arsenal del Cazador",
    }[key] || key;
  }

  function _refreshEntries() {
    const body = document.getElementById('errata-body');
    if (body) body.innerHTML = renderEntries();
  }

  function _bindEvents() {
    document.getElementById('errata-back')?.addEventListener('click', () => MHWApp.showScreen('menu'));

    document.querySelector('.errata-filters')?.addEventListener('click', e => {
      const btn = e.target.closest('.ef-btn');
      if (!btn) return;
      _filter = btn.dataset.filter;
      document.querySelectorAll('.ef-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === _filter));
      _refreshEntries();
    });

    document.getElementById('errata-search')?.addEventListener('input', e => {
      _query = e.target.value;
      _refreshEntries();
    });
  }

  function _injectStyles() {
    if (document.getElementById('errata-styles')) return;
    const s = document.createElement('style');
    s.id = 'errata-styles';
    s.textContent = `
.errata-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.errata-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.errata-header-center { text-align:center; }
.errata-header-center h2 { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); letter-spacing:0.1em; }
.errata-controls { display:flex; align-items:center; gap:var(--sp-md); padding:var(--sp-sm) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; flex-wrap:wrap; }
.errata-filters { display:flex; gap:4px; flex-wrap:wrap; }
.ef-btn { padding:var(--sp-xs) var(--sp-md); background:none; border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-muted); font-family:var(--font-ui); font-size:0.68rem; cursor:pointer; transition:all var(--t-fast); }
.ef-btn:hover { border-color:var(--c-border-accent); color:var(--c-text-primary); }
.ef-btn.active { border-color:var(--c-accent); color:var(--c-accent); background:var(--c-accent-glow); }
.errata-search { flex:1; min-width:200px; padding:var(--sp-xs) var(--sp-sm); background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-primary); font-family:var(--font-ui); font-size:0.75rem; outline:none; transition:border-color var(--t-fast); }
.errata-search:focus { border-color:var(--c-accent); }
.errata-body { flex:1; overflow-y:auto; padding:var(--sp-lg) var(--sp-xl); display:flex; flex-direction:column; gap:var(--sp-sm); max-width:800px; }
.errata-empty { font-family:var(--font-body); font-style:italic; color:var(--c-text-muted); padding:var(--sp-xl) 0; text-align:center; }
.errata-entry { padding:var(--sp-md) var(--sp-lg); background:var(--c-bg-card); border:1px solid var(--c-border); border-left:3px solid var(--c-accent); border-radius:var(--radius-md); }
.ee-set { font-family:var(--font-ui); font-size:0.55rem; color:var(--c-text-dim); letter-spacing:0.2em; text-transform:uppercase; margin-bottom:3px; }
.ee-affects { font-family:var(--font-display); font-size:0.8rem; color:var(--c-accent); letter-spacing:0.05em; margin-bottom:6px; }
.ee-desc { font-family:var(--font-body); font-size:0.85rem; color:var(--c-text-muted); line-height:1.6; }
.errata-footer { padding:var(--sp-sm) var(--sp-xl); border-top:1px solid var(--c-border); font-family:var(--font-ui); font-size:0.6rem; color:var(--c-text-dim); }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
