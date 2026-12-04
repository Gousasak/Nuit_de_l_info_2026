import { useEffect, useRef, useState } from 'react'
import { acknowledgeWelcome, formatDate, type Account } from './api'

type Props = {
  account: Account
  welcome: boolean
  onClose: () => void
}

export default function AccountNotice({ account, welcome, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    title.current?.focus()
    return () => element?.close()
  }, [])

  async function close() {
    if (pending) return
    if (!welcome) {
      onClose()
      return
    }
    setPending(true)
    setError('')
    try {
      await acknowledgeWelcome()
      onClose()
    } catch {
      setError('Impossible d’enregistrer la fin du guide. Réessaie.')
    } finally {
      setPending(false)
    }
  }

  return (
    <dialog className="auth-dialog settings-dialog" ref={dialog} aria-labelledby="account-notice-title"
      onCancel={(event) => { event.preventDefault(); void close() }}>
      <div className="auth-panel auth-form">
        <h2 id="account-notice-title" ref={title} tabIndex={-1}>{welcome ? 'Ton compte est actif' : 'Rappel de fermeture'}</h2>
        {welcome ? (
          <>
            <p>Ton identifiant <strong>{account.username}</strong></p>
            <p>Ton accès joueur inclut la visite du musée, la personnalisation de ton personnage et la sauvegarde de ta progression.</p>
            <ol>
              <li>Choisis « Start », puis « Histoire » pour commencer ta visite avec sauvegarde.</li>
              <li>Utilise les flèches du clavier ou les commandes à l’écran pour avancer vers les portails.</li>
              <li>Ouvre les paramètres pour retrouver ton personnage et gérer ton compte.</li>
            </ol>
          </>
        ) : (
          <>
            {account.timeline?.closeAt && <p>Ton accès prendra fin le <strong>{formatDate(account.timeline.closeAt)}</strong>.</p>}
            <p>Tu peux modifier ou annuler la fermeture dans les paramètres avant cette échéance.</p>
          </>
        )}
        <button type="button" className="auth-submit" disabled={pending} onClick={() => void close()}>
          {welcome ? 'Terminer le guide' : 'Fermer le rappel'}
        </button>
        {error && <p className="auth-error" role="alert">{error}</p>}
      </div>
    </dialog>
  )
}
