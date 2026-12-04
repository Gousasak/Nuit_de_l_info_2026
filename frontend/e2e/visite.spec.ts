import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { estPraticable } from '../src/musee/cartes'
import { epoques } from '../src/musee/epoques'
import { avancer, directions, plans, premiereCase, type Direction } from '../src/musee/jeu'
import type { PageId } from '../src/musee/pages'

function routeVersPortail(index: number, destination?: PageId) {
  const { cells, width, spawn, portails } = plans[index]
  const positionPortail = portails.find((portail) => destination === undefined
    ? portail.sens === 'avant' || portail.sens === 'fin'
    : portail.cible === destination)?.position
  const autresPortails = new Set(portails.map(({ position }) => position).filter((position) => position !== positionPortail))
  const queue: { position: number; route: Direction[] }[] = [{ position: spawn, route: [] }]
  const visites = new Set([spawn])
  for (const { position, route } of queue) {
    if (position === positionPortail) return route
    for (const direction of Object.keys(directions) as Direction[]) {
      const { x, y } = directions[direction]
      const cible = position + x + width * y
      if (!estPraticable(cells[cible]) || visites.has(cible) || autresPortails.has(cible)) continue
      visites.add(cible)
      queue.push({ position: cible, route: [...route, direction] })
    }
  }
  throw new Error(`Portail inaccessible en ${epoques[index].year} vers ${destination ?? 'l’escale suivante'}`)
}

async function traverserPortail(page: Page, index: number, destination?: PageId) {
  const route = routeVersPortail(index, destination)
  for (const [etape, direction] of route.entries()) {
    const bouton = page.getByRole('button', { name: directions[direction].label, exact: true })
    const pasAvantLePortail = etape === route.length - 1 ? 3 : 4
    for (let pas = 0; pas < pasAvantLePortail; pas++) await bouton.press('Enter')
  }
}

async function verifierCadre(page: Page) {
  await expect.poll(() => page.locator('svg.museum-map').evaluate((carte: SVGSVGElement) => {
    const cadre = carte.getBoundingClientRect()
    const tracteur = carte.querySelector('.museum-tractor')!.getBoundingClientRect()
    const { width, height } = carte.viewBox.baseVal
    return {
      pleineLargeur: Math.abs(cadre.width - document.documentElement.clientWidth) <= 1,
      cadrageUniforme: Math.abs(cadre.width / cadre.height - width / height) < .001,
      tracteurDansLeCadre: tracteur.width > 0 && tracteur.height > 0 &&
        tracteur.left >= cadre.left && tracteur.right <= cadre.right &&
        tracteur.top >= cadre.top && tracteur.bottom <= cadre.bottom,
    }
  })).toEqual({ pleineLargeur: true, cadrageUniforme: true, tracteurDansLeCadre: true })
}

test('chaque portail est accessible et la route principale va de 2006 à 2046', () => {
  for (const [index, { portails }] of plans.entries()) {
    for (const portail of portails) {
      const { cible, x, y, requiert, sens } = portail
      const route = routeVersPortail(index, cible)
      const jouer = (annee: number) => route.reduce(
        (jeu, direction) => avancer(jeu, direction, 1, annee), premiereCase(index),
      )
      const arrivee = jouer(requiert ?? epoques[index].year)
      if (sens === 'fin') {
        expect(arrivee.termine).toBe(true)
      } else if (cible === 'accueil' || cible.startsWith('salle-')) {
        expect(arrivee.sortie).toBe(cible)
        expect(Math.hypot(arrivee.x - x, arrivee.y - y)).toBeGreaterThan(.32)
      } else {
        expect(epoques[arrivee.escale].year).toBe(Number(cible))
        if (sens === 'avant') expect(arrivee.escale).toBe(index + 1)
      }
      if (requiert) expect(jouer(requiert - 1).escale).toBe(index)
    }
  }
})

test('le tracteur tourne sur place dans une zone ouverte et s’arrête au bord', () => {
  const depart = premiereCase(0)
  const horizontal = avancer(depart, 'ArrowRight', .25, 2006)
  const virage = avancer(horizontal, 'ArrowDown', .25, 2006)
  expect(virage.x).toBe(horizontal.x)
  expect(virage.y).toBe(depart.y + .25)
  const diagonale = avancer(depart, { x: 1, y: 1 }, .25, 2006)
  expect(diagonale.angle).toBe(45)
  expect(Math.hypot(diagonale.x - depart.x, diagonale.y - depart.y)).toBeCloseTo(.25)
  const bord = avancer(depart, 'ArrowLeft', 10, 2006)
  expect(bord.x).toBeGreaterThanOrEqual(1.33)
  expect(bord.x).toBeLessThan(1.5)
})

test('inscription, portails, retour de salle et reprise après rechargement', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByLabel('Pseudo', { exact: true }).fill(`visite-${randomUUID().slice(0, 8)}`)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Test-visite-portail')
  await page.getByRole('button', { name: 'Choisir mon apparence' }).click()
  await page.getByRole('button', { name: 'Créer mon compte' }).click()

  const anneeActive = page.locator('.museum-timeline [aria-current="step"]')
  const salle = epoques.findIndex(({ year }) => year === 2019)
  await verifierCadre(page)
  const sauvegarde = '**/api/v1/progress'
  await page.route(sauvegarde, (route) => route.abort())
  for (let index = 0; index < salle; index++) {
    await expect(anneeActive).toHaveText(String(epoques[index].year))
    await traverserPortail(page, index)
  }
  await expect(anneeActive).toHaveText('2019')
  await page.getByRole('button', { name: 'Accueil', exact: true }).click()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(anneeActive).toHaveText('2019')
  await expect(page.getByRole('button', { name: '2020', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: '2006', exact: true }).click()
  await expect(anneeActive).toHaveText('2006')
  await page.getByRole('button', { name: '2019', exact: true }).click()
  await page.getByRole('button', { name: '2019', exact: true }).click()
  await expect(anneeActive).toHaveText('2019')
  await traverserPortail(page, salle, 'salle-2019')
  await expect(page.getByRole('button', { name: 'Musée', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Musée', exact: true }).click()
  await expect(anneeActive).toHaveText('2019')
  await verifierCadre(page)
  await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible()
  await page.unroute(sauvegarde)
  await page.getByRole('button', { name: 'Réessayer' }).click()
  await expect.poll(async () => (await (await page.request.get('/api/v1/auth/session')).json()).year).toBe(2019)
  await page.reload()
  await expect(anneeActive).toHaveText('2019')

  await page.goto('/#portails')
  await expect(anneeActive).toHaveText('2019')
  await expect(page.getByRole('button', { name: '2020', exact: true })).toBeDisabled()
  await traverserPortail(page, salle)
  await expect(anneeActive).toHaveText('2020')
  await expect.poll(async () => (await (await page.request.get('/api/v1/auth/session')).json()).year).toBe(2020)

  await page.setViewportSize({ width: 390, height: 844 })
  await verifierCadre(page)
  await traverserPortail(page, salle + 1, '2019')
  await expect(anneeActive).toHaveText('2019')
  await verifierCadre(page)
  await expect(page.getByRole('button', { name: '2020', exact: true })).toBeEnabled()

  const tracteur = page.locator('.museum-tractor')
  const positionInitiale = await tracteur.getAttribute('transform')
  const direction = premiereCase(salle).angle === 0 ? 'ArrowRight' : 'ArrowLeft'
  await page.keyboard.down(direction)
  try {
    await expect(tracteur).not.toHaveAttribute('transform', positionInitiale!)
  } finally {
    await page.keyboard.up(direction)
  }
  await verifierCadre(page)

  await page.getByRole('button', { name: '2006', exact: true }).click()
  await traverserPortail(page, 0, 'accueil')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(anneeActive).toHaveText('2006')
  await expect(page.getByRole('button', { name: '2020', exact: true })).toBeEnabled()
})

test('le casino lance un tirage de jetons fictifs', async ({ page }) => {
  await page.goto('/#salle-2024')
  await expect(page.getByRole('heading', { name: 'Le Casino des échos' })).toBeVisible()
  await page.getByRole('button', { name: 'Lancer le tirage' }).click()
  await expect(page.getByRole('status')).toContainText(/gain/i)
})

test('choisit son avatar à l’inscription et le retrouve dans les paramètres', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Connexion', exact: true }).click()
  await page.getByRole('button', { name: 'Inscription', exact: true }).click()
  await page.getByLabel('Pseudo', { exact: true }).fill(`avatar-${randomUUID().slice(0, 8)}`)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Test-visite-portail')
  await page.getByRole('button', { name: 'Choisir mon apparence' }).click()
  await page.getByLabel('Nom du personnage').fill('Lina')
  await page.getByLabel('Genre').selectOption('feminin')
  await page.getByLabel('Coiffure').selectOption('boucle')
  await page.getByLabel('Peau', { exact: true }).fill('#975f4b')
  await page.getByLabel('Accessoire').selectOption('lunettes')
  await page.getByRole('button', { name: 'Retour', exact: true }).click()
  await page.getByRole('button', { name: 'Choisir mon apparence' }).click()
  await expect(page.getByLabel('Nom du personnage')).toHaveValue('Lina')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('button', { name: 'Paramètres', exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Paramètres', exact: true }).click()
  await expect(page.getByLabel('Nom du personnage')).toHaveValue('Lina')
  await expect(page.getByLabel('Coiffure')).toHaveValue('boucle')
  await expect(page.getByLabel('Peau', { exact: true })).toHaveValue('#975f4b')
})
