import { useEffect, useState, type FormEvent } from 'react'
import {
  cancelClosure, decideRequest, formatDate, readRequests, requestLabels, scheduleClosure,
  type AccountRequest, type AccountTimeline, type RequestStatus,
} from './api'

function nextDate(closeAt?: string | null) {
  const date = closeAt ? new Date(closeAt) : new Date(Date.now() + 48 * 60 * 60 * 1000)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function ClosureForm({ timeline, onChange }: { timeline?: AccountTimeline; onChange: (timeline: AccountTimeline) => void }) {
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function update(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (pending) return
    setPending(true)
    setNotice('')
    setError('')
    try {
      if (event) {
        const form = new FormData(event.currentTarget)
        const date = new Date(String(form.get('closeAt')))
        onChange(await scheduleClosure(date.toISOString(), form.get('retention')))
        setNotice('Fermeture programmée.')
      } else {
        onChange(await cancelClosure())
        setNotice('Fermeture annulée.')
      }
    } catch {
      setError('La modification a échoué. Vérifie que l’échéance est comprise entre 24 heures et un an, puis réessaie.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={update} aria-busy={pending}>
      {timeline?.closeAt && (
        <p>Fermeture prévue le <strong>{formatDate(timeline.closeAt)}</strong>.
          {timeline.retentionDays ? ' Les données seront conservées 30 jours après la fermeture.' : ' Les données seront supprimées à la fermeture.'}
        </p>
      )}
      <p className="auth-hint" id="closure-hint">Choisis une échéance dans ton heure locale, entre 24 heures et un an. Un rappel apparaît dans le musée 24 heures avant la fermeture.</p>
      <label className="auth-field">Date et heure de fermeture
        <input key={timeline?.closeAt ?? 'new'} type="datetime-local" name="closeAt" defaultValue={nextDate(timeline?.closeAt)} required disabled={pending} aria-describedby="closure-hint" />
      </label>
      <label className="auth-field">Conservation après fermeture
        <select key={timeline?.retentionDays ?? 'standard'} name="retention" defaultValue={timeline?.retentionDays ? 'LONG' : 'STANDARD'} disabled={pending}>
          <option value="STANDARD">Standard · suppression à la fermeture</option>
          <option value="LONG">Longue · 30 jours pour télécharger le profil et la progression</option>
        </select>
      </label>
      <div className="auth-actions">
        <button className="auth-submit" type="submit" disabled={pending}>{timeline?.closeAt ? 'Modifier l’échéance' : 'Programmer la fermeture'}</button>
        {timeline?.closeAt && <button className="back-button" type="button" disabled={pending} onClick={() => void update()}>Annuler la fermeture</button>}
      </div>
      {notice && <p role="status">{notice}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </form>
  )
}

export function RequestReview() {
  const [requests, setRequests] = useState<AccountRequest[]>()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    readRequests(controller.signal).then((list) => {
      if (!controller.signal.aborted) setRequests(list)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Impossible de charger les demandes.')
    })
    return () => controller.abort()
  }, [refresh])

  async function decide(event: FormEvent<HTMLFormElement>, request: AccountRequest) {
    event.preventDefault()
    const status = new FormData(event.currentTarget).get('decision') as RequestStatus
    setBusy(true)
    setError('')
    try {
      const updated = await decideRequest(request.id, status)
      setRequests((current) => current?.map((row) => row.id === request.id ? updated : row))
      setNotice(`${updated.username} · ${requestLabels[updated.status]}.`)
    } catch {
      setError('La décision n’a pas été enregistrée. Actualise les demandes avant de réessayer.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-form" aria-label="Demandes reçues">
      <button className="back-button" type="button" disabled={busy} onClick={() => { setError(''); setRefresh(refresh + 1) }}>Actualiser les demandes</button>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <p role="status">{notice || (!requests && !error ? 'Chargement des demandes…' : '')}</p>
      {requests?.length === 0 && <p>Aucune demande pour le moment.</p>}
      {requests?.map((request) => {
        const decided = request.status === 'APPROVED' || request.status === 'REJECTED'
        return (
          <section className="account-request auth-form" key={request.id} aria-label={request.username}>
            <p><strong>{request.username}</strong> · {requestLabels[request.status]}</p>
            {request.status === 'APPROVED' && <p className="auth-hint">Accès joueur au musée, au personnage et à la sauvegarde. Le récapitulatif et le guide sont disponibles pour le joueur.</p>}
            {!decided && (
              <form className="auth-form" onSubmit={(event) => void decide(event, request)}>
                <label className="auth-field">Décision pour {request.username}
                  <select name="decision" key={request.status} defaultValue="" required disabled={busy}>
                    <option value="" disabled>Choisir une décision</option>
                    {request.status === 'REVIEW'
                      ? <option value="SENT">Remettre en attente</option>
                      : <option value="REVIEW">{request.status === 'PAUSED' ? 'Reprendre' : 'Mettre en cours'}</option>}
                    {request.status !== 'PAUSED' && <>
                      <option value="PAUSED">Mettre en pause</option>
                      <option value="APPROVED">Accepter</option>
                      <option value="REJECTED">Refuser</option>
                    </>}
                  </select>
                </label>
                <button className="auth-submit" type="submit" disabled={busy}>Enregistrer la décision</button>
              </form>
            )}
          </section>
        )
      })}
    </section>
  )
}
