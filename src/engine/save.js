/* ============================================================
   SAVE ENGINE — Persistencia local con nombres identificables
   Cada cazador se guarda como hunter1, hunter2...
   Cada partida se guarda como savegame1, savegame2...
   ============================================================ */

const MHWSave = (() => {
  const PREFIX = 'mhw-companion:';

  // ── Primitivas de almacenamiento ──────────────────────────
  function save(key, data) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('[MHWSave] Error guardando:', key, e);
      return false;
    }
  }

  function load(key) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('[MHWSave] Error cargando:', key, e);
      return null;
    }
  }

  function remove(key) {
    localStorage.removeItem(PREFIX + key);
  }

  function _listKeysWithPrefix(sub) {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX + sub)) keys.push(key);
    }
    return keys;
  }

  // ── Slugs legibles para partidas guardadas ────────────────
  // Cada partida se identifica como savegame1, savegame2... en vez de un UUID opaco
  function _nextSavegameSlug() {
    const existing = listCampaigns().map(c => c.slug).filter(Boolean);
    let n = 1;
    while (existing.includes(`savegame${n}`)) n++;
    return `savegame${n}`;
  }

  function listCampaigns() {
    const keys = _listKeysWithPrefix('savegame:');
    const campaigns = [];
    keys.forEach(key => {
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (data) campaigns.push(data);
      } catch {}
    });
    return campaigns.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  }

  // Guarda la campaña activa. Si la campaña no tiene slug todavía
  // (partida nueva), se le asigna uno legible: savegame1, savegame2...
  function saveCampaign(campaign) {
    if (!campaign) return null;

    let slug = campaign.slug;
    if (!slug) {
      slug = _nextSavegameSlug();
    }

    const data = {
      ...campaign,
      slug,
      savedAt: Date.now(),
      // Snapshot legible de los cazadores incluidos en esta partida,
      // identificados también por su slug (hunter1, hunter2...)
      huntersSnapshot: MHW.getHunters()
        .filter(h => (campaign.hunterIds || []).includes(h.id))
        .map(h => ({ slug: h.slug, id: h.id, name: h.name })),
    };

    save(`savegame:${slug}`, data);

    // Actualizar referencia en memoria para que futuras llamadas
    // reutilicen el mismo slug en lugar de crear partidas duplicadas
    MHW.set('campaign', data);

    // Guardar también el estado general de la app (todos los cazadores, UI)
    save('app-state', {
      hunters: MHW.getHunters(),
      campaign: data,
      ui: MHW.get('ui'),
    });

    console.log(`[MHWSave] Partida guardada como "${slug}"`);
    return data;
  }

  function loadCampaign(slugOrId) {
    // Soporta cargar tanto por slug (savegame1) como por id antiguo (compatibilidad)
    const bySlug = load(`savegame:${slugOrId}`);
    if (bySlug) return bySlug;
    // Fallback: buscar entre todas por coincidencia de id (partidas antiguas sin slug)
    return listCampaigns().find(c => c.id === slugOrId) || null;
  }

  function deleteCampaign(slugOrId) {
    const campaign = loadCampaign(slugOrId);
    if (campaign?.slug) remove(`savegame:${campaign.slug}`);
    else remove(`savegame:${slugOrId}`);

    const current = MHW.get('campaign');
    if (current?.id === slugOrId || current?.slug === slugOrId) {
      MHW.set('campaign', null);
    }
  }

  function deleteAllCampaigns() {
    _listKeysWithPrefix('savegame:').forEach(key => localStorage.removeItem(key));
    MHW.set('campaign', null);
  }

  // ── Cazadores: acceso por slug legible ─────────────────────
  function getHunterBySlug(slug) {
    return MHW.getHunters().find(h => h.slug === slug) || null;
  }

  function listHunterSlugs() {
    return MHW.getHunters().map(h => ({ slug: h.slug, id: h.id, name: h.name }));
  }

  // ── Auto-guardado cada 60 segundos si hay campaña activa ──
  function startAutoSave() {
    setInterval(() => {
      const campaign = MHW.get('campaign');
      if (campaign) {
        saveCampaign(campaign);
        console.log('[MHWSave] Auto-guardado ejecutado.');
      }
    }, 60_000);
  }

  return {
    save, load, remove,
    listCampaigns, saveCampaign, loadCampaign, deleteCampaign, deleteAllCampaigns,
    getHunterBySlug, listHunterSlugs,
    startAutoSave,
  };
})();
