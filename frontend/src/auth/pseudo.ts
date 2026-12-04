export function modifierPseudo(pseudo: string, aleatoire = Math.random): string {
  if (aleatoire() < 1 / 5) return pseudo

  const lettres = [...pseudo.matchAll(/[A-Za-z]/g)]
  if (lettres.length === 0) return pseudo

  const { 0: lettre, index } = lettres[Math.floor(aleatoire() * lettres.length)]
  const debut = lettre === lettre.toUpperCase() ? 'A'.charCodeAt(0) : 'a'.charCodeAt(0)
  const decalage = 1 + Math.floor(aleatoire() * 25)
  const remplacement = String.fromCharCode(debut + (lettre.charCodeAt(0) - debut + decalage) % 26)
  return pseudo.slice(0, index) + remplacement + pseudo.slice(index + 1)
}
