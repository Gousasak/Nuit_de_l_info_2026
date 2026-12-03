// @ts-nocheck
/**
 * Les bonus du jeu : chacun renvoie à un objet ou une date du passé.
 * `weight` = chance relative d'apparition quand une brique tombe.
 */
export const BONUSES = {
  spoutnik: {
    code: 'SPT',
    year: 1957,
    name: 'Spoutnik-1',
    effect: 'Multiballe',
    color: '#7dd3fc',
    weight: 3,
    text:
      "Le premier satellite artificiel. En jeu : deux balles supplémentaires se mettent en orbite autour du même point.",
  },
  gagarine: {
    code: 'GAG',
    year: 1961,
    name: 'Gagarine',
    effect: 'Balle traversante',
    color: '#e2e8f0',
    weight: 2,
    text:
      "« La Terre est bleue. » Le premier homme dans l'espace traverse le ciel. En jeu : la balle traverse les briques pendant 12 secondes.",
  },
  tchernobyl: {
    code: 'TCH',
    year: 1986,
    name: 'Tchernobyl',
    effect: 'Onde de choc',
    color: '#4ade80',
    weight: 1,
    text:
      "La catastrophe du réacteur n°4. En jeu : une onde de choc pulvérise un groupe de briques au bas du mur.",
  },
  perestroika: {
    code: 'PER',
    year: 1987,
    name: 'Perestroïka',
    effect: 'Temps ralenti',
    color: '#a78bfa',
    weight: 2,
    text:
      "« Reconstruction ». Le temps se relâche. En jeu : la balle ralentit pendant 12 secondes.",
  },
  le_mur: {
    code: 'MUR',
    year: 1989,
    name: 'Le Mur',
    effect: 'Brèche',
    color: '#fbbf24',
    weight: 2,
    text:
      "La chute du mur de Berlin. En jeu : une colonne entière du mur s'effondre d'un coup.",
  },
  javelin: {
    code: 'JAV',
    year: 1996,
    name: 'Javelin',
    effect: 'Tourelle automatique',
    color: '#fb7185',
    weight: 2,
    text:
      "Le missile antichar guidé entre en service. En jeu : la raquette tire automatiquement sur les briques pendant 14 secondes.",
  },
  starlink: {
    code: 'STA',
    year: 2019,
    name: 'Starlink',
    effect: 'Raquette élargie',
    color: '#60a5fa',
    weight: 3,
    text:
      "60 satellites en orbite basse. En jeu : la raquette s'élargit pour capter la liaison pendant 16 secondes.",
  },
};

export const BONUS_IDS = Object.keys(BONUSES);
