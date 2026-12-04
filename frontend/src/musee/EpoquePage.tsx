import { useEffect, useState } from 'react'
import { ANNEES, pages, type Annee, type PageId } from './pages'
import { naviguer } from './routeur'
import Portail from './Portail'
import './Portails.css'

const CLE_VISITES = 'musee-visites'

function lireVisites(): number[] {
  if (typeof window === 'undefined') return []
  try {
    const brut = window.localStorage.getItem(CLE_VISITES)
    const valeurs: unknown = brut ? JSON.parse(brut) : []
    return Array.isArray(valeurs) ? valeurs.filter((valeur): valeur is number => typeof valeur === 'number') : []
  } catch {
    return []
  }
}

function enregistrerVisite(annee: Annee, visites: number[]): number[] {
  const suivantes = [...new Set([...visites, annee])].sort((a, b) => a - b)
  try {
    window.localStorage.setItem(CLE_VISITES, JSON.stringify(suivantes))
  } catch {
    // Le stockage peut être indisponible (navigation privée) : la visite reste locale.
  }
  return suivantes
}

function libelleDe(cible: PageId): string {
  if (cible === 'accueil') return "l'accueil"
  if (cible === 'salle-2019') return 'la salle 2019'

  const page = pages[cible]
  return page.annee ? `${page.annee} · ${page.titre}` : page.titre
}

export default function EpoquePage({ annee, onSortie }: { annee: Annee; onSortie: () => void }) {
  const page = pages[String(annee) as PageId]
  const [visites, setVisites] = useState<number[]>(lireVisites)

  useEffect(() => {
    setVisites((actuelles) => enregistrerVisite(annee, actuelles))
  }, [annee])

  const portailsVisibles = page.portails.filter(
    (portail) => !portail.requiert || visites.includes(portail.requiert),
  )

  return (
    <main className="epoque">
      <header className="epoque-header">
        <button type="button" className="back-button" onClick={onSortie}>← Accueil</button>
        <p>Musée du temps · {annee}</p>
      </header>

      <section className="epoque-scene" aria-label={`Salle ${annee} du Musée du temps`}>
        <div className="epoque-texte">
          <p className="epoque-annee">{annee}{annee > 2026 ? ' · Fiction' : ''}</p>
          <h1>{page.titre}</h1>
          <p className="epoque-description">{page.description}</p>
          <p className="epoque-indice">Cherchez les portails dans la salle.</p>
        </div>

        <div className="epoque-portails">
          {portailsVisibles.map((portail) => (
            <Portail
              key={`${portail.sens}-${portail.cible}-${portail.x}-${portail.y}`}
              portail={portail}
              libelle={libelleDe(portail.cible)}
              onActiver={naviguer}
            />
          ))}
        </div>
      </section>

      <ol className="epoque-frise" aria-label="Progression dans les époques">
        {ANNEES.map((candidate) => {
          const courante = candidate === annee
          const visitee = visites.includes(candidate)
          const classes = [courante ? 'courante' : '', visitee ? 'visitee' : ''].filter(Boolean).join(' ')

          return (
            <li key={candidate} className={classes || undefined} aria-current={courante ? 'step' : undefined}>
              <span>{candidate}</span>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
