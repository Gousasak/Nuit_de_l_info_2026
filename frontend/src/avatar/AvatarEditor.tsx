import type { Avatar } from './api'
import Portrait from './Portrait'

type Props = {
  appearance: Avatar
  disabled: boolean
  onChange: (avatar: Avatar) => void
}

export default function AvatarEditor({ appearance, disabled, onChange }: Props) {
  function edit<Key extends keyof Avatar>(key: Key, value: Avatar[Key]) {
    onChange({ ...appearance, [key]: value })
  }

  return (
    <div className="settings-avatar-layout">
      <div className="settings-preview"><Portrait avatar={appearance} /><strong>{appearance.name || 'Ton personnage'}</strong></div>
      <fieldset className="settings-fields" disabled={disabled}>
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
  )
}
