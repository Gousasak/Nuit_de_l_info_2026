const layouts = [
  [
    '#############',
    '#S..#.......#',
    '###.#.#####.#',
    '#...#.#...#.#',
    '#.###.#.#.#.#',
    '#.......#...#',
    '#############',
  ],
  [
    '#############',
    '#S....#.....#',
    '#.###.#.###.#',
    '#...#.#...#.#',
    '###.#.###.#.#',
    '#...#.......#',
    '#############',
  ],
  [
    '#############',
    '#S..#.......#',
    '#.#.#.#####.#',
    '#.#...#...#.#',
    '#.#####.#.#.#',
    '#.......#...#',
    '#############',
  ],
]

export const marqueursAnnexes = ['A', 'B', 'C'] as const

export function carte({ layout, mirrorX, mirrorY }: {
  layout: number
  mirrorX: boolean
  mirrorY: boolean
}, escale: number, nombreAnnexes: number) {
  const pattern = layouts[layout]
  const largeur = pattern[0].length + 11 + Math.floor(escale / 3)
  const rows = pattern.map((row) => [...row.padEnd(largeur, '#')])
  const jonction = pattern[0].length - 1
  const entree = jonction + 2
  const distribution = largeur - 5
  const etages = [1, 3, 5]
  const couloir = etages[(escale + layout) % etages.length]
  const lignePortail = etages[(escale + 1) % etages.length]

  function ouvrir(y: number, debut: number, fin: number) {
    rows[y].fill('.', debut, fin + 1)
  }

  ouvrir(2, jonction, entree)
  for (let y = 1; y <= 5; y++) {
    rows[y][entree] = '.'
    rows[y][distribution] = '.'
  }
  ouvrir(couloir, entree, distribution)
  ouvrir(lignePortail, distribution, largeur - 2)
  rows[lignePortail][largeur - 2] = 'P'

  const alcoves = etages.filter((y) => y !== lignePortail)
    .map((y) => ({ y, debut: distribution, bout: largeur - 2 }))
  alcoves.push({ y: couloir === 1 ? 5 : 1, debut: entree, bout: entree + 2 })

  for (const [index, marqueur] of marqueursAnnexes.slice(0, nombreAnnexes).entries()) {
    const { y, debut, bout } = alcoves[index]
    ouvrir(y, debut, bout)
    rows[y][bout] = marqueur
  }

  if (mirrorY) rows.reverse()
  if (mirrorX) rows.forEach((row) => row.reverse())
  const cells = rows.map((row) => row.join('')).join('')
  return { cells, width: largeur, spawn: cells.indexOf('S') }
}
