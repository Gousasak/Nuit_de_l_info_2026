import { useEffect, useState } from 'react'
import AuthDialog from './auth/AuthDialog'
import { authUnavailable, logout, readSession } from './auth/api'
import type { Account, Mode } from './auth/api'
import EpoquePage from './musee/EpoquePage'
import LeMur from './musee/2019'
import { epoques } from './musee/epoques'
import type { Annee, PageId } from './musee/pages'
import { naviguer, pageDepuisHash } from './musee/routeur'
import './App.css'

type Acces = { mode: Mode; entrerApres: boolean }

function App() {
  const [page, setPage] = useState<PageId>(() => pageDepuisHash(window.location.hash))
  const [compte, setCompte] = useState<Account | null | undefined>(undefined)
  const [acces, setAcces] = useState<Acces | null>(null)
  const [deconnexion, setDeconnexion] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const request = new AbortController()
    readSession(request.signal).then((account) => {
      if (!request.signal.aborted) setCompte(account)
    }).catch(() => {
      if (request.signal.aborted) return
      setCompte(null)
      setNotice(authUnavailable)
    })

    function synchroniserPage() {
      setPage(pageDepuisHash(window.location.hash))
      setAcces(null)
    }

    window.addEventListener('hashchange', synchroniserPage)
    return () => {
      request.abort()
      window.removeEventListener('hashchange', synchroniserPage)
    }
  }, [])

  function demarrerVisite() {
    if (compte) {
      naviguer('2006')
      return
    }
    setAcces({ mode: 'register', entrerApres: true })
  }

  async function seDeconnecter() {
    setDeconnexion(true)
    setNotice('')
    try {
      await logout()
      setCompte(null)
      if (page !== 'accueil') naviguer('accueil')
    } catch {
      setNotice('La déconnexion a échoué. Réessayez.')
    } finally {
      setDeconnexion(false)
    }
  }

  if (compte && page === 'salle-2019') {
    return <LeMur onExit={() => naviguer('2019')} />
  }

  if (compte && page !== 'accueil') {
    return <EpoquePage annee={Number(page) as Annee} onSortie={() => naviguer('accueil')} />
  }

  const dialogue: Acces | null = acces ?? (page !== 'accueil' && compte === null
    ? { mode: 'register', entrerApres: false }
    : null)

  return (
    <main className="home">
      <header className="home-header">
        <p className="event"><span className="event-mark" aria-hidden="true" /> Nuit de l’Info <span className="event-year">2026</span></p>
        <div className="home-account">
          {compte ? (
            <>
              <span className="home-account-name">{compte.username}</span>
              <button type="button" disabled={deconnexion} onClick={seDeconnecter}>Déconnexion</button>
            </>
          ) : (
            <button type="button" disabled={compte === undefined} onClick={() => setAcces({ mode: 'login', entrerApres: false })}>
              Connexion
            </button>
          )}
        </div>
      </header>

      <section className="home-content" aria-labelledby="museum-title">
        <div className="home-copy">
          <h1 id="museum-title">Musée<br />du <em>temps</em></h1>
          <p className="home-description">Au fil des portails cachés, traversez les époques et découvrez ce qui a marqué chaque année.</p>
          <button type="button" className="start-button" disabled={compte === undefined || deconnexion} onClick={demarrerVisite}>
            <span className="play-icon" aria-hidden="true" />
            Start
          </button>
          <p className="departure">Première escale <strong>{epoques[0].year}</strong></p>
          {notice && <p className="home-auth-notice" role="status">{notice}</p>}
        </div>
      </section>

      <footer className="home-footer" aria-label="Période couverte par le musée">
        <span>2006</span>
        <span className="timeline" aria-hidden="true" />
        <span>2046</span>
      </footer>

      {dialogue && (
        <AuthDialog
          initialMode={dialogue.mode}
          onClose={() => {
            setAcces(null)
            if (page !== 'accueil') naviguer('accueil')
          }}
          onSuccess={(account) => {
            setCompte(account)
            setAcces(null)
            setNotice('')
            if (dialogue.entrerApres) naviguer('2006')
          }}
        />
      )}
    </main>
  )
}

export default App
