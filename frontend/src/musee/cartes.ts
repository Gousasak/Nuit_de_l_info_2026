const pontsParPlan = [
  { gauche: 3, droite: 5 },
  { gauche: 2, droite: 4 },
  { gauche: 5, droite: 2 },
]

export const marqueursAnnexes = ['A', 'B', 'C'] as const

export function carte({ layout, mirrorX, mirrorY }: {
  layout: number
  mirrorX: boolean
  mirrorY: boolean
}, escale: number, nombreAnnexes: number) {
  const width = 30 + Math.max(0, escale - 2) * 2
  const rows = Array.from({ length: 9 }, () => Array<string>(width).fill(' '))
  const ponts = pontsParPlan[layout]

  function zone(gauche: number, haut: number, droite: number, bas: number, sol = '.') {
    for (let y = haut; y <= bas; y++) rows[y].fill(sol, gauche, droite + 1)
  }

  zone(2, 1, 7, 6)
  zone(1, 2, 7, 5)
  zone(9, 2, width - 10, 7)
  zone(width - 8, 1, width - 3, 6)
  zone(width - 8, 2, width - 2, 5)
  zone(8, ponts.gauche, 8, ponts.gauche + 1)
  zone(width - 9, ponts.droite, width - 9, ponts.droite + 1)

  zone(4, 3, 4, 4, '#')
  zone(11 + layout, 4, 12 + layout, 4, '#')
  zone(width - 5, 3, width - 5, 4, '#')
  if (escale >= 7) zone(width - 12, 6, width - 11, 6, '#')

  if (escale >= 6) {
    const milieu = Math.floor(width / 2)
    const yPont = ponts.gauche === 5 ? 2 : 5
    zone(milieu, 2, milieu + 1, 7, ' ')
    zone(milieu, yPont, milieu + 1, yPont + 1)
    zone(milieu + 4, 3, milieu + 4, 4, '#')
  }

  rows[3][2] = 'S'
  const arriveeHaute = escale % 2 === 0
  rows[arriveeHaute ? 2 : 5][width - 3] = 'P'

  const annexes = [
    { x: 10, y: 6 },
    { x: width - 3, y: arriveeHaute ? 5 : 2 },
    { x: 3, y: 5 },
  ]

  for (const [index, marqueur] of marqueursAnnexes.slice(0, nombreAnnexes).entries()) {
    const { x, y } = annexes[index]
    rows[y][x] = marqueur
  }

  if (mirrorY) rows.reverse()
  if (mirrorX) rows.forEach((row) => row.reverse())
  const cells = rows.map((row) => row.join('')).join('')
  return { cells, width, spawn: cells.indexOf('S') }
}

export function centreCase(index: number, width: number) {
  return { x: index % width + .5, y: Math.floor(index / width) + .5 }
}

export function estPraticable(caseSol: string | undefined) {
  return Boolean(caseSol && caseSol !== ' ' && caseSol !== '#')
}
