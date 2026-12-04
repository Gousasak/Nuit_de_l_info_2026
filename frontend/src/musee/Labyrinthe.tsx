import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { directions, plans, portailAccessible, type Jeu } from './jeu'
import Portail from './Portail'
import './Portails.css'

const cellSize = 42

type Props = {
  jeu: Jeu
  anneeAtteinte: number
}

function cheminsDesMurs(cells: string, width: number) {
  const murs: string[] = []
  const bords: string[] = []
  for (const [index, cell] of [...cells].entries()) {
    if (cell !== '#') continue
    const colonne = index % width
    const x = colonne * cellSize
    const y = Math.floor(index / width) * cellSize
    murs.push(`M${x} ${y}h${cellSize}v${cellSize}h-${cellSize}z`)
    if (cells[index - width] && cells[index - width] !== '#') bords.push(`M${x} ${y}h${cellSize}`)
    if (cells[index + width] && cells[index + width] !== '#') bords.push(`M${x} ${y + cellSize}h${cellSize}`)
    if (colonne > 0 && cells[index - 1] !== '#') bords.push(`M${x} ${y}v${cellSize}`)
    if (colonne < width - 1 && cells[index + 1] !== '#') bords.push(`M${x + cellSize} ${y}v${cellSize}`)
  }
  return { murs: murs.join(' '), bords: bords.join(' ') }
}

export default function Labyrinthe({ jeu, anneeAtteinte }: Props) {
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  const [aspect, setAspect] = useState<number>()
  const { cells, width, portails } = plans[jeu.escale]
  const { murs, bords } = useMemo(() => cheminsDesMurs(cells, width), [cells, width])

  useLayoutEffect(() => {
    const element = svg.current
    if (!element) return
    const mesurer = () => {
      const { width, height } = element.getBoundingClientRect()
      if (width > 0 && height > 0) setAspect(width / height)
    }
    mesurer()
    const observer = new ResizeObserver(mesurer)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const mapWidth = width * cellSize
  const mapHeight = cells.length / width * cellSize
  const centre = (index: number) => ({
    x: (index % width + .5) * cellSize,
    y: (Math.floor(index / width) + .5) * cellSize,
  })
  const position = centre(jeu.position)
  const movement = directions[jeu.direction]
  const tx = position.x + movement.x * jeu.progression * cellSize
  const ty = position.y + movement.y * jeu.progression * cellSize
  const heading = directions[jeu.orientation]
  const angle = Math.atan2(heading.y, heading.x) * 180 / Math.PI
  const ratio = aspect ?? mapWidth / mapHeight
  const cadreLargeur = Math.min(mapWidth, mapHeight * ratio)
  const cadreHauteur = cadreLargeur / ratio
  const cadreX = Math.max(0, Math.min(tx - cadreLargeur / 2, mapWidth - cadreLargeur))
  const cadreY = Math.max(0, Math.min(ty - cadreHauteur / 2, mapHeight - cadreHauteur))

  return (
    <svg ref={svg} className="museum-map" viewBox={`${cadreX} ${cadreY} ${cadreLargeur} ${cadreHauteur}`}
      preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-walls`} x2="0" y2="100%">
          <stop stopColor="#383d59" />
          <stop offset="1" stopColor="#24283e" />
        </linearGradient>
        <radialGradient id={`${id}-floor`}>
          <stop stopColor="#37324b" />
          <stop offset="1" stopColor="#1c253a" />
        </radialGradient>
        <linearGradient id={`${id}-headlight`}>
          <stop stopColor="#ffe1a0" stopOpacity=".38" />
          <stop offset="1" stopColor="#ffe1a0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={mapWidth} height={mapHeight} fill={`url(#${id}-floor)`} />
      <path d="M12 -4 48 -13v26L12 4Z" transform={`translate(${tx} ${ty}) rotate(${angle})`} fill={`url(#${id}-headlight)`} />
      <path d={murs} fill={`url(#${id}-walls)`} />
      <path d={bords} className="museum-wall-rim" />
      {portails.filter((portail) => portailAccessible(portail, anneeAtteinte)).map((portail) => (
        <Portail key={portail.position} portail={portail} {...centre(portail.position)} />
      ))}
      <g className="museum-tractor" transform={`translate(${tx} ${ty}) rotate(${angle})`}>
        <ellipse rx="17" ry="12" fill="#101321" opacity=".8" />
        <path d="M-14 -8h7v4h-7zm0 12h7v4h-7zM8 -6h6v4H8zm0 8h6v4H8z" fill="#10111d" stroke="#9692a9" />
        <rect x="-12" y="-5" width="25" height="10" rx="3" fill="#f3a347" stroke="#ffe0a2" />
        <rect x="-9" y="-4" width="8" height="8" rx="2" fill="#294968" />
        <path d="M-8 -2h4M10 -3v6" stroke="#fff4b1" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
