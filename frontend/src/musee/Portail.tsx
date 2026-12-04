import { useId } from 'react'
import { pages, type Sens, type Portail as DonneesPortail } from './pages'
import { formesPortail } from './formesPortail'

const couleurs: Record<Sens, string> = {
  avant: '#ffc16e',
  retour: '#b2a1ed',
  raccourci: '#77f2d8',
  annexe: '#77c9ff',
  fin: '#ff9d89',
}

export default function Portail({ portail, annee, x, y }: { portail: DonneesPortail; annee: number; x: number; y: number }) {
  const gradient = useId()
  const couleur = couleurs[portail.sens]
  const libelle = portail.sens === 'fin' ? 'Arrivée' : pages[portail.cible].annee ?? pages[portail.cible].titre
  const { nom, contour, motifs } = formesPortail[annee]

  return (
    <g className="museum-door" transform={`translate(${x} ${y})`} data-destination={portail.cible} data-forme={nom}>
      <defs>
        <radialGradient id={gradient}>
          <stop stopColor={couleur} stopOpacity=".86" />
          <stop offset=".54" stopColor={couleur} stopOpacity=".27" />
          <stop offset="1" stopColor={couleur} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="museum-door-reflection" cx="0" cy="3" rx="26" ry="20" fill={`url(#${gradient})`} />
      <path d={contour} fill="#111527" stroke={couleur} strokeWidth="1.4" strokeLinejoin="round" />
      <path d={contour} className="museum-door-vortex" fill={`url(#${gradient})`} />
      <path d={motifs} className="museum-door-motifs" fill="none" stroke={couleur} strokeWidth="1" strokeLinecap="round" />
      <text className="museum-door-label" y="21" textAnchor="middle" fill={couleur}>{libelle}</text>
    </g>
  )
}
