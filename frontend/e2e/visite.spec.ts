import { expect, request, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { estPraticable } from '../src/musee/cartes'
import { epoques } from '../src/musee/epoques'
import { formesPortail } from '../src/musee/formesPortail'
import { avancer, directions, plans, premiereCase, type Direction } from '../src/musee/jeu'
import type { PageId } from '../src/musee/pages'

async function seConnecter(page: Page, destination: ReturnType<Page['getByRole']>) {
  const connecter = page.getByRole('button', { name: 'Me connecter', exact: true })
  const retablir = page.getByRole('button', { name: 'Rétablir mon pseudo', exact: true })
  await connecter.press('Enter')
  await expect(destination.or(retablir)).toBeVisible()
  if (await retablir.isVisible()) {
    await retablir.press('Enter')
    await connecter.press('Enter')
  }
  await expect(destination).toBeVisible()
}

async function approuverDemande(page: Page) {
  const suivi = await page.request.get('/api/v1/auth/tracking')
  expect(suivi.ok()).toBe(true)
  const { id } = await suivi.json()
  const admin = await request.newContext({ baseURL: new URL(page.url()).origin })
  try {
    async function modifier(path: string, method: string, data: object) {
      const csrf = await (await admin.get('/api/v1/auth/csrf')).json()
      return admin.fetch(path, { method, data, headers: { [csrf.headerName]: csrf.token } })
    }
    const session = await modifier('/api/v1/auth/login', 'POST', {
      username: process.env.E2E_ADMIN_USERNAME,
      password: process.env.E2E_ADMIN_PASSWORD,
    })
    expect((await session.json()).administrator).toBe(true)
    const decision = await modifier(`/api/v1/auth/admin/requests/${id}`, 'PUT', { status: 'APPROVED' })
    expect(decision.ok()).toBe(true)
  } finally {
    await admin.dispose()
  }
}

async function examinerDepuisLesParametres(page: Page) {
  const { username } = await (await page.request.get('/api/v1/auth/tracking')).json()
  const admin = await page.context().browser()!.newPage()
  try {
    await admin.goto(new URL(page.url()).origin)
    await admin.getByRole('button', { name: 'Connexion', exact: true }).press('Enter')
    await admin.getByLabel('Pseudo', { exact: true }).fill(process.env.E2E_ADMIN_USERNAME!)
    await admin.getByLabel('Mot de passe', { exact: true }).fill(process.env.E2E_ADMIN_PASSWORD!)
    const parametres = admin.getByRole('button', { name: 'Paramètres', exact: true })
    await seConnecter(admin, parametres)
    await parametres.press('Enter')
    await admin.getByRole('button', { name: 'Demandes', exact: true }).press('Enter')
    const demande = admin.getByRole('region', { name: username, exact: true })
    const suivi = page.getByRole('dialog', { name: 'Suivi de la demande' })
    for (const [decision, etat] of [['PAUSED', 'En pause'], ['REVIEW', 'En cours'], ['APPROVED', 'Validée']]) {
      await demande.getByLabel(`Décision pour ${username}`).selectOption(decision)
      await demande.getByRole('button', { name: 'Enregistrer la décision' }).press('Enter')
      await expect(suivi.getByRole('status')).toContainText(etat)
    }
    await expect(demande).toContainText('Accès joueur au musée')
  } finally {
    await admin.close()
  }
}

async function activerDemande(page: Page, examiner = approuverDemande) {
  await page.getByRole('button', { name: 'Envoyer ma demande' }).press('Enter')
  const suivi = page.getByRole('dialog', { name: 'Suivi de la demande' })
  await expect(suivi.getByRole('heading')).toBeFocused()
  await expect(suivi.getByRole('status')).toContainText('Envoyée')
  const annonce = await suivi.getByRole('status').ariaSnapshot()
  expect(annonce).toContain('État de la demande')
  expect(annonce).toContain('Envoyée')
  expect((await page.request.get('/api/v1/auth/session')).status()).toBe(401)
  await examiner(page)
  await expect(suivi.getByRole('status')).toContainText('Validée')
  await suivi.getByRole('button', { name: 'Me connecter' }).press('Enter')
  await page.getByLabel('Mot de passe', { exact: true }).fill('Test-visite-portail')
  const guide = page.getByRole('dialog', { name: 'Ton compte est actif' })
  await seConnecter(page, guide)
  await expect(guide.getByRole('heading')).toBeFocused()
  expect(await guide.ariaSnapshot()).toContain('Ton identifiant')
  await guide.getByRole('button', { name: 'Terminer le guide' }).press('Enter')
  await expect(guide).toBeHidden()
}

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

async function suivreRoute(page: Page, route: Direction[], dernierPas = 4) {
  for (const [etape, direction] of route.entries()) {
    const bouton = page.getByRole('button', { name: directions[direction].label, exact: true })
    const pasAvantLePortail = etape === route.length - 1 ? dernierPas : 4
    for (let pas = 0; pas < pasAvantLePortail; pas++) await bouton.press('Enter')
  }
}

async function traverserPortail(page: Page, index: number, destination?: PageId) {
  await suivreRoute(page, routeVersPortail(index, destination), 3)
}

async function ouvrirHistoire(page: Page) {
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: /^Histoire/ }).click()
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

test('chaque escale a sa silhouette et la traversée finale est plus longue', () => {
  const formes = epoques.map(({ year }) => formesPortail[year].contour)
  expect(new Set(formes).size).toBe(epoques.length)
  expect(routeVersPortail(plans.length - 1).length).toBeGreaterThan(routeVersPortail(0).length + 10)
})

test('la caméra révèle le portail hors écran et revient vers le départ', async ({ page }) => {
  const dernier = plans.length - 1
  await page.setViewportSize({ width: 1680, height: 900 })
  await page.route('**/api/v1/auth/session', (route) => route.fulfill({ json: { username: 'Camille', year: 2046 } }))
  await page.route('**/api/v1/avatar', (route) => route.fulfill({ status: 404 }))
  await page.goto('/#visite')
  const carte = page.locator('svg.museum-map')
  const portail = page.locator('.museum-door[data-destination="accueil"]')
  await expect(portail).toHaveAttribute('data-forme', 'Supernova')
  const lireCadrage = () => carte.evaluate((svg: SVGSVGElement) => svg.viewBox.baseVal.x)
  const portailDansLeCadre = () => portail.evaluate((element: SVGGElement) => {
    const cadre = element.ownerSVGElement!.getBoundingClientRect()
    const silhouette = element.getBoundingClientRect()
    const milieu = (silhouette.left + silhouette.right) / 2
    return milieu >= cadre.left && milieu <= cadre.right
  })

  await verifierCadre(page)
  const depart = await lireCadrage()
  expect(await portailDansLeCadre()).toBe(false)
  const route = routeVersPortail(dernier).slice(0, -1)
  await suivreRoute(page, route)
  expect(await lireCadrage()).toBeGreaterThan(depart)
  expect(await portailDansLeCadre()).toBe(true)
  await verifierCadre(page)

  const retour: Record<Direction, Direction> = {
    ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp', ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft',
  }
  await suivreRoute(page, route.toReversed().map((direction) => retour[direction]))
  expect(await lireCadrage()).toBe(depart)
  expect(await portailDansLeCadre()).toBe(false)
  await verifierCadre(page)
})

test('le dernier portail affiche la scène de fin puis ramène au menu', async ({ page }) => {
  await page.route('**/api/v1/auth/session', (route) => route.fulfill({ json: { username: 'Camille', year: 2046 } }))
  await page.route('**/api/v1/avatar', (route) => route.fulfill({ status: 404 }))
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'test' } }))
  await page.route('**/api/v1/progress', (route) => {
    expect(route.request().postDataJSON()).toEqual({ year: 2046, finale: true, completionId: expect.any(String) })
    return route.fulfill({ json: { year: 2046 } })
  })
  await page.clock.install()
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Start' })
  await ouvrirHistoire(page)
  await traverserPortail(page, plans.length - 1)

  await expect(page.getByRole('heading', { name: 'Jeu terminé' })).toBeVisible()
  await expect(page.getByText('Retour au menu principal…')).toBeVisible()
  const image = page.getByRole('img', { name: /le dernier portail éclate/i })
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
  await expect(start).toBeHidden()

  await page.clock.fastForward(4000)
  await expect(start).toBeVisible()
  await expect(page).toHaveURL('/')
  await ouvrirHistoire(page)
  await expect(page.locator('.museum-timeline [aria-current="step"]')).toHaveText('2006')
  await expect(page.getByRole('button', { name: '2046' })).toBeEnabled()
})

test('inscription, portails, retour de salle et reprise après rechargement', async ({ page }) => {
  await page.goto('/')
  await ouvrirHistoire(page)
  await page.getByLabel('Pseudo', { exact: true }).fill(`visite-${randomUUID().slice(0, 8)}`)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Test-visite-portail')
  await page.getByRole('button', { name: 'Choisir mon apparence' }).click()
  await activerDemande(page)
  await page.getByRole('button', { name: /^Histoire/ }).click()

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
  await ouvrirHistoire(page)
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
  await ouvrirHistoire(page)
  await expect(anneeActive).toHaveText('2006')
  await expect(page.getByRole('button', { name: '2020', exact: true })).toBeEnabled()
})

test('le portail de 2008 ouvre Le Krach et rend le tracteur au joueur', async ({ page }) => {
  await page.goto('/')
  await ouvrirHistoire(page)
  await page.getByLabel('Pseudo', { exact: true }).fill(`krach-${randomUUID().slice(0, 8)}`)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Test-visite-portail')
  await page.getByRole('button', { name: 'Choisir mon apparence' }).click()
  await activerDemande(page)
  await page.getByRole('button', { name: /^Histoire/ }).click()
  await traverserPortail(page, 0)
  await expect(page.getByLabel('Solde', { exact: true })).toHaveText('100 LeoMoney')
  await page.getByRole('button', { name: '2006', exact: true }).click()
  await traverserPortail(page, 0)
  await expect(page.getByLabel('Solde', { exact: true })).toHaveText('120 LeoMoney')

  const index = plans.findIndex(({ year }) => year === 2008)
  const tracteur = page.locator('.museum-tractor')
  const depart = await tracteur.getAttribute('transform')
  await traverserPortail(page, index, 'salle-2008')
  await expect(page).toHaveURL(/#salle-2008$/)
  await expect(page.getByRole('heading', { name: 'Le Krach', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Distribuer', exact: true }).click()
  await expect(page.getByText('Ta main', { exact: false })).toBeVisible()
  const rester = page.getByRole('button', { name: 'Rester', exact: true })
  if (await rester.isVisible()) await rester.click()
  await page.getByRole('tab', { name: /Roulette/ }).click()
  const tapis = page.getByRole('group', { name: 'Paris sur un numéro' })
  await expect(tapis.getByRole('button')).toHaveCount(37)
  const numero = tapis.getByRole('button', { name: 'Plein 7', exact: true })
  await numero.click()
  await expect(numero).toHaveAttribute('aria-pressed', 'true')
  const mise = page.getByRole('spinbutton', { name: 'Mise en LeoMoney' })
  await mise.fill('0')
  await expect(page.getByRole('button', { name: /Lancer la bille/ })).toBeDisabled()
  await mise.fill('13')
  await page.getByRole('button', { name: /Lancer la bille/ }).click()
  await expect(page.getByRole('button', { name: /Lancer la bille/ })).toBeEnabled({ timeout: 8000 })
  await expect(page.getByText('Dernier tirage')).toBeVisible()
  await page.getByRole('tab', { name: /Machines à sous/ }).click()
  await page.getByRole('button', { name: /Tirer le levier/ }).click()
  await expect(page.getByRole('button', { name: /Tirer le levier/ })).toBeEnabled({ timeout: 8000 })

  const { balance } = await (await page.request.get('/api/v1/economy/wallet')).json()
  await expect(page.locator('.bankroll-amount')).toHaveText(`${balance} LeoMoney`)
  await page.getByRole('button', { name: 'Musée', exact: true }).click()
  await expect(page).toHaveURL(/#visite$/)
  await expect(page.locator('.museum-timeline [aria-current="step"]')).toHaveText('2008')
  await expect(page.getByRole('button', { name: '2011', exact: true })).toBeDisabled()
  await verifierCadre(page)
  await expect(page.getByLabel('Solde', { exact: true })).toHaveText(`${balance} LeoMoney`)
  await expect(tracteur).not.toHaveAttribute('transform', depart!)
})

test('le casino de 2024 lance un tirage de jetons fictifs', async ({ page }) => {
  await page.route('**/api/v1/auth/session', (route) => route.fulfill({ status: 401 }))
  await page.goto('/#salle-2024')
  await expect(page.getByRole('heading', { name: 'Le Casino des échos' })).toBeVisible()
  await page.getByRole('button', { name: 'Lancer le tirage' }).click()
  await expect(page.getByRole('status')).toContainText(/gain/i)
})

test('le mode Libre ouvre toutes les époques et ses salles sans modifier la progression Histoire', async ({ page }) => {
  await page.route('**/api/v1/auth/session', (route) => route.fulfill({ json: { username: 'Camille', year: 2006 } }))
  await page.route('**/api/v1/avatar', (route) => route.fulfill({ status: 404 }))
  const sauvegardes: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/api/v1/progress')) sauvegardes.push(request.method())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByRole('button', { name: /^Libre/ }).click()
  const frise = page.getByRole('list', { name: 'Choisir une époque' })
  for (const { year } of epoques) await expect(frise.getByRole('button', { name: String(year), exact: true })).toBeEnabled()
  const anneeActive = page.locator('.museum-timeline [aria-current="step"]')
  await frise.getByRole('button', { name: '2046' }).click()
  await expect(anneeActive).toHaveText('2046')
  await frise.getByRole('button', { name: '2008' }).click()
  await traverserPortail(page, 1, 'salle-2008')
  await page.getByRole('button', { name: 'Musée', exact: true }).click()
  await expect(page).toHaveURL(/#libre$/)
  await expect(anneeActive).toHaveText('2008')
  await page.getByRole('button', { name: 'Accueil', exact: true }).click()
  await ouvrirHistoire(page)
  await expect(anneeActive).toHaveText('2006')
  await expect(page.getByRole('button', { name: '2046', exact: true })).toBeDisabled()
  expect(sauvegardes).toEqual([])
})

test('le menu public donne accès aux cinq mini-jeux et au résumé', async ({ page }) => {
  await page.route('**/api/v1/auth/session', (route) => route.fulfill({ status: 401 }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Mini-jeux', exact: true }).click()
  for (const [jeu, titre] of [
    ['Blackjack', 'Le Krach'],
    ['Roulette', 'Le Krach'],
    ['Machines à sous', 'Le Krach'],
    ['Le Mur', 'Le Mur'],
    ['Le Casino des échos', 'Le Casino des échos'],
  ]) {
    await page.getByRole('button', { name: new RegExp(`^${jeu}`) }).click()
    await expect(page.getByRole('heading', { name: titre, exact: true, level: 1 })).toBeVisible()
    if (titre === 'Le Krach') await expect(page.getByRole('tab', { name: new RegExp(`^${jeu}`) })).toHaveAttribute('aria-selected', 'true')
    await page.getByRole('button', { name: 'Mini-jeux', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Menu principal' }).click()
  await page.getByRole('button', { name: 'Résumé', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Résumé', exact: true })).toBeVisible()
  await expect(page.locator('details')).toHaveCount(epoques.length)
  await page.locator('summary').last().click()
  await expect(page.getByText(epoques.at(-1)!.description, { exact: true })).toBeVisible()
})

test('la réinitialisation efface la reprise Histoire et repart en 2006', async ({ page }) => {
  let year = 2024
  await page.route('**/api/v1/auth/session', (route) => route.fulfill({ json: { username: 'Camille', year } }))
  await page.route('**/api/v1/avatar', (route) => route.fulfill({ status: 404 }))
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'test' } }))
  await page.route('**/api/v1/progress', async (route) => {
    expect(route.request().method()).toBe('DELETE')
    year = 2006
    await route.fulfill({ json: { year } })
  })
  await page.goto('/')
  await ouvrirHistoire(page)
  const anneeActive = page.locator('.museum-timeline [aria-current="step"]')
  await expect(anneeActive).toHaveText('2024')
  await page.getByRole('button', { name: 'Accueil', exact: true }).click()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  const reset = page.getByRole('button', { name: 'Réinitialiser le mode Histoire', exact: true })
  await reset.click()
  await page.getByRole('button', { name: 'Annuler', exact: true }).click()
  expect(year).toBe(2024)
  await reset.click()
  await page.getByRole('button', { name: 'Recommencer en 2006', exact: true }).click()
  await expect(anneeActive).toHaveText('2006')
  await page.reload()
  await expect(anneeActive).toHaveText('2006')
  await expect(page.getByRole('button', { name: '2024', exact: true })).toBeDisabled()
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
  await activerDemande(page)
  await expect(page.getByRole('button', { name: 'Paramètres', exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Paramètres', exact: true }).click()
  await expect(page.getByLabel('Nom du personnage')).toHaveValue('Lina')
  await expect(page.getByLabel('Coiffure')).toHaveValue('boucle')
  await expect(page.getByLabel('Peau', { exact: true })).toHaveValue('#975f4b')
})

test('programme, affiche et annule une fermeture au clavier', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('link', { name: 'RGPD', exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'RGPD · Données personnelles' })).toBeVisible()
  await page.getByRole('button', { name: 'Menu principal' }).press('Enter')
  await page.getByRole('button', { name: 'Connexion', exact: true }).press('Enter')
  await page.getByRole('button', { name: 'Inscription', exact: true }).press('Enter')
  await page.getByLabel('Pseudo', { exact: true }).fill(`depart-${randomUUID().slice(0, 8)}`)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Test-visite-portail')
  await page.getByRole('button', { name: 'Choisir mon apparence' }).press('Enter')
  await activerDemande(page, examinerDepuisLesParametres)
  await page.getByRole('button', { name: 'Fermeture du compte', exact: true }).press('Enter')
  const conservation = page.getByRole('combobox', { name: 'Conservation après fermeture' })
  await expect(conservation).toBeVisible()
  await conservation.selectOption('LONG')
  await page.getByRole('button', { name: 'Programmer la fermeture' }).press('Enter')
  await expect(page.getByText('Fermeture programmée.')).toBeVisible()
  await expect(page.getByText(/Les données seront conservées 30 jours/)).toBeVisible()
  await page.getByRole('button', { name: 'Annuler la fermeture' }).press('Enter')
  await expect(page.getByText('Fermeture annulée.')).toBeVisible()
  await expect(page.getByText(/Fermeture prévue/)).toBeHidden()
})

test('les jetons du portail financent un achat et un tirage du Casino des échos', async ({ page }) => {
  let year = 2006
  let wallet = { balance: 0, version: 0, outfit: 'tenue-classique', vehicle: 'tracteur-classique', owned: [] as string[] }
  await page.route('**/api/v1/auth/session', (route) => route.fulfill({ json: { username: 'Camille', year } }))
  await page.route('**/api/v1/avatar', (route) => route.fulfill({ status: 404 }))
  await page.route('**/api/v1/auth/csrf', (route) => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'test' } }))
  await page.route('**/api/v1/economy/wallet', (route) => route.fulfill({ json: wallet }))
  await page.route('**/api/v1/progress', (route) => {
    expect(route.request().postDataJSON()).toEqual({ year: 2008, finale: false, completionId: expect.any(String) })
    year = 2008
    wallet = { ...wallet, balance: 100, version: 1 }
    return route.fulfill({ json: { year, wallet } })
  })
  await page.route('**/api/v1/economy/catalog', (route) => route.fulfill({ json: [
    { id: 'tenue-aurore', label: 'Veste Aurore', price: 80, vehicle: false },
    { id: 'tracteur-menthe', label: 'Tracteur Menthe', price: 100, vehicle: true },
  ] }))
  await page.route('**/api/v1/economy/echoes/*', (route) => {
    expect(route.request().method()).toBe('PUT')
    wallet = { ...wallet, balance: 101, version: 2 }
    return route.fulfill({ json: { symbols: '☀☀☾', winnings: 2, wallet } })
  })
  await page.route('**/api/v1/economy/equipment/tracteur-menthe', (route) => {
    expect(route.request().method()).toBe('PUT')
    wallet = { ...wallet, balance: 1, version: 3, vehicle: 'tracteur-menthe', owned: ['tracteur-menthe'] }
    return route.fulfill({ json: wallet })
  })

  await page.goto('/')
  await ouvrirHistoire(page)
  await traverserPortail(page, 0)
  await expect(page.getByLabel('Solde', { exact: true })).toHaveText('100 LeoMoney')

  await page.getByRole('button', { name: 'Accueil', exact: true }).click()
  await page.getByRole('button', { name: 'Mini-jeux', exact: true }).click()
  await page.getByRole('button', { name: /^Le Casino des échos/ }).click()
  await expect(page.getByText('100 LeoMoney', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Lancer le tirage' }).click()
  await expect(page.getByRole('status')).toContainText('Gain de 2 LeoMoney')
  await page.getByRole('button', { name: 'Mini-jeux', exact: true }).click()
  await page.getByRole('button', { name: 'Menu principal' }).click()

  await page.getByRole('button', { name: 'Boutique', exact: true }).click()
  await expect(page.getByText('101 LeoMoney', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Acheter et équiper · Tracteur Menthe' }).click()
  await expect(page.getByText('1 LeoMoney', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Équipé · Tracteur Menthe' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Acheter et équiper · Veste Aurore' })).toBeDisabled()

  await page.goto('/#visite')
  await expect(page.locator('.museum-tractor')).toHaveAttribute('data-vehicle', 'tracteur-menthe')
})
