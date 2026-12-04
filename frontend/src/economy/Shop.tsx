import { useEffect, useState } from 'react'
import { AuthError } from '../auth/api'
import { initialAvatar, type Avatar } from '../avatar/api'
import Portrait from '../avatar/Portrait'
import { equipItem, leoMoney, readCatalog, type Item, type Wallet } from './api'
import { withOutfit } from './outfits'
import Vehicle from './Vehicle'
import './Shop.css'

type Props = {
  username?: string
  avatar?: Avatar | null
  wallet?: Wallet
  walletFailed: boolean
  onWallet: (value: Wallet) => void
  onRetry: () => void
  onLogin: () => void
}

export default function Shop({ username, avatar, wallet, walletFailed, onWallet, onRetry, onLogin }: Props) {
  const [catalog, setCatalog] = useState<Item[]>()
  const [catalogFailed, setCatalogFailed] = useState(false)
  const [catalogRetry, setCatalogRetry] = useState(0)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    readCatalog(controller.signal).then(setCatalog).catch(() => {
      if (!controller.signal.aborted) setCatalogFailed(true)
    })
    return () => controller.abort()
  }, [catalogRetry])

  async function equip(item: Item) {
    setPending(true)
    setMessage('')
    try {
      onWallet(await equipItem(item.id))
      setMessage(`${item.label} · Équipé`)
    } catch (error) {
      setMessage(error instanceof AuthError && error.status === 409
        ? 'Ton solde LeoMoney est insuffisant pour cet achat.'
        : 'La boutique est indisponible. Réessaie.')
      onRetry()
    } finally {
      setPending(false)
    }
  }

  return <div className="shop">
    {!username ? (
      <p>Connecte-toi pour acheter et équiper des cosmétiques. <button type="button" className="back-button" onClick={onLogin}>Se connecter</button></p>
    ) : wallet ? (
      <p className="wallet-balance">Solde <strong>{leoMoney(wallet.balance)}</strong></p>
    ) : walletFailed ? (
      <p>Solde indisponible. <button type="button" className="back-button" onClick={onRetry}>Réessayer</button></p>
    ) : <p>Chargement du solde…</p>}
    <p>En mode Histoire, un premier passage rapporte 100 LeoMoney. Chaque nouveau passage rapporte 20 LeoMoney.</p>
    {!catalog && (catalogFailed
      ? <p>Catalogue indisponible. <button type="button" className="back-button" onClick={() => {
        setCatalogFailed(false)
        setCatalogRetry(catalogRetry + 1)
      }}>Réessayer</button></p>
      : <p>Chargement du catalogue…</p>)}
    <p className="shop-message" role="status">{message}</p>
    {catalog && [false, true].map((vehicles) => (
      <section key={String(vehicles)} className="shop-category">
        <h2>{vehicles ? 'Véhicules' : 'Personnage'}</h2>
        <div className="shop-grid">
          {catalog.filter((item) => item.vehicle === vehicles).map((item) => {
            const equipped = item.id === (vehicles ? wallet?.vehicle : wallet?.outfit)
            const owned = item.price === 0 || wallet?.owned.includes(item.id)
            const action = equipped ? 'Équipé' : owned ? 'Équiper' : 'Acheter et équiper'
            return <article className="shop-item" key={item.id}>
              <div className="shop-preview">
                {vehicles ? (
                  <svg viewBox="-25 -17 50 34" aria-hidden="true"><Vehicle vehicle={item.id} /></svg>
                ) : <Portrait avatar={withOutfit(avatar ?? initialAvatar(username ?? 'Voyageur'), item.id)} />}
              </div>
              <h3>{item.label}</h3>
              <p>{item.price === 0 ? 'Inclus' : owned ? 'Dans ta collection' : leoMoney(item.price)}</p>
              <button type="button" className="back-button"
                aria-label={`${action} · ${item.label}`}
                disabled={pending || !wallet || equipped || (!owned && wallet.balance < item.price)}
                onClick={() => equip(item)}>
                {action}
              </button>
            </article>
          })}
        </div>
      </section>
    ))}
  </div>
}
