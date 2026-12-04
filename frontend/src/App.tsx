import { useCallback, useEffect, useRef, useState } from 'react'
import AuthDialog from './auth/AuthDialog'
import AccountNotice from './auth/AccountNotice'
import SettingsDialog from './avatar/SettingsDialog'
import Portrait from './avatar/Portrait'
import { initialAvatar, readAvatar, type Avatar } from './avatar/api'
import { authUnavailable, logout, readSession, resetProgress, saveProgress } from './auth/api'
import type { Account, Mode } from './auth/api'
import Musee from './musee/Musee'
import Casino2008 from './musee/2008'
import LeMur from './musee/2019'
import { premiereCase, type Checkpoint, type Passage } from './musee/jeu'
import Casino from './musee/2024/Casino'
import { epoques } from './musee/epoques'
import { estSalle, type Salle } from './musee/pages'
import { miniJeux } from './musee/miniJeux'
import { MenuPage, Resume, ResetDialog } from './MenuPage'
import { leoMoney, readWallet, type Wallet } from './economy/api'
import { withOutfit } from './economy/outfits'
import Shop from './economy/Shop'
import './App.css'

type ModeJeu = 'visite' | 'libre'
type Vue = 'accueil' | 'start' | 'demo' | 'rgpd' | 'mini-jeux' | 'resume' | 'boutique' | ModeJeu | Salle | `mini-jeux/${string}`
type Acces = { mode: Mode; entrerApres: boolean }

function vueDepuisHash(): Vue {
  const destination = window.location.hash.slice(1)
  if (destination === 'portails') return 'visite'
  if (destination === 'visite' || destination === 'libre' || destination === 'start' ||
      destination === 'mini-jeux' || destination === 'resume' || destination === 'boutique' ||
      destination === 'demo' || destination === 'rgpd') return destination
  const miniJeu = miniJeux.find(({ id }) => destination === `mini-jeux/${id}`)
  if (miniJeu) return `mini-jeux/${miniJeu.id}`
  return estSalle(destination) ? destination : 'accueil'
}

function naviguer(destination: Vue, remplacer = false, depuis?: Vue) {
  const url = new URL(window.location.href)
  url.hash = destination === 'accueil' ? '' : destination
  if (remplacer) window.history.replaceState({ depuis }, '', url)
  else window.history.pushState({ depuis }, '', url)
}

function App() {
  const [vue, setVue] = useState<Vue>(vueDepuisHash)
  const [compte, setCompte] = useState<Account | null | undefined>(undefined)
  const [acces, setAcces] = useState<Acces | null>(null)
  const [deconnexion, setDeconnexion] = useState(false)
  const [checkpoints, setCheckpoints] = useState<Partial<Record<ModeJeu, Checkpoint>>>({})
  const [avatar, setAvatar] = useState<Avatar | null>()
  const [portefeuille, setPortefeuille] = useState<{ username: string; value: Wallet }>()
  const [walletError, setWalletError] = useState<string>()
  const [walletRetry, setWalletRetry] = useState(0)
  const [avatarError, setAvatarError] = useState(false)
  const [avatarRetry, setAvatarRetry] = useState(0)
  const [settings, setSettings] = useState<boolean | 'closure'>(false)
  const [notice, setNotice] = useState('')
  const [dismissedReminder, setDismissedReminder] = useState<string>()
  const [reset, setReset] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [versionHistoire, setVersionHistoire] = useState(0)
  const sauvegardes = useRef(new Set<Promise<void>>())
  const resetEnCours = useRef(false)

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
      setReset(false)
    }

    window.addEventListener('hashchange', synchroniserVue)
    return () => {
      request.abort()
      window.removeEventListener('hashchange', synchroniserVue)
    }
  }, [])

  function ouvrirDepuisAccueil(destination: Vue) {
    naviguer(destination, false, 'accueil')
    setVue(destination)
  }

  function ouvrirVisite(mode: ModeJeu) {
    if (vue === 'start') {
      naviguer(mode, true, window.history.state?.depuis)
    } else if (vue !== mode) {
      naviguer(mode, false, 'accueil')
    }
    setVue(mode)
  }

  function demarrerVisite() {
    if (compte) ouvrirVisite('visite')
    else setAcces({ mode: 'register', entrerApres: true })
  }

  const revenirAccueil = useCallback(() => {
    if (window.history.state?.depuis === 'accueil') {
      window.history.back()
      return
    }

    naviguer('accueil', true)
    setVue('accueil')
  }, [])

  const modeJeu: ModeJeu = vue === 'libre' ? 'libre' : 'visite'

  const quitterVisite = useCallback((partie: Checkpoint) => {
    setCheckpoints((actuels) => ({ ...actuels, [modeJeu]: partie }))
    revenirAccueil()
  }, [modeJeu, revenirAccueil])

  async function seDeconnecter() {
    setDeconnexion(true)
    setNotice('')
    try {
      await logout()
      setCompte(null)
      setPortefeuille(undefined)
      setWalletError(undefined)
      setAvatar(undefined)
      setAvatarError(false)
      setCheckpoints((actuels) => ({ ...actuels, visite: undefined }))
    } catch {
      setNotice('La déconnexion a échoué. Réessayez.')
    } finally {
      setDeconnexion(false)
    }
  }

  const entrerSalle = useCallback((partie: Checkpoint, salle: Salle) => {
    setCheckpoints((actuels) => ({ ...actuels, [modeJeu]: partie }))
    naviguer(salle, false, modeJeu)
    setVue(salle)
  }, [modeJeu])

  function revenirDeSalle(destination: ModeJeu | 'mini-jeux') {
    if (window.history.state?.depuis === destination) {
      window.history.back()
      return
    }
    naviguer(destination, true)
    setVue(destination)
  }

  const username = compte?.username
  const wallet = portefeuille?.username === username ? portefeuille?.value : undefined
  const personnage = compte && avatar !== undefined
    ? withOutfit(avatar ?? initialAvatar(compte.username), wallet?.outfit)
    : undefined

  const enregistrerWallet = useCallback((value: Wallet) => {
    if (!username) return
    setPortefeuille((current) => current?.username === username && current.value.version > value.version
      ? current
      : { username, value })
  }, [username])

  useEffect(() => {
    if (!username) return
    const controller = new AbortController()
    readWallet(controller.signal).then((value) => {
      if (controller.signal.aborted) return
      enregistrerWallet(value)
      setWalletError(undefined)
    }).catch(() => {
      if (!controller.signal.aborted) setWalletError(username)
    })
    return () => controller.abort()
  }, [username, enregistrerWallet, vue, walletRetry])

  const walletProps = {
    wallet,
    walletFailed: !!username && walletError === username,
    onWallet: enregistrerWallet,
    onRetry: () => setWalletRetry((value) => value + 1),
    onLogin: () => setAcces({ mode: 'login', entrerApres: false }),
  }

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

  const closesAt = compte?.timeline?.closeAt
  const timelineLoaded = compte?.timeline !== undefined

  useEffect(() => {
    if (!username || !timelineLoaded) return
    const controller = new AbortController()
    async function refresh() {
      try {
        const updated = await readSession(controller.signal)
        if (controller.signal.aborted) return
        setCompte((current) => current && current.username === username && current.timeline?.closeAt === closesAt
          ? updated && { ...current, timeline: updated.timeline }
          : current)
        if (!updated) {
          setSettings(false)
          setAvatar(undefined)
          setCheckpoints((actuels) => ({ ...actuels, visite: undefined }))
          setNotice('Ta session a pris fin.')
        }
      } catch {
        // A temporary connection failure leaves the last known deadline visible.
      }
    }
    const timer = window.setInterval(refresh, 15_000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [username, closesAt, timelineLoaded])

  const reminder = compte?.timeline?.remindedAt
  const welcome = compte?.timeline?.welcomePending === true
  const accountNotice = compte && !settings && (welcome || (reminder && reminder !== dismissedReminder)) && (
    <AccountNotice account={compte} welcome={welcome} onClose={() => {
      if (welcome) {
        setCompte((current) => current?.timeline
          ? { ...current, timeline: { ...current.timeline, welcomePending: false } }
          : current)
      } else {
        setDismissedReminder(reminder ?? undefined)
      }
    }} />
  )

  const sauvegarder = useCallback((passage: Passage) => {
    if (resetEnCours.current) return Promise.reject(new Error('Réinitialisation en cours'))
    const operation = saveProgress(passage).then((saved) => {
      if (saved.wallet) enregistrerWallet(saved.wallet)
      setCompte((current) => current && current.username === username
        ? { ...current, year: Math.max(current.year ?? epoques[0].year, saved.year) }
        : current)
    }).finally(() => sauvegardes.current.delete(operation))
    sauvegardes.current.add(operation)
    return operation
  }, [username, enregistrerWallet])

  async function recommencerHistoire() {
    if (resetEnCours.current) return
    resetEnCours.current = true
    setResetting(true)
    try {
      await Promise.allSettled(sauvegardes.current)
      const year = await resetProgress()
      setCompte((current) => current && current.username === username ? { ...current, year } : current)
      setCheckpoints((actuels) => ({ ...actuels, visite: undefined }))
      setVersionHistoire((version) => version + 1)
      setReset(false)
      if (vueDepuisHash() === 'start') ouvrirVisite('visite')
    } finally {
      resetEnCours.current = false
      setResetting(false)
    }
  }

  const settingsDialog = settings && compte && (
    <SettingsDialog username={compte.username} administrator={compte.administrator} timeline={compte.timeline}
      initialTab={settings === 'closure' ? 'closure' : 'avatar'}
      onTimelineChange={(timeline) => setCompte((current) => current && { ...current, timeline })}
      avatar={avatar} loadFailed={avatarError}
      onRetry={() => { setAvatarError(false); setAvatarRetry((value) => value + 1) }}
      onClose={() => setSettings(false)} onSave={setAvatar}
      onPasswordChanged={() => {
        setSettings(false)
        setCompte(null)
        setPortefeuille(undefined)
        setWalletError(undefined)
        setAvatar(undefined)
        setAvatarError(false)
        setCheckpoints((actuels) => ({ ...actuels, visite: undefined }))
        setNotice('Mot de passe modifié. Tu peux te reconnecter.')
        if (vue === 'visite') revenirAccueil()
      }} />
  )

  const dialogue: Acces | null = acces ?? (vue === 'visite' && compte === null
    ? { mode: 'register', entrerApres: true }
    : null)

  const authDialog = dialogue && (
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
        if (dialogue.entrerApres && vue !== 'visite' && !account.timeline?.welcomePending) ouvrirVisite('visite')
      }}
    />
  )

  const miniJeu = miniJeux.find(({ id }) => vue === `mini-jeux/${id}`)
  const salle = miniJeu?.salle ?? vue
  const retourSalle = miniJeu ? 'mini-jeux' : window.history.state?.depuis === 'libre' ? 'libre' : 'visite'
  const retourMiniJeux = miniJeu ? 'Mini-jeux' : undefined
  const quitterSalle = () => revenirDeSalle(retourSalle)

  if (salle === 'salle-2008') return <>
    <Casino2008 key={`${vue}:${username ?? 'demo'}`} onExit={quitterSalle} exitLabel={retourMiniJeux}
      initialTable={miniJeu?.table} sessionReady={compte !== undefined} connected={!!compte} {...walletProps} />
    {authDialog}
    {!authDialog && accountNotice}
  </>
  if (salle === 'salle-2024') return <>
    <Casino key={username ?? 'demo'} onExit={quitterSalle} exitLabel={retourMiniJeux}
      sessionReady={compte !== undefined} connected={!!compte} {...walletProps} />
    {authDialog}
    {!authDialog && accountNotice}
  </>
  if (salle === 'salle-2019') return <><LeMur onExit={quitterSalle} exitLabel={retourMiniJeux} />{accountNotice}</>

  if (vue === 'libre' || (vue === 'visite' && compte)) {
    const savedYear = compte?.year ?? epoques[0].year
    const index = vue === 'libre' ? 0 : Math.max(0, epoques.findIndex(({ year }) => year === savedYear))
    const partie = checkpoints[vue] ?? { jeu: premiereCase(index), anneeAtteinte: epoques[index].year }

    return <><Musee key={vue === 'visite' ? versionHistoire : vue} onExit={quitterVisite} onRoomEnter={entrerSalle}
      onSettings={compte ? () => setSettings(true) : undefined} avatar={personnage} wallet={wallet} initialGame={partie}
      progression={vue === 'visite' ? { savedYear, onProgress: sauvegarder } : undefined} />{settingsDialog}{accountNotice}</>
  }

  return (
    <main className="home">
      <header className="home-header">
        <p className="event"><span className="event-mark" aria-hidden="true" /> Nuit de l’Info <span className="event-year">2026</span></p>
        <div className="home-account">
          {compte ? (
            <>
              <div className="home-account-name player-badge">{personnage && <Portrait avatar={personnage} />}{personnage?.name ?? compte.username}</div>
              {wallet && vue !== 'boutique' && <span className="wallet-balance" aria-label="Solde">{leoMoney(wallet.balance)}</span>}
              <button type="button" disabled={resetting} onClick={() => setSettings(true)}>Paramètres</button>
              <button type="button" disabled={resetting} onClick={() => setSettings('closure')}>Fermeture du compte</button>
              <button type="button" disabled={deconnexion || resetting} onClick={seDeconnecter}>Déconnexion</button>
            </>
          ) : (
            <button type="button" disabled={compte === undefined} onClick={() => setAcces({ mode: 'login', entrerApres: false })}>
              Connexion
            </button>
          )}
        </div>
      </header>

      {vue === 'start' ? (
        <MenuPage key={vue} titre="Choisir un mode" onBack={revenirAccueil}>
          <div className="menu-options">
            <button type="button" className="menu-option" aria-labelledby="story-choice" aria-describedby="story-choice-description"
              disabled={compte === undefined || deconnexion || resetting} onClick={demarrerVisite}>
              <strong id="story-choice">Histoire</strong>
              <span id="story-choice-description">Franchissez les portails pour débloquer les escales. Votre progression est sauvegardée sur votre compte.</span>
            </button>
            <button type="button" className="menu-option" aria-labelledby="free-choice" aria-describedby="free-choice-description" onClick={() => ouvrirVisite('libre')}>
              <strong id="free-choice">Libre</strong>
              <span id="free-choice-description">Choisissez n’importe quelle époque sur la frise dès le départ.</span>
            </button>
          </div>
          {compte && <button type="button" className="back-button reset-button" disabled={deconnexion || resetting} onClick={() => setReset(true)}>Réinitialiser le mode Histoire</button>}
        </MenuPage>
      ) : vue === 'rgpd' ? (
        <MenuPage key={vue} titre="RGPD · Données personnelles" onBack={revenirAccueil}>
          <div className="museum-summary">
            <section>
              <h2>Données utilisées</h2>
              <p>Le musée utilise ton pseudo, l’empreinte de ton mot de passe et ta session pour gérer l’accès. Il conserve ton avatar, ta progression et ton solde LeoMoney pour reprendre la partie. Les administrateurs examinent les demandes de compte.</p>
            </section>
            <section>
              <h2>Fermeture et conservation</h2>
              <p>Choisis une échéance modifiable ou annulable. Le musée affiche un rappel dans l’application environ 24 heures avant la fermeture.</p>
              <ul>
                <li><strong>Standard.</strong> Le compte est supprimé à la fermeture.</li>
                <li><strong>Longue.</strong> Tu peux te reconnecter pendant 30 jours pour télécharger ton profil et ta progression. Les données sont ensuite supprimées.</li>
              </ul>
              {compte && <button className="back-button" type="button" onClick={() => setSettings('closure')}>Programmer ou modifier ma fermeture</button>}
            </section>
            <section>
              <h2>Tes droits</h2>
              <p>Tu peux demander l’accès à tes données, leur rectification, leur effacement ou la limitation de leur traitement. Selon le traitement, tu peux aussi exercer les droits d’opposition et de portabilité. Tu peux adresser une réclamation à la CNIL.</p>
              <p><a className="demo-entry" href="https://www.cnil.fr/fr/passer-laction/les-droits-des-personnes-sur-leurs-donnees">Lire le guide des droits de la CNIL</a></p>
            </section>
          </div>
        </MenuPage>
      ) : vue === 'demo' ? (
        <MenuPage key={vue} titre="Démo express" onBack={revenirAccueil}>
          <p>En mode Libre, choisis une année sur la frise. Conduis avec les flèches jusqu’au portail bleu de 2008, 2019 ou 2024. Le menu Mini-jeux donne aussi accès aux salles.</p>
          <nav className="demo-links" aria-label="Parcours de démonstration">
            <a className="back-button" href="#libre">Labyrinthe libre</a>
            <a className="back-button" href="#mini-jeux">Mini-jeux</a>
            <a className="back-button" href="#start">Parcours de compte</a>
            <a className="back-button" href="#resume">Aide et raccourcis</a>
          </nav>
        </MenuPage>
      ) : vue === 'mini-jeux' ? (
        <MenuPage key={vue} titre="Mini-jeux" onBack={revenirAccueil}>
          <div className="menu-options">
            {miniJeux.map(({ id, titre, contexte }) => (
              <button type="button" className="menu-option" key={id} aria-labelledby={`game-${id}`} aria-describedby={`game-${id}-context`} onClick={() => {
                const destination = `mini-jeux/${id}` as const
                naviguer(destination, false, 'mini-jeux')
                setVue(destination)
              }}>
                <strong id={`game-${id}`}>{titre}</strong>
                <span id={`game-${id}-context`}>{contexte}</span>
              </button>
            ))}
          </div>
        </MenuPage>
      ) : vue === 'boutique' ? (
        <MenuPage key={vue} titre="Boutique" onBack={revenirAccueil}>
          {compte === undefined ? <p>Chargement du compte…</p> : <Shop key={username ?? 'invité'} username={username} avatar={avatar} {...walletProps} />}
        </MenuPage>
      ) : vue === 'resume' ? (
        <MenuPage key={vue} titre="Résumé" onBack={revenirAccueil}><Resume /></MenuPage>
      ) : <section className="home-content" aria-labelledby="museum-title">
        <div className="home-copy">
          <h1 id="museum-title">Musée<br /><span>du</span> <em>temps</em></h1>
          <p className="home-description">Au volant d’un tracteur, traversez les portails et découvrez ce qui a marqué chaque époque.</p>
          <nav className="home-menu" aria-label="Menu principal">
            <button type="button" className="start-button" onClick={() => ouvrirDepuisAccueil('start')}>
              <span className="play-icon" aria-hidden="true" />
              Start
            </button>
            <div className="home-secondary">
              <button type="button" className="back-button" onClick={() => ouvrirDepuisAccueil('mini-jeux')}>Mini-jeux</button>
              <button type="button" className="back-button" onClick={() => ouvrirDepuisAccueil('boutique')}>Boutique</button>
              <button type="button" className="back-button" onClick={() => ouvrirDepuisAccueil('resume')}>Résumé</button>
            </div>
          </nav>
          <p className="departure">Première escale <strong>{epoques[0].year}</strong> · <a className="demo-entry" href="#demo">Démo express</a> · <a className="demo-entry" href="#rgpd">RGPD</a></p>
          {notice && <p className="home-auth-notice" role="status">{notice}</p>}
        </div>
        <div className="portal-stage" aria-hidden="true">
          <div className="portal-frame">
            <div className="portal-ring"><div className="portal-core" /></div>
          </div>
        </div>
      </section>}

      <footer className="home-footer" aria-label="Période couverte par le musée">
        <span>{epoques[0].year}</span>
        <span className="timeline" aria-hidden="true" />
        <span>{epoques[epoques.length - 1].year}</span>
      </footer>

      {settingsDialog}
      {accountNotice}
      {reset && <ResetDialog onCancel={() => setReset(false)} onConfirm={recommencerHistoire} />}

      {authDialog}
    </main>
  )
}

export default App
