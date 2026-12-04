import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { authenticate, AuthError, authUnavailable } from './api'
import type { Account, Mode } from './api'
import { modifierPseudo } from './pseudo'
import './AuthDialog.css'

type Props = {
  initialMode: Mode
  onClose: () => void
  onSuccess: (account: Account) => void
}

export default function AuthDialog({ initialMode, onClose, onSuccess }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const usernameInput = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  const [mode, setMode] = useState(initialMode)
  const [username, setUsername] = useState('')
  const [pseudoAvantChangement, setPseudoAvantChangement] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<{ message: string; username?: boolean } | null>(null)
  const registering = mode === 'register'

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    usernameInput.current?.focus()
    return () => {
      request.current?.abort()
      element?.close()
    }
  }, [])

  function changerMode(next: Mode) {
    if (next === mode) return
    setMode(next)
    if (pseudoAvantChangement !== null) setUsername(pseudoAvantChangement)
    setPseudoAvantChangement(null)
    setPassword('')
    setVisible(false)
    setError(null)
    usernameInput.current?.focus()
  }

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const pseudo = username.trim()
    if (!registering) {
      if (pseudoAvantChangement !== null) {
        usernameInput.current?.focus()
        return
      }

      const pseudoModifie = modifierPseudo(pseudo)
      if (pseudoModifie !== pseudo) {
        setPseudoAvantChangement(username)
        setUsername(pseudoModifie)
        setError({ message: 'Une lettre de ton pseudo a changé. Corrige-le et réessaie.', username: true })
        usernameInput.current?.focus()
        return
      }
    }
    setPending(true)
    setError(null)
    const submission = new AbortController()
    request.current = submission

    try {
      const account = await authenticate(mode, { username: pseudo, password }, submission.signal)
      if (!submission.signal.aborted) onSuccess(account)
    } catch (failure) {
      if (submission.signal.aborted) return
      const status = failure instanceof AuthError ? failure.status : null
      if (registering && status === 409) {
        setError({ message: 'Ce pseudo est déjà utilisé. Choisissez-en un autre ou connectez-vous.', username: true })
      } else if (status === 401) {
        setError({ message: 'Pseudo ou mot de passe incorrect.' })
      } else if (status === 400) {
        setError({ message: 'Vérifiez votre pseudo et votre mot de passe.' })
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
      className="auth-dialog"
      ref={dialog}
      aria-labelledby="auth-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
    >
      <div className="auth-layout">
        <div className="auth-panel">
          <div className="auth-modes" role="group" aria-label="Accès au musée">
            <button type="button" aria-pressed={!registering} disabled={pending} onClick={() => changerMode('login')}>Connexion</button>
            <button type="button" aria-pressed={registering} disabled={pending} onClick={() => changerMode('register')}>Inscription</button>
          </div>

          <h2 id="auth-title">{registering ? 'Créer un compte' : 'Se connecter'}</h2>

          <form className="auth-form" onSubmit={envoyer} aria-busy={pending}>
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
                  setPseudoAvantChangement(null)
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
                    if (pseudoAvantChangement === null) setError(null)
                  }}
                />
                <button type="button" disabled={pending} onClick={() => setVisible(!visible)}>
                  {visible ? 'Masquer' : 'Afficher'}
                </button>
              </div>
              {registering && <p className="auth-hint" id="auth-password-hint">Au moins 8 caractères.</p>}
            </div>

            {error && <p id="auth-error" className="auth-error" role="alert">{error.message}</p>}

            <button type="submit" className="auth-submit" disabled={pending}>
              {pending ? 'Patientez…' : registering ? 'Créer mon compte' : 'Me connecter'}
            </button>
          </form>
        </div>
        <div className="auth-art" aria-hidden="true" />
      </div>
      <button className="auth-close" type="button" aria-label="Fermer" disabled={pending} onClick={onClose}>×</button>
    </dialog>
  )
}
