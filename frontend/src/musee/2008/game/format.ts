const numberFormatter = new Intl.NumberFormat('fr-FR')

export function formatJetons(value: number): string {
  return `${numberFormatter.format(value)} jetons`
}
