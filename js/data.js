// Données du jeu : personnages, répliques radio, missions.
// Tout le texte est ici pour pouvoir le modifier sans toucher au moteur.

export const CAST = {
  varga:     { name: 'Cdt Hélène Varga', call: 'Phare',     color: '#8fd3ff', pitch: 0.85, rate: 1.0 },
  roc:       { name: 'Bastien Kade',     call: 'Roc · Comète 2',       color: '#5fe08a', pitch: 0.55, rate: 0.95 },
  etincelle: { name: 'Lina Sato',        call: 'Étincelle · Comète 3', color: '#ff9a3c', pitch: 1.45, rate: 1.12 },
  boulon:    { name: 'Oskar Brandt',     call: 'Boulon · Comète 4',    color: '#ffd23f', pitch: 1.15, rate: 1.2 },
  reine:     { name: 'Reine-Prisme',     call: 'La Nuée',              color: '#ff4fd8', pitch: 0.1,  rate: 0.8 },
};

export const WINGMEN = ['roc', 'etincelle', 'boulon'];

// Chaque réplique a un identifiant stable : un fichier assets/voices/<id>.mp3
// listé dans assets/voices/manifest.json remplacera la voix synthétique.
export const LINES = {
  // --- répliques génériques de combat (pools) ---
  praise_roc: ['roc', 'Beau tir, Comète 1.'],
  praise_etincelle: ['etincelle', 'Wouah ! T’as vu ça ? Joli !'],
  praise_boulon: ['boulon', 'Impact confirmé. Du travail propre.'],
  streak_roc: ['roc', 'Continue comme ça, tu les tiens.'],
  streak_etincelle: ['etincelle', 'Hé ! Laisse-nous-en un peu !'],
  streak_boulon: ['boulon', 'Mes capteurs n’arrivent plus à compter !'],
  wkill_roc: ['roc', 'Un de moins.'],
  wkill_etincelle: ['etincelle', 'Et un pour Étincelle !'],
  wkill_boulon: ['boulon', 'Touché ! Enfin, je crois. Oui, touché !'],
  hurt_roc: ['roc', 'Comète 1, ton bouclier faiblit. Fais attention.'],
  hurt_boulon: ['boulon', 'Ton bouclier clignote, c’est jamais bon signe !'],
  low_varga: ['varga', 'Comète 1, bouclier critique. Récupérez une cellule de réparation.'],
  low_etincelle: ['etincelle', 'Tiens bon, on te couvre !'],
  pick_laser: ['boulon', 'Module laser récupéré ! Je l’ai calibré moi-même.'],
  pick_shield: ['boulon', 'Cellule de bouclier. Ça va mieux ?'],
  pick_bomb: ['roc', 'Torpille chargée. Garde-la pour les gros.'],
  bomb_etincelle: ['etincelle', 'Boum ! J’adore quand tu fais ça !'],
  bomb_boulon: ['boulon', 'Attention les oreilles !'],
  danger_roc: ['roc', 'Comète 1, j’ai un dard dans mes six heures. Dégage-le !'],
  danger_etincelle: ['etincelle', 'Il me colle ! Il me colle ! Débarrasse-moi de lui !'],
  danger_boulon: ['boulon', 'Euh, chef ? J’ai un invité indésirable derrière moi !'],
  saved_roc: ['roc', 'Merci. Je t’en dois une.'],
  saved_etincelle: ['etincelle', 'Trop fort ! Je te revaudrai ça !'],
  saved_boulon: ['boulon', 'Ouf ! Je vais pouvoir respirer à nouveau.'],
  hit_roc: ['roc', 'Il m’a eu. Ça tient encore.'],
  hit_etincelle: ['etincelle', 'Aïe ! Ma dérive est touchée !'],
  hit_boulon: ['boulon', 'Il m’a touché ! Bon… c’est superficiel. Je crois.'],
  out_roc: ['roc', 'Je décroche, je rentre au Vigilant. Bonne chasse.'],
  out_etincelle: ['etincelle', 'Plus de moteur gauche, je rentre ! Désolée !'],
  out_boulon: ['boulon', 'Tout est en panne, je rentre. Ne cassez rien sans moi !'],
  sortie_roc: ['roc', 'Groupe ennemi sur notre flanc. Je m’en occupe, garde le cap.'],
  sortie_etincelle: ['etincelle', 'Ceux-là sont à moi ! Je reviens tout de suite !'],
  sortie_boulon: ['boulon', 'Bon… j’y vais. Si je ne reviens pas, mon sandwich est à vous.'],
  back_roc: ['roc', 'Secteur nettoyé. Je reprends ma place.'],
  back_etincelle: ['etincelle', 'Trop facile ! Je reviens en formation.'],
  back_boulon: ['boulon', 'Je suis vivant ! Retour en formation.'],
  flank_left: ['roc', 'Contacts sur notre gauche ! Vire à gauche, Comète 1 !'],
  flank_right: ['etincelle', 'Ça arrive par la droite ! On vire !'],
  m1_turn: ['varga', 'Comète 1, pour virer, poussez contre le bord de votre écran. L’escadrille vous suit.'],
  cargo_hit: ['varga', 'Un cargo est pris pour cible ! Couvrez le convoi !'],
  cargo_lost: ['varga', 'Nous avons perdu un cargo…'],

  // --- mission 1 ---
  m1_start_roc: ['roc', 'Comète, en formation. Comète 1, tu as la tête.'],
  m1_start_et: ['etincelle', 'Enfin un peu d’action !'],
  m1_start_bo: ['boulon', 'Petit rappel : les astéroïdes, ça ne se traverse pas.'],
  m1_contact: ['varga', 'Signatures multiples droit devant. Ils vous ont repérés.'],
  m1_rocks: ['roc', 'Gros cailloux en approche. Tirez dedans, ils éclatent.'],
  m1_pods: ['boulon', 'Ces grosses ruches pondent des drones. Visez-les en priorité !'],
  m1_boss: ['varga', 'Grosse signature cristalline. C’est leur Sentinelle. Visez les cristaux lumineux.'],
  m1_boss2: ['boulon', 'C’est… beaucoup plus gros que sur les schémas.'],
  m1_core: ['roc', 'Les cristaux sont tombés, le cœur est à nu. Feu !'],
  m1_win: ['varga', 'Sentinelle détruite. Beau travail, Comète. Rentrez au Vigilant.'],

  // --- mission 2 ---
  m2_start_varga: ['varga', 'Le convoi est sous votre protection. Restez au-dessus des cargos.'],
  m2_start_et: ['etincelle', 'Trois cargos, trois ailiers. Ça me paraît équitable.'],
  m2_start_bo: ['boulon', 'Les cargos, c’est les grosses boîtes en dessous. Ne tirez pas dessus.'],
  m2_wave: ['roc', 'Ils arrivent par vagues. Ne les laissez pas approcher du convoi.'],
  m2_darts: ['varga', 'Des dards arrivent par l’arrière !'],
  m2_mines: ['boulon', 'Champ de mines ! Tirez dessus avant qu’elles approchent !'],
  m2_boss: ['varga', 'Croiseur de la Nuée en approche. Il vise le convoi. Détruisez ses tourelles.'],
  m2_boss2: ['etincelle', 'Il est énorme ! Il est parfait. On y va !'],
  m2_laser: ['roc', 'Attention, il charge un rayon. Esquive quand la ligne rouge s’allume.'],
  m2_core: ['boulon', 'Ses tourelles sont HS ! Visez le réacteur central !'],
  m2_win: ['varga', 'Croiseur détruit. Le convoi atteint le Vigilant. Bravo, Comète.'],

  // --- mission 3 ---
  m3_start_varga: ['varga', 'Vous entrez dans la nébuleuse d’Orphée. Plus de communication avec la flotte après ce point. Phare reste avec vous.'],
  m3_start_roc: ['roc', 'Pour les colonies, Comète.'],
  m3_start_et: ['etincelle', 'Pour les colonies !'],
  m3_start_bo: ['boulon', 'Pour les colonies… et pour mon sandwich.'],
  m3_arches: ['roc', 'Leur structure forme un tunnel. Restez au centre.'],
  m3_swarm: ['varga', 'Essaim massif. Tout ce qu’ils ont. Tenez la ligne !'],
  m3_boss: ['varga', 'La voilà. La Reine-Prisme. Détruisez ses cristaux d’alimentation.'],
  m3_reine1: ['reine', 'Petites lumières… vous brillerez pour moi.'],
  m3_reine2: ['reine', 'Vous ne faites que retarder la Nuée.'],
  m3_core: ['etincelle', 'Son cœur est exposé ! Tout le monde, feu !'],
  m3_win: ['varga', 'La Reine-Prisme est tombée ! La Nuée se disloque sur tous les fronts !'],
  m3_win_et: ['etincelle', 'On a gagné ! On a gagné !'],
  m3_win_roc: ['roc', 'Bien joué, Comète 1. Bien joué.'],
  m3_win_bo: ['boulon', 'On peut rentrer maintenant ? J’ai un sandwich qui m’attend.'],
};

// Expression du portrait selon la réplique (fichier assets/portraits/<valeur>.jpg).
export const MOOD = {
  praise_roc: 'roc-content', streak_roc: 'roc-content', saved_roc: 'roc-content', m3_win_roc: 'roc-content',
  danger_roc: 'roc-danger', hit_roc: 'roc-danger', out_roc: 'roc-danger',
  streak_etincelle: 'etincelle-attaque', bomb_etincelle: 'etincelle-attaque', m2_boss2: 'etincelle-attaque', m3_core: 'etincelle-attaque', m3_start_et: 'etincelle-attaque',
  danger_etincelle: 'etincelle-touchee', hit_etincelle: 'etincelle-touchee', out_etincelle: 'etincelle-touchee',
  saved_boulon: 'boulon-soulage', m3_win_bo: 'boulon-soulage', pick_laser: 'boulon-concentre', pick_shield: 'boulon-concentre',
  m1_pods: 'boulon-concentre', m1_boss2: 'boulon-concentre', m2_core: 'boulon-concentre', m2_mines: 'boulon-concentre', wkill_boulon: 'boulon-concentre',
  sortie_etincelle: 'etincelle-attaque', sortie_boulon: 'boulon-concentre', back_roc: 'roc-content', back_boulon: 'boulon-soulage', flank_left: 'roc-danger', flank_right: 'etincelle-attaque', low_varga: 'varga-alerte', cargo_hit: 'varga-alerte', cargo_lost: 'varga-alerte', m2_darts: 'varga-alerte', m3_swarm: 'varga-alerte',
  m1_boss: 'varga-alerte', m2_boss: 'varga-alerte', m3_boss: 'varga-alerte', fail_1: 'varga-alerte', fail_convoy: 'varga-alerte',
  m1_win: 'varga-fiere', m2_win: 'varga-fiere', m3_win: 'varga-fiere', m1_debrief: 'varga-fiere', m2_debrief: 'varga-fiere', m3_debrief: 'varga-fiere',
};

// Petits utilitaires pour écrire les timelines.
const W = (t, pattern, opts = {}) => ({ t, type: 'wave', pattern, ...opts });
const R = (t, id) => ({ t, type: 'radio', id });

export const MISSIONS = [
  {
    id: 1,
    name: 'Ceinture de Méros',
    place: 'Système Kepler-Halo · ceinture de Méros',
    look: { sky1: '#0b1a3a', sky2: '#3a0d4a', neb1: '#1f6fb0', neb2: '#b0287a', fog: '#0b1430', rocks: 1.0, planet: '#c86b3c' },
    briefing: [
      'Escadrille Comète, ici Phare.',
      'Il y a six heures, la Nuée a franchi le bouclier de la ceinture de Kepler-Halo. Ses éclaireurs se cachent dans la ceinture de Méros, à portée de nos colonies minières.',
      'Votre mission : traverser le champ d’astéroïdes, détruire tout ce qui brille en magenta et repérer leur sentinelle.',
      'Restez groupés et couvrez-vous les uns les autres. Bonne chasse, Comète.',
    ],
    objectives: ['Traverser la ceinture de Méros', 'Détruire la Sentinelle de la Nuée', 'Garder l’escadrille en vol'],
    debrief: 'La ceinture de Méros est dégagée. Mais avant de tomber, la Sentinelle a émis un signal vers l’extérieur du système. Quelque chose arrive.',
    ranks: [60000, 42000, 26000],
    boss: 'sentinelle',
    events: [
      R(1, 'm1_start_roc'), R(4, 'm1_start_et'), R(7, 'm1_start_bo'),
      W(4, 'v', { n: 5 }),
      W(9, 'line', { n: 6, y: 2 }),
      W(12, 'asteroids', { n: 5 }), R(12, 'm1_rocks'),
      W(15, 'sine', { n: 8, x: -5 }),
      W(18, 'sine', { n: 8, x: 5 }),
      R(21, 'm1_contact'),
      W(22, 'hover', { n: 4 }),
      W(27, 'circle', { n: 8 }),
      { t: 30, type: 'danger', who: 'etincelle' },
      W(31, 'asteroids', { n: 7 }),
      R(33, 'm1_turn'), W(35.5, 'hover', { n: 4, side: 'left' }),
      W(35, 'v', { n: 7 }),
      W(38, 'swarm', { n: 10 }),
      W(42, 'pods', { n: 1 }), R(42, 'm1_pods'),
      W(46, 'line', { n: 7, y: -3 }),
      W(49, 'hover', { n: 5 }),
      W(53, 'asteroids', { n: 9 }),
      { t: 55, type: 'danger', who: 'roc' },
      W(57, 'circle', { n: 10 }),
      W(61, 'darts', { n: 3 }),
      W(64, 'swarm', { n: 14 }),
      W(66.5, 'hover', { n: 5, side: 'right' }),
      W(68, 'pods', { n: 2 }),
      W(72, 'sine', { n: 10, x: 0 }),
      W(76, 'asteroids', { n: 8 }),
      W(79, 'hover', { n: 6 }),
      { t: 86, type: 'boss', boss: 'sentinelle' }, R(86, 'm1_boss'), R(90, 'm1_boss2'),
      R(1, 'm1_win'),
    ],
  },
  {
    id: 2,
    name: 'Le convoi d’Halo',
    place: 'Orbite d’Halo-3 · couloir d’évacuation',
    look: { sky1: '#071a2e', sky2: '#0d3a4a', neb1: '#1aa6b0', neb2: '#6a2aa8', fog: '#06172a', rocks: 0.35, planet: '#3c8cc8', convoy: true },
    briefing: [
      'Comète, le signal de la Sentinelle a attiré une flotte de la Nuée vers Halo-3.',
      'Un convoi de trois cargos évacue les civils de la colonie. Ils sont lents et sans défense. Vous êtes leur seule escorte.',
      'Restez au-dessus d’eux et ne laissez rien passer. Si les cargos tombent, des milliers de vies tombent avec eux.',
    ],
    objectives: ['Escorter les trois cargos', 'Garder au moins un cargo intact', 'Détruire le Croiseur-Lame'],
    debrief: 'Le convoi est à l’abri dans les hangars du Vigilant. Les scans du croiseur révèlent l’origine de la Nuée : un vaisseau-mère caché dans la nébuleuse d’Orphée. La Reine-Prisme.',
    ranks: [75000, 52000, 32000],
    boss: 'croiseur',
    events: [
      R(1, 'm2_start_varga'), R(5, 'm2_start_et'), R(8, 'm2_start_bo'),
      W(5, 'v', { n: 7, target: 'cargo' }),
      W(10, 'line', { n: 8, y: 0, target: 'cargo' }),
      R(13, 'm2_wave'),
      W(14, 'hover', { n: 5, target: 'cargo' }),
      W(19, 'circle', { n: 10 }),
      W(23, 'darts', { n: 4 }), R(22, 'm2_darts'),
      { t: 27, type: 'danger', who: 'boulon' },
      W(28, 'swarm', { n: 12, target: 'cargo' }),
      W(32, 'mines', { n: 10 }), R(31, 'm2_mines'),
      W(37, 'pods', { n: 2 }),
      W(39, 'hover', { n: 5, side: 'right' }),
      W(41, 'sine', { n: 10, x: -4, target: 'cargo' }),
      W(43, 'sine', { n: 10, x: 4, target: 'cargo' }),
      W(47, 'hover', { n: 7, target: 'cargo' }),
      { t: 51, type: 'danger', who: 'etincelle' },
      W(52, 'darts', { n: 5 }),
      W(56, 'mines', { n: 12 }),
      W(60, 'swarm', { n: 16, target: 'cargo' }),
      W(65, 'circle', { n: 12 }),
      W(63, 'hover', { n: 6, side: 'left' }),
      W(68, 'pods', { n: 2 }),
      W(72, 'v', { n: 9, target: 'cargo' }),
      W(75, 'hover', { n: 8, target: 'cargo' }),
      { t: 78, type: 'danger', who: 'roc' },
      W(80, 'darts', { n: 5 }),
      { t: 88, type: 'boss', boss: 'croiseur' }, R(88, 'm2_boss'), R(92, 'm2_boss2'),
      R(1, 'm2_win'),
    ],
  },
  {
    id: 3,
    name: 'Le Cœur de la Nuée',
    place: 'Nébuleuse d’Orphée · ruche principale',
    look: { sky1: '#14051f', sky2: '#3d0838', neb1: '#d0208a', neb2: '#3b2ad8', fog: '#1a0620', rocks: 0.5, planet: null, arches: true },
    briefing: [
      'C’est le moment, Comète.',
      'La Reine-Prisme est au cœur de la nébuleuse d’Orphée. Tant qu’elle vit, la Nuée se reconstruira.',
      'Il faudra traverser ses défenses, puis détruire ses cristaux d’alimentation avant de viser le cœur.',
      'Je ne vais pas vous mentir : c’est la mission la plus dangereuse de cette guerre. Mais je n’enverrais personne d’autre. Phare, terminé.',
    ],
    objectives: ['Traverser la ruche de la Nuée', 'Détruire les cristaux de la Reine-Prisme', 'Abattre la Reine-Prisme'],
    debrief: 'Privée de sa reine, la Nuée s’éteint cristal après cristal. Les colonies de Kepler-Halo sont sauvées, et l’escadrille Comète entre dans la légende.',
    ranks: [95000, 66000, 40000],
    boss: 'reine',
    events: [
      R(1, 'm3_start_varga'), R(9, 'm3_start_roc'), R(11.5, 'm3_start_et'), R(14, 'm3_start_bo'),
      W(5, 'swarm', { n: 10 }),
      W(9, 'circle', { n: 10 }),
      R(17, 'm3_arches'),
      W(14, 'sine', { n: 12, x: 0 }),
      W(18, 'hover', { n: 6 }),
      W(22, 'darts', { n: 4 }),
      { t: 25, type: 'danger', who: 'roc' },
      W(26, 'mines', { n: 10 }),
      W(30, 'pods', { n: 2 }),
      W(34, 'v', { n: 9 }),
      W(32, 'hover', { n: 6, side: 'left' }),
      W(37, 'circle', { n: 14 }),
      W(41, 'asteroids', { n: 8 }),
      W(44, 'hover', { n: 8 }),
      { t: 47, type: 'danger', who: 'boulon' },
      R(49, 'm3_swarm'),
      W(50, 'swarm', { n: 22 }),
      W(54, 'darts', { n: 6 }),
      W(57, 'sine', { n: 12, x: -5 }),
      W(58, 'sine', { n: 12, x: 5 }),
      W(62, 'pods', { n: 3 }),
      W(66, 'hover', { n: 9 }),
      W(60, 'hover', { n: 6, side: 'right' }),
      W(76, 'swarm', { n: 10, side: 'left' }),
      { t: 69, type: 'danger', who: 'etincelle' },
      W(70, 'circle', { n: 16 }),
      W(74, 'swarm', { n: 18 }),
      { t: 84, type: 'boss', boss: 'reine' }, R(84, 'm3_boss'), R(89, 'm3_reine1'),
      R(1, 'm3_win'), R(5, 'm3_win_et'), R(7.5, 'm3_win_roc'), R(10, 'm3_win_bo'),
    ],
  },
];

// Les événements situés après l'événement « boss » sont joués une fois le boss vaincu,
// avec un temps relatif à sa destruction.
for (const m of MISSIONS) {
  const bi = m.events.findIndex(e => e.type === 'boss');
  const pre = [], post = [];
  m.events.forEach((e, i) => {
    if (i <= bi) pre.push(e);
    else if (e.t < m.events[bi].t && e.type === 'radio' && e.id.includes('win')) post.push(e);
    else pre.push(e);
  });
  m.timeline = pre.sort((a, b) => a.t - b.t);
  m.outro = post.sort((a, b) => a.t - b.t);
  m.bossTime = m.events[bi].t;
}

// Répliques de briefing et de débriefing (identifiants stables pour les voix enregistrées).
for (const m of MISSIONS) {
  m.briefIds = m.briefing.map((txt, i) => { const id = `m${m.id}_brief_${i + 1}`; LINES[id] = ['varga', txt]; return id; });
  m.debriefId = `m${m.id}_debrief`; LINES[m.debriefId] = ['varga', m.debrief];
}
LINES.fail_1 = ['varga', 'Comète 1, on vous perd ! Revenez, c’est un ordre.'];
LINES.fail_convoy = ['varga', 'Le convoi est perdu… On recommence, Comète. On n’abandonne pas.'];
