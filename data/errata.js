/* ============================================================
   ERRATA — Correcciones oficiales del KS print run
   Fuente: MHW_KS_Digital_Errata_1.pdf y Printer_Friendly_1.pdf
   ============================================================ */

const MHW_ERRATA = {

  general: [
    {
      id: 'replace-vs-add',
      affects: 'Weapon Cards (todas)',
      description: 'Las weapon cards que dicen "Replace" al listar upgraded attack cards deben tratarse como "Add".',
    },
    {
      id: 'physiology-dodge-symbol',
      affects: 'Monster Physiology Cards (varias)',
      description: 'El símbolo amarillo "agility" en las physiology cards para indicar dodge values debe tratarse como el símbolo gris "dodge".',
    },
  ],

  ancientForest: [
    {
      id: 'rathalos-mail-name',
      affects: 'Armour Cards — Rathalos Mail',
      description: '"Weakness Exploit" debe tratarse como "Rathalos Power". El efecto de la habilidad no cambia.',
    },
    {
      id: 'palico-coral-orchestra',
      affects: 'Palico Card — Coral Orchestra Dodge Boost',
      description: 'Usa el símbolo amarillo "agility" para indicar dodge value. Tratar como símbolo gris "dodge".',
    },
    {
      id: 'charge-blade-forge-replace',
      affects: 'Charge Blade Ancient Forest Forge Reference Card',
      description: 'Usa "replace" en lugar de "add" para attack cards. Tratar como "add" en todos los casos.',
    },
    {
      id: 'charge-blade-malachite',
      affects: 'Charge Blade Forge Reference Card',
      description: 'Usa el recurso "Malachite". Tratar como "Machalite".',
    },
    {
      id: 'charge-blade-chrome-guardian',
      affects: 'Charge Blade Weapon Card — Chrome Guardian',
      description: 'Remove "2 Return Stroke" y add "2 Powered Stroke". En ambos casos son "3x" attack cards, no 2x.',
    },
    {
      id: 'charge-blade-jagras-escudo',
      affects: 'Charge Blade Weapon Card — Jagras Escudo',
      description: 'Remove "Forward Slash" sin especificar cantidad. Tratar como "Remove 2 Forward Slash".',
    },
    {
      id: 'charge-blade-kadachi-kaina',
      affects: 'Charge Blade Weapon Card — Kadachi Kaina',
      description: 'Remove "3 Guard" y add "3 Lightning Reflex Guard". Tratar como: Remove "3 Shield Block", add "3 Lightning Reflex Block".',
    },
    {
      id: 'charge-blade-tobi-electrode',
      affects: 'Charge Blade Forge Reference Card (dorso)',
      description: 'Recurso "Electrode". Tratar como "Tobi-Kadachi Electrode".',
    },
  ],

  wildspireWaste: [
    {
      id: 'switch-axe-blazing-slash',
      affects: 'Switch Axe Attack Cards — Blazing Slash (2x)',
      description: 'El dorso muestra símbolo "axe". Tratar como símbolo "sword".',
    },
    {
      id: 'switch-axe-hellward-flurry',
      affects: 'Switch Axe Attack Cards — Hellward Flurry (2x)',
      description: 'El dorso muestra símbolo "axe". Tratar como símbolo "sword".',
    },
    {
      id: 'jyuratodus-water-wrap',
      affects: 'Jyuratodus Behaviour Card — Water Wrap',
      description: 'Muestra símbolo "target furthest" en el dorso. Tratar como "target closest".',
    },
  ],

  huntarsArsenal: [
    {
      id: 'db-arcania',
      affects: 'Dual Blade Weapon Card — Arcania',
      description: '"2 Double Spin" debe tratarse como "2 Double Slash".',
    },
    {
      id: 'hammer-kulu-beak',
      affects: 'Hammer Weapon Card — Kulu Beak',
      description: '"2 Diving Spiral Bludgeon" debe tratarse como "2 Diving Bludgeon Spiral".',
    },
    {
      id: 'hammer-crushing-beak',
      affects: 'Hammer Weapon Card — Crushing Beak',
      description: '"2 Diving Spiral Bludgeon" debe tratarse como "2 Diving Bludgeon Spiral".',
    },
    {
      id: 'ig-blooming-glaive',
      affects: 'Insect Glaive Weapon Card — Blooming Glaive',
      description: '"2 Poison Slash Combo" debe tratarse como "2 Poisoned Slash Combo".',
    },
    {
      id: 'hbg-heavy-shooter',
      affects: 'Heavy Bowgun Weapon Card — Heavy Shooter',
      description: 'Remove "2 Sticky Ammo 1". Tratar como "Remove 1 Sticky Ammo 1, Any 1 Card".',
    },
    {
      id: 'hbg-power-shooter',
      affects: 'Heavy Bowgun Weapon Card — Power Shooter',
      description: 'Remove "2 Sticky Ammo 1, 2 Spread Ammo 1". Tratar como "Remove 1 Sticky Ammo 1, 2 Spread Ammo 1, Any 1 Card".',
    },
    {
      id: 'hh-anjanath-defence-up',
      affects: 'Hunting Horn Song List Card — Anjanath',
      description: 'Defence Up song muestra símbolos de nota incorrectos. Además, Stamina Use Reduced muestra range 2, tratar como range 1.',
    },
    {
      id: 'lbg-jyura-bullet',
      affects: 'Light Bowgun Weapon Card — Jyura Bullet',
      description: '"2 Sleep Ammo 1" debe tratarse como "2 Sleep Ammo".',
    },
    {
      id: 'lbg-rathbuster',
      affects: 'Light Bowgun Weapon Card — Rathbuster',
      description: 'Muestra "average deviation". Tratar como "low deviation".',
    },
    {
      id: 'ls-wyvern-blade-blood',
      affects: 'Longsword Weapon Card — Wyvern Blade "Blood"',
      description: '"2 Blazing Spirit Helm Breaker" debe tratarse como "2 Blazing Helm Breaker".',
    },
    {
      id: 'ls-iron-grace',
      affects: 'Longsword Weapon Card — Iron Grace',
      description: '"2 Enhanced Thrust" debe tratarse como "2 Enhanced Spirit Thrust".',
    },
    {
      id: 'gl-jyura-buster',
      affects: 'Gunlance Weapon Card — Jyura Buster',
      description: '"2 Tidal Wymstake Cannon" debe tratarse como "2 Tidal Wyrmstake Cannon".',
    },
    {
      id: 'hh-boom-box',
      affects: 'Hunting Horn Attack Cards — Boom Box (3x)',
      description: 'Añadir a las reglas especiales: "Al final de tu turno, gira esta carta boca abajo."',
    },
    {
      id: 'sa-explosive-flurry',
      affects: 'Switch Axe Attack Cards — Explosive Flurry (2x)',
      description: 'El dorso muestra símbolo "axe". Tratar como símbolo "sword".',
    },
    {
      id: 'cb-gliding-slash',
      affects: 'Charge Blade Attack Cards — Gliding Slash (2x)',
      description: 'Faltan iconos de range. Tratar estas cartas como range 1.',
    },
    {
      id: 'bow-razor-shot',
      affects: 'Bow Attack Cards — Razor Shot (3x)',
      description: 'Reemplazar texto de reglas especiales con: "Si tu cazador está a 1 o menos del monstruo, este ataque gana +2 dados de daño."',
    },
    {
      id: 'hh-nergal-groove',
      affects: 'Hunting Horn Weapon Card — Nergal Groove',
      description: '"2 Backward Strike" debe tratarse como "2 Backwards Strike".',
    },
    {
      id: 'hh-desolations-overture',
      affects: 'Hunting Horn Weapon Card — Desolation\'s Overture',
      description: '"2 Backward Strike" debe tratarse como "2 Backwards Strike".',
    },
    {
      id: 'lbg-nergal-spitter',
      affects: 'Light Bowgun Weapon Card — Nergal Splitter',
      description: 'Nombre incorrecto "Nergal Splitter". Tratar como "Nergal Spitter".',
    },
    {
      id: 'hh-nergigante-song',
      affects: 'Hunting Horn Song List Card — Nergigante',
      description: 'Ignorar el símbolo "agility" en esta carta.',
    },
    {
      id: 'cb-dragon-block',
      affects: 'Charge Blade Attack Cards — Dragon Block (2x)',
      description: 'Reemplazar texto de reglas especiales con: "Mientras esta attack card esté boca arriba en tu stamina board, tus resistencias elementales se duplican. Al inicio de tu siguiente turno, descarta esta attack card."',
    },
  ],

  // Función helper para buscar errata por hunter/arma
  search(query) {
    const all = [
      ...this.general,
      ...this.ancientForest,
      ...this.wildspireWaste,
      ...this.huntarsArsenal,
    ];
    const q = query.toLowerCase();
    return all.filter(e =>
      e.affects.toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q)
    );
  },
};
