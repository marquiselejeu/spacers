// Atelier de Boulon : améliorations, armes, livrées. Tout se règle ici.
export const UPGRADES = [
  { id: 'shield', name: 'Bouclier renforcé', desc: '+25 points de bouclier par niveau.', cost: [300, 600, 1100, 1800] },
  { id: 'power', name: 'Lasers surchargés', desc: '+20 % de dégâts par niveau, toutes armes.', cost: [350, 700, 1300, 2100] },
  { id: 'engine', name: 'Moteurs Lance-R', desc: 'Vitesse et virages améliorés de 8 % par niveau.', cost: [250, 550, 1000, 1600] },
  { id: 'boost', name: 'Réservoir de boost', desc: 'Le boost dure 30 % plus longtemps par niveau.', cost: [200, 450, 900] },
  { id: 'bombs', name: 'Râtelier d’armement', desc: 'Une charge secondaire de plus au départ, par niveau.', cost: [300, 700, 1300] },
  { id: 'regen', name: 'Auto-réparation', desc: 'Le bouclier remonte seul après quelques secondes sans dégât.', cost: [500, 1000, 1700] },
  { id: 'wing', name: 'Soutien de l’escadrille', desc: 'Roc, Étincelle et Boulon frappent plus fort et résistent mieux.', cost: [300, 700, 1300] },
];

// cd : délai entre deux tirs, dmg : dégâts par tir. Le bonus « L » ajoute des canons pendant la mission.
export const WEAPONS = [
  { id: 'lance', name: 'Laser Lance', cost: 0, desc: 'Le laser d’origine. Rapide, précis, fiable.', stats: [3, 5, 4], cd: 0.1, dmg: 1, speed: 300, color: 0x8ff4ff, size: 1 },
  { id: 'eventail', name: 'Canon Éventail', cost: 700, desc: 'Une gerbe large qui balaie les essaims à courte portée.', stats: [4, 3, 2], cd: 0.17, dmg: 0.8, speed: 260, life: 0.45, color: 0xffc070, size: 0.9 },
  { id: 'traqueur', name: 'Laser Traqueur', cost: 1200, desc: 'Ses tirs se courbent vers la cible verrouillée.', stats: [2, 4, 5], cd: 0.13, dmg: 0.95, speed: 210, life: 1.1, homing: 4.5, color: 0x9fffb0, size: 1 },
  { id: 'plasma', name: 'Canon Plasma', cost: 1800, desc: 'Lent et lourd. Traverse les ennemis et pulvérise les gros cristaux.', stats: [5, 2, 4], cd: 0.36, dmg: 5.2, speed: 220, life: 1, pierce: true, color: 0xd59aff, size: 2.6 },
];
export const SECONDARIES = [
  { id: 'torpille', name: 'Torpille', cost: 0, desc: 'Une énorme explosion droit devant.' },
  { id: 'essaim', name: 'Missiles Essaim', cost: 900, desc: 'Six missiles qui cherchent chacun leur cible.' },
  { id: 'onde', name: 'Onde de choc', cost: 1100, desc: 'Une onde autour du vaisseau : elle efface les tirs et frappe tout ce qui est proche.' },
];
export const PAINTS = [
  { id: 'origine', name: 'Comète d’origine', cost: 0, hull: 0xe9e4d6, trim: 0x38e8ff },
  { id: 'nuit', name: 'Nuit d’Orphée', cost: 250, hull: 0x2c3c6e, trim: 0xff4fd8 },
  { id: 'braise', name: 'Braise', cost: 250, hull: 0xc24a2e, trim: 0xffd23f },
  { id: 'jade', name: 'Jade', cost: 250, hull: 0x3f9a78, trim: 0xd8ffe8 },
  { id: 'legende', name: 'Légende', cost: 1500, hull: 0xe0b040, trim: 0xffffff },
];

export const level = (save, id) => save.up?.[id] || 0;
export const owns = (save, id) => id === 'lance' || id === 'torpille' || id === 'origine' || (save.owned || []).includes(id);

// Caractéristiques du vaisseau calculées depuis la sauvegarde.
export function loadout(save) {
  const l = id => level(save, id);
  return {
    maxShield: 100 + 25 * l('shield'),
    power: 1 + 0.2 * l('power'),
    engine: 1 + 0.08 * l('engine'),
    boost: 1 + 0.3 * l('boost'),
    bombs: 2 + l('bombs'),
    regen: 2.5 * l('regen'),
    wing: 1 + 0.35 * l('wing'),
    weapon: WEAPONS.find(w => w.id === save.main && owns(save, w.id)) || WEAPONS[0],
    secondary: SECONDARIES.find(w => w.id === save.sec && owns(save, w.id)) || SECONDARIES[0],
    paint: PAINTS.find(p => p.id === save.paint && owns(save, p.id)) || PAINTS[0],
  };
}
