import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { carte } from '../src/musee/cartes'
import { epoques } from '../src/musee/epoques'
import { directions, type Direction } from '../src/musee/jeu'

function routeVersPortail(tracteur: (typeof epoques)[number]['tracteur']) {
  const { cells, width, spawn } = carte(tracteur)
  const queue: { position: number; route: Direction[] }[] = [{ position: spawn, route: [] }]
  const visites = new Set([spawn])
  for (const { position, route } of queue) {
    if (cells[position] === 'P') return route
    for (const direction of Object.keys(directions) as Direction[]) {
      const { x, y } = directions[direction]
      const cible = position + x + width * y
      if (!cells[cible] || cells[cible] === '#' || visites.has(cible)) continue
      visites.add(cible)
      queue.push({ position: cible, route: [...route, direction] })
    }
  }
  throw new Error('Portail inaccessible')
}

async function traverserPortail(page: Page, index: number) {
  for (const direction of routeVersPortail(epoques[index].tracteur)) {
    const bouton = page.getByRole('button', { name: directions[direction].label, exact: true })
    for (let pas = 0; pas < 4; pas++) await bouton.press('Enter')
  }
}

test('inscription, portails, retour de salle et reprise après rechargement', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByLabel('Pseudo', { exact: true }).fill(`visite-${randomUUID().slice(0, 8)}`)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Test-visite-portail')
  await page.getByRole('button', { name: 'Choisir mon apparence' }).click()
  await page.getByRole('button', { name: 'Créer mon compte' }).click()

  const anneeActive = page.locator('.museum-timeline [aria-current="step"]')
  const salle = epoques.findIndex(({ year }) => year === 2019)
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
  await page.getByRole('link', { name: 'Entrer dans la salle 2019' }).click()
  await expect(page.getByRole('button', { name: 'Musée', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Musée', exact: true }).click()
  await expect(anneeActive).toHaveText('2019')
  await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible()
  await page.unroute(sauvegarde)
  await page.getByRole('button', { name: 'Réessayer' }).click()
  await expect.poll(async () => (await (await page.request.get('/api/v1/auth/session')).json()).year).toBe(2019)
  await page.reload()
  await expect(anneeActive).toHaveText('2019')

  await page.getByRole('button', { name: 'Parcours des portails' }).click()
  const activePortails = page.locator('.epoque-frise [aria-current="step"]')
  await expect(activePortails).toHaveText('2019')
  await expect(page.getByRole('button', { name: '2020', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: /Portail vers 2020/ }).click()
  await expect(activePortails).toHaveText('2020')
  await page.getByRole('button', { name: 'Reprendre le tracteur' }).click()
  await expect(anneeActive).toHaveText('2020')
  await expect.poll(async () => (await (await page.request.get('/api/v1/auth/session')).json()).year).toBe(2020)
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
