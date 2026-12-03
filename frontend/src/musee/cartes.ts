const layouts = [
  [
    '#############',
    '#S..#.......#',
    '###.#.#####.#',
    '#...#.#...#.#',
    '#.###.#.#.#.#',
    '#.......#..P#',
    '#############',
  ],
  [
    '#############',
    '#S....#.....#',
    '#.###.#.###.#',
    '#...#.#...#.#',
    '###.#.###.#.#',
    '#...#......P#',
    '#############',
  ],
  [
    '#############',
    '#S..#......P#',
    '#.#.#.#####.#',
    '#.#...#...#.#',
    '#.#####.#.#.#',
    '#.......#...#',
    '#############',
  ],
]

export function carte({ layout, mirrorX, mirrorY }: {
  layout: number
  mirrorX: boolean
  mirrorY: boolean
}) {
  const pattern = layouts[layout]
  const rows = mirrorY ? pattern.toReversed() : pattern
  const cells = rows.map((row) => mirrorX ? [...row].reverse().join('') : row).join('')
  return { cells, width: rows[0].length, spawn: cells.indexOf('S') }
}
