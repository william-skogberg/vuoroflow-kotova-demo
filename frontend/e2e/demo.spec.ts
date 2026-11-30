import { expect, test, type Page } from '@playwright/test'

async function noHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }))
  expect(widths.document).toBeLessThanOrEqual(widths.viewport)
}

async function reset(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Palauta demo' }).click()
  await expect(page.getByRole('button', { name: 'Ilmoita Ainon poissaolo' })).toBeVisible()
}

test('ohjattu poissaolo, eskalointi ja varahenkilöllä ratkaisu säilyvät päivityksessä', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await reset(page)
  await expect(page.getByText('100 %', { exact: true })).toBeVisible()
  await expect(page.getByText('Vaihe 1 / 5')).toBeVisible()

  await page.getByRole('button', { name: 'Ilmoita Ainon poissaolo' }).click()
  await expect(page.getByText('71 %', { exact: true })).toBeVisible()
  await expect(page.getByText('Vaihe 2 / 5')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Kide-toimisto' }).getByText('Suositeltu')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Vaihe 2 / 5')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Kide-toimisto' }).getByText('Suositeltu')).toBeVisible()

  await page.getByRole('region', { name: 'Kide-toimisto' }).getByRole('button', { name: 'Valitse' }).first().click()
  await expect(page.getByRole('heading', { name: 'Mika Korpi kohteeseen Kide-toimisto?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vahvista sijainen' })).toBeFocused()
  await page.getByRole('button', { name: 'Peruuta' }).click()
  await expect(page.locator('#candidate-e2')).toBeFocused()
  await page.locator('#candidate-e2').click()
  await expect(page.getByText('71 %', { exact: true })).toBeVisible()
  await page.route('**/api/demo/tasks/t2/candidates', async route => {
    await new Promise(resolve => setTimeout(resolve, 350))
    await route.continue()
  })
  await page.getByRole('button', { name: 'Vahvista sijainen' }).click()
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()
  await expect(page.getByText('Vaihe 3 / 5')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Puro-laboratorio' }).getByRole('button', { name: 'Valitse' })).toHaveCount(0)
  await expect(page.getByText('Sopivaa sijaista ei löydy', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Vaihe 3 / 5')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Puro-laboratorio' }).getByRole('button', { name: 'Eskaloi työnjohdolle' })).toBeVisible()

  await page.getByRole('button', { name: 'Eskaloi työnjohdolle' }).click()
  await expect(page.getByText('Vaihe 4 / 5')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Käynti on edelleen miehittämättä.' })).toHaveClass(/warning/)
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()
  await expect(page.locator('.metric').filter({ hasText: 'Sijaista odottavat käynnit' }).locator('strong')).toHaveText('0')
  await expect(page.getByText('Eskaloinnit lasketaan erikseen')).toBeVisible()
  await expect(page.locator('.metric').filter({ hasText: 'Työnjohdon päätöstä odottavat' }).locator('strong')).toHaveText('1')
  await expect(page.getByText('Eskaloitu, edelleen ilman tekijää')).toBeVisible()
  await expect(page.getByText('1 käynti edelleen ilman tekijää')).toBeVisible()
  await expect(page.getByRole('button', { name: /Puro-laboratorio.*Edellyttää päätöstä/ })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Vaihe 4 / 5')).toBeVisible()
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tarkista varahenkilö' })).toBeVisible()

  const session = await page.evaluate(() => localStorage.getItem('vuoroflow-session-v1'))
  const premature = await page.request.post('/api/demo/tasks/t2/standby/assign', {
    headers: { 'X-Demo-Session': session! },
    data: { employee_id: 'e7' },
  })
  expect(premature.status()).toBe(409)
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Tarkista varahenkilö' }).click()
  await expect(page.locator('.standby-card').getByText('Sara Lehto', { exact: true })).toBeVisible()
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.locator('.standby-card').getByText('Sara Lehto', { exact: true })).toBeVisible()
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Vahvista Saran sijoitus' }).click()
  await expect(page.getByText('Vaihe 5 / 5')).toBeVisible()
  await expect(page.getByText('100 %', { exact: true })).toBeVisible()
  await expect(page.locator('.scenario-result').getByText('7 / 7 käyntiä miehitetty')).toBeVisible()
  await expect(page.locator('.metric').filter({ hasText: 'Työnjohdon päätöstä odottavat' }).locator('strong')).toHaveText('0')
  await page.reload()
  await expect(page.getByText('Vaihe 5 / 5')).toBeVisible()
  await expect(page.getByText('100 %', { exact: true })).toBeVisible()
  const finalState = await page.request.get('/api/demo', { headers: { 'X-Demo-Session': session! } })
  expect(finalState.ok()).toBeTruthy()
  await expect(finalState.json()).resolves.toMatchObject({ stats: { assigned: 7, escalated: 0, coverage: 100 } })

  const otherSession = await page.evaluate(() => crypto.randomUUID())
  const otherHeaders = { 'X-Demo-Session': otherSession }
  const otherAbsence = await page.request.post('/api/demo/absences', {
    headers: otherHeaders,
    data: { employee_id: 'e1' },
  })
  expect(otherAbsence.ok()).toBeTruthy()
  await expect(otherAbsence.json()).resolves.toMatchObject({ stats: { coverage: 71 } })
  await page.getByRole('button', { name: 'Palauta demo' }).click()
  await expect(page.getByText('100 %', { exact: true })).toBeVisible()
  await expect(page.getByText('Vaihe 1 / 5')).toBeVisible()
  const isolated = await page.request.get('/api/demo', { headers: otherHeaders })
  await expect(isolated.json()).resolves.toMatchObject({ stats: { coverage: 71 } })
  expect(errors).toEqual([])
})

test('390 px: hylätty sijoitus näkyy eikä muuta tilannetta', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await reset(page)
  await noHorizontalOverflow(page)
  const primary = page.getByRole('button', { name: 'Ilmoita Ainon poissaolo' })
  expect((await primary.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await primary.click()
  await expect(page.getByText('71 %', { exact: true })).toBeVisible()
  await noHorizontalOverflow(page)

  const session = await page.evaluate(() => localStorage.getItem('vuoroflow-session-v1'))
  const invalid = await page.request.post('/api/demo/tasks/t1/assign', {
    headers: { 'X-Demo-Session': session! },
    data: { employee_id: 'e4' },
  })
  expect(invalid.status()).toBe(409)
  await expect(page.getByText('71 %', { exact: true })).toBeVisible()

  await page.getByRole('region', { name: 'Kide-toimisto' }).getByRole('button', { name: 'Valitse' }).first().click()
  await page.route('**/api/demo/tasks/t1/assign', async route => {
    await route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ detail: 'Työ ei ole avoin.' }) })
  })
  await page.getByRole('button', { name: 'Vahvista sijainen' }).click()
  await expect(page.getByRole('alert').getByText('Työ ei ole avoin.')).toBeVisible()
  await expect(page.getByText('71 %', { exact: true })).toBeVisible()
  await page.unroute('**/api/demo/tasks/t1/assign')

  await page.getByRole('button', { name: 'Vahvista sijainen' }).click()
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()
  await noHorizontalOverflow(page)
  await page.getByRole('button', { name: 'Eskaloi työnjohdolle' }).click()
  await expect(page.getByText('Vaihe 4 / 5')).toBeVisible()
  await noHorizontalOverflow(page)
  await page.reload()
  await expect(page.getByText('Vaihe 4 / 5')).toBeVisible()
  await noHorizontalOverflow(page)
  await page.getByRole('button', { name: 'Tarkista varahenkilö' }).click()
  await expect(page.locator('.standby-card').getByText('Sara Lehto', { exact: true })).toBeVisible()
  await noHorizontalOverflow(page)
  await page.getByRole('button', { name: 'Vahvista Saran sijoitus' }).click()
  await expect(page.getByText('Vaihe 5 / 5')).toBeVisible()
  await expect(page.getByText('100 %', { exact: true })).toBeVisible()
  await noHorizontalOverflow(page)
  await page.reload()
  await expect(page.getByText('Vaihe 5 / 5')).toBeVisible()
  await noHorizontalOverflow(page)
  await page.getByRole('button', { name: 'Palauta demo' }).click()
  await expect(page.getByText('100 %', { exact: true })).toBeVisible()
})

test('sijaishaun yhteysvirhe näkyy suomeksi ja haun voi uusia', async ({ page }) => {
  await reset(page)
  await page.route('**/api/demo/tasks/t1/candidates', route => route.abort())
  await page.getByRole('button', { name: 'Ilmoita Ainon poissaolo' }).click()
  await expect(page.getByRole('alert').getByText('Yhteys palveluun katkesi. Yritä uudelleen.')).toBeVisible()
  await expect(page.getByText('Haetaan sijaisvaihtoehtoja…')).toHaveCount(0)
  await page.unroute('**/api/demo/tasks/t1/candidates')
  await page.getByRole('button', { name: 'Yritä uudelleen' }).click()
  await expect(page.getByRole('region', { name: 'Kide-toimisto' }).getByText('Suositeltu')).toBeVisible()
})

test('varahenkilön epäonnistunut tarkistus ei peitä ratkaisematonta käyntiä', async ({ page }) => {
  await reset(page)
  await page.getByRole('button', { name: 'Ilmoita Ainon poissaolo' }).click()
  await page.getByRole('region', { name: 'Kide-toimisto' }).getByRole('button', { name: 'Valitse' }).first().click()
  await page.getByRole('button', { name: 'Vahvista sijainen' }).click()
  await page.getByRole('button', { name: 'Eskaloi työnjohdolle' }).click()
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()

  await page.route('**/api/demo/tasks/t2/standby/check', route => route.fulfill({
    status: 409,
    contentType: 'application/json',
    body: JSON.stringify({ detail: 'Varahenkilö ei ole saatavilla.' }),
  }))
  await page.getByRole('button', { name: 'Tarkista varahenkilö' }).click()
  await expect(page.getByRole('alert').getByText('Varahenkilö ei ole saatavilla.')).toBeVisible()
  await expect(page.getByText('86 %', { exact: true })).toBeVisible()
  await expect(page.locator('.metric').filter({ hasText: 'Työnjohdon päätöstä odottavat' }).locator('strong')).toHaveText('1')
  await expect(page.getByRole('button', { name: 'Vahvista Saran sijoitus' })).toHaveCount(0)
})
