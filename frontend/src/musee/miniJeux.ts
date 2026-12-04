import { tables, type Table } from './2008/tables'
import type { Salle } from './pages'

type MiniJeu = {
  id: string
  titre: string
  salle: Salle
  contexte: string
  table?: Table
}

export const miniJeux: MiniJeu[] = [
  ...tables.map(({ id, label }) => ({ id, titre: label, salle: 'salle-2008' as const, contexte: '2008 · Le Krach', table: id })),
  { id: 'le-mur', titre: 'Le Mur', salle: 'salle-2019', contexte: '2019 · Casse-briques' },
  { id: 'casino-des-echos', titre: 'Le Casino des échos', salle: 'salle-2024', contexte: '2024 · Tirage de jetons' },
]
