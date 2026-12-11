/* ============================================================
   GATHERING PHASE SCREEN
   Rastreo, aventura del quest book, Scoutfly Level,
   construcción del behaviour deck
   ============================================================ */

const MHWGatheringScreen = (() => {

  let _quest = null;
  let _tracks = 0;      // pares track/blank recogidos de cara arriba
  let _trackPool = [];  // pool de tokens (true=track, false=blank)

  function open(quest) {
    _quest = quest;
    _tracks = 0;
    _buildTrackPool();
    render();
    MHWApp.showScreen('gathering');
    // Música de exploración según bioma
    const monster = MHWMonsterDB.get(quest.monsterId);
    MHWMusic.playExplore(monster?.theme || 'ancient-forest');
  }

  // Pool de 10 tokens (6 tracks + 4 blanks), mezclados
  function _buildTrackPool() {
    _trackPool = [...Array(6).fill(true), ...Array(4).fill(false)];
    for (let i = _trackPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [_trackPool[i], _trackPool[j]] = [_trackPool[j], _trackPool[i]];
    }
  }

  function render() {
    const screen = document.getElementById('screen-gathering');
    if (!screen) return;
    const monster = MHWMonsterDB.get(_quest.monsterId);
    const q = _quest;

    screen.innerHTML = `
      <div class="gathering-screen">

        <!-- Header -->
        <header class="gathering-header">
          <div class="gh-monster">
            <div class="gh-quest-type">${_questTypeLabel(q.questType)}</div>
            <h2 class="gh-monster-name">${monster.name}</h2>
          </div>
          <div class="gh-time">
            <div class="gh-time-label">Límite de tiempo</div>
            <div class="gh-time-value">${q.timeLimit} cartas</div>
          </div>
          <div class="gh-scoutfly">
            <div class="gh-sf-label">🔍 Scoutfly</div>
            <div class="gh-sf-range">${q.scoutflyRange[0]}–${q.scoutflyRange[1]}</div>
          </div>
        </header>

        <div class="gathering-body">

          <!-- Columna izquierda: aventura -->
          <div class="gathering-adventure">
            <div class="section-label">Aventura — Punto de partida ${q.startPoint}</div>
            <div class="adventure-hint">
              Lee el quest book en voz alta comenzando por la entrada
              <strong>${_getStartEntry(q)}</strong>
              (${_questTypeLabel(q.questType)} Starting Point).
              <br><br>
              A medida que progreses, registra aquí los tracks que recogéis.
            </div>

            <!-- Registro de recursos y pociones recogidos en la aventura -->
            <div class="gathered-resources" id="gathered-resources">
              <div class="section-label" style="margin-top:var(--sp-md)">Recursos recogidos en la aventura</div>
              <div class="resource-entry-row">
                <input type="text" class="field-input res-input" id="res-name" placeholder="Nombre del recurso" autocomplete="off">
                <input type="number" class="field-input res-qty" id="res-qty" value="1" min="1" max="10">
                <button class="res-add-btn" id="res-add">+ Añadir</button>
              </div>
              <div class="resource-list" id="resource-list"></div>
            </div>

            <!-- Pociones comunes -->
            <div style="margin-top:var(--sp-md)">
              <div class="section-label">Pociones comunes del grupo</div>
              <div class="potion-counter">
                <button class="potion-ctrl" id="pot-minus">−</button>
                <div class="potion-display" id="potion-count">0</div>
                <button class="potion-ctrl" id="pot-plus">+</button>
                <span class="potion-label">pociones disponibles</span>
              </div>
            </div>
          </div>

          <!-- Columna central: track tokens -->
          <div class="gathering-tracks">
            <div class="section-label">Track Tokens</div>
            <div class="track-hint">Pulsa para revelar un token del pool (cara abajo)</div>

            <div class="track-pool-visual" id="track-pool">
              ${_trackPool.map((_, i) =>
                `<div class="track-token facedown" data-idx="${i}">?</div>`
              ).join('')}
            </div>

            <div class="track-counter">
              <div class="tc-value" id="track-count">${_tracks}</div>
              <div class="tc-label">tracks recogidos</div>
            </div>

            <!-- Scoutfly calculator -->
            <div class="scoutfly-calc" id="scoutfly-calc">
              <div class="sf-title">Nivel Scoutfly al encontrar al monstruo</div>
              <div class="sf-score-row">
                <div class="sf-score" id="sf-score">—</div>
                <div class="sf-label">puntuación</div>
              </div>
              <div class="sf-result" id="sf-result" hidden>
                <div class="sf-card-label">Behaviour card que entra al mazo:</div>
                <div class="sf-card-num" id="sf-card">—</div>
                <div class="sf-card-hint" id="sf-card-hint"></div>
              </div>
            </div>
          </div>

          <!-- Columna derecha: preparación para caza -->
          <div class="gathering-prep">
            <div class="section-label">Preparación para la caza</div>

            <!-- Checklist de preparación -->
            <div class="prep-checklist">
              ${[
                'Localizar los 13 behaviour cards del monstruo',
                'Retirar las 3 cartas con símbolo especial',
                'Determinar behaviour card según Scoutfly Level',
                'Añadir la carta al mazo de 10 y barajar (11 total)',
                'Devolver las otras 2 cartas a la caja',
                'Devolver track tokens al suministro',
                'Establecer el health dial del monstruo',
                'Preparar el tablero según el minimapa de la quest',
                'Colocar tokens de terreno (Bush/Rock/Pond)',
                'Colocar las miniaturas en sus nodos iniciales',
                'Barajar el attack deck — robar 5 cartas',
                'Poner el hunter token boca arriba',
              ].map((step, i) => `
                <label class="prep-step">
                  <input type="checkbox" class="prep-check" data-step="${i}">
                  <span>${step}</span>
                </label>
              `).join('')}
            </div>

            <button class="start-hunt-btn" id="start-hunt" disabled>
              🏹 Comenzar la caza
            </button>
          </div>

        </div>
      </div>
    `;

    _injectStyles();
    _bindEvents();
  }

  function _getStartEntry(quest) {
    if (quest.questType === 'assigned') return quest.startPoint;
    return quest.startPoint + quest.attempt;
  }

  function _questTypeLabel(type) {
    return {
      assigned: 'Misión Asignada',
      investigation: 'Investigación',
      temperedInvestigation: 'Inv. Templada',
    }[type] || type;
  }

  function _revealToken(idx) {
    const isTrack = _trackPool[idx];
    const token = document.querySelector(`.track-token[data-idx="${idx}"]`);
    if (!token || !token.classList.contains('facedown')) return;

    token.classList.remove('facedown');
    token.classList.add(isTrack ? 'track' : 'blank');
    token.textContent = isTrack ? '🐾' : '✕';

    if (isTrack) {
      _tracks++;
      document.getElementById('track-count').textContent = _tracks;
    }

    _updateScoutfly();
  }

  function _updateScoutfly() {
    // Solo calcular si ya se han revelado todos o se pulsa "localizar monstruo"
    const revealed = document.querySelectorAll('.track-token:not(.facedown)').length;
    const sfScore = document.getElementById('sf-score');
    const sfResult = document.getElementById('sf-result');
    const sfCard = document.getElementById('sf-card');
    const sfHint = document.getElementById('sf-card-hint');

    sfScore.textContent = _tracks;

    if (revealed === _trackPool.length || _tracks >= _quest.scoutflyRange[1]) {
      const cardNum = MHWMonsterDB.getBehaviourCard(
        _quest.monsterId, _tracks, _quest.questType
      );
      sfResult.hidden = false;
      sfCard.textContent = `Carta de comportamiento #${cardNum}`;
      sfHint.textContent = _tracks < _quest.scoutflyRange[0]
        ? '⚠ Pocos tracks — el monstruo comenzará con ventaja'
        : _tracks >= _quest.scoutflyRange[1]
          ? '✓ Máximo Scoutfly — la carta más favorable entra al mazo'
          : '✓ Scoutfly normal';
    }
  }

  function _bindEvents() {
    // Revelar tokens
    document.getElementById('track-pool')?.addEventListener('click', e => {
      const token = e.target.closest('.track-token.facedown');
      if (token) _revealToken(parseInt(token.dataset.idx));
    });

    // Añadir recurso
    const addRes = () => {
      const name = document.getElementById('res-name')?.value?.trim();
      const qty  = parseInt(document.getElementById('res-qty')?.value) || 1;
      if (!name) return;
      _addResourceToAll(name, qty);
      document.getElementById('res-name').value = '';
      document.getElementById('res-qty').value = '1';
      renderResourceList();
    };
    document.getElementById('res-add')?.addEventListener('click', addRes);
    document.getElementById('res-name')?.addEventListener('keydown', e => { if (e.key === 'Enter') addRes(); });

    // Pociones
    let potions = 0;
    const potEl = document.getElementById('potion-count');
    document.getElementById('pot-plus')?.addEventListener('click', () => { potions++; potEl.textContent = potions; });
    document.getElementById('pot-minus')?.addEventListener('click', () => { if (potions > 0) { potions--; potEl.textContent = potions; } });

    // Checklist → habilitar botón cuando todo marcado
    document.querySelector('.prep-checklist')?.addEventListener('change', () => {
      const checks = document.querySelectorAll('.prep-check');
      const allDone = [...checks].every(c => c.checked);
      document.getElementById('start-hunt').disabled = !allDone;
    });

    // Empezar caza
    document.getElementById('start-hunt')?.addEventListener('click', () => {
      // Guardar tracks y scoutfly en la quest
      const updatedQuest = {
        ..._quest,
        tracksGathered: _tracks,
        behaviourCard: MHWMonsterDB.getBehaviourCard(_quest.monsterId, _tracks, _quest.questType),
        phase: 'hunting',
      };
      MHW.set('campaign.currentQuest', updatedQuest);
      MHW.set('session.phase', 'hunting');
      MHWSave.saveCampaign(MHW.get('campaign'));
      MHWHuntingScreen.open(updatedQuest);
    });
  }

  // Añadir recurso al inventario de todos los cazadores de la sesión
  const _sessionResources = {};
  function _addResourceToAll(name, qty) {
    _sessionResources[name] = (_sessionResources[name] || 0) + qty;
    // También actualizar cazadores de la sesión
    MHW.getSessionHunters().forEach(h => {
      const res = { ...(h.resources || {}) };
      res[name] = (res[name] || 0) + qty;
      MHW.updateHunter(h.id, { resources: res });
    });
  }

  function renderResourceList() {
    const list = document.getElementById('resource-list');
    if (!list) return;
    list.innerHTML = Object.entries(_sessionResources)
      .map(([name, qty]) => `
        <div class="res-row">
          <span class="res-row-name">${name}</span>
          <span class="res-row-qty">×${qty}</span>
        </div>
      `).join('') || '<div style="color:var(--c-text-dim);font-size:0.7rem;font-style:italic">Sin recursos aún</div>';
  }

  function _injectStyles() {
    if (document.getElementById('gathering-styles')) return;
    const s = document.createElement('style');
    s.id = 'gathering-styles';
    s.textContent = `
.gathering-screen { display:flex; flex-direction:column; height:100%; background:var(--c-bg-deep); }
.gathering-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-md) var(--sp-xl); border-bottom:1px solid var(--c-border); flex-shrink:0; }
.gh-quest-type { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-dim); letter-spacing:0.2em; text-transform:uppercase; }
.gh-monster-name { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); letter-spacing:0.08em; }
.gh-time-label, .gh-sf-label { font-family:var(--font-ui); font-size:0.58rem; color:var(--c-text-dim); letter-spacing:0.15em; text-transform:uppercase; }
.gh-time-value, .gh-sf-range { font-family:var(--font-display); font-size:1rem; color:var(--c-text-primary); }
.gathering-body { display:flex; flex:1; overflow:hidden; gap:0; }
.gathering-adventure, .gathering-tracks, .gathering-prep {
  flex:1; overflow-y:auto; padding:var(--sp-lg);
  border-right:1px solid var(--c-border);
}
.gathering-prep { border-right:none; }
.adventure-hint { font-family:var(--font-body); font-size:0.9rem; color:var(--c-text-muted); line-height:1.7; }
.resource-entry-row { display:flex; gap:var(--sp-xs); margin-bottom:var(--sp-xs); }
.res-input { flex:1; }
.res-qty { width:56px; text-align:center; }
.res-add-btn { padding:var(--sp-xs) var(--sp-sm); background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-sm); color:var(--c-accent); font-family:var(--font-ui); font-size:0.7rem; cursor:pointer; white-space:nowrap; transition:all var(--t-fast); }
.res-add-btn:hover { background:var(--c-accent); color:var(--c-bg-deep); }
.resource-list { display:flex; flex-direction:column; gap:3px; }
.res-row { display:flex; justify-content:space-between; font-family:var(--font-ui); font-size:0.72rem; padding:3px 8px; background:var(--c-bg-card); border-radius:var(--radius-sm); }
.res-row-name { color:var(--c-text-primary); }
.res-row-qty { color:var(--c-accent); }
.potion-counter { display:flex; align-items:center; gap:var(--sp-sm); margin-top:var(--sp-xs); }
.potion-ctrl { width:28px; height:28px; background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-sm); color:var(--c-text-primary); font-size:1rem; cursor:pointer; transition:all var(--t-fast); }
.potion-ctrl:hover { border-color:var(--c-accent); }
.potion-display { font-family:var(--font-display); font-size:1.2rem; color:var(--c-accent); min-width:24px; text-align:center; }
.potion-label { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); }
.track-hint { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); margin-bottom:var(--sp-md); }
.track-pool-visual { display:grid; grid-template-columns:repeat(5,1fr); gap:var(--sp-xs); margin-bottom:var(--sp-md); }
.track-token { display:flex; align-items:center; justify-content:center; aspect-ratio:1; background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); font-size:1.2rem; cursor:pointer; transition:all var(--t-fast); user-select:none; }
.track-token.facedown:hover { border-color:var(--c-accent); background:var(--c-bg-surface); }
.track-token.track { background:#1a3a1a; border-color:#4a8a4a; cursor:default; }
.track-token.blank { background:var(--c-bg-deep); border-color:var(--c-border); color:var(--c-text-dim); cursor:default; }
.track-counter { text-align:center; margin-bottom:var(--sp-md); }
.tc-value { font-family:var(--font-display); font-size:2.5rem; color:var(--c-accent); line-height:1; }
.tc-label { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); }
.scoutfly-calc { background:var(--c-bg-card); border:1px solid var(--c-border); border-radius:var(--radius-md); padding:var(--sp-md); }
.sf-title { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); margin-bottom:var(--sp-sm); }
.sf-score-row { display:flex; align-items:baseline; gap:var(--sp-xs); }
.sf-score { font-family:var(--font-display); font-size:2rem; color:var(--c-accent); }
.sf-label { font-family:var(--font-ui); font-size:0.65rem; color:var(--c-text-muted); }
.sf-result { margin-top:var(--sp-sm); padding-top:var(--sp-sm); border-top:1px solid var(--c-border); }
.sf-card-label { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); }
.sf-card-num { font-family:var(--font-display); font-size:0.9rem; color:var(--c-accent); margin:3px 0; }
.sf-card-hint { font-family:var(--font-ui); font-size:0.62rem; color:var(--c-text-muted); }
.prep-checklist { display:flex; flex-direction:column; gap:var(--sp-xs); margin-bottom:var(--sp-lg); }
.prep-step { display:flex; align-items:flex-start; gap:var(--sp-sm); cursor:pointer; font-family:var(--font-ui); font-size:0.72rem; color:var(--c-text-muted); line-height:1.4; }
.prep-step:has(input:checked) { color:var(--c-text-dim); text-decoration:line-through; }
.prep-check { width:14px; height:14px; margin-top:1px; flex-shrink:0; accent-color:var(--c-accent); }
.start-hunt-btn { width:100%; padding:var(--sp-md); background:var(--c-accent-glow); border:1px solid var(--c-accent); border-radius:var(--radius-md); color:var(--c-accent); font-family:var(--font-display); font-size:0.9rem; letter-spacing:0.1em; cursor:pointer; transition:all var(--t-fast); }
.start-hunt-btn:hover:not(:disabled) { background:var(--c-accent); color:var(--c-bg-deep); }
.start-hunt-btn:disabled { opacity:0.35; cursor:not-allowed; }
    `;
    document.head.appendChild(s);
  }

  return { open };
})();
