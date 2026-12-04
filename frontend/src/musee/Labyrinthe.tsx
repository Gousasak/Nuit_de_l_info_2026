import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plans, portailAccessible, type Jeu } from './jeu'
import Portail from './Portail'
import Vehicle from '../economy/Vehicle'
import './Portails.css'

const cellSize = 42

type Props = {
  jeu: Jeu
  anneeAtteinte: number
  vehicle?: string
}

function dessinerPlateformes(cells: string, width: number) {
  const sol: string[] = []
  const bords: string[] = []
  const obstacles: string[] = []
  for (const [index, cell] of [...cells].entries()) {
    if (cell === ' ') continue
    const colonne = index % width
    const x = colonne * cellSize
    const y = Math.floor(index / width) * cellSize
    sol.push(`M${x} ${y}h${cellSize}v${cellSize}h-${cellSize}z`)
    if (cells[index - width] === ' ') bords.push(`M${x} ${y}h${cellSize}`)
    if (cells[index + width] === ' ') bords.push(`M${x} ${y + cellSize}h${cellSize}`)
    if (cells[index - 1] === ' ') bords.push(`M${x} ${y}v${cellSize}`)
    if (cells[index + 1] === ' ') bords.push(`M${x + cellSize} ${y}v${cellSize}`)
    if (cell === '#') {
      obstacles.push(`M${x + 8} ${y + 3}h26l5 5v26l-5 5h-26l-5 -5v-26z`)
    }
  }
  return { sol: sol.join(' '), bords: bords.join(' '), obstacles: obstacles.join(' ') }
}

export default function Labyrinthe({ jeu, anneeAtteinte, vehicle }: Props) {
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  const [aspect, setAspect] = useState<number>()
  const { cells, width, portails, year } = plans[jeu.escale]
  const { sol, bords, obstacles } = useMemo(() => dessinerPlateformes(cells, width), [cells, width])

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
  const tx = jeu.x * cellSize
  const ty = jeu.y * cellSize
  const margeVerticale = cellSize / 2
  const hauteurUtile = mapHeight - 2 * margeVerticale
  const ratio = aspect ?? mapWidth / mapHeight
  // Le champ de vision reste limité sur les écrans larges pour laisser de la place à l’exploration.
  const cadreLargeur = Math.min(hauteurUtile * ratio, 25 * cellSize)
  const cadreHauteur = cadreLargeur / ratio
  const cadreX = Math.max(0, Math.min(tx - cadreLargeur / 2, mapWidth - cadreLargeur))
  const cadreY = Math.max(margeVerticale, Math.min(ty - cadreHauteur / 2, mapHeight - margeVerticale - cadreHauteur))

  return (
    <svg ref={svg} className="museum-map" viewBox={`${cadreX} ${cadreY} ${cadreLargeur} ${cadreHauteur}`}
      preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <pattern id={`${id}-grid`} width="84" height="84" patternUnits="userSpaceOnUse">
          <path d="M0 .5H84M.5 0V84" stroke="#b28861" opacity=".17" />
          <path d="M42 39v6m-3-3h6" stroke="#b28861" opacity=".34" />
        </pattern>
        <pattern id={`${id}-panels`} width={cellSize} height={cellSize} patternUnits="userSpaceOnUse">
          <path d="M0 .5H42M.5 0V42" stroke="#ac8b65" opacity=".25" />
          <path d="M4 4h3m-3 0v3m34 31h-3m3 0v-3" stroke="#deab73" opacity=".35" />
        </pattern>
        <linearGradient id={`${id}-obstacles`} x2="0" y2="100%">
          <stop stopColor="#716451" />
          <stop offset=".25" stopColor="#464032" />
          <stop offset="1" stopColor="#26231d" />
        </linearGradient>
        <linearGradient id={`${id}-floor`} x2="0" y2="100%">
          <stop stopColor="#332d23" />
          <stop offset=".42" stopColor="#272820" />
          <stop offset="1" stopColor="#20201a" />
        </linearGradient>
        <linearGradient id={`${id}-rim`}>
          <stop stopColor="#a37648" />
          <stop offset=".48" stopColor="#e9a963" />
          <stop offset="1" stopColor="#875538" />
        </linearGradient>
        <linearGradient id={`${id}-headlight`}>
          <stop stopColor="#ffe1a0" stopOpacity=".38" />
          <stop offset="1" stopColor="#ffe1a0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={cadreX} width={cadreLargeur} height={mapHeight} fill={`url(#${id}-grid)`} />
      <path d={sol} transform="translate(0 8)" fill="#12110e" stroke="#523922" strokeWidth="1.5" />
      <path d={sol} fill={`url(#${id}-floor)`} />
      <path d={sol} fill={`url(#${id}-panels)`} />
      <path d={bords} className="museum-platform-rim" stroke={`url(#${id}-rim)`} />
      <path d="M12 -4 48 -13v26L12 4Z" transform={`translate(${tx} ${ty}) rotate(${jeu.angle})`} fill={`url(#${id}-headlight)`} />
      <path d={obstacles} className="museum-platform-obstacles" fill={`url(#${id}-obstacles)`} />
      {portails.filter((portail) => portailAccessible(portail, anneeAtteinte)).map((portail) => (
        <Portail key={portail.position} portail={portail} annee={year} x={portail.x * cellSize} y={portail.y * cellSize} />
      ))}
      <g className="museum-tractor" data-vehicle={vehicle ?? 'tracteur-classique'} transform={`translate(${tx} ${ty}) rotate(${jeu.angle})`}>
        <Vehicle vehicle={vehicle} />
      </g>
    </svg>
  )
}
