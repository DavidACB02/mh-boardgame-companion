/* ============================================================
   MENU SCREEN — Controlador
   ============================================================ */

const MHWMenuScreen = (() => {

  // ── Renderizar slots de cazadores ─────────────────────────
  function renderHunterSlots() {
    const container = document.getElementById('hunters-slots');
    if (!container) return;

    const session = MHW.getSessionHunters();
    const MAX = 4;
    container.innerHTML = '';

    for (let i = 0; i < MAX; i++) {
      const hunter = session[i];
      const slot = document.createElement('div');
      slot.className = `hunter-slot ${hunter ? '' : 'empty'}`;

      if (hunter) {
        const hp = hunter.currentHp ?? hunter.maxHp ?? 100;
        const maxHp = hunter.maxHp ?? 100;
        const pct = Math.round((hp / maxHp) * 100);
        const cls = HUNTER_CLASSES_REF.find(c => c.id === hunter.weaponClass);

        slot.innerHTML = `
          <div class="hunter-slot-avatar">
            ${cls?.bg
              ? `<img src="assets/hunter-portraits/${cls.bg}.jpg" alt="${cls.name}" class="hunter-slot-avatar-img">`
              : `<div class="hunter-slot-avatar-fallback">${cls?.icon || '🗡'}</div>`
            }
          </div>
          <div class="hunter-slot-info">
            <div class="hunter-slot-name">${hunter.name}</div>
            <div class="hunter-slot-detail">${cls?.name || hunter.equippedWeapon || 'Sin arma'}</div>
          </div>
          <div class="hunter-slot-hp">
            <div class="hp-bar">
              <div class="hp-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
        slot.title = `${hunter.name} — Click para editar`;
        slot.dataset.hunterId = hunter.id;
        slot.addEventListener('click', () => MHWHuntersScreen.openEditor(hunter.id));
      } else {
        slot.innerHTML = `
          <div class="hunter-slot-avatar empty-avatar">
            <div class="hunter-slot-avatar-fallback" style="opacity:0.3">+</div>
          </div>
          <div class="hunter-slot-info">
            <div class="hunter-slot-name" style="color:var(--c-text-dim)">Vacío</div>
          </div>
        `;
      }

      container.appendChild(slot);
    }
  }

  // ── Nueva partida ─────────────────────────────────────────
  function handleNewGame() {
    const session = MHW.getSessionHunters();
    if (session.length === 0) {
      MHWModal.open({
        title: 'Sin cazadores',
        content: '<p style="font-family:var(--font-body);color:var(--c-text-muted);line-height:1.6">Selecciona al menos un cazador antes de iniciar una nueva partida. Usa el botón <strong>Gestionar cazadores</strong>.</p>',
        buttons: [{ label: 'Entendido', action: 'ok', onClick: null }],
      });
      return;
    }

    MHWModal.confirm({
      title: 'Nueva partida',
      message: `¿Iniciar una nueva campaña con ${session.length} cazador${session.length > 1 ? 'es' : ''}? Se perderá el progreso no guardado.`,
      onConfirm: () => {
        MHW.set('campaign', {
          startedAt: Date.now(),
          campaignDays: 25,
          daysUsed: 0,
          hunterIds: MHW.get('session.hunterIds'),
          questsCompleted: [],
          currentQuest: null,
          biome: MHWTheme.getCurrentTheme(),
        });
        const saved = MHWSave.saveCampaign(MHW.get('campaign'));
        console.log('[Menu] Nueva partida iniciada:', saved.slug);
        MHWQuestScreen.open();
      },
    });
  }

  // ── Cargar partida ────────────────────────────────────────
  function handleLoadGame() {
    const campaigns = MHWSave.listCampaigns();
    if (campaigns.length === 0) {
      MHWModal.open({
        title: 'Sin partidas guardadas',
        content: '<p style="font-family:var(--font-body);color:var(--c-text-muted)">No hay partidas guardadas. Inicia una nueva campaña.</p>',
        buttons: [{ label: 'Cerrar', action: 'close' }],
      });
      return;
    }

    const list = campaigns.map(c => {
      const date = new Date(c.savedAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
      const hunters = (c.hunterIds || []).map(id => MHW.getHunter(id)?.name || '?').join(', ');
      return `
        <div class="save-entry" data-slug="${c.slug || c.id}" style="
          padding: 0.75rem 1rem;
          border: 1px solid var(--c-border);
          border-radius: var(--radius-md);
          margin-bottom: 0.5rem;
          cursor: pointer;
          transition: border-color 150ms;
          background: var(--c-bg-card);
        ">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <span style="font-family:var(--font-display);font-size:0.8rem;color:var(--c-accent);letter-spacing:0.05em">
              ${c.slug || 'savegame'}
            </span>
            <span style="font-family:var(--font-ui);font-size:0.6rem;color:var(--c-text-dim)">
              Día ${c.daysUsed || 0} / ${c.campaignDays || 25}
            </span>
          </div>
          <div style="font-family:var(--font-ui);font-size:0.65rem;color:var(--c-text-muted);margin-top:2px">
            ${hunters || 'Sin cazadores'}
          </div>
          <div style="font-family:var(--font-ui);font-size:0.6rem;color:var(--c-text-dim);margin-top:2px">
            Guardado: ${date}
          </div>
        </div>
      `;
    }).join('');

    const content = document.createElement('div');
    content.innerHTML = `<div style="font-family:var(--font-body);color:var(--c-text-muted);margin-bottom:0.75rem;font-size:0.9rem">Selecciona una partida para continuar:</div>${list}`;

    content.querySelectorAll('.save-entry').forEach(entry => {
      entry.addEventListener('mouseenter', () => entry.style.borderColor = 'var(--c-border-accent)');
      entry.addEventListener('mouseleave', () => entry.style.borderColor = 'var(--c-border)');
      entry.addEventListener('click', () => {
        const campaign = MHWSave.loadCampaign(entry.dataset.slug);
        if (campaign) {
          MHW.set('campaign', campaign);
          MHW.setSessionHunters(campaign.hunterIds || []);
          MHWModal.close();
          // TODO: navegar a la pantalla correspondiente según campaign.phase
          console.log('[Menu] Partida cargada:', campaign.slug);
        }
      });
    });

    MHWModal.open({ title: 'Cargar partida', content, width: '420px' });
  }

  // ── Borrar partida ────────────────────────────────────────
  function handleDeleteGame() {
    const campaigns = MHWSave.listCampaigns();
    if (campaigns.length === 0) {
      MHWModal.open({
        title: 'Sin partidas',
        content: '<p style="font-family:var(--font-body);color:var(--c-text-muted)">No hay partidas guardadas que borrar.</p>',
        buttons: [{ label: 'Cerrar', action: 'close' }],
      });
      return;
    }

    const list = campaigns.map(c => {
      const hunters = (c.hunterIds || []).map(id => MHW.getHunter(id)?.name || '?').join(', ');
      return `
        <div class="delete-entry" data-slug="${c.slug || c.id}" style="
          display:flex; align-items:center; justify-content:space-between; gap:0.5rem;
          padding: 0.6rem 0.9rem; border: 1px solid var(--c-border);
          border-radius: var(--radius-md); margin-bottom: 0.4rem; background: var(--c-bg-card);
        ">
          <div>
            <div style="font-family:var(--font-display);font-size:0.78rem;color:var(--c-accent)">${c.slug || 'savegame'}</div>
            <div style="font-family:var(--font-ui);font-size:0.6rem;color:var(--c-text-muted)">${hunters || 'Sin cazadores'}</div>
          </div>
          <button class="delete-one-btn" data-slug="${c.slug || c.id}" style="
            background:none; border:1px solid var(--c-danger); color:var(--c-danger);
            border-radius:var(--radius-sm); padding:0.25rem 0.6rem; font-family:var(--font-ui); font-size:0.65rem; cursor:pointer;
          ">Borrar</button>
        </div>
      `;
    }).join('');

    const content = document.createElement('div');
    content.innerHTML = `
      <div style="font-family:var(--font-body);color:var(--c-text-muted);margin-bottom:0.75rem;font-size:0.85rem">
        Selecciona qué partida borrar individualmente, o borra todas a la vez.
      </div>
      ${list}
    `;

    content.querySelectorAll('.delete-one-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const slug = btn.dataset.slug;
        MHWModal.confirm({
          title: 'Borrar partida',
          message: `¿Borrar permanentemente la partida <strong>${slug}</strong>? Esta acción no se puede deshacer.`,
          danger: true,
          onConfirm: () => {
            MHWSave.deleteCampaign(slug);
            handleDeleteGame(); // refrescar la lista
          },
        });
      });
    });

    MHWModal.open({
      title: 'Borrar partida',
      content,
      width: '440px',
      buttons: [
        { label: 'Borrar todas', action: 'delete-all', variant: 'danger', onClick: () => {
          MHWModal.confirm({
            title: 'Borrar todas las partidas',
            message: `Se borrarán permanentemente las ${campaigns.length} partidas guardadas. Esta acción no se puede deshacer.`,
            danger: true,
            onConfirm: () => MHWSave.deleteAllCampaigns(),
          });
        }},
        { label: 'Cerrar', action: 'close' },
      ],
    });
  }

  // ── Switch de música ──────────────────────────────────────
  function initMusicSwitch() {
    const sw = document.getElementById('music-switch');
    if (!sw) return;

    sw.querySelectorAll('.music-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        sw.querySelectorAll('.music-opt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.value;
        MHW.setMusic(mode);
        MHWMusic.setMode(mode);
        if (mode !== 'mute') MHWMusic.playMenu();
      });
    });

    // Estado inicial
    const saved = MHW.get('ui.music') || 'mute';
    sw.querySelectorAll('.music-opt').forEach(b => {
      b.classList.toggle('active', b.dataset.value === saved);
    });
  }

  // ── Init ──────────────────────────────────────────────────
  function init() {
    document.getElementById('btn-hunters')?.addEventListener('click', () => {
      MHWHuntersScreen.open();
    });

    document.getElementById('btn-new-game')?.addEventListener('click', handleNewGame);
    document.getElementById('btn-load-game')?.addEventListener('click', handleLoadGame);
    document.getElementById('btn-delete-game')?.addEventListener('click', handleDeleteGame);

    initMusicSwitch();

    // Actualizar slots cuando cambian los cazadores
    MHW.on('hunters:change', () => renderHunterSlots());
    MHW.on('session:hunters', () => renderHunterSlots());

    renderHunterSlots();
  }

  return { init, renderHunterSlots };
})();
