import type { Annee } from './pages'

type FormePortail = { nom: string; contour: string; motifs: string }

// Les six premières formes reprennent la galerie portails-demo de Leo.
export const formesPortail: Record<number, FormePortail> = {
  2006: {
    nom: 'Arche de pierre',
    contour: 'M-12 13V0a12 15 0 0 1 24 0v13Z',
    motifs: 'M-12 7h3m-3-7h3m-1-8 3 2M0-15v4m9 3-3 2m3 6h3m-3 7h3',
  },
  2008: {
    nom: 'Faille lumineuse',
    contour: 'M0-17 4-9 2-4 8 0 2 6 3 10 0 16-5 9-2 4-7-2-2-6Z',
    motifs: 'M0-13 1-7-2-3 3 1-1 6 0 11M-11-7l2 3m18 7 2 3',
  },
  2011: {
    nom: 'Arche Art déco',
    contour: 'M-13 13V1h2v-6h3v-4h3v-4H5v4h3v4h3v6h2v12Z',
    motifs: 'M-8 13V0a8 10 0 0 1 16 0v13M0-18l3 3-3 3-3-3ZM0 10V-6m0 16L-6 2m6 8 6-8',
  },
  2016: {
    nom: 'Anneau de runes',
    contour: 'M0-14a14 14 0 1 1 0 28 14 14 0 1 1 0-28Z',
    motifs: 'M0-10a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM0-15v4m0 22v4M-15 0h4m22 0h4m-26-11 3 3m16 16 3 3m0-22-3 3m-16 16-3 3',
  },
  2019: {
    nom: 'Verre néon',
    contour: 'M0-15C8-15 12-10 12-2c0 11-5 16-12 16S-12 9-12-2c0-8 4-13 12-13Z',
    motifs: 'M-7 6 4-11M-3 10 8-7M-9-3q3-8 10-9',
  },
  2020: {
    nom: 'Ondes du temps',
    contour: 'M0-8a8 8 0 1 1 0 16 8 8 0 1 1 0-16Z',
    motifs: 'M0-11a11 11 0 1 1 0 22 11 11 0 1 1 0-22ZM0-15a15 15 0 1 1 0 30 15 15 0 1 1 0-30ZM-17-7h.5m30-6h.5m3 21h.5',
  },
  2024: {
    nom: 'Diamant',
    contour: 'M0-16 13 0 0 16-13 0Z',
    motifs: 'M0-16 4 0 0 16-4 0ZM-13 0h26',
  },
  2025: {
    nom: 'Hexagone',
    contour: 'M-7-13H7L15 0 7 13H-7L-15 0Z',
    motifs: 'M-5-8H5l5 8-5 8H-5l-5-8ZM-7-13l2 5m10 0 2-5m3 13h5m-8 13-2-5m-10 0-2 5m-3-13h-5',
  },
  2026: {
    nom: 'Signal fragmenté',
    contour: 'M-11-13H4v3h8v7H8v5h5v9H1v3h-11V8h-3V0h5v-4h-3Z',
    motifs: 'M-8-7h13m-10 4h12M-8 4h6m4 0h7M-5 8h12',
  },
  2027: {
    nom: 'Prisme',
    contour: 'M0-16 15 12H-15Z',
    motifs: 'M0-11 10 9H-10ZM0-3v6m0 3v1',
  },
  2035: {
    nom: 'Sablier',
    contour: 'M-12-14h24L4-3v6l8 11h-24l8-11v-6Z',
    motifs: 'M-9-10H9M-8 11 0 3l8 8ZM0-3v2',
  },
  2038: {
    nom: 'Éclipse',
    contour: 'M9-12A14 14 0 1 0 9 12a12 12 0 0 1 0-24Z',
    motifs: 'M-11 6A12 12 0 0 1 1-12m8 10v6m-3-3h6m-3 7v2',
  },
  2046: {
    nom: 'Supernova',
    contour: 'M0-17 4-7 12-12 8-4 17 0 8 4 12 12 4 7 0 17-4 7-12 12-8 4-17 0-8-4-12-12-4-7Z',
    motifs: 'M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z',
  },
} satisfies Record<Annee, FormePortail>
