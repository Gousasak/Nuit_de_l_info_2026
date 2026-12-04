import { useEffect, useRef, useState, type ReactNode } from 'react'
import { epoques } from './musee/epoques'

export function MenuPage({ titre, onBack, children }: { titre: string; onBack: () => void; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])

  return <section className="menu-page" aria-labelledby="menu-title">
    <button className="back-button" type="button" onClick={onBack}><span aria-hidden="true">← </span>Menu principal</button>
    <h1 id="menu-title" ref={heading} tabIndex={-1}>{titre}</h1>
    {children}
  </section>
}

export function Resume() {
  return <div className="museum-summary">
    <section aria-labelledby="summary-visit">
      <h2 id="summary-visit">Visiter le Musée du temps</h2>
      <p>Créé pour la Nuit de l’Info 2026, le Musée du temps traverse {epoques.length} époques, de 2006 à 2046. Chaque escale associe un labyrinthe à des repères historiques ou à un récit de fiction.</p>
      <p>Conduisez le tracteur avec les flèches du clavier ou les commandes à l’écran. Le portail doré mène à l’escale suivante, les violets reviennent vers des escales précédentes, les bleus ouvrent des salles annexes et le portail corail termine le voyage en 2046.</p>
      <ul>
        <li><strong>Histoire.</strong> Avancez d’escale en escale. La frise affiche les dates débloquées et votre compte mémorise la dernière escale atteinte. Vous pouvez réinitialiser cette progression depuis le choix du mode.</li>
        <li><strong>Libre.</strong> Toutes les époques et leurs raccourcis sont accessibles d’emblée. Vous pouvez explorer sans compte et reprendre votre parcours Histoire ensuite.</li>
      </ul>
      <p>Pour révéler le raccourci turquoise de 2006 vers 2011 en mode Histoire, atteignez 2011 puis revenez en 2006 depuis la frise. En 2025, le raccourci turquoise apparaît après avoir atteint 2027. En mode Libre, les deux sont accessibles dès le départ.</p>
    </section>
    <section aria-labelledby="summary-games">
      <h2 id="summary-games">Les mini-jeux</h2>
      <p>Le menu Mini-jeux donne accès aux mêmes salles que les portails bleus.</p>
      <ul>
        <li><strong>2008 · Le Krach.</strong> Blackjack, roulette et machines à sous partagent le solde LeoMoney. La salle évoque la crise des subprimes.</li>
        <li><strong>2019 · Le Mur.</strong> Déplacez la raquette et cassez les briques. Les capsules révèlent des repères liés à l’histoire de l’Europe de l’Est et de l’Ukraine.</li>
        <li><strong>2024 · Le Casino des échos.</strong> Tu choisis ta mise en LeoMoney. Une paire rapporte deux fois la mise et un trio huit fois la mise. Le casino propose aussi une démonstration accessible sans compte.</li>
      </ul>
    </section>
    <section aria-labelledby="summary-shop">
      <h2 id="summary-shop">Compte et boutique</h2>
      <p>Les paramètres du compte permettent de personnaliser votre avatar. Les niveaux terminés en mode Histoire rapportent des LeoMoney utilisables dans les deux casinos et à la boutique pour acheter des tenues et des véhicules.</p>
      <ol>
        <li>Choisissez <strong>Connexion → Inscription</strong>, personnalisez votre avatar puis envoyez la demande. La fenêtre de suivi affiche son état.</li>
        <li>Un administrateur examine la demande dans <strong>Paramètres → Demandes</strong>. Après validation, connectez-vous pour ouvrir le récapitulatif et le guide.</li>
        <li>Dans <strong>Paramètres → Fermeture</strong>, choisissez une échéance et une durée de conservation. Le musée affiche un rappel avant la fermeture.</li>
      </ol>
    </section>
    <section aria-labelledby="summary-epochs">
      <h2 id="summary-epochs">Les époques</h2>
      {epoques.map(({ year, title, description, explications, fictional }) => <details key={year}>
        <summary><strong>{year}</strong> · {title}{(fictional || year > 2026) && ' · Fiction'}</summary>
        <p>{description}</p>
        {explications.map((paragraphe) => <p key={paragraphe}>{paragraphe}</p>)}
      </details>)}
    </section>
  </div>
}

export function ResetDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  async function confirmer() {
    setPending(true)
    setFailed(false)
    try {
      await onConfirm()
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return <dialog ref={dialog} className="reset-dialog auth-dialog" aria-labelledby="reset-title" aria-describedby="reset-description" onCancel={(event) => {
    event.preventDefault()
    if (!pending) onCancel()
  }}>
    <h2 id="reset-title">Recommencer l’histoire ?</h2>
    <p id="reset-description">Ta progression sera effacée. Tu reprendras le voyage en 2006 avec ton solde LeoMoney et tes cosmétiques.</p>
    {failed && <p role="status">La réinitialisation a échoué. Réessaie.</p>}
    <div className="reset-actions">
      <button className="back-button" type="button" onClick={onCancel} disabled={pending}>Annuler</button>
      <button className="menu-option" type="button" onClick={confirmer} disabled={pending}>{pending ? 'Réinitialisation…' : 'Recommencer en 2006'}</button>
    </div>
  </dialog>
}
