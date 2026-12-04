import { useEffect, useState } from 'react'
import { ANNEES, pages, type Annee, type PageId } from './pages'
import Portail from './Portail'
import './Portails.css'

type Props = {
  annee: Annee
  anneeAtteinte: number
  savedYear: number
  onProgress: (year: number) => Promise<void>
  onActiver: (cible: PageId) => void
  onSortie: () => void
  onRetour: () => void
}

function libelleDe(cible: PageId): string {
  if (cible === 'accueil') return "l'accueil"
  if (cible === 'salle-2008') return 'la salle 2008'
  if (cible === 'salle-2019') return 'la salle 2019'

  const page = pages[cible]
  return page.annee ? `${page.annee} · ${page.titre}` : page.titre
}

export default function EpoquePage({ annee, anneeAtteinte, savedYear, onProgress, onActiver, onSortie, onRetour }: Props) {
  const page = pages[String(annee)]
  const [echec, setEchec] = useState<number>()
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (anneeAtteinte <= savedYear) return
    let visible = true
    onProgress(anneeAtteinte).catch(() => {
      if (visible) setEchec(anneeAtteinte)
    })
    return () => { visible = false }
  }, [anneeAtteinte, savedYear, onProgress, retry])

  const portailsVisibles = page.portails.filter(
    (portail) => !portail.requiert || portail.requiert <= anneeAtteinte,
  )

  return (
    <main className="epoque">
      <header className="epoque-header">
        <button type="button" className="back-button" onClick={onSortie}>Accueil</button>
        <button type="button" className="back-button" onClick={onRetour}>Reprendre le tracteur</button>
        <p>Musée du temps · {annee}</p>
      </header>

      <section className="epoque-scene" aria-label={`Salle ${annee} du Musée du temps`}>
        <div className="epoque-texte">
          <p className="epoque-annee">{annee}{annee === 2024 || annee > 2026 ? ' · Fiction' : ''}</p>
          <h1>{page.titre}</h1>
          <p className="epoque-description">{page.description}</p>
          <p className="epoque-indice">Cherchez les portails dans la salle.</p>
          {echec === anneeAtteinte && anneeAtteinte > savedYear && (
            <p role="status">Sauvegarde indisponible. <button type="button" onClick={() => {
              setEchec(undefined)
              setRetry((valeur) => valeur + 1)
            }}>Réessayer</button></p>
          )}
        </div>

        <div className="epoque-portails">
          {portailsVisibles.map((portail) => (
            <Portail
              key={`${portail.sens}-${portail.cible}-${portail.x}-${portail.y}`}
              portail={portail}
              libelle={libelleDe(portail.cible)}
              onActiver={onActiver}
            />
          ))}
        </div>
      </section>

      <ol className="epoque-frise" aria-label="Progression dans les époques">
        {ANNEES.map((candidate) => {
          const courante = candidate === annee
          const visitee = candidate <= anneeAtteinte
          const classes = [courante ? 'courante' : '', visitee ? 'visitee' : ''].filter(Boolean).join(' ')

          return (
            <li key={candidate} className={classes || undefined} aria-current={courante ? 'step' : undefined}>
              <button type="button" disabled={!visitee} onClick={() => onActiver(`${candidate}`)}>
                <span>{candidate}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
