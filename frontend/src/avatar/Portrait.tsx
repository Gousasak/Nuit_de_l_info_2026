import type { CSSProperties } from 'react'
import type { Avatar } from './api'
import './Avatar.css'

export default function Portrait({ avatar }: { avatar: Avatar }) {
  const palette = {
    '--skin': avatar.skinColor,
    '--hair': avatar.hairColor,
    '--outfit': avatar.outfitColor,
  } as CSSProperties

  return (
    <span className="avatar-portrait" data-gender={avatar.gender} data-hair={avatar.hairStyle} style={palette} aria-hidden="true">
      <span className="avatar-torso" />
      <span className="avatar-hair-back" />
      <span className="avatar-neck" />
      <span className="avatar-face">
        <span className="avatar-eyes" />
        <span className="avatar-mouth" />
        {avatar.accessory === 'lunettes' && <span className="avatar-glasses" />}
      </span>
      <span className="avatar-hair-front" />
      {avatar.accessory === 'casquette' && <span className="avatar-cap" />}
    </span>
  )
}
