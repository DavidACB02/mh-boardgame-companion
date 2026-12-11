/* ============================================================
   HUNTER CLASSES — Definición centralizada de las 14 armas
   Usada por: menu.js, hunters.js, hunting.js
   ============================================================ */

const HUNTER_CLASSES = [
  // Ancient Forest
  { id: 'gs',   name: 'Gran Espada',      set: 'ancient-forest',  icon: '🗡', maxHp: 14, dodge: 3, bg: 'great-sword' },
  { id: 'sns',  name: 'Espada y Escudo',  set: 'ancient-forest',  icon: '⚔', maxHp: 12, dodge: 4, bg: 'sword-shield' },
  { id: 'db',   name: 'Dagas Dobles',     set: 'ancient-forest',  icon: '🔱', maxHp: 12, dodge: 5, bg: 'dual-blades' },
  { id: 'bow',  name: 'Arco',             set: 'ancient-forest',  icon: '🏹', maxHp: 12, dodge: 4, bg: 'bow' },
  // Wildspire Waste
  { id: 'ig',   name: 'Glaive Insecto',   set: 'wildspire-waste', icon: '🌀', maxHp: 12, dodge: 4, bg: 'insect-glaive' },
  { id: 'lance',name: 'Lanza',            set: 'wildspire-waste', icon: '🔱', maxHp: 14, dodge: 3, bg: 'lance' },
  { id: 'gl',   name: 'Lanza de Pistola', set: 'wildspire-waste', icon: '🔫', maxHp: 14, dodge: 3, bg: 'gunlance' },
  { id: 'ham',  name: 'Martillo',         set: 'wildspire-waste', icon: '🔨', maxHp: 14, dodge: 3, bg: 'hammer' },
  // Hunters Arsenal
  { id: 'hh',   name: 'Cuerno de Caza',   set: 'hunters-arsenal', icon: '📯', maxHp: 12, dodge: 3, bg: 'hunting-horn' },
  { id: 'sa',   name: 'Hacha de Cambio',  set: 'hunters-arsenal', icon: '🪓', maxHp: 12, dodge: 4, bg: 'switch-axe' },
  { id: 'cb',   name: 'Filo Cargado',     set: 'hunters-arsenal', icon: '⚡', maxHp: 14, dodge: 3, bg: 'charge-blade' },
  { id: 'lbg',  name: 'Ballesta Ligera',  set: 'hunters-arsenal', icon: '🏹', maxHp: 10, dodge: 5, bg: 'light-bowgun' },
  { id: 'hbg',  name: 'Ballesta Pesada',  set: 'hunters-arsenal', icon: '🎯', maxHp: 10, dodge: 4, bg: 'heavy-bowgun' },
  { id: 'ls',   name: 'Espada Larga',     set: 'hunters-arsenal', icon: '🗡', maxHp: 12, dodge: 4, bg: 'longsword' },
];

const SET_LABELS = {
  'ancient-forest':  'Bosque Ancestral',
  'wildspire-waste': 'Páramo Agreste',
  'hunters-arsenal':  "Arsenal del Cazador",
};
