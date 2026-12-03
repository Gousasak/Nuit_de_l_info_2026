import { useId } from 'react'
import { avancer, directions } from './jeu'

const cellSize = 42

type Props = {
  cells: string
  width: number
  jeu: Parameters<typeof avancer>[0]
  heading: keyof typeof directions
}

export default function Labyrinthe({ cells, width, jeu, heading }: Props) {
  const id = useId()
  const mapWidth = width * cellSize
  const mapHeight = cells.length / width * cellSize
  const center = (index: number) => [
    (index % width + .5) * cellSize,
    (Math.floor(index / width) + .5) * cellSize,
  ]
  const [px, py] = center(cells.indexOf('P'))
  const [column, row] = center(jeu.position)
  const movement = directions[jeu.direction]
  const tx = column + movement.x * jeu.progression * cellSize
  const ty = row + movement.y * jeu.progression * cellSize
  const angle = Math.atan2(directions[heading].y, directions[heading].x) * 180 / Math.PI
  const walls = [...cells].map((cell, index) => {
    if (cell !== '#') return ''
    const x = (index % width) * cellSize
    const y = Math.floor(index / width) * cellSize
    return `M${x} ${y}h${cellSize}v${cellSize}h-${cellSize}z`
  }).join(' ')
  const portalColor = jeu.termine ? '#ffe19a' : '#c193ff'

  return (
    <svg className="museum-map" viewBox={`-8 -8 ${mapWidth + 16} ${mapHeight + 16}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-walls`} x2="0" y2="100%">
          <stop stopColor="#515e7b" />
          <stop offset="1" stopColor="#343d59" />
        </linearGradient>
        <radialGradient id={`${id}-portal`}>
          <stop stopColor={portalColor} stopOpacity=".52" />
          <stop offset="1" stopColor={portalColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-headlight`}>
          <stop stopColor="#ffe1a0" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffe1a0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect className="museum-ground" width={mapWidth} height={mapHeight} />
      <ellipse className={jeu.termine ? undefined : 'museum-portal-reflection'} cx={px} cy={py + 7} rx="49" ry="33" fill={`url(#${id}-portal)`} />
      <path d="M12 -4 48 -13v26L12 4Z" transform={`translate(${tx} ${ty}) rotate(${angle})`} fill={`url(#${id}-headlight)`} />
      <path d={walls} fill={`url(#${id}-walls)`} />
      <rect className="museum-map-border" width={mapWidth} height={mapHeight} />
      <g transform={`translate(${px} ${py})`}>
        <ellipse className={jeu.termine ? 'museum-portal-glow portal-finished' : 'museum-portal-glow'} rx="11" ry="15" />
        <path className={jeu.termine ? undefined : 'museum-portal-core'} d="M-5 3c-3-7 1-13 5-13 5 0 7 9 2 13" fill="none" stroke={portalColor} strokeWidth="2" opacity=".8" />
      </g>
      <g transform={`translate(${tx} ${ty}) rotate(${angle})`}>
        <ellipse cx="-1" cy="2" rx="15" ry="10" fill="#080a13" opacity=".55" />
        <path d="M-14 -8h7v4h-7zm0 12h7v4h-7zM8 -6h6v4H8zm0 8h6v4H8z" fill="#10111d" stroke="#777487" />
        <rect x="-12" y="-5" width="25" height="10" rx="3" fill="#e5822c" stroke="#ffd693" />
        <rect x="-9" y="-4" width="8" height="8" rx="2" fill="#385675" />
        <path d="M-8 -2h4M10 -3v6" stroke="#fff4b1" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
