import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const VIEWPORTS = [
  { name: '375px', width: 375, height: 800 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1440px', width: 1440, height: 900 },
]

const findings = []
function log(section, msg) {
  console.log(`[${section}] ${msg}`)
}
function fail(section, msg) {
  findings.push(`${section}: ${msg}`)
  console.log(`[FAIL][${section}] ${msg}`)
}
async function step(section, fn) {
  try {
    await fn()
  } catch (err) {
    fail(section, `threw: ${(err.message ?? String(err)).split('\n')[0]}`)
  }
}

async function checkOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
}

const dashboardPathByRole = { customer: 'customer', officer: 'officer', dsa: 'partner' }

async function loginUI(page, role, label) {
  await page.goto(`${BASE}/login`)
  await page.getByRole('tab', { name: label }).click()
  await page.locator('#login-mobile').fill('9876543210')
  await page.locator('#login-password').fill('demo1234')
  await page.getByRole('button', { name: /Continue as/ }).click()
  await page.waitForURL(`**/${dashboardPathByRole[role]}/dashboard`, { timeout: 10000 })
}

async function checkNotificationsPageResponsive(page, name, role, label) {
  await loginUI(page, role, label)
  await page.goto(`${BASE}/${dashboardPathByRole[role]}/notifications`)
  await page.waitForTimeout(500)
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.waitForTimeout(150)
    const overflow = await checkOverflow(page)
    if (overflow) fail('responsive', `${name} notifications page causes horizontal overflow at ${vp.name}`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  log('responsive', `${name}: notifications page renders cleanly at 375/768/1440`)
}

async function main() {
  const browser = await chromium.launch()
  const consoleErrors = []

  async function withPage(name, fn) {
    const context = await browser.newContext()
    const page = await context.newPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`${name}: ${msg.text()}`)
    })
    page.on('pageerror', (err) => consoleErrors.push(`${name} (pageerror): ${err.message}`))
    try {
      await fn(page)
    } finally {
      await context.close()
    }
  }

  await withPage('customer-notifications', async (page) => {
    await step('responsive-customer', () => checkNotificationsPageResponsive(page, 'notifications-customer', 'customer', 'Customer'))

    await step('customer-notifications-content', async () => {
      await page.waitForTimeout(500)
      const hasBell = await page.getByLabel('Notifications').first().isVisible().catch(() => false)
      if (!hasBell) fail('customer-notifications-content', 'Notification bell not visible in topbar')
      else log('customer-notifications-content', 'notification bell visible in topbar')
    })

    await step('customer-preferences', async () => {
      await page.goto(`${BASE}/customer/profile`)
      await page.waitForTimeout(500)
      const prefHeading = await page.getByText('Communication Preferences').first().isVisible().catch(() => false)
      if (!prefHeading) fail('customer-preferences', 'Communication Preferences card not found on profile page')
      else log('customer-preferences', 'communication preferences card visible on customer profile')
    })
  })

  await withPage('officer-notifications', async (page) => {
    await step('responsive-officer', () => checkNotificationsPageResponsive(page, 'notifications-officer', 'officer', 'Field Officer'))

    await step('officer-notifications-nav', async () => {
      await page.waitForTimeout(500)
      const hasBell = await page.getByLabel('Notifications').first().isVisible().catch(() => false)
      if (!hasBell) fail('officer-notifications-nav', 'Notification bell not visible in officer topbar (new in Phase 11)')
      else log('officer-notifications-nav', 'officer notification bell visible (new in Phase 11)')
    })

    await step('officer-preferences', async () => {
      await page.goto(`${BASE}/officer/profile`)
      await page.waitForTimeout(500)
      const prefHeading = await page.getByText('Communication Preferences').first().isVisible().catch(() => false)
      if (!prefHeading) fail('officer-preferences', 'Communication Preferences card not found on officer profile page')
      else log('officer-preferences', 'communication preferences card visible on officer profile')
    })
  })

  await withPage('dsa-notifications', async (page) => {
    await step('responsive-dsa', () => checkNotificationsPageResponsive(page, 'notifications-dsa', 'dsa', 'DSA Partner'))

    await step('dsa-preferences', async () => {
      await page.goto(`${BASE}/partner/profile`)
      await page.waitForTimeout(500)
      const prefHeading = await page.getByText('Communication Preferences').first().isVisible().catch(() => false)
      if (!prefHeading) fail('dsa-preferences', 'Communication Preferences card not found on dsa profile page')
      else log('dsa-preferences', 'communication preferences card visible on dsa profile')
    })
  })

  await browser.close()

  console.log('\n=== CONSOLE ERRORS CAPTURED ===')
  if (consoleErrors.length === 0) console.log('(none)')
  else consoleErrors.forEach((e) => console.log(e))

  console.log('\n=== FINDINGS ===')
  if (findings.length === 0) console.log('No defects found.')
  else findings.forEach((f) => console.log('- ' + f))
}

main().catch((err) => {
  console.error('VERIFICATION SCRIPT CRASHED:', err)
  process.exit(1)
})
