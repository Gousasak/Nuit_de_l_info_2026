import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AuthError } from '../auth/api'
import { changePassword, saveAvatar, type Avatar } from './api'
import Portrait from './Portrait'

type Props = {
  username: string
  avatar: Avatar | null | undefined
  loadFailed: boolean
  onRetry: () => void
  onClose: () => void
  onSave: (avatar: Avatar) => void
  onPasswordChanged: () => void
}

function initialAvatar(username: string): Avatar {
  return { name: username, gender: 'neutre', skinColor: '#bd815c', hairColor: '#412925', hairStyle: 'court', outfitColor: '#b04d24', accessory: 'aucun' }
}

export default function SettingsDialog({ username, avatar, loadFailed, onRetry, onClose, onSave, onPasswordChanged }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const [tab, setTab] = useState<'avatar' | 'password'>('avatar')
  const [draft, setDraft] = useState<Avatar>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const appearance = draft ?? avatar ?? initialAvatar(username)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => {
      request.current?.abort()
      element?.close()
    }
  }, [])

  function selectTab(next: typeof tab) {
    setTab(next)
    setError('')
    setNotice('')
  }

  function edit<Key extends keyof Avatar>(key: Key, value: Avatar[Key]) {
    setDraft({ ...appearance, [key]: value })
    setError('')
    setNotice('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const values = new FormData(event.currentTarget)
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setError('')
    setNotice('')
    try {
      if (tab === 'avatar') {
        const saved = await saveAvatar(appearance, controller.signal)
        onSave(saved)
        setDraft(undefined)
        setNotice('Personnage enregistré.')
      } else {
        const current = String(values.get('currentPassword') ?? '')
        const next = String(values.get('newPassword') ?? '')
        if (next !== values.get('confirmation')) {
          setError('Les deux nouveaux mots de passe doivent correspondre.')
          return
        }
        await changePassword(current, next, controller.signal)
        onPasswordChanged()
      }
    } catch (failure) {
      if (controller.signal.aborted) return
      const status = failure instanceof AuthError ? failure.status : null
      setError(tab === 'password' && status === 403
        ? 'Vérifie ton mot de passe actuel et réessaie.'
        : 'Enregistrement impossible. Vérifie les champs et réessaie.')
    } finally {
      if (request.current === controller) request.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <dialog className="auth-dialog settings-dialog" ref={dialog} aria-labelledby="settings-title" onCancel={(event) => {
      event.preventDefault()
      if (!pending) onClose()
    }}>
      <div className="auth-panel">
        <button type="button" className="auth-close" onClick={onClose} disabled={pending} aria-label="Fermer">×</button>
        <div className="auth-modes" role="group" aria-label="Paramètres">
          <button type="button" aria-pressed={tab === 'avatar'} disabled={pending} onClick={() => selectTab('avatar')}>Personnage</button>
          <button type="button" aria-pressed={tab === 'password'} disabled={pending} onClick={() => selectTab('password')}>Mot de passe</button>
        </div>
        <h2 id="settings-title">{tab === 'password' ? 'Modifier le mot de passe' : avatar ? 'Modifier mon personnage' : 'Créer mon personnage'}</h2>

        {tab === 'avatar' && avatar === undefined ? (
          loadFailed
            ? <p role="status">Personnage indisponible. <button type="button" className="back-button" onClick={onRetry}>Réessayer</button></p>
            : <p role="status">Chargement du personnage…</p>
        ) : (
          <form className="auth-form" onSubmit={submit} aria-busy={pending}>
            {tab === 'avatar' ? (
              <div className="settings-avatar-layout">
                <div className="settings-preview"><Portrait avatar={appearance} /><strong>{appearance.name || 'Ton personnage'}</strong></div>
                <fieldset className="settings-fields" disabled={pending}>
                  <label className="auth-field">Nom du personnage
                    <input required maxLength={60} value={appearance.name} onChange={(event) => edit('name', event.target.value)} />
                  </label>
                  <label className="auth-field">Genre
                    <select value={appearance.gender} onChange={(event) => edit('gender', event.target.value as Avatar['gender'])}>
                      <option value="neutre">Neutre</option><option value="feminin">Féminin</option><option value="masculin">Masculin</option>
                    </select>
                  </label>
                  <label className="auth-field">Coiffure
                    <select value={appearance.hairStyle} onChange={(event) => edit('hairStyle', event.target.value as Avatar['hairStyle'])}>
                      <option value="court">Courte</option><option value="long">Longue</option><option value="boucle">Bouclée</option><option value="rase">Rasée</option>
                    </select>
                  </label>
                  <label className="auth-field">Accessoire
                    <select value={appearance.accessory} onChange={(event) => edit('accessory', event.target.value as Avatar['accessory'])}>
                      <option value="aucun">Aucun</option><option value="lunettes">Lunettes</option><option value="casquette">Casquette</option>
                    </select>
                  </label>
                  <div className="settings-colors">
                    <label className="auth-field">Peau <input type="color" value={appearance.skinColor} onChange={(event) => edit('skinColor', event.target.value)} /></label>
                    <label className="auth-field">Cheveux <input type="color" value={appearance.hairColor} onChange={(event) => edit('hairColor', event.target.value)} /></label>
                    <label className="auth-field">Tenue <input type="color" value={appearance.outfitColor} onChange={(event) => edit('outfitColor', event.target.value)} /></label>
                  </div>
                </fieldset>
              </div>
            ) : (
              <>
                <p className="auth-hint">Tu devras te reconnecter après le changement.</p>
                <label className="auth-field">Mot de passe actuel <input type="password" name="currentPassword" autoComplete="current-password" maxLength={128} required disabled={pending} /></label>
                <label className="auth-field">Nouveau mot de passe <input type="password" name="newPassword" autoComplete="new-password" minLength={8} maxLength={128} required disabled={pending} /></label>
                <label className="auth-field">Confirmer le nouveau mot de passe <input type="password" name="confirmation" autoComplete="new-password" minLength={8} maxLength={128} required disabled={pending} /></label>
              </>
            )}
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p role="status">{notice}</p>}
            <button type="submit" className="auth-submit" disabled={pending}>{pending ? 'Enregistrement…' : 'Enregistrer'}</button>
          </form>
        )}
      </div>
    </dialog>
  )
}
