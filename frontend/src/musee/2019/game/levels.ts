// @ts-nocheck
/** Motifs de briques : # = 1 coup, = = 2 coups, % = 3 coups, X = indestructible. */

const GLYPHS = {
  2: ['###', '..#', '###', '#..', '###'],
  0: ['###', '#.#', '#.#', '#.#', '###'],
  1: ['..#', '.##', '..#', '..#', '###'],
  9: ['###', '#.#', '###', '..#', '###'],
};

function textPattern(text) {
  const rows = Array.from({ length: 5 }, () => []);
  [...text].forEach((char, index) => {
    const glyph = GLYPHS[char];
    if (!glyph) return;
    if (index > 0) rows.forEach((row) => row.push('.'));
    glyph.forEach((line, y) => rows[y].push(line));
  });
  return rows.map((row) => row.join(''));
}

const TRYZUB = [
  '.....#...#.....',
  '.....#.#.#.....',
  '.....#.#.#.....',
  '.#...#.#.#...#.',
  '.##..#.#.#..##.',
  '..#..#.#.#..#..',
  '..##.#.#.#.##..',
  '...=========...',
  '......%%%......',
  '.....=======...',
];

const TOURNESOL = [
  '.......#.......',
  '.....#.#.#.....',
  '.....#.#.#.....',
  '...#...#...#...',
  '..##..%%%..##..',
  '.#.#.%%%%%.#.#.',
  '..##..%%%..##..',
  '...#...#...#...',
  '.....#.#.#.....',
  '.....#.#.#.....',
  '.......#.......',
];

export const LEVELS = [
  {
    id: 'annee',
    roman: 'I',
    title: "L'année 2019",
    subtitle: 'Un mur de dates. Quatre chiffres, cinq lignes, une décennie qui bascule.',
    pattern: textPattern('2019'),
    colors: { 1: '#2f6fd0', 2: '#ffd166', 3: '#b45309' },
    brickH: 32,
    top: 118,
    marginX: 56,
    speed: 360,
    dropRate: 0.18,
  },
  {
    id: 'trident',
    roman: 'II',
    title: 'Le trident',
    subtitle: "Les armoiries traversent les siècles, indifférentes aux régimes.",
    pattern: TRYZUB,
    colors: { 1: '#3d7bd6', 2: '#ffd166', 3: '#c2410c' },
    brickH: 24,
    top: 96,
    marginX: 72,
    speed: 400,
    dropRate: 0.16,
  },
  {
    id: 'tournesol',
    roman: 'III',
    title: 'Le tournesol',
    subtitle: 'La fleur des champs. Elle pousse dans les sols les plus durs.',
    pattern: TOURNESOL,
    colors: { 1: '#ffca4f', 2: '#f0a93b', 3: '#8a5a1b' },
    brickH: 24,
    top: 100,
    marginX: 72,
    speed: 440,
    dropRate: 0.14,
  },
];
