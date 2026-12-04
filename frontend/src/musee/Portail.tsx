import { useId } from 'react'
import { pages, type Sens, type Portail as DonneesPortail } from './pages'

const couleurs: Record<Sens, string> = {
  avant: '#ffc16e',
  retour: '#b2a1ed',
  raccourci: '#77f2d8',
  annexe: '#77c9ff',
  fin: '#ff9d89',
}

export default function Portail({ portail, x, y }: { portail: DonneesPortail; x: number; y: number }) {
  const gradient = useId()
  const couleur = couleurs[portail.sens]
  const libelle = portail.sens === 'fin' ? 'Arrivée' : pages[portail.cible].annee ?? pages[portail.cible].titre

  return (
    <g className="museum-door" transform={`translate(${x} ${y})`} data-destination={portail.cible}>
      <defs>
        <radialGradient id={gradient}>
          <stop stopColor={couleur} stopOpacity=".86" />
          <stop offset=".54" stopColor={couleur} stopOpacity=".27" />
          <stop offset="1" stopColor={couleur} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="museum-door-reflection" cx="0" cy="3" rx="26" ry="20" fill={`url(#${gradient})`} />
      <ellipse cx="0" cy="-2" rx="11" ry="14" fill="#14152a" stroke={couleur} strokeWidth="1.5" />
      <ellipse className="museum-door-vortex" cx="0" cy="-2" rx="9" ry="12" fill={`url(#${gradient})`} />
      <path className="museum-door-swirl" d="M-5 2c-4-7 0-13 5-13 4 0 7 6 3 10" fill="none" stroke={couleur} strokeWidth="1.2" strokeLinecap="round" />
      <text className="museum-door-label" y="21" textAnchor="middle" fill={couleur}>{libelle}</text>
    </g>
  )
}
