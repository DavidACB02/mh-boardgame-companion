/* ============================================================
   DATA — BASE DE DATOS COMPLETA DE MONSTRUOS
   Extraída de los rulebooks / quest books del juego
   ============================================================ */

const MHW_MONSTERS = {

  // ── ANCIENT FOREST ───────────────────────────────────────

  'great-jagras': {
    id: 'great-jagras',
    name: 'Great Jagras',
    type: 'Fanged Wyvern',
    biome: 'ancient-forest',
    theme: 'ancient-forest',
    music: 'combat-great-jagras',
    baseHp: 50,
    specialRule: 'Gluttonous — Cada vez que este monstruo inflige 1 o más daño a un cazador, recupera 1 punto de salud perdida.',
    // Resistencias elementales (0=neutral, +n=resistente, -n=débil)
    elementalRes: { fire:0, water:0, thunder:0, ice:0, dragon:0 },
    // Resistencias a estados
    statusRes:    { poison:1, paralysis:1, sleep:1, blast:0, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza',  arc:'front',          armour:1, breakValue:3, breakRule:'El monstruo sufre 5 daño.' },
      { id:'torso', name:'Torso',   arc:'front/left/right',armour:0, breakValue:4, breakRule:'Los behaviours con elemento infligen daño físico en su lugar.' },
      { id:'legs',  name:'Patas',   arc:'front/left/right',armour:0, breakValue:3, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:35, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:30, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:30, scoutflyRange:[4,7], startPoint:2 },
        { timeLimit:30, scoutflyRange:[4,7], startPoint:3 },
        { timeLimit:30, scoutflyRange:[4,7], startPoint:4 },
        { timeLimit:30, scoutflyRange:[4,7], startPoint:5 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Monster Bone Small' },
      { roll:2,  item:'Great Jagras Claw' },
      { roll:3,  item:'Great Jagras Hide' },
      { roll:4,  item:'Great Jagras Scale' },
      { roll:5,  item:'Great Jagras Mane' },
      { roll:6,  item:'Great Jagras Claw' },
      { roll:7,  item:'Sharp Claw' },
      { roll:8,  item:'Piercing Claw' },
      { roll:9,  item:'Monster Bone Small' },
      { roll:10, item:'Great Jagras Hide', breakBonus:{ part:'head', item:'Great Jagras Scale' } },
      { roll:11, item:'Great Jagras Scale' },
      { roll:12, item:'Great Jagras Mane' },
    ],
  },

  'tobi-kadachi': {
    id: 'tobi-kadachi',
    name: 'Tobi-Kadachi',
    type: 'Fanged Wyvern',
    biome: 'ancient-forest',
    theme: 'ancient-forest',
    music: 'combat-tobi-kadachi',
    baseHp: 60,
    specialRule: 'Static Charge — Cuando Tobi-Kadachi entra en un nodo Bush, se le coloca 1 token elemental de trueno en su physiology card.',
    elementalRes: { fire:0, water:1, thunder:-1, ice:0, dragon:0 },
    statusRes:    { poison:1, paralysis:0, sleep:1, blast:0, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza',  arc:'front',           armour:1, breakValue:3, breakRule:'El monstruo sufre 5 daño.' },
      { id:'torso', name:'Torso',   arc:'front/left/right',armour:1, breakValue:4, breakRule:null },
      { id:'tail',  name:'Cola',    arc:'rear',            armour:0, breakValue:3, breakRule:'Behaviours con trueno pierden +1 daño.' },
    ],
    quests: {
      assigned:   { timeLimit:35, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:30, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:30, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Tobi-Kadachi Pelt' },
      { roll:2,  item:'Tobi-Kadachi Scale' },
      { roll:3,  item:'Tobi-Kadachi Claw' },
      { roll:4,  item:'Monster Bone Medium' },
      { roll:5,  item:'Tobi-Kadachi Scale' },
      { roll:6,  item:'Tobi-Kadachi Membrane', breakBonus:{ part:'tail', item:'Tobi-Kadachi Tail' } },
      { roll:7,  item:'Tobi-Kadachi Pelt' },
      { roll:8,  item:'Tobi-Kadachi Scale' },
      { roll:9,  item:'Monster Bone Medium' },
      { roll:10, item:'Tobi-Kadachi Membrane', breakBonus:{ part:'head', item:'Tobi-Kadachi Claw+' } },
      { roll:11, item:'Tobi-Kadachi Claw' },
      { roll:12, item:'Tobi-Kadachi Pelt' },
    ],
  },

  'anjanath': {
    id: 'anjanath',
    name: 'Anjanath',
    type: 'Bird Wyvern',
    biome: 'ancient-forest',
    theme: 'ancient-forest',
    music: 'combat-anjanath',
    baseHp: 70,
    specialRule: 'Predator — Al inicio del turno del monstruo, si hay un cazador a 1 nodo, gana +1 movimiento.',
    elementalRes: { fire:-1, water:1, thunder:0, ice:1, dragon:0 },
    statusRes:    { poison:0, paralysis:1, sleep:0, blast:1, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza',  arc:'front',           armour:2, breakValue:4, breakRule:'El monstruo sufre 5 daño.' },
      { id:'torso', name:'Torso',   arc:'front/left/right',armour:1, breakValue:3, breakRule:null },
      { id:'legs',  name:'Patas',   arc:'front/left/right',armour:0, breakValue:3, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:35, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:35, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Anjanath Scale' },
      { roll:2,  item:'Anjanath Pelt' },
      { roll:3,  item:'Anjanath Fang' },
      { roll:4,  item:'Monster Bone Large' },
      { roll:5,  item:'Anjanath Scale' },
      { roll:6,  item:'Anjanath Nosebone', breakBonus:{ part:'head', item:'Anjanath Nosebone+' } },
      { roll:7,  item:'Anjanath Pelt+' },
      { roll:8,  item:'Anjanath Plate' },
      { roll:9,  item:'Anjanath Scale+' },
      { roll:10, item:'Anjanath Fang+', breakBonus:{ part:'torso', item:'Anjanath Tail' } },
      { roll:11, item:'Anjanath Pelt+' },
      { roll:12, item:'Rathalos Ruby' },
    ],
  },

  'rathalos': {
    id: 'rathalos',
    name: 'Rathalos',
    type: 'Flying Wyvern',
    biome: 'ancient-forest',
    theme: 'ancient-forest',
    music: 'combat-rathalos',
    baseHp: 70,
    specialRule: 'King of the Skies — Los behaviours con ataque de fuego ganan +1 dado de daño.',
    elementalRes: { fire:-2, water:1, thunder:0, ice:0, dragon:0 },
    statusRes:    { poison:0, paralysis:0, sleep:0, blast:1, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza',  arc:'front',     armour:2, breakValue:4, breakRule:'El monstruo sufre 5 daño.' },
      { id:'wings', name:'Alas',    arc:'left/right',armour:1, breakValue:3, breakRule:'Behaviours con vuelo pierden 1 movimiento.' },
      { id:'tail',  name:'Cola',    arc:'rear',      armour:1, breakValue:4, breakRule:'El monstruo pierde la regla King of the Skies.' },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:35, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:35, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Rathalos Scale' },
      { roll:2,  item:'Rathalos Shell' },
      { roll:3,  item:'Rathalos Wing' },
      { roll:4,  item:'Rathalos Tail' },
      { roll:5,  item:'Rathalos Scale+' },
      { roll:6,  item:'Rathalos Wing', breakBonus:{ part:'wings', item:'Rathalos Wing+' } },
      { roll:7,  item:'Inferno Sac' },
      { roll:8,  item:'Rathalos Shell' },
      { roll:9,  item:'Rathalos Tail', breakBonus:{ part:'tail', item:'Rathalos Ruby' } },
      { roll:10, item:'Rathalos Scale+' },
      { roll:11, item:'Rathalos Shell' },
      { roll:12, item:'Rathalos Plate' },
    ],
  },

  'azure-rathalos': {
    id: 'azure-rathalos',
    name: 'Azure Rathalos',
    type: 'Flying Wyvern',
    biome: 'ancient-forest',
    theme: 'ancient-forest',
    music: 'combat-rathalos',
    baseHp: 80,
    specialRule: 'King of the Skies — Los behaviours con ataque de fuego ganan +2 dados de daño.',
    elementalRes: { fire:-2, water:1, thunder:1, ice:0, dragon:-1 },
    statusRes:    { poison:0, paralysis:0, sleep:1, blast:1, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza',  arc:'front',     armour:3, breakValue:4, breakRule:'El monstruo sufre 5 daño.' },
      { id:'wings', name:'Alas',    arc:'left/right',armour:2, breakValue:4, breakRule:'Behaviours con vuelo pierden 2 movimiento.' },
      { id:'tail',  name:'Cola',    arc:'rear',      armour:2, breakValue:4, breakRule:'El monstruo pierde la regla King of the Skies.' },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:35, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:35, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Azure Rathalos Scale' },
      { roll:2,  item:'Azure Rathalos Shell' },
      { roll:3,  item:'Azure Rathalos Wing' },
      { roll:4,  item:'Azure Rathalos Tail' },
      { roll:5,  item:'Azure Rathalos Scale+' },
      { roll:6,  item:'Azure Rathalos Wing', breakBonus:{ part:'wings', item:'Azure Rathalos Wing+' } },
      { roll:7,  item:'Inferno Sac' },
      { roll:8,  item:'Azure Rathalos Shell' },
      { roll:9,  item:'Azure Rathalos Tail', breakBonus:{ part:'tail', item:'Rathalos Ruby' } },
      { roll:10, item:'Azure Rathalos Scale+' },
      { roll:11, item:'Azure Rathalos Shell' },
      { roll:12, item:'Azure Rathalos Plate' },
    ],
  },

  // ── WILDSPIRE WASTE ──────────────────────────────────────

  'kulu-ya-ku': {
    id: 'kulu-ya-ku',
    name: 'Kulu-Ya-Ku',
    type: 'Bird Wyvern',
    biome: 'wildspire-waste',
    theme: 'wildspire-waste',
    music: 'combat-kulu-ya-ku',
    baseHp: 50,
    specialRule: 'Boulder Shield — Kulu-Ya-Ku puede recoger una roca del tablero para ganar +2 armadura en todos sus ataques hasta que la suelte.',
    elementalRes: { fire:0, water:0, thunder:0, ice:-1, dragon:0 },
    statusRes:    { poison:1, paralysis:0, sleep:1, blast:0, stun:0 },
    parts: [
      { id:'head',  name:'Cabeza',  arc:'front',           armour:1, breakValue:3, breakRule:'El monstruo suelta la roca si la sostiene.' },
      { id:'torso', name:'Torso',   arc:'front/left/right',armour:0, breakValue:3, breakRule:null },
      { id:'legs',  name:'Patas',   arc:'front/left/right',armour:0, breakValue:3, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:30, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:25, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:25, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:25, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:25, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:25, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Kulu-Ya-Ku Scale' },
      { roll:2,  item:'Kulu-Ya-Ku Hide' },
      { roll:3,  item:'Kulu-Ya-Ku Beak' },
      { roll:4,  item:'Bird Wyvern Fang' },
      { roll:5,  item:'Kulu-Ya-Ku Scale' },
      { roll:6,  item:'Kulu-Ya-Ku Hide', breakBonus:{ part:'head', item:'Kulu-Ya-Ku Head' } },
      { roll:7,  item:'Kulu-Ya-Ku Plume' },
      { roll:8,  item:'Bird Wyvern Fang' },
      { roll:9,  item:'Kulu-Ya-Ku Scale' },
      { roll:10, item:'Kulu-Ya-Ku Hide' },
      { roll:11, item:'Kulu-Ya-Ku Plume' },
      { roll:12, item:'Kulu-Ya-Ku Beak' },
    ],
  },

  'barroth': {
    id: 'barroth',
    name: 'Barroth',
    type: 'Brute Wyvern',
    biome: 'wildspire-waste',
    theme: 'wildspire-waste',
    music: 'combat-barroth',
    baseHp: 50,
    specialRule: 'Mud Coating — La primera vez que Barroth entra en un nodo Pond, elimina 1 token de armadura de cada parte que no esté rota.',
    elementalRes: { fire:0, water:-1, thunder:0, ice:0, dragon:0 },
    statusRes:    { poison:0, paralysis:0, sleep:1, blast:1, stun:0 },
    parts: [
      { id:'head',   name:'Cabeza', arc:'front',            armour:0, breakValue:3, breakRule:'Behaviours con carga tienen -1 dado de daño.' },
      { id:'torso',  name:'Torso',  arc:'front/left/right', armour:1, breakValue:3, breakRule:'Behaviours con embestida tienen -1 dado de daño.' },
      { id:'tail',   name:'Cola',   arc:'rear',             armour:0, breakValue:2, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:35, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:30, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:30, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Monster Bone Small' },
      { roll:2,  item:'Barroth Claw' },
      { roll:3,  item:'Barroth Ridge' },
      { roll:4,  item:'Barroth Shell' },
      { roll:5,  item:'Barroth Carapace' },
      { roll:6,  item:'Barroth Claw' },
      { roll:7,  item:'Monster Bone Small' },
      { roll:8,  item:'Barroth Claw' },
      { roll:9,  item:'Barroth Carapace', breakBonus:{ part:'head', item:'Barroth Scalp' } },
      { roll:10, item:'Barroth Shell',    breakBonus:{ part:'tail', item:'Barroth Tail' } },
      { roll:11, item:'Barroth Ridge',    breakBonus:{ part:'torso','item':'Barroth Ridge+' } },
      { roll:12, item:'Barroth Claw' },
    ],
  },

  'jyuratodus': {
    id: 'jyuratodus',
    name: 'Jyuratodus',
    type: 'Piscine Wyvern',
    biome: 'wildspire-waste',
    theme: 'wildspire-waste',
    music: 'combat-jyuratodus',
    baseHp: 70,
    specialRule: 'Mire Stalker — Mientras Jyuratodus esté en un nodo Pond, sus behaviours ganan +1 movimiento y +1 dado de daño.',
    elementalRes: { fire:0, water:-2, thunder:1, ice:0, dragon:0 },
    statusRes:    { poison:1, paralysis:1, sleep:0, blast:0, stun:1 },
    parts: [
      { id:'head',      name:'Cabeza',    arc:'front',     armour:2, breakValue:5, breakRule:'El monstruo pierde Mire Stalker hasta el final del turno.' },
      { id:'fin-left',  name:'Aleta Izq', arc:'left',      armour:3, breakValue:5, breakRule:'Behaviours con daño de agua tienen -1.' },
      { id:'fin-right', name:'Aleta Der', arc:'right',     armour:3, breakValue:6, breakRule:'Behaviours con daño de agua tienen -1.' },
      { id:'tail',      name:'Cola',      arc:'rear',      armour:2, breakValue:5, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:35, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:35, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Jyuratodus Fin',      breakBonus:{ part:'fin-left', item:'Jyuratodus Fin+' } },
      { roll:2,  item:'Aqua Sac' },
      { roll:3,  item:'Jyuratodus Scale' },
      { roll:4,  item:'Jyuratodus Shell' },
      { roll:5,  item:'Monster Bone Large' },
      { roll:6,  item:'Jyuratodus Carapace' },
      { roll:7,  item:'Jyuratodus Fang',     breakBonus:{ part:'head', item:'Jyuratodus Fang+' } },
      { roll:8,  item:'Jyuratodus Carapace' },
      { roll:9,  item:'Gajau Scale',         breakBonus:{ part:'tail', item:'Jyuratodus Scale+' } },
      { roll:10, item:'Jyuratodus Shell' },
      { roll:11, item:'Jyuratodus Scale' },
      { roll:12, item:'Jyuratodus Fin',      breakBonus:{ part:'fin-right', item:'Jyuratodus Fin+' } },
    ],
  },

  'pukei-pukei': {
    id: 'pukei-pukei',
    name: 'Pukei-Pukei',
    type: 'Bird Wyvern',
    biome: 'wildspire-waste',
    theme: 'wildspire-waste',
    music: 'combat-pukei-pukei',
    baseHp: 60,
    specialRule: 'Toxic Presence — Cuando los cazadores sufren veneno de Pukei-Pukei, pierden 3 de salud al final de su turno en lugar de 2.',
    elementalRes: { fire:0, water:0, thunder:-1, ice:0, dragon:0 },
    statusRes:    { poison:-2, paralysis:1, sleep:0, blast:0, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza', arc:'front',            armour:1, breakValue:3, breakRule:'Behaviours con veneno ganan +1 dado de daño.' },
      { id:'wings', name:'Alas',   arc:'left/right',       armour:0, breakValue:3, breakRule:'Behaviours con Toxic Presence pierden +1 dado.' },
      { id:'tail',  name:'Cola',   arc:'rear',             armour:0, breakValue:3, breakRule:'El monstruo pierde Toxic Presence.' },
    ],
    quests: {
      assigned:   { timeLimit:35, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:30, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:30, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:30, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Monster Bone Medium' },
      { roll:2,  item:'Pukei-Pukei Wing' },
      { roll:3,  item:'Pukei-Pukei Scale' },
      { roll:4,  item:'Pukei-Pukei Quill' },
      { roll:5,  item:'Pukei-Pukei Carapace' },
      { roll:6,  item:'Poison Sac',          breakBonus:{ part:'tail', item:'Pukei-Pukei Tail' } },
      { roll:7,  item:'Pukei-Pukei Tail',    breakBonus:{ part:'head', item:'Pukei-Pukei Head' } },
      { roll:8,  item:'Toxin Sac' },
      { roll:9,  item:'Pukei-Pukei Wing',    breakBonus:{ part:'wings', item:'Pukei-Pukei Wing+' } },
      { roll:10, item:'Pukei-Pukei Scale' },
      { roll:11, item:'Pukei-Pukei Carapace' },
      { roll:12, item:'Monster Bone Medium' },
    ],
  },

  'diablos': {
    id: 'diablos',
    name: 'Diablos',
    type: 'Flying Wyvern',
    biome: 'wildspire-waste',
    theme: 'wildspire-waste',
    music: 'combat-diablos',
    baseHp: 80,
    specialRule: 'Burrowing — Una vez por turno, Diablos puede hundirse bajo tierra ignorando todos los nodos entre su posición y el objetivo.',
    elementalRes: { fire:0, water:-1, thunder:0, ice:1, dragon:0 },
    statusRes:    { poison:0, paralysis:-1, sleep:1, blast:0, stun:0 },
    parts: [
      { id:'head',  name:'Cabeza', arc:'front',            armour:2, breakValue:4, breakRule:'El monstruo pierde Burrowing.' },
      { id:'horns', name:'Cuernos',arc:'front',            armour:3, breakValue:5, breakRule:'El monstruo sufre 5 daño. Todos los ataques de embestida tienen -1 dado.' },
      { id:'tail',  name:'Cola',   arc:'rear',             armour:1, breakValue:3, breakRule:'Behaviours con cola tienen -1 dado de daño.' },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:35, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:35, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Diablos Shell' },
      { roll:2,  item:'Diablos Carapace' },
      { roll:3,  item:'Twisted Horn' },
      { roll:4,  item:'Majestic Horn' },
      { roll:5,  item:'Diablos Fang' },
      { roll:6,  item:'Diablos Ridge',    breakBonus:{ part:'horns', item:'Diablos Ridge+' } },
      { roll:7,  item:'Blos Medulla' },
      { roll:8,  item:'Diablos Carapace', breakBonus:{ part:'head',  item:'Diablos Plate' } },
      { roll:9,  item:'Twisted Horn' },
      { roll:10, item:'Diablos Shell',    breakBonus:{ part:'tail',  item:'Diablos Tail' } },
      { roll:11, item:'Diablos Fang' },
      { roll:12, item:'Diablos Plate' },
    ],
  },

  'black-diablos': {
    id: 'black-diablos',
    name: 'Black Diablos',
    type: 'Flying Wyvern',
    biome: 'wildspire-waste',
    theme: 'wildspire-waste',
    music: 'combat-diablos',
    baseHp: 90,
    specialRule: 'Enraged — Black Diablos empieza la cacería encolerizada. Todos sus ataques tienen +1 dado de daño. Pierde esto si sus cuernos son rotos.',
    elementalRes: { fire:0, water:-1, thunder:0, ice:1, dragon:0 },
    statusRes:    { poison:0, paralysis:-1, sleep:1, blast:0, stun:0 },
    parts: [
      { id:'head',  name:'Cabeza', arc:'front', armour:3, breakValue:5, breakRule:'El monstruo pierde Enraged y Burrowing.' },
      { id:'horns', name:'Cuernos',arc:'front', armour:4, breakValue:6, breakRule:'El monstruo sufre 5 daño y pierde Enraged.' },
      { id:'tail',  name:'Cola',   arc:'rear',  armour:2, breakValue:4, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:35, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:35, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:35, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Black Diablos Shell' },
      { roll:2,  item:'Black Diablos Carapace' },
      { roll:3,  item:'Black Twisted Horn' },
      { roll:4,  item:'Black Majestic Horn' },
      { roll:5,  item:'Diablos Fang+' },
      { roll:6,  item:'Diablos Ridge+',    breakBonus:{ part:'horns', item:'Black Diablos Ridge' } },
      { roll:7,  item:'Black Blos Medulla' },
      { roll:8,  item:'Black Diablos Carapace', breakBonus:{ part:'head', item:'Black Diablos Plate' } },
      { roll:9,  item:'Black Twisted Horn' },
      { roll:10, item:'Black Diablos Shell', breakBonus:{ part:'tail', item:'Black Diablos Tail' } },
      { roll:11, item:'Diablos Fang+' },
      { roll:12, item:'Black Diablos Plate' },
    ],
  },

  // ── EXPANSIONES ESPECIALES ───────────────────────────────

  'nergigante': {
    id: 'nergigante',
    name: 'Nergigante',
    type: 'Elder Dragon',
    biome: 'ancient-forest',
    theme: 'ancient-forest',
    music: 'combat-nergigante',
    baseHp: 100,
    specialRule: 'Regeneration — Al inicio de cada turno del monstruo, si alguna parte está rota, regana 1 punto de armadura en esa parte (máx. su valor original).',
    elementalRes: { fire:0, water:0, thunder:0, ice:0, dragon:-1 },
    statusRes:    { poison:1, paralysis:1, sleep:1, blast:-1, stun:1 },
    parts: [
      { id:'head',   name:'Cabeza',      arc:'front',       armour:2, breakValue:4, breakRule:'El monstruo sufre 5 daño. Pierde Regeneration en cabeza.' },
      { id:'wings',  name:'Alas',        arc:'left/right',  armour:3, breakValue:5, breakRule:'Behaviours de vuelo pierden 2 movimiento.' },
      { id:'tail',   name:'Cola',        arc:'rear',        armour:2, breakValue:4, breakRule:'Pierde Regeneration en cola. El monstruo sufre 5 daño.' },
      { id:'thorns', name:'Espinas',     arc:'front/rear',  armour:4, breakValue:6, breakRule:'Pierde Regeneration en espinas. -1 dado de daño a todos los ataques.' },
    ],
    quests: {
      assigned:   { timeLimit:45, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:40, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:40, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Nergigante Horn+' },
      { roll:2,  item:'Nergigante Scale+' },
      { roll:3,  item:'Nergigante Carapace' },
      { roll:4,  item:'Nergigante Talon' },
      { roll:5,  item:'Nergigante Plate' },
      { roll:6,  item:'Nergigante Carapace', breakBonus:{ part:'head', item:'Nergigante Regrowth Plate' } },
      { roll:7,  item:'Nergigante Horn+',    breakBonus:{ part:'thorns', item:'Nergigante Gem' } },
      { roll:8,  item:'Nergigante Scale+' },
      { roll:9,  item:'Nergigante Talon',    breakBonus:{ part:'wings', item:'Nergigante Wing' } },
      { roll:10, item:'Nergigante Carapace' },
      { roll:11, item:'Nergigante Scale+',   breakBonus:{ part:'tail', item:'Nergigante Tail' } },
      { roll:12, item:'Nergigante Gem' },
    ],
  },

  'teostra': {
    id: 'teostra',
    name: 'Teostra',
    type: 'Elder Dragon',
    biome: 'wildspire-waste',
    theme: 'wildspire-waste',
    music: 'combat-teostra',
    baseHp: 100,
    specialRule: 'Supernova — Cuando el mazo de comportamiento se agota y se baraja, Teostra inflige 5 daño a todos los cazadores en el tablero.',
    elementalRes: { fire:-2, water:1, thunder:0, ice:1, dragon:0 },
    statusRes:    { poison:1, paralysis:0, sleep:1, blast:-2, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza', arc:'front',      armour:3, breakValue:5, breakRule:'El monstruo sufre 5 daño. Supernova inflige -2 daño.' },
      { id:'wings', name:'Alas',   arc:'left/right', armour:2, breakValue:4, breakRule:'Behaviours con fuego pierden +1 dado de daño.' },
      { id:'tail',  name:'Cola',   arc:'rear',       armour:2, breakValue:4, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:40, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:45, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Teostra Scale+' },
      { roll:2,  item:'Teostra Shell' },
      { roll:3,  item:'Teostra Wing' },
      { roll:4,  item:'Teostra Horn' },
      { roll:5,  item:'Teostra Tail' },
      { roll:6,  item:'Teostra Wing',    breakBonus:{ part:'wings', item:'Teostra Wing+' } },
      { roll:7,  item:'Teostra Mane' },
      { roll:8,  item:'Teostra Scale+',  breakBonus:{ part:'head', item:'Teostra Horn+' } },
      { roll:9,  item:'Flame Sac' },
      { roll:10, item:'Teostra Shell',   breakBonus:{ part:'tail', item:'Teostra Tail+' } },
      { roll:11, item:'Teostra Horn' },
      { roll:12, item:'Teostra Gem' },
    ],
  },

  'kushala-daora': {
    id: 'kushala-daora',
    name: 'Kushala Daora',
    type: 'Elder Dragon',
    biome: 'ancient-forest',
    theme: 'ancient-forest',
    music: 'combat-kushala',
    baseHp: 100,
    specialRule: 'Steel Shell — Kushala Daora tiene +2 armadura adicional en todas las partes. Pierde esto cuando su cabeza es rota.',
    elementalRes: { fire:1, water:0, thunder:-1, ice:0, dragon:0 },
    statusRes:    { poison:0, paralysis:0, sleep:0, blast:1, stun:1 },
    parts: [
      { id:'head',  name:'Cabeza', arc:'front',      armour:4, breakValue:5, breakRule:'El monstruo pierde Steel Shell.' },
      { id:'wings', name:'Alas',   arc:'left/right', armour:3, breakValue:4, breakRule:'Behaviours con viento pierden 1 dado de daño.' },
      { id:'tail',  name:'Cola',   arc:'rear',       armour:3, breakValue:4, breakRule:null },
    ],
    quests: {
      assigned:   { timeLimit:40, scoutflyRange:[2,5], startPoint:1 },
      investigation:[
        { timeLimit:40, scoutflyRange:[3,6], startPoint:2 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:3 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:4 },
        { timeLimit:40, scoutflyRange:[3,6], startPoint:5 },
      ],
      temperedInvestigation:[
        { timeLimit:40, scoutflyRange:[4,7], startPoint:2 },
      ],
    },
    rewardTable: [
      { roll:1,  item:'Kushala Daora Scale+' },
      { roll:2,  item:'Kushala Daora Shell' },
      { roll:3,  item:'Kushala Daora Wing' },
      { roll:4,  item:'Kushala Daora Horn' },
      { roll:5,  item:'Kushala Daora Tail' },
      { roll:6,  item:'Kushala Daora Wing',  breakBonus:{ part:'wings', item:'Kushala Daora Wing+' } },
      { roll:7,  item:'Rusted Scale' },
      { roll:8,  item:'Kushala Daora Scale+', breakBonus:{ part:'head', item:'Kushala Daora Horn+' } },
      { roll:9,  item:'Daora\'s Claw' },
      { roll:10, item:'Kushala Daora Shell',  breakBonus:{ part:'tail', item:'Kushala Daora Tail+' } },
      { roll:11, item:'Kushala Daora Horn' },
      { roll:12, item:'Daora\'s Gem' },
    ],
  },

};

// ── Helper functions ──────────────────────────────────────────

const MHWMonsterDB = {
  get: (id) => MHW_MONSTERS[id] || null,
  all: () => Object.values(MHW_MONSTERS),
  byBiome: (biome) => Object.values(MHW_MONSTERS).filter(m => m.biome === biome),

  // Tabla de dados según jugadores y tipo de quest
  rewardDiceCount: (playerCount, questType) => {
    const table = {
      assigned:              { 1:3, 2:3, 3:2, 4:2 },
      investigation:         { 1:4, 2:4, 3:3, 4:3 },
      temperedInvestigation: { 1:5, 2:5, 3:4, 4:4 },
    };
    return table[questType]?.[playerCount] ?? 2;
  },

  // Resolver tabla de recompensas
  resolveReward: (monsterId, roll, brokenParts = []) => {
    const monster = MHW_MONSTERS[monsterId];
    if (!monster) return null;
    const entry = monster.rewardTable.find(r => r.roll === roll);
    if (!entry) return null;
    const result = { item: entry.item, bonus: null };
    if (entry.breakBonus && brokenParts.includes(entry.breakBonus.part)) {
      result.bonus = entry.breakBonus.item;
    }
    return result;
  },

  // Calcular el behaviour card que se añade según Scoutfly
  getBehaviourCard: (monsterId, scoutflyScore, questType) => {
    // El scoutfly determina cuál de las 3 cartas especiales entra
    // Baja (min range): carta 1 (más fácil)
    // Media: carta 2
    // Alta (max range): carta 3 (más difícil)
    const monster = MHW_MONSTERS[monsterId];
    if (!monster) return 1;
    const q = monster.quests[questType];
    if (!q) return 1;
    const [min, max] = q.scoutflyRange;
    const norm = Math.max(0, Math.min(1, (scoutflyScore - min) / (max - min)));
    return norm < 0.33 ? 1 : norm < 0.66 ? 2 : 3;
  },
};
