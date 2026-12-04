import type { Avatar } from '../avatar/api'

export function withOutfit(avatar: Avatar, outfit?: string): Avatar {
  switch (outfit) {
    case 'tenue-aurore':
      return { ...avatar, outfitColor: '#1aa996', accessory: 'casquette' }
    case 'tenue-nebuleuse':
      return { ...avatar, outfitColor: '#8759da', accessory: 'lunettes', hairStyle: 'boucle' }
    case 'tenue-eclipse':
      return { ...avatar, outfitColor: '#b84554', accessory: 'lunettes' }
    default:
      return avatar
  }
}
