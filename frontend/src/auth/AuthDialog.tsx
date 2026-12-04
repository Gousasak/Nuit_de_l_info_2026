import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { authenticate, AuthError, authUnavailable, formatDate, readTracking, requestLabels } from './api'
import type { Account, AccountRequest, ClosedAccount, Mode } from './api'
import AvatarEditor from '../avatar/AvatarEditor'
import { initialAvatar, type Avatar } from '../avatar/api'
import { modifierPseudo } from './pseudo'
import './AuthDialog.css'

type Props = {
  initialMode: Mode
  onClose: () => void
  onSuccess: (account: Account) => void
}

export default function AuthDialog({ initialMode, onClose, onSuccess }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const usernameInput = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  const [tracking, setTracking] = useState<AccountRequest | null>(null)
  const [archive, setArchive] = useState<ClosedAccount | null>(null)
  const archiveTitle = useRef<HTMLHeadingElement>(null)
  const [trackingIssue, setTrackingIssue] = useState(false)
  const [checking, setChecking] = useState(true)
  const trackingTitle = useRef<HTMLHeadingElement>(null)
  const [mode, setMode] = useState(initialMode)
  const [avatar, setAvatar] = useState<Avatar>()
  const [choisirApparence, setChoisirApparence] = useState(false)
  const [username, setUsername] = useState('')
  const [originalUsername, setOriginalUsername] = useState<string>()
  const usernameChecked = useRef(false)
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<{ message: string; username?: boolean } | null>(null)
  const registering = mode === 'register'
  const editionAvatar = registering && choisirApparence

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => {
      request.current?.abort()
      element?.close()
    }
  }, [])

  useEffect(() => {
    if (editionAvatar) title.current?.focus()
    else usernameInput.current?.focus()
  }, [editionAvatar])

  const trackingId = tracking?.id
  const showingTracking = tracking !== null

  useEffect(() => {
    const controller = new AbortController()
    readTracking(controller.signal).then((value) => {
      if (!controller.signal.aborted) setTracking(value)
    }).catch(() => {
      // The form remains available when the status service cannot be reached.
    }).finally(() => {
      if (!controller.signal.aborted) setChecking(false)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!trackingId) return
    const controller = new AbortController()
    trackingTitle.current?.focus()
    let timer: number
    async function refresh() {
      try {
        const updated = await readTracking(controller.signal)
        if (!controller.signal.aborted) {
          if (updated?.id === trackingId) setTracking(updated)
          setTrackingIssue(updated?.id !== trackingId)
        }
      } catch {
        if (!controller.signal.aborted) setTrackingIssue(true)
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, 2000)
      }
    }
    timer = window.setTimeout(refresh, 2000)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [trackingId])

  useEffect(() => {
    if (!showingTracking && !checking) usernameInput.current?.focus()
  }, [showingTracking, checking])

  useEffect(() => {
    if (archive) archiveTitle.current?.focus()
  }, [archive])

  function revenirIdentifiants() {
    setChoisirApparence(false)
    setError(null)
  }

  function changerMode(next: Mode) {
    if (next === mode) return
    setMode(next)
    if (originalUsername !== undefined) setUsername(originalUsername)
    setOriginalUsername(undefined)
    usernameChecked.current = false
    revenirIdentifiants()
    setPassword('')
    setVisible(false)
    setError(null)
    usernameInput.current?.focus()
  }

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const pseudo = username.trim()
    if (registering && !editionAvatar) {
      setAvatar((actuel) => actuel ?? initialAvatar(pseudo))
      setChoisirApparence(true)
      setError(null)
      return
    }
    if (!registering && !usernameChecked.current) {
      usernameChecked.current = true
      const changed = modifierPseudo(pseudo)
      if (changed !== pseudo) {
        setOriginalUsername(username)
        setUsername(changed)
        setError({ message: 'Une lettre de ton pseudo a changé. Corrige-le ou rétablis ton pseudo.', username: true })
        usernameInput.current?.focus()
        return
      }
    }
    if (!registering && originalUsername !== undefined) {
      usernameInput.current?.focus()
      return
    }
    setPending(true)
    setError(null)
    const submission = new AbortController()
    request.current = submission

    try {
      const account = await authenticate(mode, { username: pseudo, password, avatar: editionAvatar ? avatar : undefined }, submission.signal)
      if (submission.signal.aborted) return
      if ('closedAt' in account) {
        setArchive(account)
        setPassword('')
      } else if ('status' in account) {
        setTrackingIssue(false)
        setTracking(account)
        setPassword('')
      } else {
        onSuccess(account)
      }
    } catch (failure) {
      if (submission.signal.aborted) return
      const status = failure instanceof AuthError ? failure.status : null
      if (registering && status === 409) {
        setChoisirApparence(false)
        setError({ message: 'Ce pseudo est déjà utilisé. Choisissez-en un autre ou connectez-vous.', username: true })
      } else if (status === 401) {
        setError({ message: 'Pseudo ou mot de passe incorrect.' })
      } else if (status === 400) {
        setError({ message: editionAvatar ? 'Vérifie les champs du personnage.' : 'Vérifiez votre pseudo et votre mot de passe.' })
      } else if (status === 403) {
        setError({ message: 'Le formulaire a expiré. Réessayez.' })
      } else {
        setError({ message: authUnavailable })
      }
    } finally {
      if (request.current === submission) request.current = null
      if (!submission.signal.aborted) setPending(false)
    }
  }

  return (
    <dialog
      className={editionAvatar ? 'auth-dialog settings-dialog' : 'auth-dialog'}
      ref={dialog}
      aria-labelledby="auth-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
    >
      {checking ? (
        <div className="auth-panel"><h2 id="auth-title">Accès au musée</h2><p role="status">Chargement…</p></div>
      ) : archive ? (
        <div className="auth-panel auth-form">
          <h2 id="auth-title" tabIndex={-1} ref={archiveTitle}>Ton compte est fermé</h2>
          <p>Tu peux télécharger ton profil et ta progression jusqu’au <strong>{formatDate(archive.purgeAt)}</strong>.</p>
          <a className="auth-submit auth-download"
            href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(archive, null, 2))}`}
            download="mes-donnees-musee.json">Télécharger mes données</a>
        </div>
      ) : tracking ? (
        <div className="auth-panel">
          <h2 id="auth-title" tabIndex={-1} ref={trackingTitle}>Suivi de la demande</h2>
          <div className="auth-form">
            <p>Pseudo <strong>{tracking.username}</strong></p>
            <p role="status" aria-atomic="true">État de la demande <strong>{requestLabels[tracking.status]}</strong></p>
            {trackingIssue && <p role="alert">Le suivi ne se met plus à jour. Ferme cette fenêtre et reconnecte-toi pour le reprendre.</p>}
            {tracking.status === 'APPROVED' && <p>Ton compte est actif. Connecte-toi pour retrouver ton récapitulatif et commencer la visite.</p>}
            {tracking.status === 'PAUSED' && <p>Un administrateur doit reprendre l’examen de ta demande.</p>}
            <button type="button" className="auth-submit" onClick={() => {
              setTracking(null)
              setUsername(tracking.username)
              setMode('login')
              revenirIdentifiants()
            }}>{tracking.status === 'APPROVED' ? 'Me connecter' : 'Revenir à la connexion'}</button>
          </div>
        </div>
      ) : (
        <div className="auth-layout">
          <div className="auth-panel">
            <div className="auth-modes" role="group" aria-label="Accès au musée">
              <button type="button" aria-pressed={!registering} disabled={pending} onClick={() => changerMode('login')}>Connexion</button>
              <button type="button" aria-pressed={registering} disabled={pending} onClick={() => changerMode('register')}>Inscription</button>
            </div>

            <h2 id="auth-title" tabIndex={-1} ref={title}>
              {editionAvatar ? 'Choisir mon apparence' : registering ? 'Demander un compte' : 'Se connecter'}
            </h2>

            <form className="auth-form" onSubmit={envoyer} aria-busy={pending}>
              {!registering && <p className="auth-hint">Ces identifiants te permettent aussi de retrouver une demande de compte.</p>}
              {editionAvatar && avatar ? (
                <AvatarEditor appearance={avatar} disabled={pending} onChange={(next) => {
                  setAvatar(next)
                  setError(null)
                }} />
              ) : (
                <>
                  <div className="auth-field">
                    <label htmlFor="auth-username">Pseudo</label>
                    <input
                      id="auth-username"
                      ref={usernameInput}
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      pattern={String.raw`[A-Za-z0-9_\-]{3,24}`}
                      minLength={3}
                      maxLength={24}
                      required
                      disabled={pending}
                      value={username}
                      aria-invalid={error?.username || undefined}
                      aria-describedby={error?.username ? 'auth-error' : registering ? 'auth-username-hint' : undefined}
                      onChange={(event) => {
                        setUsername(event.target.value)
                        setOriginalUsername(undefined)
                        setError(null)
                      }}
                    />
                    {registering && <p className="auth-hint" id="auth-username-hint">3 à 24 caractères. Lettres A–Z, chiffres, tirets et underscores.</p>}
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-password">Mot de passe</label>
                    <div className="auth-password">
                      <input
                        id="auth-password"
                        type={visible ? 'text' : 'password'}
                        autoComplete={registering ? 'new-password' : 'current-password'}
                        minLength={registering ? 8 : undefined}
                        maxLength={128}
                        required
                        disabled={pending}
                        value={password}
                        aria-describedby={registering ? 'auth-password-hint' : undefined}
                        onChange={(event) => {
                          setPassword(event.target.value)
                          if (originalUsername === undefined) setError(null)
                        }}
                      />
                      <button type="button" disabled={pending} onClick={() => setVisible(!visible)}>
                        {visible ? 'Masquer' : 'Afficher'}
                      </button>
                    </div>
                    {registering && <p className="auth-hint" id="auth-password-hint">Au moins 8 caractères.</p>}
                  </div>
                </>
              )}

              {error && <p id="auth-error" className="auth-error" role="alert">{error.message}</p>}
              {originalUsername !== undefined && (
                <button type="button" className="back-button" onClick={() => {
                  setUsername(originalUsername)
                  setOriginalUsername(undefined)
                  setError(null)
                  usernameInput.current?.focus()
                }}>Rétablir mon pseudo</button>
              )}

              <div className="auth-actions">
                {editionAvatar && <button className="back-button" type="button" disabled={pending} onClick={revenirIdentifiants}>Retour</button>}
                <button type="submit" className="auth-submit" disabled={pending}>
                  {pending ? 'Patientez…' : editionAvatar ? 'Envoyer ma demande' : registering ? 'Choisir mon apparence' : 'Me connecter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <button className="auth-close" type="button" aria-label="Fermer" disabled={pending} onClick={onClose}>×</button>
    </dialog>
  )
}
