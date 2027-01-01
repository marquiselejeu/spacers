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
  sortie_roc: ['roc', 'Groupe ennemi repéré. Je m’en occupe, garde le cap.'],
  sortie_etincelle: ['etincelle', 'Ceux-là sont à moi ! Je reviens tout de suite !'],
  sortie_boulon: ['boulon', 'Bon… j’y vais. Si je ne reviens pas, mon sandwich est à vous.'],
  back_roc: ['roc', 'Secteur nettoyé. Je reprends ma place.'],
  back_etincelle: ['etincelle', 'Trop facile ! Je reviens en formation.'],
  back_boulon: ['boulon', 'Je suis vivant ! Retour en formation.'],
  flank_left: ['roc', 'Contacts sur notre gauche ! Vire à gauche, Comète 1 !'],
  flank_right: ['etincelle', 'Ça arrive par la droite ! On vire !'],
  vig_hit: ['varga', 'Ici Phare, nous sommes touchés ! Dégagez ces bombardiers !'],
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
  m2_start_varga: ['varga', 'Le convoi est sous votre protection. Restez près des cargos.'],
  m2_start_et: ['etincelle', 'Trois cargos, trois ailiers. Ça me paraît équitable.'],
  m2_start_bo: ['boulon', 'Les cargos, c’est les grosses boîtes en dessous. Ne tirez pas dessus.'],
  m2_wave: ['roc', 'Ils arrivent par vagues. Ne les laissez pas approcher du convoi.'],
  m2_darts: ['varga', 'Des dards arrivent par l’arrière !'],
  m2_mines: ['boulon', 'Champ de mines ! Tirez dessus avant qu’elles approchent !'],
  m2_boss: ['varga', 'Croiseur de la Nuée en approche. Il vise le convoi. Détruisez ses tourelles.'],
  m2_boss2: ['etincelle', 'Il est énorme ! Il est parfait. On y va !'],
  m2_laser: ['roc', 'Attention, il charge un rayon. Quand la ligne rouge se fige, dégage !'],
  m2_core: ['boulon', 'Ses tourelles sont HS ! Visez le réacteur central !'],
  m2_win: ['varga', 'Croiseur détruit. Le convoi atteint le Vigilant. Bravo, Comète.'],

  // --- mission 3 ---
  m3_start_varga: ['varga', 'Vous entrez dans la nébuleuse d’Orphée. Plus de communication avec la flotte après ce point. Phare reste avec vous.'],
  m3_start_roc: ['roc', 'Pour les colonies, Comète.'],
  m3_start_et: ['etincelle', 'Pour les colonies !'],
  m3_start_bo: ['boulon', 'Pour les colonies… et pour mon sandwich.'],
  m3_arches: ['roc', 'Ces arches sont à eux. Suivez-les, elles mènent au cœur.'],
  m3_swarm: ['varga', 'Essaim massif. Tout ce qu’ils ont. Tenez la ligne !'],
  m3_boss: ['varga', 'La voilà. La Reine-Prisme. Détruisez ses cristaux d’alimentation.'],
  m3_reine1: ['reine', 'Petites lumières… vous brillerez pour moi.'],
  m3_reine2: ['reine', 'Vous ne faites que retarder la Nuée.'],
  m3_core: ['etincelle', 'Son cœur est exposé ! Tout le monde, feu !'],
  m3_win: ['varga', 'La Reine-Prisme est tombée ! La Nuée se disloque sur tous les fronts !'],
  m3_win_et: ['etincelle', 'On a gagné ! On a gagné !'],
  m3_win_roc: ['roc', 'Bien joué, Comète 1. Bien joué.'],
  m3_win_bo: ['boulon', 'On peut rentrer maintenant ? J’ai un sandwich qui m’attend.'],

  // --- mission 4 : les brouilleurs de Tessel ---
  m4_start_varga: ['varga', 'Comète, vous entrez dans la zone brouillée. Je vous entends encore, mais mal.'],
  m4_start_bo: ['boulon', 'Quatre brouilleurs. Cassez-les dans l’ordre que vous voulez, je ne suis pas difficile.'],
  m4_start_et: ['etincelle', 'Ils ont posé des tourelles autour ! Trop mignon.'],
  m4_half: ['boulon', 'Le signal revient. J’entends même la musique du mess.'],
  m4_trap: ['roc', 'C’était trop facile. Restez groupés.'],
  m4_boss: ['varga', 'Contact unique, très rapide. C’est leur meilleur pilote. Nous l’appelons le Spectre.'],
  m4_boss2: ['etincelle', 'Il vole comme nous… Comète 1, il est pour toi !'],
  m4_core: ['roc', 'Ses ailes sont en miettes, son cœur est à nu. Finis-le !'],
  m4_win: ['varga', 'Le Spectre est abattu. Je vous reçois de nouveau cinq sur cinq, Comète.'],
  m4_win_roc: ['roc', 'Joli duel. J’ai failli applaudir.'],

  // --- mission 5 : le Vigilant en flammes ---
  m5_start_varga: ['varga', 'Ici Phare. Le Vigilant est attaqué, nos boucliers tombent. À tous les Comètes, défendez la maison !'],
  m5_start_roc: ['roc', 'On est là, Commandante. Personne ne touche au Vigilant.'],
  m5_colosse: ['boulon', 'Les gros violets, ce sont des Colosses. Des bombardiers. Visez-les d’abord !'],
  m5_hives: ['varga', 'Des ruches se déploient tout près de la coque. Éliminez-les.'],
  m5_hold: ['varga', 'Nos réacteurs redémarrent. Il nous faut une minute. Tenez-les à distance !'],
  m5_hold_et: ['etincelle', 'Une minute ? On vous en donne deux !'],
  m5_boss: ['varga', 'Un second croiseur ! Il se place pour nous achever. Arrêtez-le !'],
  m5_win: ['varga', 'Le Vigilant tient bon. Grâce à vous, nous avons encore une maison.'],
  m5_win_bo: ['boulon', 'Mon atelier est intact ! Enfin, pas plus cassé qu’avant.'],

  // --- patrouille sans fin ---
  pat_start: ['varga', 'Patrouille libre, Comète. Tenez aussi longtemps que possible.'],
  pat_start_et: ['etincelle', 'Pas de limite ? Oh, j’adore ce boulot.'],

  // --- entraînement ---
  t_hello: ['varga', 'Bienvenue au simulateur, Comète 1. Nous allons revoir les bases.'],
  t_fire: ['roc', 'Place le viseur près du drone. Quand il devient rouge, tire.'],
  t_boost: ['etincelle', 'Et maintenant, plein gaz !'],
  t_uturn: ['roc', 'Dans l’espace, l’ennemi vient de partout. Apprends à te retourner.'],
  t_roll: ['boulon', 'Le tonneau renvoie les tirs. Ne me demandez pas pourquoi, ça marche.'],
  t_bomb: ['etincelle', 'Mon moment préféré. Fais tout sauter !'],
  t_wing: ['varga', 'Dernier exercice. Vos ailiers comptent sur vous.'],
  t_end: ['varga', 'Très bien, Comète 1. Vous êtes prêt pour le combat.'],

  // --- atelier ---
  shop_hello: ['boulon', 'Bienvenue à l’atelier ! Touchez à tout, sauf au sandwich.'],
  shop_buy: ['boulon', 'Excellent choix. Je le monte tout de suite.'],
  shop_poor: ['boulon', 'Il manque des éclats. Revenez avec les poches pleines.'],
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
  m4_boss: 'varga-alerte', m5_start_varga: 'varga-alerte', m5_boss: 'varga-alerte', vig_hit: 'varga-alerte', m4_trap: 'roc-danger', m4_win_roc: 'roc-content', m4_boss2: 'etincelle-attaque', m4_start_et: 'etincelle-attaque', m4_half: 'boulon-soulage', m5_win_bo: 'boulon-soulage', m5_colosse: 'boulon-concentre', m5_hold_et: 'etincelle-attaque', pat_start_et: 'etincelle-attaque', t_boost: 'etincelle-attaque', t_bomb: 'etincelle-attaque', t_roll: 'boulon-concentre', t_end: 'varga-fiere', m4_win: 'varga-fiere', m5_win: 'varga-fiere', shop_hello: 'boulon', shop_buy: 'boulon-soulage', shop_poor: 'boulon-concentre', m4_debrief: 'varga-fiere', m5_debrief: 'varga-fiere', fail_vigilant: 'varga-alerte',
  m1_win: 'varga-fiere', m2_win: 'varga-fiere', m3_win: 'varga-fiere', m1_debrief: 'varga-fiere', m2_debrief: 'varga-fiere', m3_debrief: 'varga-fiere',
};

// ---------------------------------------------------------------- missions
// Chaque mission enchaîne des phases. Types de phase :
//   reach   : rejoindre le point « at »
//   waves   : éliminer toutes les vagues
//   destroy : détruire les structures de « targets »
//   defend  : tenir « time » secondes
//   boss    : vaincre le boss
// Vague : { t: secondes, k: type d'ennemi, n: nombre, from: direction, tgt: 'ally' pour viser les alliés }
// « id » sert aux répliques, aux illustrations et aux scores ; l'ordre de la campagne est celui de la liste.
const w = (t, k, n, from, tgt) => ({ t, k, n, from, tgt });

export const MISSIONS = [
  {
    id: 1, name: 'Ceinture de Méros', place: 'Système Kepler-Halo · ceinture de Méros', music: 'm1',
    look: { sky1: '#0b1a3a', sky2: '#3a0d4a', neb1: '#1f6fb0', neb2: '#b0287a', fog: '#0b1430', rocks: 0.9, planet: '#c86b3c' },
    briefing: [
      'Escadrille Comète, ici Phare.',
      'Il y a six heures, la Nuée a franchi le bouclier de la ceinture de Kepler-Halo. Ses éclaireurs se cachent dans la ceinture de Méros, à portée de nos colonies minières.',
      'Votre mission : fouiller le champ d’astéroïdes, détruire leurs ruches et débusquer leur sentinelle.',
      'Couvrez-vous les uns les autres. Bonne chasse, Comète.',
    ],
    objectives: ['Éliminer les éclaireurs', 'Détruire les trois ruches', 'Abattre la Sentinelle de la Nuée'],
    debrief: 'La ceinture de Méros est dégagée. Mais avant de tomber, la Sentinelle a émis un signal vers l’extérieur du système. Quelque chose arrive.',
    ranks: [58000, 46000, 34000],
    phases: [
      { type: 'reach', goal: 'Rejoins la ceinture', at: [0, 0, -360], radio: [[1, 'm1_start_roc'], [4, 'm1_start_et'], [7, 'm1_start_bo']], waves: [w(3, 'shard', 4, 'front')] },
      { type: 'waves', goal: 'Élimine les éclaireurs', radio: [[0, 'm1_contact'], [7, 'm1_rocks']], waves: [w(0, 'shard', 5, 'front'), w(10, 'shard', 5, 'left'), w(20, 'shard', 6, 'right')], danger: [[14, 'etincelle']] },
      { type: 'destroy', goal: 'Détruis les ruches', radio: [[1, 'm1_pods']], targets: [{ k: 'pod', at: [-150, 10, -330], guard: 2 }, { k: 'pod', at: [150, -20, -390], guard: 3 }, { k: 'pod', at: [30, 40, -60], guard: 3 }] },
      { type: 'waves', goal: 'Repousse la contre-attaque', waves: [w(1, 'dart', 3, 'behind'), w(8, 'shard', 7, 'front'), w(20, 'shard', 8, 'any')], danger: [[14, 'roc']] },
      { type: 'boss', goal: 'Détruis la Sentinelle', boss: 'sentinelle', radio: [[0.5, 'm1_boss'], [6, 'm1_boss2']] },
    ],
    outro: [[1, 'm1_win']],
  },
  {
    id: 2, name: 'Le convoi d’Halo', place: 'Orbite d’Halo-3 · couloir d’évacuation', music: 'm2',
    look: { sky1: '#071a2e', sky2: '#0d3a4a', neb1: '#1aa6b0', neb2: '#6a2aa8', fog: '#06172a', rocks: 0.2, planet: '#3c8cc8' },
    allies: [{ kind: 'cargo', at: [-30, -14, -70], speed: 7 }, { kind: 'cargo', at: [30, -14, -70], speed: 7 }, { kind: 'cargo', at: [0, -22, -125], speed: 7 }],
    briefing: [
      'Comète, le signal de la Sentinelle a attiré une flotte de la Nuée vers Halo-3.',
      'Un convoi de trois cargos évacue les civils de la colonie. Ils sont lents et sans défense. Vous êtes leur seule escorte.',
      'Restez près d’eux et ne laissez rien passer. Si les cargos tombent, des milliers de vies tombent avec eux.',
    ],
    objectives: ['Escorter les trois cargos', 'Garder au moins un cargo intact', 'Détruire le Croiseur-Lame'],
    debrief: 'Le convoi est à l’abri dans les hangars du Vigilant. Les données du croiseur parlent d’un vaisseau-mère, mais un brouillage nous cache sa position. Il vient des mines de Tessel.',
    ranks: [68000, 54000, 40000],
    phases: [
      { type: 'defend', goal: 'Protège le convoi', time: 50, radio: [[1, 'm2_start_varga'], [6, 'm2_start_et'], [10, 'm2_start_bo'], [17, 'm2_wave']], waves: [w(3, 'shard', 5, 'front', 'ally'), w(14, 'shard', 6, 'left', 'ally'), w(26, 'shard', 6, 'right', 'ally'), w(38, 'shard', 6, 'any', 'ally')], danger: [[30, 'boulon']] },
      { type: 'waves', goal: 'Élimine les dards', radio: [[0, 'm2_darts'], [9, 'm2_mines']], waves: [w(0, 'dart', 4, 'behind'), w(8, 'mine', 9, 'front'), w(14, 'dart', 3, 'any', 'ally')] },
      { type: 'waves', goal: 'Arrête les bombardiers', radio: [[1, 'm5_colosse']], waves: [w(0, 'colosse', 2, 'front', 'ally'), w(6, 'shard', 7, 'any', 'ally'), w(20, 'colosse', 2, 'any', 'ally')], danger: [[16, 'etincelle']] },
      { type: 'boss', goal: 'Détruis le Croiseur-Lame', boss: 'croiseur', hp: 0.8, radio: [[0.5, 'm2_boss'], [6, 'm2_boss2']] },
    ],
    outro: [[1, 'm2_win']],
  },
  {
    id: 4, name: 'Les brouilleurs de Tessel', place: 'Lune de Tessel · mines abandonnées', music: 'm4',
    look: { sky1: '#0a2030', sky2: '#3a2408', neb1: '#1a9a8a', neb2: '#c86a1a', fog: '#10202a', rocks: 1, big: 1.25, planet: '#7a8a5a' },
    briefing: [
      'Comète, quatre brouilleurs cachent le vaisseau-mère de la Nuée. Ils sont plantés dans les mines abandonnées de Tessel.',
      'Vous êtes libres de votre route : attaquez-les dans l’ordre qui vous convient. Méfiez-vous des tourelles, elles tirent par rafales.',
      'Un dernier mot. Trois de nos patrouilles ont disparu là-bas, toutes abattues par un seul chasseur. Gardez un œil dans votre dos.',
    ],
    objectives: ['Détruire les quatre brouilleurs', 'Survivre à l’embuscade', 'Vaincre le Spectre en duel'],
    debrief: 'Les brouilleurs sont muets. Le signal est clair : la Reine-Prisme se cache dans la nébuleuse d’Orphée. Mais elle aussi nous a trouvés, et elle fait route vers le Vigilant.',
    ranks: [66000, 54000, 40000],
    phases: [
      { type: 'destroy', goal: 'Détruis les brouilleurs', radio: [[1, 'm4_start_varga'], [6, 'm4_start_bo'], [10, 'm4_start_et'], [45, 'm4_half']], waves: [w(20, 'shard', 4, 'any'), w(48, 'dart', 2, 'behind')], danger: [[34, 'boulon']],
        targets: [{ k: 'node', at: [-170, 10, -210], turrets: 2, guard: 2 }, { k: 'node', at: [180, -30, -250], turrets: 2, guard: 2 }, { k: 'node', at: [-90, 40, -440], turrets: 3, guard: 2 }, { k: 'node', at: [110, 20, 60], turrets: 2, guard: 3 }] },
      { type: 'waves', goal: 'Survis à l’embuscade', radio: [[0, 'm4_trap']], waves: [w(0, 'shard', 7, 'left'), w(7, 'shard', 7, 'right'), w(15, 'dart', 4, 'behind'), w(22, 'colosse', 1, 'front')], danger: [[18, 'roc']] },
      { type: 'boss', goal: 'Gagne le duel contre le Spectre', boss: 'spectre', radio: [[0.5, 'm4_boss'], [7, 'm4_boss2']] },
    ],
    outro: [[1, 'm4_win'], [6, 'm4_win_roc']],
  },
  {
    id: 5, name: 'Le Vigilant en flammes', place: 'Orbite haute de Kepler · flotte alliée', music: 'm5',
    look: { sky1: '#1a0e2a', sky2: '#4a1a10', neb1: '#c84a1a', neb2: '#8a1a5a', fog: '#1a0e1a', rocks: 0.25, planet: '#d89a4a' },
    allies: [{ kind: 'vigilant', at: [70, -24, -210], hp: 560 }],
    briefing: [
      'À tous les Comètes, ceci n’est pas un exercice. La Nuée attaque le Vigilant.',
      'Leurs Colosses visent notre coque. Chaque bombardier que vous arrêtez nous donne quelques secondes de plus.',
      'Nos réacteurs sont à l’arrêt. Tenez jusqu’à leur redémarrage. Et rentrez entiers, il faudra encore une escadrille pour finir cette guerre.',
    ],
    objectives: ['Protéger le Vigilant', 'Détruire les ruches déployées', 'Arrêter le Croiseur-Faux'],
    debrief: 'Le Vigilant est blessé, mais il vole. La Reine-Prisme a jeté ses réserves dans cette attaque : c’est le moment de frapper. Cap sur la nébuleuse d’Orphée.',
    ranks: [78000, 62000, 46000],
    phases: [
      { type: 'waves', goal: 'Repousse l’assaut', radio: [[0.5, 'm5_start_varga'], [7, 'm5_start_roc'], [12, 'm5_colosse']], waves: [w(2, 'shard', 6, 'front', 'ally'), w(11, 'colosse', 2, 'any', 'ally'), w(20, 'shard', 7, 'any', 'ally'), w(30, 'colosse', 2, 'any', 'ally')], danger: [[24, 'etincelle']] },
      { type: 'destroy', goal: 'Détruis les ruches', radio: [[1, 'm5_hives']], targets: [{ k: 'pod', at: [-70, 20, -330], guard: 3 }, { k: 'pod', at: [210, 10, -130], guard: 3 }, { k: 'pod', at: [60, 50, -20], guard: 3 }] },
      { type: 'defend', goal: 'Tiens jusqu’au redémarrage', time: 60, radio: [[0, 'm5_hold'], [6, 'm5_hold_et']], waves: [w(2, 'dart', 3, 'any', 'ally'), w(12, 'colosse', 2, 'any', 'ally'), w(22, 'shard', 8, 'any', 'ally'), w(34, 'colosse', 3, 'any', 'ally'), w(44, 'dart', 3, 'behind')], danger: [[28, 'boulon']] },
      { type: 'boss', goal: 'Arrête le Croiseur-Faux', boss: 'croiseur', name: 'Croiseur-Faux', hp: 1.05, radio: [[0.5, 'm5_boss']] },
    ],
    outro: [[1, 'm5_win'], [6, 'm5_win_bo']],
  },
  {
    id: 3, name: 'Le Cœur de la Nuée', place: 'Nébuleuse d’Orphée · ruche principale', music: 'm3',
    look: { sky1: '#14051f', sky2: '#3d0838', neb1: '#d0208a', neb2: '#3b2ad8', fog: '#1a0620', rocks: 0.45, planet: null, arches: true },
    briefing: [
      'C’est le moment, Comète.',
      'La Reine-Prisme est au cœur de la nébuleuse d’Orphée. Tant qu’elle vit, la Nuée se reconstruira.',
      'Il faudra percer ses défenses, puis détruire ses cristaux d’alimentation avant de viser le cœur.',
      'Je ne vais pas vous mentir : c’est la mission la plus dangereuse de cette guerre. Mais je n’enverrais personne d’autre. Phare, terminé.',
    ],
    objectives: ['Suivre les arches jusqu’à la ruche', 'Détruire les trois nœuds de défense', 'Abattre la Reine-Prisme'],
    debrief: 'Privée de sa reine, la Nuée s’éteint cristal après cristal. Les colonies de Kepler-Halo sont sauvées, et l’escadrille Comète entre dans la légende.',
    ranks: [86000, 70000, 52000],
    phases: [
      { type: 'reach', goal: 'Suis les arches', at: [0, 0, -400], radio: [[1, 'm3_start_varga'], [9, 'm3_arches']], waves: [w(2, 'shard', 7, 'front'), w(8, 'mine', 7, 'front')] },
      { type: 'destroy', goal: 'Détruis les nœuds de défense', radio: [[1, 'm3_start_roc'], [3.5, 'm3_start_et'], [6, 'm3_start_bo']], waves: [w(16, 'dart', 3, 'behind'), w(40, 'colosse', 1, 'any')], danger: [[24, 'roc']],
        targets: [{ k: 'node', at: [-200, 20, -260], turrets: 2, guard: 2 }, { k: 'node', at: [190, -20, -180], turrets: 2, guard: 2 }, { k: 'node', at: [0, 50, -30], turrets: 2, guard: 2 }] },
      { type: 'waves', goal: 'Tiens face à l’essaim', radio: [[0, 'm3_swarm']], waves: [w(0, 'shard', 10, 'front'), w(9, 'shard', 8, 'left'), w(17, 'dart', 4, 'behind'), w(25, 'colosse', 2, 'front'), w(32, 'shard', 10, 'any')], danger: [[20, 'etincelle']] },
      { type: 'boss', goal: 'Abats la Reine-Prisme', boss: 'reine', radio: [[0.5, 'm3_boss'], [6, 'm3_reine1']] },
    ],
    outro: [[1, 'm3_win'], [5, 'm3_win_et'], [7.5, 'm3_win_roc'], [10, 'm3_win_bo']],
  },
];
MISSIONS.forEach((m, i) => (m.ord = i + 1));

// Patrouille sans fin : des vagues de plus en plus dures, un boss toutes les cinq vagues.
const PATROL_BOSS = ['sentinelle', 'spectre', 'croiseur', 'reine'];
export function patrol() {
  const n = (i, a, b) => Math.min(12, Math.round(a + i * b));
  const make = i => {
    const k = i + 1;
    if (k % 5 === 0) { const r = k / 5 - 1; return { type: 'boss', title: `Vague ${k} · boss`, goal: `Vague ${k} · abats le boss`, boss: PATROL_BOSS[r % 4], hp: 0.8 + r * 0.25 }; }
    const waves = [w(1, 'shard', n(i, 4, 0.5), 'front'), w(8, 'shard', n(i, 3, 0.5), 'any')];
    if (k % 3 === 2) waves.push(w(5, 'dart', n(i, 2, 0.2), 'behind'));
    if (k % 3 === 0) waves.push(w(6, 'colosse', n(i, 1, 0.12), 'any'));
    if (k % 4 === 0) waves.push(w(3, 'mine', 7, 'front'));
    if (k > 5) waves.push(w(14, 'dart', n(i, 1, 0.2), 'any'));
    return { type: 'waves', title: `Vague ${k}`, goal: `Vague ${k}`, waves, danger: k % 4 === 3 ? [[9, WINGMEN[k % 3]]] : [], radio: k === 1 ? [[1, 'pat_start'], [5, 'pat_start_et']] : [] };
  };
  return {
    id: 'patrouille', ord: 2, name: 'Patrouille sans fin', place: 'Zone libre', music: 'm5',
    look: { sky1: '#0a1630', sky2: '#1a0a4a', neb1: '#2a7ad0', neb2: '#a02ab0', fog: '#0a1430', rocks: 0.6, planet: '#5a6ac8' },
    phases: [make(0)], endless: make,
  };
}

// Répliques de briefing et de débriefing (identifiants stables pour les voix enregistrées).
for (const m of MISSIONS) {
  m.briefIds = m.briefing.map((txt, i) => { const id = `m${m.id}_brief_${i + 1}`; LINES[id] = ['varga', txt]; return id; });
  m.debriefId = `m${m.id}_debrief`; LINES[m.debriefId] = ['varga', m.debrief];
}
LINES.fail_1 = ['varga', 'Comète 1, on vous perd ! Revenez, c’est un ordre.'];
LINES.fail_convoy = ['varga', 'Le convoi est perdu… On recommence, Comète. On n’abandonne pas.'];
LINES.fail_vigilant = ['varga', 'Coque percée… Évacuation ! Comète, il faut… tout reprendre.'];
LINES.pat_end = ['varga', 'Belle patrouille, Comète 1. Le Vigilant vous ramène à bord.'];
