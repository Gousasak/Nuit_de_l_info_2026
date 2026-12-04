import { useCallback, useEffect, useState } from 'react'
import AuthDialog from './auth/AuthDialog'
import SettingsDialog from './avatar/SettingsDialog'
import Portrait from './avatar/Portrait'
import { readAvatar, type Avatar } from './avatar/api'
import { authUnavailable, logout, readSession, saveProgress } from './auth/api'
import type { Account, Mode } from './auth/api'
import Musee from './musee/Musee'
import Casino2008 from './musee/2008'
import LeMur from './musee/2019'
import { premiereCase, type Checkpoint } from './musee/jeu'
import Casino from './musee/2024/Casino'
import { epoques } from './musee/epoques'
import { estSalle, type Salle } from './musee/pages'
import './App.css'

const visiteHash = '#visite'
type Vue = 'accueil' | 'visite' | Salle
type Acces = { mode: Mode; entrerApres: boolean }

function vueDepuisHash(): Vue {
  if (window.location.hash === visiteHash || window.location.hash === '#portails') return 'visite'
  const destination = window.location.hash.slice(1)
  return estSalle(destination) ? destination : 'accueil'
}

function App() {
  const [vue, setVue] = useState<Vue>(vueDepuisHash)
  const [compte, setCompte] = useState<Account | null | undefined>(undefined)
  const [acces, setAcces] = useState<Acces | null>(null)
  const [deconnexion, setDeconnexion] = useState(false)
  const [checkpoint, setCheckpoint] = useState<Checkpoint>()
  const [avatar, setAvatar] = useState<Avatar | null>()
  const [avatarError, setAvatarError] = useState(false)
  const [avatarRetry, setAvatarRetry] = useState(0)
  const [settings, setSettings] = useState(false)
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

    function synchroniserVue() {
      setVue(vueDepuisHash())
      setAcces(null)
    }

    window.addEventListener('hashchange', synchroniserVue)
    return () => {
      request.abort()
      window.removeEventListener('hashchange', synchroniserVue)
    }
  }, [])

  function ouvrirVisite() {
    if (window.location.hash !== visiteHash) {
      window.history.pushState({ depuisAccueilMusee: true }, '', visiteHash)
    }
    setVue('visite')
  }

  function demarrerVisite() {
    if (compte) ouvrirVisite()
    else setAcces({ mode: 'register', entrerApres: true })
  }

  const revenirAccueil = useCallback((partie?: Checkpoint) => {
    if (partie) setCheckpoint(partie)
    if (window.history.state?.depuisAccueilMusee) {
      window.history.back()
      return
    }

    const accueil = new URL(window.location.href)
    accueil.hash = ''
    window.history.replaceState(null, '', accueil)
    setVue('accueil')
  }, [])

  async function seDeconnecter() {
    setDeconnexion(true)
    setNotice('')
    try {
      await logout()
      setCompte(null)
      setAvatar(undefined)
      setAvatarError(false)
      setCheckpoint(undefined)
    } catch {
      setNotice('La déconnexion a échoué. Réessayez.')
    } finally {
      setDeconnexion(false)
    }
  }

  const entrerSalle = useCallback((partie: Checkpoint, salle: Salle) => {
    setCheckpoint(partie)
    window.history.pushState({ depuisVisiteMusee: true }, '', `#${salle}`)
    setVue(salle)
  }, [])

  function revenirMusee() {
    if (window.history.state?.depuisVisiteMusee) {
      window.history.back()
      return
    }
    window.location.hash = visiteHash
  }

  const username = compte?.username

  useEffect(() => {
    if (!username) return
    const controller = new AbortController()
    readAvatar(controller.signal).then((value) => {
      if (!controller.signal.aborted) setAvatar(value)
    }).catch(() => {
      if (!controller.signal.aborted) setAvatarError(true)
    })
    return () => controller.abort()
  }, [username, avatarRetry])

  const sauvegarder = useCallback(async (year: number) => {
    const saved = await saveProgress(year)
    setCompte((current) => current && current.username === username
      ? { ...current, year: Math.max(current.year ?? epoques[0].year, saved) }
      : current)
  }, [username])

  const settingsDialog = settings && compte && (
    <SettingsDialog username={compte.username} avatar={avatar} loadFailed={avatarError}
      onRetry={() => { setAvatarError(false); setAvatarRetry((value) => value + 1) }}
      onClose={() => setSettings(false)} onSave={setAvatar}
      onPasswordChanged={() => {
        setSettings(false)
        setCompte(null)
        setAvatar(undefined)
        setAvatarError(false)
        setCheckpoint(undefined)
        setNotice('Mot de passe modifié. Tu peux te reconnecter.')
        if (vue === 'visite') revenirAccueil()
      }} />
  )

  if (vue === 'salle-2008') return <Casino2008 onExit={revenirMusee} />
  if (vue === 'salle-2024') return <Casino onExit={revenirMusee} />

  if (vue === 'salle-2019') {
    return <LeMur onExit={revenirMusee} />
  }

  if (vue === 'visite' && compte) {
    const index = Math.max(0, epoques.findIndex(({ year }) => year === compte.year))
    const partie = checkpoint ?? { jeu: premiereCase(index), anneeAtteinte: epoques[index].year }
    const savedYear = compte.year ?? epoques[0].year

    return <><Musee onExit={revenirAccueil} onRoomEnter={entrerSalle} onSettings={() => setSettings(true)}
      avatar={avatar} initialGame={partie} savedYear={savedYear} onProgress={sauvegarder} />{settingsDialog}</>
  }

  const dialogue: Acces | null = acces ?? (vue === 'visite' && compte === null
    ? { mode: 'register', entrerApres: true }
    : null)

  return (
    <main className="home">
      <header className="home-header">
        <p className="event"><span className="event-mark" aria-hidden="true" /> Nuit de l’Info <span className="event-year">2026</span></p>
        <div className="home-account">
          {compte ? (
            <>
              <span className="home-account-name player-badge">{avatar && <Portrait avatar={avatar} />}{avatar?.name ?? compte.username}</span>
              <button type="button" onClick={() => setSettings(true)}>Paramètres</button>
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
          <p className="home-description">Au volant d’un tracteur, traversez les portails et découvrez ce qui a marqué chaque époque.</p>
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

      {settingsDialog}

      {dialogue && (
        <AuthDialog
          initialMode={dialogue.mode}
          onClose={() => {
            setAcces(null)
            if (vue === 'visite') revenirAccueil()
          }}
          onSuccess={(account) => {
            setCompte(account)
            setAcces(null)
            setNotice('')
            if (dialogue.entrerApres && vue !== 'visite') ouvrirVisite()
          }}
        />
      )}
    </main>
  )
}

export default App
