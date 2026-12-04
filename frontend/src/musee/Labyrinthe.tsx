import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plans, portailAccessible, type Jeu } from './jeu'
import Portail from './Portail'
import './Portails.css'

const cellSize = 42

type Props = {
  jeu: Jeu
  anneeAtteinte: number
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

export default function Labyrinthe({ jeu, anneeAtteinte }: Props) {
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
        <pattern id={`${id}-stars`} width="237" height="139" patternUnits="userSpaceOnUse">
          <path d="M12 30h1m123 51h1m60 36h1M90 14h1m56 99h1m70-60h1M42 111h1m28-57h1m113-2h1"
            stroke="#adc7ff" strokeLinecap="round" opacity=".48" />
          <path d="M44 21h6m-3-3v6m148 8h4m-2-2v4" stroke="#cec5ff" opacity=".55" />
          <circle cx="109" cy="106" r="1.7" fill="#ace9ff" />
          <circle cx="20" cy="75" r="1.1" fill="#d4b8ff" />
        </pattern>
        <linearGradient id={`${id}-obstacles`} x2="0" y2="100%">
          <stop stopColor="#515477" />
          <stop offset=".25" stopColor="#2b3455" />
          <stop offset="1" stopColor="#11192f" />
        </linearGradient>
        <linearGradient id={`${id}-floor`} x2="0" y2="100%">
          <stop stopColor="#253450" />
          <stop offset=".42" stopColor="#202746" />
          <stop offset="1" stopColor="#161d35" />
        </linearGradient>
        <linearGradient id={`${id}-rim`}>
          <stop stopColor="#83dcff" />
          <stop offset=".48" stopColor="#8975ff" />
          <stop offset="1" stopColor="#6ac6f8" />
        </linearGradient>
        <linearGradient id={`${id}-headlight`}>
          <stop stopColor="#ffe1a0" stopOpacity=".38" />
          <stop offset="1" stopColor="#ffe1a0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={cadreX} width={cadreLargeur} height={mapHeight} fill={`url(#${id}-stars)`} />
      <path d={sol} transform="translate(0 10)" fill="#10142a" stroke="#29365c" strokeWidth="1.5" />
      <path d={sol} fill={`url(#${id}-floor)`} />
      <path d={bords} className="museum-platform-rim" stroke={`url(#${id}-rim)`} />
      <path d="M12 -4 48 -13v26L12 4Z" transform={`translate(${tx} ${ty}) rotate(${jeu.angle})`} fill={`url(#${id}-headlight)`} />
      <path d={obstacles} className="museum-platform-obstacles" fill={`url(#${id}-obstacles)`} />
      {portails.filter((portail) => portailAccessible(portail, anneeAtteinte)).map((portail) => (
        <Portail key={portail.position} portail={portail} annee={year} x={portail.x * cellSize} y={portail.y * cellSize} />
      ))}
      <g className="museum-tractor" transform={`translate(${tx} ${ty}) rotate(${jeu.angle})`}>
        <ellipse rx="17" ry="12" fill="#101321" opacity=".8" />
        <path d="M-14 -8h7v4h-7zm0 12h7v4h-7zM8 -6h6v4H8zm0 8h6v4H8z" fill="#10111d" stroke="#9692a9" />
        <rect x="-12" y="-5" width="25" height="10" rx="3" fill="#f3a347" stroke="#ffe0a2" />
        <rect x="-9" y="-4" width="8" height="8" rx="2" fill="#294968" />
        <path d="M-8 -2h4M10 -3v6" stroke="#fff4b1" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
