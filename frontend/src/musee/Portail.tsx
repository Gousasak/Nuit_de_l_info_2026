import type { PageId, Portail as DonneesPortail } from './pages'

type Props = {
  portail: DonneesPortail
  libelle: string
  onActiver: (cible: PageId) => void
}

export default function Portail({ portail, libelle, onActiver }: Props) {
  return (
    <button
      type="button"
      className={`portail portail--${portail.sens}`}
      style={{ left: `${portail.x}%`, top: `${portail.y}%` }}
      aria-label={`Portail vers ${libelle}`}
      title={libelle}
      onClick={() => onActiver(portail.cible)}
    >
      <span className="portail-halo" aria-hidden="true" />
      <span className="portail-cadre" aria-hidden="true" />
      <span className="portail-vortex" aria-hidden="true">
        <span className="portail-symbole" aria-hidden="true" />
      </span>
      <span className="portail-libelle" aria-hidden="true">{libelle}</span>
    </button>
  )
}
