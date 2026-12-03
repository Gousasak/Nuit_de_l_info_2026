import { avancer, directions } from './jeu'

const project = (x: number, y: number) => [(x - y) * 28, (x + y) * 13]
const polygon = (points: number[][], elevation = 0) => points
  .map(([x, y]) => {
    const [screenX, screenY] = project(x, y)
    return `${screenX},${screenY - elevation}`
  }).join(' ')

type Props = {
  cells: string
  width: number
  jeu: Parameters<typeof avancer>[0]
  heading: keyof typeof directions
}

export default function Labyrinthe({ cells, width, jeu, heading }: Props) {
  const height = cells.length / width
  const points = (index: number) => [index % width, Math.floor(index / width)] as const
  const [portalX, portalY] = points(cells.indexOf('P'))
  const [px, py] = project(portalX + .5, portalY + .5)
  const [column, row] = points(jeu.position)
  const movement = directions[jeu.direction]
  const [tx, ty] = project(column + .5 + movement.x * jeu.progression, row + .5 + movement.y * jeu.progression)
  const [dx, dy] = project(directions[heading].x, directions[heading].y)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  const wallHeight = 17

  return (
    <svg className="museum-map" viewBox={`${-height * 28 - 14} -30 ${(width + height) * 28 + 28} ${(width + height) * 13 + 54}`} aria-hidden="true">
      <polygon className="museum-ground" points={polygon([[0, 0], [width, 0], [width, height], [0, height]])} />
      {[...cells].map((cell, index) => {
        if (cell !== '#') return null
        const [x, y] = points(index)
        const top = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]
        function face(edge: number[][]) {
          return polygon(edge, wallHeight) + ' ' + polygon(edge.toReversed())
        }
        return (
          <g key={index}>
            {(x === width - 1 || cells[index + 1] !== '#') && <polygon className="museum-wall-east" points={face([top[1], top[2]])} />}
            {cells[index + width] !== '#' && <polygon className="museum-wall-south" points={face([top[2], top[3]])} />}
            <polygon className="museum-wall-top" points={polygon(top, wallHeight)} />
          </g>
        )
      })}
      <g transform={`translate(${px} ${py})`}>
        <ellipse className={jeu.termine ? 'museum-portal-glow portal-finished' : 'museum-portal-glow'} cy="-8" rx="13" ry="17" />
        <ellipse className="museum-portal-core" cy="-8" rx="8" ry="13" />
      </g>
      <g transform={`translate(${tx} ${ty})`}>
        <ellipse rx="15" ry="7" fill="#080a13" opacity=".55" />
        <g transform={`translate(0 -5) rotate(${angle})`}>
          <path d="M-14 -8h7v4h-7zm0 12h7v4h-7zM8 -6h6v4H8zm0 8h6v4H8z" fill="#10111d" stroke="#777487" />
          <rect x="-12" y="-5" width="25" height="10" rx="3" fill="#e5822c" stroke="#ffd693" />
          <rect x="-9" y="-4" width="8" height="8" rx="2" fill="#385675" />
          <path d="M10 -3v6" stroke="#fff4b1" strokeWidth="2" />
        </g>
      </g>
    </svg>
  )
}
